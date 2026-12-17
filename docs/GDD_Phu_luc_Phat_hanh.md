# VÂN ĐĂNG — Phụ lục GDD: Thị trường, phát hành & thư viện ngoài

> Phiên bản 1.7 · 06/12/2026 · Bổ sung cho `GDD_Van_Dang.md` (mục 1, 1.1, 7, 10, 12.1, 13). Khi hai tài liệu khác nhau ở các chủ đề dưới đây, phụ lục này là bản mới hơn.

---

## A. Định hướng thị trường (chốt 29/11)

- **Ưu tiên thị trường quốc tế.** Tiếng Anh là **ngôn ngữ phát hành chính**: tên game, trang cổng game/store, mô tả, trailer.
- Tiếng Việt vẫn là ngôn ngữ gốc trong game (mục 12.1 GDD).
- **Không nhắm thị trường Việt Nam ở giai đoạn này:** không làm thủ tục riêng; khi phát hành Android **không bật Việt Nam** trong danh sách quốc gia.
- Hệ quả cho đa ngôn ngữ: từ Ch.4 trở đi, chữ mới (hội thoại, mô tả) **viết song song vi + en**; bản tiếng Anh phải hoàn chỉnh và chau chuốt ở bản 1.0.
- Điểm bán quốc tế: **dân gian Việt là nét lạ**. Thêm **chú giải ngắn** (bestiary/glossary) cho mỗi quái vật, lễ hội (rằm tháng Bảy, Trung Thu) — xem được trong game, dùng lại cho mô tả trang game và video ngắn.
- *(06/12, tuần 11 mục 4)* Chú giải này là **Sổ tay dân gian** (GDD 9.3): đã có **29 thẻ** vi + en; tuần 12 thêm **Kỷ vật** (hạ quái lần đầu mở thẻ ngay trong trận), **thẻ có hình** và chữ thẻ dài.

---

## B. Kênh phát hành & thứ tự (chốt 29/11)

1. **Gửi Poki trước** (cổng tự chọn lọc). Mặc định Poki ký **độc quyền web 7 năm**; app store, Steam, console **không** thuộc độc quyền. Discord / YouTube Playables bị tính là web.
2. **Poki nhận:** cân nhắc độc quyền web; Android vẫn làm được.
3. **Poki từ chối hoặc không muốn độc quyền:** **CrazyGames** (chọn bản không độc quyền) → **GameDistribution** (không độc quyền; bản build phải giống bản mới nhất ở nơi khác) → **web riêng**.
4. **Web riêng:** tên miền + hosting riêng (**không dùng GitHub Pages** cho bản kiếm tiền; GitHub Pages chỉ để demo). Quảng cáo bằng **Google H5 Games Ads** (phải xin duyệt). Bản lưu `localStorage` không dùng chung giữa các tên miền.
5. **Android chạy song song** với web (mục D).
- Trước khi ký với cổng nào: đọc lại điều khoản mới nhất của cổng đó.

---

## C. Quảng cáo & phần thưởng (chốt 29/11, làm ở mốc 3)

### C.1 Kiến trúc
- Lớp chung **`AdService`** (phần hiển thị, không đụng logic), adapter theo kênh: `crazygames` · `poki` · `gamedistribution` · `adsense-h5` (web riêng) · `admob` (Android).
- `tools/build.py` thêm **cờ chọn kênh**, xuất nhiều bản (`index-crazygames.html`, `index-poki.html`, `index-web.html`, bản cho Android…). Khác nhau chỉ ở adapter quảng cáo, link ra ngoài (nhiều cổng cấm), sự kiện phân tích.
- Khi quảng cáo chạy: **tạm dừng game + tắt tiếng**; không có quảng cáo / trình chặn quảng cáo → nút thưởng ẩn hoặc báo rõ, **không để nút bấm mà không có tác dụng**.
- **Sự kiện phân tích** tối thiểu: bắt đầu/kết thúc chương, thua, thoát giữa trận, xem quảng cáo thưởng.

