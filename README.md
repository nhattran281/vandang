# Vân Đăng

Nhập vai chiến thuật theo lượt, 3D isometric, chạy trong **một file HTML**, ưu tiên điện thoại màn hình dọc. Khung luật Fire Emblem GBA, thế giới dân gian Việt. Tài liệu thiết kế: `GDD_Van_Dang.md` (trong Project).

Nền kỹ thuật fork từ [Cinderwatch](https://github.com/kevintngo/cinderwatch) (MIT) của Kevin Ngo; three.js r170 (MIT).

![Map thử trên điện thoại](media/tuan1-dien-thoai.jpg)

**Chơi ngay:** https://nhattran281.github.io/vandang/ (GitHub Pages, nhánh `main`).

## Trạng thái: Bản 0.2 + tuần 9 mục 1–2 (Ch.4 Chợ Ma; Thắp tháp + Linh thăng Đèn Thiêng) + tuần 8 mục 1–4 (trạng thái; kỹ năng Đăng/Cuội chạy thật: đẩy lùi, đốt rừng, Soi, Hát Xẩm; cơ chế quái Ch.1–3: Ma da kéo + ẩn nước, trành tiếp sức Hùm tinh, Ma đè gây Ngủ; sương & ánh sáng + Ma trơi) + hết tuần 7 (tạo hình nhân vật theo nhóm, hiệu ứng kỹ năng, bảng màu + cây Việt, camera nhìn xuyên, ánh sáng & nước theo độ sâu) — hết tuần 6: GSAP Timeline cho di chuyển + trận đánh, tua lượt địch, hit-stop + rung camera; đa ngôn ngữ Việt/Anh, Nhạc khí của Cuội, menu Kỹ năng; UX mobile + checklist phát hành)

- Đã gỡ logic tower defense (`60-towers`, `61-monsters`, `62-game`).
- Dữ liệu dạng JSON trong `data/`, được nhúng vào bản build.
- Logic lõi `src/34-core.js` tách khỏi phần vẽ, có test chạy bằng Node.
- Map thử 12×16 hiển thị bằng đồ họa Cinderwatch: địa hình, độ cao, tháp đèn, miếu, cầu, quân ta/địch/NPC, rương. Chạm/nhấn một ô để xem thông số.
- Tuần 2: tìm đường (`Core.reachable/pathTo/canStopAt`); chạm quân ta để tô vùng đi, chạm ô đích để xem đường, chạm lần nữa để đi; chạm ngoài vùng để hủy. Đi xong chọn **Chờ** hoặc **Hoàn tác**; nút **Hết lượt**; vòng lượt Ta → Địch → NPC (máy tạm thời chỉ tiến về quân ta gần nhất). Bàn phím: mũi tên + Enter, Esc hủy/hoàn tác, E hết lượt.
- Tuần 3: công thức chiến đấu `src/36-combat.js` (`Core.forecast`, `Core.fight`; 2RN, khắc chế, độ bền, hạng vũ khí). Đi xong, nếu có địch trong tầm vũ khí đang cầm thì menu có **Đánh** → ô đỏ là tầm đánh, chạm một địch để xem **bảng dự báo** (2 cột ta/địch: vũ khí, HP, ST ×2 khi đánh đôi, Trúng, Chí mạng, Độ bền nếu có; khắc chế ghi tên luật màu cam; bên không phản đòn được hiện "–"). Chạm lại mục tiêu hoặc nút **Đánh** để xác nhận → phát lại nhật ký đòn (số bay lên, HP tụt dần, Trượt / Chí mạng), quân về 0 HP rút lui (Casual). Đăng/Linh ngã → Thua trận. Đổi vũ khí tự do (GDD 2.5): mục tiêu tính theo mọi vũ khí dùng được trong túi; thanh **◀ ▶** trên bảng dự báo đổi giữa các món với tới mục tiêu; xác nhận thì món đó thành món đang cầm (lên đầu túi) và quyết định phản đòn lượt địch. Bàn phím: X = Đánh, Tab = đổi mục tiêu, ←/→ = đổi vũ khí, Enter = xác nhận, Esc = quay lại.
- Tuần 3: khung kỹ năng (logic thuần, chưa có UI) `src/37-skills.js` + `data/skills.json` (GDD 2.6): `Core.skillTargets`, `Core.useSkill`, `Core.skillForecast`, `Core.canAfford`, `Core.refillResources`, `Core.validateSkills`. Tài nguyên riêng mỗi trận (Dầu đèn, Nhịp đàn, Linh lực, Niệm lực), hồi đầy đầu trận; tầm ≤ `rangeCap` (4 ≈ 1/3 cạnh map). Đăng có Soi · Trấn · Hỏa · Hộ (6 Dầu đèn). Kỹ năng sát thương dùng công thức + khắc chế của `36-combat.js` (1 đòn, không phản đòn, không đánh đôi); trạng thái chạy thật từ tuần 8 mục 1; đẩy, đốt rừng, Soi, Hát Xẩm chạy thật từ tuần 8 mục 2.
- Tuần 5: lưu game `src/39-save.js` + `data/campaign.json` (GDD 5.4, 2.9, 9). Trạng thái chiến dịch JSON có số phiên bản (chương, chế độ Casual/Classic, đội: cấp/EXP/chỉ số/hạng/túi đồ/ai đã chết, đồ lấy được, rương giữ được → số đèn lồng). Lưu tự động sau mỗi chương + 1 ô **Lưu tạm** giữa trận (gồm trạng thái RNG, nạp lại chơi tiếp ra đúng kết quả cũ). Màn chính: Tiếp tục / Chơi mới · Casual / Chơi mới · Classic; bản lưu hỏng hoặc khác phiên bản thì báo, không vỡ game. Thắng tạm thời = hạ hết địch. `#map=…` vẫn chạy map thử như cũ (không lưu).
- Tuần 5 mục 3: đủ class + nhân vật + quái cho Ch.1–3 (GDD 7, 8). Class mới: Hát Rong (Cuội), Cung Thủ (Hùng Nỏ, lính Viện cung), Ma Nước, Ma Trành, Yêu Thú, Bóng Đè; mỗi class ghi `weaponTypes` (loại vũ khí cầm được). Phe ta thêm **Cuội** (Nhịp đàn 4: Hát Xẩm · Nói Phét · Vè Khích — chạy thật từ tuần 8) và **Hùng Nỏ** (Nỏ tay, khắc Bay). Địch: lính Viện kiếm/giáo/cung, Ma da (Ma, Thủy, chỉ đi nước), Ma trành, Hùm tinh (boss nhỏ, Yêu), Ma đè (Ma, Âm khí đánh vào Kháng); hành vi AI mặc định khai báo trong mẫu. Vũ khí bẩm sinh của quái: loại `vuot` (Nanh vuốt) và `am_khi` (Âm khí). Cơ chế riêng của quái (Ma da kéo/ẩn nước, trành tiếp sức Hùm tinh, Ma đè gây Ngủ) ghi ở `units.json → traits` / `traitTypes` (live: false, tuần 8). **Cung/nỏ đứng cao hơn mục tiêu +1 tầm** (GDD 3.2; `weapons.json → types.highGround`, `Core.rangeBonus`), áp cả khi phản đòn, cho bảng dự báo, menu Đánh và AI. Phần vẽ đọc `look.rig` (người: foot/ogre/…; quái: wraith/wolf/…) và các cờ bộ phận (`units.json → _look`).
- Tuần 5 mục 4: **khung chương + Ch.1 Làng Chài Cháy**. Danh sách chương chuyển sang `data/chapters.json` (thay `campaign.json`): map, ghi đè lớp quân/roster (dùng lại map), gia nhập, điều kiện thắng/thua, luật chương (`noSkills`, `noStatus`, `fog`, `deadZone`), hội thoại mở/kết, gợi ý hướng dẫn. Điều kiện chung `Core.outcome` (34-core): hạ hết địch · tới ô đích (mặc định = `exits`) · hạ boss · cả đội tới vùng · giữ sống N lượt; thua: Đăng/Linh ngã · quá N lượt · quân cần bảo vệ ngã. Luồng: màn chính → **màn chương** (mục tiêu, luật, gia nhập, hội thoại) → trận (dòng mục tiêu, gợi ý hướng dẫn 2 lượt đầu, ô đích tô vàng) → **kết quả** (lý do, số lượt, quân ngã, đã lưu, hội thoại kết) → Chương sau. Map A `lang_chai` (biển phía Bắc, bến + 2 thuyền = ô đích, nhà tranh từ ô `#` qua `decor`). `noSkills` chặn kỹ năng ở cả AI và `Core.useSkill`.

- Tuần 5 mục 5: **Ch.2 Bến Đò Sương + Ch.3 Rừng Trành**. Map B `ben_do` (sông nước sâu chia đôi, 1 cầu hẹp cột 4 + bãi nước nông quanh co cột 8–9; bờ bắc có hai gò cao 1 bậc cho cung). Ch.2: Cuội gia nhập, mở kỹ năng, thắng = cả đội vào bờ bắc (`area` dòng 0–4); địch: 2 cung giữ gò (bán kính 2), giáo chặn đầu cầu (bán kính 1), kiếm hộ vệ cung, 3 Ma da dưới nước kề lối qua (chỉ phản ứng khi vào tầm). Map C `rung_co_thu` (hang Hùm tinh trên cao 2 bậc, lên bằng 2 dốc: lối mòn hẹp phía Tây và sườn cao phía Đông; giữa là rừng dày). Ch.3: Hùng Nỏ gia nhập, cờ trạng thái mở, thắng = hạ Hùm tinh; địch: Hùm tinh giữ hang (bán kính 2), 4 Ma trành chặn hai lối (bán kính 1), 2 Ma đè (1 phục trong rừng, 1 hộ vệ Hùm tinh). **Chờ tuần 8:** Ma da kéo, trành tiếp sức Hùm tinh (chương vẫn chơi trọn; Ngủ chạy từ tuần 8 mục 1, Hát Xẩm thêm lượt từ tuần 8 mục 2). AI thêm hành vi **Tới đích** (`toi_dich`) cho phe ta khi AI vs AI: không có nước đánh tốt thì tiến về vùng đích; Đăng/Linh chỉ nhích qua ô không nguy hiểm hơn ô đang đứng.

![Ch.2 Bến Đò Sương](media/tuan5-ch2-ben-do.png) ![Ch.3 Rừng Trành](media/tuan5-ch3-rung-tranh.png)

- Tuần 6 mục 1: **GSAP 3.15.1 (lõi)** cho hoạt ảnh hiển thị (`vendor/gsap.min.js`, `build.py` chèn như three.js; giấy phép ở `vendor/LICENSE-gsap.txt`). `src/54-anim.js` dựng **Timeline** cho di chuyển đơn vị và chuỗi trận đánh (lao tới + vung → trúng: giật lùi, chớp, HP tụt / trượt: né sang bên → số sát thương bay lên → lùi về; phản đòn, đánh đôi là các đòn tiếp theo trong nhật ký `Core.fight`; rút lui; +EXP). Timeline luôn paused và được tua tới đúng đồng hồ của Play (`P.anim.t`, `P.battle.t`, tăng bằng dt của vòng lặp game) → phát lại theo seed và `record.js` khớp từng khung. Logic (`34`–`39`) không dùng GSAP. **Tua lượt địch**: nút "Địch: x1" góc trên phải (hoặc phím T) xoay x1 → x2 → x4 → Bỏ qua; chỉ nhân dt cho lượt Địch/NPC, kết quả trận giống hệt ở mọi tốc độ; bảng Lên cấp không bị tua; tốc độ được nhớ (localStorage, trừ `#manual`).

![Trận đánh bằng GSAP Timeline](media/tuan6-tran-gsap.png)

- Tuần 6 mục 2 (GDD 1.1): **khoảnh khắc chốt hạ**. Đòn trúng **chí mạng** hoặc **hạ gục** dừng hình ngay lúc trúng (hit-stop: chí mạng 80 ms, hạ gục 100 ms, cả hai lấy mức lớn hơn) rồi mới tụt HP / bay số; camera rung nhẹ rồi tắt dần; chớp sáng + vệt chém (đánh gần) hoặc chớp hình sao (đánh xa) + tia lửa ở chỗ trúng (`40-fx`); tiếng trúng nặng `heavyHit` (`80-audio`). Đòn thường: vài tia lửa + tiếng chém nhẹ. Thời lượng hit-stop nằm trong đồng hồ trận: `Play.beats(res)` (36-play) tính mốc từng đòn từ nhật ký `Core.fight`, dùng chung cho `P.battle.dur`, `battleView` và Timeline (54-anim) → logic và Timeline cùng độ dài, không đổi kết quả hay số lần gọi RNG. Tua lượt địch x2/x4 vẫn có hit-stop (ngắn lại theo tốc độ), **Bỏ qua** thì không. Bảng **Cài đặt** (nút ở màn chính và dưới nút tua ở lượt ta; mở thì trận dừng): **Rung camera** và **Âm thanh** Bật/Tắt (phím tắt R / M, Esc đóng), nhớ qua các lần chơi (`localStorage`, trừ `#manual` luôn bật cả hai). Âm thanh hiệu ứng bật sau lần chạm/phím đầu tiên (chưa có nhạc/nền).

![Chí mạng: dừng hình đúng lúc trúng](media/tuan6-chi-mang.png)

- Tuần 6 mục 2b (GDD 12.1, 2.5, 2.6): **đa ngôn ngữ** tiếng Việt + tiếng Anh. Mọi chữ cho người chơi ở `data/i18n/vi.json`, `en.json` (khóa phẳng, tham số `{…}`; `build.py` nhúng vào `DATA.i18n`, chữ màn tải lấy từ đây). Dữ liệu trò chơi không còn trường chữ (tên quân/class/vũ khí/kỹ năng/địa hình/map, tên chương, hội thoại, gợi ý → tra theo id: `unit.<id>.name`, `ch.<id>.intro.<i>`…); logic không ghép chữ (`Core.outcome` trả loại + uid, `P.banner` / `P.over` không chứa chữ), phần vẽ ghép câu bằng `Txt.*` (`src/05-i18n.js`). Chọn ngôn ngữ ở màn chính (và bảng Cài đặt, phím L), nhớ qua các lần chơi (`localStorage`); lần đầu theo ngôn ngữ trình duyệt (vi* → Việt, còn lại Anh); `#lang=en` ghi đè. Tên tiếng Anh theo bảng GDD 12.1; hội thoại Ch.1–3 đã dịch. **Nhạc khí** (loại vũ khí của Cuội): Công = Kỹ + Uy lực, đánh vào Kháng, không ăn Trừ Ma, tầm tối thiểu 2 (không cận chiến, không phản đòn khi bị áp sát). Sáo trúc (tầm 2–3; trúng: −2 Thủ 1 lượt, ghi nhận vào nhật ký đòn, chạy thật ở tuần 8) · Ống thổi (tầm 2, đánh vào Thủ, trúng 100). Class Hát Rong cầm Nhạc khí; bản lưu cũ của Cuội (túi trống) tự nhận vũ khí khi sang chương. **Menu Kỹ năng** cho người chơi: menu hành động → Kỹ năng (danh sách: giá, tài nguyên còn, xám khi thiếu tài nguyên / không có mục tiêu) → ô mục tiêu (địch đỏ, đồng minh xanh, ô vàng) → dự báo (kỹ năng sát thương: bảng dọc như đánh thường; còn lại: giá + hiệu ứng) → chạm lại / Dùng. Kỹ năng sát thương phát lại như trận; Quay lại không tốn gì; đã dùng thì không Hoàn tác. Tài nguyên kỹ năng hiện ở bảng thông tin quân. Bàn phím: K = Kỹ năng, 1–9 chọn kỹ năng, Tab đổi mục tiêu, Enter xác nhận, Esc quay lại.

![Menu Kỹ năng (tiếng Anh)](media/tuan6-ky-nang-en.jpg)

- Tuần 6 mục 3 (GDD 1.1, 10): **UX mobile + phát hành Bản 0.1.** Checklist rút từ 3 skill của `threejs-game-skills` (không cài) ở `tools/CHECKLIST-0.1.md`. HUD: mọi nút cao ≥ 44 CSS px, cột nút góc trên phải cố định (Hết lượt · Lưu tạm · Tua · Cài đặt, cách 8 px); chữ nhỏ nhất 12 px, gợi ý/mục tiêu dài **xuống dòng** thay vì ép co chữ; **nút hành động luôn sát đáy** (vùng ngón cái), thanh ◀ ▶ ngay trên, bảng dự báo / thông tin / danh sách kỹ năng ở trên cùng và **tự dời** (trên-trái → phải; màn ngang có bản hẹp 320 px cạnh cột nút) khi che quân/ô đang chọn hay đang giao tranh (`HUD.place`, giữ chỗ suốt một trận); số sát thương bắt đầu cao hơn đầu quân; màn chính màn ngang thấp xếp nút 2 cột. `index.html` kèm nguyên văn thông báo MIT của Cinderwatch. Bot chơi thử Ch.1 → Ch.3 chỉ bằng chạm cảm ứng (`tools/bot_play.js`).

- Tuần 7 mục 1 (GDD 7 "Nguyên tắc tạo hình"): **tạo hình nhân vật theo nhóm**. `look.rig` trong `data/units.json` chọn nhóm (`RIG_GROUP`, `src/55-units.js`): **người** (`src/55-hinh-nguoi.js`: kit đầu trần tóc búi; áo = `tint`, quần = `tint2`; khe phụ kiện `hat` · `coat` · `back` · `wrist` · `beard` · `flute` · `xbow`), **ma** (`src/55-hinh-ma.js`: vật liệu bán trong suốt `MAT.ma`, ánh lạnh, lướt nổi không chân, đốm ma trơi bay quanh) và **yêu thú** (`src/55-hinh-yeu.js`: dáng bốn chân, to hẳn quân thường); `look.form` chọn dạng trong nhóm (`da` · `tranh` · `de` · `hum`). Đăng: đèn lồng lửa xanh trên cần sau lưng + đại đao, giáp vảy đồng đan bùa · Linh: áo tứ thân chàm, khăn mỏ quạ, chỉ đỏ có chuông · Trấn: giáp nặng vai to, mũ trụ tua đỏ, râu bạc, khiên · Cuội: nón mê rách, áo the, sáo thổi ngang, đàn nguyệt sau lưng · Hùng Nỏ: khăn xanh, áo chàm lá, nỏ tay · lính Đăng Viện: áo đỏ gạch huy hiệu đèn vàng, nón chóp đen (kiếm / giáo / cung + ống tên) · Ma da tóc rũ che mặt, rong quấn tay · Ma trành áo nâu sờn, mắt vàng, dây trói cổ · Ma đè khối bóng tím không mặt, tay dài chạm đất · Hùm tinh vằn than, mắt lân tinh, khói đen bốc từ vằn. Hoạt ảnh GSAP (đi, đánh, né, hit-stop) áp nguyên lên rig mới; logic `34`–`39` không đổi. Ảnh: `tools/shot_units.js` (từng quân ở 390×844 và màn ngang, cỡ thường + cận cảnh, 4 trận) + `tools/sheet_units.py` (ghép trước/sau).
- Tuần 7 mục 2 (GDD 1.1 luật "sống", 2.6): **hiệu ứng kỹ năng + ánh sáng** (`src/57-skillfx.js`, chỉ phần vẽ). Kỹ năng không trận phát trong `P.cast` (đồng hồ của Play, nhịp `Play.TIMING.CAST`, `Play.castBeats`) bằng **GSAP Timeline** (`Anim.buildCast`, tua theo `P.cast.t` như trận); Hỏa vẫn phát như trận, rãnh kỹ năng chồng lên Timeline trận (độ dài trận không đổi). Soi: quầng sáng các ô bán kính 2 + vòng loang + đèn điểm · Trấn: sóng đẩy, mục tiêu trượt sang ô mới / bị chặn thì nảy về (đẩy thật từ tuần 8 mục 2), Ma bị choáng có vòng sao + chữ "Choáng" · Hỏa: luồng lửa xanh, dấu hiệu Bỏng, ô rừng cháy · Hộ: khiên vòm quanh quân + "+5" · Hát Xẩm: nốt nhạc bay tới đồng đội · Nói Phét: chữ "?!" bay, "−20 Trúng" · Vè Khích: vòng hô hào bán kính 2, "+2 Sức" trên đồng minh. Đèn lồng của Đăng: đèn điểm ưu tiên trong bể đèn đuốc + quầng sáng dưới chân, bùng sáng khi dùng kỹ năng; Linh có đom đóm bay quanh (`look.fireflies`). Mọi hình đẩy vào lô sprite/nét sẵn có → không thêm draw call ở khung thường, không thêm đèn (không biên dịch lại shader). Tua x2/x4 vẫn có hiệu ứng (ngắn lại), Bỏ qua thì không; kết quả và số lần gọi RNG không đổi. Ảnh: `tools/shot_skills.js`.
- Tuần 7 mục 3 (GDD 6, 9.1, 12): **bảng màu ban ngày theo chương + cây cối Việt – nhiệt đới** (chỉ phần vẽ). Bảng màu mới trong `src/29-biome.js`: `lang_chai` (Ch.1, nắng ấm, biển xanh, đất cỏ — thay `dunes`), `ben_do` (Ch.2, bình minh, sương là là mặt sông — thay `fen`), `rung_co_thu` (Ch.3, bóng râm xanh, rêu trên đá — thay `ashen`); `beacon: 0` tắt quầng lửa cam giữa map. Cây sinh bằng code trong `src/30-cay.js`: dừa, chuối, tre, mía, bèo, cổ thụ rễ bạnh; map khai báo ở `decor.forest` (loại → trọng số cho ô `F`) và `decor.water` (bèo trên ô nước); mỗi (loại, biến thể) là một `InstancedMesh` dùng `MAT.deco` (vật liệu thế giới có instancing, vẫn lay theo gió). Cây cao **tự hạ thấp** (còn 30% chiều cao) khi che chân/thân quân còn sống hoặc ô đang chọn (`updateDeco`, kiểm bằng `decoHides`). Map không có `decor.forest` (map thử) giữ cây cũ. Ảnh: `media/tuan7-bang-mau-*.jpg`, `media/tuan7-cay-viet.jpg`.
- Tuần 7 mục 5 (GDD 1.1, 7, 9.1): **ánh sáng & hiệu ứng môi trường** (`src/58-anhsang.js`, chỉ phần vẽ; mọi chuyển động theo đồng hồ game `SH.uTime` → `record.js` khớp từng khung). **Đèn lồng của Đăng:** lửa xanh vẽ bằng shader riêng (loại 8 trong lô sprite cộng màu của `40-fx`, không thêm draw call), một độ chập chờn `denFlick(t)` dùng chung cho ngọn lửa, đèn điểm và quầng sáng xanh dịu trên đất; quân đã đi thì đèn dịu xuống. **Đom đóm của Linh** (luôn bay quanh, chốt 02/12): 5 đốm `THREE.Points` vàng ấm (khác đốm ma trơi xanh lục), quỹ đạo + nhấp nháy tính trong vertex shader, hắt sáng rất nhẹ xuống đất; +1 draw call. **Nước theo độ sâu (Ch.1, Ch.2):** bản đồ độ sâu / bờ 4 texel mỗi ô dựng từ lớp địa hình + cột cầu + thân thuyền (`waterDepthData`), shader nước (`10-gfx`) tô nước nông sáng/trong + lấp lánh, nước sâu tối và ít phản chiếu hơn, vệt bọt bám bờ / cột cầu / thuyền + vạch sóng chạy vào bờ; bật theo bảng màu (`biome.depth`), giữ bèo Ch.2. **Sửa lỗi:** sprite nằm trên đất (quầng sáng đèn lồng, ô sáng Soi, vòng loang kỹ năng) trước đây bị cull mặt sau nên không hiện → lô sprite `DoubleSide`. Ý tưởng (không chép mã) từ [1391819/interactive-low-poly-environment](https://github.com/1391819/interactive-low-poly-environment) (MIT): lửa trại bằng nhiễu cuộn, đom đóm Points nhấp nháy theo sin, màu nước theo độ sâu + bọt ở chỗ giao. Ảnh: `media/tuan7-anh-sang-doc.jpg`, `-ngang.jpg`, `-can.jpg`.

- Tuần 7 mục 6 (GDD 1, 7, 12.1; phụ lục Phát hành F): **bộ icon HUD** — kết hợp **Kenney CC0** cho 4 nút HUD và **tự vẽ** phần còn lại (so sánh với game-icons.net CC BY 3.0, Kenney, Lucide ISC: tự vẽ nhẹ nhất, không phải ghi công, hợp motif dân gian, khối đậm đọc rõ ở 24 px). 34 icon trên lưới 24×24 trong `data/icons.json` (sinh bằng `tools/icons_draw.py`; ~18 KB): 4 tài nguyên (Dầu đèn = giọt dầu lửa xanh · Nhịp đàn = đàn nguyệt · Linh lực = cầu linh khí · Niệm lực = hoa sen), 6 trạng thái (Bỏng, Choáng, Ngủ, Trói, Mê hoặc, Ướt), −Thủ, −Trúng, +Sức, Khiên + mũi tên buff/debuff chung, 11 loại vũ khí, rương / làng (nhà tranh) / đèn lồng (đèn ông sao). `src/71-icons.js` dựng `Path2D` và tô lên canvas HUD; icon đã gắn vào: nút Hết lượt · Lưu tạm · Tua · Cài đặt, dòng tài nguyên và hạng vũ khí ở bảng thông tin, ô rương, menu Kỹ năng (tài nguyên + giá), dự báo kỹ năng (giá + hiệu ứng), tên vũ khí ở bảng dự báo và thanh ◀ ▶, nhãn nổi trên đầu quân (Choáng, Bỏng, Khiên, −Trúng, +Sức). Chỗ hẹp không vừa thì tự về chữ như cũ. Xem: `tools/shot_icons.js` (bảng icon 24/32 px). Test: `tools/test_icons.js`.

![Trước / sau: HUD có icon](media/tuan7-icon-doc.jpg)

- Chỉnh icon (02/12, sau góp ý từ ảnh tham khảo): vẽ lại **−Trúng** (ống ngắm + mũi tên xuống), **Linh lực** (cầu linh khí có tia), **Nhịp đàn** (đàn nguyệt dựng đứng) — bản cũ dễ nhầm ký hiệu ♂ — cùng **Trói** (cuộn dây thừng) và **Cung** (dựng đứng); `Icons.draw` mặc định vẽ bản **đậm**: bóng đổ nhẹ + viền tối + 2 tông (sáng trên, tối đáy), dựng một lần trên canvas phụ rồi lưu đệm; icon tối trên nút vàng vẫn vẽ phẳng. Ảnh tham khảo chỉ dùng làm mẫu phong cách, không nhúng ảnh.

![Trước / sau: chỉnh icon](media/tuan7-icon-chinh.jpg)

![Trước / sau: ánh sáng & nước, cận cảnh](media/tuan7-anh-sang-can.jpg)

![Trước / sau: từng quân ở cỡ ~1 ô (phóng ×3) và cận cảnh](media/tuan7-tao-hinh-so-sanh.jpg)
![Trận đánh với rig mới](media/tuan7-tao-hinh-tran.jpg)

- Tuần 9 mục 1 (GDD 9.1, 9.2, 7, 8, 3.3): **Map D `cho_ma` + Ch.4 "Chợ Ma"**. Chợ ma nửa đêm: phố chợ chính 2 ô, ngõ hẹp 1–2 ô giữa dãy nhà phố mái ngói (`decor.wall: 'pho'`), 2 mái nhà đi được cao 2 bậc lên bằng dốc (`decor.roofs`), miếu hoang (1,4), sạp chợ (`decor.stalls`) và cột đèn lồng giấy đỏ tự phát sáng (`decor.lanterns`, chỉ để vẽ — không xua sương); bảng màu đêm `cho_ma`; sương lần đầu. **Mèo** (Đạo Tặc, đi Nhẹ, `moRuong`, nút Mở rương; AI `mo_ruong` mở xong không bỏ chạy) · **Sư Không** (Y Sư, Niệm lực 5: Tụng Kinh hồi máu, Tịnh Tâm giải Ngủ / Mê hoặc / Trói qua khóa `cures` của trạng thái `tinh_tam` + 2 Kháng, Trừ Tà khắc Ma + Choáng) — đứng ở miếu là NPC, quân ta đứng kề chọn **Nói chuyện** để chiêu mộ (`recruit` trong chapters.json, hội thoại `talk.<tpl>.<i>`, chạm để sang câu) · **Ngạ quỷ** (Ma, viện binh lượt 2/4/6 ở cạnh miếu, quân ta đứng trên miếu thì chặn) · **chỉ huy Viện** (boss, thắng = hạ). 2 đạo tặc đua tới 3 rương (Vuốt Kim Quy, Phách tre, Ấn Đèn); rương trên mái phải trèo lên mới mở được (kề + chênh ≤ 1 bậc, `Core.reachChest`). Ảnh: `media/tuan9-*.jpg` (`tools/shot_ch4.js` + `tools/sheet_ch4.py`); test `tools/test_ch4.js` (gồm AI vs AI 100 trận Ch.4).

![Map D chợ ma](media/tuan9-cho-ma.jpg)
![Quân mới Ch.4](media/tuan9-quan-moi.jpg)

- Tuần 9 mục 2 (GDD 2.1, 3.3, 5.3, 7, 9.2, 9.3): **Thắp tháp + Linh thăng Đèn Thiêng**. Logic `src/35-thap.js` (thuần dữ liệu, không gọi RNG). Map / chương khai báo `towers: { turns, radius, at?, cutscene? }` (`radius` số ô hoặc `"map"` = cả map; `at` mặc định mọi ô `T` chưa có đèn). **Thắp** = hành động thay Đánh, chỉ quân có `thap` (Linh), đứng **trên** ô tháp chưa thắp; hết lượt quân đó, không Hoàn tác. Thắp `turns` lượt **liên tiếp** → tháp **sáng ở đầu lượt ta kế** (phải trụ qua lượt địch). **Gián đoạn** (tiến độ về 0, nhãn "Thắp bị gián đoạn!") khi tới đầu lượt sau mà Linh ngã · rời ô (bị đẩy/kéo) · **mất HP** so với lúc hết lượt ta (Khiên của Hộ hút hết thì không) · đang Ngủ / Mê hoặc · hoặc có lượt không Thắp. Thắp dở: tháp **le lói** = nguồn sáng bán kính 1 có chủ → địch thấy Linh trong sương và bị hút tới. Tháp sáng: nguồn sáng cố định xua sương theo bán kính / cả map. Điều kiện thắng mới **`light`** (`{ type: 'light', count? }`, `Core.outcome`). **Linh thăng Đèn Thiêng** theo cốt truyện ngay khi tháp **đầu tiên** sáng (không cần vật phẩm / cấp, `Core.promote`), ghi `S.story` → bản lưu (`party` + `story`). **AI:** địch cộng `ngatThap` (10) × xác suất trúng-mà-còn-sống khi đánh Linh đang thắp; phe ta: Linh tới được tháp (ô không chết theo kỳ vọng) thì lên Thắp, đang thắp dở thì Thắp tiếp; đồng đội không đứng lên ô tháp chưa thắp; Tới đích (`toi_dich`) với chương `light`: Linh → tháp, đồng đội hộ tống bán kính 2. **Hình** (`src/57-thap.js`, chỉ phần vẽ, không thêm đèn / draw call): tháp chưa thắp tắt lửa, thắp dở le lói + đom đóm xoắn từ Linh lên đỉnh tháp (+6 đom đóm quanh Linh), tháp sáng lửa lớn vàng ấm + quầng; **khoảnh khắc tháp sáng** `P.cut` (2,6 s, chạm / Enter để bỏ qua; cột sáng, vòng sáng loang, dải chữ "Tháp đèn bừng sáng" + "Linh thăng Đèn Thiêng") — **móc nối** cho cutscene tuần 10 (`P.cut.id` = `towers.cutscene`). Nút **Thắp** (phím L), bảng thông tin ô tháp / người đang thắp, gợi ý. Map thử `#map=thu_thap` (đầm lầy sương nhẹ, 2 tháp, bán kính 4). Test `tools/test_thap.js` (gồm AI vs AI); ảnh `tools/shot_thap.js` + `tools/sheet_thap.py`.

![Thắp tháp: trước · đang thắp · tháp sáng · sương tan](media/tuan9-thap-tong.jpg)
![Bị gián đoạn · bản tiếng Anh](media/tuan9-thap-gian-doan.jpg)

- Tuần 8 mục 2 (GDD 2.6, 2.8, 7, 1.1): **kỹ năng chạy thật**. Mọi loại hiệu ứng trong `data/skills.json` `live: true`; logic ở `src/37-skills.js` (thuần dữ liệu, tất định theo seed). **Trấn** đẩy mục tiêu 1 ô ra xa Đăng (`Core.pushPreview`): ô sau lưng không vào được (mép map, quân khác, rương, ô cháy, ô cao hơn, địa hình mục tiêu không đi được — vd nước sâu với quân bộ, đất liền với Ma da) → đứng yên, **va −2 HP, không hạ gục**; Trói không nhúc nhích; đẩy vào **nước nông → Ướt 2 lượt** (dập Bỏng; quân bay / nhãn Thủy không Ướt); Choáng Ma gắn ở ô mới. **Hỏa** đốt ô rừng **2 lượt** (`S.fires`; không lan; chặn đường mọi quân, quân đứng trên vẫn đi ra được; đứng trên ô cháy đầu lượt phe mình → Bỏng; cháy cả khi trượt). **Soi** tạo nguồn sáng bán kính 2 trong 3 lượt (`S.lights`, `Core.litAt` — móc nối cho sương). **Hát Xẩm** cho đồng đội kề đã đi xong hành động thêm (không cho chính Cuội, không cho người có Hát Xẩm → không dây chuyền, không Ngủ / Mê hoặc, mỗi lượt 1 lần); quân máy được hát thì đi tiếp ngay (đầu hàng đợi). Đầu mỗi lượt `Core.envPhaseStart` tắt ô cháy / nguồn sáng hết hạn, gây Bỏng khi đứng trên lửa, xoá cờ `refreshed`. Bảng dự báo ghi kết quả thật (đẩy được / va / xuống nước / bị Trói; đốt ô chỉ khi ô cháy được); nhãn nổi "Va −2", "Hành động thêm!". **AI** chấm kỹ năng hỗ trợ theo kết quả thật (Trấn: va + giảm đe dọa sau khi đẩy + Choáng/phản đòn tránh được · Hộ: sát thương sẽ nhận · Nói Phét: đe dọa giảm khi đặt thử −Trúng + xác suất Mê hoặc · Vè Khích: đồng minh dùng Sức trong bán kính · Hát Xẩm: điểm nước tốt nhất của người được hát · Hỏa: + điểm Bỏng); trọng số ở `data/ai.json`. Hình: Trấn trượt quân sang ô mới / nảy về khi va; **lửa xanh shader loại 8** (như đèn lồng) cho luồng Hỏa, dấu Bỏng, ô rừng cháy (vẽ thường trực) và đèn Soi (quầng sáng thường trực); không thêm đèn, không thêm draw call. Ảnh: `media/tuan8-ky-nang-*.jpg`.

![Hỏa đốt rừng: lửa xanh còn cháy sau trận](media/tuan8-ky-nang-hoa.jpg)
![Trấn: đẩy sang ô mới](media/tuan8-ky-nang-tran-day.jpg)

- Tuần 8 mục 3 (GDD 8, 9, 1.1, 4): **cơ chế quái Ch.1–3 chạy thật** — mọi `traits` trong `data/units.json` `live: true`; logic ở cuối `src/35-status.js` (thuần dữ liệu, không gọi RNG). **Ma trành tiếp sức:** mỗi trành còn sống +2 Sức +2 Tốc cho Hùm tinh cùng phe (`u.aura`, `Core.refreshAuras`, cộng qua `Core.effStats` → dự báo, trận, AI); tính lại sau mỗi trận / kỹ năng / đầu lượt; số liệu một trận vẫn chốt ở đầu trận. **Ma da kéo:** cuối trận mà Ma da còn sống và đã đánh trúng (cả khi phản đòn) một quân còn sống đứng ô cạn kề nước → kéo xuống ô nước kề mà quân đó đứng được (quân bộ: nước nông), trống, không rương / cháy, không cao hơn; nhiều ô thì ô gần Ma da nhất; xuống nước → Ướt 2 lượt (noStatus chặn); quân bay / bị Trói không bị kéo (`Core.pullPreview`, `res.pull`). **Ma da ẩn:** lặn (`u.sub`) lúc dựng map và đầu lượt phe nó nếu đứng ô nước, nổi lên khi tấn công; đang lặn mà ô không được Soi = ẩn (`Core.isHidden`) → không bị chọn làm mục tiêu đánh / kỹ năng (người chơi lẫn AI), vẫn chiếm ô. **Ma đè** gây Ngủ 2 lượt (khung trạng thái mục 1). **AI** (`data/ai.json`): phe ta tránh ô mép nước mà Ma da với tới và kéo được (`pull`, Đăng/Linh ×lordTile), ưu tiên hạ trành khi Hùm tinh còn sống (`tiepSuc`), Soi để lộ Ma da đang ẩn (`reveal`); Ma da thưởng kéo được (`keo`), Ma đè thưởng gây Ngủ (`sleep`). **Hình** (`src/57-quai.js`, chỉ phần vẽ, không thêm draw call / đèn): Ma da lặn chìm dưới mặt nước, tối xanh, tắt đốm ma trơi + 2 vòng gợn nước; nổi lên / lặn xuống bắn bọt + tiếng nước, nhãn "Nổi lên" / "Lặn"; kéo = trận dài thêm `PULL_TIME` (`Play.beats` → `tPull`, Timeline `V.pull`), quân bị kéo trượt xuống nước kèm vệt bọt + tay ma, tới nơi bắn nước, nhãn "Bị kéo xuống nước!"; dây mờ vàng cam nét đứt từ mỗi trành tới Hùm tinh + số "+N" trên lưng Hùm tinh; bảng thông tin ghi "Tiếp sức …" / "Đang lặn dưới nước"; bảng dự báo ghi tiếp sức và "Trúng thì kéo xuống nước". Camera màn ngang Ch.3 ngẩng thêm 1,5° dư (`camElevNeed`) để chạm được mọi ô. Ảnh: `media/tuan8-quai-*.jpg`.

![Ma da kéo quân đứng mép nước](media/tuan8-quai-keo.jpg)
![Trành tiếp sức Hùm tinh: +8 → +4 → hết](media/tuan8-quai-tiep-suc.jpg)

- Tuần 8 mục 4 (GDD 3.3, 8, 9, 1.1): **sương & ánh sáng**. Luật chương `rules.fog` = `true` (sương, Ch.4) · `"nhe"` (sương nhẹ, Ch.5) · `"toi"` (tối hoàn toàn, Ch.7); mức sương ở `data/terrain.json → fog` (tầm nhìn gốc 3 / 4 / 1). Logic `src/35-suong.js` (thuần dữ liệu, tất định): lưới tầm nhìn theo phe (`Core.visionGrid`: tầm nhìn quân + núi +1; rừng chỉ lộ khi kề; ô được nguồn sáng thật soi thì **mọi phe** đều thấy). Nguồn sáng thật: Soi, **đèn lồng Đăng** (`units.json → light` 2, chỉ khi chương có sương — ban ngày không đổi gì), đuốc cắm / tháp đã thắp của map (`lights` trong map JSON, không tắt). Quân trong sương: không nhắm, không dự báo, không lộ trong bảng thông tin; vùng đi không lộ quân ẩn, đi đụng quân ẩn thì **bị chặn** (`Core.walkPath`, nhãn "Bị chặn trong sương!"); bị chặn hoặc đi xong lộ thêm địch thì **mất Hoàn tác**. Ô đã khám phá (`S.explored`, lưu tạm giữ nguyên). **AI cũng bị giới hạn tầm nhìn**: chỉ nhắm quân thấy rõ, rủi ro ô đứng chỉ từ quân đã biết, không thấy ai thì bị ánh sáng phe kia hút (đèn lồng, Soi; phe ta trong AI vs AI dò ô chưa khám phá). **Ma trơi** (mẫu mới `ma_troi`, Ma + Bay, trait `den_gia`, hành vi `nhu_den`): đèn giả xanh lục **không xua sương**, bị đèn thật xua; nhử AI phe ta; tự tới ô có đồng đội phục, ngoài tầm nhìn quân ta. **Hình** (`src/59-suong.js` + pass hậu kỳ `M.atmo`): sương theo ô (texture w×h, lọc tuyến tính, sợi nhiễu theo gió), đang thấy = trong, đã khám phá = mỏng, chưa khám phá = dày; tan mượt ~0,6 s khi Soi; đèn thật rọi ấm chỗ sương tan, đèn giả làm sương tự sáng xanh lục mà vẫn dày — **0 draw call, 0 tam giác thêm**. Map thử: `#map=thu_suong`. Ảnh: `media/tuan8-suong-*.jpg`.

![Sương: vào trận · đi lên · chạm ô sương · tắt sương](media/tuan8-suong-tong.jpg)
![Soi xua sương](media/tuan8-suong-soi.jpg)
![Đèn giả Ma trơi vs đuốc thật](media/tuan8-suong-ma-troi.jpg)

## Chạy, build, test

```bash
python3 tools/build.py      # nối data/*.json + src/*.js + three.js + GSAP -> index.html
node tools/test_core.js     # test logic lõi, không cần trình duyệt
node tools/test_combat.js   # test công thức chiến đấu (2RN, dự báo, trận đấu)
node tools/test_skills.js   # test khung kỹ năng (mục tiêu, tài nguyên, sát thương kỹ năng)
node tools/test_ai.js       # test AI chấm điểm + AI vs AI
node tools/test_level.js    # test bảng class, EXP, lên cấp, hạng vũ khí
node tools/test_icons.js    # test bộ icon HUD (đủ icon, giấy phép, đường vẽ)
python3 tools/icons_draw.py # sinh lại data/icons.json sau khi sửa icon
node tools/test_save.js     # test lưu game (chiến dịch, lưu chương, lưu tạm + RNG, bản lưu hỏng)
node tools/test_data.js     # test dữ liệu class/nhân vật/quái Ch.1–3, cơ chế quái (tuần 8), cung/nỏ đứng cao +1 tầm
node tools/test_status.js   # test trạng thái (tuần 8 mục 1): thời hạn, cộng dồn, dự báo khớp kết quả, Ngủ/Choáng/Mê hoặc/Bỏng, noStatus, AI, lưu tạm
node tools/test_quai.js     # test cơ chế quái (tuần 8 mục 3): tiếp sức, kéo nước mọi trường hợp biên, ẩn nước (Play / kỹ năng / AI / Soi), Ma đè Ngủ, AI hai phe, nhịp kéo, lưu tạm, tất định
CHROME=/usr/bin/google-chrome node tools/shot_quai.js [index.html]  # ảnh cơ chế quái → tools/shots/q8-*; python3 tools/sheet_quai.py → media/tuan8-quai-*.jpg
node tools/test_suong.js    # test sương & ánh sáng (tuần 8 mục 4): tầm nhìn, đèn lồng, Soi / đuốc, không nhắm quân trong sương, bị chặn + mất Hoàn tác, AI không nhìn xuyên sương, Ma trơi nhử, ô đã khám phá + lưu tạm, AI vs AI tất định
CHROME=/usr/bin/google-chrome node tools/shot_suong.js [index.html] # ảnh sương → tools/shots/s8-*; python3 tools/sheet_suong.py → media/tuan8-suong-*.jpg
node tools/test_ky_nang.js  # test kỹ năng chạy thật (tuần 8 mục 2): đẩy lùi mọi trường hợp biên, đốt rừng, Soi, Hát Xẩm, dự báo khớp kết quả 400 thế trận, AI, lưu tạm, tất định
CHROME=/usr/bin/google-chrome node tools/shot_kynang8.js [index.html]  # ảnh từng kỹ năng (3 khung + khung sau) → tools/shots/k8-*; python3 tools/sheet_kynang.py → media/tuan8-ky-nang-*.jpg
node tools/test_anim.js     # test hoạt ảnh GSAP (Timeline đi/trận khớp nhật ký, tất định theo đồng hồ game) + tua lượt địch x1/x2/x4/bỏ qua ra cùng kết quả + hit-stop/rung (độ dài trận, dừng hình, tắt rung, tua)
node tools/test_i18n.js     # test đa ngôn ngữ: vi/en đủ khóa, mọi id dữ liệu có chữ, không còn chữ cứng trong mã/dữ liệu, tên tiếng Anh theo GDD 12.1
node tools/test_nhac_khi.js # test Nhạc khí của Cuội (công thức, tầm, dự báo, AI, bản lưu cũ) + menu Kỹ năng của người chơi
node tools/test_chapter.js  # test chapters.json, điều kiện thắng/thua, luật chương, luồng chương, Ch.1–3; AI vs AI 100 trận mỗi chương
node tools/test_hinh.js     # test tạo hình theo nhóm: look khớp module vẽ, quân Ch.1–3 không trùng hình, ma trong suốt + lướt, yêu thú to hẳn, logic không đụng tạo hình
CHROME=/usr/bin/google-chrome node tools/shot_units.js [index.html] [nhãn]   # ảnh từng quân + trận → tools/shots/ ; python3 tools/sheet_units.py truoc sau ghép so sánh
node tools/test_skillfx.js  # test thời lượng Timeline kỹ năng (= P.cast.dur / P.battle.dur), không gọi RNG, tua x2/x4/Bỏ qua, logic không đụng phần vẽ
node tools/test_cay.js       # test bảng màu chương + cây cối (decor chỉ gồm loại đã dựng, instancing, decoHides, logic không đụng)
node tools/test_anhsang.js   # test ánh sáng & nước: bản đồ độ sâu (nông/sâu, bờ, cột cầu, thuyền), đèn lồng tất định + dịu khi đã đi, đom đóm Points vàng ấm, chỉ Ch.1–2 bật nước theo độ sâu
CHROME=/usr/bin/google-chrome node tools/shot_anhsang.js [index.html] [nhãn]  # ảnh Ch.1–3 dọc/ngang + cận cảnh đèn lồng / đom đóm / mép nước, draw call, kiểm tất định → tools/shots/as-*; python3 tools/sheet_anhsang.py truoc sau → media/tuan7-anh-sang-*.jpg
CHROME=/usr/bin/google-chrome node tools/shot_biome.js [index.html] [nhãn]  # ảnh 3 map dọc/ngang + cận cảnh cây (CLOSE=1), draw call/tam giác, kiểm cây không che quân → tools/shots/
CHROME=/usr/bin/google-chrome node tools/shot_skills.js [index.html] [nhãn]  # ảnh từng kỹ năng + đèn lồng/đom đóm, draw call, kiểm tra tất định → tools/shots/
```

Mở `index.html` (chạy được từ `file://`). Cờ URL: `#map=thu`, `#ch=ch1` (chạy thẳng một chương từ màn chương, bản lưu tạm trong bộ nhớ, không đụng bản lưu thật; thêm `&skip=1` để bỏ màn chương), `#biome=fen`, `#sel=4,5` (chọn sẵn ô), `#seed=N`, `#fps=1`, `#manual=1`, `#lang=en` (ngôn ngữ).

Kiểm tra phát hành (Chrome + Playwright, xem `tools/CHECKLIST-0.1.md`):

```bash
CHROME=/usr/bin/google-chrome node tools/qa_mobile.js en   # vùng chạm, vùng an toàn, xoay, cỡ chữ, bảng không che quân: 3 khung × 9 trạng thái
CHROME=/usr/bin/google-chrome node tools/bot_play.js 42     # bot chạm thật: Chơi mới → Ch.1 → Ch.3, đo lỗi console / kẹt / chạm hụt
CHROME=/usr/bin/google-chrome node tools/perf_probe.js      # JS mỗi khung khi đang đánh, CPU chậm ×4; draw call, tam giác
```

Chụp màn hình không giao diện (cần Chrome, Node ≥ 22):

```bash
CHROME=/usr/bin/google-chrome MOBILE=1 DPR=2 node tools/cdp.js "sel=1,13" 390,844 wait:5000 shot:phone
CHROME=/usr/bin/google-chrome node tools/cdp.js "" 390,844 "tapat:__vd.screenOfTile(7,12).join(',')" "eval:JSON.stringify(__vd.G.sel)"
```

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `data/terrain.json` | Bảng địa hình (GDD 3.1): chi phí đi theo loại quân, Né, Thủ |
| `data/units.json` | Mẫu đơn vị: class + chỉ số cá nhân, nhãn, loại di chuyển, túi vũ khí, kỹ năng, hành vi AI, cơ chế quái (`traits`), `look` cho phần vẽ |
| `data/classes.json` | Bảng class (GDD 5.2): chỉ số gốc, growth, loại vũ khí cầm được |
| `data/weapons.json` | Vũ khí, loại vũ khí, khắc chế (GDD 2.4–2.5), `highGround` cho cung/nỏ |
| `data/skills.json` | Kỹ năng chủ động (GDD 2.6): tài nguyên, giá, tầm, loại mục tiêu, hiệu ứng dạng dữ liệu |
| `data/chapters.json` | Chương theo thứ tự: map (+ ghi đè lớp quân/roster), gia nhập, thắng/thua, luật, hội thoại, gợi ý hướng dẫn |
| `data/maps/*.json` | Map: 3 lớp ASCII + roster (+ `exits`, `decor`) |
| `src/00-util` … `29-biome`, `40-fx`, `41-weather`, `50-rig`, `51-bestiary`, `70-pixelfont`, `80-audio` | Module nền giữ từ Cinderwatch |
| `src/11-shared.js` | Phần dùng chung tách từ Cinderwatch: vật liệu, `Soup.seg`, `clothPanel`, thư viện đồ vật `PROP` |
| `data/i18n/*.json` | Chuỗi chữ cho người chơi theo ngôn ngữ (vi, en; GDD 12.1) |
| `src/05-i18n.js` | Đa ngôn ngữ: `I18N` (tra khóa, chọn ngôn ngữ), `T(khóa, tham số)`, `Txt.*` ghép chữ từ id dữ liệu (tên, mục tiêu, lý do thắng/thua) |
| `src/34-core.js` | **Logic lõi** (thuần dữ liệu): đọc/kiểm tra map, tạo đơn vị, tra ô, chi phí di chuyển, RNG có seed |
| `src/35-board.js` | Vẽ bàn cờ ô vuông từ trạng thái map |
| `src/36-combat.js` | **Công thức chiến đấu** (thuần dữ liệu): `Core.forecast` (không đổi trạng thái), `Core.fight` (ghi HP, trả nhật ký đòn) |
| `src/36-play.js` | **Điều khiển lượt** (thuần dữ liệu): chọn quân → ô đích → đi → Đánh/Chờ/Hoàn tác, chọn mục tiêu → dự báo → xác nhận → phát lại (`battleView`); vòng lượt Ta → Địch → NPC, nước đi tạm cho quân máy |
| `src/37-skills.js` | **Khung kỹ năng** (thuần dữ liệu): mục tiêu, tài nguyên, `Core.useSkill` (sát thương thật, trạng thái/môi trường ghi nhận) |
| `src/56-overlay.js` | Tô vùng đi được (xanh = dừng được, tím = chỉ đi qua), vẽ đường đi; tô tầm đánh và mục tiêu (đỏ) |
| `src/54-anim.js` | Hoạt ảnh hiển thị bằng GSAP Timeline (đi, chuỗi trận đánh), tua theo đồng hồ của Play; không ghi vào logic |
| `src/55-units.js` | Vẽ đơn vị bằng rig người của Cinderwatch (tạm); tư thế đi/đánh đọc từ `54-anim` |
| `src/58-anhsang.js` | Ánh sáng & môi trường (tuần 7 mục 5): độ chập chờn đèn lồng `denFlick`, đom đóm `THREE.Points`, bản đồ độ sâu nước `waterDepthData` / `applyWaterDepth` |
| `src/72-hud.js` | HUD (font hệ thống, có dấu tiếng Việt; số sát thương dùng `70-pixelfont`): menu, bảng dự báo, bảng phát lại trận |
| `src/90-main.js` | Camera (giữ từ Cinderwatch), nhập liệu, vòng lặp, khởi động |
| `legacy/` | File Cinderwatch không build nữa, giữ để tham khảo (đường đi, địa hình cong, đồ vật, UI cũ) |
| `tools/` | `build.py`, `test_core.js`, `cdp.js`, `record.js` |

Quy ước: các file `src/*.js` được nối theo thứ tự tên vào một hàm; `34-core.js`, `36-combat.js` và `36-play.js` không được dùng THREE/DOM để còn chạy trong Node.

## Định dạng map (`data/maps/<id>.json`)

```json
{
  "id": "thu", "name": "Map thử", "biome": "ashen",
  "terrain": ["MM..FF....MM", "..."],
  "height":  ["220000000022", "..."],
  "units":   ["............", ".......E....", "..."],
  "roster":  { "A": ["dang", "linh", "tran"], "E": ["vien_giao", "vien_kiem", "vien_kiem"], "N": ["dan_lang"], "C": ["thuoc_nho"] }
}
```

- Mỗi lớp là mảng dòng, dòng 0 là phía Bắc. Các lớp phải cùng kích thước; tối đa 16×20, chuẩn 12×16.
- `terrain`: `.` đồng · `=` đường · `F` rừng · `M` núi · `~` nước nông · `W` nước sâu · `B` cầu · `S` đầm lầy · `T` tháp đèn · `P` miếu · `#` vách · `^` dốc.
- `height`: chữ số 0–3.
- `units`: `A` ta · `E` địch · `N` NPC · `C` rương · `.` trống.
- `roster`: gán mẫu (khóa trong `data/units.json`) cho từng ký hiệu **theo thứ tự đọc** trái→phải, trên→dưới. Với `C` là mã vật phẩm trong rương.
- `biome`: bảng màu/ánh sáng Cinderwatch (`ashen`, `frost`, `fen`, `ember`, `dunes`).
- `exits` (tùy chọn): ô thoát của đạo tặc và ô đích mặc định của điều kiện `reach` / `area`.
- `decor` (tùy chọn, chỉ phần vẽ): `wall: "nha"` vẽ ô `#` thành nhà tranh; `boats: [[x,y],...]` thuyền neo.

`Core.validateMap` báo lỗi rõ ràng khi sai kích thước, ký hiệu lạ, độ cao ngoài 0–3, roster lệch số lượng, mẫu không tồn tại, hoặc quân đứng trên ô không đi được.

## Ghi công

- Cinderwatch © Kevin Ngo, MIT ([LICENSE](LICENSE)).
- three.js, MIT ([notice](vendor/LICENSE-three.txt)).
- Checklist phát hành tham khảo [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) © Majid Manzarpour, MIT (chỉ rút checklist, không chép mã).
- Ngọn lửa đèn lồng và đom đóm (tuần 7) tham khảo ý tưởng của [interactive-low-poly-environment](https://github.com/1391819/interactive-low-poly-environment), MIT (chỉ tham khảo cách làm, không chép mã).
- Icon 4 nút HUD (Hết lượt, Lưu tạm, Tua, Cài đặt): [Kenney Icon Font](https://github.com/nicodinh/kenney-icon-font) 0.2.0 © Kenney.nl & SamBrishes, **CC0 1.0** (không bắt buộc ghi công; ghi để cảm ơn) — glyph gốc ở `vendor/kenney-icons/`, giấy phép [vendor/LICENSE-kenney-icons.txt](vendor/LICENSE-kenney-icons.txt). Các icon còn lại (tài nguyên, trạng thái, vũ khí, rương/làng/đèn lồng) do Vân Đăng tự vẽ bằng code (`tools/icons_draw.py`).
- GSAP 3.15.1 (lõi), © GreenSock, thuộc Webflow; **không phải MIT**: giấy phép "Standard No Charge" (miễn phí, kể cả thương mại; cấm dùng làm công cụ dựng hoạt ảnh trực quan cạnh tranh Webflow; giữ nguyên dòng bản quyền) ([ghi chú](vendor/LICENSE-gsap.txt), [giấy phép](https://gsap.com/standard-license)).
