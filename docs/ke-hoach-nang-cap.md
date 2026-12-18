# Vân Đăng — Kế hoạch nâng cấp sau đánh giá (kiến nghị tổng hợp)

> Bản 3 · 18/12/2026 · Claude tổng hợp, chủ dự án duyệt.
> Gom các kiến nghị Claude đã viết trong tuần 13–17/12 ở nhiều Google Sheet và một bản soát, để có một chỗ đọc trong repo. Chi tiết, số liệu và nguồn đầy đủ vẫn ở Sheet gốc (mục 12).
> Căn cứ chung: các bản đánh giá đọc code và tài liệu ở `main` `65bd9ed` hoặc `dc5e0b1` (16–17/12), **chưa chơi trên điện thoại thật**. Điểm số là ước lượng của Claude, không phải số đo.

## Cách đọc

**Trạng thái** của từng việc:

| Nhãn | Nghĩa |
|---|---|
| **Đề xuất** | Claude kiến nghị, chủ dự án **chưa** quyết. Không phải quyết định thiết kế. |
| **Anh đã chọn** | Chủ dự án đã chọn hướng này (ghi ngày và chỗ ghi). Cốt truyện: 18/12, chủ dự án nhắn "Cốt truyện làm theo bạn đề xuất" → toàn bộ mục 2 và Q1–Q8 theo đề xuất. |
| **Trùng T13** | Đã nằm trong kế hoạch T13 chủ dự án duyệt 17/12 (GDD mục 12). Làm theo T13, không làm hai lần. |
| **Đã có** | Đã gộp vào `main` (ghi PR hoặc commit). |
| **Để 1.1** | Đã quyết dời sang sau `v1.0`. |

**Công sức** tính bằng số phiên làm (1 phiên ≈ 1 chat hoặc 1 thẻ việc), ước lượng thô của Claude.

**Đóng băng tính năng tới `v1.0`** (GDD mục 12, 16/12) vẫn giữ: mọi việc **Đề xuất** dưới đây mặc định làm **sau** `v1.0`, trừ khi chủ dự án duyệt ngoại lệ. Mỗi việc làm thành một thẻ việc riêng, ra một PR nháp, theo `AGENTS.md`.

---

## 0. Tóm tắt

| Mảng | Điểm hiện tại (ước) | Điểm sau lộ trình (ước) | Công sức mới | Nguồn |
|---|---|---|---|---|
| Cốt truyện | 7,2 | 9,0 | ~6,4 phiên | Sheet "VĐ – Nâng cấp cốt truyện" |
| Đồ họa | 4,9 | 8,9 | ~17,5 phiên | Sheet "VĐ – Nâng cấp đồ họa" |
| UI/UX | 5,1 | 8,5 | ~12 phiên | Sheet "VĐ – Nâng cấp UI/UX" |
| VFX | — (không chấm) | — | 5 việc làm trước | Sheet "VĐ – Nâng cấp VFX" |

Năm điểm chính:

1. **Game mới được kiểm bằng bot, chưa được kiểm bằng người.** Việc rẻ và quan trọng nhất là chủ dự án chơi tay trên điện thoại, đo FPS trên máy thật và cho 3–5 người chưa chơi thử (mục 7).
2. **Đồ họa là mảng thấp điểm nhất.** Quân và quái là khối hộp không mặt, chỉ 15–25 px trên màn dọc, lại chìm trong sương. Đợt A (độ rõ) rẻ; Đợt B (làm lại quân) là bước nhảy lớn nhất (mục 3).
3. **Chỉ bằng code, đồ họa khoảng 8/10 là trần.** Lên 9 cần hình vẽ tay (họa sĩ hoặc ảnh AI), tức là cần ngoại lệ luật 5 của `AGENTS.md` (mục 3, 5).
4. **Cốt truyện (chủ dự án đã chọn làm theo đề xuất, 18/12) lên ~8,9 gần như chỉ sửa dữ liệu chữ** (`vi.json`, `en.json`, `chapters.json`), không thêm chương. Ba cảnh cảm xúc lớn: thú nhận Ch.7, kết cục Vô Minh, bài ru của mẹ Linh (mục 2).
5. **Bản đồ lặp nước:** màn tập luyện, Ch.1 và Ch.2 đều là bến nước. Cách rẻ nhất là chuyển màn tập luyện và Ch.2 sang nơi không có nước (mục 1).

---

## 1. Bản đồ

Nguồn: trao đổi trong chat chính 17/12/2026 (Claude đọc `data/chapters.json`, `data/maps`, `data/tap_luyen.json` trên `main`).

| Mã | Vấn đề | Kiến nghị | Ưu tiên | Công sức | Trạng thái |
|---|---|---|---|---|---|
| BD-01 | 5 bản đồ cho 8 chương (Làng chài Ch.1 + Ch.8, Rừng cổ thụ Ch.3 + Ch.6, Chợ ma Ch.4 + Ch.7). Lúc mới chơi gặp bến nước 3 lần liền: màn tập luyện "Lối ra bến thuyền", Ch.1 làng chài, Ch.2 bến đò. | Cách rẻ nhất: chuyển **màn tập luyện** và **Ch.2** sang nơi không có nước (vd sân đình, đường làng). | Cao (5 phút đầu) | Chưa ước; cần cân bằng lại Ch.2 | Đề xuất |
| BD-02 | Như trên. | Cách đầy đủ: mỗi chương một bản đồ riêng = thêm 3 bản đồ mới, phải cân bằng lại các trận dùng chúng. | Thấp | Cao (nhiều phiên) | Đề xuất |

Câu hỏi cho chủ dự án: chọn BD-01, BD-02 hay giữ nguyên; nếu BD-01 thì nơi mới là gì.

---

## 2. Cốt truyện

Nguồn: Sheet "VĐ – Nâng cấp cốt truyện" (đọc `dc5e0b1`, 17/12). Chấm 7,2/10. Ba chỗ kéo điểm xuống: Vô Minh chỉ khoảng 6 câu và lý do lộ ra quá muộn; cảnh thú nhận Ch.7 giải quyết trong 2 câu; ba móc đã gieo chưa trả (tiếng mõ Ch.1, lẫy nỏ thần, bài ru của mẹ Linh). Sheet có tab "Ví dụ viết lại" với 4 đoạn viết thử vi + en.

