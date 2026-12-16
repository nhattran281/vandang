---
version: alpha
name: Vân Đăng
description: Giao diện nhập vai chiến thuật 3D đặt trong thế giới dân gian Việt, ưu tiên thao tác trên điện thoại.
colors:
  action: "#e8b04a"
  on-action: "#1a1208"
  field-surface: "#131b20"
  forecast-surface: "#151c21"
  camp-surface: "#111914"
  camp-card: "#1d2823"
  camp-selected: "#33453a"
  text: "#f5e9ca"
  text-secondary: "#eadcc1"
  ally: "#ace0c6"
  enemy: "#ffc5b2"
  neutral: "#e8d5a8"
  no-counter: "#9bd5bf"
  focus: "#fff2bc"
typography:
  title:
    fontFamily: system-ui, sans-serif
    fontSize: 19px
    fontWeight: 700
  body:
    fontFamily: system-ui, sans-serif
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.4
  control:
    fontFamily: system-ui, sans-serif
    fontSize: 16px
    fontWeight: 600
spacing:
  tight: 4px
  gap: 8px
  inset: 12px
  battle-action: 48px
  camp-slot: 44px
components:
  battle-action:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    typography: "{typography.control}"
    height: "{spacing.battle-action}"
  forecast:
    backgroundColor: "{colors.forecast-surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
  camp-card:
    backgroundColor: "{colors.camp-card}"
    textColor: "{colors.text}"
---

# Thiết kế giao diện Vân Đăng

## Hình ảnh và chữ

Khung cảnh 3D là nơi người chơi quan sát và tương tác. Dùng nền mực xanh đậm cho bảng trong trận, nền xanh rêu ở trại và vàng đồng cho hành động chính. Dùng màu cùng chữ để nhận diện phe, vật phẩm đang chọn và trạng thái phản đòn.

Bảng màu ở trên ghi các giá trị đại diện đang dùng. Dùng chữ hệ thống có đủ dấu tiếng Việt, biểu tượng tự vẽ của dự án và cỡ vừa với nội dung. Chữ người chơi thấy có bản Việt và Anh trong [data/i18n](data/i18n/). Tránh lấy màu, font hoặc đồ họa nhận diện từ các mẫu thương hiệu.

## Màn trận

- Thanh trên cho thấy tên màn, lượt, phe đang đi và mục tiêu. Người chơi chạm vào mục tiêu để xem thêm điều kiện thắng và thua.
- Đặt lệnh trong vùng ngón cái. Khi màn dọc chật, chia lệnh thành nhiều hàng. Cụm lệnh chính ở màn dọc dùng nút cao 48 CSS px và khoảng cách 8 CSS px. Màn ngang bố trí lệnh bên phải và chừa chỗ để nhìn quân đang đánh.
- Mỗi nhóm ưu tiên một hành động có ích ở thời điểm đó. Lệnh quay lại, chờ và thao tác bổ sung vẫn có nhãn rõ.
- Bảng dự báo tách hai bên, dùng nhãn sát thương, tỉ lệ trúng và chí mạng. Tỉ lệ có dấu phần trăm. Nếu đối thủ không phản đòn được, nói rõ điều đó.
- Đặt bảng gần thao tác liên quan và ưu tiên giữ quân, ô đích và đường đi trong tầm nhìn.

Mã tham chiếu [HUD trận](src/72-hud.js), [thanh mục tiêu](src/75-hud-gon.js) và [HUD màn ngang](src/76-hud-ngang.js).

## Trại nghỉ

- Chạm đồng đội hoặc dấu thoại trên đầu để trò chuyện. Khi có nhiều chuyện, hiện lựa chọn của đúng người được chạm. Đóng thoại trở về cảnh trại.
- Túi và Kho có tab riêng, biểu tượng và ô trống. Sau khi người chơi chọn một món, hiện tên, thông tin liên quan và nút chuyển đồ. Ô vũ khí trỏ đến đúng bản đang chọn khi có hai món trùng tên.
- Đội, Chợ và Sổ tay dùng biểu tượng bên cạnh nhãn. Sổ tay hiển thị loại thẻ và phân biệt mục chưa đọc.

Mã tham chiếu [HUD trại](src/73-hud-nghi.js), [thao tác tương tác](src/89-nghi.js) và [Sổ tay](src/74-so-tay.js).

## Thao tác và kiểm tra

- Chừa vùng an toàn cho tai thỏ và thanh hệ thống. Kiểm tra màn dọc nhỏ và màn ngang thấp với tên tiếng Việt và tiếng Anh thực tế.
- Ưu tiên độ tương phản chữ ít nhất 4,5:1, đo trên nền thực của thành phần. Nút không khả dụng cần có dấu hiệu dễ nhận ra. Phản hồi khi nhấn giữ nguyên vị trí và kích thước nút.
- Gắn nhãn cho nút biểu tượng. Các nút có nhãn trong lớp điều khiển HTML nhận Tab và có viền focus, Enter hoặc Space để kích hoạt. Khi đang chọn mục tiêu và focus ở bàn cờ, Tab vẫn chuyển qua các mục tiêu. Game ưu tiên tắt rung camera khi hệ thống yêu cầu giảm chuyển động, trừ khi người chơi đã lưu lựa chọn.
- Khi sửa HUD, kiểm tra thao tác thật xem người chơi có thể đi từ chọn quân đến xác nhận đánh, hoặc từ chạm đồng đội đến đóng thoại và chuyển đồ. Tham chiếu [lớp nút bàn phím](src/76-hud-focus.js).

## Tài liệu tham khảo

- [Awesome DESIGN.md](https://github.com/voltagent/awesome-design-md/tree/f263c872e7ca1d41581cfee762df0017ce9018cc) cung cấp mẫu tổ chức bảng màu, chữ, thành phần và hành vi theo kích thước màn hình.
- [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) cung cấp hướng dẫn để rà tương phản, vùng chạm, thứ bậc thao tác và focus.
- [GDD Vân Đăng](docs/GDD_Van_Dang.md) ghi luật chơi, nội dung và phạm vi thiết kế. Tài liệu này mô tả cách trình bày và tương tác.