### C.2 Quy tắc đặt quảng cáo
- Quảng cáo thưởng: **người chơi tự chọn xem, chọn riêng từng lần**, không tự bật.
- Quảng cáo giữa màn: **giữa các chương** (sau màn kết quả). **Không bao giờ giữa trận.**
- Không mời xem quá dồn dập.
- *(05/12)* **Bảo vệ trải nghiệm đầu game:** **không hiện nút quảng cáo nào trước khi thắng xong Ch.1**. Nút thưởng đầu tiên người chơi gặp nên là "Chơi lại từ đầu lượt" khi thua lần đầu (đúng lúc nó là cứu cánh, không phải phiền nhiễu).
- *(05/12)* **Không cố ý gây mệt mỏi vì quảng cáo** để ép mua gói bỏ quảng cáo; số điểm đặt quảng cáo thưởng giữ ít (mục C.3).

### C.3 Phần thưởng (bản đầu, chỉnh khi cân bằng tuần 11)
| Phần thưởng | Khi nào | Ghi chú |
|---|---|---|
| **Chơi lại từ đầu lượt** | Khi thua trận | Nạp lại lưu tạm đầu lượt (kèm trạng thái RNG → kết quả quay số không đổi). Chỉ Casual. |
| **+50% EXP cuối chương** | Màn kết quả | Chia cho quân đã ra trận. |
| **Mở rương thưởng** | Màn kết quả | Vật phẩm thường (thuốc, đuốc), không phải vũ khí huyền thoại. |
| **+1 đuốc hoặc +1 Dầu đèn** | Màn chương (trước trận) | Chỉ một lần mỗi chương. |
- **Không làm:** hồi sinh quân ở Classic / Vùng Chết · đổi kết quả quay số · bỏ qua chương · bán sức mạnh vĩnh viễn.
- **Cân bằng tuần 11** phải đảm bảo chơi trọn game **không cần xem quảng cáo**.
- *(05/12, ý tưởng còn mở, sau bản 1.0)* **Gói bỏ quảng cáo trả một lần trên Android** (Google Play Billing): tắt quảng cáo giữa chương, phần thưởng của quảng cáo thưởng nhận ngay không cần xem. Chỉ làm khi số liệu bản 1.0 tốt (mục E). Cổng web thường không cho bán gói này → không làm cho web.
- *Nguồn gợi ý (05/12):* bài "Phân nhóm Reward Ads trong Idle Simulation và RPG". Đã đối chiếu: hồi sinh / cứu màn, nhân thưởng cuối màn = đã có; đổi kết quả ngẫu nhiên, buff vĩnh viễn theo số lần xem, năng lượng, gacha, lượt phó bản ngày = **không làm** (trái quy tắc trên hoặc game không có hệ thống đó).

---

## D. Android (chốt 29/11, làm ở mốc 3)

- **Đóng gói:** bọc WebView, **file HTML nằm sẵn trong app** (vd Capacitor) → chơi offline, không cần hosting. Quảng cáo **AdMob** qua `AdService`.
- **Build APK/AAB:** Android SDK (Android Studio trên máy người dùng) hoặc **GitHub Actions** (đỡ cài đặt).
- **Google Play:**
  - Tài khoản nhà phát triển cá nhân, phí một lần 25 USD.
  - **Thử nghiệm kín bắt buộc:** ≥ 12 người, tham gia liên tục ≥ 14 ngày trước khi xin phát hành chính thức → mời ~15 người cho chắc; không cập nhật bản build giữa chừng.
  - App mới phải nhắm **Android 16 (API 36)** trở lên.
  - Chính sách quyền riêng tư, form an toàn dữ liệu (khai báo AdMob), phân loại độ tuổi (xếp cho người lớn/thiếu niên, **không nhắm trẻ em**).
  - Xác minh danh tính nhà phát triển qua Play Console.
