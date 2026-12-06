# Quy trình Claude + ChatGPT Plus (Codex) — Vân Đăng

> Ghi 04/12/2026. Áp dụng từ tuần 11.

## 1. Chia vai

| Vai | Ai | Việc |
|---|---|---|
| **Thiết kế + chủ GDD** | Claude (Opus) | Kiến trúc, luật, thiết kế màn, cân bằng (quyết định), cốt truyện, thoại tiếng Việt, **viết thẻ việc cho Codex**, chốt GDD |
| **Code lõi** | Claude (Sonnet) | Việc đụng luật/logic trận, phần vẽ cần "con mắt" (art pass, cutscene), soát PR của Codex |
| **Code phụ, chạy song song** | Codex | Việc có thẻ việc rõ: công cụ, test, mô phỏng, QA, i18n, tái cấu trúc nhỏ, adapter quảng cáo, đóng gói Android; soát PR của Claude |
| **Ảnh** | ChatGPT (tạo ảnh) | Icon lưới 3×2 (Phụ lục H.2), ảnh quảng bá, ảnh bìa, moodboard — theo điều kiện Phụ lục G.1 |
| **Tra cứu** | ChatGPT (deep research) | Điều khoản Poki/CrazyGames/GD/Google Play, AdMob, đối thủ |
| **Soát tiếng Anh** | ChatGPT | Góc nhìn thứ hai cho `en.json`, trang game, mô tả store |

**Nguyên tắc chọn:** việc cần **phán đoán thiết kế** → Claude. Việc **mô tả được thành tiêu chí đo được** → Codex.

## 2. Nguồn sự thật duy nhất
- **Claude vẫn là chủ thiết kế và GDD**; ChatGPT/Codex làm theo thẻ việc, không "tiếp quản" dự án.
- Repo GitHub + `docs/GDD_Van_Dang.md`, `docs/GDD_Phu_luc_Phat_hanh.md` (bản sao từ Claude Project).
- **Cuối mỗi chat Claude có sửa GDD:** chat đó chép GDD mới vào `docs/` và commit cùng code.
- **Chỉ Claude sửa GDD.** Codex ghi "Dòng đề xuất cập nhật GDD" trong PR → chủ dự án dán sang chat Claude.

## 3. Luồng một tuần
1. **Đầu tuần (Claude Opus, 1 chat):** chốt mục tiêu tuần, tách việc lõi (Claude) và việc phụ (Codex), viết 1–3 thẻ việc `docs/codex/tasks/T<tuần>-<n>.md`, commit lên `main`.
2. **Trong tuần, song song:**
   - Claude Sonnet làm việc lõi trên nhánh `claude/…`.
   - Codex làm thẻ việc trên nhánh `codex/…`. **Hai bên không sửa cùng file** (thẻ việc ghi rõ "Được sửa").
3. **Cuối tuần (Claude Sonnet, 1 chat):** soát PR của Codex → gộp. Codex soát PR của Claude (thay cho multi-agent). Cập nhật GDD + chép vào `docs/`.

## 4. Lịch đề xuất tuần 11–15

| Tuần | Claude | Codex | ChatGPT |
|---|---|---|---|
| 11 | Quyết định cân bằng từ số liệu T11-1 · nhạc ZzFXM · việc còn mở GDD 12 | **T11-1** mô phỏng cân bằng · **T11-2** soát tiếng Anh · **T11-3** QA tổng | Soát văn tiếng Anh hội thoại |
| 12 | Bản 1.0: sửa lỗi lõi, art pass 1–2 (Phụ lục H), Ch.1 hấp dẫn hơn | Chạy QA tổng mỗi ngày · sửa lỗi nhỏ có thẻ việc · soát PR Claude | Icon lưới 3×2 (nếu chọn) |
| 13 | Thiết kế phần thưởng quảng cáo, soát | `AdService` + adapter mock + cờ kênh `build.py` + adapter Poki | Tra điều khoản Poki |
| 14 | Chú giải dân gian, trang game (nội dung) | Đóng gói Android (Capacitor + AdMob, GitHub Actions) | Ảnh quảng bá, icon store, trailer frame |
| 15 | Quyết định kênh | Adapter CrazyGames/GD, sửa theo QA cổng | Mô tả store tiếng Anh |

## 5. Hạn mức
- **Claude Pro:** dành cho thiết kế + việc lõi. Thẻ việc giúp mỗi chat ngắn, đọc đúng file.
- **ChatGPT Plus:** từ 12/2026 Codex, chat, tạo ảnh **dùng chung một hạn mức**. Mỗi thẻ việc gọn, không để Codex "khám phá" cả repo. Xem còn bao nhiêu ở Settings › Usage.
- Codex chạy cloud: cài sẵn `playwright` + Chrome trong cấu hình môi trường (setup script) để khỏi tốn lượt cài lại.

## 6. Prompt mẫu