| Mã | Đợt | Kiến nghị | File chính | Tác động (1–5) | Công sức | Cần quyết | Trạng thái |
|---|---|---|---|---|---|---|---|
| A1 | A · Sửa nhanh | Sửa xưng hô sai (`talk.linh.3` "em" → "con"; `ch.ch8.intro.4` Cuội "Ta" → "Tôi"); thêm test dò xưng hô Linh theo chương. | `vi.json`, `en.json`, `tools/test_xung_ho.js` (mới) | 3 | 0,3 | — | **Anh đã chọn** (18/12) |
| A2 | A | Trả móc tiếng mõ Ch.1: 1–2 câu ở `ch.ch2.intro` cho biết ai đáp mõ (đề xuất: Cuội). | `chapters.json`, i18n | 2 | 0,2 | Q3 | **Anh đã chọn** (18/12) |
| A3 | A | Viết lại 4 câu giảng luật trong miệng nhân vật (`ch.ch2.intro.2`, `ch.ch6.intro.3`, `ch.ch7.intro.4`, `ch.ch8.intro.5`) thành lời tự nhiên; luật chính xác để ở gợi ý màn hình. | i18n | 2 | 0,3 | — | **Anh đã chọn** (18/12); trùng T13 mục 4 (câu kiểu hướng dẫn → gợi ý HUD), làm theo T13 |
| B1 | B · Phản diện | Vô Minh xuất hiện sớm: cảnh 3–4 câu cuối Ch.4 (nhận tin từ đạo tặc). | `chapters.json` (ch4 outro), i18n | 4 | 0,5 | — | **Anh đã chọn** (18/12) (T13 chỉ thêm 1–2 câu cho Vô Minh / Ngư tinh; B1 làm thêm cảnh cuối Ch.4) |
| B2 | B | Viết lại outro hiệp 1 Ch.8: Vô Minh nói rõ phép tính "một đứa đổi một làng", Đăng đáp, hắn có kết cục. | `chapters.json` (ch8 `rounds[0].outro`), i18n | 5 | 0,4 | Q4 | **Anh đã chọn** (18/12) |
| B3 | B | Viết lại outro Ch.7: lời thú nhận có chỗ thở, Linh không chạy lại ôm, đổi sang xưng "cháu" ngay trong cảnh. | `chapters.json` (ch7 outro), i18n | 5 | 0,4 | — | **Anh đã chọn** (18/12); trùng T13 một phần (cảnh Linh – Đăng sau Ch.7, "Cha" → "chú") |
| C1 | C · Nhân vật phụ | 5 cuộc nói chuyện mới ở Nghỉ chân (Hùng Nỏ–Mèo, Mèo–Sư Không, Trấn–Cuội, Lam Thủy–Đăng, Sơn Nhạn–Linh), dùng khung `talk` có sẵn; bản "Support nhẹ", không cơ chế. | `nghi_chan.json`, i18n | 4 | 1 | Q5 | **Anh đã chọn** (18/12) |
| C2 | C | Trả móc lẫy nỏ thần của Hùng Nỏ: 2 câu ở outro hiệp 2 Ch.8 + 1 trang Kỷ vật. Chỉ là chuyện, không thêm sức mạnh. | `chapters.json`, i18n, `items.json` | 3 | 0,4 | — | **Anh đã chọn** (18/12) |
| C3 | C | Cho Mèo một lý do (em gái ốm ở nhờ chùa Sư Không): 3 câu nghỉ Ch.4 + 1 câu ở kết. Chi tiết do Claude đặt ra. | `nghi_chan.json`, i18n | 2 | 0,3 | Q8 | **Anh đã chọn** (18/12) |
| D1 | D · Kết và lore | Câu cuối cảnh rước đèn có 3 bản theo số đèn (0 / 1–4 / 5+). Không đổi cân bằng. | `cutscenes.json`, `chapters.json`, `src/58-cut.js`, i18n | 4 | 0,5 | Q2 | **Anh đã chọn** (18/12) |
| D2 | D | Thẻ kết từng nhân vật (9 người, 1 câu "sau đêm ấy…"), thêm câu tưởng niệm khi quân đã ngã ở Classic. | `chapters.json`, màn Hết chiến dịch, i18n | 4 | 0,8 | — | **Anh đã chọn** (18/12) |
| D3 | D | 4 trang Sổ tay mới: Đăng Viện, Đèn Trấn, Hồn lửa, Bảy cái tên (mở dần Ch.5–8); thêm 1 dòng cho trang Ngư tinh. | i18n (`lore.*`) | 3 | 0,5 | — | **Anh đã chọn** (18/12) |
| D4 | D | Trả móc bài ru của mẹ Linh ở outro hiệp 2 Ch.8; Đăng nhận ra mình hát sai lời bấy lâu. | `chapters.json`, `cutscenes.json`, i18n | 5 | 0,3 | Q8 | **Anh đã chọn** (18/12) |
| E1 | E · Tiếng Anh | Người bản ngữ soát toàn bộ chữ cốt truyện en (~4.000 chữ) + quyết tên phương Tây. | `en.json`, `docs/codex/glossary-en.md` | 4 | 0,5 | Q6, Q7 | **Anh đã chọn** (18/12) |
| E2 | E | 3–5 người chơi mới chấm theo 9 tiêu chí, kể lại cốt truyện trong 3 câu. | — | 3 | 0 | — | **Anh đã chọn** (18/12) (trùng P10, T13-14) |

Thứ tự làm: Đợt A trước (~0,8 phiên), rồi B3 + B2 + D4 (~1,1 phiên). Mỗi đợt một PR nháp. Làm trước hay sau `v1.0` chưa chốt.

**Câu hỏi đã chốt** (tab "Cần anh quyết"; chủ dự án chọn theo đề xuất, 18/12):

