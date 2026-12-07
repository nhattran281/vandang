# Bàn giao đồ họa Vân Đăng cho Claude

Đọc [AGENTS.md](../../../AGENTS.md) và [thẻ T12-8](T12-8.md) trước. Nhánh bàn giao giữ lịch sử các bản thử để có thể xem từng thay đổi độc lập. Mốc main đã đối chiếu trên GitHub là `e05d4912ed4f5c93b9d01f902510b27b1ba7b929`.

## Bản đã làm và phản hồi

| Hạng mục | Bản duyệt | Trạng thái |
| --- | --- | --- |
| 13 mô hình quái trên bàn cờ | [Hai góc mỗi mẫu](refs/T12-8-ban-giao/quai/duyet-tat-ca-quai.html) | Bản thử mở rộng từ Ma da và Mộc tinh. Ảnh dàn cảnh chỉ dùng để duyệt tạo hình. |
| 13 avatar quái | [Bộ tông đêm và bản Sổ tay](refs/T12-8-ban-giao/avatar/duyet-13-avatar.html) | Avatar minh họa riêng đã ghép vào thẻ Sổ tay ở bản thử. Định hướng huyền bí, âm u, ma mị. |
| Đăng và Linh | [Avatar và hai lượt tạo hình 3D](refs/T12-8-ban-giao/dang-linh/duyet-dang-linh.html) | Chủ dự án đồng ý với avatar và chưa hài lòng về chất lượng 3D. Trang duyệt giữ avatar gốc và ảnh trước/sau của lượt chỉnh 3D tiếp theo. |
| Bến đò Chương 2 | [So sánh trước/sau](refs/T12-8-ban-giao/ben-do/so-sanh-ben-do.html) | Bản thử dễ đọc hơn ở góc cận. Ở góc chơi trên điện thoại, nhà bến và quân vẫn nhỏ, khác biệt thị giác ít hơn. |

Các trang duyệt HTML có ảnh nhúng. Chạy `python3 -m http.server 8765 --bind 127.0.0.1` từ gốc repo rồi mở các đường dẫn trên qua `http://127.0.0.1:8765/`. Bản tổng hợp ở `/index.html`. Các HTML trong thư mục tham chiếu là ảnh chụp của từng giai đoạn dưới dạng trang chơi thử độc lập.

- **13 quái** gồm Ma da, Ma trành, Ma đè, Ma trơi, Ngạ quỷ, Quỷ nhập tràng, Đầu bay, Hùm tinh, Hồ tinh, Mộc tinh, Miêu quỷ, Ngư tinh và Thuồng luồng. Ngư tinh và Thuồng luồng có mặt ở hiệp 2 Chương 8.
- **Hùm tinh** cần ra dáng yêu quái, với bóng Ma trành và vằn tan vào khói. **Thuồng luồng** cần dáng thủy xà, đầu bẹt và thân dài uốn chữ S dưới nước. Tránh sừng, bờm và râu kiểu rồng. Boss cần hình dáng và tỷ lệ đủ hùng vĩ ngay ở góc bàn cờ.
- File nguồn avatar để tích hợp gồm [Đăng](refs/T12-8-ban-giao/dang-linh/dang.webp) và [Linh](refs/T12-8-ban-giao/dang-linh/linh.webp), trích nguyên WebP từ bản duyệt.
- Dữ liệu avatar quái nằm trong `data/chan_dung_quai.json`, theo khóa `tpl`. Thẻ Sổ tay nằm ở `src/73-hud-nghi.js`. Mô hình quái nằm ở `src/55-hinh-ma.js` và `src/55-hinh-yeu.js`. Hai lượt thử 3D Đăng/Linh nằm ở `1135fac` và `b26e058`. Avatar tông đêm ở `11339c1`. Cảnh Bến đò ở `0c794ea`.

## Hướng phát triển đề xuất

1. Giữ engine Three.js, lưới ô, luật chiến đấu và dữ liệu chương. Dùng phối cảnh isometric, kiến trúc có nhiều cao độ và tương phản rõ để lấy cảm hứng từ Eastern Tactics. Tạo hình, kiến trúc và chất liệu mang bản sắc dân gian Việt của Vân Đăng.
2. Thử một đoạn thoại Đăng–Linh tại Bến đò. Tận dụng hai tranh đã được duyệt về hướng tạo hình. Dùng góc cắt cận cho thẻ chỉ số và khung rộng hơn cho hộp thoại. Lấy đúng chân dung theo người nói, dùng tên/chữ hiện có khi thiếu ảnh. Xem `src/72-hud.js`, `src/73-hud-nghi.js` và các luồng intro, cutscene, nghỉ chân để xác định nơi tích hợp. Sau khi duyệt, mở rộng cho Trấn, Cuội, Sơn Nhạn và Vô Minh.
3. Dựng cụm nhà bến, sân đá và cầu gỗ có bố cục rõ ngay ở góc chơi mặc định. Thử gạch, mái ngói và vật liệu sân đình trên bề mặt 3D. Kiểm tra đường viền ô và vùng di chuyển trên điện thoại dọc. Hai mô hình Đăng và Linh cần phân biệt được qua dáng đứng, trang phục và hình khối ở cùng góc nhìn.
4. Để pixel hóa và viền tối là thử nghiệm tùy chọn sau khi duyệt màu, ánh sáng và bố cục. Nếu thử, hạ độ phân giải riêng lớp 3D và dùng lọc gần nhất ở nơi phù hợp. Giữ chữ, avatar và HUD sắc nét. Đo hiệu năng trên điện thoại và so ảnh cùng góc.

## Kiểm chứng khi triển khai

- Giữ quy trình build một file HTML, kiểm tra ngân sách kích thước, vi/en và toàn bộ logic xác định bằng seed. Lịch sử bản thử hiện tăng 63.991 byte so với main, cần xử lý ngân sách trước PR triển khai theo thẻ việc.
- Bàn giao này chỉ gom tài liệu và bản duyệt, chưa triển khai hộp thoại có avatar người, thẻ chỉ số có avatar người hoặc hiệu ứng retro. Chưa chạy lại bộ test game trong lượt bàn giao.
- Trên Cloud, khi Chromium chặn `file://`, chạy QA/bot qua HTTP nội bộ bằng bản sao script đặt ngoài repo. Giữ nguyên `tools/*.js` trong repo. Chạy tuần tự, có timeout và log từng bước. Ghi “quá giờ” cho test/bot chạm timeout và đánh dấu các bước chưa chạy.
