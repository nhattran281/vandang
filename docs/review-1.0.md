# Rà soát độc lập trước Vân Đăng 1.0

Mốc kiểm tra là `main` tại `e05d4912ed4f5c93b9d01f902510b27b1ba7b929`. Đối chiếu AGENTS.md mục 4, GDD mục 10 và 12/12.1, Phụ lục F và H. Báo cáo T12-6 nằm trên nhánh `codex/t12-6` tại `2927ba9680f03f754b94629124572cfd58b97306`. Kết quả T12-6 được dùng làm đối chứng vì cùng SHA, kết quả chạy mới nằm ở bảng dưới. PR này chỉ gồm báo cáo.

## Phải sửa trước 1.0

1. **Bảng thông tin che ô Đầu bay ở Ch.7, màn ngang.** T12-6 gọi đây là lỗi bảng dự báo. Ảnh mới xác định tấm che là bảng thông tin ô/quân, hiện tên ô, địa hình và chỉ số Đầu bay. T12-6 ghi cùng lỗi ở vi/en, tâm ô (295,242) nằm trong bảng [59,181,420,176]. Đây là tiêu chí bảo vệ vùng mục tiêu ở GDD mục 10/12 và `tools/qa_mobile.js:183–184`. Sửa chỗ đặt bảng rồi chạy lại `QA_ONLY='^daubay7$'` ở cả hai ngôn ngữ và kiểm tra chạm trên máy thật. Xem phần kết quả mới để phân biệt tái hiện với đối chứng.
2. **Bản phát hành HTML độc lập thiếu nguyên văn thông báo MIT của three.js.** `index.html:61` có dòng copyright và SPDX, còn toàn văn MIT của three.js chỉ nằm trong `vendor/LICENSE-three.txt`. `tools/build.py:9–25,79–81` nhúng mã three.js và không nhúng tệp notice. Khi phân phối một tệp HTML, kèm đầy đủ thông báo bản quyền và quyền sử dụng của three.js trong chính tệp đó. Xác nhận riêng quyền cấp phép phần mã mới của Vân Đăng nếu sẽ phân phối mã nguồn với tuyên bố MIT.
3. **Ranh giới logic/phần vẽ và I/O chưa đạt AGENTS.md mục 4.** `src/35-board.js:187–189,211–212,227–228` dựng đối tượng THREE ngay trong dải 34–39. Đây là mô-đun hiển thị theo chức năng. Chuyển sang dải hiển thị với thứ tự nạp phù hợp, giữ hành vi bàn cờ. `src/39-save.js:650–662` có nhánh mặc định gọi `localStorage` và `Date.now()`. Đồng hồ chỉ đóng dấu bản lưu theo cách gọi hiện tại, chưa thấy ảnh hưởng kết quả trận. Đưa I/O và đồng hồ mặc định tới điểm khởi tạo, giữ khả năng truyền backend/clock giả.
4. **Cổng Ch.8 chưa có đủ bằng chứng để ký duyệt.** GDD 12 ghi đội chuẩn **có đèn thắng 87%**, dưới mục tiêu **≥90%**. Mốc này cần đo lại trên bản phát hành hoặc được chủ dự án chấp thuận thay đổi bằng văn bản. Cần thêm bot Ch.8 chạy trọn cả hai hiệp và đo FPS/chạm mục tiêu trên điện thoại thật theo Phụ lục H.3. Kết quả chạy Cloud quá giờ được ghi riêng, không quy thành lỗi game.

## Nên sửa