| Mã | Câu hỏi | Đã chốt |
|---|---|---|
| Q1 | Thêm chương mới hay giữ 8 chương, chỉ thêm thoại? | Giữ 8 chương, chỉ thêm thoại (+~1.000 chữ) |
| Q2 | Kết có đổi theo số đèn lồng không? | Có, 3 mức |
| Q3 | Ai đáp tiếng mõ Ch.1? | Cuội |
| Q4 | Số phận Vô Minh? | Sống, thả đèn của hắn vào dòng rước |
| Q5 | Có gợi tình cảm Đăng với Lam Thủy / Sơn Nhạn? | Không |
| Q6 | Có nhờ người bản ngữ đọc bản tiếng Anh? | Có (bản tiếng Anh là bản bán chính) |
| Q7 | Tên tiếng Anh kiểu phương Tây hay tên Việt? | Lai: tên Việt + biệt danh tiếng Anh |
| Q8 | Dùng chi tiết mới do Claude đặt (em gái Mèo, "mười năm" trong bài ru)? | Dùng (GDD không ghi gì trái) |

---

## 3. Đồ họa

Nguồn: Sheet "VĐ – Nâng cấp đồ họa" (đọc `65bd9ed`, 17/12; tab Đợt B cập nhật 18/12 trên `dc5e0b1`). Chấm 4,9/10. Mọi hiệu ứng mới phải tắt được ở chế độ đồ họa nhẹ và đo FPS trên điện thoại thật.

