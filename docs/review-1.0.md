# Rà soát độc lập trước bản 1.0 — Vân Đăng

- **Người rà soát:** Claude (Opus), chat riêng, không sửa code.
- **Bản rà soát:** `main` `e05d491` (07/12, đã gộp PR #1–#20). Các PR đang mở #21–#29 **không** tính vào bản này, chỉ ghi chú ở cuối.
- **Đọc:** `AGENTS.md` mục 4 · GDD mục 10, 12 (bản 0.36) · Phụ lục mục F, G.1, H · báo cáo `docs/codex/reports/T12-6.md` (nhánh `codex/t12-6`, PR #22).
- **Máy chạy:** container Linux 2 CPU, Chrome for Testing 158 + Playwright 1.63, WebGL SwiftShader (không GPU). Mọi lệnh chạy **tuần tự**, có `timeout`.

## Kết luận nhanh

Logic, dữ liệu và chữ vi/en ở trạng thái tốt: build khớp byte, **38/38 test đạt**, không vi phạm `Math.random` / `Date.now` trong luật chơi, không thiếu khóa dịch. Chưa nên gắn nhãn 1.0 ngay vì còn **5 việc Phải sửa** — phần lớn là quyết định của chủ dự án và hai lỗi nhỏ, sửa nhanh. Bot trong container chậm (5–12 fps) nên chỉ Ch.1 chạy trọn; bot Ch.5–8 còn một lỗi công cụ làm kết quả không phản ánh độ khó thật.

---

## Phải sửa (trước khi gắn nhãn 1.0)

1. **Chốt giấy phép phần mã riêng của Vân Đăng.** `LICENSE` chỉ có MIT của Cinderwatch (© kevintngo); repo công khai nên hiện ai cũng hiểu toàn bộ mã là MIT của người khác. GDD mục 12 vẫn để mở. Việc cần làm: thêm dòng bản quyền của chủ dự án và chọn giấy phép cho phần mã + chữ + dữ liệu riêng (MIT / giữ bản quyền / tách chữ-lore ra CC BY), giữ nguyên văn MIT của Cinderwatch. Không cần sửa code.
2. **Chốt tên game.** *(07/12: chủ dự án chốt tên phát hành **"Mist & Lantern Chronicle"** — còn việc sửa chữ / build bên dưới.)* GDD mục 12 còn mở "Tên game chính thức". Hiện `game.title` vi = "Vân Đăng", en = "Mist & Lantern Chronicle", nhưng `boot.description` / `boot.fail` tiếng Anh vẫn viết "Vân Đăng…", và `<title>` / `<meta description>` trong `shell.html` luôn lấy bản **tiếng Việt** (`build.py` dòng 80). Chốt tên rồi sửa 3 khóa en + để `build.py` dùng một tên thống nhất.
3. **Chuyện phét ở Classic vẫn cho người đã mất nói.** `Save.talkList` (`src/39-save.js` dòng 326–328) chỉ kiểm Cuội còn mặt; `nghi_ch3.tale` có câu của Hùng Nỏ, `nghi_ch4.tale` có câu của Sư Không. Ở Classic họ có thể đã ngã → câu vẫn hiện. Sửa: kiểm `present` cho **mọi** `who` trong `tale.lines` (như nhánh `talks` đã làm). Thêm 1 test trong `test_nghi_chan.js`. (GDD mục 12 đã ghi, chưa sửa.)
4. **`tools/bot_play.js` dòng 85: khai báo `sx, sy` nằm trong chú thích.** Câu `const sx = …, sy = …;` dính sau `// lưới lệch lên trên…` nên bị bỏ. Khi tâm ô bị che (nhánh quét lưới) bot sẽ ném `sx is not defined` (PR #24 đã gặp ở Ch.4). Trong lần chạy này bot không đi vào nhánh đó, nhưng đây là lỗi thật và làm bot Ch.4/Ch.8 không tin được. Sửa: xuống dòng trước `const`. (Đã thử bản sửa ngoài repo: `node --check` đạt.)
5. **Chưa có một lần bot chạy trọn Ch.1–8 trên bản `main` hiện tại** (T12-6 chỉ có Ch.1 quá giờ; lần này chỉ Ch.1 thắng, xem bảng). Cần một lần chạy `chay_bot.cmd` trên máy người dùng **sau khi sửa mục 4 và mục "Nên sửa" 1**, ghi kết quả vào GDD trước khi gắn tag `v1.0`.

## Nên sửa (1.0 hoặc ngay sau)

1. **Bot Ch.5–8 chạy với đội chiến dịch mới, không phải đội chuẩn.** `#ch=chN` (`src/90-main.js` dòng 411–420) tạo `newCampaign` cấp thấp, Linh chưa thăng, 0 đèn. Sau PR #14 (tăng cấp địch Ch.5–8 theo đội chuẩn), bot thua theo kiểu `lord`: **Ch.6 ở lượt 2**, **Ch.8 ở lượt 7 (2 lần)**. Test `test_ch6` (đội mới) cũng chỉ thắng 1/100, `test_ch8` 35/100. Đề xuất thêm `#team=chuan` dùng cấu hình đội chuẩn của `sim` (cấp, thăng class, số đèn) cho bot và `qa_mobile`. Đây là việc của công cụ, không đổi luật.
2. **`qa_mobile` còn 1 lỗi: `ngang/daubay7`** — bảng dự báo che ô (296,242), bảng [59,181,420,176], **cả vi lẫn en** (giống T12-6). Lỗi có từ trước PR #9. Sửa trong `HUD.place` hoặc chấp nhận và ghi vào GDD.
3. **Sổ tay có 29 đoạn `.body` nhưng HUD chưa hiện.** `73-hud-nghi.js` dòng 75 chỉ đọc `lore.<id>.text`; chữ dài (PR #15–#17) đang nằm chết trong bản build. PR #24 xử lý việc này — nên gộp #24 trước 1.0, hoặc ghi rõ 1.0 chưa có.
4. **Cân bằng Ch.1–4 theo đội chuẩn (T12-3, PR #21) chưa gộp**, trong khi Ch.5–8 đã tăng cấp địch (PR #14) → độ khó lệch giữa nửa đầu và nửa sau. Gộp #21 hoặc ghi rõ.
5. **Đổi tên `src/35-board.js`.** File nằm trong dải "logic 34–39" nhưng là phần vẽ (dùng `THREE` ở dòng 187–228). Vi phạm quy ước đặt tên của `AGENTS.md` mục 2 (không phải luật 4.1 vì nó không phải file logic), dễ làm agent sau hiểu sai. Đổi sang dải `3x` của phần vẽ (vd `33-board.js`, kiểm thứ tự nối) hoặc ghi ngoại lệ vào `AGENTS.md`.
6. **Bản lưu chỉ nhận đúng `VERSION = 1`, chưa có đường nâng cấp** (`39-save.js` dòng 618). Sau khi phát hành, mọi lần đổi định dạng lưu sẽ làm người chơi mất bản lưu. Nên thêm hàm `migrate(v)` (dù rỗng) trước 1.0 và giữ `chapter` theo `id` thay vì chỉ số.
7. **Đo FPS trên điện thoại thật** (GDD mục 12: Ch.3 tam giác, Ch.6 draw call, Ch.8 p95). Container chỉ có 5–12 fps (SwiftShader) nên không dùng được làm mốc. Chọn một máy mốc, đo bằng `#fps` ở Ch.3/6/8.
8. **Tham số URL kiểm thử mở cho người chơi:** `#ch=ch8`, `#skip=1`, `#den=6`, `#round=2`, `#map=thu_thap` cho nhảy thẳng tới chương cuối. Không đụng bản lưu thật (dùng `sessionStorage`), nên chấp nhận được cho GitHub Pages; trước khi gửi cổng game (tuần 13) nên tắt bằng cờ kênh trong `build.py`.

## Góp ý

- **Kích thước:** `index.html` 2 084 507 byte (~2,0 MB; gzip ~611 KB). three.js 692 KB, GSAP 73 KB, `src` 1,02 MB **chưa rút gọn**, `data` + i18n ~337 KB. Chưa có ngưỡng tuyệt đối nào bị vượt. Nếu cần nhẹ hơn cho cổng game: rút gọn `src` khi build (ước −35–45%). Lưu ý PR #24 (+17,2 KB), #26 (+7,8 KB); 13 chân dung WebP của PR #27 (tới 78 KB/ảnh) nếu nhúng base64 sẽ thêm khoảng **0,8–1,1 MB** — cần quyết định ngân sách trước khi nhúng.
- **Quy tắc ảnh (Phụ lục F, G.1, H):** `main` **chưa nhúng ảnh nào** (không có `data:image`, không có tranh Oger) → chưa có gì vi phạm. Nhưng Phụ lục G.1 trên `main` vẫn ghi "Ảnh AI **không** dùng trong game (kể cả Sổ tay)", còn PR #25 (đổi sang cho phép chân dung quái bằng AI) và PR #27 (13 ảnh) đang mở. Gộp #27 / nhúng ảnh **chỉ sau khi** gộp #25 và làm đủ điều kiện của #25: lưu quá trình tạo, tìm ngược hình ảnh cả bộ, khai báo AI theo từng cổng. Tranh Oger: khi nhúng, ghi nguồn bản quét gốc từng ảnh trong README (mục F).
- **Phụ lục H (art pass, làm trước khi gửi Poki):** HUD có ~184 mã màu viết thẳng trong `72-hud.js` (và 13 trong `73-hud-nghi.js`); H.1 yêu cầu bảng màu nằm trong dữ liệu theme. Không gặp gradient neon; tím nhạt `#e2b4ff` / `#d79bff` và xanh lá nhạt `#9fe08a` nên soát lại theo H.1. Không chặn 1.0.
- **Giấy phép thư viện:** đạt. Nguyên văn MIT Cinderwatch nằm trong `index.html` (qua `shell.html`); dòng `@license` của three.js và GSAP giữ nguyên (2 dòng `@license` trong bản build); `vendor/LICENSE-gsap.txt` ghi đúng "Standard No Charge", chỉ dùng lõi; 4 icon Kenney là CC0, có nguồn SVG ở `vendor/kenney-icons/`. Mục "Ghi công" của README nằm giữa nhật ký tuần (dòng 203) — nên tách thành `CREDITS.md` và thêm màn Ghi công trong game (cổng game hay hỏi).
- **Phần `Date.now` trong logic:** chỉ có ở `39-save.js` dòng 655, làm mốc giờ của bản lưu, đồng hồ truyền vào được → không ảnh hưởng tính tất định. `Math.random` chỉ ở `80-audio.js` (âm thanh) và `90-main.js` dòng 102 (seed chiến dịch mới) — đúng luật.
- **Hằng công thức trong JS:** `DOUBLE_AS = 4`, `CRIT_MULT = 3` (`36-combat.js` dòng 18–19) là số luật chơi viết thẳng trong mã; nên chuyển sang `data/` cho đúng luật 4.3 khi có dịp.
- **i18n:** 1 028 khóa mỗi bên, 0 thiếu, 0 lệch tham số, 0 chuỗi rỗng; không thấy chữ hiển thị viết thẳng trong phần vẽ. Còn 81 chuỗi en dài hơn vi > 60% (đã xuống dòng nên không vỡ); 4 khóa có vẻ không dùng: `boot.description` (dùng lúc build), `fx.igniteNo`, `money.name`, `relic.notice`; `_doc` dùng `{ten}` / `{name}` khác nhau (chỉ là ghi chú).
- **Cơ chế gần như không xảy ra trong AI vs AI** (đội mới, 100 trận): Ma da kéo nước Ch.3 **0 lần**, Sét Ướt lan Ch.5 **0 lần**, Hồ tinh bị hạ 6/100, Mộc tinh 0/100 (đúng thiết kế). Người chơi có thể không bao giờ thấy hai cơ chế đầu → xem lại sau 1.0 (GDD đã ghi).
- **Lộ trình tuần 12 (GDD mục 10) còn dở trên `main`:** câu nhạc Sáo trúc (PR #29 mở), màn demo AI (chưa có màn nào cho người chơi), cutscene Vô Minh bắt Linh, dân làng trong cutscene kết. Nên ghi rõ phần nào là 1.0, phần nào dời sang 1.1.
- **Thư mục `legacy/`** (6 file Cinderwatch cũ) không vào bản build; có thể xóa hoặc ghi chú để agent sau không đọc nhầm.
- **`delete S._pickLv`** ở `57-moc.js` dòng 87 — phần vẽ xóa thuộc tính trên trạng thái trận; thuộc tính không còn dùng nên vô hại, dọn khi sửa file (GDD đã ghi).
- **Trùng đường dẫn báo cáo:** PR #28 (Codex) cũng tạo `docs/review-1.0.md`. Chỉ gộp một bản, hoặc đổi tên bản kia (vd `docs/review-1.0-codex.md`).

---

## Kết quả kiểm tra

### Build
| Bước | Kết quả |
|---|---|
| `timeout 280 python3 tools/build.py` | Đạt; `index.html` **giống hệt** bản trong Git (`cmp`): 2 084 507 → 2 084 507 byte |

### Test Node (tuần tự, `timeout 300` mỗi file)
**38/38 đạt**, 0 lỗi, 0 quá giờ. Lâu nhất: `test_ch8` 208 s, `test_chapter` 143 s, `test_ch7` 134 s, `test_ch4` 133 s, `test_ch6` 127 s, `test_ch5` 73 s, `test_ai` 42 s, `test_thap` 33 s. (T12-6: 38/38 đạt, `test_ch8` 297 s.)

Tỷ lệ thắng AI vs AI **với đội chiến dịch mới** (in trong test, không phải độ khó với người chơi): Ch.1 94 · Ch.2 92 · Ch.3 99 · Ch.4 95 · Ch.5 42 · Ch.6 **1** · Ch.7 99 · Ch.8 **35** (hòa 13). Số liệu theo đội chuẩn nằm ở `sim_balance` (GDD 9.2), lần này không chạy lại.

### Bot từng chương · seed 42 · 390×844 · một mình
Lệnh: `BOT_CH=chN BOT_MAX_MS=300000 timeout 330 node tools/bot_play.js 42` (Ch.8: `720000` / `780`).

| Chương | Kết quả | Lượt | Chạm | Hụt | Kẹt | Lệch nhịp | Console | fps (SwiftShader) |
|---|---|---|---|---|---|---|---|---|
| Ch.1 | **Thắng** (rout) · 273 s | 10 | 149 | 0 | 0 | 0 | 0 | 7–12 |
| Ch.2 | Treo (hết 300 s) | 7 | 158 | 0 | 0 | 0 | 0 | 8–12 |
| Ch.3 | Treo | 5 | 122 | 0 | 0 | 0 | 0 | 5–7 |
| Ch.4 | Treo | 5 | 157 | 0 | 0 | 0 | 0 | 6–10 |
| Ch.5 | Treo | 4 | 173 | 0 | 0 | 0 | 0 | 7–11 |
| Ch.6 | **Thua `lord` lượt 2** (265 s), lần 2 treo | 2 / 1 | 124 | 0 | 0 | 0 | 0 | — |
| Ch.7 | Treo | 4 | 151 | 0 | 0 | 0 | 0 | 6–10 |
| Ch.8 | **Thua `lord` lượt 7 ×2** (350 s, 343 s), lần 3 treo | 7 / 7 / 1 | 401 | 0 | 0 | 0 | 0 | 5–12 |

- "Treo" ở đây là do container chậm (5–12 fps), **không** phải game kẹt: 0 kẹt, 0 chạm hụt, 0 lỗi console ở cả 8 chương. Kết quả thắng/thua chính thức vẫn phải lấy từ máy người dùng (GDD mục 10).
- Ch.6 / Ch.8 thua vì bot dùng đội chiến dịch mới (xem Nên sửa 1).
- Không lần nào đi vào nhánh lỗi `sx` (Phải sửa 4).

### QA mobile (`qa_mobile.js`, chia 6 nhóm như `qa_summary.js`, `timeout 300` mỗi nhóm)
Lệnh: `QA_ONLY=<bộ lọc nhóm> timeout 300 node tools/qa_mobile.js <vi|en>` (seed 3, 3 khung: dọc 390×844, ngang, nhỏ). Chạy thẳng `file://`, không cần máy chủ HTTP như T12-6.

| Nhóm | vi | en | Giây (vi / en) |
|---|---|---|---|
| cơ bản | 21/21 | 21/21 | 149 / 146 |
| chương 4–6 | 21/21 | 21/21 | 162 / 157 |
| chương 7–8 | **17/18** | **17/18** | 132 / 135 |
| nghỉ chân | 21/21 | 21/21 | 168 / 168 |
| nghỉ chân · túi và cửa hàng | 21/21 | 21/21 | 154 / 156 |
| cảnh kết và cài đặt | 21/21 | 21/21 | 151 / 149 |
| chạm mọi ô Ch.1–8 (dọc + ngang, chỉ chạy 1 lần) | 16/16 | — | 51 |

- Tổng: **vi 122/123 + 16/16 ô · en 122/123**, lỗi console **0**, chữ ≥ 12 px và nút ≥ 44 px ở mọi cảnh.
- Cảnh lỗi duy nhất (cả hai ngôn ngữ): `ngang/daubay7` — bảng che ô (296,242), bảng [59,181,420,176] (Nên sửa 2).

### Soát tĩnh
| Hạng mục | Kết quả |
|---|---|
| `Math.random` / `Date.now` trong `34`–`39` | 0 trong luật chơi; 1 `Date.now` làm mốc giờ bản lưu (`39-save.js:655`, truyền vào được) |
| THREE / GSAP / DOM trong file logic | 0, trừ `35-board.js` là file vẽ đặt sai dải số (Nên sửa 5); `39-save.js` chạm `localStorage` qua backend truyền vào (đúng thiết kế) |
| Khóa vi / en | 1 028 / 1 028, thiếu 0, lệch tham số 0, rỗng 0 |
| Chữ hiển thị viết thẳng trong `src` phần vẽ | 0 (chỉ thông báo lỗi cho người phát triển ở `34-core`, `90-main`) |
| Kích thước `index.html` | 2 084 507 byte, gzip ~611 KB |
| Ảnh nhúng | 0 (`data:image` không có) |
| Giấy phép | Cinderwatch MIT trong bản build ✓ · `@license` three.js + GSAP ✓ · Kenney CC0 ✓ · giấy phép mã riêng ✗ (Phải sửa 1) |

### Đối chiếu báo cáo T12-6 (PR #22)
- T12-6 dừng sớm: bot Ch.1 quá giờ 2 lần ở lượt 4 (3 lần kẹt), Ch.2–8 và 6 nhóm mobile chưa chạy. Lần này Ch.1 **thắng**, 0 kẹt → lần kẹt ở T12-6 nhiều khả năng do môi trường (HTTP nội bộ, máy chậm), không thấy lỗi game.
- `ngang/daubay7` bảng che ô: **còn**, cùng toạ độ, cả vi và en (T12-6 cũng thấy).
- `nghiso`: đạt (cả T12-6 và lần này).

## GDD mục 12 — mục còn mở có chặn phát hành không
| Mục | Chặn 1.0? |
|---|---|
| Tên game chính thức | **Có** (Phải sửa 2) |
| Giấy phép phần mã riêng | **Có** (Phải sửa 1) |
| Chuyện phét có người đã mất (Classic) | **Có**, lỗi nhỏ (Phải sửa 3) |
| Bot Ch.8 chạy trọn sau camera xoay | **Có** — cần một lần chạy trọn (Phải sửa 5) |
| `ngang/daubay7` bảng che ô | Không chặn, nên sửa (Nên sửa 2) |
| FPS điện thoại thật / chọn máy mốc | Không chặn GitHub Pages; chặn trước khi gửi cổng (Nên sửa 7) |
| Ch.8 có đèn ≥ 90% | Đã xử lý ở PR #20 (4 đèn 91%, 8 đèn 94%) — GDD mục 12 còn ghi "87%", cần cập nhật |
| 76→81 chuỗi en dài, 3–4 khóa thừa, dọn `status.relic.*` | Không chặn |
| Ch.5 góc xoay ≤ 4 ô bị che, icon trạng thái chồng nhau, danh sách kỹ năng che quân ở 360×640 | Không chặn (chấp nhận, ghi rõ) |
| Support, hướng đứng, Vùng Chết Ch.7, chi phí leo theo độ khó, kỹ năng khi thăng class, trò chơi nhỏ, cơ chế Sơn Nhạn – Lam Thủy | Không chặn — để sau 1.0 |
| Hình: thủy triều chưa có hoạt ảnh, rương đã mở chưa đổi hình, quân thăng chưa đổi hình, cutscene Vô Minh bắt Linh, dân làng trong cutscene kết, đèn ông sao nhỏ | Không chặn — để 1.1 |
| Câu mở thẻ Sổ tay (Ma da / Ma đè / Ma trơi / Đèn ông sao), tên kỷ vật tạm, tranh Oger | Không chặn — nội dung, chủ dự án chọn |

## Dòng đề xuất cập nhật GDD
- Mục 10, tuần 12: "Rà soát độc lập 1.0 ✅ (07/12, `docs/review-1.0.md`): 38/38 test, build khớp byte, bot Ch.1 thắng trong container; Phải sửa: giấy phép mã riêng, tên game, chuyện phét Classic, `bot_play.js` dòng 85, bot Ch.1–8 trọn trên máy người dùng."
- Mục 12 còn mở: thay "Ch.8 có đèn chỉ 87%" bằng "đã xử lý ở PR #20 (4 đèn 91%, 8 đèn 94%)".
- Mục 12 còn mở, thêm: "Bot `#ch=chN` dùng đội chiến dịch mới → Ch.6 / Ch.8 thua sau PR #14; cần `#team=chuan`." · "Bản lưu chưa có đường nâng cấp phiên bản (`VERSION` 1)."

## Câu hỏi cho chủ dự án
1. Giấy phép cho phần riêng của Vân Đăng: MIT, giữ bản quyền, hay tách lore ra CC BY?
2. ~~Tên phát hành~~ → đã chốt "Mist & Lantern Chronicle" (07/12).
3. 1.0 có gồm PR #21 (cân bằng Ch.1–4), #24 (Sổ tay có hình + `.body`), #29 (Sáo trúc) không, hay để 1.1?

## Phạm vi đã kiểm / chưa kiểm
- **Đã kiểm:** build · 38 test · bot Ch.1–8 từng chương (một mình) · `qa_mobile` vi + en (6 nhóm mỗi ngôn ngữ) + chạm mọi ô · `Math.random` / `Date.now` / THREE trong `34`–`39` · khóa vi/en + chữ viết thẳng · kích thước · ảnh nhúng · giấy phép · GDD mục 12.
- **Chưa kiểm:** bot seed khác 42; `perf_probe`; `sim_balance` đội chuẩn (dùng số của PR #14, #20); FPS điện thoại thật; đọc toàn bộ mã vẽ dòng-theo-dòng (chỉ soát theo mẫu: ghi vào trạng thái trận, chữ viết thẳng, màu).