- **Chỉnh cho app:** nút Back mở menu tạm dừng; tạm dừng khi chạy nền; **chế độ đồ họa nhẹ** cho máy yếu (tắt bớt hậu kỳ); bản lưu mất nếu người chơi xoá dữ liệu app.
- **Tài nguyên store:** icon, ảnh bìa, ảnh chụp, video (quay bằng `record.js`).

---

## E. Đo lường & quyết định đầu tư
- Coi bản 1.0 là **phép thử thị trường**. Sau 1–2 tháng trên cổng game, xem: tỷ lệ chơi tiếp, thời gian chơi, tỷ lệ quay lại, doanh thu / 1.000 lượt chơi.
- *(05/12)* **Chỉ tiêu thời lượng:** mỗi chương (mỗi hiệp với chương nhiều hiệp) **≤ ~12 phút** với người chơi trung bình, để vừa một phiên chơi trên điện thoại. Đo ở chat cân bằng tuần 11: số lượt từ mô phỏng T11-1 + số chạm / thời gian từ bot. Chương dài hơn → rút map, bớt quân, hoặc chia hiệp. *(Nguồn gợi ý: bài phân tích Langrisser Mobile — màn 3–10 phút trên di động.)*
- **60 giây đầu phải cuốn:** Ch.1 vào trận ngay, đánh được sau vài chạm, chưa cần đọc chữ (xem lại phần hướng dẫn Ch.1 ở tuần 6/12).
- Nếu số liệu tốt: thêm **nội dung chơi lại** (thử thách hằng ngày, map ngẫu nhiên, chế độ khó), video ngắn về quái vật dân gian, mở rộng kênh.

### E.1 Ý tưởng còn mở: "Trại nghỉ" giữa các chương (ghi 01/12, sau bản 1.0)
- **Vấn đề:** hiện giữa hai chương không có gì để làm (màn kết quả → chương sau). Fire Emblem có màn chuẩn bị giữa chương.
- **Ý tưởng:** một màn **trại nghỉ** sau màn kết quả: **chợ nhỏ** (mua/bán thuốc, đuốc, vũ khí thường), **đổi đồ** giữa các nhân vật, **trò chuyện** (nền cho hệ thống Support, mục 12 GDD), có thể kèm chú giải dân gian (mục A).
- **Lợi ích:** tăng thời gian chơi và lý do quay lại; chỗ tự nhiên cho **quảng cáo thưởng** (vd giảm giá ở chợ, mở thêm một món hàng) — vẫn theo quy tắc mục C.2–C.3, không bán sức mạnh vĩnh viễn.
- **Điều kiện:** **không** chen vào lộ trình 12 tuần; chỉ cân nhắc khi bản 1.0 có số liệu tốt (mục E). Cần thêm tiền tệ trong game (hiện chưa có) → ảnh hưởng cân bằng ở tuần 11 và phần thưởng rương.
- *Nguồn gợi ý:* devblog của game Luni (bài về cửa hàng, kinh tế, chế tạo đồ); chỉ lấy ý tưởng, không áp hệ AP/SP của họ.

### E.2 Ý tưởng còn mở: kỹ năng "Hộ vệ" của Trấn (ghi 05/12, **chờ chủ dự án quyết**, thay đổi GDD mục 2.6 / 7)
- **Ý tưởng:** kỹ năng **bị động** của Trấn (Jagen): khi một đồng minh ở ô kề (ưu tiên Linh, Đăng) bị địch đánh, Trấn **nhảy ra đỡ đòn thay** (nhận trận đấu thay, dùng chỉ số của Trấn). Giới hạn đề xuất: 1 lần mỗi lượt địch; không đỡ kỹ năng diện rộng.
- **Vì sao:** hợp vai "cái nạng" của Trấn; giải vấn đề "địch nhắm Linh" ở Ch.1 mà không phải để Linh đứng sau tường thịt vật lý; cho người mới một lớp an toàn dễ hiểu.
- **Rủi ro:** Trấn vốn đã quá mạnh ở Ch.1 (hạ 597/600 địch trong mô phỏng) → nếu làm thì phải **giảm vai trò tấn công** của Trấn cùng lúc; bảng dự báo và AI phải tính đòn được đỡ (forecast/fight, tất định theo seed).
- **Khi nào:** đưa vào chat cân bằng tuần 11 (**Opus**) để quyết có làm hay không, dựa trên số liệu T11-1. Chưa đổi GDD.
- *Nguồn gợi ý:* cơ chế Guard trong bài phân tích Langrisser Mobile; chỉ lấy ý tưởng, thiết kế gốc.