| Mã | Đợt | Kiến nghị | File chính | Tác động | Công sức mới | Cần quyết | Trạng thái |
|---|---|---|---|---|---|---|---|
| GA-01 | A · Nhìn rõ | Viền nét 1 texel quanh quân và quái (từ độ sâu + pháp tuyến), màu theo phe. | `src/20-post.js` | 5 | 1 | Xem ảnh trước/sau | Đề xuất |
| GA-02 | A | Lỗ sương quanh quân + bóng đất rõ. | `20-post.js`, `59-suong.js` | 5 | (ở VFX #1) | — | Đề xuất (= VFX-1) |
| GA-03 | A | Phân cấp sáng 60/30/10: sương mỏng trên bàn cờ, dày bên ngoài. | `29-biome.js`, `20-post.js` | 4 | (ở VFX #2) | — | Đề xuất; liên quan T13-11 |
| GA-04 | A | Ánh sáng 3 bậc trên quân + viền sáng phía quay về đèn. | `20-post.js` | 4 | 1 | — | Đề xuất |
| GA-05 | A | Đĩa nền màu phe dưới chân + thanh máu nhỏ. | `55-units.js` | 4 | (ở UX-01) | — | Một phần **Đã có** (vòng đế theo phe, 16/12); thanh máu = UX-01 |
| GA-06 | A | Tăng độ phân giải dựng hình khi máy khỏe (trần 620 → ~780 dòng), giữ chế độ nhẹ. | `20-post.js` (`R.maxIH`) | 3 | 0,5 | Anh thử FPS | Đề xuất |
| GA-07 | A | Tự phóng to khi chọn quân (ô ≥ 36 px), nút Toàn cảnh. | camera, `76-hud-focus.js` | 5 | (ở UX-02) | — | Đề xuất (= UX-02) |
| GA-08 | A | Bảng màu (LUT) riêng từng chương. | `20-post.js`, `29-biome.js` | 3 | (ở VFX #4) | — | Trùng T13-11 |
| GB-01 | B · Quân và quái | Tỉ lệ mới: đầu ~1/3 chiều cao, mặt có mắt 2 texel. | `50-rig.js`, `55-hinh-nguoi.js` | 5 | 2 | Duyệt mẫu Đăng trước | Đề xuất (brief B1 đã viết) |
| GB-02 | B | Dáng riêng từng lớp (nón lá, khăn xếp, áo tứ thân, giáo, cung, quạt); màu áo không cùng tông tối. | `55-hinh-nguoi.js`, `units.json` (`look`) | 5 | 2 | — | Đề xuất |
| GB-03 | B | Boss rõ hình: Ngư tinh, Hồ tinh, Mộc tinh, Thuồng luồng; to 1,5–2 ô. | `55-hinh-yeu.js`, `55-hinh-ma.js` | 4 | 2 | — | Đề xuất |
| GB-04 | B | Chuyển động phụ: vạt áo, khăn, tóc; tư thế chờ. | `50-rig.js`, `54-anim.js` | 4 | 1,5 | — | Đề xuất |
| GB-05 | B | Nhịp đòn: nén trước, co giãn, rung theo hướng. | `54-anim.js` | 4 | (ở VFX #3) | — | Đề xuất; liên quan T13-9 |
| GB-06 | B | Chân dung quân dựng từ mô hình mới. | `72-hud.js` | 3 | (ở UX-13) | — | Đề xuất (chân dung → 1.1 theo GDD 17/12) |
| GC-01 | C · Bàn cờ, cảnh | Chất liệu ô bằng nhiễu trong shader; lưới mờ hơn, rõ khi chọn. | `10-gfx.js`, `29-biome.js` | 4 | 1,5 | — | Đề xuất |
| GC-02 | C | Đế sa bàn: mép đất đá dày, không lơ lửng. | `29-biome.js`, `31-canh-xa.js` | 4 | 0,5 | — | Đề xuất |
| GC-03 | C | 6 cảnh nền theo brief S0–S6 (mục 8). | `29-biome.js`, `30-cay.js`, `58-anhsang.js` | 5 | (ở P1) | Duyệt ảnh S1 | S1 Bến đò **Đã có** (PR #84, gộp 17/12); còn lại Đề xuất |
| GC-04 | C | Bóng mây trôi, vệt nắng xuyên lá (Ch.3, Ch.6). | `20-post.js` | 3 | 0,5 | — | Đề xuất |
| GD-01 | D · Chất dân gian | Hậu kỳ "giấy dó": vân giấy + nét mực ở viền, tắt được. | `20-post.js` | 4 | 1 | Mức đậm nhạt | Đề xuất |
| GD-02 | D | Texture hiệu ứng vẽ tay chất Đông Hồ + flipbook. | `40-fx.js`, `57-skillfx.js` | 5 | (ở VFX #5) | **Ngoại lệ luật 5**, ai vẽ | Đề xuất |
| GD-03 | D | Khung UI dân gian và font. | `72-hud.js`, `DESIGN.md` | 5 | (ở UX-05, UX-06) | Font (luật 5) | Đề xuất |
| GD-04 | D | Bảng màu theo màu tranh dân gian (trắng điệp, đỏ son, chàm, vàng hòe), ghi vào `DESIGN.md`. | `29-biome.js`, `DESIGN.md` | 4 | 0,5 | Duyệt bảng màu | Đề xuất |
| GE-01 | E · Hình vẽ tay | Chân dung vẽ tay 6–8 nhân vật chính. | `72-hud.js`, `74-so-tay.js` | 4 | 1 (phần ghép) | Họa sĩ hay ảnh AI | Đề xuất |
| GE-02 | E | Ảnh bìa và nền màn chính vẽ tay. | `72-hud.js` | 3 | 0,5 | Như GE-01 | Đề xuất |
| GE-03 | E | Người vẽ soát dáng quân, bảng màu, texture theo một bộ hướng dẫn phong cách. | `DESIGN.md` | 5 | 1 | Có thuê họa sĩ; chi phí chưa ước | Đề xuất |
| GE-04 | E | Đo FPS trên 2–3 điện thoại thật, tối ưu. | `tools/perf_probe.js`, `20-post.js` | 4 | 1 | Mượn máy | Đề xuất (= P2) |
| GE-05 | E | 3 người chưa chơi chấm lại. | — | 5 | 0 | Tìm người | Trùng T13-14 |

Điểm ước theo đợt: A 5,8 · B 6,6 · C 7,3 · D 8,1 · E 8,9.
Đợt B đã có 7 brief dán thẳng được (B1–B7, tab "Đợt B – Brief quân & quái"). Nên chạy **B1** trước (~45 phút, chỉ Đăng + một lính giáo) và duyệt ảnh rồi mới chạy tiếp. Giới hạn: Ch.8 thêm tối đa 15% tam giác và 6 draw call, `index.html` +50 KB.

Ghi chú: luật "ảnh AI chỉ để quảng bá" là của dự án Overloaded, không tự áp cho Vân Đăng; với Vân Đăng, GDD mục 12 (06–07/12) đang ghi ảnh AI chỉ cho quảng bá và cho chân dung quái trong Sổ tay.

---

## 4. UI/UX

Nguồn: Sheet "VĐ – Nâng cấp UI/UX" (đọc `65bd9ed` + PR #86, #87, 17/12). Chấm 5,1/10. Không việc nào đổi luật chơi. Việc UI/UX đọc `DESIGN.md` trước.

| Mã | Đợt | Kiến nghị | File chính | Tác động | Công sức | Trạng thái |
|---|---|---|---|---|---|---|
| UX-01 | 1 | Thanh máu nhỏ + dấu hình theo phe (không chỉ màu) trên đầu mỗi quân. | `72-hud.js`, `55-units` | 5 | 0,5 | Đề xuất |
| UX-02 | 1 | Tự phóng to khi chọn quân (ô ≥ 36 px), nút "Toàn cảnh". | `90-main.js` | 5 | 1 | Đề xuất |
| UX-04 | 1 | Dự báo đòn: máu trước → sau, nhãn "Hạ gục" / "Có thể ngã". | `72-hud.js`, i18n | 4 | 0,5 | Đề xuất |
| UX-08 | 1 | Tiếng bấm nút, rung 10–20 ms (Android), trạng thái nhấn; có nút tắt. | `72-hud.js`, âm thanh | 3 | 0,25 | Đề xuất |
| UX-03 | 1 | Gợi ý mỗi lần một lệnh, ≤ 60 ký tự, đặt gần nút kèm biểu tượng. | i18n, `72-hud.js` | 4 | 1 | Đề xuất |
| UX-11 | 1 | Cài đặt chia nhóm (Hình, Tiếng, Trận), nút gạt; thêm "Hoạt ảnh trận". | `72-hud.js` | 3 | 0,5 | Đề xuất |
| UX-05 | 2 | Bộ khung dân gian dùng chung (mây, hồi văn vẽ bằng canvas, nền giấy dó, ấn son), ghi vào `DESIGN.md`. | `72-hud.js`, `shell.html`, `DESIGN.md` | 5 | 2 | Đề xuất |
| UX-06 | 2 | Font Be Vietnam Pro (OFL), thang cỡ chữ 12/14/16/20/28; dung lượng chưa xác minh. | `index.html`, `72-hud.js` | 4 | 0,5 | Đề xuất — **cần anh đồng ý** (luật 5) |
| UX-07 | 2 | Màn chính mới: một nút Chơi nổi bật, Ngôn ngữ vào Cài đặt. | `72-hud.js` | 4 | 0,5 | Đề xuất |
| UX-10 | 2 | Cỡ chữ Lớn (×1,15); sọc chéo cho ô nguy hiểm / ô chỉ đi qua; sửa chữ tương phản dưới 4,5:1. | `72-hud.js`, `90-main.js` | 4 | 1 | Đề xuất |
| UX-14 | 2 | Hộp thoại khung dân gian, chân dung người nói, mũi tên chạm để tiếp. | `72-hud.js` | 3 | 0,5 | Đề xuất |
| UX-15 | 2 | Làm lại bố trí nút của PR #69 trên `main` mới. | `76-hud-ngang.js`, `75-hud-gon.js` | 3 | 0,5 | Đề xuất (#69 → 1.1) |
| UX-12 | 2 | Chuyển màn mờ dần + thanh tiến độ khi tải. | `90-main.js`, `shell.html` | 2 | 0,25 | Đề xuất |
| UX-09 | 3 | Hướng dẫn chỉ tay chương 1 (làm sáng đúng ô, đúng nút). | `78-tap-luyen.js`, `36-play.js` | 5 | 1,5 | **Để 1.1** (hướng dẫn tân thủ, GDD 09/12) |
| UX-13 | 3 | Chân dung quân dựng từ mô hình 3D, thay chữ cái trên thẻ. | `72-hud.js`, `55-units` | 5 | 1,5 | **Để 1.1** (chân dung, GDD 17/12) |
| T13 | — | Chữ chồng nhau, gợi ý ≥ 13 px, icon trạng thái 2 + N (T13-1, T13-3); tua x2 (T13-2); zoom chí mạng (T13-9); hiệu ứng từng chiêu (T13-10); LUT (T13-11); màn thắng cuối (T13-13); người thật chơi thử (T13-14). | — | — | — | **Trùng T13** |

Điểm ước: Đợt 1 6,8 (~3,75 phiên) · Đợt 2 7,95 (~5,25) · Đợt 3 8,5 (~3).

---

## 5. VFX

Nguồn: Sheet "VĐ – Nâng cấp VFX" (đọc `65bd9ed`, 17/12). Nghiên cứu, chưa sửa code. Nền hậu kỳ đã khá tốt (SSAO, sương theo độ cao, DoF, bloom, dither, hạt theo lô, hit-stop); thiếu là **độ rõ** và **chất riêng**. Thư viện hạt ngoài (three.quarks, three-particles) cần three.js ≥ r182 (VĐ đang r170) và vướng luật 5, nên chỉ đọc để học.

**Làm trước, theo thứ tự:**

| Mã | Kiến nghị | Vì sao | Công sức | Trạng thái |
|---|---|---|---|---|
| VFX-1 | Lỗ sương quanh quân + bóng đất rõ | Sửa đúng điểm yếu dễ thấy nhất (quân chìm trong sương) | Thấp | Đề xuất (= GA-02) |
| VFX-2 | Phân cấp sáng 60/30/10 | Chỉ chỉnh số bloom, sương | Rất thấp | Đề xuất (= GA-03) |
| VFX-3 | Nhịp đòn: nén trước, co giãn, rung theo hướng, khung đảo sáng khi chí mạng | Đòn đánh là thứ xem nhiều nhất | Thấp | Đề xuất; liên quan T13-9 |
| VFX-4 | LUT màu riêng từng chương | Mỗi chương một khí sắc, rẻ | Thấp | Trùng T13-11 |
| VFX-5 | Bộ texture hiệu ứng vẽ tay chất dân gian (6–8 hình trong một atlas) + flipbook | Bước nhảy bản sắc lớn nhất | Cao (1–2 tuần gồm vẽ) | Đề xuất — **cần ngoại lệ luật 5** |

**Hiệu ứng riêng cho từng chiêu** (tab "Từng chiêu", "Ý tưởng chiêu"): 14 chiêu đang dùng hiệu ứng chung hoặc sai (nhiều chiêu rơi về đốm hồi máu xanh lá; Trừ Tà và Đá Lở có thể hiện lửa xanh của Hỏa). 13 chiêu cần hiệu ứng mới: Đèn Dẫn, Trấn Hỏa, Đèn Hộ Mệnh, Che Chắn, Yểm Hộ, Nghi Binh, Tụng Kinh, Tịnh Tâm, Dựng Vách, Nâng Đất, Thạch Giáp, Trừ Tà, Đá Lở (Chữa giữ đốm xanh). Ưu tiên cao nhất: Đèn Dẫn, Sét Ướt; tiếp theo Yểm Hộ, Nghi Binh, Đầu bay.
Quy ước màu đề xuất: hồi máu xanh lá · khiên vàng · tăng chỉ số đỏ cam + mũi tên lên · giảm chỉ số tím + mũi tên xuống · đất nâu xám · nước lam · lửa của Đăng xanh lam · trừ tà đỏ son + vàng kim.
Trạng thái: phần "hiệu ứng hình cho chiêu chỉ có băng chữ" **Trùng T13** (T13-10); quy ước màu và từng ý tưởng là Đề xuất. Ý nâng lối chơi đi kèm từng chiêu chỉ là đề xuất, không đổi luật.

**Ba bản thử đề xuất** (tab "Đề xuất thử", mỗi bản một PR nháp để thử trên điện thoại):
1. Công tắc `#fxtest` bật/tắt lỗ sương + phân cấp sáng, không đổi mặc định game.
2. Một texture khói mây cuộn vẽ tay + flipbook cho kỹ năng Hỏa (cần ngoại lệ luật 5).
3. Nhịp mới cho một đòn chí mạng, tắt cùng nút Rung.

---

## 6. Tính năng đặc trưng (đã chọn, để 1.1)

Nguồn: Sheet "VĐ – Tính năng đặc trưng" (tab "Tính năng chọn", "Phép xưa – boss và manh mối", "Đèn lùi lượt"). Các cơ chế này đã có PR (#69–#73, #82) nhưng **chưa gộp**: GDD mục 12 (17/12) ghi **để 1.1**.

| Mã | Tính năng | Tóm tắt | Trạng thái |
|---|---|---|---|
| TN1 | Phép xưa | Mỗi boss có một cách hạ theo đúng truyền thuyết; tìm manh mối trong Sổ tay và lời Cuội; làm đúng thì boss mất cơ chế mạnh nhất, có cảnh riêng. Không làm vẫn thắng cách thường. | Anh đã chọn (4 boss, chia 2 đợt) · **Để 1.1** |
| TN2 | Lời phét của Cuội | Từ Ch.2, mỗi chương Cuội cược 2 điều; làm được thì đóng dấu "Phét… mà thật!", hỏng thì Cuội chữa thẹn. Thưởng nhỏ, không bắt buộc, không cộng đèn lồng. | Anh đã chọn · **Để 1.1** |
| TN3 | Đèn kéo quân (lùi lượt) | Lùi lượt bằng "Dầu Đa Thần", tối đa 3. | Anh đã chọn · **Để 1.1** |
| TN4 | Yêu khí Hồ tinh | +3 khi chơi Classic, +2 ở Casual. | Anh đã chọn · **Để 1.1** |

Rủi ro đã ghi ở Sheet: phép quá mạnh làm Ch.8 hết căng (giữ đội chuẩn ≤ 95% thắng), người nước ngoài khó đọc manh mối (manh mối 2 tầng), câu hài khó dịch.

---

## 7. Hoàn thiện trước khi đưa người lạ chơi

Nguồn: Google Doc "Vân Đăng – Soát người chơi khó tính và kế hoạch hoàn thiện" (13/12, căn cứ GDD 0.40). Một phần đã được làm hoặc đã có trong T13 từ đó tới nay; cột trạng thái ghi theo GDD mục 12 hiện tại.

**Phải có (P1–P10):**

| Mã | Việc | Xong khi | Trạng thái |
|---|---|---|---|
| P1 | Chủ dự án chơi tay Ch.1 → Ch.3 và Ch.7 trên điện thoại thật, ghi chỗ khó chịu | Có bảng ghi chú chương, phút, lỗi | Đề xuất (việc của anh) |
| P2 | Đo FPS trên 2 máy thật (iPhone, Android tầm trung); thấp thì làm chế độ nhẹ | Ch.1 và Ch.8 hiệp 2 ≥ 30 FPS trung bình | Đề xuất (= GE-04) |
| P3 | Hướng dẫn 5 bước Ch.1 | 3/3 người chưa chơi bắt đầu lượt đầu ≤ 30 giây | **Để 1.1** (= UX-09) |
| P4 | Sửa mở đầu Ch.1: cảnh cháy làng ~6 giây, lần hạ gục đầu trong lượt 1–2, giải mâu thuẫn đèn tắt | Thấy 1 lần hạ gục có hit-stop trong ≤ 2 phút | Đề xuất |
| P5 | Vùng nguy hiểm toàn quân (một nút) | Test so ô đỏ đúng 100% ở 8 chương | **Để 1.1** (GDD 07/12) |
| P6 | Màn thua nói còn thiếu gì + chơi lại từ đầu lượt | Mọi kiểu thua hiện 1 dòng tiến độ đúng | Đề xuất |
| P7 | Ch.7: đếm lượt còn lại rõ, cảnh báo 3 lượt cuối | Thua do hết lượt < 5% trận | Đề xuất |
| P8 | Chân dung 9 nhân vật trong hội thoại | 9/9 có chân dung | **Để 1.1** (= UX-13, GE-01) |
| P9 | Soát tiếng Anh: rút gọn 76 chuỗi dài, người đọc tiếng Anh chơi Ch.1–2 | 0 chuỗi HUD dài hơn bản Việt trên 40% | Đề xuất (= E1) |
| P10 | 3–5 người lạ chơi thử, quay màn hình | ≥ 2/3 muốn chơi tiếp sang Ch.2 | Trùng T13-14 |

**Nên có (N1–N8):** N1 cảnh Vô Minh bắt Linh (cuối Ch.6) + dân làng trong cảnh kết · N2 thăng class đổi hình + 1 kỹ năng hoặc vũ khí mới · N3 gói đánh bóng hình (rương mở đổi hình, triều có hoạt ảnh, quân bị cuốn trượt đi, Quỷ nhập tràng dậy đúng lúc, icon không chồng) · N4 báo rõ số đèn lồng trước Ch.8 · N5 3 ô lưu (**Để 1.1**) · N6 đo thời lượng thật mỗi chương · N7 sự kiện phân tích · N8 đồ vật trẻ nhỏ dưới chân tháp Ch.5–6. Trạng thái: Đề xuất, trừ phần đã nằm trong T13 (hoạt ảnh triều dâng, icon trạng thái 2 + N).

**Phát hành và kiếm tiền** (Sheet "VĐ – Tính năng đặc trưng", tab "Kiếm tiền", 15/12): kiếm được nhưng nhỏ. Đường đề xuất không tốn tiền: Poki trước (như Phụ lục đã chốt) → nếu bị từ chối thì CrazyGames + itch.io (bản web miễn phí, nút ủng hộ). Steam và di động để sau khi bản web có số liệu. Hiện chưa đủ điều kiện gửi cổng nào: cần P1–P10, nhất là FPS trên máy thật. Trạng thái: Đề xuất.
Dòng đề xuất sửa Phụ lục phát hành: độc quyền web của Poki mặc định **5 năm** (Phụ lục đang ghi 7 năm; theo trang Poki đã mở 15/12/2026).

---

## 8. Brief dựng cảnh (dán vào Codex hoặc Claude Code)

| Bộ | Nội dung | Trạng thái |
|---|---|---|
| P1 – Cảnh nền S0–S6 | S0 công cụ chụp ảnh cảnh nền · S1 Bến đò sương (Ch.2) · S2 Làng chài đêm Trung thu (Ch.1, Ch.8) · S3 Rừng cổ thụ (Ch.3, Ch.6) · S4 Chợ ma (Ch.4, Ch.7) · S5 Đầm Hồ tinh (Ch.5) · S6 Đêm quê, trại nghỉ. Dựng bằng code, giữ WebGL r170, +50 KB mỗi lần, tắt được ở chế độ nhẹ. | S1 **Đã có** (PR #84); còn lại Đề xuất |
| P2 – Video cine cảnh nghỉ | Video riêng cho trailer / trang Steam / mạng xã hội, **không** đưa vào game. C1 lửa trại sau Ch.1 (30–45 giây), chạy trên máy của chủ dự án; code trong `tools/cine/`, không commit video. | Đề xuất |
| Đợt B – Quân & quái | 7 brief B1–B7 cho GB-01…GB-06 (mục 3). | Đề xuất (chạy B1 trước) |

---

## 9. Chỗ trùng giữa các nguồn

Để không làm hai lần:
- Lỗ sương quanh quân: GA-02 = VFX-1. Phân cấp sáng: GA-03 = VFX-2.
- Nhịp đòn: GB-05 = VFX-3 ≈ T13-9 (zoom chí mạng) · brief B6.
- LUT theo chương: GA-08 = VFX-4 = T13-11.
- Thanh máu, đĩa nền: GA-05 = UX-01 (vòng đế theo phe đã có 16/12).
- Tự phóng to khi chọn quân: GA-07 = UX-02.
- Chân dung: GB-06 = UX-13 = GE-01 = P8 · brief B7 → 1.1.
- Khung UI và font: GD-03 = UX-05 + UX-06.
- Texture vẽ tay: GD-02 = VFX-5.
- Người thật chơi thử: E2 = GE-05 = P10 = T13-14.
- FPS máy thật: GE-04 = P2.
- Soát tiếng Anh: E1 = P9.
- Hướng dẫn tân thủ: UX-09 = P3 → 1.1.

---

## 10. Những quyết định đang chờ chủ dự án

Cốt truyện (Q1–Q8) đã chốt ngày 18/12, xem mục 2.

1. **Bản đồ:** BD-01 (chuyển tập luyện + Ch.2 khỏi nước), BD-02 (thêm 3 bản đồ) hay giữ nguyên.
2. **Luật 5 `AGENTS.md`:** có cho ngoại lệ với hình tự vẽ / họa sĩ (GD-02, VFX-5, GE-01…03) và font Be Vietnam Pro (UX-06) không.
3. **Hình vẽ tay:** thuê họa sĩ hay dùng ảnh AI cho chân dung và bìa (GE-01, GE-02); chi phí chưa ước.
4. **Đồ họa Đợt B:** chạy brief B1 và duyệt ảnh mẫu Đăng.
5. **VFX:** cho làm 3 bản thử không; làm hiệu ứng 13 chiêu cả lô hay lô đầu 7 chiêu.
6. **UI/UX:** bắt đầu Đợt 1 trong PR nháp, cả 3 đợt, hay chưa.
7. **Đường đi của game:** đi tiếp tới phát hành (Poki / web) hay dừng ở `v1.0` để dồn sức cho dự án khác — quyết định có làm P8, N2, Đợt D–E đồ họa hay không.
8. **Người chơi thử:** tìm 3–5 người chưa chơi (P10).

---

## 11. Rà soát thiếu / thừa (18/12)

Rà lại toàn bộ tài liệu này với GDD 0.45, Phụ lục phát hành và `AGENTS.md` trên nhánh này. Đây vẫn là **đề xuất**.

### 11.1 Còn thiếu (xếp theo ưu tiên)

| Mã | Thiếu gì | Vì sao cần | Kiến nghị | Công sức |
|---|---|---|---|---|
| TH-1 | **Âm thanh** không có mục nào trong kế hoạch. | Nhạc và tiếng đều tự tổng hợp bằng WebAudio (`src/80-audio.js`). GDD mục 12 (05/12) còn ghi "nghe thử nhạc trên điện thoại thật" chưa làm. Hiệu ứng chiêu mới (mục 5) và nhịp đòn mới cần tiếng đi kèm, nếu không hình đẹp hơn mà nghe vẫn như cũ. | Gộp vào P1: anh nghe trên loa điện thoại khi chơi tay, ghi chỗ chói, nhỏ hoặc lặp. Sau đó một thẻ việc "tiếng cho chiêu mới" đi cùng lô hiệu ứng chiêu. | 0,5–1 phiên |
| TH-2 | **Ngân sách hiệu năng** cho các việc đồ họa. | Viền nét, LUT, giấy dó, độ phân giải cao hơn, lỗ sương đều chồng thêm bước hậu kỳ. Từng việc qua +50 KB, nhưng cộng lại có thể làm điện thoại tầm trung tụt dưới 30 FPS. P2 chỉ đo một lần. | Đo P2 **trước** Đợt A đồ họa; đặt mức tối thiểu (vd Ch.8 hiệp 2 ≥ 30 FPS) làm điều kiện gộp cho mỗi PR đồ họa/VFX; ghi rõ chế độ nhẹ tắt những gì. | 0,5 phiên + máy thật |
| TH-3 | **Gói gửi cổng game** (Poki, CrazyGames). | Phụ lục ghi cần icon, ảnh bìa, ảnh chụp, video, mô tả tiếng Anh, chính sách quyền riêng tư và sự kiện phân tích. Kế hoạch chỉ có GE-02 (bìa) và P2 (video). | Một mục riêng "gói gửi cổng", chỉ làm nếu anh chọn đi tiếp tới phát hành (mục 10, câu 7). | 1–1,5 phiên |
| TH-4 | **Soát cân bằng và tiếng Anh sau khi sửa.** | Cốt truyện đã chốt thêm ~1.000 chữ vi (cần cả en, luật 3) và cảnh mới; Đợt B đổi dáng quân có thể đổi tầm nhìn của người chơi. Chưa có bước chạy lại `tools/sim_balance.js`, `tools/i18n_audit.js` và bot sau mỗi đợt. | Mỗi đợt cốt truyện và đồ họa kết thúc bằng: test đủ, bot 8 chương, `i18n_audit`, đội chuẩn ≤ 95% thắng Ch.8. E1 (người bản ngữ đọc) để **sau** khi xong chữ mới, không đọc hai lần. | Gộp trong từng PR |
| TH-5 | **Giảm chuyển động** (trợ năng). | T13-9 và VFX-3 thêm zoom, rung khi chí mạng; UX-02 thêm tự phóng to. Người dễ chóng mặt cần tắt được. Chưa có kiểm tra mù màu cho quy ước màu mới (xanh lá hồi máu cạnh đỏ cam tăng chỉ số). | Gộp vào UX-11: một nút "Giảm chuyển động" tắt zoom, rung, tự phóng to; soát quy ước màu mục 5 với mô phỏng mù màu, mỗi loại có thêm hình (mũi tên, khiên), không chỉ màu. | 0,25 phiên |

Đã có chỗ khác nên không tính là thiếu: phân tích (N7), hướng dẫn tân thủ (UX-09/P3 → 1.1), lưu nhiều ô (N5 → 1.1), soát tiếng Anh (E1/P9), người chơi thử (P10).

### 11.2 Thừa hoặc trùng — nên gộp

Ngoài các cặp đã ghi ở mục 9:

| Gộp | Thành một việc |
|---|---|
| **B1** (Vô Minh xuất hiện cuối Ch.4) + **N1** (Vô Minh bắt Linh cuối Ch.6) + T13 (1–2 câu cho Vô Minh) | Một "mạch Vô Minh" viết cùng một lần, cùng B2, để lời hắn khớp từ Ch.4 tới Ch.8. |
| **A3** + **UX-03** (gợi ý ≤ 60 ký tự) + T13 mục 4 (câu kiểu hướng dẫn → gợi ý HUD) | Một việc: chuyển câu giảng luật ra gợi ý màn hình và viết lại câu thoại. Làm theo T13. |
| **GD-04** (bảng màu dân gian) + **UX-05** (khung UI) + **GE-03** (họa sĩ soát) + quy ước màu chiêu (mục 5) | Một "bộ hướng dẫn phong cách" trong `DESIGN.md`, viết một lần rồi các việc sau theo nó. |
| **GB-06** / **UX-13** (chân dung từ mô hình) và **D2** (thẻ kết từng nhân vật) | D2 làm bằng chữ trước; khi có chân dung (1.1) thì gắn vào, không làm chân dung riêng cho thẻ kết. |
| **N3** (đánh bóng hình) | Phần icon và triều đã thuộc T13; phần còn lại (rương, quân bị cuốn, Quỷ nhập tràng) gộp vào lô VFX. |

### 11.3 Ít giá trị so với công sức — nên bỏ hoặc để sau

- **BD-02** (3 bản đồ mới): công lớn nhất trong mảng bản đồ, phải cân bằng lại. BD-01 giải quyết đúng chỗ khó chịu (5 phút đầu). Đề xuất bỏ BD-02, hoặc để 1.1.
- **GA-06** (tăng độ phân giải): lợi ít, đè thẳng lên FPS. Chỉ làm khi P2 cho thấy còn dư.
- **GC-04** (bóng mây), **UX-12** (chuyển màn), **UX-07** (màn chính mới): nhỏ, để cuối.
- **P2 video cine** và **GE-01…03** (hình vẽ tay): chỉ có nghĩa nếu đi tiếp tới phát hành; nếu dừng ở `v1.0` thì bỏ.
- **N2** (thăng class đổi hình): nếu làm Đợt B (dáng quân mới) thì làm N2 **sau** Đợt B, không thì làm hai lần.

### 11.4 Xung đột với luật và với nhau

- **Luật 5 `AGENTS.md`** (không thêm asset, font ngoài) chặn UX-06, GD-02, VFX-5, GE-01…03. Cần anh cho ngoại lệ trước khi giao thẻ việc.
- **Luật 4** (không đổi nội dung chương trừ khi thẻ việc nói rõ): mỗi việc cốt truyện đã chốt phải có thẻ việc ghi rõ được sửa thoại chương nào.
- **Luật 9** (+50 KB mỗi PR): font Be Vietnam Pro và bộ texture vẽ tay có thể vượt (dung lượng chưa xác minh) → thẻ việc phải ghi ngưỡng riêng.
- **Đóng băng tính năng tới `v1.0`**: hầu hết việc ở đây là sau `v1.0`; cần anh nói việc nào được làm sớm.
- **Đợt B (dáng quân mới) với UX-13 và N2**: chân dung và hình thăng class phải làm sau Đợt B.
- **GA-06, GD-01, GA-01 với P2**: thêm bước hậu kỳ ngược với mục tiêu FPS trên máy yếu (xem TH-2).

### 11.5 Thứ tự đề xuất

1. **Anh chốt đi tiếp tới phát hành hay dừng ở `v1.0`** (mục 10, câu 7): quyết định này bỏ hoặc giữ cả nhóm việc (hình vẽ tay, video, gói gửi cổng).
2. **Xong T13** (đã duyệt) + **cốt truyện Đợt A** (đã chốt, rẻ).
3. **Anh chơi tay trên điện thoại** (P1) kèm nghe âm thanh (TH-1) và **đo FPS** (P2, TH-2): rẻ, và cho số để quyết các bước sau.
4. **Cốt truyện B3 + B2 + D4** và mạch Vô Minh (B1 + N1).
5. **Một chuỗi "nhìn rõ"**: Đồ họa Đợt A + VFX-1…4 + UI/UX Đợt 1 + Giảm chuyển động (TH-5), mỗi PR qua mức FPS.
6. **3–5 người lạ chơi thử** (P10).
7. Sau đó mới quyết Đợt B, các việc cần ngoại lệ luật 5, BD-01, và (nếu phát hành) gói gửi cổng + E1.

---

## 12. Nguồn

| Tài liệu | Ngày | Link |
|---|---|---|
| VĐ – Nâng cấp cốt truyện | 17/12/2026 | https://docs.google.com/spreadsheets/d/1nuNARMOjRkxPQIzfOqMtW4S-mI_6EM_Em_P4dCrmqUU |
| VĐ – Nâng cấp đồ họa (tab Đợt B brief: `gid=6`) | 17–18/12/2026 | https://docs.google.com/spreadsheets/d/10NwjcXLlyoFOGqYSL_78c0sIpsYDxJCWvlD8l3pvrn8 |
| VĐ – Nâng cấp UI/UX | 17/12/2026 | https://docs.google.com/spreadsheets/d/10wV6wD-HrwWpEkihLUIxjH6o3v7lLnS-AzLtl5XNtVk |
| VĐ – Nâng cấp VFX | 17/12/2026 | https://docs.google.com/spreadsheets/d/13Bm3BVvr3Jp72f20uJovQ9bbaSVgX_3pg0F1xJLOtjE |
| VĐ – Tính năng đặc trưng (Kiếm tiền `gid=7`, P1 `gid=8`, P2 `gid=9`) | 15–17/12/2026 | https://docs.google.com/spreadsheets/d/1clXn5BQGC0nvhFCfpjpljCjG-4f8JRJTMbnv6DDLVGA |
| Vân Đăng – Soát người chơi khó tính và kế hoạch hoàn thiện | 13/12/2026 | https://docs.google.com/document/d/1MbxMAc3CbVqn7bD9vLbIRvHaRdyFMwFS-clfLst_AEA |
| Ghi chú bản đồ (chat chính) | 17/12/2026 | — |
| Kế hoạch T13 đã duyệt | 17/12/2026 | GDD mục 12 |

Các Sheet là tài liệu riêng của chủ dự án, chỉ người được chia sẻ mới mở được.