### 6.1 Codex — lần đầu (kiểm môi trường, không sửa gì)
```
Đọc AGENTS.md. Không sửa file nào. Hãy:
1) Chạy python3 tools/build.py và toàn bộ tools/test_*.js (mỗi file timeout 300).
2) Thử BOT_CH=ch1 bot_play.js với timeout 240 (cài playwright nếu thiếu).
3) Build sẽ ghi lại index.html: xem git diff --stat, rồi git checkout -- index.html. Không commit gì.
4) Báo lại: lệnh nào chạy được, test nào fail sẵn, thời gian mỗi bước, môi trường còn thiếu gì.
Trả lời bằng tiếng Việt, ngắn.
```

### 6.2 Codex — giao một thẻ việc
```
Làm thẻ việc docs/codex/tasks/T11-1.md theo đúng AGENTS.md.
Nhánh: codex/t11-1. Kết thúc bằng một PR điền đủ .github/pull_request_template.md.
Không sửa ngoài phạm vi "Được sửa". Gặp điều không chắc → ghi vào mục Câu hỏi, không đoán.
```

### 6.3 Codex — soát PR của Claude
```
Soát PR #__ theo AGENTS.md (mục 4 Luật bất biến). Không sửa code, chỉ nhận xét.
Tập trung: logic có lẫn phần vẽ/Math.random không; tất định theo seed; chữ mới đủ vi+en;
hồi quy (chạy build + toàn bộ test); hiệu năng (vòng lặp mỗi khung, cấp phát trong frame);
kích thước index.html. Xếp nhận xét theo mức: Phải sửa / Nên sửa / Góp ý. Tiếng Việt, ngắn.
```

### 6.4 Claude (Sonnet) — soát PR của Codex
```
Model: Sonnet. Mục tiêu: soát và gộp PR #__ (Codex, thẻ việc T__-_).
Đọc thẻ việc trong docs/codex/tasks/, AGENTS.md, rồi diff của PR (không đọc cả repo).
Kiểm: đúng phạm vi thẻ việc, luật bất biến, test thật sự chạy, số liệu trong PR khớp khi chạy lại.
Ổn → gộp vào main. Chưa ổn → ghi comment cụ thể trên PR để Codex sửa.
Cuối chat: tóm tắt, quyết định mới, dòng cập nhật GDD (lấy từ PR, đã chỉnh).
```

### 6.5 Claude (Opus) — đầu tuần, viết thẻ việc
```
Model: Opus. Mục tiêu: lên kế hoạch tuần __ và viết thẻ việc cho Codex.
Đọc GDD mục 10 (lộ trình), 12 (còn mở), docs/codex/QUY_TRINH.md mục 4.
Tách việc: lõi/thiết kế → Claude; việc đo được → Codex (tối đa 3 thẻ, theo docs/codex/TASK_TEMPLATE.md).
Đảm bảo hai bên không sửa cùng file. Commit thẻ việc lên main.
```

### 6.6 ChatGPT — bộ icon lưới 3×2
```
Game UI icon sheet, 3:2 canvas, exact 3x2 grid (cell borders at x=1/3, 2/3 and y=1/2).
No gutters, borders, text, letters, numbers or watermark.
Uniform background #1b2426 (dark misty teal), 12% margin, same light direction (top-left) in every cell.
Style: Vietnamese folk woodblock print meets lacquer painting; muted mist greys, aged wood,
one accent of warm lantern orange. Bold silhouettes, large lit shapes, readable when shrunk to 54 px.
Original designs only, no existing game or brand characters.
Cells: [1] … [2] … [3] … [4] … [5] … [6] …
```
Sau khi tạo: tải PNG → đưa thẻ việc cho Codex cắt ảnh + nén (không tự chèn vào game nếu chưa chốt ở Phụ lục H.2).

## 7. Giữ phiên làm việc ngắn (thêm 06/12/2026)
- **Một chat = một thẻ việc = một PR.** Có tiêu chí xong đo được; đạt thì chốt, việc phát sinh ghi thành thẻ mới.
- **Vòng lặp sửa dùng đường nhanh:** `tools/qa_all.sh nhanh`, hoặc chỉ test/cảnh liên quan (`QA_ONLY='^(tên)$' node tools/qa_mobile.js vi`). QA đầy đủ + bot nhiều seed chỉ chạy một lần cuối, ưu tiên giao Codex chạy.
- **Không chạy song song** test/QA/bot trên máy ít CPU: chúng làm nhau quá giờ và sinh lỗi giả.
- **Đọc đúng file** ghi trong thẻ việc; không đọc `index.html` (bản build) hay cả `src/`.
- **Trước khi chat dài:** nếu một vòng debug chưa ra nguyên nhân sau ~3 lần thử, ghi lại giả thuyết đã loại vào PR/nhánh và mở chat mới thay vì kéo tiếp.
- Spec Kit (github/spec-kit) đã cân nhắc, không cài: `AGENTS.md` = constitution, GDD + thẻ việc = spec/plan/tasks, tiêu chí xong = converge.
