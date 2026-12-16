# AGENTS.md — Vân Đăng

Hướng dẫn cho agent code (Codex, Claude Code…) làm việc trong repo này. Đọc hết file này trước khi làm bất kỳ việc gì.

## 1. Dự án là gì
- **Vân Đăng**: nhập vai chiến thuật theo lượt (khung luật Fire Emblem GBA + gia vị kỹ năng/trạng thái/môi trường bản nhẹ), 3D isometric, **một file `index.html`**, hỗ trợ **điện thoại màn hình dọc và ngang**.
- Fork từ Cinderwatch (MIT). three.js r170, GSAP 3.15.1 (chỉ cho hiển thị).
- Thế giới, nhân vật, quái vật: **thiết kế gốc theo dân gian Việt**.
- Tài liệu thiết kế: `docs/GDD_Van_Dang.md` (chuẩn), `docs/GDD_Phu_luc_Phat_hanh.md` (thị trường, phát hành, quảng cáo, thư viện ngoài, quy tắc hình ảnh mục H). **Chỉ đọc mục được thẻ việc chỉ định**, không đọc cả file nếu không cần.

- Công việc UI/UX đọc [DESIGN.md](DESIGN.md) trước khi sửa HUD, menu, hội thoại hoặc túi đồ. Dùng bảng màu, mẫu tương tác và hướng dẫn kiểm tra của Vân Đăng trong tài liệu đó.

## 2. Cấu trúc
| Đường dẫn | Nội dung |
|---|---|
| `src/*.js` | Mã nguồn, nối theo thứ tự tên file. `34`–`39` = **logic** (Core, combat, skills, AI, level, save). `10`–`33` và `40`–`79` gồm phần vẽ, HUD và hiệu ứng. `80` âm thanh, `89` luồng trại và lưu tự động, `90` main. |
| `data/*.json` | Dữ liệu (class, unit, vũ khí, kỹ năng, trạng thái, địa hình, chương, map, AI, i18n). Được nhúng vào bản build. |
| `data/i18n/vi.json`, `en.json` | Mọi chữ người chơi thấy. Khóa phẳng, tham số `{…}`. |
| `tools/build.py` | Nối `data` + `src` + three.js + GSAP → `index.html`. |
| `tools/test_*.js` | Test chạy bằng Node. Bài A2HS cần Playwright và Chrome/Chromium. |
| `tools/bot_play.js`, `qa_mobile.js`, `perf_probe.js` | Bot chơi thử / QA mobile / hiệu năng (Playwright + Chrome headless). Checklist: `tools/CHECKLIST-0.1.md`. |
| `tools/sim/` | Cấu hình chỉ cho công cụ mô phỏng (đội chuẩn, mục tiêu cân bằng). **Không** nhúng vào game; đừng để cấu hình công cụ trong `data/`. |
| `tools/shots/` | Ảnh và báo cáo sinh ra (không commit trừ khi thẻ việc yêu cầu). |
| `media/` | Ảnh minh họa dùng trong README. |

## 3. Lệnh
```bash
python3 tools/build.py                                  # build index.html — chạy sau MỌI thay đổi src/ hoặc data/
bash tools/qa_all.sh nhanh                              # build tạm và test nối tiếp, mỗi test có timeout
node tools/test_<tên>.js                                # một test
CHROME=/usr/bin/google-chrome timeout 240 node tools/bot_play.js 42          # bot Ch.1–3
BOT_CH=ch5 CHROME=/usr/bin/google-chrome timeout 240 node tools/bot_play.js 42   # bot một chương
CHROME=/usr/bin/google-chrome timeout 240 node tools/qa_mobile.js en        # QA mobile
```
- Bot/QA cần Playwright + Chrome/Chromium. Trên Codex cloud (setup script):
  `npm install --no-save playwright && npx playwright install --with-deps chromium`
  rồi `export CHROME=$(node -e "console.log(require('playwright').chromium.executablePath())")`. Thiếu môi trường thì **ghi rõ trong báo cáo**, không bỏ qua im lặng.
- **Mọi lệnh có thể chạy lâu phải có `timeout`** (≤ 5 phút mỗi lệnh; `test_ch4`–`test_ch8` chạy AI vs AI nên mất 2–4 phút mỗi file). Bot có giới hạn cứng: 30 lượt/chương, 3 phút/lần (`BOT_MAX_MS`). Không bao giờ để lệnh treo.

## 4. Luật bất biến (vi phạm = PR bị từ chối)
1. **Logic tách khỏi phần vẽ.** File logic (`34`–`39`) không gọi three.js, GSAP, DOM, `Math.random`, `Date.now`.
2. **RNG có seed.** Mọi ngẫu nhiên trong logic đi qua RNG của Core. Cùng seed → cùng kết quả, ở mọi tốc độ tua.
3. **Dữ liệu ở JSON**, không hard-code chỉ số/chữ trong JS. Chữ mới phải có **cả `vi` và `en`**.
4. **Không đổi luật chơi, chỉ số, công thức, nội dung chương** trừ khi thẻ việc nói rõ. Thấy cần đổi → ghi vào mục "Đề xuất" của báo cáo.
5. **Không thêm thư viện, asset, font, model ngoài.** Không dùng code/asset không có giấy phép rõ ràng.
6. **Không dùng tên, nhân vật, hình ảnh, dữ liệu có bản quyền** (Nintendo, Square Enix, CD PROJEKT, Larian…), kể cả "trông giống".
7. **Không sửa `docs/GDD*.md`.** GDD do người chủ dự án + Claude cập nhật. Muốn đổi GDD → ghi "Dòng đề xuất cập nhật GDD" trong báo cáo.
8. **Chỉ sửa file trong phạm vi thẻ việc.** Cần sửa file khác → dừng và ghi lý do trong báo cáo.
9. Kích thước: `index.html` không tăng quá ngưỡng thẻ việc ghi (mặc định **+50 KB**). Ghi số byte trước/sau.
10. Không xóa hay sửa test hiện có cho "xanh"; test sai thật thì giải thích trong báo cáo. **Ngoại lệ:** khi thẻ việc cho phép, được tách hàm dùng chung ra khỏi file test (refactor) nhưng **không đổi assertion** và kết quả test phải y như trước.
11. **`index.html` là file build và được commit** (GitHub Pages chạy từ `main`). PR có sửa `src/` hoặc `data/` thì build lại và commit `index.html` mới. PR **không** sửa `src/`/`data/` thì `index.html` phải giữ nguyên: nếu build làm nó đổi, chạy `git checkout -- index.html` trước khi commit.

## 5. Quy trình
- Làm trên **nhánh riêng** `codex/<tuần>-<việc>` (vd `codex/t11-mo-phong-can-bang`). **Không push thẳng `main`.**
- Kết thúc bằng **một PR** điền đủ mẫu `.github/pull_request_template.md`.
- Trước khi mở PR: build + chạy toàn bộ test (và bot/QA nếu thẻ việc yêu cầu). Ghi kết quả thật, kể cả khi fail.
- Commit gọn, message tiếng Việt, mở đầu bằng mã việc: `T11-2: …`.
- Comment trong code: tiếng Việt, ngắn, theo phong cách file đang sửa.
- Không chắc yêu cầu → làm phần chắc chắn, ghi câu hỏi vào mục "Câu hỏi" của PR. Không đoán ý thiết kế.

## 6. Báo cáo (trong mô tả PR)
Tóm tắt · File đã sửa · Kết quả test/bot (số liệu) · Kích thước `index.html` trước/sau · Ảnh (nếu là phần vẽ) · Đề xuất · Dòng đề xuất cập nhật GDD · Câu hỏi.
