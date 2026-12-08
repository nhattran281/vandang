#!/bin/bash
# Vân Đăng — chạy bot chơi thử trên macOS (B1d mục 13). Cần Node LTS + Google Chrome, không cần Git.
# Chép file này vào một thư mục riêng (vd ~/VanDang), lần đầu chạy: chmod +x chay_bot_mac.command, rồi bấm đúp.
# Chạy riêng một chương: ./chay_bot_mac.command ch6
# Tải bản main mới nhất (zip) → cài Playwright (lần đầu) → bot Ch.1 → Ch.8 với BOT_GPU=1,
# mỗi chương tối đa 1200 s (Ch.8 2400 s) → ket_qua_bot.txt, cuối file có dòng tổng kết thắng X/8.
cd "$(dirname "$0")" || exit 1
export CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
export BOT_GPU=1

# macOS không có lệnh timeout: han <số giây> <lệnh…> tự canh giờ, quá hạn thì ngắt (trả mã 124).
han() {
  local max=$1 t=0 pid; shift
  "$@" & pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    if [ "$t" -ge "$max" ]; then
      echo "NGẮT: quá $max s"; kill "$pid" 2>/dev/null; sleep 5; kill -9 "$pid" 2>/dev/null; wait "$pid" 2>/dev/null; return 124
    fi
    sleep 1; t=$((t + 1))
  done
  wait "$pid"
}

[ -x "$CHROME" ] || { echo "Không thấy Google Chrome: $CHROME"; exit 1; }
echo "[1/3] Tải bản mới nhất từ GitHub..."
curl -fsSL --max-time 300 -o vandang.zip https://github.com/nhattran281/vandang/archive/refs/heads/main.zip || { echo "Lỗi tải zip"; exit 1; }
rm -rf vandang-main
han 120 unzip -q -o vandang.zip || { echo "Lỗi giải nén"; exit 1; }
echo "[2/3] Cài Playwright (chỉ lần đầu)..."
[ -d node_modules/playwright ] || han 300 npm install --no-save playwright >/dev/null || { echo "Lỗi cài Playwright"; exit 1; }
echo "[3/3] Chạy bot..."
echo "Kết quả bot $(date)" > ket_qua_bot.txt
[ $# -gt 0 ] || set -- ch1 ch2 ch3 ch4 ch5 ch6 ch7 ch8
for ch in "$@"; do
  s=1200; [ "$ch" = ch8 ] && s=2400
  echo "--- $ch ---"; echo "--- $ch ---" >> ket_qua_bot.txt
  # bot tự dừng và ghi báo cáo khi hết BOT_MAX_MS; thêm 120 s rồi mới ngắt cứng
  BOT_CH=$ch BOT_MAX_MS=$((s * 1000)) han $((s + 120)) node vandang-main/tools/bot_play.js 42 >> ket_qua_bot.txt 2>&1
done
han 60 node vandang-main/tools/bot_tong_ket.js >> ket_qua_bot.txt 2>&1
echo "Xong. Xem ket_qua_bot.txt"
cat ket_qua_bot.txt
