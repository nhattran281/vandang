# Hồ sơ tạo ảnh T12-9

Bộ ảnh là bản duyệt độc lập. Mục G.1 của phụ lục hiện hành quy định ảnh AI chưa được dùng trong game, kể cả hình Sổ tay.

## Công cụ, nguồn và cách xuất

- Công cụ tạo ảnh là OpenAI ImageGen. Giao diện không công bố mã model hoặc phiên bản cho các lượt tạo dưới đây.
- Bốn tấm nguồn do ImageGen tạo ngày 07/12/2026. Tên tệp nguồn được ghi để truy xuất nếu cần. Ba bảng A, B, C là bản gốc của các tranh tông đêm ở T12-8. Bảng D là lượt tạo mới của T12-9.
- Xuất bằng Pillow 13.0.0 ngày 07/12/2026. Tách ô từ PNG gốc, cắt cận giữa theo tỷ lệ 8:7 bằng Lanczos rồi nén WebP bằng libwebp (method 6). Mức quality bắt đầu ở 88 và giảm mỗi lần 3 nếu ảnh vượt 81.920 byte. Một số ô gốc rộng 512 hoặc 627 px nên có nội suy nhẹ đến 640 px từ bản gốc. Ảnh 160 × 172 chỉ dùng ở cột “Trước”.
- Bảng A (3 × 2) · `exec-9d8c334b-227a-4580-93fa-b873c89c646e.png`.
- Bảng B (2 × 2) · `exec-307b7e90-ae3b-4369-9897-49a7df8d7a7e.png`.
- Bảng C (2 × 2) · `exec-81fbd773-3863-4fd1-a7dc-fd2762136bcc.png`.
- Bảng D (2 × 2) · `exec-118c3cce-4755-4931-990f-1ca386cb3cc2.png`.

## Lệnh tạo bảng D

```text
A clean 2 by 2 contact sheet of FOUR separate original Vietnamese folklore horror illustrations, no text, labels, gutters or frames. Landscape canvas aspect ratio about 8:7 so each quadrant is a landscape portrait around 640:560; split at exact midlines. Each quadrant independent with subject and all key identifying details centered well within its own tile, filling at least 70%. Art direction for all four: moody dark indigo and charcoal painterly faceted textures, muted teal, pale cool light from upper left, clear readable silhouettes and dark atmospheric Vietnamese settings. TOP LEFT: Ma đè, a squat broad faceless flat-black shadow with two conspicuously long arms, clearly pressing both hands onto the chest of a sleeping clothed adult lying face up on a Vietnamese bamboo bed with woven mat and hanging mosquito net, side three-quarter view making the action unmistakable, no hood, robe, or scythe. TOP RIGHT: Quỷ nhập tràng, a broad revenant wrapped in one single soiled Vietnamese burial shroud cloth with a few visible flat bamboo-strip ties, stiff arms extended under the cloth, slanted head covered by a cloth hood, muddy cemetery, no strips of bandage and no Egyptian visual cues. BOTTOM LEFT: Đầu bay, one floating disembodied Vietnamese head only with indigo traditional wrapped headcloth above the brow, long curtain of straight black hair over almost all the face, small red eyes shining through, a thin trail of red smoke underneath, no neck, body, garment collar, fangs, viscera or blood. BOTTOM RIGHT: Ngư tinh, a huge broad flattened catfish demon half emerging from river, small teeth, exactly two prominent long turquoise luminous barbels, copper edged indigo scales, jagged russet dorsal fins, two clearly visible rows of articulated centipede-like legs on opposite sides of the curving body, three-quarter frontal shot, no boat-like silhouette.
```

## Hồ sơ từng quái

### Ma da · `ma_da`

- Nguồn ImageGen 07/12/2026, bảng A, hàng 1, cột 1. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 512 × 512, WebP quality 88, 33,426 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#ma_da)

### Ma trành · `ma_tranh`

- Nguồn ImageGen 07/12/2026, bảng A, hàng 1, cột 2. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 512 × 512, WebP quality 88, 24,514 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#ma_tranh)

### Ma đè · `ma_de`

- Nguồn ImageGen 07/12/2026, bảng D, hàng 1, cột 1. Lệnh tạo là lệnh bảng D ở trên. 0 bản loại riêng trong lượt T12-9.
- Ô nguồn 670 × 586, WebP quality 88, 51,906 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#ma_de)

### Ma trơi · `ma_troi`

- Nguồn ImageGen 07/12/2026, bảng A, hàng 2, cột 1. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 512 × 512, WebP quality 88, 24,704 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#ma_troi)

### Ngạ quỷ · `nga_quy`

- Nguồn ImageGen 07/12/2026, bảng A, hàng 2, cột 2. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 512 × 512, WebP quality 88, 24,908 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#nga_quy)

### Quỷ nhập tràng · `quy_nhap_trang`

- Nguồn ImageGen 07/12/2026, bảng D, hàng 1, cột 2. Lệnh tạo là lệnh bảng D ở trên. 0 bản loại riêng trong lượt T12-9.
- Ô nguồn 671 × 586, WebP quality 88, 74,692 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#quy_nhap_trang)

### Đầu bay · `dau_bay`

- Nguồn ImageGen 07/12/2026, bảng D, hàng 2, cột 1. Lệnh tạo là lệnh bảng D ở trên. 0 bản loại riêng trong lượt T12-9.
- Ô nguồn 670 × 587, WebP quality 88, 49,170 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#dau_bay)

### Hùm tinh · `hum_tinh`

- Nguồn ImageGen 07/12/2026, bảng B, hàng 1, cột 1. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 627 × 627, WebP quality 88, 42,106 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#hum_tinh)

### Hồ tinh · `ho_tinh`

- Nguồn ImageGen 07/12/2026, bảng A, hàng 2, cột 3. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 512 × 512, WebP quality 88, 30,096 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#ho_tinh)

### Mộc tinh · `moc_tinh`

- Nguồn ImageGen 07/12/2026, bảng B, hàng 2, cột 2. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 627 × 627, WebP quality 88, 41,398 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#moc_tinh)

### Miêu quỷ · `meo_quy`

- Nguồn ImageGen 07/12/2026, bảng C, hàng 1, cột 1. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 627 × 627, WebP quality 88, 30,716 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#meo_quy)

### Ngư tinh · `ngu_tinh`

- Nguồn ImageGen 07/12/2026, bảng D, hàng 2, cột 2. Lệnh tạo là lệnh bảng D ở trên. 0 bản loại riêng trong lượt T12-9.
- Ô nguồn 671 × 587, WebP quality 88, 78,340 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#ngu_tinh)

### Thuồng luồng · `thuong_luong`

- Nguồn ImageGen 07/12/2026, bảng B, hàng 1, cột 2. Lượt này dùng ô ảnh PNG gốc tông đêm, không tạo lại. Prompt và số bản loại của lượt tạo cũ chưa có nhật ký xác minh. 0 bản loại trong lượt xuất T12-9.
- Ô nguồn 627 × 627, WebP quality 88, 39,200 byte. Chờ chủ dự án duyệt/chỉnh. [Xem ảnh](duyet.html#thuong_luong)