---

## F. Thư viện & tài nguyên ngoài (chốt 29/11)

| Thư viện / tài nguyên | Dùng cho | Giấy phép | Khi nào |
|---|---|---|---|
| **ZzFX** (`KilledByAPixel/ZzFX`) | Hiệu ứng âm thanh sinh bằng code (< 1 KB), bổ sung cho `80-audio`; thiết kế bằng trang ZzFX Sound Designer | MIT | Tuần 6 |
| ~~**ZzFXM** (`keithclark/ZzFXM`)~~ | ~~Nhạc nền mặc định~~ — **không dùng** (05/12): nhạc tự viết bằng WebAudio trong `80-audio` (nhẹ hơn, có luyến / rung, không dựng sẵn buffer; GDD 1.1) | MIT | — |
| ~~**Tone.js** (`Tonejs/Tone.js`)~~ | **Không cần** (05/12): WebAudio tự viết đã có ngũ cung, luyến kiểu đàn bầu | MIT | — |
| **inkjs** (`y-lohse/inkjs`) + trình soạn **Inky** | Hội thoại **rẽ nhánh** (NPC, Support). Thoại tuyến tính vẫn giữ `chapters.json` | MIT | Tuần 9–10, khi có NPC thật |
| **Tranh khắc Henri Oger**, *Technique du peuple annamite* (bản in 1908–1911) *(06/12)* | Hình thẻ Sổ tay loại lễ / tục / tích (GDD 9.3); đen trắng ~300 px, ~15–25 KB/tranh, chấp nhận +250–400 KB | Phạm vi công cộng — **chỉ bản quét bản in gốc** (vd Wikimedia Commons ghi rõ public domain), **không** dùng bản in lại EFEO 2009; ghi nguồn từng ảnh ở README | Tuần 12 |
| **Font OFL có tiếng Việt** (vd Be Vietnam) | Chữ dài (hội thoại, menu) nếu font pixel thiếu dấu | SIL OFL 1.1 | Kiểm tra ngay, thay ở tuần 6 |
| **KayKit** (Kay Lousberg) | Thân + chuyển động nhân vật low-poly; phụ kiện Việt (nón, đèn lồng, áo) vẫn dựng bằng code | CC0 | **Thử đầu tuần 7** với 1 nhân vật |
| three.js examples (nước, bầu trời) | Cảnh quan | MIT (kèm three.js) | Tuần 7 |

