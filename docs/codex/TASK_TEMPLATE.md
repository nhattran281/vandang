# Thẻ việc — mẫu

> Chép mẫu này thành `docs/codex/tasks/<MÃ>.md`, điền, commit lên `main`, rồi giao cho Codex bằng prompt ngắn: *"Làm thẻ việc docs/codex/tasks/<MÃ>.md theo AGENTS.md."*

## Mã việc · Tuần
T__-_ · Tuần __

## Mục tiêu (1 câu)

## Bối cảnh cần đọc (chỉ những file này; không khám phá cả repo)
- AGENTS.md
- docs/GDD_Van_Dang.md mục: __
- File nguồn liên quan: __ (ghi tên file, không ghi "toàn bộ src/")

## Được sửa
- 
## Không được sửa
- Logic trận / chỉ số / nội dung chương (trừ khi ghi ở đây)
- docs/GDD*.md

## Việc cần làm
1. 
2. 

## Tiêu chí xong (đo được; đạt hết thì DỪNG, không mở thêm việc)
- [ ] `tools/qa_all.sh nhanh` đạt (build + toàn bộ test, chạy tuần tự)
- [ ] 
- [ ] Kích thước `index.html` tăng ≤ __ KB

## Lệnh kiểm tra xong (1–3 lệnh, kèm kết quả mong đợi)
<!-- vd: `node tools/test_xoay.js` → "ok"; số trong bảng so với tools/sim/muc_tieu.json -->

## Kiểm tra bắt buộc
<!-- vd: BOT_CH=ch5 bot 3 seed; qa_mobile vi + en; ảnh trước/sau -->

## Giới hạn
- Một thẻ = một mục tiêu = một PR = một chat. Việc phát sinh → ghi "Việc tiếp theo" trong PR, không làm luôn.
- QA đầy đủ (`qa_all.sh day_du`, `qa_mobile` cả vi+en, bot nhiều seed) chỉ chạy **một lần** trước khi mở PR, và không chạy song song với test khác (container ít CPU làm nhau quá giờ).
- Mỗi lệnh có `timeout` ≤ 5 phút.
- Không thêm thư viện/asset ngoài.
- Gặp việc ngoài phạm vi → dừng, ghi vào "Câu hỏi" của PR.
