#!/usr/bin/env bash
# nhanh: build riêng và chạy tất cả test. QA_WEB=1 thêm các bước trình duyệt cũ.
# day_du: QA tổng với mô phỏng đủ 100 seed.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
if [[ $# -gt 1 || ( ${1:-nhanh} != nhanh && ${1:-nhanh} != day_du ) ]]; then
  echo 'Cách dùng: qa_all.sh [nhanh|day_du]' >&2
  exit 2
fi
if [[ ${1:-nhanh} == day_du ]]; then
  unset QA_FAST
  exec node tools/qa_summary.js day_du
fi

timeout 240 node tools/qa_touch.js || [[ $? -eq 3 ]] # Vi phạm vùng chạm chỉ báo cáo trong QA nhanh.
if [[ ${QA_WEB:-0} == 1 ]]; then
  export QA_FAST=1
  unset CH8_ONLY
  exec node tools/qa_summary.js nhanh
fi

start=$SECONDS
build_dir=$(mktemp -d)
trap 'rm -rf -- "$build_dir"' EXIT
mkdir -- "$build_dir/tools"
cp -R -- src data vendor "$build_dir/"
cp -- tools/build.py "$build_dir/tools/"
timeout 300 "${QA_PYTHON:-python3}" "$build_dir/tools/build.py"

export QA_FAST=1 QA_A2HS_HTTP=1 QA_A2HS_HTML="$build_dir/index.html"
unset CH8_ONLY
passed=0
[[ -r tools/test_hud_mau.js ]] || { printf "Thiếu tools/test_hud_mau.js\n" >&2; exit 1; }
tests=(tools/test_*.js)
for file in "${tests[@]}"; do
  begin=$SECONDS
  if timeout 300 node "$file"; then
    passed=$((passed + 1))
    printf 'PASS %s (%s s)\n' "$file" "$((SECONDS - begin))"
  else
    code=$?
    printf 'FAIL %s (mã %s, %s s)\n' "$file" "$code" "$((SECONDS - begin))" >&2
  fi
done
printf 'QA nhanh: %s/%s file đạt trong %s giây.\n' "$passed" "${#tests[@]}" "$((SECONDS - start))"
[[ "$passed" -eq "${#tests[@]}" ]]