**Điều kiện cụ thể**
- **Font:** kiểm tra `70-pixelfont` có hiển thị đủ dấu tiếng Việt (ấ, ợ, ữ, Đ…). Thiếu thì dùng font OFL cho chữ dài, giữ font pixel cho số/tiêu đề tiếng Anh. Chỉ dùng font có giấy phép **cho phép nhúng** vào bản build công khai.
- **KayKit:** chỉ dùng nếu (1) hợp phong cách ánh sáng/hậu kỳ Cinderwatch, (2) file `index.html` tăng **không quá ~2 MB** cho toàn bộ nhân vật người, (3) gắn được phụ kiện Việt. Không đạt → tự dựng hình như mục 7 GDD. Ma/yêu thú vẫn dựng bằng code (bán trong suốt, lướt nổi).
- *(06/12)* **Ảnh ngoài trong game:** chỉ ảnh **phạm vi công cộng hoặc có giấy phép rõ** cho phép nhúng vào bản build công khai; ghi nguồn + giấy phép từng ảnh. Không chụp lại từ trang web / sách mới in.
- **Không dùng:** Yarn Spinner / YarnEditor (chủ yếu C#/Unity, bản JS kém ổn định) · các công cụ lore / mẫu GDD (GDD đã là Markdown) · mô hình/asset **cấm phân phối lại** · repo **không có giấy phép**.
- **Ghi công thêm:** ZzFX, ZzFXM, inkjs, Tone.js (nếu dùng) — MIT; font OFL — kèm file giấy phép; KayKit — CC0 (không bắt buộc, nên ghi cảm ơn); tranh Oger — ghi tên sách, năm in, nguồn quét.

---

**PixelFX (tham khảo hiệu ứng).** [Gallery PixelFX](https://patch-gg.github.io/pixelfx/) dùng để xem nhịp chuyển động và thử bảng màu. Ưu tiên tham khảo sét lan cho Sét Ướt, làm rõ mục tiêu đầu tiên và thứ tự lan, rồi tham khảo khiên cho Hộ để phân biệt lúc xuất hiện, hấp thụ đòn và vỡ. Mẫu thử triển khai bằng hệ hiệu ứng 3D hiện có của Vân Đăng. Phạm vi tham khảo là chuyển động và màu sắc.

## G. Lộ trình mốc 3 (sau bản 1.0)

| Tuần | Việc |
|---|---|
| 13 | `AdService` + adapter kênh đầu tiên · phần thưởng (mục C.3) · cờ kênh trong `build.py` · **gửi Poki** |
| 14 | Chính sách quyền riêng tư · trang game (tiếng Anh), ảnh, trailer (có thể dùng Scenario, mục G.1) · chú giải dân gian · đóng gói Android + AdMob, **bắt đầu thử nghiệm kín 14 ngày** |
| 15 | Phát hành theo kết quả Poki (CrazyGames / GD / web riêng) · sửa theo QA của cổng · xin phát hành chính thức Google Play |

**Chi phí hạn mức ước tính:** ~1 tuần cho lớp quảng cáo chung + kênh đầu; mỗi kênh thêm 1–2 phiên. 14 ngày thử nghiệm kín là thời gian chờ, chạy song song.

### G.1 Công cụ tạo ảnh quảng bá bằng AI: `scenario-labs/skills` (ghi 03/12)
- **Là gì:** bộ Agent Skills (repo MIT) để AI tạo ảnh, sprite, 3D, texture, nhạc, video qua **máy chủ MCP của Scenario** (cần tài khoản Scenario hoặc API key; **tính phí theo lượt tạo, ngoài gói Claude Pro**). Có skill giữ phong cách nhất quán và huấn luyện model riêng.
- **Skill phù hợp:** [`scenario-game-assets`](https://github.com/scenario-labs/skills/tree/main/skills/scenario-game-assets) tạo sprite, icon, tileset và cảnh isometric; [`scenario-sprite-animation`](https://github.com/scenario-labs/skills/tree/main/skills/scenario-sprite-animation) hỗ trợ sprite sheet / animation 2D.
- **Dùng cho Vân Đăng:** **chỉ cho tài liệu quảng bá ở tuần 14** — ảnh đại diện trên cổng game, icon + ảnh bìa Google Play, ảnh bìa video ngắn, cảnh cho trailer. Có thể (không bắt buộc) dùng làm moodboard/concept cho map Ch.4–8.
- **Không dùng cho đồ họa trong game:** nhân vật, cây cối, icon HUD đều sinh bằng code (mục 7, 9.1 GDD); mô hình GLB/sprite lệch phong cách và làm nặng file. Âm thanh vẫn ưu tiên ZzFX/ZzFXM (mục F); Scenario audio chỉ là dự phòng ở tuần 11. *(06/12, chủ dự án chốt lại)* Ảnh AI **vẫn không dùng trong game** (kể cả hình thẻ Sổ tay); ảnh ngoài trong game chỉ lấy loại **phạm vi công cộng / giấy phép rõ** (mục F).
- **Điều kiện trước khi dùng:**
  1. Đọc **điều khoản của Scenario** về quyền sở hữu và dùng thương mại ảnh/âm thanh tạo ra (giấy phép MIT của repo chỉ áp cho code/skill, không áp cho sản phẩm tạo ra).
  2. Đọc quy định của từng cổng game / Google Play về nội dung tạo bằng AI (khai báo nếu được yêu cầu).
  3. **Chỉ cài 1–2 skill** (tạo ảnh + giữ phong cách nhất quán), không cài cả bộ — mỗi skill nạp vào chat đều tốn hạn mức Claude.
  4. Ảnh quảng bá phải trung thực với game (không vẽ cảnh/nhân vật không có trong game); không tạo nhân vật trông giống nhân vật có bản quyền (mục 11 GDD).
- **Model:** Sonnet là đủ cho việc này.

### G.2 Đánh giá `xikhar/pixelcore` (09/12)
- **Là gì:** repo MIT gồm skill và engine WebGL2 không phụ thuộc thư viện ngoài, dựng cảnh pixel 2D có lớp chiều sâu, ánh sáng và chuyển động; kèm script Node để tạo / kiểm tra sản phẩm.
- **Mức phù hợp:** dùng được làm tham khảo hoặc thử nghiệm riêng nếu muốn khảo sát hướng pixel 2D. Pixelcore ghi rõ không dành cho đồ họa 3D; Vân Đăng hiện dùng cảnh 3D isometric bằng Three.js.
- **Quyết định:** **không đưa engine Pixelcore vào game hoặc `index.html` hiện tại**. Chỉ xem xét lại nếu chủ dự án chủ động đổi hướng nghệ thuật sang pixel 2D; giấy phép MIT của repo không tự cấp quyền cho nội dung do người dùng tạo.

---

## H. Quy tắc hình ảnh — "art pass" (ghi 03/12)

> Nguồn gợi ý: bài của Fini.Yang (X, 02/12/2026) về quy trình đồ họa 3D bằng Three.js thuần code. Chỉ lấy nguyên tắc; **không chép code, prompt hay asset** của bài. Không dùng plugin `dsh-game-studio` (chưa rõ giấy phép).

**Khi nào:** một chat riêng (**Sonnet**) **trước khi gửi Poki** (cuối mốc 2 / đầu tuần 13). Không chen vào tuần đang chạy. Mọi thay đổi là phần hiển thị, không đụng logic.

### H.1 Khóa bảng màu 60 / 30 / 10
- Bảng màu đặt trong dữ liệu theme (JSON), không rải mã màu trong code vẽ.
- **60% màu nền:** xám xanh sương, chàm đêm. **30% chất liệu:** gỗ mục, tre, mái lá, đất ướt. **10% điểm nhấn:** cam đèn lồng, son đỏ, vàng ánh nến (dành cho quân ta, đèn, mục tiêu, nút chính).
- Gọi tên **chất liệu cụ thể** (sơn mài, giấy dó, gỗ mục), không mô tả kiểu "đẹp, cao cấp".
- **Cấm** gradient xanh tím neon, viền phát sáng kiểu "mẫu AI", xanh lá neon trong HUD. Kiểm tra toàn bộ HUD, menu, Settings theo bảng màu này.
- Mỗi biome (`lang_chai`, `ben_do`, `rung_co_thu`…) chỉ đổi tông trong khung trên, không thêm màu nhấn mới.

### H.2 Icon kỹ năng / trạng thái
- **Mặc định vẽ bằng code (SVG/canvas)**, đúng mục G.1.
- Quy tắc: **đọc rõ ở 54 px trở xuống** (khối sáng lớn, bóng ngoài rõ, không nét vụn); cùng hướng sáng, cùng nền, cùng độ dày nét cho cả bộ. Vẫn giữ nút ≥ 44 px (tuần 6).
- Nếu sau này dùng AI tạo icon: tạo **cả bộ trong một ảnh lưới 3×2** để đồng bộ phong cách, rồi cắt bằng script; chịu toàn bộ điều kiện mục G.1 (điều khoản, khai báo AI, chi phí ngoài gói Pro).

### H.3 Bóng tiếp đất · nước có độ sâu · ánh sáng lạnh–ấm
- **Bóng tiếp đất:** mỗi quân, nhà, cây có một vệt bóng mềm dưới chân (decal/sprite bán trong suốt), để không trông như lơ lửng. Ma vẫn lơ lửng nhưng bóng nhạt hơn — giúp phân biệt Ma với Người.
- **Nước có độ sâu** (`lang_chai`, `ben_do`): màu chuyển từ nông (thấy đáy) sang sâu (tối, xanh lục) theo độ sâu ô (dùng chiều cao ô sẵn có), viền mờ dần ở bờ, tối hơn dưới cầu/bến. **Tự viết** theo công thức hấp thụ Beer–Lambert (kiến thức chung), không chép shader của bài.
- **Lạnh–ấm:** nền chung là sương lạnh, chỉ đèn lồng, đuốc, nhà cháy, ô mục tiêu và quân được chọn mang ánh sáng ấm. Gắn với cơ chế đèn/đuốc và sương mù (fog of war) — ánh sáng ấm cũng là chỉ dẫn lối chơi.
- **Hiệu năng:** đo FPS trên điện thoại thật sau mỗi thay đổi; mọi hiệu ứng mới phải tắt được ở **chế độ đồ họa nhẹ** (mục D).
- **Kiểm tra độ đọc được:** mỗi lần sửa hình, chạy `tools/qa_docduoc.js` để kiểm tra ở 844×390 và 390×844 bằng ba bản ảnh: gốc, thu nhỏ ×0,35 và đen trắng theo độ sáng.

### H.4 Không áp dụng
- Quy trình vẽ concept tư thế chữ A để dựng model 3D: nhân vật Vân Đăng dựng bằng code (`look.rig`). Chỉ có thể dùng cho ảnh quảng bá (mục G.1).
- Chia việc đồ họa cho nhiều model AI bên ngoài.

---

## I. Làm cùng ChatGPT Plus / Codex (ghi 04/12, áp dụng từ tuần 11)
- Chi tiết: `claude/Quy_trinh_Claude_Codex.md` (Project) = `docs/codex/QUY_TRINH.md` (repo).
- **Claude:** thiết kế, GDD, việc lõi, soát PR. **Codex:** việc có thẻ việc đo được (công cụ, test, mô phỏng, QA, i18n, adapter quảng cáo, Android), soát PR của Claude. **ChatGPT:** ảnh (theo G.1, H.2), tra cứu điều khoản, soát tiếng Anh.
- Repo có `AGENTS.md` (luật cho agent), `.github/pull_request_template.md`, `docs/codex/TASK_TEMPLATE.md`, thẻ việc `docs/codex/tasks/`.
- **Chỉ Claude sửa GDD**; bản sao GDD + Phụ lục nằm ở `docs/`, chat Claude nào sửa GDD thì chép lại vào `docs/` khi commit.
- Mỗi bên một nhánh (`claude/…`, `codex/…`), không sửa cùng file, gộp qua PR. Codex soát chéo thay cho multi-agent ở bản 1.0.
- Hạn mức ChatGPT Plus từ 12/2026: Codex + chat + tạo ảnh dùng chung → thẻ việc phải gọn.
