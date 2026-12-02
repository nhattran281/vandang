# Checklist phát hành Bản 0.1 (tuần 6 mục 3)

Rút gọn từ 3 skill của `majidmanzarpour/threejs-game-skills` (MIT): `threejs-game-ui-designer` (`references/ui-patterns.md`),
`threejs-debug-profiler` (`references/debug-playbook.md`), `threejs-qa-release` (`references/release-checks.md`, `playtest-bot.md`).
**Không cài bộ skill** (GDD 10, 13); chỉ giữ những mục áp được cho game một file HTML, HUD vẽ trên canvas, chơi theo lượt.
Bỏ các mục không liên quan: GLB/retarget, bloom HDR, vật lý, Vite base path, khóa API của dịch vụ sinh ảnh.

Công cụ: `tools/qa_mobile.js` (M1–M7, đo trên 3 khung nhìn × 9 trạng thái giao diện), `tools/bot_play.js` (Q1–Q3),
`tools/perf_probe.js` (P1–P4). Cả ba chạy bằng Chrome không giao diện + Playwright: `CHROME=/usr/bin/google-chrome node tools/<tên>.js`.

## M · Mobile / UI (ui-designer + release-checks › Mobile)

| # | Mục | Cách kiểm | Ngưỡng |
|---|---|---|---|
| M1 | Vùng chạm | `qa_mobile`: mọi nút trong `HUD.btns` | cạnh ngắn ≥ 44 CSS px, cách nhau ≥ 6 px |
| M2 | Vùng an toàn (tai thỏ, thanh home) | `qa_mobile` giả lập inset 47/34 (dọc), 47/47/21 (ngang), 24 (Android) | không nút nào ra ngoài vùng an toàn |
| M3 | Xoay dọc/ngang, đổi cỡ | `qa_mobile` khung 844×390; `resize` / `orientationchange` / `visualViewport` gọi `resizeRenderer` | HUD + canvas đúng chỗ ở cả hai chiều |
| M4 | Chữ đọc được ở 390×844 | `qa_mobile` ghi mọi cỡ chữ vẽ lên `#hud`; chạy cả `en` (chữ dài) và `vi` | ≥ 12 CSS px; chữ dài **xuống dòng**, không ép co |
| M5 | Nút chính ở vùng ngón cái (GDD 1.1) | `qa_mobile` trạng thái menu / chọn mục tiêu (màn dọc) | nút hành động trong 1/3 dưới |
| M6 | Bảng dự báo / thông tin không che mục tiêu (GDD 1.1) | `qa_mobile` so dải chân→đầu của quân/ô đang chọn với khung bảng | không chồng (lề 8 px) |
| M7 | Thao tác cảm ứng phát đúng ý định | `bot_play` chỉ dùng `Input.dispatchTouchEvent`; `pointercancel` không kẹt; `touch-action: none`, không cuộn/zoom trang | mọi chạm có phản hồi (đếm "chạm hụt") |
| M8 | Bàn phím máy tính vẫn chạy | test hiện có + thử tay | không đổi |

## P · Hiệu năng / gỡ lỗi (debug-profiler)

| # | Mục | Cách kiểm | Ngưỡng |
|---|---|---|---|
| P1 | Đo trong lúc **đang đánh**, không phải màn chờ | `perf_probe`: lượt địch đang phát trận, CPU chậm ×4 | ghi thời gian JS mỗi khung, draw call, tam giác |
| P2 | Một vòng `requestAnimationFrame`, dt có kẹp | đọc mã (`90-main` `frame`: kẹp 0,05 s, bỏ khung < 10,5 ms) | có |
| P3 | Máy yếu tự hạ độ phân giải | `R.quality` 1 → 0,55 khi khung > 22,5 ms (giữ từ Cinderwatch); máy cảm ứng bắt đầu 0,85 | có, không giật qua lại |
| P4 | JS mỗi khung trên máy yếu | `perf_probe` CPU ×4 | logic + HUD < 8 ms/khung |
| P5 | Mất ngữ cảnh WebGL | `webglcontextlost` chặn mặc định, `restored` tải lại | có |
| P6 | Dung lượng tải | `index.html` một file | ghi lại (≈ 1,25 MB, chưa nén) |
| P7 | Không lỗi console suốt ván | `bot_play` + `qa_mobile` | 0 |

*Lưu ý (playtest-bot.md): Chrome không giao diện ở đây vẽ bằng SwiftShader (CPU), nên FPS **không** phải bằng chứng hiệu năng GPU; chỉ dùng số JS/khung, draw call, tam giác. FPS thật phải đo trên điện thoại.*

## Q · QA / phát hành (qa-release + playtest-bot)

| # | Mục | Cách kiểm | Ngưỡng |
|---|---|---|---|
| Q1 | Bot chơi hết Ch.1 → Ch.3 qua giao diện | `bot_play` (Chơi mới → màn chương → trận → kết quả → Chương sau), seed cố định | thắng 3/3, 0 khoảng kẹt, 0 lỗi console |
| Q2 | Thua → Chơi lại được | `bot_play` tự bấm Chơi lại khi thua (tối đa 3 lần) | trận mới chạy |
| Q3 | Thử đúng bản phát hành | `index.html` đã build từ `src/` (`build.py`), chạy cả `file://` và GitHub Pages | trang chạy từ link |
| Q4 | Công cụ gỡ lỗi không hiện cho người chơi | cờ `#fps`, `#manual`, `#ch`, `#map`, `#sel`… chỉ bật bằng hash | mặc định tắt |
| Q5 | Không có khóa API / bí mật trong mã | `grep` | 0 |
| Q6 | Giấy phép / ghi công (GDD 1, 11) | README + `vendor/LICENSE-*` + `LICENSE` | Cinderwatch, three.js, GSAP (Standard No Charge), threejs-game-skills (tham khảo) |
| Q7 | Âm thanh mở sau thao tác đầu, tắt được | đọc mã + bảng Cài đặt | có |

## P8 · Đo FPS trên điện thoại thật (tuần 7 mục 4)

Chrome không giao diện vẽ bằng CPU nên FPS chỉ đo được trên máy thật. Dòng `#fps` (góc trên trái, cập nhật mỗi 2 giây):
`<fps> fps <ms>ms  <rộng>x<cao> q<chất lượng>  calls <draw call>  <nghìn> tris`. `q` < 1 nghĩa là game đã tự hạ độ phân giải vì chậm.

1. Mở trên điện thoại (Chrome Android / Safari iOS), sạc pin trên 30 %, tắt chế độ tiết kiệm pin:
   `https://nhattran281.github.io/vandang/#ch=ch3&skip=1&fps=1` (Ch.3 nặng nhất). Đổi hash thì **tải lại trang**.
2. **Đứng yên** 10 giây, ghi dòng `#fps` (màn dọc), rồi xoay ngang, chờ 10 giây, ghi lại.
3. **Đang đánh:** bấm **Hết lượt**, xem lượt địch ở x1, ghi số thấp nhất thấy được.
4. Lặp lại với `#ch=ch1&skip=1&fps=1`.
5. (Tuỳ chọn) thêm `&noscale=1` để tắt tự hạ độ phân giải → thấy sức máy thật ở chất lượng đầy đủ.
6. Gửi lại: tên máy + trình duyệt, và các dòng `#fps` ở bước 2–5.

Ngưỡng: ≥ 30 fps khi đánh ở `q1.00` là đạt; 30 fps chỉ giữ được khi `q` tụt xuống 0.55 là cần giảm tải (bớt cây Ch.3, bỏ bóng cây nhỏ, hạ hậu kỳ).