- **Art pass H.1 chưa đạt quy định đặt bảng màu trong dữ liệu.** Palette biome nằm trong `src/29-biome.js`; nhiều màu HUD viết trực tiếp ở `src/72-hud.js:27–28,62,272–273`. Màu nền tối và điểm vàng ấm đã có. Tỷ lệ 60/30/10 và việc cấm neon trên mọi menu cần ảnh đối chiếu từng trạng thái; kiểm tra mã riêng lẻ chưa đủ để xác nhận thẩm mỹ.
- **H.2/H.3 mới xác minh được một phần.** Biểu tượng dựng từ dữ liệu đường vẽ và Canvas (`data/icons.json`, `src/72-hud.js:172`); kiểm tra độ rõ ở ≤54 px và đồng nhất nét cần xem thiết bị thật. Nước có dữ liệu độ sâu và bọt bờ (`src/35-board.js:60,93–95`, `src/58-anhsang.js:105`). Shader phối màu theo `smoothstep` (`src/10-gfx.js:223–228`), nên chưa đạt yêu cầu dùng hấp thụ Beer–Lambert ở H.3. Có shadow map và vật liệu ma tắt đổ bóng (`src/20-post.js:28`, `src/55-hinh-ma.js:9`); chưa xác nhận bóng decal mềm cho từng nhà/cây/quân và bóng ma nhạt hơn. Đo cấu hình nhẹ và ánh sáng lạnh–ấm trên máy thật trước art pass gửi cổng game.
- **Ô khuất khi xoay Ch.5.** GDD 12 ghi tối đa bốn ô ở góc xoay ngoài góc gốc, tại độ ngẩng 56°. Xác minh đường thao tác xoay về góc gốc hoặc xử lý vật che nếu có ô bắt buộc. GDD 12 cũng ghi icon trạng thái có thể chồng nhau.
- **Sổ tay và hoạt cảnh còn phần trình bày.** `src/73-hud-nghi.js:75` dùng `.text`; dữ liệu `.body` và `loreInfo` đã có. Chưa tìm thấy tranh Oger trong cây Git của SHA này và thẻ chưa hiển thị tranh. Đây là mục tuần 12 cần hoàn thiện hoặc ghi nhận hoãn khỏi 1.0. Nếu đưa tranh vào, xác minh từng bản quét gốc 1908–1911 được phép phân phối và ghi tên sách, năm, nguồn quét, giấy phép từng ảnh. Phụ lục F loại bản in lại EFEO 2009.
- **Nội dung và cân bằng.** Ch.6 đã có hội thoại bắt Linh nhưng chưa có hoạt cảnh dựng riêng. Cân bằng đội chuẩn Ch.1–4 (T12-3), câu nhạc sáo, demo AI và lựa chọn về thẻ Sổ tay là các việc còn mở tuần 12. Chốt phạm vi rõ trước gắn nhãn 1.0. Sửa Chuyện phét của Hùng Nỏ/Sư Không trong Classic nếu tái hiện người đã mất vẫn có lời thoại. Các mục hướng đứng, Support, Vùng Chết Ch.7 và vật phẩm thăng class có thể chốt sau nếu phạm vi 1.0 giữ luật hiện tại.

## Góp ý và kiểm tra tĩnh

- **Tất định.** Không thấy `Math.random()` trong 14 mô-đun 34–39. Core dùng Mulberry32 có seed, `src/34-core.js:8–16`. `Date.now()` trong dải này có một điểm dùng thực thi ở lưu game như nêu trên. `src/90-main.js:102` tạo seed ở biên bắt đầu chiến dịch.
- **Chữ vi/en.** 1.027 khóa công khai mỗi bản. Đối chiếu bộ khóa, kiểu chữ, giá trị rỗng và tham số. Test i18n bên dưới kiểm thêm khóa tham chiếu tĩnh và dữ liệu. Các độ dài tiếng Anh được GDD 12 nêu là mục kiểm đọc trên thiết bị, không phải thiếu bản dịch.
- **Kích thước.** Tệp Git và build sạch đều **2.084.507 byte**, so khớp từng byte. SHA-256 `b752a5370641755b327c4b66129ac6e54a1291f7e1d2203541c196191a2e2115`. Dòng stdout của `build.py` đếm ký tự Python, lấy `wc -c` làm số byte.
- **Giấy phép và ghi công.** MIT của Cinderwatch có nguyên văn trong HTML và `LICENSE`. README ghi công Cinderwatch, three.js, GSAP, Kenney CC0 và hai nguồn tham khảo. Header GSAP 3.15.1 có trong HTML và khớp tệp vendor. `vendor/LICENSE-gsap.txt` dẫn Standard No Charge License, cần giữ dấu bản quyền và đối chiếu điều khoản hiện hành khi phát hành. Lần truy cập URL điều khoản từ Cloud trả HTTP 403. Ba nhánh ảnh T12-8/T12-9 và `claude/quai-3d` không thuộc bản đã kiểm.
- **Đối chứng T12-6.** 38/38 test Node đạt. Bot Ch.1 quá giờ hai lần, Ch.2 bị dừng, Ch.3–8 chưa chạy. QA chọn `daubay7|nghiso`: vi/en mỗi bản 5/6, không có lỗi console và có một cảnh bảng che ô. Các số này là báo cáo cũ trên cùng SHA.

## Cách chạy và bàn giao

Log riêng từng bước tại `/workspace/vandang-review-logs`. Trình chạy `run.sh` dùng bản sao từ `git archive`, Chromium và Playwright của Cloud. Máy chủ Python bind `127.0.0.1:8767`. Chỉ đổi biểu thức URL `file://` thành HTTP, giữ hash trong hai bản sao `bot_play.js` và `qa_mobile.js` ngoài repo. Mỗi phép đo chạy tuần tự. Ảnh đối chứng màn ngang ở `qa-ngang-daubay7-duyet.jpg` trong thư mục log.

- Build `timeout 60 python3 tools/build.py`. Mỗi bài Node `timeout 300 node tools/test_*.js` theo từng tệp.
- Bot `BOT_CH=chN CHROME=/usr/bin/chromium timeout 240 node tools/bot_play.js 42`, một chương mỗi lần, giới hạn trong bot 180 giây.
- QA `CHROME=/usr/bin/chromium timeout 300 node tools/qa_mobile.js vi`, tiếp theo `en`. Lượt trọng điểm dùng `QA_ONLY='^(daubay7|nghiso)$'` và timeout 180.
- Đọc `results.tsv` và `current` để tiếp tục từ chỗ dừng. Nếu QA đầy đủ quá giờ, chia theo sáu nhóm `QA_ONLY` của T12-6, rồi kiểm tra chạm ô với `QA_ONLY=tiles`. Giữ vi/en tách riêng. Cần xác minh hiệu năng thực trên điện thoại vì SwiftShader không đại diện thiết bị.

## Kết quả chạy mới

### Build và QA mobile

| Bước | Kết quả | Giây | Số liệu hoặc ghi chú |
| --- | --- | ---: | --- |
| `build` | Đạt | 0 | Khớp bản Git, 2.084.507 byte. |
| `qa-vi-trong-diem` | Lỗi (1) | 95 | 5/6 trạng thái đạt · lỗi console: 0 bảng che ô (295,242) bảng [59,181,420,176] |
| `qa-en-trong-diem` | Lỗi (1) | 93 | 5/6 trạng thái đạt · lỗi console: 0 bảng che ô (295,242) bảng [59,181,420,176] |
| `qa-vi` | Chưa chạy | — | — |
| `qa-en` | Chưa chạy | — | — |

### Toàn bộ test Node

| Bước | Kết quả | Giây | Số liệu hoặc ghi chú |
| --- | --- | ---: | --- |
| `test_ai.js` | Đang chạy khi chụp báo cáo | — | — |
| `test_ai_dung_cho.js` | Chưa chạy | — | — |
| `test_anhsang.js` | Chưa chạy | — | — |
| `test_anim.js` | Chưa chạy | — | — |
| `test_camera.js` | Chưa chạy | — | — |
| `test_cay.js` | Chưa chạy | — | — |
| `test_ch4.js` | Chưa chạy | — | — |
| `test_ch5.js` | Chưa chạy | — | — |
| `test_ch6.js` | Chưa chạy | — | — |
| `test_ch7.js` | Chưa chạy | — | — |
| `test_ch8.js` | Chưa chạy | — | — |
| `test_chapter.js` | Chưa chạy | — | — |
| `test_combat.js` | Chưa chạy | — | — |
| `test_core.js` | Chưa chạy | — | — |
| `test_cut.js` | Chưa chạy | — | — |
| `test_dao_tac.js` | Chưa chạy | — | — |
| `test_data.js` | Chưa chạy | — | — |
| `test_hinh.js` | Chưa chạy | — | — |
| `test_hud.js` | Chưa chạy | — | — |
| `test_i18n.js` | Chưa chạy | — | — |
| `test_icons.js` | Chưa chạy | — | — |
| `test_ky_nang.js` | Chưa chạy | — | — |
| `test_ky_vat.js` | Chưa chạy | — | — |
| `test_level.js` | Chưa chạy | — | — |
| `test_nghi_chan.js` | Chưa chạy | — | — |
| `test_nhac.js` | Chưa chạy | — | — |
| `test_nhac_khi.js` | Chưa chạy | — | — |
| `test_pick_tide.js` | Chưa chạy | — | — |
| `test_quai.js` | Chưa chạy | — | — |
| `test_save.js` | Chưa chạy | — | — |
| `test_sim_chuan.js` | Chưa chạy | — | — |
| `test_skillfx.js` | Chưa chạy | — | — |
| `test_skills.js` | Chưa chạy | — | — |
| `test_status.js` | Chưa chạy | — | — |
| `test_suong.js` | Chưa chạy | — | — |
| `test_thap.js` | Chưa chạy | — | — |
| `test_vat_pham.js` | Chưa chạy | — | — |
| `test_xoay.js` | Chưa chạy | — | — |

### Bot Ch.1–8 · seed 42

| Bước | Kết quả | Giây | Số liệu hoặc ghi chú |
| --- | --- | ---: | --- |
| `bot-ch1` | Chưa chạy | — | — |
| `bot-ch2` | Chưa chạy | — | — |
| `bot-ch3` | Chưa chạy | — | — |
| `bot-ch4` | Chưa chạy | — | — |
| `bot-ch5` | Chưa chạy | — | — |
| `bot-ch6` | Chưa chạy | — | — |
| `bot-ch7` | Chưa chạy | — | — |
| `bot-ch8` | Chưa chạy | — | — |

Test Node tại thời điểm chụp báo cáo: **0 đạt, 0 quá giờ, 0 lỗi, 38 chưa có kết quả**. Quá giờ là giới hạn phép đo.
