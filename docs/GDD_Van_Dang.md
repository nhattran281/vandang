# VÂN ĐĂNG — Tài liệu Thiết kế Game (GDD)

> Phiên bản 0.37 · 07/12/2026 · Tài liệu sống: sửa dần theo từng tuần.
> Tên dự án tạm: **Vân Đăng** (có thể đổi).

---

## 0. Tóm tắt một đoạn

Game nhập vai chiến thuật theo lượt trên lưới ô, góc nhìn 3D isometric, chạy trong **một file HTML** trên trình duyệt (ưu tiên điện thoại, màn hình dọc). Khung luật lấy từ **Fire Emblem GBA**, thêm "gia vị" kỹ năng – trạng thái – tương tác môi trường kiểu **Baldur's Gate 3 / D&D 5e (bản nhẹ)**. Thế giới u ám dựa trên **truyện dân gian Việt Nam**. Người chơi là Đăng, một thợ săn quái vật mang đèn lồng lửa xanh, bảo vệ con nuôi Linh và thắp lại các tháp đèn Trấn để đẩy lùi sương ma.

**Trụ cột trải nghiệm**
1. Mỗi nước đi là một bài toán rõ ràng (bảng dự báo minh bạch, không may rủi vô lý).
2. Ánh sáng là cơ chế: đèn, đuốc, tháp đèn xua sương và quyết định thông tin.
3. Bản sắc Việt: quái vật, lễ hội, truyền thuyết dân gian là gameplay chứ không chỉ là trang trí.

---

## 1. Nền tảng kỹ thuật

- **Nền:** fork repo `kevintngo/cinderwatch` (MIT, three.js r170 cũng MIT). Giữ lại:
  - `tools/build.py` (nối `src/*.js` + chèn three.js → một `index.html`)
  - `00-util` (toán, RNG có seed, noise), `10-gfx` (texture/geometry sinh bằng code), `20-post` (render nửa độ phân giải + dither, tilt-shift, vignette, film grain)
  - `29-biome`, `40-fx`, `41-weather` (bảng màu, ánh sáng, hạt, thời tiết)
  - `50-rig` (nhân vật dựng từ bộ phận instanced), `70-pixelfont`, `80-audio` (âm thanh tổng hợp)
  - `tools/cdp.js`, `tools/record.js` (Chrome không giao diện, chụp/quay, chạy theo seed)
- **Gỡ bỏ:** `60-towers`, `61-monsters`, `62-game` (logic tower defense thời gian thực).
- **Viết mới:** lưới ô, tìm đường, lượt chơi, chiến đấu, kỹ năng, trạng thái, AI, tiến trình, sự kiện chương, UI chiến thuật.
- **Hoạt ảnh hiển thị: GSAP (chỉ phần lõi)** — dùng cho di chuyển đơn vị, chuỗi trận đánh (Timeline: lao tới → trúng/trượt → số sát thương → phản đòn → đánh đôi), camera, UI, màn lên cấp, tua nhanh lượt địch. Đặt ở `vendor/`, `build.py` chèn vào như three.js. **Chạy theo vòng lặp game** (không theo đồng hồ thật) để phát lại theo seed và `record.js` vẫn khớp từng khung hình. **Không dùng trong logic**: kết quả trận do logic tính trước, GSAP chỉ phát lại. Đưa vào đầu tuần 6, commit riêng. *(Không dùng Motion/Framer Motion: thiên về UI React, trùng việc với GSAP.)*
  - **Đã làm (tuần 6 mục 1, chốt 28/11):** GSAP **3.15.1** lõi (`vendor/gsap.min.js`, giữ nguyên dòng bản quyền; ghi chú giấy phép `vendor/LICENSE-gsap.txt`). Mã hiển thị ở `src/54-anim.js`: Timeline **đi** (từng ô, nảy khi đổi bậc, quay mặt) và Timeline **trận** (lao tới + vung → trúng: giật lùi, chớp, HP tụt / trượt: **né sang bên** → số sát thương bay lên → lùi về; phản đòn, đánh đôi là các đòn tiếp theo trong nhật ký `Core.fight`; rút lui; +EXP). Mọi Timeline **tạo ở trạng thái dừng** và mỗi bước vòng lặp được **tua tới đúng đồng hồ của trận** (`P.anim.t`, `P.battle.t`, tăng bằng dt của vòng lặp); không dùng bộ đếm thời gian chung của GSAP. Nhịp (giây) dùng chung từ `Play.TIMING`. Logic (`34`–`39`) không dùng GSAP.
  - **Tua lượt địch:** nút "Địch: x1" (góc trên phải) / phím T xoay **x1 → x2 → x4 → Bỏ qua**; chỉ nhân dt cho lượt Địch/NPC (băng chữ, đi, trận, nghỉ giữa quân), không đổi thứ tự tính hay số lần gọi RNG → kết quả giống hệt ở mọi tốc độ; bảng Lên cấp không bị tua; tốc độ được nhớ giữa các lần chơi (`localStorage`, trừ chế độ công cụ `#manual`).
  - **Camera, UI, màn lên cấp chưa chuyển sang GSAP**; rung camera chốt hạ lấy biên độ từ Timeline trận (`V.shake`), phần vẽ cộng độ lệch vào camera (tuần 6 mục 2). Xem lại khi làm hình ảnh tuần 7.
- **Nguyên tắc kiến trúc**
  - Tách **logic** (thuần dữ liệu, chạy được không cần đồ họa) khỏi **phần vẽ**. Mọi thứ về tạo hình/rig/hiệu ứng chỉ nằm ở tầng hiển thị (`src/29-biome.js`, `src/30-cay.js`, `src/40-fx.js`, `src/50-*`, `src/54-anim.js`, `src/55-*`, `src/57-*`, `src/72-hud.js`); không kéo DOM/THREE/GSAP vào `34-core`, `35-status`, `36-combat`, `36-play`.
  - Mọi dữ liệu (class, nhân vật, vũ khí, kỹ năng, trạng thái, quái, chương, map) là **JSON**.
  - RNG có seed → phát lại trận, test tự động AI vs AI, giả lập cân bằng.
  - Giữ file `index.html` nhẹ: đa giác và dữ liệu vẽ vừa phải để tải nhanh trên điện thoại.
- **Tài nguyên đồ họa ngoài (asset pack):** chưa dùng. Đồ họa vẫn sinh bằng code theo Cinderwatch. Xem lại ở tuần 7; nếu mua thì ưu tiên gói icon RPG (vật phẩm, kỹ năng, trạng thái) và phải kiểm tra giấy phép từng gói (thương mại, game web).
- **Nguồn tham khảo hình ảnh (tuần 7, chốt 28/11):**
  - `1391819/interactive-low-poly-environment` (MIT): shader **lửa trại** và **đom đóm** (Points + đèn chiếu dịu), mặt nước có màu theo độ sâu → tham khảo cho đèn lồng của Đăng, đom đóm quanh Linh, Ma trơi, nước ở map A/B/E.
  - `eliemichel/PolyworldJs` (**CC BY 4.0**): rừng low-poly sinh bằng code, dùng instancing → tham khảo cho map C (rừng, rễ Mộc tinh). Nếu lấy code thì **phải ghi công**. *(29/11, tuần 7 mục 3: chỉ tham khảo ý tưởng instancing, **không lấy code** → không bắt buộc ghi công.)*
  - Kenney (isometric tiles/nhân vật): chỉ tham khảo **tỷ lệ khối và bố cục trên ô**, không lấy mô hình.
  - **Không dùng:** `polyfork-catalog` (mô hình GLB lệch phong cách sinh bằng code, làm nặng file; điều khoản cấm đăng lại/phân phối lại file — nhúng vào HTML công khai có thể vi phạm) · `plodnik/three-js-tutorial-app` (không có giấy phép).
- **Ghi công bắt buộc:** Cinderwatch (MIT), three.js (MIT), **GSAP — giấy phép "Standard No Charge" của GreenSock (thuộc Webflow), không phải MIT**: miễn phí kể cả thương mại, cấm dùng làm công cụ dựng hoạt ảnh trực quan cạnh tranh Webflow, **không được xoá/sửa dòng bản quyền** (đã ghi trong README + `vendor/LICENSE-gsap.txt`), D&D SRD 5.1 (CC-BY-4.0) nếu dùng tên/cơ chế class; PolyworldJs (CC BY 4.0) và interactive-low-poly-environment (MIT) **nếu lấy code**.
  - *(29/11, tuần 6 mục 3)* `index.html` phát hành có **nguyên văn thông báo MIT của Cinderwatch** ở chú thích đầu file (MIT yêu cầu đi kèm mọi bản sao); README ghi công thêm `threejs-game-skills` (MIT, chỉ tham khảo checklist, không chép mã).

### 1.1 Cảm giác chơi & UI di động (chốt 28/11)
- **Khoảnh khắc chốt hạ:** khi **chí mạng** hoặc **hạ gục** — hit-stop ngắn (dừng hình ~60–100 ms), rung camera nhẹ, vệt chém / tia sáng trúng đích (`src/40-fx.js`), âm thanh có trọng lượng (`src/80-audio.js`). Làm bằng GSAP Timeline ở **tuần 6**. Có nút tắt rung cho người nhạy cảm.
  - **Đã làm (tuần 6 mục 2, chốt 29/11):** hit-stop **chí mạng 80 ms, hạ gục 100 ms** (cả hai thì lấy mức lớn hơn, không cộng); trượt không có hit-stop. Trong lúc dừng hình: tư thế hai bên, HP, số sát thương đứng yên; hết dừng mới tụt HP, bay số, lùi về. Thời lượng nằm trong đồng hồ trận: `Play.beats(res)` (`src/36-play.js`) tính mốc từng đòn từ nhật ký `Core.fight`, dùng chung cho `P.battle.dur`, `battleView` và Timeline trận → logic và Timeline cùng độ dài; không đổi kết quả hay số lần gọi RNG; `record.js` khớp từng khung. Hằng số trong `Play.TIMING` (`HITSTOP_CRIT/KO`, `SHAKE_CRIT/KO`, `SHAKE_TIME`).
  - **Rung camera:** bật lúc trúng, giữ trong lúc dừng hình, tắt dần ~0,3 s; lệch tối đa ~0,1 ô (chí mạng) đến ~0,15 ô (chí mạng + hạ gục).
  - **Hình ảnh/âm thanh trúng (`battleFX` trong `src/55-units.js`):** đòn nặng = chớp sáng + **vệt chém** (đánh gần) hoặc chớp hình sao (đánh xa) + tia lửa + tiếng `heavyHit`; **đòn thường** = vài tia lửa nhỏ + tiếng chém nhẹ (giữ, chốt 29/11).
  - **Tua lượt địch:** x2/x4 vẫn có hit-stop (ngắn lại theo tốc độ); **Bỏ qua** thì không có hit-stop, rung hay hiệu ứng.
- **Cài đặt (chốt 29/11):** bảng **Cài đặt** mở từ màn chính và trong trận (nút dưới nút tua, chỉ hiện ở lượt ta khi rảnh tay); mở thì trận dừng, chỉ các nút của bảng bấm được. Gồm **Rung camera** và **Âm thanh** Bật/Tắt (phím tắt R / M, Esc đóng), nhớ qua các lần chơi (`localStorage`), `#manual` luôn bật cả hai. Âm thanh hiệu ứng bật sau lần chạm/phím đầu tiên; ~~chưa có nhạc/tiếng nền (tuần 11)~~. *(05/12, tuần 11 mục 1a)* Thêm **Nhạc** Bật/Tắt (phím N, `localStorage` `vandang.music`), tách khỏi Âm thanh (tiếng nền thuộc Âm thanh; tắt Âm thanh thì câm cả nhạc); `#manual` không phát nhạc; tab ẩn → tạm dừng âm thanh (`AU.setPaused`). Màn ngang thấp: bảng xếp 2 cột.
- **Nhạc & tiếng nền (tuần 11 mục 1a, chốt 05/12, `main` `0d10a28`):** **tự viết bằng WebAudio** trong `src/80-audio.js` (không dùng ZzFXM; bỏ nhạc pad/piano/trống chưa dùng của Cinderwatch). 3 bài tự soạn theo chất liệu dân ca (ngũ cung, luyến, rung), không chép bài nào, vòng 8 ô nhịp: **`ngay`** (trận ban ngày, điệu Bắc, 92 bpm ~21 s: sáo trúc + đàn tranh rải + trống / phách) · **`dem`** (trận ban đêm, hơi oán, 66 bpm ~29 s: đàn bầu luyến / rung + nền trầm + mõ) · **`nghi`** (câu ru, 72 bpm ~27 s: Nghỉ chân, màn chính, Hết chiến dịch). Chọn bài + **tiếng nền** theo bảng màu của map (`AU.BIOME`: gió có sẵn · **nước** · **côn trùng đêm** mới); Nghỉ chân thêm lửa trại + côn trùng. Tiếng nền nhỏ hơn nhạc (`nAmb` 0,4 · `nMusic` 0,6). Lịch nốt **tất định**, đặt trước 0,3 s theo đồng hồ âm thanh, gọi từ vòng lặp game (`audioScene` + `AU.update` trong `frame`), không đọc / ghi trạng thái trận, không dùng RNG của Core. Kiểm tra: `tools/test_nhac.js` (11 bài) · `tools/shot_nhac.js` (Chrome: đúng bài theo cảnh, tắt Nhạc / nhớ / tab ẩn / `#manual`, ghi WAV nghe thử `tools/shots/nhac-*.wav`) · mọi `test_*.js` (33 file) qua · `qa_mobile` **139/139** vi + en, 0 lỗi console. `index.html` 1 964 488 → **1 972 740 byte** (+8 252, +0,4%).
- **UI một tay (màn dọc 390×844):** nút hành động chính (**Đánh · Chờ · Hoàn tác · Hết lượt**) nằm ở **vùng ngón cái, 1/3 dưới màn hình**. Bảng dự báo và nút đổi vũ khí ◀ ▶ gọn, tương phản cao, chữ rõ, **không che ô mục tiêu hay quân đang giao tranh** (tự dời lên trên/xuống dưới theo vị trí mục tiêu). Làm ở **tuần 6** cùng checklist mobile.
  - **Đã làm (tuần 6 mục 3, chốt 29/11):** mọi nút cao **≥ 44 CSS px**, cách nhau ≥ 6 px; chữ nhỏ nhất **12 px**; gợi ý / dòng mục tiêu dài **xuống dòng** (không ép co chữ); HUD nằm trong vùng an toàn (tai thỏ, thanh home) ở cả màn dọc lẫn ngang. **Hàng nút hành động luôn sát đáy**: Hết lượt (lượt ta, rảnh tay) · Hoàn tác/Chờ/Kỹ năng/Đánh (menu sau khi đi) · Quay lại/Đánh (chọn mục tiêu); thanh ◀ ▶ ngay trên hàng nút. **Cột nút góc trên phải** (cố định chỗ): Lưu tạm · Tua · Cài đặt. Bảng dự báo / thông tin ô / danh sách kỹ năng nằm ngay trên hàng nút và **tự dời** (`HUD.place`, `src/72-hud.js`): thử dưới-trái → trên-trái (dưới chữ gợi ý và nút nửa trên) → phải → (màn ngang) bản hẹp 320 px cạnh cột nút; chỗ nào cũng che thì lấy chỗ **che ít nhất**; giữ nguyên chỗ suốt một trận đang phát. Số sát thương bắt đầu cao hơn đầu quân. Màn chính ở màn ngang thấp xếp nút 2 cột.
  - **Chữ dài xuống dòng thay vì ép ngang** *(06/12, T12-1, PR #5, `main` `23e489c`)*: mô tả kỹ năng, thông tin ô / quân, ghi chú chế độ chơi **xuống dòng theo chiều rộng đo thật**; bảng tính chiều cao theo số dòng để `HUD.place` chọn chỗ. Nhãn một dòng giảm cỡ chữ (tối thiểu **12 CSS px**) rồi rút gọn khi cần; mô tả kỹ năng tối đa 2 dòng (ngang) / 3 dòng (dọc). Ngưỡng ép ngang chấp nhận **≥ 85%**: thấp nhất trước → sau vi **62,5% → 85,1%**, en **54,9% → 85,1%** (`src/72-hud.js`, `73-hud-nghi.js`; `qa_mobile` thêm `QA_SQUEEZE=1`, `QA_ONLY=tiles`). `qa_mobile` vi / en **139/139**, 0 lỗi console. `index.html` +1 972 byte.
  - **Chạm ô (`pickTile`, `src/90-main.js`):** thử mặt ô từ cao xuống thấp; ô cao sát mép map chạm được (trước 29/11 cả hàng 0 của Ch.3 không chạm được). *(06/12, PR #8, `main` `54bfe21`)* Danh sách cao độ ô **tính lại mỗi lần chạm** bằng `pickLevels(S)` (`src/35-board.js`), không đệm (`S._pickLv` cũ), vì cao độ ô đổi theo triều / đất nâng — trước đó Ch.8 lượt 4 có 56 ô không chạm được (người chơi thật cũng bị). Kiểm tra: `tools/test_pick_tide.js` (3 bài, không cần Chrome).
  - **Camera xoay 360° + chạm thân quân** *(06/12, tuần 12, PR #9, `main` `99f8994`)*: nút **↺ ↻** (90°/lần, cùng hàng nút Tua), nút **Góc gốc** khi đã xoay, **vặn hai ngón**, phím **Q / E / 0**. Góc ngẩng tính lại theo góc xoay (`camElevNeed`, bậc 3°, tối đa 56°); góc 0° giữ như cũ. **Chạm vào thân quân = chọn ô quân đứng** (`pickUnit` / `pickAt`) → ô bị vật che sát vẫn chọn được (Ch.8 (5,8) sau tháp (5,9) chỉ lộ dải 0,2 đơn vị). Bot nhắm bằng `pickAt`. **Ch.5: ở góc xoay khác 0° còn ≤ 4 ô bị che** ở độ ngẩng tối đa; chỉ đảm bảo chạm sạch mọi ô ở **góc gốc**. `qa_mobile` miễn nút xoay khỏi luật "nút ở 1/3 dưới". Kiểm tra: `tools/test_xoay.js`, `tools/qa_xoay.js` (Ch.8 dọc + ngang: 9 quân chạm thân đúng ô ở các góc, 4 lần ↻ = 360°, vặn hai ngón). `index.html` 2 021 911 → **2 028 199 byte** (+6,3 KB).
  - **Checklist phát hành** (`tools/CHECKLIST-0.1.md`, rút từ `threejs-game-skills`): `tools/qa_mobile.js` (3 khung nhìn × 9 trạng thái + chạm mọi ô Ch.1–3), `tools/bot_play.js` (bot chạm thật Chơi mới → Ch.1 → Ch.3; giới hạn cứng **30 lượt/chương** = hòa, **3 phút/lần chạy** = treo; *(02/12)* `BOT_CH=chN` chạy riêng một chương qua `#ch=chN`), `tools/perf_probe.js` (JS mỗi khung khi đang đánh, CPU ×4). Chrome không giao diện vẽ bằng CPU nên FPS phải đo trên điện thoại thật. *(03/12, tuần 10 mục 1)* `qa_mobile.js` thêm `kynang6` / `chatre6` + chạm mọi ô Ch.6: **69/69** ở cả vi lẫn en, 0 lỗi console. *(04/12, tuần 10 mục 3a)* Thêm `intro8` / `trieu8` + chạm mọi ô Ch.8: **85/85** ở cả vi lẫn en, 0 lỗi console.
- **Luật "sống" trên bàn cờ:** mỗi kỹ năng/hiệu ứng khi chạy thật phải có phản hồi hình ảnh rõ ràng, không chỉ là con số. Tuần 7 làm hiệu ứng hình ảnh cho **4 kỹ năng của Đăng** (logic đã có); trạng thái, môi trường, đặc tính quái vẫn ở **tuần 8** như lộ trình.
  - **Trạng thái (tuần 8 mục 1, chốt 02/12):** icon trạng thái (bộ icon tuần 7) **trên đầu mọi quân** đang mang; dòng trạng thái (icon + tên + mức + số lượt còn) trong **bảng thông tin**; hàng icon dưới tên hai bên và dòng "Khiên N" trong **bảng dự báo**; **nhãn nổi** trên đầu quân lúc gắn / hết / Bỏng trừ máu / mất lượt / không dính (`P.sfx` của `Play`, sống `Play.SFX_TIME` = 1,4 s, chỉ để hiển thị, không ảnh hưởng logic hay RNG). Chữ vi/en. Kiểm tra bằng ảnh: `tools/shot_status.js` → `media/tuan8-trang-thai.jpg`.
  - **Cơ chế quái (tuần 8 mục 3, chốt 02/12, `src/57-quai.js`, chỉ phần vẽ, không thêm draw call / đèn):** Ma da **lặn** = chìm dưới mặt nước, tối ngả xanh, tắt đốm ma trơi + 2 vòng gợn nước loang trên ô; lặn xuống / nổi lên bắn bọt + tiếng nước, nhãn "Lặn" / "Nổi lên". **Kéo** = trận dài thêm `PULL_TIME` 0,6 s (`Play.beats` → `tPull`, Timeline `V.pull`), quân bị kéo trượt từ ô cũ xuống ô nước kèm vệt bọt + tay ma, tới nơi bắn nước, nhãn "Bị kéo xuống nước!". **Tiếp sức** = dây mờ vàng cam nét đứt từ mỗi trành còn sống tới Hùm tinh + số "+N" ngay trên lưng Hùm tinh. Bảng thông tin ghi "Tiếp sức +N Sức +N Tốc (còn K trành)" / "Đang lặn dưới nước: không nhắm được (Soi để lộ)"; bảng dự báo ghi tiếp sức và "Trúng thì kéo xuống nước" (chỉ khi kéo được thật). Nhãn HUD bám vị trí đang vẽ của quân (`HUD.headOf`). Ảnh: `tools/shot_quai.js` → `media/tuan8-quai-{an,keo,tiep-suc,ngu}.jpg`.
  - **Đạo tặc & viện binh (tuần 8 mục 5, chốt 02/12):** nhãn nổi "Mở rương: X" · "Tẩu thoát!" · "Thu hồi: X" (hạ đạo tặc) · "Viện binh!" · "Chặn viện binh"; **icon rương nhỏ trên đầu** quân địch đang mang đồ; bảng thông tin ghi "Đang mang: X", "Rương đã bị mở". Viện binh: suốt lượt sắp tới, **ô xuất hiện tô tím** (bị chặn thì **xám**), gợi ý thêm "Viện binh tới cuối lượt địch (ô tím)", chạm ô xuất hiện / ô chặn có dòng giải thích. Quân mới có hình ngay (`syncUnitViews`, `src/55-units.js`). Ảnh: `tools/shot_dao_tac.js` + `tools/sheet_dao_tac.py` → `media/tuan8-{dao-tac,vien-binh,thang-class}.jpg`.
  - **Kỹ năng Lam Thủy (tuần 9 mục 4, chốt 03/12, `src/57-skillfx.js`):** hiệu ứng hình cho Triều (ô hóa nước), Cuốn (kéo), Sương Mát, Sét Ướt (tia sét lan qua từng ô dẫn / quân Ướt). Ảnh: `tools/shot_ch5.js` + `tools/sheet_ch5.py` → `media/tuan9-{dam-ho,quan-ch5,lam-thuy,thap-sang}.jpg`.
  - **Ch.6 (tuần 10 mục 1, chốt 03/12, `src/57-moc.js`, chỉ phần vẽ):** 4 InstancedMesh (`MAT.deco`, +4 draw call khi map có thứ đó, gắn vào nhóm bàn cờ): **rễ** (vươn dần từ đất 0,6 s, đất quanh rễ ánh tím) · **đá** (vách xám rêu cao / đá lở nâu thấp, trồi lên 0,4 s + bụi) · **khối đất nâng** (trồi lên 0,5 s + bụi) · **xác** (người nằm trong vải liệm + quầng tím mờ; quân vừa ngã chờ 1 s mới nằm xuống). Sprite 40-fx: **ô rễ sắp lan** (vệt tím nhấp nháy, lượt ta) · **vòng rễ quấn** quanh chân quân đang Trói · **khói tím** 1,2 s khi xác dậy. Nhãn "Chặt N ô rễ" · "Xác dậy!"; bảng thông tin: "Rễ Mộc tinh: đứng đây cuối lượt địch thì bị Trói" / "Rễ sắp lan tới ô này" / vách / đá lở (còn N lượt) / đất nâng / xác / "Vừa thoát rễ"; gợi ý rễ 2 lượt đầu. Ảnh: `tools/shot_ch6.js` + `tools/sheet_ch6.py` → `media/tuan10-{ch6-map,quan-ch6,son-nhan,re-xac}.jpg`.
  - **Ch.8 hiệp 1 (tuần 10 mục 3a, chốt 04/12, `src/57-trieu.js`, chỉ phần vẽ):** **mặt nước triều** = 2 lớp mặt phẳng chàm trong suốt (nông mỏng sát đất — quân lội tới mắt cá; sâu cao hơn, tối hơn), vật liệu riêng không ánh sáng (không dùng `MAT.water` của bàn cờ vì nó đọc bản đồ độ sâu dựng lúc build → ô đất bị vẽ thành bọt trắng); dựng lại khi mức nước đổi; gợn sóng + ánh trăng lấp lánh bằng sprite. **Báo nước lên:** suốt lượt ta, ô sắp ngập nông tô **lam nhạt**, sắp ngập sâu tô **lam đậm** (`56-overlay`); gợi ý "Nước lên lượt sau (ô xanh lam)"; bảng thông tin ô: mức nước hiện tại / lượt sau, ngập nông / sâu, "Nước lên lượt sau: ngập sâu (bị đẩy lên ô khô + Ướt)", ô thấp ngập ở mức nào. Nhãn nổi **"Nước cuốn!"** khi bị đẩy. **Đèn lồng của dân:** cột tre + **đèn ông sao 5 cánh** (vàng = soi sương, đỏ = +Sức, lam = +Thủ), quầng ấm chập chờn; đèn soi sương có vòng sáng trên đất + đèn điểm; bảng thông tin ô có đèn ghi hiệu ứng. Màn chương thêm dòng **Thủy triều** và **Đèn lồng** ("6 đèn của dân: 2 soi sương · 2 +Sức · 2 +Thủ"). Ảnh: `tools/shot_ch8.js` + `tools/sheet_ch8.py` → `media/tuan10-ch8-{mo-dau,thuy-trieu,vo-minh}.jpg`.
  - **Cầu gãy** *(04/12, tuần 10 mục 3b-2, `main` `ec1cad5`, `src/57-trieu.js`, chỉ phần vẽ)*: ô cầu đã sập = nước sâu + xác cầu (hai nửa sàn tre chúc xuống nước, cọc gãy, lan can lủng lẳng, 2 ván trôi bập bềnh, bọt quanh cọc); lúc sập nước bắn tung + bọt loang 1,2 s. +1 mesh (xác cầu) + 2 mesh nhỏ / cầu sập.
  - **Nhãn nổi không chồng nhau** *(tuần 10 mục 3b-2, `HUD.labelSlot`)*: nhãn trùng chỗ nhãn khác trong khung (của **bất kỳ** quân nào) dời lên một bậc → "Cầu sập!" / "Triều cường!" (và 2 cầu sập cùng lượt) tách nhau.

---

## 2. Hệ thống chiến đấu (khung Fire Emblem)

### 2.1 Lượt chơi
- Lượt Người chơi → lượt Địch (→ lượt NPC/Đồng minh nếu có).
- Mỗi đơn vị: **di chuyển, rồi 1 hành động** (Đánh / Kỹ năng / Vật phẩm / Mở rương / Thắp / *Chặt rễ* / Chờ). Không đánh rồi đi tiếp. **Không có điểm hành động (action point).**
- **Đi qua ô có quân:** đi xuyên quân cùng phe, không dừng trên ô có quân. NPC là phe riêng: **ta và địch đều không xuyên qua NPC**. **Vật trên mặt đất (rương) chặn đường** quân đi đất và quân bơi; **quân bay bay qua được nhưng không đậu xuống**. Mở rương từ ô kề bên.
  - *(02/12, tuần 8 mục 5)* **Mở rương phía ta** (móc nối cho Mèo, Ch.4): nút **Mở rương** hiện trong menu sau khi đi khi quân có `moRuong` đứng kề rương chưa mở; đồ vào túi (`u.loot` → kho đồ chiến dịch cuối chương), mở xong hết lượt quân đó, không Hoàn tác (`Play.chestsOf` / `Play.openChest`).
  - *(03/12, tuần 10 mục 1)* **Chặt rễ** (Ch.6): nút hiện khi quân ta có ô rễ Mộc tinh ở ô đứng hoặc 4 ô kề; xoá hết các ô rễ đó, hết lượt quân đó, không Hoàn tác (`Play.rootsOf` / `Play.cutRoots`, `Core.cutRoots`).
- Bị tấn công thì **phản đòn** nếu còn sống và vũ khí đủ tầm.
- **Thao tác đánh (chốt tuần 3):** đi xong → **Đánh** (chỉ hiện khi có địch trong tầm) → ô đỏ = tầm đánh → chạm một địch để xem **bảng dự báo** → chạm lại mục tiêu hoặc bấm Đánh để xác nhận → phát lại nhật ký đòn. Khi đang chọn mục tiêu vẫn Quay lại / Hoàn tác được; **đã đánh thì không Hoàn tác**.
- **Bảng dự báo:** bảng dọc 2 cột ta / địch: tên + vũ khí, HP, ST (×2 nếu đánh đôi), Trúng, Chí mạng, Độ bền (nếu có). Khắc chế ghi tên luật và hiệu ứng (vd "Thiết khí +15 trúng ST ×1.5"); bên không phản đòn được hiện "–".

### 2.2 Chỉ số đơn vị
HP · Sức (Str) · Phép (Mag) · Kỹ (Skl) · Tốc (Spd) · May (Lck) · Thủ (Def) · Kháng (Res) · Thể (Con) · Di chuyển (Mov)

### 2.3 Công thức (giá trị khởi điểm, chỉnh ở tuần 3 và tuần 11)
| Đại lượng | Công thức |
|---|---|
| Công | Sức (hoặc Phép) + Uy lực vũ khí (Mt) |
| Sát thương | max(0, Công − Thủ hoặc Kháng của mục tiêu) |
| Tốc đánh (AS) | Tốc − max(0, Nặng (Wt) − Thể) |
| Trúng | Trúng vũ khí + Kỹ×2 + May/2 |
| Né | AS×2 + May + Né địa hình |
| **Tỷ lệ trúng trận** | clamp(Trúng − Né, 0, 100), quay theo **True Hit 2RN** |
| Chí mạng | Chí mạng vũ khí + Kỹ/2 |
| Tỷ lệ chí mạng trận | max(0, Chí mạng − May mục tiêu); chí mạng = sát thương ×3 |
| **Đánh đôi** | AS người đánh − AS mục tiêu ≥ 4 |

**True Hit (2RN):** quay 2 số 0–99, lấy trung bình, nhỏ hơn tỷ lệ hiển thị thì trúng. Hiển thị 80% → thực ~92%; hiển thị 30% → thực ~18%.

**Quy ước tính (chốt tuần 3, mã: `src/36-combat.js`)**
- Chia đôi làm tròn xuống.
- Chí mạng chỉ quay khi đã trúng, dùng 1 số 0–99 (không dùng 2RN).
- Thủ địa hình cộng vào cả Thủ và Kháng của mục tiêu.
- Thứ tự đòn: A → D (phản đòn) → A (đánh đôi) → D (đánh đôi); dừng ngay khi có bên về 0 HP.
- `forecast` chỉ tính, không đổi trạng thái (dùng cho AI và bảng dự báo); `fight` ghi HP mới và trả nhật ký từng đòn để phần vẽ phát lại.
- *(Tuần 8 mục 1)* Mọi chỉ số trong công thức là **chỉ số trong trận** = chỉ số gốc + chỉ số tạm từ trạng thái (`Core.effStats`, kẹp ≥ 0); −Trúng cộng vào Trúng, Choáng cộng −20 vào Né (mục 2.7). *(Tuần 8 mục 3)* Cộng thêm **tiếp sức của quái** (`u.aura`, mục 8).
- *(Tuần 8 mục 3)* `fight` nhận thêm `ctx.S` (trạng thái trận): có thì sau đòn cuối chạy **cơ chế quái** (`Core.afterFight`: bên tấn công nổi lên, Ma da kéo nước → `res.pull`, tính lại tiếp sức). Không gọi RNG. *(Tuần 8 mục 5)* Thêm: bên ngã đang mang đồ (đạo tặc chưa thoát) → bên hạ nhận đồ (`Core.takeLoot` → `res.loot`), áp cả khi hạ bằng kỹ năng.

### 2.4 Khắc chế Người – Ma – Yêu (thay tam giác vũ khí)
Quái và người được gắn nhãn **Người / Ma / Yêu / Bay / Thủy**.
| Nguồn sát thương | Khắc chế | Hiệu ứng (khởi điểm) |
|---|---|---|
| Lửa đèn, phép trừ tà | Ma | +50% sát thương, +15 trúng |
| Thiết khí (đao, kiếm) | Yêu | +50% sát thương, +15 trúng |
| Nỏ, cung | Bay | Uy lực ×2 (kiểu "effective" của FE) |
| Sấm/sét | Thủy hoặc mục tiêu đang Ướt | +50% sát thương |
| Giáo | — | Không khắc loại nào |
| Đất đá *(tuần 10 mục 1)* | — | Không khắc loại nào |

**Quy ước tính (chốt tuần 3, dữ liệu: `data/weapons.json` → `effectiveness`)**
- +50% sát thương: nhân ×1.5 vào sát thương **sau khi trừ Thủ/Kháng**, làm tròn xuống.
- Uy lực ×2: nhân vào Uy lực **trước khi trừ Thủ**.
- +15 trúng: cộng vào Tỷ lệ trúng trận trước khi kẹp 0–100.
- Sét: khớp khi mục tiêu có nhãn Thủy **hoặc** đang Ướt.
- Nhiều luật cùng khớp thì cộng dồn (hiện chưa có vũ khí nào khớp 2 luật). Đầu bay (Ma, Bay) trúng cung/nỏ chỉ ăn luật Bay.
- Khắc chế áp cả khi phản đòn.
*(Có thể bổ sung tam giác vũ khí nếu thiếu chiều sâu.)*

### 2.5 Vũ khí
- Vũ khí thường: **không có độ bền**. Vũ khí hạng E không bao giờ có độ bền.
- Vũ khí mạnh (bạc, cổ vật, huyền thoại, và vũ khí chí mạng cao như Đao sát thủ): **có độ bền** (10–20 lần).
- **Độ bền** trừ 1 mỗi đòn **trúng** (trượt không trừ). Vũ khí gãy giữa trận thì bỏ các đòn còn lại và tự đổi sang món kế trong túi. **Độ bền giữ nguyên qua các chương** (không hồi; chốt tuần 5).
- **Hạng vũ khí:** E → C → A → S (4 hạng). Tăng bằng điểm kinh nghiệm vũ khí khi đánh trúng (làm ở tuần 5). Vũ khí xịn cần hạng cao mới cầm được; **chưa đủ hạng thì không đánh, không phản đòn**.
- Mỗi đơn vị mang túi vũ khí (`weapons` trong `units.json`), trang bị món đầu tiên còn dùng được; hạng theo loại ghi ở `ranks`.
- **Đổi vũ khí (chốt tuần 3): tự do, kiểu FE GBA.** Menu có Đánh khi **bất kỳ** vũ khí dùng được trong túi với tới một địch. Chọn mục tiêu xong, nút ◀ ▶ trong bảng dự báo đổi giữa các món với tới mục tiêu đó (mặc định món đang cầm); không tốn hành động, không bị phạt. Món dùng để đánh thành **món đang cầm** và quyết định **phản đòn ở lượt địch**. Đánh đổi đến từ tầm, Nặng/Thể (tốc đánh, đánh đôi), độ bền, hạng — không thêm luật riêng. Nếu sau này thiếu chiều sâu: cân nhắc "đổi vũ khí ngoài lúc đánh = hành động Chờ".
- Loại vũ khí: kiếm, đao, giáo, cung, nỏ, lửa đèn, phép trừ tà, sấm sét (*(03/12, tuần 9 mục 4)* món đầu tiên: **Giọt sét** của Lam Thủy, hạng E, tầm 1–2; trước đó chỉ có kỹ năng Sét Ướt); **nanh vuốt, âm khí** (vũ khí bẩm sinh của quái, không rơi, không trao đổi; âm khí là phép, đánh vào Kháng — chốt tuần 5); *(03/12, tuần 10 mục 1)* **đất đá** (phép, không khắc loại nào; món đầu tiên **Đá phép** của Sơn Nhạn, hạng E, Uy lực 4, trúng 85, tầm 1–2, giá 150).
- **Nhạc khí (chốt 28/11, làm tuần 6):** loại vũ khí của Cuội, "giống phép nhưng không hẳn là phép": Công = **Kỹ** + Uy lực, đánh vào **Kháng**, không ăn khắc chế của phép (Trừ Ma). Món: **Sáo trúc** (tầm 2–3, sát thương thấp; trúng thì −2 Thủ 1 lượt — chạy thật từ tuần 8 mục 1, mỗi đòn trúng cộng dồn, đánh đôi trúng cả hai thì −4; khi đánh phát một câu nhạc dân ca tự soạn lại từ giai điệu cổ truyền, tuần 11 — *chưa làm sau mục 1a*) · **Ống thổi** (thổi phi tiêu tre; vũ khí thường đánh vào Thủ, tầm 2, trúng cao) · *Đàn bầu* (nhạc khí hạng A, khi thăng class — *chưa làm*; thăng class tuần 8 mục 5 chỉ nâng hạng nhạc khí lên C, mục 5.3). Mọi vũ khí của Cuội có **tầm tối thiểu 2**: không cận chiến, không phản đòn khi bị áp sát.
- **Loại vũ khí theo class (chốt tuần 5):** mỗi class ghi `weaponTypes` trong `data/classes.json`; túi vũ khí và hạng của mẫu đơn vị phải thuộc danh sách đó.

### 2.6 Kỹ năng chủ động (gia vị D&D/BG3)
- Mỗi class có **2–4 kỹ năng**, tốn **tài nguyên riêng mỗi trận** (hồi đầy khi bắt đầu trận mới, không có nghỉ ngắn/dài).
  - Đăng: **Dầu đèn** · Cuội: **Nhịp đàn** · Pháp sư: **Linh lực** · Sư Không: **Niệm lực**
- Kỹ năng dùng thay cho hành động "Đánh" trong lượt.
- **Giới hạn tầm:** tầm kỹ năng mạnh nhất ≤ ~1/3 cạnh map; hạn chế kỹ năng diện rộng (chống "power creep").

**Quy ước (chốt tuần 3, mã `src/37-skills.js`, dữ liệu `data/skills.json`)**
- Kỹ năng gây sát thương ra **1 đòn** theo công thức 2.3 và khắc chế 2.4 (loại sát thương = loại vũ khí, vd Hỏa = lửa đèn), **không bị phản đòn, không đánh đôi**.
- Tầm tối đa ≤ `rangeCap` = 4 (1/3 cạnh ngắn của map chuẩn 12×16). Mục tiêu: địch / đồng minh (gồm mình nếu tầm min = 0) / ô.
- Mức tài nguyên tối đa ghi ở mẫu đơn vị (`units.json` → `resources`). Đăng 6 Dầu đèn: **Soi** 1 (ô, tầm 0–3, sáng bán kính 2) · **Trấn** 2 (địch kề, đẩy lùi, choáng Ma) · **Hỏa** 2 (địch tầm 1–2, sát thương lửa đèn, trúng thì Bỏng, đốt rừng) · **Hộ** 1 (mình/đồng đội kề, khiên 5). Số tạm, chỉnh ở tuần 11.
- Cuội 4 Nhịp đàn (chốt tuần 5): **Hát Xẩm** 2 (đồng đội kề bên đã đi xong được hành động thêm) · **Nói Phét** 1 (địch tầm 1–3: −20 Trúng 1 lượt, 25% Mê hoặc 1 lượt) · **Vè Khích** 1 (đồng minh trong bán kính 2 quanh Cuội +2 Sức 1 lượt). Số tạm, chỉnh ở tuần 11.
- *(Tuần 8 mục 1, chốt 02/12)* Hiệu ứng **trạng thái, buff, debuff, khiên** của kỹ năng **gắn thật** (mục 2.7, `data/status.json` → `fromEffect`): Hỏa trúng → Bỏng · Trấn → Choáng (chỉ Ma) · Hộ → Khiên 5 · Vè Khích → +2 Sức cho **mọi đồng minh còn sống trong bán kính 2** quanh ô đích (gồm Cuội) · Nói Phét → −20 Trúng, rồi quay 1 số 0–99 cho 25% Mê hoặc. Một lần dùng kỹ năng dùng **một RNG** theo thứ tự hiệu ứng → tất định theo seed. **Đẩy, Soi, đốt rừng, Hát Xẩm (hành động thêm) vẫn chỉ ghi nhận**, làm ở các mục sau của tuần 8 (bảng kỹ năng ghi "(bản sau)" cho riêng các hiệu ứng này). *(Đã chạy thật ở tuần 8 mục 2, `main` `370b4e6`.)*
- *(Tuần 8 mục 3)* **Soi làm lộ quân đang ẩn nước** trong vùng sáng (mục 8); kỹ năng nhắm địch **không nhắm được** quân đang ẩn. Dùng kỹ năng = lộ mình (nổi lên nếu đang lặn).
- Luật chương `noSkills` (chốt tuần 5): chặn kỹ năng ở cả AI (`planTurn`) và `Core.useSkill`.
- *(03/12, tuần 10 mục 1)* Loại hiệu ứng mới **`wall`** (Dựng Vách nhắm ô; Đá Lở `at: "behind"` = ô sau lưng mục tiêu) và **`raise`** (Nâng Đất), mục 2.8. Kỹ năng có hiệu ứng `ignite` (Hỏa) **đốt mất rễ** ở ô đích, trúng hay trượt, rừng hay không.

### 2.7 Trạng thái
| Trạng thái | Hiệu ứng | Thời gian |
|---|---|---|
| Ngủ | Mất lượt; bị đánh trúng thì tỉnh | 2 lượt |
| Choáng | Không phản đòn, −20 né | 1 lượt |
| Mê hoặc | Do địch điều khiển, tấn công đồng đội gần nhất | 1 lượt |
| Bỏng | −3 HP đầu mỗi lượt | 3 lượt |
| Ướt | Dễ trúng sét; dập tắt Bỏng | 2 lượt |
| Trói (rễ) | Không di chuyển, vẫn đánh được | 1–2 lượt |
Sư Không hóa giải được Ngủ / Mê hoặc / Trói.

**Chỉ số tạm (chốt tuần 8 mục 1)** — từ kỹ năng / vũ khí, cùng khung với trạng thái:
| Chỉ số tạm | Hiệu ứng (khởi điểm) | Thời gian | Gắn lại khi đang có | Nguồn hiện có |
|---|---|---|---|---|
| −Thủ | −2 Thủ | 1 lượt | **Cộng dồn**, tối đa −6 | Sáo trúc (mỗi đòn trúng) |
| −Trúng | −20 Trúng | 1 lượt | Giữ mức mạnh hơn | Nói Phét |
| +Sức | +2 Sức | 1 lượt | Giữ mức mạnh hơn | Vè Khích · *(tuần 10 mục 3a)* đèn lồng `suc` |
| Khiên | Hút tổng cộng 5 sát thương, hút hết thì mất | 1 lượt | Giữ mức lớn hơn (không cộng) | Hộ |
| +Thủ *(tuần 10 mục 1)* | +3 Thủ | 1 lượt | Giữ mức mạnh hơn | Thạch Giáp · *(tuần 10 mục 3a)* đèn lồng `thu` |

**Quy ước (chốt tuần 8 mục 1, 02/12; dữ liệu `data/status.json`, mã `src/35-status.js`)**
- **Dữ liệu:** 10 loại (*tuần 9: + `tinh_tam`; tuần 10 mục 1: + `cong_thu`*), mỗi loại ghi `group` (`status` = 6 trạng thái bảng trên · `mod` = chỉ số tạm), `turns`, `stack`, hiệu ứng (`noAct` · `noMove` · `noCounter` · `avo` · `charm` · `dot` · `stat` + `amount` · `shield` · `wakeOnHit` · `cures` · `blockedBy`), `icon`, `color`. Cờ hiệu ứng được **chép lên quân lúc gắn** (`u.statuses`), nên `forecast`/`fight` không cần dữ liệu và bản lưu giữ nguyên nghĩa. Số liệu tạm, chỉnh ở tuần 11.
- **Đếm lượt:** "1 lượt" = một lượt của **phe quân mang**. Trừ 1 ở **cuối lượt phe quân mang**; gắn trong chính lượt của phe đó thì lượt ấy **không tính**. Ví dụ: Choáng đặt lên địch ở lượt ta → còn suốt lượt địch, hết ở cuối lượt địch; Khiên / +Sức đặt lên quân ta ở lượt ta → còn suốt lượt địch và lượt ta kế tiếp.
- **Đầu lượt phe quân mang:** Bỏng trừ 3 HP, **không hạ gục** (còn tối thiểu 1 HP); Ngủ → đánh dấu đã đi (mất lượt). Cả đội ta đều ngủ thì tự hết lượt.
- **Gắn lại khi đang có:** trạng thái lấy thời hạn dài hơn (không có 2 bản cùng loại); chỉ số tạm theo bảng trên.
- **Hiệu ứng thêm (khác bảng gốc):** Ngủ cũng **không phản đòn**; Ướt dập Bỏng và đang Ướt thì không dính Bỏng.
- **Số liệu một trận chốt ở đầu trận:** trạng thái gắn giữa trận (vd −Thủ ở đòn đầu, Ngủ bị đánh thức) chỉ có tác dụng **từ trận sau** → bảng dự báo luôn khớp kết quả. Quân đang Ngủ bị đánh tỉnh vẫn không phản đòn trong trận đó.
- **Khiên** hút sát thương **sau** chí mạng, trước khi trừ HP; nhật ký đòn ghi `absorbed`. Khiên không phải đồ trang bị: không sửa, hết thì dùng Hộ lại.
- **Mê hoặc:** lượt phe quân bị mê, máy điều khiển nó (như Lao vào): chỉ đánh **đồng đội gần nhất** (khoảng cách ô), đánh được là đánh kể cả khi thiệt, không dùng kỹ năng, không tính rủi ro; không ai nhận EXP. Quân **ta** bị mê thì máy chạy nó **đầu lượt ta** (`P.auto`, gợi ý "Quân bị Mê hoặc tự đánh đồng đội…") rồi mới trả quyền cho người chơi. Bị đánh trúng **không** hết Mê hoặc.
- **Trói / Ngủ:** không di chuyển (`Core.reachable` cho tầm đi 0); Trói vẫn đánh / dùng kỹ năng được.
- **Nguồn gắn:** kỹ năng (mục 2.6), vũ khí `onHit` (Sáo trúc), quái `traits` loại `gay_trang_thai` (Ma đè → Ngủ 2 lượt, mục 8). Gắn khi đòn **trúng mà mục tiêu còn sống**, cả khi phản đòn; `chance` (nếu có) quay 1 số 0–99 ngay sau đòn. *(Tuần 8 mục 3)* Ma da kéo xuống nước → **Ướt 2 lượt** (mục 8) — nguồn gây Ướt đầu tiên của địch. *(Tuần 9 mục 4)* Hồ tinh đánh trúng → **50% Mê hoặc 1 lượt** (mục 8) — nguồn Mê hoặc đầu tiên của địch; Linh đang thắp tháp bị mê thì gián đoạn. *(03/12, tuần 10 mục 1)* **Rễ Mộc tinh → Trói 1 lượt** (trait `re_lan`, mục 8) — **nguồn Trói đầu tiên của địch**: cuối lượt địch, quân ta (không bay) đứng trên ô rễ bị Trói; **vừa bị quấn ở lần lan trước thì miễn lần lan kế** (`u.rootT`) → bị quấn lượt t thì lượt t + 1 không đi được, lượt t + 2 đi được. Trói của rễ vẫn để Linh Thắp được (không di chuyển, không bị đẩy/kéo). *(04/12, tuần 10 mục 3a)* **Thủy triều → Ướt 2 lượt** cho mọi quân (hai phe, trừ bay / Thủy) đứng ô vừa ngập thêm ở đầu lượt ta (mục 2.8); **đèn lồng của dân → +Sức / +Thủ** đầu lượt ta (mục 9).
- **Luật chương `noStatus`** (Ch.1–2): chặn **6 trạng thái**, **không chặn 4 chỉ số tạm** → Ch.2 vẫn dùng được Hộ, Vè Khích, −Trúng của Nói Phét, −Thủ của Sáo trúc; Hỏa trúng nhưng không Bỏng, Trấn không Choáng, Nói Phét không Mê hoặc (sự kiện "Không dính"). Ma da ở Ch.2 vẫn kéo nhưng không Ướt.
- **Cách giải hiện có:** Ngủ tỉnh khi bị đánh trúng (trượt thì vẫn ngủ) hoặc tự hết; Ướt dập Bỏng; còn lại chỉ hết theo thời hạn. Sư Không (Ch.4) và Sương Mát của Lam Thủy (Ch.5) làm cùng nhân vật; dữ liệu đã có khóa `cures` để thêm hiệu ứng giải. *(Tuần 9 mục 4: Sương Mát = hồi + Ướt 1 lượt → dập Bỏng qua luật Ướt, không dùng `cures`.)* *(Tuần 10 mục 1: Tịnh Tâm / Nước gừng giải Trói của rễ.)*
- **Kiểm tra:** `tools/test_status.js` (22 bài: dữ liệu + `validateStatus`, thời hạn, cộng dồn, dự báo khớp kết quả 300 seed, Khiên, Ngủ/tỉnh, onHit + Ma đè, kỹ năng, `noStatus`, Trói, Play (Ngủ mất lượt, Bỏng, nhãn), Mê hoặc địch/ta, AI, AI vs AI Ch.3, lưu tạm, tất định theo seed).

### 2.8 Tương tác môi trường
- **Đẩy / kéo** đơn vị vào ô nước, vực, rễ cây, tia hiểm họa. *(Tuần 8 mục 3: Ma da kéo quân mép nước xuống ô nước, mục 8.)* *(Tuần 9 mục 4: **Cuốn** của Lam Thủy kéo địch 1 ô về phía mình — địch tầm 2–3; xuống ô nước thì Ướt 2 lượt.)*
- **Đốt rừng** (lửa đèn): ô rừng cháy 2 lượt, chặn đường, gây Bỏng. *(Tuần 10 mục 1: Hỏa đốt mất rễ Mộc tinh ở ô đích; rễ không mọc vào ô đang cháy.)*
- **Làm ướt** ô (Lam Thủy) → sét lan theo vùng nước.
  - *(03/12, tuần 9 mục 4, `main` `78d9dce`)* **Đã chạy thật** (`src/37-skills.js`): **Triều** biến ô (tầm 1–3) thành **nước nông 3 lượt** (`S.floods`; quân đứng trên bị Ướt 2 lượt; hết hạn thì trả ô cũ; lưu tạm giữ ô ngập). **Sét Ướt** (2 Linh lực, sát thương sét lên địch tầm 1–3) trúng thì **lan** (`chain`, Uy lực 3, trúng 75) tới địch trong **bán kính 2** đứng trên **ô dẫn** hoặc **đang Ướt**. Ô dẫn = cờ `dan` trong `data/terrain.json`: nước nông `~`, nước sâu `W`, đầm lầy `S`. Mỗi đòn lan quay số riêng theo seed.
- **Dựng vách** (Sơn Nhạn) → tạo điểm nghẽn tạm thời 3 lượt.
  - *(03/12, tuần 10 mục 1, `main` `b5aaab6`)* **Đã chạy thật** (`src/35-moc.js`, thuần dữ liệu, không RNG): **Dựng Vách** — ô `.` / `=` / `F` trống (không quân, rương, lửa, ngập, tháp) thành vách `#` **3 lượt** (`S.walls`, đổi thẳng ô như Triều, trả lại ở đầu lượt ta có `S.turn ≥ until`); chặn đi, chặn rễ, **đè rễ** dưới nó. **Đá Lở** — sát thương nhỏ rồi lấp **ô sau lưng mục tiêu** (nhìn từ Sơn Nhạn) thành đá **2 lượt** (kể cả khi trượt; ô không lấp được thì bỏ). **Nâng Đất** — ô trống **+1 độ cao** (tối đa 3) **tới hết trận** (`S.raised`); không dùng trên rừng / núi / miếu / nước / cầu / tháp / đầm (cây vẽ cố định không nâng theo được). Lưu tạm giữ vách, đất nâng.
- **Thắp đèn / đuốc** → xua sương bán kính N, lộ quái ẩn.
- **Thủy triều theo lượt** *(04/12, tuần 10 mục 3a, `main` `2495b42`; `src/35-trieu.js`, thuần dữ liệu, không RNG)*:
  - Khai báo `tide: { cycle, mask, water, waterTurns }` (map hoặc chương). Mức nước lượt t = `cycle[(t − 1) mod độ dài]`; lượt 1 = phần tử đầu, áp sẵn lúc dựng map (không báo).
  - `mask`: `.` = **không bao giờ ngập** (đất cao, đường đê, cầu, nhà); chữ số **d** (1–9) = ô thấp: mức = d → **nước nông `~`**, mức > d → **nước sâu `W`**, mức < d → trả địa hình gốc. Chỉ đặt ngập trên đồng / đường / rừng / đầm / nước nông, không trên ô có rương (`Core.validateTide`).
  - **Đổi mức ở đầu lượt ta** (`Core.tidePhaseStart`, trong `envPhaseStart` sau khi Triều / vách hết hạn) bằng cách đổi thẳng `S.tiles[i].c` → mọi luật địa hình tự theo (chi phí đi, ô dẫn sét, Ma da lặn). Ô đang có Triều / vách thì sửa `was` của bản ghi đó (hết hạn trả về đúng mức nước hiện tại); nước nhấn ô cháy → tắt lửa.
  - **Luật quân** (thứ tự đọc, từng quân một): ô dưới chân vừa **ngập thêm** → quân bay / nhãn Thủy / đi nước không sao; ô giờ quân đó **không đứng được** (quân bộ / nhẹ trên nước sâu) → **bị đẩy lên ô gần nhất đứng được**: ô trống, không rương, không cháy, **khô trước** — gần nhất theo số ô, hòa thì **ô cao hơn**, rồi thứ tự đọc; rồi **Ướt 2 lượt** (`noStatus` chặn Ướt, vẫn đẩy). Nước rút làm quái nước mắc cạn → về ô nước gần nhất (không Ướt).
  - **Báo trước** suốt lượt trước khi nước lên: `Core.tidePlan(S)` = các ô ngập thêm ở đầu lượt ta kế (HUD, AI). Lưu tạm giữ mức nước, địa hình gốc (`S.tide`).
  - *(04/12, tuần 10 mục 3b-1, `main` `2e49cdf`)* **Triều cường & sập cầu:** `Core.tideLevel` cộng triều cường (mục 8, Ngư tinh); `Core.tidePlan` / `Core.tideNext` gồm cả **cầu sắp sập**; `Core.tidePhaseStart` đầu lượt ta: đổi mức + sự kiện `surge` + báo cầu; đầu lượt địch: **sập cầu**. Hàm: `tideSurgeInit`, `surgeNext`, `bridgeWarnAt`, `bridgesIntact`.

### 2.9 Tử vong
- **Casual (mặc định):** đơn vị về 0 HP thì **rút lui**, quay lại chương sau.
- **Classic:** chết vĩnh viễn.
- **Vùng Chết** (học Jagd của FFTA): một số chương đặc biệt bật chết vĩnh viễn ở mọi chế độ, **báo trước** khi vào trận (`rules.deadZone: true` trong `data/chapters.json`; màn chương và băng chữ đầu trận báo "Vùng Chết").
- Đăng hoặc Linh (khi có trong đội) ngã → **thua trận**.
- Chọn chế độ khi **Chơi mới** (Casual / Classic), ghi trong trạng thái chiến dịch.
- Quân ngã thì mất mọi trạng thái (tuần 8 mục 1).

---

## 3. Bản đồ & địa hình

### 3.1 Địa hình là "phương trình 3 biến"
Mỗi ô: **chi phí di chuyển theo loại quân**, **cộng Né/Thủ**, **tầm nhìn trong sương**, cộng **độ cao**.

| Địa hình | Bộ | Nhẹ (Mèo) | Bay | Thủy | Né | Thủ | Ghi chú |
|---|---|---|---|---|---|---|---|
| Đồng | 1 | 1 | 1 | — | 0 | 0 | |
| Đường | 1 | 1 | 1 | — | 0 | 0 | |
| Rừng | 2 | 1 | 1 | — | +20 | +1 | Che tầm nhìn; đốt được |
| Núi | 3 | 2 | 1 | — | +30 | +1 | +1 tầm nhìn |
| Nước nông | 2 | 2 | 1 | 1 | −10 | 0 | Ma da kéo xuống; dẫn sét |
| Nước sâu | ✗ | ✗ | 1 | 1 | — | — | Dẫn sét |
| Cầu | 1 | 1 | 1 | — | **0** | **0** | Điểm nghẽn "thu thuế máu" |
| Đầm lầy | 3 | 2 | 1 | 1 | −10 | 0 | Dẫn sét (tuần 9 mục 4) |
| Miếu / Tháp đèn | 1 | 1 | 1 | — | +20 | +2 | Hồi 20% HP mỗi lượt; *(tuần 8 mục 5)* miếu làm ô chặn viện binh |
| Dốc `^` | 1 | 1 | 1 | — | 0 | 0 | Cho vượt chênh độ cao |
| Vách / tường | ✗ | ✗ | ✗ | ✗ | — | — | Chặn đường và tầm bắn |

- *(Tuần 10 mục 3b-1)* Loại di chuyển thứ 5 **`song`** (`terrain.json → moveTypes`): chỉ **Nước sâu gốc** chi phí 1 (lạch, biển, cầu đã sập), còn lại ✗; ô nước sâu do triều tạo ra không tính (`moveCost` trong `34-core`).

### 3.2 Độ cao (bản nhẹ, học FFTA)
- Chênh ≥ 2 bậc: **không đi được, cả lên lẫn xuống**. Bước qua chênh ≥ 2 chỉ hợp lệ khi **ô đi hoặc ô đến là dốc `^`**. Quân bay bỏ qua.
- **Chi phí leo:** mỗi bậc **đi lên** cộng thêm **+1** chi phí (lên 1 bậc trên đồng = 2, tức gấp đôi đi thẳng); **đi xuống không tốn thêm**. Quân bay bỏ qua. Hệ số nằm trong `data/terrain.json` (`height.climbCost`) và có thể chỉnh theo độ khó.
- Cung/nỏ đứng cao hơn mục tiêu: **+1 tầm tối đa**, không cộng theo số bậc, tầm tối thiểu giữ nguyên; áp cả khi phản đòn, cho bảng dự báo, menu Đánh và AI (chốt tuần 5, `highGround` trong `data/weapons.json` → `types`, mã `Core.rangeBonus`). Vũ khí khác và kỹ năng không được cộng.
- Độ cao **không** đưa vào công thức sát thương/trúng.
- *(Tuần 10 mục 1)* Độ cao ô **có thể đổi trong trận** (Nâng Đất, `S.raised`); mọi luật độ cao đọc ô hiện tại.

### 3.3 Sương ma & ánh sáng
- Chương có sương: chỉ thấy trong bán kính nhìn của quân ta.
- Rừng chỉ lộ địch khi đứng kề bên; núi +1 tầm nhìn.
- Nguồn sáng: phép **Soi** (Đăng), **đuốc** (vật phẩm), **tháp đèn** đã thắp (xua sương cả vùng). *(Tuần 8 mục 3)* Ô được nguồn sáng soi (`Core.litAt`) làm lộ Ma da đang lặn. *(04/12, tuần 10 mục 3a)* **Đèn lồng của dân** loại `sang` = nguồn sáng cố định (`S.lights` kind `den`, màu vàng ấm) bán kính 2.
- **Ma trơi** tạo ánh sáng giả: nhìn như đèn nhưng không xua sương.
- *(02/12, tuần 8 mục 4, `main` `5ed5fa5`)* **Đã chạy thật** (`src/35-suong.js`, `src/59-suong.js`): tầm nhìn theo phe (rừng chỉ lộ khi kề, núi +1, ô được soi mọi phe thấy); `rules.fog` = `true` / `nhe` / `toi`; đèn lồng Đăng + đuốc / tháp của map xua sương; không nhắm / dự báo quân trong sương; đi đụng quân ẩn thì bị chặn và mất Hoàn tác; AI không nhìn xuyên sương; Ma trơi đèn giả nhử quân; sương vẽ theo ô trong pass hậu kỳ (0 draw call). Map thử `thu_suong`; `test_suong.js`, `shot_suong.js`.

### 3.4 Định dạng map (ASCII → JSON)
```
. đồng   = đường   F rừng   M núi   ~ nước nông   W nước sâu
B cầu    S đầm     T tháp đèn   P miếu   # vách   ^ dốc
Chữ số 0–3 ở lớp thứ hai = độ cao. Lớp thứ ba = vị trí quân (A/E/N/C = ta/địch/NPC/rương).
```
Kích thước chuẩn: **12×16** (màn hình dọc). Map lớn tối đa 16×20.
- `biome`: bảng màu của map (`src/29-biome.js`; chốt 29/11: `lang_chai`, `ben_do`, `rung_co_thu`; *(tuần 9)* `cho_ma`, `dam_ho`; *(tuần 10)* `ram_thang_bay` (Ch.7), `trung_thu` (Ch.8)).
- `roster`: gán mẫu cho từng ký hiệu theo thứ tự đọc; mục có thể là `{ tpl, ai, lv }` (hành vi AI / cấp riêng). Roster `C` (rương) ghi id món đồ: vũ khí hoặc vật phẩm (vd vật phẩm thăng class, mục 5.3).
- `exits` (tùy chọn): ô thoát của đạo tặc và **ô đích mặc định** của điều kiện thắng `reach` / `area` (chốt tuần 5).
- `reinforce` (tùy chọn, *tuần 8 mục 5*): viện binh của map thử; chương khai báo trong `chapters.json` (mục 5.4).
- `corpses` / `roots` (tùy chọn, *tuần 10 mục 1*): xác đặt sẵn (ô đi được) / rễ đặt sẵn (không trên `#`, nước, `T`, `P`) — `src/35-moc.js`; thường khai báo ở chương.
- `tide` / `lanterns` (tùy chọn, *tuần 10 mục 3a*): thủy triều (mục 2.8) / đèn lồng của dân `{ fx: { <id>: { light? | status + r } }, at: [[x, y, fx], ...] }` (mục 9) — `src/35-trieu.js`; thường khai báo ở chương.
- `decor` (tùy chọn, **chỉ phần vẽ**): `wall: "nha"` vẽ ô `#` thành nhà tranh; `boats: [[x,y],...]` thuyền neo (chốt tuần 5); *(29/11, tuần 7 mục 3)* `forest: { loại: trọng số }` — mỗi ô `F` một khóm cây Việt chọn theo trọng số (loại: `dua`, `chuoi`, `tre`, `mia`, `co_thu`); `water: { beo: tỉ lệ }` — bèo trên ô nước `~`/`W`. Map không có `forest` giữ cây lá kim cũ của Cinderwatch. *(03/12, tuần 9 mục 4)* `water` thêm `sen`; **`swamp: { beo, sen, lau }`** — cây trên ô đầm lầy `S` (map E).
- **Map thử** (không có điều kiện thắng, chạy `#map=<id>`): `thu`, `hanhvi`, `thu_suong` (sương, tuần 8 mục 4), `thu_dao_tac` (đạo tặc + viện binh, tuần 8 mục 5); map chương cũng chạy thử được (vd `#map=dam_ho`). *(04/12)* Chạy thẳng một chương: `#ch=chN`; thêm **`#den=N`** để thử Ch.8 với N đèn lồng. *(Tuần 10 mục 3b)* `#ch=ch8&round=2&den=N` vào thẳng hiệp 2; `#ch=…` lưu trong `sessionStorage`, tải lại giữ chế độ chương bằng `&cont=1`. *(Tuần 10 mục 4)* **`#nghi=chN`** chạy thẳng lần Nghỉ chân sau chương chN (`Save.skipTo`).

---

## 4. AI địch

- **AI chấm điểm đơn giản:** với mỗi cặp (ô đứng, mục tiêu, hành động) tính điểm = sát thương gây ra + thưởng hạ gục − rủi ro bị phản đòn − rủi ro ô đứng.
- **Hành vi gắn theo đơn vị:** Lao vào · Giữ vị trí · Chỉ phản ứng khi vào tầm · Đứng yên (boss) · Đạo tặc (chạy tới rương/làng) · Chữa trị (ưu tiên đồng minh máu thấp) · Hộ vệ (bám theo một đơn vị khác) · **Tới đích** (phe ta, chốt tuần 5).
- **Triết lý:** độ khó đến từ **thiết kế màn và thành phần quân địch**, không phải AI thông minh (bài học Advance Wars/FE GBA).
- **Kiểm thử:** chạy AI vs AI hàng trăm trận theo seed để bắt lỗi.
- **Chế độ demo:** AI tự chơi một trận ở màn hình chờ, chạm vào là giành quyền điều khiển (giống Cinderwatch).

**Quy ước (chốt tuần 4, mã `src/38-ai.js` → `Core.planTurn`, dữ liệu `data/ai.json`)**
- Thử mọi ô dừng được × mục tiêu × hành động (đánh bằng từng vũ khí dùng được trong túi, hoặc kỹ năng sát thương có trừ điểm theo tài nguyên). Dùng `forecast` / `skillForecast`; `planTurn` **không đổi trạng thái** và **tất định** (hòa điểm lấy nước gặp trước; chỉ trận đánh mới quay số theo seed).
- Sát thương, xác suất hạ gục, phản đòn tính **kỳ vọng** đủ True Hit 2RN + chí mạng theo thứ tự đòn A → D → A → D.
- **Rủi ro ô đứng** = sát thương kỳ vọng từ các địch với tới ô đó ở lượt sau (mục tiêu nhân thêm xác suất còn sống), tối đa bằng HP còn lại sau phản đòn.
- Chỉ đánh khi nước đánh tốt nhất **hơn phương án không đánh** quá `minScore`. Phương án không đánh = tiến về ô gần nhất đánh được (đi xa nhất trong tầm Di chuyển), cũng bị trừ rủi ro ô đứng.
- NPC không vũ khí đứng yên.
- Trọng số khởi điểm: hạ gục 15, chết 25, rủi ro ô đứng ×0.5, chi phí kỹ năng 2/đơn vị tài nguyên, **đánh thức 12** (tuần 8); chỉnh ở tuần 11.
- **Tới đích (`toi_dich`, chốt tuần 5 mục 5):** dùng cho AI phe ta (AI vs AI, demo). Như Lao vào, nhưng phương án không đánh là tiến về vùng đích của chương (`area`, hoặc `reach` nếu quân thuộc `units`); tới nơi thì đứng ô an toàn nhất trong vùng. Đăng/Linh chỉ nhích về đích qua ô **không nguy hiểm hơn** ô đang đứng (khoảng cách tới đích tính theo chi phí đi thật), không có thì đứng ô an toàn nhất. Chương không có vùng đích thì như Lao vào.
- **Đạo tặc (`dao_tac`, chạy thật tuần 8 mục 5, chốt 02/12):** mang đồ → chạy tới ô thoát (`exits` của map, không khai báo thì mép map), tới được thì **tẩu thoát** (`Core.escape`: rời map, `u.escaped`); chưa mang đồ → tới ô kề rương chưa mở rồi **mở** (`Core.openChest`, cần `moRuong`), rương gặp trước trong danh sách được ưu tiên; hết rương thì dùng hành vi `then` (mặc định Lao vào). Bị chặn đường ra thì chưa thoát (rương chưa tính là mất). **Hạ đạo tặc đang mang đồ → bên hạ nhận đồ** (`Core.takeLoot`, kiểu FE); phe ta hạ thì rương tính là giữ được, đồ vào kho chiến dịch cuối chương. Mèo (Ch.4) dùng nút Mở rương của người chơi (mục 2.1).
- **Trạng thái (chốt tuần 8 mục 1, 02/12):**
  - Điểm ở đây là **điểm nội bộ của AI** để chọn nước đi, không phải điểm của người chơi.
  - −Thủ, Choáng (−20 né, không phản đòn), Ngủ (không phản đòn) đã có trong bảng dự báo → AI **tự ưu tiên** mục tiêu bị yếu đi, không cần luật riêng.
  - **Đánh thức (`wake` = 12, `data/ai.json`)**, chỉ áp cho **Ngủ**: đánh quân đang Ngủ mà không hạ được thì nó tỉnh và lượt sau đánh lại → trừ `wake × xác suất mục tiêu trúng ít nhất 1 đòn mà còn sống`. Đặt `wake` = 0 thì AI đánh thẳng quân đang ngủ.
  - Quân đang Ngủ **không tính vào rủi ro ô đứng** (mất lượt kế); quân bị Trói chỉ đe dọa từ ô đang đứng.
  - **Khiên** tính vào kỳ vọng: hút dần qua các đòn như `Core.fight`.
  - Quân bị **Mê hoặc**: xem mục 2.7. Quân đang Ngủ không được lập lượt (`planTurn` trả "đứng yên").
- **Cơ chế quái (chốt tuần 8 mục 3, 02/12; trọng số tạm, chỉnh tuần 11):**
  - Quân đang **ẩn nước** không làm mục tiêu (cả hai phe); vẫn tính vào rủi ro ô đứng.
  - **`pull` = 6:** ô đứng mà một quân kéo nước (Ma da) với tới lượt sau **và kéo được** (`Core.pullPreview`) → cộng `pull` vào rủi ro ô đứng (Đăng/Linh ×lordTile) → phe ta **tránh đứng mép nước**.
  - **`keo` = 4:** Ma da kéo được mục tiêu → + `keo × xác suất trúng-mà-còn-sống`.
  - **`tiepSuc` = 2:** hạ quân tiếp sức (trành) khi chủ (Hùm tinh) còn sống → + `tiepSuc × xác suất hạ × tổng chỉ số tiếp sức` (2 Sức + 2 Tốc = 4) → **ưu tiên hạ trành**.
  - **`sleep` = 6:** đòn gây Ngủ (Ma đè) lên quân chưa ngủ → + `sleep × xác suất trúng-mà-còn-sống` (`noStatus` thì 0).
  - **`reveal` = 3:** Soi → + `reveal × số quân địch đang ẩn trong vùng sáng` (Soi trước đây chưa có giá trị cho AI).
  - Hùm tinh mạnh lên nhờ tiếp sức qua `effStats` → bảng dự báo / AI tự tính, không cần luật riêng.
- **Lam Thủy, Hồ tinh, chương thắp tháp (chốt tuần 9 mục 4, 03/12; trọng số tạm):**
  - **`chain` = 1:** Sét Ướt + `chain × sát thương kỳ vọng từng đòn lan × xác suất đòn chính trúng` (hạ được thì + `kill`).
  - **`flood` = 3:** Triều + `flood × số quân địch` (không Ướt, không bay / Thủy) đứng ô bị ngập; **Cuốn** chấm như đẩy, kéo xuống nước thì + `flood × ½`.
  - **Sương Mát:** chấm như hồi máu, + `cure × 0,3` nếu đồng minh đang Bỏng (Ướt dập Bỏng).
  - **Quái gây Mê hoặc** khi đánh trúng (Hồ tinh): như `sleep × xác suất`.
  - **Chương thắp tháp (`light`), phe ta:** còn tháp chưa thắp thì **người thắp (Linh) giữ mình** — chỉ đánh / dùng kỹ năng từ ô rủi ro 0, lên tháp khi rủi ro ô tháp **< 60% HP** (trước: < HP); **Đăng** chỉ đánh từ ô rủi ro **< ½ HP** (hộ tống thay vì xông lên). Đồng đội hộ tống trong bán kính 2 quanh tháp.
- **Giữ đội hình trong sương (chốt tuần 10 mục 0, 03/12; chỉ AI phe ta — demo / AI vs AI / bot):** lý do: bot Ch.4 seed 42 thua lượt 2 — Đăng không thấy địch nên bị đèn giả Ma trơi hút đi một mình, rủi ro ô đứng chỉ tính quân đã thấy.
  - Chương có sương, **không** phải chương thắp tháp (Ch.5 đã có luật hộ tống; áp vào Ch.5 thì Linh ngã 19 → 45/100). Còn đồng đội không phải Đăng/Linh thì mới áp.
  - Đăng/Linh chỉ dừng ở ô cách một đồng đội thường **≤ `cohesion` = 2 ô** (vị trí hiện tại của đồng đội; ô đang đứng luôn được).
  - **Ca xấu** của ô = tổng sát thương nếu mọi địch **đã biết** với tới ô cùng trúng (không chí mạng, tính cả đánh đôi). Ca xấu ≥ HP thì không dừng ở ô đó; khi đánh, ca xấu + **phản đòn tối đa** của mục tiêu ≥ HP thì không đánh từ ô đó. Đánh / kỹ năng chỉ từ ô rủi ro kỳ vọng < ½ HP.
  - **Ngoại lệ lùi:** ô xa mọi địch đã biết hơn ô đang đứng, không lại gần nguồn sáng hút nào, ca xấu = 0 → được rời đội hình (Đăng/Linh máu thấp rút về sau).
  - Ô dự phòng ngoài đội hình (đèn hút, tiến về đích…) đổi thành ô trong đội hình gần nó nhất.
  - Không đổi dữ liệu Ch.4, không đổi AI địch → Ch.4 không dễ đi với người chơi. Mã `src/38-ai.js` (`pack`, `worst`, `cohesive`, `retreat`); trọng số `cohesion` trong `data/ai.json`.
- **Ch.6: rễ, xác, Sơn Nhạn (chốt tuần 10 mục 1, 03/12; trọng số tạm, chỉnh tuần 11):**
  - **`root` = 4:** ô đứng là ô rễ hoặc ô rễ sẽ mọc ở lần lan kế (`Core.rootPlan`) → cộng vào rủi ro ô đứng (quân thù địch với chủ rễ, không bay, chưa miễn quấn) → phe ta **tránh đứng chờ trên rễ**.
  - **`cut` = 2:** **Chặt rễ** (hành động `cut`) = `cut × số ô rễ chặt được`, ×2 với ô kề Đăng/Linh hay tháp chưa thắp, ×2 với ô đang đứng; trừ rủi ro ô đứng.
  - **`wall` = 3:** **Dựng Vách** = `wall × (ô rễ sắp mọc bị chặn + 0,7 × ô rễ bị đè)`, chỉ ô cách đồng đội ≤ 2.
  - **`armor` = 1:** **Thạch Giáp** = `armor × min(Thủ cộng × 1,5, sát thương kỳ vọng mục tiêu sẽ nhận)` (Đăng/Linh ×lordTile).
  - **`goiXac` = 6:** Miêu quỷ + `goiXac × số xác trên đường đi tới ô đứng` (cả khi không đánh) → chọn đường qua xác.
  - **Nâng Đất chưa có giá trị cho AI** (AI không dùng).
- **Ch.8: thủy triều (chốt tuần 10 mục 3a, 04/12; trọng số tạm, chỉnh tuần 11; áp cả hai phe):**
  - **`tide` = 3:** ô sẽ ngập sâu ở đầu lượt ta kế (`Core.tideNext`) → + `tide` vào rủi ro ô đứng; sẽ ngập nông → + `tide × 0,3`. Quân bay / Thủy / đi nước không tính.
  - **Ô dự phòng sắp ngập** (vd lính giữ vị trí đứng yên ở bãi) → đổi sang ô đi được, trong vùng hành vi cho phép, **ít nước nhất**, gần ô dự phòng nhất.
- **Phá cầu (`pha_cau`, tuần 10 mục 3b-1):** không có nước đánh tốt thì tiến về ô kề cầu còn nguyên gần nhất; đã ở ô kề cầu thì **không bỏ ô đó để đánh từ chỗ khác** (đánh được ngay từ ô đó thì vẫn đánh); hết cầu = Lao vào. Ô cầu sắp sập tính như **ô sắp ngập sâu** (`tide` = 3) → phe ta rời cầu.
- **Bớt đứng chờ (Ch.8, chốt 07/12, PR #13, `src/38-ai.js`; chỉ AI phe ta):** quân **chỉ bám theo** (`chua_tri`, vd Sư Không) **không tính là neo đội hình** khi không còn quân nào tự đi (vẫn giữ luật ca xấu) — trước đó Đăng / Linh bám Sư Không còn Sư Không bám Đăng / Linh → cả nhóm đứng im tới lượt 40; **đã khám phá hết mà chưa thấy địch** (địch `giu_vi_tri` ngoài tầm nhìn) → đi tới ô chưa thấy ở lượt này (`seekLight`). Đội chuẩn Ch.8 4 đèn, seed 1–45: 36 / 8 / 1 hòa → **37 / 8 / 0**; 0 đèn, Ch.5, Ch.7 không đổi. Kiểm tra `tools/test_ai_dung_cho.js` (đội chuẩn seed 24: trước hòa lượt 40, sau qua hiệp 1 ở lượt 12). Còn lại (không sửa): khi chỉ còn Đăng / Linh thì AI vẫn rất thận trọng.

**Hành vi mặc định theo mẫu (chốt tuần 5, `units.json` → `ai`; roster của map ghi đè được)**
| Quân | Hành vi mặc định |
|---|---|
| Lính Viện kiếm, giáo | Lao vào |
| Lính Viện cung | Giữ vị trí, bán kính 2 |
| Đạo tặc Viện | Đạo tặc (hết rương thì Lao vào) |
| Ma da | Chỉ phản ứng khi vào tầm |
| Ma trành | Giữ vị trí, bán kính 1 (chặn đường) |
| Hùm tinh (boss nhỏ) | Giữ vị trí, bán kính 2 (giữ hang; không dùng "Đứng yên") |
| Ma đè | Chỉ phản ứng khi vào tầm |
| Pháp sư Viện *(tuần 9 mục 4)* | Giữ vị trí, bán kính 2 |
| Hồ tinh (boss) *(tuần 9 mục 4)* | Giữ vị trí, bán kính 3 (gò phía bắc, với tới tháp) |
| Mộc tinh (boss) *(tuần 10 mục 1)* | Đứng yên (vẫn đánh quân trong tầm 1–2) |
| Miêu quỷ, Quỷ nhập tràng *(tuần 10 mục 1)* | Lao vào (Miêu quỷ cộng điểm đường qua xác) |
| Hộ Đăng *(tuần 10 mục 3a)* | Giữ vị trí, bán kính 2 (Ch.8: một hộ vệ bán kính 2, một bán kính 3) |
| Vô Minh (boss Ch.8 hiệp 1) *(tuần 10 mục 3a)* | Giữ vị trí, bán kính 2 (đê bến cá) — đặt ở roster chương |
| Ngư tinh (boss cuối) *(tuần 10 mục 3b-1)* | Lao vào |
| Thuồng luồng (boss phụ) *(tuần 10 mục 3b-1)* | Phá cầu (`pha_cau`) |
Ghi chú: AI tính thua thiệt nên Ma da không lao vào quân khỏe (vd Đăng), chủ yếu đánh quân yếu đứng mép nước; chỉnh bằng map/cân bằng ở tuần 11.

---

## 5. Tiến trình nhân vật

### 5.1 Lên cấp
- 100 EXP = lên cấp. Mỗi chỉ số quay theo **growth rate %** riêng.
- EXP khởi điểm (chỉnh sau):
  - Đánh trúng: max(1, (31 + cấp địch − cấp ta) / 3)
  - Hạ gục: EXP đánh trúng + (cấp địch − cấp ta)×3 + 20 (+40 nếu boss), giới hạn 1–100
  - Dùng kỹ năng hỗ trợ / chữa: 10–15
  - Quân bị Mê hoặc đánh đồng đội: không ai nhận EXP (tuần 8).
  - *(Tuần 8 mục 5)* "Cấp" trong công thức EXP là **cấp tính EXP** = cấp + 20 nếu đã thăng class (`Core.effLevel`) → thăng xong về cấp 1 không nhận EXP quá nhiều.
- Cấp tối đa: 20 mỗi bậc class.

### 5.2 Chỉ số địch thường (tự sinh)
`Chỉ số = gốc class + gốc cá nhân + (cấp − 1) × growth class`. Chỉ cần thiết kế bảng class, lính địch mọi cấp tự có chỉ số.

**Bảng class (chốt tuần 5, `data/classes.json`):** Đăng Sư (Đăng) · Hồn Lửa (Linh) · Cấm Vệ (Trấn) · Hát Rong (Cuội) · Cung Thủ (Hùng Nỏ, lính Viện cung) · Lính Kiếm · Lính Giáo · Đạo Tặc · Y Sư · Dân Thường · Ma Nước (Ma da) · Ma Trành · Yêu Thú (Hùm tinh) · Bóng Đè (Ma đè). Số liệu tạm, chỉnh ở tuần 11. *(Tuần 8 mục 5: thêm 8 class thăng, mục 5.3.)* *(Tuần 9 mục 4: thêm **Pháp Thủy** (Lam Thủy, sét) · **Pháp Sư** (pháp sư Viện, lửa đèn / sét) · **Yêu Hồ** (Hồ tinh, âm khí).)* *(Tuần 10 mục 1: thêm **Pháp Sơn** (Sơn Nhạn, đất đá) · **Yêu Mộc** (Mộc tinh, Di chuyển 0) · **Yêu Miêu** (Miêu quỷ, nhanh) · **Quỷ Xác** (Quỷ nhập tràng, chậm, lì đòn).)* *(Tuần 10 mục 3a: Hộ Đăng dùng class Đăng Sư.)*

### 5.3 Thăng class (mốc 2)
- Từ cấp 10, dùng **vật phẩm hiếm** (3–4 cái mỗi loại cả game).
- Thưởng tức thì: +2/+3 vài chỉ số, +1 di chuyển, kỹ năng/vũ khí mới.
- **Rẽ nhánh 2 lựa chọn** khi thăng (kiểu FE8).

**Đã làm (tuần 8 mục 5, chốt 02/12; dữ liệu `data/classes.json` → `promotion` + class có `tier: 2`; mã `Core.promote` (`src/39-level.js`), `Save.promotable` / `Save.promote` (`src/39-save.js`))**
| Nhân vật (class gốc) | Nhánh thăng | Điều kiện |
|---|---|---|
| Đăng (Đăng Sư) | **Trấn Đăng** (thủ: HP +3 Sức +1 Thủ +3 Kháng +2 Thể +1; mở Giáo E, Đao C) · **Hỏa Đăng** (phép: HP +2 Phép +3 Kỹ +2 Tốc +2 Kháng +2; Lửa đèn C) | cấp 10 + **Ấn Đèn** |
| Trấn (Cấm Vệ) | **Lão Tướng** (HP +3 Sức +2 Thủ +2 Kháng +2 Thể +1; Giáo C, mở Đao E) | cấp 10 + **thắng xong Ch.3** (không cần vật phẩm) |
| Cuội (Hát Rong) | **Kép Đàn** (hỗ trợ: HP/Kháng) · **Trạng Phét** (quấy rối: Tốc/May; mở Kiếm E); cả hai Nhạc khí C | cấp 10 + **Phách tre** |
| Hùng Nỏ (Cung Thủ) | **Thợ Săn** (Tốc/Kỹ; Cung C, mở Kiếm E) · **Xạ Nỏ** (Sức +3 Kỹ +3; Nỏ A) | cấp 10 + **Vuốt Kim Quy** |
| Linh (Hồn Lửa) | **Đèn Thiêng** (Phép/Kháng; Lửa đèn C, mở Trừ tà E) | **theo cốt truyện Ch.5** (chỉ khai báo, không thăng ở màn chương) |

- Mọi nhánh **+1 Di chuyển**. Thăng: cộng `bonus`, **về cấp 1, EXP 0**, `tier` 2, growth = growth class mới + growth cá nhân, hạng vũ khí tối thiểu theo `ranks`, HP đầy; không gọi RNG; không thăng 2 lần.
- **Ở màn chương** (trước trận): nút **Thăng class (N)** khi có người đủ điều kiện → chọn người (người chưa đủ hiện lý do: cần cấp / cần vật phẩm / mở sau chương / theo cốt truyện) → chọn nhánh (bảng ghi chỉ số cộng, hạng vũ khí, loại vũ khí mới) → xác nhận ("Về cấp 1, giữ chỉ số, HP đầy · Dùng X") → **lưu chương ngay**, đơn vị trong trận sắp chơi thăng tại chỗ.
- Vật phẩm thăng nằm trong **kho đồ chiến dịch** (`convoy`), lấy từ rương; thăng xong mất 1 món. Ch.1–3 chưa có rương nên chỉ Trấn thăng được sau Ch.3; vật phẩm đặt ở rương từ Ch.4. *(Tuần 9 mục 4: Ch.5 có rương **Ấn Đèn** trên gò Hồ tinh (4,1).)*
- *(Tuần 9 mục 2–4)* Linh thăng **Đèn Thiêng** theo cốt truyện **khi tháp đầu tiên sáng** (Ch.5; `S.story` → bản lưu).
- *(Tuần 10 mục 4)* **Thăng class cả ở màn Nghỉ chân** (mục 9.3), cùng luồng `Save.promote`.
- **Chưa làm:** kỹ năng mới và quà vũ khí khi thăng (vd Đàn bầu); tên class tiếng Anh ở mục 12.1.

### 5.4 Lưu game & chương (chốt tuần 5, mã `src/39-save.js`, dữ liệu `data/chapters.json`)
- `localStorage`, 2 ô: **lưu chương** (tự động khi thắng chương, và lúc Chơi mới) + **lưu tạm** (1 ô, chỉ ở lượt ta khi chưa có quân đang đi, kèm trạng thái RNG nên nạp lại chơi tiếp ra đúng kết quả cũ; lưu/nạp không đổi được vận may). *(Tuần 8 mục 1)* Lưu tạm giữ cả **trạng thái đang mang** của từng quân; bản lưu có trạng thái lạ thì báo hỏng, không nạp. *(Tuần 8 mục 3)* Giữ cả cờ lặn (`u.sub`) và tiếp sức (`u.aura`). *(Tuần 8 mục 5)* Giữ cả đồ đạo tặc đang mang, quân viện binh đã tới và các đợt đã tới (`fired`, không sinh lại khi nạp). *(Tuần 9 mục 4)* Giữ cả ô ngập của Triều (`S.floods`) và tiến độ tháp. *(Tuần 10 mục 1)* Giữ cả rễ (`S.roots`), vách / đá lở (`S.walls`), đất nâng (`S.raised`), xác (`S.corpses`, `u.risen`), số xác đã gọi (`u.called`), miễn quấn (`u.rootT`). *(Tuần 10 mục 3a)* Giữ cả thủy triều (`S.tide`: mức nước, địa hình gốc) và đèn lồng (`S.lanterns`, `S.lanternCfg`).
- **Trạng thái chiến dịch** là JSON có số phiên bản: chương, chế độ Casual/Classic, đội (cấp, EXP, chỉ số, hạng + điểm vũ khí, túi đồ + độ bền, ai đã chết; *(tuần 8 mục 5)* `cls` + `tier` nếu đã thăng class — class thăng lạ thì báo hỏng), đồ lấy được, bản ghi từng chương (rương/làng giữ được → số đèn lồng, mục 9). *(Tuần 9 mục 2)* `story` (mốc cốt truyện). *(Tuần 10 mục 1)* `more` (id chương còn tiếp, khi hết chương có sẵn mà cốt truyện chưa hết).
- **Đầu chương:** HP và tài nguyên kỹ năng hồi đầy; Casual: quân rút lui quay lại; Classic/Vùng Chết: quân đã chết không ra trận. Quân ra trận = quân trong roster `A` của map (chưa có màn chọn quân); quân mới trong roster thì gia nhập đội. *(Tuần 10 mục 3a)* Chương có `lanterns` → đặt **đèn lồng của dân** theo `Save.lanterns` (`Core.lanternInit`).
- **Rương giữ được** = rương không bị đạo tặc mang thoát khỏi map. Làng: tính khi có cơ chế làng (tuần 8). *(Tuần 8 mục 5)* Đạo tặc bị hạ trước khi thoát → rương tính là giữ được; đồ phe ta mang (mở rương / thu hồi) vào kho đồ.
- **Tiếp tục:** ưu tiên lưu tạm, không có thì lưu chương. Lưu tạm bị xoá khi thắng chương, Chơi mới hoặc Chơi lại chương. Thua trận không tự lưu.
- Bản lưu hỏng, khác phiên bản, hoặc trình duyệt chặn `localStorage`: báo trên màn chính, không nạp, không vỡ game.
- **Dữ liệu chương (`data/chapters.json`, chốt tuần 5):** mỗi chương có `map` (+ `units`/`roster` ghi đè lớp quân của map để dùng lại map, vd map A cho Ch.1 và Ch.8), `join` (quân gia nhập, phải có trong roster A), `win`, `lose`, `rules` (`noSkills` · `noStatus` · `fog` · `deadZone`; **`noStatus` chạy thật từ tuần 8 mục 1** — chặn 6 trạng thái, không chặn chỉ số tạm, mục 2.7; **`fog` chạy thật từ tuần 8 mục 4**, mục 3.3), `intro`/`outro` (hội thoại ngắn, mỗi câu ≤ 140 ký tự), `tutorial` (gợi ý theo trạng thái trong N lượt đầu), *(tuần 8 mục 5)* `reinforce` (viện binh, dưới đây), *(tuần 9)* `reward` (quan tiền cuối chương), `recruit` (chiêu mộ bằng hội thoại), `towers` (`{ turns, radius }`: số lượt thắp, bán kính xua sương — số ô hoặc `"map"`). *(Tuần 10 mục 1)* Chương **ghi đè được `terrain` / `height` / `biome` / `decor`** của map (dùng lại map với địa hình khác — vd tháp 2 ở map C cho Ch.6; Ch.8 ghi đè `biome` đêm Trung Thu), thêm `corpses` / `roots` (mục 3.4) và **`story`** (mảng id mốc cốt truyện, ghi vào chiến dịch dạng `<chương>:<mốc>` khi thắng chương). *(Tuần 10 mục 2)* ghi đè được `lights`. *(Tuần 10 mục 3a)* ghi đè / khai báo được **`tide`** và **`lanterns`** (mục 2.8, 9). Cấp trên cùng: **`more`** (vd `"ch7"`) = chương / hiệp kế trong lộ trình chưa làm → hết chương có sẵn thì màn kết quả / màn chính báo **"Còn tiếp: Ch.N (đang làm)"** thay vì "Hết chiến dịch" (`C.more`). *(Tuần 10 mục 3a)* Chữ riêng cho `more` ở i18n **`more.<id>`** (vd `ch8_2` → "8 · Hiệp 2"); không có thì bỏ tiền tố `ch`. *(Tuần 10 mục 3b-1: **đã bỏ `more` khỏi `chapters.json`**, hết chiến dịch ở Ch.8; mã `more` vẫn giữ để dùng nếu cần.)*
- **Viện binh (`reinforce`, chạy thật tuần 8 mục 5, chốt 02/12; mã `Core.reinforce` / `Core.reinforceDue` cuối `src/35-status.js`):** mảng `[{ turn, every?, until?, side?, at: [[x,y]...], units: [mẫu | { tpl, lv?, ai? }], block?: [[x,y]...] }]`.
  - **Lượt:** `turn`, rồi mỗi `every` lượt tới `until` (không có `every` thì chỉ lượt `turn`). Xuất hiện ở **cuối lượt phe `side`** (mặc định địch) của lượt đó → lượt sau mới đi.
  - **Báo trước:** suốt lượt đó (lượt ta + lượt địch tới lúc xuất hiện) ô `at` tô tím + gợi ý + dòng trong bảng thông tin (mục 1.1).
  - **Ô & quân:** `units[i]` ra ở `at[i]` (thiếu thì lặp lại danh sách). Có `block` (vd ô miếu): quân ta còn sống đứng trên **bất kỳ** ô `block` nào → **cả đợt không tới** (nhãn "Chặn viện binh"). Không có `block`: ô `at` có quân (phe nào cũng vậy) / rương thì bỏ quân ở ô đó.
  - Không gọi RNG → tất định. Kiểm tra dữ liệu: `Core.validateReinforce` (qua `validateMap`, cả chương lẫn map thử). Ch.1–3 không có viện binh.
- **Điều kiện thắng/thua chung (mã `Core.outcome`, `src/34-core.js`):** thắng khi khớp **bất kỳ** điều kiện nào: hạ hết địch (`rout`) · tới ô đích (`reach`, mặc định = `exits` của map) · hạ boss (`boss`) · đưa cả đội tới vùng (`area`) · giữ sống N lượt (`survive`) · *(tuần 9 mục 2)* thắp hết tháp (`light`). Thua: Đăng/Linh ngã (luôn có, xét trước thắng) · quá N lượt (`turns`) · quân cần bảo vệ ngã (`protect`). Với `reach`/`area`, ở lượt ta chỉ tính quân **đã xong hành động** (đứng ở menu, còn Hoàn tác được thì chưa tính). Với `area`, quân đã rút lui không cần tới vùng.
  - *(Sửa 29/11, tuần 6 mục 3)* **Sang phe khác** (quân cuối Chờ / Hết lượt) thì xét thắng/thua **ngay**, kể cả khi phe địch/NPC đã trống (`Play.startPhase`). Trước đó, khi địch hết, phe trống bị bỏ qua và lượt ta mới xoá cờ "đã xong" trước khi xét → `area`/`reach` không bao giờ thắng (bot kẹt Ch.2 tới lượt 41).
  - *(Tuần 8 mục 1)* `Play.startPhase` gọi `Core.statusPhaseEnd` (phe vừa xong) rồi `Core.statusPhaseStart` (phe mới) — mục 2.7. *(Tuần 8 mục 5)* Giữa hai bước đó chạy viện binh của phe vừa xong (`Core.reinforce`). *(Tuần 10 mục 1)* Sau viện binh: **`Core.hazardPhaseEnd`** (rễ lan + quấn, rễ héo); quân máy đi xong: **`Core.wakeCorpses`** (Miêu quỷ gọi xác). *(Tuần 10 mục 3a)* Đầu lượt ta, trong `Core.envPhaseStart`: **thủy triều đổi mức** (`Core.tidePhaseStart`) rồi **buff đèn lồng** (`Core.lanternPhaseStart`).
- **Luồng chơi:** màn chính → *(từ Ch.2, chốt 02/12)* **Nghỉ chân** (mục 9.3) → **màn chương** (mục tiêu, thua khi, luật, gia nhập, hội thoại mở; *(tuần 8 mục 5)* nút **Thăng class**, mục 5.3; *(tuần 10 mục 3a)* dòng **Thủy triều** + **Đèn lồng** khi chương có) → trận (dòng mục tiêu luôn hiện, ô đích tô vàng) → **kết quả** (lý do, số lượt, quân ngã, đã lưu, hội thoại kết) → Chương sau → **Nghỉ chân** → màn chương kế. Sang chương mới thì tải lại trang. *(Luồng Nghỉ chân chạy thật từ tuần 10 mục 4, sau Ch.1–7; mục 9.3.)*
- *(Chốt 02/12)* Trạng thái chiến dịch thêm **`money`** (quan tiền, mục 5.5), **`lore`** (thẻ văn hóa đã mở, mục 9.3), **`talks`** (đoạn trò chuyện bên lửa đã xem). Bản lưu cũ thiếu khóa thì mặc định 0 / rỗng.
- *(04/12, tuần 10 mục 4, `main` `f73650a`)* Chiến dịch thêm **`rest`** (id lần Nghỉ chân đang chờ). Thắng chương mà còn chương kế → `finishChapter` hẹn `rest`; nút **Lên đường** (`Save.leaveRest`) xoá. `talks` ghi dạng `<lần nghỉ>/<cuộc>`, `lore` = id thẻ đã đọc. Mọi thao tác ở Nghỉ chân **lưu chương ngay** → đóng game giữa chừng, Tiếp tục vẫn đúng chỗ. `rest` id lạ → bỏ qua; `rest` / `talks` / `lore` sai kiểu → báo hỏng. Không gọi RNG.
- *(04/12, tuần 10 mục 3b-1, `main` `2e49cdf`)* **Chương nhiều hiệp:** `chapters.json → rounds`. Map, địa hình, thủy triều, đèn lồng, luật, hội thoại mở dùng chung cả chương; mỗi hiệp chỉ ghi đè `units`, `roster`, `towers`, `win`, `lose`, `reward`, `intro`, `outro`. Câu riêng của hiệp ở i18n `ch.<id>.<id hiệp>.<intro|outro>.<i>`.
  - **Chuyển hiệp (`Save.nextRound`):** thắng hiệp → hiệp sau trên cùng bàn cờ, **giữ nguyên** HP, túi đồ, tài nguyên kỹ năng, trạng thái, quân ngã, vị trí, mức nước, địa hình, đèn lồng, rương, sương đã khám phá; quân địch hiệp trước rời bàn, quân hiệp mới vào (ô bị chiếm / không đứng được → ô gần nhất). Sang **lượt ta mới (lượt + 1)**. Không đổi đồ, không cửa hàng, chiến dịch không đổi giữa hai hiệp, không gọi RNG.
  - **Luồng:** kết quả hiệp ("Đã lưu tạm · Sang hiệp N (giữ nguyên máu, đồ, mức nước)") → hội thoại kết hiệp → nút **Sang hiệp N** → tải lại từ lưu tạm → vào thẳng hiệp mới.
  - `chapters.json` thêm **`bridges`** (cầu sập được); `towers` thêm **`lanternStep`**, **`min`**. Lưu tạm giữ thêm `S.round`, `S.roundStart`, `S.tide.surge`, `S.bridgeWarn`, `S.bridgesDown`, `S.bridges`.
- *(04/12, tuần 10 mục 3b-2, `main` `ec1cad5`)* **Kết game:** thắng hiệp cuối → kết quả → hội thoại kết → **cutscene kết** (`chapters.json → ending`) → **màn Hết chiến dịch** (đèn lồng của dân · tổng lượt (số chương) · quân còn lại / cả đội · người đã mất (Classic) · quan tiền · "Cảm ơn đã chơi" · nút Màn chính; `Save.campaignStats`, bỏ bản ghi công cụ `thu`) → màn chính "Đã hoàn thành chiến dịch · Đèn lồng: N" (không có Tiếp tục).

### 5.5 Kinh tế & vật phẩm (chốt 02/12; phần lõi làm ở tuần 9 mục 3, `main` `5bcaf28`)
- **Tiền: quan tiền** (`money` trong trạng thái chiến dịch). Nguồn: rương (`roster C` ghi `{ "tien": N }`), thưởng hết chương (`chapters.json` → `reward`), bán đồ (½ giá mua). Không rơi tiền khi hạ địch thường (giữ nhịp FE, tránh "cày").
- **Cửa hàng** chỉ ở màn **Nghỉ chân** loại Chợ / Làng (mục 9.3): danh sách hàng theo từng lần nghỉ chân (`shop`), mua / bán, kho đồ chiến dịch (`convoy`) và túi từng người. **Giữ làng / rương nhiều** (đèn lồng, mục 9) → chợ có thêm hàng hoặc giảm giá (số tạm, chỉnh tuần 11).
- **Hành động Vật phẩm trong trận** (GDD 2.1): dùng thay Đánh, mỗi quân mang tối đa N vật phẩm (tạm 4) ngoài túi vũ khí. Vật phẩm đầu tiên: **Thuốc** (hồi HP), **Nước gừng** (giải 1 trạng thái — trả lời việc còn mở ở mục 12), **Đuốc** (cắm xuống ô, nguồn sáng xua sương N lượt — đã có trong phiếu Ch.4). Vật phẩm thăng class (mục 5.3) **không** dùng trong trận.
- Dữ liệu: `data/items.json` (id, loại, giá, hiệu ứng theo khung `effects` của kỹ năng nếu được), tên ở i18n `item.<id>`. Giá / số lượng tạm, cân bằng ở **tuần 11** (kinh tế làm cân bằng nặng hơn).
- *(04/12, tuần 10 mục 4)* **Cửa hàng đã chạy ở Nghỉ chân:** `nghi_chan.json → rests[].shop` trỏ tới `items.json → shops`: Ch.2 `cho_ven_song`, Ch.4 `cho_chua_lang`, Ch.7 (Làng) **dùng lại `cho_chua_lang`** (cửa hàng riêng cho Làng: tuần 11). Chợ / Làng bắt buộc có cửa hàng, Lửa trại không có. Mua cất vào **kho đồ** hoặc thẳng cho một người; bán từ kho / túi của người còn sống và có mặt, **chạm 2 lần** (không hoàn tác). Sắp túi: lấy từ kho / cất vào kho. **Chưa làm:** thêm hàng / giảm giá theo số đèn lồng.
- *(05–06/12, tuần 11 mục 3b, `main` `bb52855`)* **Cân bằng kinh tế:** thưởng Ch.1–3 100/150/200 → **150/200/250**; Làng sau Ch.7 có cửa hàng riêng **`lang_trung_thu`** (thuốc men + vũ khí cho trận cuối, gồm Kiếm bạc, Đao sát thủ). Tiền có ở 3 chợ (giữ đủ rương, chưa tính bán đồ rơi) so với tổng giá hàng: sau Ch.2 **350 / 650** · sau Ch.4 **~750 / 1 010** (gồm rương 200) · sau Ch.7 **~1 500 / 2 180** (gồm rương 300) → đủ thuốc + 1–2 vũ khí mỗi chợ, không mua hết. Chợ sau Ch.4 hơi rộng tay (bỏ thuốc thì mua được 3–4 vũ khí). Thưởng Ch.8 (800) chỉ hiện ở màn Hết chiến dịch. **Chưa làm:** thêm hàng / giảm giá theo đèn lồng.

---

## 6. Bối cảnh: Xứ Vân Đăng

Ngàn năm trước, Lạc Long Quân trấn yểm ba yêu tinh (**Hồ tinh, Mộc tinh, Ngư tinh**) bằng chuỗi **đèn Trấn** trên các tháp khắp xứ. Nay loạn lạc, đèn tắt dần, sương ma tràn về.

**Bí mật:** mỗi ngọn đèn được nuôi bằng một **"hồn lửa"**, tức những đứa trẻ sinh ra có lửa trong hồn. **Đăng Viện**, hội giữ đèn, đã lặng lẽ hiến tế chúng suốt nghìn năm.

**Chủ đề:** *Ánh sáng có giá. Ai phải trả?* Lời giải: ánh sáng có thể được nuôi bằng **nhiều đốm lửa nhỏ** của cộng đồng, không cần một người hy sinh trọn vẹn.

**Tông:** u ám, cô độc, nhưng ấm áp nhờ tình cha con và tiếng cười của Cuội. Quái vật dựng theo hướng **u ám chứ không ghê rợn**: bóng tối, ánh lửa, hình khối gợi tả, không máu me.

---

## 7. Nhân vật (đều là thiết kế gốc)

| Nhân vật | Vai trò | Class (D&D) | Kiểu FE | Gia nhập |
|---|---|---|---|---|
| **Đăng**, Người Giữ Đèn | Nhân vật chính | Fighter lai pháp | Lord | Ch.1 |
| **Linh**, Đèn Sống | Con nuôi | Sorcerer | **Est** | Ch.1 |
| **Lão tướng Trấn** | Cựu cấm vệ | Fighter (giáp nặng) | **Jagen** | Ch.1 |
| **Cuội**, Kẻ Nói Phét | Người hát rong | Bard | Dancer | Ch.2 |
| **Hùng Nỏ** | Thợ săn rừng | Ranger | Archer | Ch.3 |
| **Mèo** | Cựu móc túi | Rogue | Thief | Ch.4 |
| **Sư Không** | Nhà sư vân du | Cleric | Healer | Ch.4 |
| **Lam Thủy** | Pháp sư dòng nước | Sorcerer | Mage (khống chế) | Ch.5 |
| **Sơn Nhạn** | Pháp sư dòng núi | Wizard | Mage (địa hình) | Ch.6 |

### Mô tả nhanh
- **Đăng:** cựu Đăng Sư, đào ngũ để cứu Linh khỏi bị hiến tế. Đèn lồng đồng lửa xanh sau lưng, đại đao cán dài, giáp đan bùa giấy và vảy đồng, mắt ánh hổ phách khi đèn bùng sáng. Ít nói, cộc. *Kỹ năng (Dầu đèn):* **Soi** (xua sương) · **Trấn** (đẩy lùi, choáng Ma) · **Hỏa** (đốt, gây Bỏng) · **Hộ** (khiên).
- **Linh:** áo tứ thân chàm, chỉ đỏ có chuông ở cổ tay, đom đóm quanh người khi sức mạnh thức dậy. Rất yếu đầu game, tăng trưởng cực mạnh. Là người duy nhất **thắp được tháp đèn** giữa trận.
  - *(06/12, tuần 11 mục 4)* **Xưng hô với Đăng:** gọi **Cha** (Ch.1–5) → sau khi biết Đăng từng đưa trẻ lên tháp (kết Ch.6, Ch.7) lùi lại, gọi **chú / cháu** (en: gọi trống không "Lucian") ở Nghỉ chân sau Ch.7 và hiệp 1 Ch.8 → gọi lại **Cha** ở outro hiệp 2 Ch.8 ("…Con không phải cháy một mình nữa, cha.") và cảnh rước đèn ("Cha, nhìn kìa."). Đăng luôn xưng **cha**.
- **Lão tướng Trấn:** già, khỏe, chậm, gần như không tăng trưởng. "Cái nạng" cho người mới.
- **Cuội:** từ chú Cuội dân gian. Nón mê rách, áo the bạc màu, đàn nguyệt. **Chỉ đánh xa bằng Sáo trúc / Ống thổi** (vai Dancer, chốt 28/11, thay "không cầm vũ khí" của tuần 5; mục 2.5), gia nhập lv2, 4 Nhịp đàn. *Kỹ năng (Nhịp đàn):* **Hát Xẩm** (một đồng đội hành động thêm lượt) · **Nói Phét** (địch −20 trúng, 25% Mê hoặc nhẹ) · **Vè Khích** (+2 Sức đồng minh xung quanh).
- **Hùng Nỏ:** nỏ, gợi truyền thuyết nỏ thần. Bắn xa, khắc chế quân bay. Gia nhập lv4, **Nỏ tay**, hạng nỏ C (chốt tuần 5).
- **Mèo:** di chuyển loại "Nhẹ", mở rương/cửa không cần chìa, trộm đồ địch. Quân chính để đua với đạo tặc.
- **Sư Không:** chữa trị, hóa giải trạng thái, phép trừ tà (khắc Ma).
- **Lam Thủy:** áo dài xanh luôn ướt, trâm san hô, chân trần để lại vệt nước. Bốc đồng. *Kỹ năng:* **Triều** (biến ô thành nước nông) · **Cuốn** (kéo/đẩy địch) · **Sương Mát** (chữa nhẹ, dập Bỏng) · **Sét Ướt** (sét lan theo nước).
  - *(03/12, tuần 9 mục 4, `main` `78d9dce`)* **Đã làm:** class **Pháp Thủy** (vũ khí: sét), gia nhập **lv5** ở Ch.5, vũ khí **Giọt sét** (sét E, Uy lực 4, trúng 85, tầm 1–2), **6 Linh lực**. Kỹ năng: **Triều** 1 (ô tầm 1–3 → nước nông 3 lượt; quân trên ô Ướt 2 lượt) · **Cuốn** 1 (địch tầm 2–3, **kéo** 1 ô về phía Lam Thủy; xuống nước thì Ướt 2 lượt — bản hiện tại chỉ kéo, chưa đẩy) · **Sương Mát** 1 (đồng minh tầm 0–2: hồi nhẹ + Ướt 1 lượt → dập Bỏng) · **Sét Ướt** 2 (địch tầm 1–3, sét Uy lực 5; trúng thì lan, mục 2.8). Hình: áo dài xanh, trâm san hô, vệt nước dưới chân (`src/55-hinh-nguoi.js`). Số tạm, chỉnh tuần 11.
- **Sơn Nhạn:** áo choàng lá rừng, gậy trúc mọc rêu. Điềm tĩnh. *Kỹ năng:* **Dựng Vách** (tạo tường 3 lượt) · **Nâng Đất** (+1 độ cao một ô) · **Thạch Giáp** (+Thủ đồng minh) · **Đá Lở** (sát thương nhỏ, chặn đường).
  - *(03/12, tuần 10 mục 1, `main` `b5aaab6`)* **Đã làm:** class **Pháp Sơn** (vũ khí: đất đá), gia nhập **lv6** ở Ch.6, vũ khí **Đá phép** (đất đá E, Uy lực 4, trúng 85, tầm 1–2), **6 Linh lực**. Kỹ năng: **Dựng Vách** 1 (ô trống tầm 1–3 → vách 3 lượt) · **Nâng Đất** 1 (ô trống tầm 1–2, +1 độ cao tới hết trận) · **Thạch Giáp** 1 (đồng minh tầm 0–2, **+3 Thủ** 1 lượt) · **Đá Lở** 2 (địch tầm 1–3, đất đá Uy lực 3, trúng 85; lấp ô sau lưng địch 2 lượt) — mục 2.8. Hình: áo nâu dài khoác lớp lá xếp vảy xanh rêu, đai dây leo, búi tóc + trâm gỗ có lá non, **gậy trúc** có đốt + rêu + đá xanh ánh nhẹ ở đầu (`src/55-hinh-nguoi.js`: `coat: ao_la`, `hat: tram_go`, `weapon: gay_truc`). Số tạm, chỉnh tuần 11.
- **Sơn Nhạn – Lam Thủy:** hai dòng phép từng chiến tranh (gợi Sơn Tinh – Thủy Tinh), cùng có tình cảm với Đăng. Đứng cạnh nhau có thể cộng hưởng hoặc khắc khẩu (nền cho hệ thống Support sau này). *(Tuần 10 mục 1: kình địch mới có trong hội thoại Ch.6, chưa có cơ chế.)*
- **Vô Minh** *(tuần 10 mục 1, mới có mẫu `vo_minh`)*: kẻ đứng đầu Đăng Viện, áo đen, giáp đan bùa, nón chóp, đèn lồng sau lưng; xuất hiện ở hội thoại kết Ch.6 (bắt Linh), đánh ở Ch.8 hiệp 1. Số liệu tạm (Đăng Sư lv15). *(04/12, tuần 10 mục 3a: **đã đánh thật** — boss hiệp 1 Ch.8, giữ đê bến cá (5,3) bán kính 2; hạ thì thắng hiệp 1. Hội thoại kết hiệp 1: hắn giữ lửa để trấn thứ dưới biển — nối sang Ngư tinh hiệp 2.)*
- **Hộ Đăng** *(04/12, tuần 10 mục 3a, mẫu `ho_dang`)*: "Đăng Sư Viện" của phiếu Ch.8 = **Đăng Sư tinh nhuệ hộ vệ Vô Minh** (đặt tên Hộ Đăng vì "Đăng Sư Viện" đang là danh hiệu tiếng Việt của Vô Minh). Người, class Đăng Sư, **lv7**, **đại đao** (Đao sắt, hạng C) + lửa đèn (E), giáp đan bùa **đỏ sẫm**, nón chóp, đèn lồng sau lưng; giữ vị trí bán kính 2. Số tạm, chỉnh tuần 11.

### Nguyên tắc tạo hình (chốt 28/11, làm tuần 7)
- Trên isometric màn dọc, người chơi nhận ra quân qua **dáng (silhouette) + màu chủ đạo + 1–2 phụ kiện đặc trưng**, không qua chi tiết mặt. Mỗi nhân vật/quái phải phân biệt được khi thu nhỏ còn ~1 ô.
- **Tách module tạo hình theo nhóm** (theo `look.rig` trong dữ liệu) thay cho rig người tạm ở `src/55-units.js`: người (Đăng, Linh, Trấn, Cuội, Hùng Nỏ, lính Viện…), ma (Ma da, Ma trành, Ma đè…), yêu thú (Hùm tinh…).
- Phụ kiện nhận diện bám mô tả mục 7 (vd Cuội: nón mê + áo the + sáo/đàn; Hùng Nỏ: nỏ tay; Đăng: đèn lồng xanh + đại đao).
- **Ma:** bán trong suốt, ánh lạnh/ma trơi, **lướt nổi** trên mặt nước hoặc không trung, không dùng dáng đi bộ.
- **Yêu thú / boss:** kích thước lớn hẳn quân thường (Hùm tinh to, vạm vỡ, vằn rõ).
- **Đã làm (tuần 7 mục 1, chốt 29/11, `main` `1b5d91d`):**
  - **Nhóm theo `look.rig`** (bảng `RIG_GROUP`, `src/55-units.js`): người = `foot` (+ `ogre`/`skel`/`golem` cũ) · ma = `wraith`/`wisp` · yêu thú = `wolf`/`toad`/`spider`/`bat`/`rat`/`slime`. **`look.form`** chọn dạng trong nhóm (`da` · `tranh` · `de` · `hum`); thiếu thì dùng bộ phận Cinderwatch cũ. Danh sách rig trong logic (`Core.LOOK_RIGS`, `34-core`) **không đổi**.
  - **Người** (`src/55-hinh-nguoi.js`): kit `nguoi` đầu trần tóc búi; màu theo bộ phận: áo = `tint`, quần = `tint2`, da giữ màu da. Khe phụ kiện trong `look`: `hat` (nón mê · nón chóp · mũ trụ · khăn mỏ quạ · khăn) · `coat` (giáp bùa · giáp nặng · tứ thân · áo the · áo chàm · áo Viện) · `back` (đèn lồng · đàn nguyệt · ống tên) · `wrist` (chỉ đỏ) · `beard` · `flute` · `xbow`; vũ khí mới **đại đao**, **giáo**. Đăng: đèn lồng lửa xanh trên cần sau lưng (lửa + ánh sáng đặt ở đèn) + đại đao + giáp vảy đồng đan bùa · Linh: áo tứ thân chàm, yếm + dải lưng đỏ, khăn mỏ quạ, chỉ đỏ có chuông · Trấn: giáp nặng vai to, mũ trụ tua đỏ, râu bạc, khiên + kiếm · Cuội: nón mê rách, áo the, sáo thổi ngang, đàn nguyệt sau lưng · Hùng Nỏ: khăn xanh, áo chàm lá, nỏ tay · lính Đăng Viện: áo đỏ gạch có huy hiệu đèn vàng, nón chóp đen; kiếm / giáo / cung + ống tên. Quân đã đi thì tối cả phụ kiện.
  - **Ma** (`src/55-hinh-ma.js`): vật liệu riêng `MAT.ma` (bán trong suốt, độ mờ 0,74, không ghi chiều sâu, không đổ bóng), màu tự phát sáng nhẹ (ánh lạnh), **lướt nổi bập bềnh, không chân**, thân dưới tan thành dải khói; một **đốm ma trơi** xanh lục bay quanh, kèm ánh sáng yếu. Ma da: tóc rũ che mặt, da xanh tái, rong quấn tay · Ma trành: áo nâu sờn rách gấu, đầu gục, mắt vàng như mắt hổ, dây trói cổ · Ma đè: khối bóng tím lùn, không mặt, tay dài chạm đất.
  - **Yêu thú** (`src/55-hinh-yeu.js`): Hùm tinh dáng bốn chân, cam vằn than, má bạc, mắt lân tinh, khói đen bốc từ lưng; scale 1,55 (≈1,4 lần quân người to nhất). Đánh = chồm vồ. *(Tuần 9 mục 4)* **Hồ tinh**: cáo trắng **5 đuôi** + đốm **hồ hỏa** (lửa cáo).
  - **Hoạt ảnh:** người dùng `rigHuman` (thêm dáng thổi sáo, ôm nỏ, cầm cán dài); ma và yêu thú đọc cùng `atk` / `flinch` / `flash` / `mv` từ Timeline trận → đi, đánh, né, hit-stop, phản đòn chạy như cũ.
  - **Kiểm tra:** `tools/test_hinh.js` (look khớp module vẽ, quân Ch.1–3 không trùng hình, ta không đỏ như lính Viện, ma trong suốt + lướt, yêu thú to hẳn, logic không đụng tạo hình); `tools/shot_units.js` (từng quân ở 390×844 và màn ngang, cỡ ~1 ô + cận cảnh, 4 trận tua tay theo đồng hồ trận) + `tools/sheet_units.py` (ghép trước/sau → `media/tuan7-tao-hinh-*.jpg`); mọi `test_*.js` qua; `qa_mobile.js` 33/33 (vi + en), 0 lỗi console. `index.html` 1 276 962 → **1 306 288 byte** (+29 KB, ~2,3%).
- *(Tuần 8 mục 5)* Thăng class **chưa đổi hình** (dùng hình class gốc); đổi phụ kiện theo nhánh xem lại ở tuần 11–12.
- *(03/12, tuần 10 mục 1)* **Mộc tinh** (`wolf` + `form: moc`, scale 1,9, vẽ riêng `veMoc` — đứng yên): cổ thụ thân xù xì vặn xoắn phủ rêu, hốc mắt hổ phách phát sáng, miệng là vết nứt; **tán tím sẫm** (khác hẳn cây rừng thường) có các quả đèn hổ phách thấy rõ từ trên cao; 2 cành làm tay (quất khi đánh), 6 rễ to bám đất. **Miêu quỷ** (`wolf` + `form: meo`, scale 0,95): mèo đen gầy lưng cong vồng, tai nhọn rách, mắt vàng lục phát sáng to, đuôi dài chẻ đôi ánh tím, khói tím từ sống lưng. **Quỷ nhập tràng** (`wraith` + `form: xac`): xác to bè xám xanh quấn vải liệm bạc màu lấm đất, đầu ngoẹo, tay duỗi cứng ra trước, lướt rất thấp. `index.html` 1 714 013 → **1 778 660 byte** (+63 KB, +3,8%).
- *(04/12, tuần 10 mục 3b-1/3b-2)* **Ngư tinh** (`toad` + `form: ngu`, scale 1,6, vẽ riêng `veNgu`): cá thành tinh cổ **nổi nửa người trên mặt nước** — đầu bẹt rộng, miệng ngoác răng nhỏ (không máu me), **2 râu dài kiểu cá trê, đầu râu phát sáng lam ngọc**, vảy chàm viền đồng, đường bên phát sáng, vây lưng gai rách nâu đỏ, hà bám + rong; đuôi vẫy; đánh = trồi lên, há hàm. **Thuồng luồng** (`wolf` + `form: luong`, scale 1,5, `veLuong`): rắn nước **11 khúc**, đầu ngẩng cao trên cổ cong, 2 sừng ngắn màu xương + râu, mắt cam, gai sống lưng + đốm sườn ánh ngọc; thân uốn sóng, các khúc trồi / chìm theo nhịp; đánh = đầu mổ tới. Màu sáng hơn quái thường để đọc rõ trong đêm Trung Thu (`src/55-hinh-yeu.js`).
- *(Kích thước `index.html`)* 3b-1: 1 842 649 → 1 868 279 byte (+25 KB, +1,4%) · 3b-2: → **1 903 685** (+35 KB, +1,9%) · mục 4 (Nghỉ chân): → **1 964 488** (+60 803 byte, +60,8 KB, +3,2%).

---

## 8. Quái vật dân gian Việt

| Quái | Nhãn | Cơ chế |
|---|---|---|
| **Ma da** | Ma, Thủy | Ẩn dưới nước; **kéo** quân đứng mép nước xuống ô nước |
| **Ma trơi** | Ma, Bay | Tạo **ánh sáng giả** trong sương, nhử quân đi lạc |
| **Ma trành** | Ma | Chặn đường, nhử; mỗi trành còn sống +2 Sức/Tốc cho Hùm tinh |
| **Hùm tinh** (boss nhỏ) | Yêu | Cận chiến mạnh; yếu đi khi trành bị hạ |
| **Miêu quỷ** | Yêu | Chạy qua xác địch đã ngã → **xác đứng dậy** (Quỷ nhập tràng) |
| **Quỷ nhập tràng** | Ma | Chậm, lì đòn |
| **Ngạ quỷ** | Ma | Bầy đàn; viện binh mỗi lượt từ miếu hoang |
| **Ma đè** | Ma | Gây **Ngủ** |
| **Đầu bay** | Ma, Bay | Chỉ có ở chương đêm; hút máu; bỏ qua điểm nghẽn |
| **Hồ tinh** (boss) | Yêu | **Mê hoặc**; đầm lầy, nhiều sương |
| **Mộc tinh** (boss) | Yêu | Đứng yên; **rễ lan** mỗi lượt, gây Trói |
| **Ngư tinh** (boss cuối) | Yêu, Thủy | **Thủy triều** lên xuống theo lượt, nhấn chìm ô thấp |
| **Thuồng luồng** (boss phụ) | Yêu, Thủy | Bơi dọc sông, đánh sập cầu |
| **Lính Đăng Viện** | Người | Quân người: kiếm, giáo, cung, pháp sư Viện, đạo tặc; *(tuần 10 mục 3a)* **Hộ Đăng** (Đăng Sư tinh nhuệ, đại đao) |

**Thành phần quân địch theo vai trò:** mỗi nhóm nên có *tuyến đầu chặn hẻm* + *chữa trị/hỗ trợ ở sau* + *một quân quấy rối* (cung, bay, phản đòn mạnh).

**Dữ liệu quái (chốt tuần 5):** vũ khí bẩm sinh — Ma da, Ma trành: Tay ma (nanh vuốt); Hùm tinh: Nanh hùm (nanh vuốt); Ma đè: Bóng đè (âm khí, phép). Ma da chỉ đi ô nước (loại di chuyển Thủy). Cơ chế riêng khai báo ở `units.json → traits` (loại ở `traitTypes`): **kéo nước**, **ẩn nước** (Ma da), **tiếp sức** (trành → Hùm tinh +2 Sức/Tốc), **gây trạng thái** (Ma đè → Ngủ 2 lượt). **Hình gốc đã dựng ở tuần 7 mục 1** (mục 7): Ma da, Ma trành, Ma đè dùng rig `wraith` + `form` riêng; Hùm tinh dùng `wolf` + `form: hum`.
- *(Tuần 8 mục 1, 02/12)* **Gây trạng thái (`gay_trang_thai`) chạy thật** (`live: true`): Ma đè đánh trúng (cả khi phản đòn) mà mục tiêu còn sống → Ngủ 2 lượt (mục 2.7).
- *(02/12, tuần 8 mục 3, `main` `0c15024`)* **Kéo nước, ẩn nước, tiếp sức chạy thật** — mọi trait `live: true`; logic cuối `src/35-status.js` (thuần dữ liệu, không gọi RNG):
  - **Kéo nước (`keo_nuoc`, Ma da):** **ở cuối trận** (không giữa các đòn → bảng dự báo luôn khớp), nếu Ma da còn sống và đã đánh **trúng ≥ 1 đòn** (đánh hoặc **phản đòn**) một quân còn sống đứng ô cạn kề nước → kéo quân đó xuống **ô nước kề** mà nó đứng được (quân bộ: chỉ nước nông), trống, không rương, không cháy, không cao hơn, qua được luật độ cao; nhiều ô thì ô **gần Ma da nhất** (hòa theo thứ tự hướng cố định). Xuống nước → **Ướt 2 lượt** (`water`/`waterTurns` trong trait; nhãn Thủy không Ướt; `noStatus` chặn Ướt nhưng vẫn kéo). Quân bay / bị Trói không bị kéo. Mỗi trận tối đa 1 lần. `dist` hiện chỉ hỗ trợ 1. Mã: `Core.pullPreview`, `Core.afterFight` → `res.pull`.
  - **Ẩn nước (`an_nuoc`, Ma da):** **lặn** (`u.sub`) lúc dựng map và **đầu lượt phe nó** nếu đứng ô nước; **nổi lên khi tấn công** (đánh / dùng kỹ năng), giữ nổi tới đầu lượt phe nó kế tiếp. **Ẩn** = đang lặn và ô **không được nguồn sáng soi** (`Core.isHidden`) → không bị chọn làm mục tiêu đánh / kỹ năng (người chơi lẫn AI). Quân ẩn **vẫn chiếm ô, vẫn thấy gợn nước**, vẫn đe dọa (chưa phải sương thật — sương làm ở mục sau).
  - **Tiếp sức (`tiep_suc`, Ma trành):** mỗi trành còn sống +2 Sức +2 Tốc cho mọi Hùm tinh cùng phe; lưu ở `u.aura = { n, stats }` (`Core.refreshAuras`), cộng qua `Core.effStats` → dự báo, trận, AI; chỉ số gốc không đổi. Tính lại sau mỗi trận / kỹ năng, đầu mỗi lượt, lúc dựng map / vào chương; **số liệu một trận vẫn chốt ở đầu trận**. Ch.3 đầu chương: Hùm tinh +8 Sức / +8 Tốc (4 trành).
  - **Kiểm tra:** `tools/test_quai.js` (19 bài: tiếp sức, kéo mọi trường hợp biên + phản đòn + `noStatus` + nhãn Thủy, ẩn ở Play / kỹ năng / AI, nổi lên / lặn lại / Soi, Ma đè Ngủ, AI hai phe, nhịp kéo trong Play, lưu tạm, tất định + AI vs AI ngắn kiểm tiếp sức khớp số trành); `tools/test_anim.js` thêm bài Timeline kéo.
- *(02/12, tuần 8 mục 5, `main` `ddfe313`)* **Ngạ quỷ viện binh từ miếu** dùng cơ chế `reinforce` (mục 5.4): khai báo đợt ở `chapters.json`, ô miếu làm `block` → quân ta đứng lên miếu thì chặn cả đợt. Mẫu Ngạ quỷ chưa có (làm cùng Ch.4/Ch.7); map thử `thu_dao_tac` dùng lính Viện. **Đạo tặc Viện** (`vien_tac`, class Đạo Tặc, đi loại Nhẹ, `moRuong`) chạy thật (mục 4).
  - **Kiểm tra:** `tools/test_dao_tac.js` (14 bài: dữ liệu + i18n, đạo tặc mở rương → tẩu thoát + rương mất không tính đèn lồng, bị chặn không thoát, hạ thì người hạ nhận đồ (đánh và Hỏa) + kho đồ + đèn lồng, nút Mở rương phía ta, viện binh đúng lượt / every / báo trước / bị chặn bằng miếu / ô bị chiếm / không tới 2 lần, `chapters.json` → `startChapter`, lưu tạm không sinh lại, thăng class: điều kiện + lý do, chỉ số / cấp / growth / hạng / vật phẩm / bản lưu, EXP cấp + 20, Trấn sau Ch.3, tất định AI hai phe 6 lượt).
- *(03/12, tuần 9 mục 4, `main` `78d9dce`)* **Hồ tinh (boss Ch.5) đã làm:** nhãn Yêu, class **Yêu Hồ**, **lv7**, đi loại **Nhẹ** (đầm lầy chi phí 2), vũ khí bẩm sinh **Mị hồ** (âm khí — phép, Uy lực 5, trúng 85, chí mạng 5, tầm 1–2), trait `gay_trang_thai`: đánh trúng (cả phản đòn) mà mục tiêu còn sống → **50% Mê hoặc 1 lượt** — **nguồn Mê hoặc đầu tiên của địch**. Giữ gò phía bắc, bán kính 3 quanh (6,2) — với tới Linh đang thắp trên tháp (6,7). Mang 1 Nước gừng (rơi khi bị hạ). Hạ Hồ tinh **không** thắng chương. Hình: cáo trắng 5 đuôi + hồ hỏa.
  - **Pháp sư Viện** (`vien_phap`): Người, class **Pháp Sư**, lv3, **lửa đèn** (phép, đánh vào Kháng), giữ vị trí bán kính 2.
  - **Kiểm tra:** `tools/test_ch5.js` (14 bài, mục 9.2 Ch.5).
- *(03/12, tuần 10 mục 1, `main` `b5aaab6`)* **Mộc tinh, Miêu quỷ, Quỷ nhập tràng đã làm** — logic `src/35-moc.js` (thuần dữ liệu, không gọi RNG):
  - **Mộc tinh (boss Ch.6):** Yêu, class **Yêu Mộc**, **lv8**, Đứng yên, vũ khí bẩm sinh **Rễ quất** (nanh vuốt, Uy lực 6, trúng 75, tầm 1–2). Trait **`re_lan`** (`per` 4, `max` 45, Trói 1 lượt): **cuối lượt địch** rễ lan 4 ô — mỗi ô mới kề Mộc tinh hoặc một ô rễ, chọn ô **gần quân ta gần nhất** (hòa: gần Mộc tinh hơn, rồi thứ tự đọc); không mọc lên vách `#`, nước, tháp `T`, miếu `P`, rương, ô đang cháy (`Core.rootPlan`, xem trước được → AI, HUD). Rồi quân ta đứng trên rễ bị **Trói** (mục 2.7). **Phá rễ:** Chặt rễ (mục 2.1) · Hỏa · Dựng Vách / Đá Lở đè lên. **Mộc tinh ngã → rễ héo hết**, nhưng **không** thắng chương.
  - **Miêu quỷ:** Yêu, class **Yêu Miêu**, lv4, đi loại **Nhẹ**, Tốc 9 / Di chuyển 6, **Vuốt mèo** (nanh vuốt, Uy lực 4, trúng 90, chí mạng 10). Trait **`goi_xac`** (`tpl: quy_nhap_trang`, tối đa 2 xác, lv3): đi **qua hoặc dừng** trên ô có xác → xác dậy thành Quỷ nhập tràng cùng phe, ở chính ô đó nếu trống, không thì ô kề trống đầu tiên (B, Đ, N, T); quân mới **lượt sau mới đi** (`Core.wakeCorpses`). **Xác** = xác đặt sẵn (`corpses`) + **quân Người phe địch / NPC đã ngã** (lính Viện); quân ta (rút lui) và Quỷ nhập tràng (Ma) không thành xác.
  - **Quỷ nhập tràng:** Ma, class **Quỷ Xác**, lv3, **chậm, lì đòn** (HP 24, Thủ 6, Tốc 1, Di chuyển 3), Tay ma.
  - **Kiểm tra:** `tools/test_ch6.js` (18 bài, mục 9.2 Ch.6).
- *(04/12, tuần 10 mục 3a)* **Thủy triều (cơ chế của Ngư tinh) đã chạy** ở dạng **luật chương** (`tide`, mục 2.8) — Ngư tinh chưa có mẫu; ở hiệp 2 (mục 3b) Ngư tinh sẽ điều khiển thủy triều khi còn sống. **Thuồng luồng** chưa làm (hiệp 2); lạch nước sâu cột 9 + 2 cầu tre đã có sẵn trên map Ch.8 cho nó.
- *(04/12, tuần 10 mục 3b-1, `main` `2e49cdf`)* **Ngư tinh và Thuồng luồng đã làm** (hình ở mục 7):
  - **Ngư tinh** (`ngu_tinh`, boss cuối): Yêu, Thủy, class **Yêu Ngư**, lv16, đi loại **Thủy** (biển, lạch, ô triều đang ngập), vũ khí bẩm sinh **Sóng dữ** (âm khí — phép, Uy lực 7, trúng 85, chí mạng 5, **tầm 1–3**), AI Lao vào. Trait **`trieu_cuong`** `{ every: 3, add: 1, max: 3 }` (`src/35-trieu.js`): còn sống thì lượt t > lượt bắt đầu hiệp có (t − from) chia hết cho 3 → mức nước lượt đó = min(3, cycle + 1) (không thấp hơn cycle); **báo trước suốt lượt trước** (ô lam, gợi ý "Ngư tinh dâng triều cường lượt sau"); nhãn "Triều cường!". Ngư tinh ngã → nước theo cycle gốc.
  - **Thuồng luồng** (`thuong_luong`, boss phụ): Yêu, Thủy, class **Yêu Luồng**, lv14, loại di chuyển **`song`** (mục 3.1), vũ khí **Đuôi quật** (nanh vuốt, Uy lực 7, trúng 80, tầm 1–2), AI **`pha_cau`**. Trait **`sap_cau`** `{ range: 1, water: uot, waterTurns: 2 }`: **đầu lượt ta** đứng cách cầu còn nguyên ≤ 1 → **báo** cầu đó (`S.bridgeWarn`; ô lam đậm, gợi ý, "Cầu sắp sập"); **đầu lượt địch kế** còn sống + còn trong tầm → **cầu sập** thành nước sâu `W` (`S.bridgesDown`, tới hết trận), quân trên cầu bị hất lên ô gần nhất đứng được + Ướt 2 lượt (bay / Thủy không sao), nhãn "Cầu sập!". Ngã hoặc bị đẩy ra xa trước đó → huỷ báo.

---

## 9. Cốt truyện & 8 chương

**Hồi 1: Chạy trốn (Ch.1–3)** · Đăng chỉ muốn giấu Linh.
**Hồi 2: Thắp đèn (Ch.4–6)** · Không còn chỗ trốn, Linh phải thắp tháp; sự thật dần lộ ra.
**Hồi 3: Lửa chung (Ch.7–8)** · Giải cứu Linh, đêm Trung Thu, ánh sáng của cộng đồng.

**Kết:** dân các làng người chơi đã cứu rước đèn lồng đến tháp cuối; mỗi người góp một đốm lửa; Linh không phải hy sinh. **Số làng/rương giữ được qua các chương = số đèn lồng trợ giúp trận cuối** (mỗi đèn: một hiệu ứng cộng thêm hoặc soi tan sương). Rương giữ được = không bị đạo tặc mang thoát khỏi map (hạ đạo tặc trước khi thoát thì vẫn giữ được, tuần 8 mục 5); ghi trong trạng thái chiến dịch (mục 5.4, `Save.lanterns`).
- *(04/12, tuần 10 mục 3a, `src/35-trieu.js`)* **Đèn lồng của dân đã chạy:** chương khai báo `lanterns: { fx, at: [[x, y, fx], ...] }`; số đèn = `Save.lanterns`, lấy `at` theo thứ tự, **tối đa hết danh sách** (Ch.8: 10 vị trí). Mỗi đèn **một** hiệu ứng: `sang` = nguồn sáng cố định bán kính 2 (**soi tan sương**) · `suc` = **+2 Sức** (`cong_suc`) · `thu` = **+3 Thủ** (`cong_thu`) cho quân ta đứng trong **bán kính 1**, gắn ở **đầu mỗi lượt ta** và lúc vào trận (đếm lượt như mục 2.7: còn hết lượt địch và lượt ta kế); nhiều đèn cùng loại **không cộng dồn**. Đèn không chiếm ô, không bị phá. 0 đèn (chưa giữ được rương / làng nào) thì không có đèn nào.

**Nhịp cảm xúc:** mỗi chương Cuội kể một chuyện phét, cuối game một chuyện hóa ra là thật. Đăng từ "chỉ lo cho con bé" thành "không đứa trẻ nào phải bị đốt nữa". Linh từ người được bảo vệ thành nhân vật mạnh nhất đội ở chương 8.
- *(06/12, tuần 11 mục 4)* **Chuyện phét hóa thật = vụ cược một mẻ cá với Ngư tinh:** gieo ở Nghỉ chân sau Ch.2 (cược với "con cá to bằng cái đình", hẹn rằm tháng Tám lên đòi), Ch.5 (cây đa, cung trăng — gốc chú Cuội), Ch.6 (lần duy nhất Cuội không phét: "con bé sẽ về"), Ch.7 ("mai là rằm tháng Tám"; "mỗi nhà góp một con là đủ" = lửa chung), hóa thật ở intro + outro Ch.8.

### 9.1 Bản đồ
| Map | Mô tả | Dùng cho |
|---|---|---|
| **A** | Làng chài ven biển (`lang_chai`, đã dựng tuần 5) | Ch.1 (ngày, khô) · Ch.8 (đêm Trung Thu, ngập; *tuần 10 mục 3a: chương ghi đè địa hình — lạch nước sâu cột 9 từ biển xuống giữa làng + cầu tre (9,6), (9,10); đồi giữa làng (3–7, 8–10) cao 1, đỉnh (4–6, 9) cao 2; thềm Nam (hàng 13–15) cao 1; map gốc không đổi*) |
| **B** | Bến đò, sông, cầu (`ben_do`, đã dựng tuần 5) | Ch.2 |
| **C** | Rừng cổ thụ (`rung_co_thu`, đã dựng tuần 5) | Ch.3 (ngày) · Ch.6 (rễ Mộc tinh; *tuần 10 mục 1: chương ghi đè địa hình — khoảng trống quanh tháp 2 ở (5,6), lối mòn nam (5,9–12); map gốc không đổi*) |
| **D** | Chợ ma, ngõ hẹp, miếu (`cho_ma`, đã dựng tuần 9 mục 1) | Ch.4 (sương) · Ch.7 (rằm tháng Bảy, tối) |
| **E** | Đầm lầy, tháp đèn 1 (`dam_ho`, đã dựng tuần 9 mục 4) | Ch.5 |

**Bảng màu & cây cối theo map (tuần 7 mục 3, chốt 29/11, `main` `5dad0db`)** — chỉ phần vẽ, tông "u ám nhưng ấm" (mục 6):
| Map | Bảng màu (`biome`) | Cây / đồ vật (`decor`) |
|---|---|---|
| A | `lang_chai`: ban ngày nắng ấm, biển xanh, đất pha cỏ (bỏ tông sa mạc, không có cát bay) · *(tuần 10 mục 3a, Ch.8)* `trung_thu`: đêm rằm tháng Tám, trăng tròn vàng ấm treo thấp trên biển, trời chàm sâu, ánh lửa đèn lồng cam ấm, biển đêm xanh thẫm có bọt bạc, hạt bay = đốm lửa đèn lồng bay lên chậm | dừa 3 · chuối 2 (ô rừng) |
| B | `ben_do`: bình minh, nắng xiên hồng, sương trắng là là mặt sông | tre 4 · chuối 3 · mía 3 (ô rừng); bèo 30% ô nước |
| C | `rung_co_thu`: bóng râm xanh mát, nắng lọt tán vàng nhạt, rêu trên đá | cổ thụ rễ bạnh 5 · tre 2 · chuối 2 (ô rừng) |
| E *(tuần 9 mục 4)* | `dam_ho`: chạng vạng sau mưa, đầm có nước đọng, sương nhẹ | cổ thụ 2 · tre 2 · chuối 1 (ô rừng); bèo 35% · sen 25% (ô nước); lau 35% · bèo 20% · sen 12% (ô đầm, `decor.swamp`) |

- Mặt trời dùng đèn hướng có bóng (`moon`); `beacon: 0` tắt quầng lửa cam giữa map và bóng đổ của nó.
- Cây sinh bằng code ở `src/30-cay.js`, mỗi loại 1–2 biến thể; mỗi (loại, biến thể) là một `InstancedMesh` (`MAT.deco` = vật liệu thế giới có instancing, vẫn lay theo gió); vị trí tất định theo seed của bàn cờ. *(Tuần 9 mục 4: thêm sen, lau.)*
- **Rừng không che quân:** cây che chân/thân quân còn sống hoặc ô đang chọn thì tự **hạ còn 30% chiều cao** (tán còn 78%), hết che thì dựng lại (`updateDeco` / `decoHides`).
- **Số đo** (một khung, nhẹ nhất–nặng nhất; trước → sau): draw call Ch.1 40–64 → 43–50 · Ch.2 49–73 → 56–65 · Ch.3 53–95 → 59–72; tam giác Ch.1 20k–80k → 23k–35k · Ch.2 23k–86k → 35k–54k · Ch.3 34k–172k → 85k–159k; `index.html` 1 337 728 → 1 357 814 byte (+1,5%).
- **Kiểm tra:** `tools/test_cay.js`, `tools/shot_biome.js` (ảnh 3 map dọc/ngang, cận cảnh cây, đo draw call/tam giác, kiểm không cây nào còn che quân); mọi `test_*.js` qua; `qa_mobile.js` 33/33 (vi + en), 0 lỗi console. Ảnh: `media/tuan7-bang-mau-doc.jpg`, `media/tuan7-bang-mau-ngang.jpg`, `media/tuan7-cay-viet.jpg`.

### 9.2 Phiếu thiết kế 8 chương
*(Mỗi phiếu: Bài toán cốt lõi · Địa hình & độ cao · Bất đối xứng · Thành phần địch · Điều kiện thắng · Luật chương · Hiểm họa)*

**Cân bằng tuần 11 (mục 3a–3b, 05–06/12; công cụ `tools/sim_balance.js` của Codex T11-1, đội mẫu = chiến dịch mới ở cấp vào chương, đội mạnh = +2 cấp, chưa có đèn lồng):**
- **3a** (`main` `2f91490`, `5bd6539`): Trấn Sức cá nhân 4 → 0, Thủ 2 → 0 (Sức 10 → 6, Thủ 11 → 9) · Hùm tinh HP cá nhân 6 → 3, Tốc 1 → 0 · Ch.2: 2 lính cung lv6, 3 Ma da lv4; `test_level`, `test_ch4`, `test_ch7` cập nhật số (chủ dự án duyệt).
- **3b** (`main` `bb52855` + `6fd59fa`): Ch.5 Hồ tinh Phép gốc 2 → 0, 2 pháp sư + cung lv4 · Ch.6 pháp sư + cung lv4 · Ch.8 hiệp 1: 7 lính Viện lv6 → lv5, Vô Minh Tốc 4 → 2 · Ch.8 hiệp 2: Ma da lv10 → lv8, Ngư tinh (Yêu Ngư) **Phép 9 → 6, Kỹ 8 → 5, Tốc 7 → 5, Thủ 7 → 6, Kháng 9 → 6**, Sóng dữ **Uy lực 7 → 4** (giữ tầm 1–3 để vẫn ngắt việc thắp tháp). Ch.7 không đổi.
- **Số liệu chốt 06/12** (đội mẫu / đội mạnh, seed 1–N: Ch.5–6 100, Ch.7 80, Ch.8 90):

| Chương | Gốc (PR #3) | Mẫu | Mạnh | Linh / Đăng ngã (mẫu) | Boss bị hạ (mẫu) |
|---|---|---|---|---|---|
| Ch.5 | 63% | 87% | 97% | 7% / 5% | Hồ tinh 3% |
| Ch.6 | — | 89% | 97% | 11% / 0% | Mộc tinh 0% |
| Ch.7 | 70% | 70% | 98% | 0% / 10% | — |
| Ch.8 | 52% | 62% | 87% | 10% / 22% | Vô Minh 77% · Ngư tinh 16% (mạnh 49%) |

- **Mộc tinh 0%: đúng thiết kế** (đứng yên trên hang cao, hạ không thắng; AI phe ta không đụng tới). **Ngư tinh** trước 3b gần như không hạ được (42 HP, Kháng 9) → lựa chọn "hạ để hết triều cường" không có thật; nay 16–49%.
- Đội mẫu vào Ch.8 với Đăng / Linh **cấp 1**, Linh chưa thăng, 0 đèn → bi quan hơn người chơi thật; Đăng ngã 22% chủ yếu ở hiệp 1. Ch.7 thua chủ yếu do **quá 12 lượt** (nới lượt phải sửa chữ vi / en).
- Bot (container, seed 42, 06/12): Ch.5 thắng 6 lượt, 0 lỗi; Ch.6 / Ch.7 **quá giờ** (2 Chrome song song trên 2 nhân, 0 kẹt, 0 lỗi); **Ch.8 kẹt hiệp 1 lượt 5** (kẹt 11, lệch nhịp 13, không chạm được ô (8,9) 12 lần) — có sẵn từ trước 3b (hiệp 1 không đổi). *(06/12, PR #8: **đã sửa**, mục 1.1 và 12.)*
- **Đội chuẩn** *(06/12, T12-2, PR #7, `main` `bfdeddb`)*: `sim_balance.js --team=chuan --den=N` dựng bản lưu Casual theo luồng game — cấp bằng `Core.gainExp`, thăng Đăng + Trấn bằng `Save.promote`, Linh thăng khi thắp tháp Ch.5 (từ Ch.6 dựng lại bằng `Core.promote`), đồ qua `Save.give`, đèn tính từ `record[].kept`; Đăng cấp 8 đầu Ch.5, Trấn Đăng cấp 4 đầu Ch.8; Thuốc cho Đăng / Linh, Nước gừng cho Mèo từ Ch.5. Cấu hình nằm ở `tools/sim_lib.js` (không trong `data/` để bản build không đổi); T12-3 chuyển sang `tools/sim/doi_chuan.json`. Kiểm tra `tools/test_sim_chuan.js` (tất định seed 1, 7, 42). Kết quả (seed như trên): **Ch.5 97% · Ch.6 100% · Ch.7 100% · Ch.8 98,9% (0 đèn), 100% (4 và 8 đèn)** → với đội chuẩn Ch.5–8 đang **dễ**; cân bằng theo đội chuẩn ở thẻ T12-3 (Ch.1–4).
- **Bot Ch.8 sau sửa** *(PR #8, container 2 nhân, seed 42, chạy một mình)*: hiệp 1 thắng 12 lượt, hiệp 2 thắng (thắp tháp) 18 lượt; 527 chạm, 0 hụt, 0 kẹt, 0 lệch nhịp, 0 lỗi console, 903 s.
- **Cân bằng theo đội chuẩn Ch.5–8** *(chốt 07/12, PR #14, `main` `d3680b5`; chủ dự án chọn phương án A)*: **đội chuẩn mới** (`tools/sim_lib.js` → `standard`) = cấp đo bằng chuỗi bot Ch.1→8, 20 seed / chương, cộng EXP thật theo 5.1: đầu Ch.5 Đăng lv5, Linh lv2, Trấn đã thăng Lão Tướng; **Đăng không thăng tới hết Ch.8** (Ch.8: Đăng lv6, Linh Đèn Thiêng lv1) — đội chuẩn cũ của PR #7 (Đăng lv8 Ch.5, thăng từ Ch.6) quá mạnh. **Địch:** Ch.5 lính +4 cấp (Hồ tinh giữ) · Ch.6 lính +6 cấp (Mộc tinh giữ), **tháp 2 cần 3 lượt** (trước 2; chữ mục tiêu / intro vi + en sửa theo) · Ch.7 lính +3, viện binh Ngạ quỷ 1 → 3, Đầu bay 3 → 5 · Ch.8 lính +4 (hiệp 1 lính lv9, Hộ Đăng lv11; hiệp 2 Ma da lv12, Thuồng luồng lv18), boss +3 (Vô Minh 18, Ngư tinh 19). **Mục tiêu chương thắp tháp (Ch.5–6) nới lên ~85%.** Kết quả (đội chuẩn, seed 1–N): **Ch.5 88% · Ch.6 93% · Ch.7 90% · Ch.8 74% (0 đèn) / 87% (4 và 8 đèn)**; sau PR #13 Ch.8 4 đèn 45 seed 82% (37 / 8 / 0). **Đội mẫu (cấp chiến dịch mới) không còn dùng để đo Ch.5–8** (Ch.8 mẫu 4 đèn: thắng 1/30). **Còn nợ:** Ch.6, Ch.7 dễ hơn mục tiêu ~8–10 điểm; Ch.8 có đèn < 90% (đèn gần như không giúp hiệp 1); Linh ngã 22% ở Ch.8 0 đèn.

**Ch.1 — Làng Chài Cháy** · Map A · Gia nhập: Đăng, Linh, Trấn · *(đã làm tuần 5)*
- Bài toán: học đi → đánh → chờ; bảo vệ Linh.
- Địa hình: gần như phẳng (biển phía Bắc, bến 2×2 ô cầu, 2 thuyền neo), nhà tranh làm vật cản.
- Bất đối xứng: địch ít và yếu; Trấn rất mạnh.
- Địch: 6 lính Đăng Viện (4 kiếm, 2 giáo): 2 giữ bến (giữ vị trí bán kính 1), 3 lao vào, 1 chỉ phản ứng khi vào tầm.
- Thắng: hạ hết địch **hoặc** Đăng và Linh cùng đứng trên ô thuyền (ô `exits`) và đã chọn Chờ.
- Luật: không kỹ năng, không trạng thái, không sương. **Chương hướng dẫn:** gợi ý ngắn đi → đánh → chờ trong 2 lượt đầu.
- Hiểm họa: không.
- AI vs AI 100 trận (28/11): phe ta thắng 100/100, trung bình 11,4 lượt, không quân ta nào ngã, Trấn hạ 597/600 lính → cân bằng ở tuần 11. *(02/12, sau khung trạng thái: không đổi — 100/100, 11,4 lượt.)* *(02/12, sau cơ chế quái mục 3: không đổi — 100/100, 11,4 lượt.)*
- Bot chạm thật (29/11, seed 42, 390×844): thắng (hạ hết địch) sau 11–13 lượt, ~150 lần chạm, 0 lỗi console. *(02/12, `BOT_CH=ch1`, seed 42, chạy trên máy người dùng (Windows, Chrome): **thắng** (hạ hết địch) sau **12 lượt**, 154 s, 165 lần chạm, 0 hụt, 0 kẹt, 0 lệch nhịp, 0 lỗi console.)* *(03/12, máy người dùng, sau tuần 10 mục 1: thắng sau 13 lượt, 179 lần chạm, 171 s, 0 lỗi.)*
- **Phiếu "Ch.1 hấp dẫn hơn" (chốt 07/12, chat C1 Opus; làm ở chat C2 Sonnet, nhánh `claude/ch1-hap-dan`).** Lý do: AI vs AI 100/100, địch gây ~3 sát thương/trận, Trấn gánh hết; 3 phút đầu quyết định người chơi web / điện thoại có ở lại. **Chọn mục 1 + 2 + 4**, không đổi luật, không cơ chế mới:
  1. **Mở đầu + hướng dẫn ngắn** (S, chỉ data): intro 5 → **3 câu** (lời kể · Trấn "Thuyền còn neo…" · Đăng "Đứng sau cha…"); `tutorial` **`turns: 1`**, hint 7 → **4 khóa** `cho` · `chon` · `menuDanh` · `dubao`, câu gộp (vd chọn ô xanh = chạm 2 lần để đi; Đánh hoặc Chờ; xem Trúng/ST rồi chạm lại để đánh); khóa bỏ đi thì dùng gợi ý thường. Mục tiêu: **lượt đầu bắt đầu trong ≤ 30 s**. File: `data/chapters.json` (ch1 `intro`, `tutorial`), `data/i18n/vi.json`, `en.json` (xoá khóa `ch.ch1.intro.3–4`, `ch.ch1.hint.*` thừa).
  2. **Lần hạ gục đầu tiên được dựng sẵn** (S–M): 1 lính **"đốt đuốc"** đang đốt nhà, máu thấp, đứng trong tầm Đăng ở lượt 1 (Đăng hạ chắc 1 đòn ở dự báo; không đổi RNG) → hit-stop / rung sẵn có. **Lần hạ gục đầu tiên của chiến dịch** thêm camera nhích vào ~0,4 s + nhãn "Hạ gục!" (chỉ phần vẽ, không RNG, không đổi `P.battle.dur` / `record.js` vẫn khớp). File: `data/maps/lang_chai.json` không đổi — đặt quân qua `chapters.json` ch1 `units` / `roster`; mẫu mới `vien_duoc` ở `data/units.json` (HP thấp qua `base` nếu validator cho số âm) **hoặc** roster `{ tpl, hp }` (sửa nhỏ `src/34-core.js` `makeUnit`); camera ở `src/54-anim.js`; i18n nhãn.
  3. ~~Cảnh cháy làng mở đầu (cutscene ~6 s + lửa trên nhà)~~ — **chưa làm** (M, +3–6 KB), xem lại sau C2.
  4. **Độ khó thật** (S, chỉ data): 1 lính giữ bến → Lao vào; **viện binh 2 lính từ đường Nam lượt 3** (`reinforce`, báo ô tím, đánh từ phía sau — chỗ Linh); nếu chưa đủ thì 2 lính kiếm +1 cấp. Mục tiêu (AI vs AI, chiến dịch mới; khớp `tools/sim/muc_tieu.json` Ch.1–4 ≥ 95%): **thắng ≥ 95%**, địch gây **≥ 15 sát thương/trận**, Linh ngã ≤ 5%, Trấn hạ **≤ 60%** số lính; bot `BOT_CH=ch1` seed 42 vẫn thắng. File: `data/chapters.json` ch1 (`units` / `roster` / `reinforce`), số mong đợi trong test Ch.1 (nếu có, ghi trong PR).
  5. ~~Lựa chọn cứu dân / chạy kịp thuyền (2 dân kẹt nhà cháy, Giải cứu, nhà sập lượt 5, +1 đèn lồng mỗi người)~~ — **chưa làm** (M–L, **có đổi luật**: khóa chương mới + nguồn đèn lồng ngoài rương, sửa mục 5.4, 9); xem lại sau C2, kiểm cơ chế `recruit` rescue của Ch.7 trước.

**Ch.2 — Bến Đò Sương** · Map B · Gia nhập: Cuội · *(đã làm tuần 5)*
- Bài toán: qua sông khi cầu là điểm nghẽn bị cung thủ canh.
- Địa hình: sông chia đôi map, 1 cầu hẹp + bãi nước nông. *(Đã làm:* sông nước sâu dòng 6–8; cầu rộng 1 ô ở cột 4; bãi nông quanh co ở cột 8–9; bờ bắc có 2 gò cao 1 bậc cho cung; lều bến đò, thuyền neo bờ nam.*)*
- Bất đối xứng: địch đứng sau sông có lợi thế tầm bắn.
- Địch: lính Viện (cung sau sông), 3 Ma da dưới nước. *(Đã làm:* 2 cung giữ gò bán kính 2 · 1 giáo chặn đầu cầu bán kính 1 · 1 kiếm hộ vệ cung bán kính 1 · 3 Ma da kề lối qua, chỉ phản ứng khi vào tầm.*)*
- Thắng: đưa cả đội sang bờ bắc (`area` dòng 0–4; quân rút lui không cần tới).
- Luật: mở khóa **kỹ năng** (Đăng, Cuội) và **Hát Xẩm** (hiệu ứng thêm lượt làm ở tuần 8; chưa có menu Kỹ năng cho người chơi). Vẫn `noStatus`: kỹ năng có −Trúng, +Sức, Khiên, −Thủ (Sáo trúc) nhưng không có 6 trạng thái (mục 2.7).
- Hiểm họa: Ma da lặn dưới sông (không nhắm được khi chưa nổi / chưa bị Soi) và kéo quân đứng mép nước xuống nước nông (**chạy từ tuần 8 mục 3**; Ch.2 có `noStatus` nên bị kéo không Ướt). Cầu chỉ kề nước sâu nên trên cầu không bị kéo; kéo xảy ra ở bờ cạnh bãi nông.
- AI vs AI 100 trận (28/11, phe ta Tới đích): ta thắng 96, thua 3 (Linh ngã), hòa 1; trung bình 5,3 lượt; **Cuội ngã 98/100**; Ma da ngã 299/300 → cân bằng ở tuần 11. *(02/12, sau khung trạng thái: ta thắng 96, thua 4 (Linh ngã), hòa 0; trung bình 5,9 lượt; Cuội ngã 10/100.)* *(02/12, sau cơ chế quái mục 3: ta thắng 98, thua 2 (Linh ngã), hòa 0; trung bình 6,9 lượt; Cuội ngã 10, Linh 2; **Ma da ngã 293/300**; Ma da kéo **1 lần/100 trận** (AI ta né mép nước); Soi dùng 106 lần để lộ Ma da.)*
- Bot chạm thật (29/11): thắng sau 5 lượt khi chưa dọn sạch địch; khi đã hạ hết địch thì kẹt tới lượt 41 dù cả đội đứng trong vùng → **lỗi game, đã sửa** (mục 5.4). *(02/12, `BOT_CH=ch2`, máy người dùng: **thắng** (cả đội sang bờ bắc) sau **6 lượt**, 149 s, 146 lần chạm, 0 hụt, 0 kẹt, 0 lỗi console.)* *(03/12, máy người dùng: thắng sau 7 lượt, 158 lần chạm, 164 s, 0 lỗi.)*

**Ch.3 — Rừng Trành** · Map C · Gia nhập: Hùng Nỏ · *(đã làm tuần 5)*
- Bài toán: **ưu tiên mục tiêu**: hạ ma trành trước khi đấu Hùm tinh.
- Địa hình: rừng dày (+né), lối mòn hẹp, sườn dốc có độ cao. *(Đã làm:* hang Hùm tinh cao 2 bậc phía Bắc, lên bằng 2 dốc: lối mòn hẹp phía Tây (dốc (3,3)) và sườn cao 2 bậc phía Đông (dốc (9,12), cung/nỏ +1 tầm xuống rừng); giữa là rừng dày không leo lên hang được.*)*
- Bất đối xứng: Hùm tinh rất mạnh khi còn trành (**tiếp sức chạy từ tuần 8 mục 3**: +8 Sức / +8 Tốc khi đủ 4 trành).
- Địch: 4 Ma trành, Hùm tinh, vài Ma đè. *(Đã làm:* Hùm tinh giữ hang bán kính 2 · 4 trành giữ vị trí bán kính 1 (2 lối Tây, 2 sườn Đông) · 2 Ma đè: 1 nấp trong rừng (chỉ phản ứng khi vào tầm), 1 hộ vệ Hùm tinh bán kính 1.*)*
- Thắng: hạ Hùm tinh.
- Luật: mở khóa **trạng thái** — cờ `noStatus: false`; **chạy thật từ tuần 8 mục 1** (Ma đè gây Ngủ; Hỏa gây Bỏng; Trấn choáng Ma; Nói Phét 25% Mê hoặc).
- Hiểm họa: không.
- AI vs AI 100 trận (28/11): ta thắng 93, hòa 7 (chỉ còn Đăng/Linh, AI quá thận trọng), không thua; trung bình 8,2 lượt; Hùng Nỏ ngã 19, Trấn ngã 8; Trấn hạ 384 quái → cân bằng ở tuần 11. *(02/12, có trạng thái: ta thắng 96, hòa 4, không thua; trung bình 8,3 lượt; Cuội ngã 33, Trấn 8, Hùng Nỏ 4. Chạy 40 trận: Ma đè gây Ngủ 23 lần; không kẹt.)* *(02/12, sau cơ chế quái mục 3: ta thắng **100/100**, không hòa, không thua; trung bình 8,4 lượt; Cuội ngã 27, Trấn 8, Hùng Nỏ 5; Hùm tinh hạ 40 quân ta; Trấn hạ 241 quái; Ma đè gây Ngủ 46 lần.)*
- Bot chạm thật (29/11): phát hiện cả hàng 0 (lối vào hang) không chạm được → **đã sửa** `pickTile` (mục 1.1). Chưa có lần bot chạy trọn Ch.3 sau khi sửa. *(02/12, `BOT_CH=ch3`, máy người dùng: **thắng** (hạ Hùm tinh) sau **6 lượt**, 140 s, 132 lần chạm, 0 hụt, 0 kẹt, 0 lỗi console — **lần đầu bot chạy trọn Ch.3**.)* *(03/12, máy người dùng: thắng sau 6 lượt, 132 lần chạm, 146 s, 0 lỗi.)*
- *(Tuần 8 mục 5)* Thắng Ch.3 mở khóa thăng class cho Trấn (Lão Tướng, mục 5.3).

**Ch.4 — Chợ Ma** · Map D · Gia nhập: Mèo, Sư Không (giải cứu bằng hội thoại) · *(đã làm tuần 9 mục 1, `main` `a354c18`)*
- Bài toán: thông tin hạn chế + đua thời gian với đạo tặc.
- Địa hình: ngõ hẹp 1–2 ô, mái nhà (độ cao), miếu.
- Bất đối xứng: địch ẩn trong sương; ta có nguồn sáng hạn chế.
- Địch: Ma trơi (đèn giả), lính Viện, 2 đạo tặc chạy tới 3 rương, Ngạ quỷ ít.
- Thắng: hạ chỉ huy Viện; phụ: giữ rương.
- Luật: **sương mù lần đầu**, đuốc là vật phẩm.
- Hiểm họa: đèn giả của Ma trơi.
- *(Tuần 8 mục 5)* Cơ chế sẵn: đạo tặc (`vien_tac`), nút Mở rương cho Mèo (`moRuong`), viện binh từ miếu (`reinforce` + `block`). Rương nên có **vật phẩm thăng class** (Ấn Đèn / Phách tre / Vuốt Kim Quy, mục 5.3).
- *(03/12, tuần 9 mục 1–3, theo commit)* Map D `cho_ma` 12×16: 2 mái nhà cao 2 bậc lên bằng dốc (2 rương trên mái), miếu (1,4); rương: Ấn Đèn, Phách tre, Vuốt Kim Quy, Đuốc, 200 quan. Ngạ quỷ viện binh lượt 2/4/6 ở (2,4),(1,5), đứng miếu (1,4) chặn. Sư Không là NPC, chiêu mộ bằng **Nói chuyện**. Thưởng 250 quan.
- AI vs AI 100 trận (tuần 9 mục 3–4, trước sửa): ta thắng 98, thua 2 (Linh ngã); trung bình 6,9 lượt. *(03/12, sau giữ đội hình tuần 10 mục 0: ta thắng **100/100**, trung bình ~8 lượt; Đăng/Linh không ngã; Hùng Nỏ ngã 86, Mèo 75, Cuội 12; rương giữ 372/500; viện binh bị chặn ở miếu 0 đợt.)*
- Bot chạm thật: *(03/12, máy người dùng, sau tuần 9 mục 4)* **thua lượt 2** (seed 42) — Đăng bị đèn giả Ma trơi hút lên (3,9) rồi (3,4) một mình trong sương → ngã. **Lỗi AI phe ta, đã sửa ở tuần 10 mục 0** (giữ đội hình, mục 4); dữ liệu Ch.4 không đổi. Mô phỏng theo thứ tự bot (Đăng/Linh đi sau cùng), seed 1–50 + 42: 28/51 → **51/51** thắng. *(03/12, container của Claude, `BOT_CH=ch4`, seed 42: **thắng** (hạ chỉ huy) sau **4 lượt**, 129 lần chạm, 0 hụt, 0 kẹt, 0 lỗi console, 244 s.)* *(03/12, **máy người dùng**, sau tuần 10 mục 1: **thắng** (hạ chỉ huy) sau **4 lượt**, 132 lần chạm, 0 hụt, 0 kẹt, 0 lỗi console, 140 s.)*

**Ch.5 — Đầm Hồ Tinh** · Map E · Gia nhập: Lam Thủy · *(đã làm tuần 9 mục 4, `main` `78d9dce`)*
- Bài toán: **hộ tống Linh** tới tháp đèn giữa đầm.
- Địa hình: đầm lầy (chi phí 3), lối đất nổi hẹp, tháp ở trung tâm. *(Đã làm:* map `dam_ho` 12×16; đầm lầy mức 0 (bộ 3 · Nhẹ 2 · Thủy 1); **2 lối đất nổi cao 1 bậc** từ bờ nam lên **đảo tháp (6,7)**; lối bắc (6,3–5) lên **gò Hồ tinh** (rương **Ấn Đèn** (4,1)); ao nước nông / sâu kề lối đi cho Ma da kéo.*)*
- Bất đối xứng: quân ta đi chậm, quái Thủy đi nhanh. *(Ma da đi đầm chi phí 1.)*
- Địch: Hồ tinh, Ma da, lính Viện, pháp sư Viện. *(Đã làm:* Hồ tinh (giữ gò bán kính 3) · 2 pháp sư Viện (bán kính 2) · kiếm đảo (5,6) bán kính 2 · cung (7,6) bán kính 1 · kiếm (4,9) / giáo (8,10) giữ lối bán kính 1 · 3 Ma da chỉ phản ứng khi vào tầm.*)*
- Thắng: Linh đứng ở tháp 1 lượt để **thắp đèn** (hạ Hồ tinh là phụ). *(Đã làm:* `win: light`, `towers: { turns: 1, radius: "map" }`; hạ Hồ tinh **không** thắng; thưởng 300 quan.*)*
- Luật: sương nhẹ; tháp thắp xong xua sương toàn map. *(`fog: "nhe"`.)*
- Hiểm họa: Mê hoặc của Hồ tinh. *(50% khi đánh trúng; Linh đang thắp bị mê → gián đoạn.)*
- *(Tuần 8 mục 5, chốt 02/12)* Hành động **Thắp tháp** của Linh làm ở **tuần 9 cùng Ch.5**; Linh thăng **Đèn Thiêng** theo cốt truyện ở chương này (đường thăng đã khai báo `story: ch5`). *(Đã làm: Thắp ở tuần 9 mục 2; Linh thăng khi tháp đầu tiên sáng.)*
- Hội thoại mở / kết vi + en (`chapters.json` → `intro` / `outro`).
- AI vs AI 100 trận (03/12, `test_ch5.js`): ta thắng **62**, thua 38 (Đăng/Linh ngã); trung bình 7,2 lượt (4–11); quân ta ngã: Mèo 100, Cuội 82, Hùng Nỏ 50, Sư Không 34, Linh 19, Đăng 19, Lam Thủy 18, Trấn 10; Hồ tinh bị hạ 20/100; Thắp 84 lần, tháp sáng 62, gián đoạn 9 (trúng đòn); Hồ tinh gây Mê hoặc 96 lần; **sét lan trúng 0**; Triều làm ngập 9. *(Sau tuần 10 mục 0: không đổi — luật giữ đội hình không áp ở chương thắp tháp.)*
- Bot chạm thật: *(03/12, container của Claude, `BOT_CH=ch5`, seed 42: **thắng** (thắp tháp) sau **6 lượt**, 204 lần chạm, 0 hụt, 0 kẹt, 0 lỗi console, 357 s — container chậm hơn máy người dùng.)* *(03/12, **máy người dùng**, sau tuần 10 mục 1: **thắng** (thắp tháp) sau **6 lượt**, 206 lần chạm, 0 hụt, 0 kẹt, 0 lỗi console, **198 s**.)*
- **Kiểm tra:** `tools/test_ch5.js` (14 bài: dữ liệu Ch.5 + map + quân mới + i18n, Triều / Cuốn / Sương Mát / Sét Ướt, Sét Ướt lan hạ gục, Hồ tinh Mê hoặc + gián đoạn thắp, AI Hồ tinh, thắng chỉ bằng thắp tháp, tháp xua sương toàn map, Linh thăng Đèn Thiêng, lưu tạm giữ ô ngập + tiến độ tháp, tất định theo seed, AI vs AI 100 trận); `qa_mobile.js` thêm `kynang5` / `dubao5` + chạm mọi ô Ch.5. *(Tuần 10 mục 1: Ch.5 không còn là chương cuối — thắng Ch.5 thì `done = false`.)*

**Ch.6 — Rễ Mộc Tinh** · Map C (dùng lại) · Gia nhập: Sơn Nhạn · *(đã làm tuần 10 mục 1, `main` `b5aaab6`)*
- Bài toán: thắp tháp 2 trong khi rễ lan dần chia cắt đội hình.
- Địa hình: rừng cũ, nay có rễ lan; Sơn Nhạn dựng vách chặn rễ. *(Đã làm:* map C qua `chapters.json` ghi đè `terrain`: khoảng trống quanh **tháp 2 ở (5,6)** ngay dưới chân hang cũ (Mộc tinh (5,1), cao 2 bậc), **lối mòn nam** (5,9–12) từ chỗ xuất phát lên tháp (Linh tới trong 2 lượt), lối mòn Tây cũ giữ nguyên; **7 ô rễ đặt sẵn** từ hang xuống mép khoảng trống; **4 xác** ở (1,8), (5,10), (8,12), (3,5). Không sương.*)*
- Bất đối xứng: Mộc tinh đứng yên nhưng kiểm soát dần cả map. *(Rễ lan 4 ô/lượt về phía quân ta gần nhất, tối đa 45 ô.)*
- Địch: Mộc tinh, Miêu quỷ + Quỷ nhập tràng, lính Viện. *(Đã làm:* Mộc tinh (Đứng yên) · 1 Quỷ nhập tràng giữ hang bán kính 2 · 2 Miêu quỷ (1 mang Thuốc) · pháp sư Viện giữ vị trí bán kính 2 · cung trên sườn Đông bán kính 1 · kiếm (mang Nước gừng) · giáo lv3 giữ khoảng trống bán kính 2 · kiếm lv3 trên sườn Đông bán kính 2. Lính Viện ngã thành xác cho Miêu quỷ gọi dậy.*)*
- Thắng: thắp tháp 2. **Kết chương:** Vô Minh xuất hiện, phơi bày sự thật, bắt Linh. *(Đã làm:* `win: light`, `towers: { turns: 2, radius: 3 }` — **thắp 2 lượt liên tiếp**; hạ Mộc tinh **không** thắng (rễ héo); thưởng 350 quan. Hội thoại kết vi + en: Vô Minh nói về hồn lửa, bắt Linh, Sơn Nhạn chỉ đường tới chợ ma đêm rằm tháng Bảy (nối Ch.7). Ghi mốc **`ch6:linh_bi_bat`** vào chiến dịch (`story`) để Ch.7 dùng. Hết Ch.6 màn kết quả báo **"Còn tiếp: Ch.7 (đang làm)"** (`more: "ch7"`).*)*
- Luật: mối kình địch Sơn Nhạn – Lam Thủy bắt đầu. *(Hiện chỉ có trong hội thoại mở; chưa có cơ chế.)*
- Hiểm họa: **rễ lan mỗi lượt** (Trói). *(Chạy thật: mục 2.7, 8; Chặt rễ mục 2.1.)*
- AI vs AI 100 trận (03/12, `test_ch6.js`): ta thắng **86**, thua 14 (Linh ngã); trung bình **6,6 lượt** (2–16); quân ta ngã: Mèo 85, Cuội 38, Hùng Nỏ 36, Linh 14, Sư Không 14, Lam Thủy 6, Sơn Nhạn 5; **Mộc tinh bị hạ 1/100**; Thắp 179 lần, tháp sáng 86, gián đoạn 5; **rễ quấn 866 lần**, **Chặt rễ 749 lần / 1 816 ô**, rễ nhiều nhất 23 ô; **xác dậy 215**; vách / đá lở dựng 61.
- Bot chạm thật: *(03/12, container của Claude, `BOT_CH=ch6`, seed 42: thắng sau 5 lượt, 187 lần chạm, 543 s.)* *(03/12, **máy người dùng**, `BOT_CH=ch6`, seed 42: **thắng** (thắp tháp 2) sau **5 lượt**, 187 lần chạm, 0 hụt, 0 kẹt, 0 lệch nhịp, 0 lỗi console, **239 s**.)*
- **Kiểm tra:** `tools/test_ch6.js` (18 bài: dữ liệu Ch.6 + map ghi đè (map C gốc không đổi) + quân mới + i18n, Dựng Vách / Nâng Đất / Thạch Giáp / Đá Lở, rễ lan tất định + Trói + miễn quấn + vách chặn rễ, giới hạn rễ / quân bay / `noStatus` / Chặt rễ / Hỏa đốt rễ / rễ héo, Tịnh Tâm giải Trói, xác + Quỷ nhập tràng dậy, AI Miêu quỷ đi qua xác, AI phe ta tránh / chặt rễ / Dựng Vách, Play nút Chặt rễ + rễ lan cuối lượt địch, Play Miêu quỷ gọi xác, thắng chỉ bằng thắp tháp + mốc + còn tiếp, lưu tạm, tất định, AI vs AI 100 trận); `qa_mobile.js` thêm `kynang6` / `chatre6` + chạm mọi ô Ch.6; ảnh `media/tuan10-*.jpg`.

**Ch.7 — Đêm Rằm Tháng Bảy** · Map D (dùng lại, đêm) · mẫu "Battle Before Dawn" · *(đã làm tuần 10 mục 2, `main` `6c25b18`)*
- Bài toán: chia **3 mũi** trong bóng tối: cứu Linh, bảo vệ dân, chặn đạo tặc.
- Địa hình: chợ ma cũ, cổng âm mở ở 3 miếu.
- Bất đối xứng: địch đông vô hạn qua viện binh; ta không thể co cụm.
- Địch: Ngạ quỷ (viện binh mỗi lượt), Đầu bay, pháp sư Viện tầm xa, đạo tặc.
- Thắng: giải cứu Linh trong 12 lượt; phụ: giữ làng/rương.
- Luật: **tối hoàn toàn**; đứng lên miếu để chặn viện binh (`reinforce` với `every: 1` + `block` = ô miếu, tuần 8 mục 5). **Vùng Chết** (tùy chọn thiết kế).
- Hiểm họa: viện binh, pháp sư tầm xa vô hình.
- *(Tuần 10 mục 1)* Đầu vào từ Ch.6: mốc `ch6:linh_bi_bat` (Linh không có trong đội lúc vào chương).
- *(Tuần 10 mục 2, theo commit `6c25b18`)* Map D ghi đè: 3 miếu = 3 cổng âm (1,4), (9,1), (11,6), mỗi cổng 1 Ngạ quỷ mỗi lượt (đứng miếu chặn), cổng Bắc thêm Đầu bay mỗi 4 lượt; `fog: "toi"`, bảng màu `ram_thang_bay`, ánh tím cổng âm (`lights` kind `am`); Linh bị giữ (NPC `held`) ở quảng trường Bắc, 2 lính canh → **Giải cứu** (`recruit` rescue, `win: rescue`); thua quá 12 lượt; 2 đạo tặc, 4 rương; thưởng 400 quan; mốc `linh_duoc_cuu`. Quân mới: **Đầu bay** (Ma, Bay, hút máu 50%, đi xuyên), **pháp sư Viện tầm xa** (`vien_phap_xa`, lửa tầm 2–3, +2 tầm nhìn trong tối). Sửa `rout` chờ hết viện binh; AI phe ta chặn miếu + đuổi đạo tặc. `tools/test_ch7.js` (17 bài). *(04/12, AI vs AI kèm test, đo lại khi làm 8a: lượt giải cứu trung bình 6,0 (4–9); viện binh 1 175, bị chặn ở miếu 382 đợt; rương giữ 304/400.)* *(Chi tiết đầy đủ của Ch.7 chưa được ghi ở GDD từ chat trước.)*

**Ch.8 — Đêm Trung Thu** · Map A (dùng lại, ngập; lớp quân/roster riêng trong `chapters.json`) · chương nhiều hiệp · *(hiệp 1: tuần 10 mục 3a, `main` `2495b42`; hiệp 2: mục 3b-1, `main` `2e49cdf`; hình + kết game: mục 3b-2, `main` `ec1cad5` — **đã làm đủ**)*
- Bài toán: hai hiệp liên tiếp, không đổi đồ giữa hiệp.
- Địa hình: làng chài, thủy triều nhấn chìm ô thấp theo lượt; đất cao là chỗ an toàn. *(Đã làm:* map A ghi đè qua `chapters.json` (mục 9.1): **lạch nước sâu cột 9** từ biển xuống giữa làng, **cầu tre (9,6), (9,10)** (cho Thuồng luồng hiệp 2), **đồi giữa làng** (3–7, 8–10) cao 1, **đỉnh (4–6, 9) cao 2** (chỗ tháp cuối hiệp 2), **thềm Nam** (hàng 13–15) cao 1 = chỗ xuất phát. Biome `trung_thu`, `fog: "nhe"`.*)*
- Bất đối xứng: đèn lồng của dân (số lượng theo thành tích cả game) trợ giúp ta. *(Đã làm: mục 9 — 10 vị trí `at`: (5,14) soi · (4,10) +Sức · (7,10) +Thủ · (4,6) soi · (8,12) +Sức · (2,12) +Thủ · (7,6) soi · (0,10) soi · (10,10) +Thủ · (5,9) +Sức.)*
- Địch: Hiệp 1 Vô Minh + Đăng Sư Viện · Hiệp 2 Ngư tinh + Thuồng luồng. *(Hiệp 1 đã làm:* **Vô Minh** (boss, đê bến cá (5,3), giữ vị trí bán kính 2) · **2 Hộ Đăng** (mục 7; (4,4) bán kính 2, (7,8) bán kính 3) · cung lv6 trên bến (6,2) bán kính 1 · y sư lv6 (6,3) · pháp sư tầm xa lv6 (11,4) · kiếm lv6 (4,6, mang Thuốc) · giáo lv6 (8,6) · cung lv6 (10,6) bán kính 2 · pháp sư lv6 (2,7) bán kính 2. Quân ta: cả 9 người, Linh ở hàng sau (4,15).*)*
- Thắng: Linh thắp tháp cuối bằng lửa của cộng đồng. *(Hiệp 1:* `win: boss` Vô Minh → thưởng 300 quan; màn kết quả "Còn tiếp: Ch.8 · Hiệp 2" (`more: "ch8_2"`, tạm). Hội thoại mở 6 câu (Cuội kể chuyện đánh cược với Ngư tinh — "chuyện phét" sẽ hóa thật) và kết hiệp 1 4 câu (Vô Minh: giữ lửa để trấn thứ dưới biển; đầu cá khổng lồ trồi lên), vi + en.*)*
- Luật: đèn lồng = buff / xua sương. *(Đã làm, mục 9.)*
- Hiểm họa: **thủy triều theo lượt**. *(Đã làm, mục 2.8:* `cycle [0, 1, 2, 3, 2, 1]` (khô → lên dần tới 3 → rút), `mask` 1 = bãi ven biển (hàng 3–5), 2 = đồng giữa làng (hàng 6–7) + bờ lạch, 3 = sát đồi (hàng 8–12); đường đê `=`, cầu, nhà, đồi, thềm không ngập → **lúc triều cao nhất, đường đê là lối khô duy nhất** lên bắc.*)*
- AI vs AI 100 trận hiệp 1 (04/12, `test_ch8.js`): ta thắng **79**, thua 15 (Đăng/Linh ngã), hòa 6 (quá 30 lượt); trung bình **10,6 lượt** (5–30); quân ta ngã: Hùng Nỏ 99, Mèo 86, Lam Thủy 76, Sư Không 76, Cuội 55, Sơn Nhạn 53, Trấn 23, Đăng 11, **Linh 4**; Vô Minh bị hạ 79, Hộ Đăng 192/200; **nước cuốn (đẩy) 31 lần, Ướt do triều 157, buff đèn 1 289**. *(Lần chỉnh: lính lv8 + Hộ Đăng lv9 → ta thắng 26; lv6 / lv7 → 39 (Linh ngã 58); Linh ra hàng sau → 79.)*
- **Kiểm tra:** `tools/test_ch8.js` (13 bài: dữ liệu Ch.8 + map ghi đè (map A gốc không đổi) + `validateTide` + i18n, map (lạch, cầu, đồi, đường đê không ngập, đi được lúc triều cao), mức nước theo lượt + nông / sâu / trả gốc, báo trước khớp ô đổi, luật quân (Ướt, đẩy lên ô khô gần nhất + hòa → ô cao hơn, bay / Thủy miễn, `noStatus`), quái nước mắc cạn + Triều / vách / lửa trên ô triều, đèn lồng theo `Save.lanterns` (0 / 4 / tối đa 10), buff đèn, thắng hiệp 1 + còn tiếp, lưu tạm, AI né nước lên + Play nhãn "Nước cuốn!", tất định, AI vs AI 100 trận); `qa_mobile.js` thêm `intro8` / `trieu8` + chạm mọi ô Ch.8 (**85/85** vi + en, 0 lỗi console); ảnh `media/tuan10-ch8-*.jpg`. *(Bot Ch.8 đã làm ở 3b-2, dưới đây. `more: "ch8_2"` ở trên là bản tạm, đã bỏ ở 3b-1.)*
- `index.html` 1 803 796 → **1 842 649 byte** (+39 KB, +2,2%).
- **Hiệp 2 (mục 3b-1):** `rounds = [r1, r2]` (mục 5.4). **Ngư tinh (9,8)** trồi lên giữa lạch · **Thuồng luồng (9,4)** lạch Bắc · 2 Ma da lv10 Lao vào (biển Bắc (10,3), lạch Nam (9,12)). `bridges: [[9,6],[9,10]]` (bến tàu không sập).
  - Thắng hiệp 2 = **Linh thắp tháp cuối (5,9)** trên đỉnh đồi (ô `T` có từ đầu chương): `towers { turns: 4, radius: "map", lanternStep: 3, cutscene: "thap_cuoi" }` → 4 lượt liên tiếp, cứ 3 đèn lồng bớt 1 lượt, tối thiểu 1 (0–2 đèn: 4 · 3–5: 3 · 6–8: 2 · ≥ 9: 1). **Hạ Ngư tinh không thắng** (chỉ hết triều cường); hạ hết địch cũng không thắng.
  - Thắng hiệp 2 = thắng Ch.8 = **hết chiến dịch** (`done = true`). Thưởng: hiệp 1 300 + hiệp 2 **500** quan. Outro hiệp 2 (6 câu, vi + en): tháp sáng, Linh "không phải cháy một mình", Đăng "không đứa trẻ nào phải bị đốt", Ngư tinh trả mẻ cá — **chuyện phét của Cuội hóa ra là thật**.
  - AI vs AI 100 trận cả 2 hiệp (04/12, `test_ch8.js`, giới hạn 40 lượt): ta thắng **66**, thua 32 (hiệp 1: 26 · hiệp 2: 6), hòa 2; qua hiệp 1: 72 (trước khi có ô tháp trên đồi: 79); lượt hạ Vô Minh TB 8,3 (5–14); hiệp 2 TB **4,9 lượt** (3–8); cả chương TB 13,2 (8–20). Hiệp 2: cầu sập 118, báo sập 134, hất khỏi cầu 6; triều cường 64; tháp sáng 66, thắp bị ngắt 19; Ngư tinh bị hạ 0, Thuồng luồng 12; Ma da 3. *(Lần chỉnh: Ngư tinh ở biển Bắc, Sóng dữ tầm 1–2 → thua hiệp 2 chỉ 1/72, thắp không bị ngắt → đổi vào giữa lạch + tầm 1–3.)*
- **Cutscene kết `ruoc_den`** (3b-2, ~20 s): dân rước đèn ông sao từ bến cá + thềm Nam lên vây tháp (số đèn = 4 + 2 × đèn lồng của dân, 6–24) → Linh "Chú Đăng, nhìn kìa. Họ mang lửa đến." → mỗi đèn gửi một đốm lửa lên đỉnh tháp → tháp bùng sáng → Cuội "Đêm nay làng mình có đèn đến sáng. Lần này tôi nói thật đấy." → Đăng "Về thôi, con." → Đăng và Linh đi về → đốm lửa bay lên + lời kể "Từ đêm ấy, đèn trên đồi không tắt nữa, và trẻ con trong làng cứ thế lớn lên." (vi + en). Nháp kịch bản do ChatGPT (tài khoản người dùng) viết theo đề bài của Claude, Claude chỉnh xưng hô + zoom.
- **Kiểm tra (3b):** `tools/test_ch8.js` **22 bài** (thêm 9: chuyển hiệp, Thuồng luồng chỉ bơi nước sâu gốc, sập cầu, AI `pha_cau`, triều cường, tháp cuối theo đèn, kết chiến dịch, lưu tạm giữa hiệp 2, Play nhãn; `CH8_ONLY=<chuỗi>` chạy riêng một bài) · `tools/test_cut.js` 6 bài · mọi `test_*.js` (31 file) qua · **bot `BOT_CH=ch8`** (container, seed 42): hiệp 1 thắng lượt 15, hiệp 2 thắng (thắp tháp) lượt 22, cutscene + Bỏ qua + màn Hết chiến dịch; 400 chạm, 0 hụt, 0 kẹt, 0 lệch nhịp, 0 lỗi console, 509 s · `qa_mobile.js` thêm `hiep2` · `chuyenhiep` · `cutscene` · `hetchiendich`: **97/97** vi + en, 0 lỗi console · ảnh `media/tuan10-ch8-{boss,cau-gay,cutscene,het-chien-dich}.jpg`.

### 9.3 Nghỉ chân — hoạt cảnh giữa chương (chốt 02/12; khung làm ở tuần 10 mục 4, `main` `f73650a`)
Giữa các trận căng thẳng có một màn **Nghỉ chân** (học cơ chế màn Base của FE; tên, nội dung tự làm): *Kết quả → Chương sau → **Nghỉ chân** → Màn chương*. Hai loại:
- **Lửa trại** (nghỉ ngơi, cảm xúc): cảnh **3D** nhỏ, không có lưới ô — đội ngồi quanh lửa, đom đóm trên ruộng lúa / ruộng mía / bến sông; dựng lại từ shader lửa trại + đom đóm (tham khảo tuần 7), cây sinh bằng code (thêm **ruộng lúa**, việc còn mở mục 12). Có: **Trò chuyện bên lửa** (chọn 1–2 đoạn giữa các cặp — nền cho Support), **chuyện phét của Cuội** (mỗi lần một chuyện, nhịp ở mục 9), xem đội, sắp túi đồ, **thăng class**.
- **Chợ / Làng** (mua bán, văn hóa): cửa hàng (mục 5.5), **Sổ tay dân gian** (thẻ quái / lễ hội / phong tục mở khi gặp, vài dòng nguồn gốc dân gian — phục vụ cả thị trường quốc tế), trò chuyện với dân; làng đã cứu nhớ ơn (mục 9). Có thể có hội thoại cải trang vì Đăng Viện truy đuổi (chỉ chữ, không thêm cơ chế).
- **Cutscene (hoạt cảnh diễn):** mỗi lần nghỉ chân mở bằng một cutscene ngắn (camera lướt, nhân vật đi / ngồi / quay mặt, câu thoại) và dùng cùng hệ thống cho **khoảnh khắc cốt truyện lớn**: Linh thắp tháp (Ch.5), Vô Minh bắt Linh (kết Ch.6), rước đèn kết game (Ch.8). Kịch bản là **dữ liệu** (danh sách bước `{ t, cam, who, act, line }`), phát bằng **GSAP Timeline theo đồng hồ của game** như trận đánh (mục 1) → tua / **Bỏ qua** được, `record.js` khớp từng khung. Không có logic trận trong cutscene. *(Tuần 9 mục 2: đã có móc `P.cut` cho khoảnh khắc tháp sáng — chạm để bỏ qua.)* *(Tuần 10 mục 1: kết Ch.6 hiện là hội thoại kết thường, chưa có cutscene.)* *(Tuần 10 mục 3b-2: **hệ thống cutscene đã làm** — dữ liệu ở file riêng `data/cutscenes.json` theo id (`dur`, `pose`, `procession`, `steps [{ t, cam: [cột, hàng, zoom], who, act, line }]`; `act`: `procession` · `sparks` · `flare` · `rise` · `walk:x,y` · `face:x,y`; câu ở i18n `cut.<id>.<line>`; `Save.validateCutscenes`); trình phát `src/58-cut.js`: GSAP Timeline dừng sẵn tua theo `G.cs.t`, nút Bỏ qua (Esc / Enter), dải tối + hộp thoại (who null = lời kể), không ghi trạng thái trận, không RNG.)*
- **Thăng class ở cả hai nơi** (chốt 02/12): màn chương (đã có) **và** màn Nghỉ chân; cùng một luồng (`Save.promote`, mục 5.3).

**Dữ liệu `data/nghi_chan.json`** (theo bản đã làm): `talkMax`; `scenes` (cảnh: `map`, `fire` hoặc `center`, `sit` = chỗ ngồi theo mẫu, `villagers`); `cards` (thẻ Sổ tay: `kind` = `quai` · `le` · `tuc` · `tich`, `tpl` nếu là quái); `rests` = `{ id, after, kind: lua_trai | cho | lang, scene, cutscene, talks: [{ id, who: [2 mẫu], need?, lines ≤ 6 }], tale: { lines } | null, lore: [id thẻ], shop: id | null, away?: [mẫu vắng] }`; *(06/12, tuần 12)* `loreInfo` (Gặp ở / Nguồn / Liên quan, mục dưới). Chữ ở i18n `nghi.<id>.title` / `.talk.<cuộc>.<i>` / `.tale.<i>`, `lore.<thẻ>.title` / `.text` / `.body`, `lore.src.<nguồn>`, `cut.<id>.<i>`; mỗi câu ≤ 140 ký tự. Kiểm tra `Save.validateRests`. **Phiếu mỗi lần nghỉ chân** (như phiếu chương 9.2): mục đích cảm xúc · ai có mặt · cutscene mở · 2–3 đoạn trò chuyện · 1 chuyện phét · thẻ văn hóa · hàng bán.

**Đã làm (tuần 10 mục 4, 04/12; mã `src/39-save.js`, `58-cut.js`, `59-nghi.js`, `73-hud-nghi.js`, `89-nghi.js`)** — **chữ và cảnh đều là bản tạm**:
- **7 lần nghỉ sau Ch.1–7** (không có sau Ch.8). Mở bằng cutscene 7,2 s, 2 câu (Bỏ qua được); câu của người đã mất / vắng bị bỏ.
- **Màn chính của lần nghỉ:** Trò chuyện · Cửa hàng (Chợ / Làng) · Sổ tay · Xem đội · Túi đồ · Thăng class (khi có người đủ điều kiện) · **Lên đường**; dấu • khi có cuộc / thẻ mới. Nút ở vùng ngón cái, danh sách dài chia trang, màn ngang 2 cột.
- **Trò chuyện:** mỗi lần nghe tối đa **2 cuộc** (`talkMax`), nghe lại cuộc cũ được; **chuyện phét của Cuội tính riêng** (cần Cuội; Ch.1 không có). Thiếu người cần có (mất ở Classic / vắng) thì cuộc đó không hiện.
- **Sổ tay dân gian:** 13 thẻ, mở cộng dồn theo các lần nghỉ đã qua; đọc thì đánh dấu.
- **Sau Ch.6:** Linh vắng (`away`), chỗ ngồi bỏ trống, không mua bán.
- **Cảnh tạm** dựng trên bàn cờ có sẵn (`bai_rung` = map C: sau Ch.1, 3, 6 · `ben_cho` = map B: Ch.2 · `san_chua` = map A: Ch.4, 7 · `bo_dam` = map E: Ch.5): đội còn sống ngồi đúng chỗ, dân làng, đống lửa bằng sprite + 1 đèn điểm; Làng treo đèn lồng của dân (tối đa 14). Không địch, không luật, không thêm draw call.
- **Khoảnh khắc thắp tháp đã chuyển sang hệ cutscene:** `data/cutscenes.json` → `thap` (5 s) · `thap_cuoi` (6,5 s), `rel: true` = camera lệch so với ô tháp, đồng hồ là `P.cut.t`, thời lượng đọc từ `dur`; Bỏ qua = `Play.skipCut`; không đổi gì trong trận.
- **Công cụ & kiểm tra:** `#nghi=chN`; `tools/test_nghi_chan.js` **12 bài** (chạy lại 04/12 ở tuần 11 mục 0: đạt; `test_cut.js` 6/6); `qa_mobile.js` thêm 14 trạng thái `nghi*` (`QA_ONLY` chạy riêng); bot xử lý màn Nghỉ chân (`BOT_CHAPTERS` đặt số chương; chạy `BOT_CH` một chương thì không đi tiếp vào Nghỉ chân). Ảnh `media/tuan10-nghi-*.jpg`, `media/tuan10-thap-sang.jpg`. *Chưa có số liệu `qa_mobile` / bot / toàn bộ test của mục 4 trong GDD.*

| Sau | Tên | Trò chuyện | Thẻ Sổ tay (tuần 11 mục 4: 29 thẻ) | Cửa hàng |
|---|---|---|---|---|
| Ch.1 | Đêm bên ruộng lúa | Đăng–Trấn, Đăng–Linh | Đèn lồng, Con Rồng cháu Tiên, Lúa nước | — |
| Ch.2 | Chợ ven sông | Đăng–Cuội, Đăng–dân + chuyện phét | Ma da, Chú Cuội, Hát xẩm, Chợ phiên | `cho_ven_song` |
| Ch.3 | Lửa trại bãi mía | Đăng–Hùng Nỏ, Linh–Trấn + chuyện phét | Ma trành, Hùm tinh, Ma đè, Nỏ thần | — |
| Ch.4 | Chùa làng của Sư Không | Đăng–Mèo, Đăng–Sư Không + chuyện phét | Ma trơi, Ngạ quỷ, Chùa làng | `cho_chua_lang` |
| Ch.5 | Đêm sau tháp đầu tiên | Đăng–Linh, Lam Thủy–Cuội + chuyện phét | Hồ tinh, Trấn yểm | — |
| Ch.6 | Đống lửa thiếu một người | Đăng–Trấn, Đăng–Sơn Nhạn + chuyện phét | Mộc tinh, Quỷ nhập tràng, Miêu quỷ, Sơn Tinh – Thủy Tinh, Cây đa đầu làng | — |
| Ch.7 | Làm đèn Trung Thu | Đăng–Linh, Đăng–dân + chuyện phét | Rằm tháng Bảy, Tết Trung Thu, Đèn ông sao, Chị Hằng, Múa lân, Đầu bay, Ngư tinh, Thuồng luồng | `lang_trung_thu` |

**Chữ chính thức (tuần 11 mục 4, chốt 06/12, PR #6)** — chỉ sửa `data/i18n`, `data/nghi_chan.json`, `data/cutscenes.json` (+1 dòng mong đợi trong `tools/test_nghi_chan.js`), không đụng `src/`:
- **Hội thoại:** 14 cuộc trò chuyện (≤ 6 câu), 6 chuyện của Cuội (Ch.1 không có), 14 câu cảnh mở; mỗi câu ≤ 140 ký tự; en không dài hơn vi quá 60%. Giọng: u ám nhưng ấm, Đăng cộc, Cuội hài; câu thoại nhắc đúng tên thẻ Sổ tay (cây đa, Sơn Tinh – Thủy Tinh, cúng cô hồn…). Xưng hô Linh – Đăng: mục 7; mạch chuyện phét: mục 9.
- **Sổ tay dân gian 13 → 29 thẻ** (≤ 220 ký tự, loại Quái / Lễ hội / Phong tục / Tích xưa): viết lại 13 thẻ cũ (**sửa sự thật thẻ Mộc tinh**: theo Lĩnh Nam chích quái, Kinh Dương Vương trấn trước, đời Đinh Du Văn Mâu chém hẳn — không phải Lạc Long Quân) + 16 thẻ mới (bảng dưới). Nguồn dân gian rõ (Lĩnh Nam chích quái, thành ngữ, tục lệ); chỗ chỉ là lời đồn ghi "dân gian tin…". Hồ Tây gộp vào thẻ Hồ tinh. Thẻ Ngư tinh, Thuồng luồng mở ở lần nghỉ sau Ch.7 (dân làng chài kể, gối đầu Ch.8).
- **Kiểm tra:** 33/33 file `test_*.js` · `i18n_audit` 0 thiếu, 0 lệch · `QA_ONLY=^nghi qa_mobile` vi 42/42, en 42/42, 0 lỗi console · `index.html` 1 996 888 → **2 019 488 byte** (+22,6 KB).
- **Hạn chế đã biết:** chuyện phét sau Ch.3 / Ch.4 có câu của Hùng Nỏ / Sư Không → ở Classic người đó đã mất mà câu vẫn hiện (có từ trước); thẻ chỉ mở và chỉ đọc được ở màn Nghỉ chân.

**Kế hoạch Sổ tay tuần 12 (chốt 06/12, cần sửa `src/`):**
- **Kỷ vật:** hạ một loại quái **lần đầu** → rơi kỷ vật, mở thẻ của quái đó ngay trong trận (nhãn "Kỷ vật: X · Sổ tay mới"); chắc chắn rơi, **không gọi RNG**; không vào túi, không chiếm chỗ, không bán. Chưa hạ (vd Mộc tinh) thì thẻ vẫn mở ở lần nghỉ sau chương đó. Kỷ vật (tên tạm): Ma da — Lọn rong quấn tóc · Ma trành — Sợi thừng mục · Hùm tinh — Nanh hổ (bùa trẻ con, tục thật) · Ma đè — Gối mây cũ · Ma trơi — Đốm lân tinh · Ngạ quỷ — Đồng tiền cúng · Hồ tinh — Sợi lông cáo trắng · Mộc tinh — Hạt chiên đàn · Miêu quỷ — Chuông cổ mèo · Quỷ nhập tràng — Mảnh vải liệm · Đầu bay — Chiếc khăn vấn · Ngư tinh — Vảy cá ánh đồng · Thuồng luồng — Mẩu sừng ngắn. Thẻ lễ / tục / tích mở qua rương ("sách cổ", "tranh"), hội thoại, hoặc lịch Nghỉ chân.
  - *(07/12, T12-4, PR #11 Codex, `main` `b49ec17`)* **Đã làm:** `cards.<id>.relic` (13 quái) + i18n `relic.<id>`, `relic.notice`; hạ một loại quái lần đầu → nhãn nổi "Kỷ vật: X · Sổ tay mới" (`P.sfx`), ghi vào trạng thái trận; **lưu tạm giữ kỷ vật chờ xác nhận, thắng chương mới lưu sang chiến dịch** (thua / chơi lại thì mất). Thẻ mở theo lịch Nghỉ chân vẫn như cũ. Không RNG. `tools/test_ky_vat.js`; `qa_mobile ^nghi` vi / en 42/42. `index.html` +5 KB. Chưa có: hình kỷ vật, dòng đỏ trên thẻ (cùng HUD thẻ có hình).
- **Thẻ có hình** (bố cục màn dọc: hình 40% trên · tên lớn · tên en · dòng đỏ nghiêng = kỷ vật / lần nghỉ mở thẻ · đoạn chữ · bảng **Gặp ở / Nguồn / Liên quan** (chạm sang thẻ khác) · nút thẻ trước / sau): **quái** = chân dung bằng chính mô hình 3D trong game, vẽ nét mực trên nền giấy dó, xoay chậm; **lễ / tục / tích** = **tranh khắc gỗ Henri Oger, *Technique du peuple annamite* (bản in 1908–1911, phạm vi công cộng)**, đen trắng ~300 px, ~15–25 KB/tranh → **chấp nhận +250–400 KB**; chỉ lấy bản quét bản in gốc (vd Wikimedia Commons ghi rõ public domain), **không** quét từ bản in lại EFEO 2009; ghi nguồn + giấy phép từng ảnh ở README.
- **Chữ thẻ dài:** khóa mới `lore.<id>.body` ~500–700 ký tự (câu dân gian kèm nguồn · truyện kể / tín ngưỡng · ngày nay); `.text` ≤ 220 giữ làm tóm tắt. Viết ở **chat riêng (Opus)** trước khi làm HUD.
  - *(06/12, đợt 1/3, PR #15)* **Đã viết 10/29 thẻ** (vi + en, 607–700 ký tự): Đèn lồng, Con Rồng cháu Tiên, Lúa nước, Ma da, Chú Cuội, Hát xẩm, Chợ phiên, Ma trành, Hùm tinh, Ma đè. Bảng **Gặp ở / Nguồn / Liên quan** = khóa mới **`loreInfo.<thẻ>` `{ meet, src, rel }`** trong `data/nghi_chan.json` (`meet` = id chương → `ch.<id>.title` hoặc id lần nghỉ → `nghi.<id>.title`; `src` = id nguồn → i18n **`lore.src.<id>`**, 11 nguồn dùng chung: ca dao, tục ngữ, thành ngữ, đồng dao, Lĩnh Nam chích quái, Toàn thư, truyện cổ tích, lời kể dân gian, tục lệ, UNESCO 2012, y học hiện đại; `rel` = id thẻ, chạm sang). HUD đọc `loreInfo`, bỏ khóa `_doc`; thẻ chưa có `loreInfo` thì ẩn bảng. `index.html` +18,2 KB. **Còn:** đợt 2 = Nỏ thần, Ma trơi, Ngạ quỷ, Chùa làng, Hồ tinh, Trấn yểm, Mộc tinh, Quỷ nhập tràng, Miêu quỷ, Sơn Tinh – Thủy Tinh · đợt 3 = Cây đa, Rằm tháng Bảy, Trung Thu, Đèn ông sao, Chị Hằng, Múa lân, Đầu bay, Ngư tinh, Thuồng luồng.
  - *(06/12, đợt 2/3, PR #16, nối tiếp PR #15)* **Đã viết 20/29 thẻ** — thêm 10 thẻ (vi 579–700, en 611–699 ký tự): Nỏ thần, Ma trơi, Ngạ quỷ, Chùa làng, Hồ tinh, Trấn yểm, Mộc tinh, Quỷ nhập tràng, Miêu quỷ, Sơn Tinh – Thủy Tinh; `loreInfo` thêm 10 dòng; nguồn mới **`kinh_vu_lan`** (Kinh Vu Lan Bồn) · **`khoa_hoc`** (Khoa học) → 13 nguồn. Chỗ chỉ là lời đồn ghi rõ (Cao Biền yểm long mạch = lời kể; "bùa yểm" = lời đồn; ma trơi phốt-phin = giả thuyết). `index.html` +17,2 KB. **Còn:** đợt 3 = Cây đa, Rằm tháng Bảy, Trung Thu, Đèn ông sao, Chị Hằng, Múa lân, Đầu bay, Ngư tinh, Thuồng luồng.
  - *(06/12, đợt 3/3, PR #17, nối tiếp PR #16)* **Xong 29/29 thẻ** — thêm 9 thẻ (vi 603–648, en 587–678 ký tự): Cây đa, Rằm tháng Bảy, Trung Thu, Đèn ông sao, Chị Hằng, Múa lân, Đầu bay, Ngư tinh, Thuồng luồng; `loreInfo` thêm 9 dòng → **mọi thẻ có `loreInfo`**; nguồn mới **`than_thoai_th`** (Thần thoại Trung Hoa, cho thẻ Chị Hằng) → 14 nguồn. Chỗ chỉ là lời đồn ghi rõ (đuôi Ngư tinh thành đảo Bạch Long Vĩ; "thuồng luồng đòi người"; năm cánh đèn ông sao = ngũ hành). Thẻ Đầu bay (ma lai) ghi rõ niềm tin này từng gây xua đuổi người vô tội, nay được vận động bỏ. `index.html` +14,6 KB. Gộp theo thứ tự PR #15 → #16 → #17.
- Mở Sổ tay **từ màn chính**, mục sưu tầm "Đã mở N/29".

**Phác nội dung ban đầu** (đích cho cảnh 3D và chữ chính thức, tuần 11):

| Sau | Loại | Cảnh / nội dung (phác) |
|---|---|---|
| Ch.1 | Lửa trại | Đồng lúa đêm đầu chạy trốn; đom đóm tụ quanh Linh (gợi hồn lửa); Trấn – Đăng nói về Đăng Viện |
| Ch.2 | Chợ | Phiên chợ ven sông: mua bán lần đầu; thẻ Ma da; chuyện phét đầu tiên của Cuội |
| Ch.3 | Lửa trại | Ruộng mía; Hùng Nỏ kể nỏ thần; thẻ Ma trành, Hùm tinh |
| Ch.4 | Chợ | Chùa làng của Sư Không; Mèo bán đồ "nhặt được" |
| Ch.5 | Lửa trại | Đêm sau khi thắp tháp đầu tiên; Linh hiểu cái giá của ánh sáng |
| Ch.6 | Lửa trại buồn | Linh bị bắt, chỗ của Linh bỏ trống; không mua bán |
| Ch.7 | Làng | Cùng dân làm đèn lồng Trung Thu; đèn lồng giữ được hiện thành vật thật |

**Dự phòng hạn mức:** cutscene rút còn hội thoại trên cảnh 3D tĩnh (camera đứng) → nếu vẫn thiếu thì Nghỉ chân thành bảng 2D (ảnh nền + UI).

---

## 10. Lộ trình 12 tuần (gói Pro, ~4–5 phiên game/tuần)

| Tuần | Việc | Đầu ra |
|---|---|---|
| 0 | GDD (tài liệu này), lập Project | ✅ |
| 1 | Fork Cinderwatch, gỡ tower defense, dựng khung, định dạng JSON | Khung chạy được |
| 2 | Lưới ô, địa hình 3 biến, độ cao, tìm đường, lượt chơi | Đi lại trên map |
| 3 | Chiến đấu FE + khắc chế + bảng dự báo + khung kỹ năng | Đánh nhau được |
| 4 | AI chấm điểm + hành vi; test AI vs AI | Địch biết đánh |
| 5 | Lên cấp ✅, lưu game ✅, đủ class/nhân vật/quái Ch.1–3 ✅, khung chương + Ch.1 ✅, Ch.2–3 ✅ | ✅ |
| 6 | **Đầu tuần: thêm GSAP ✅** (commit riêng; di chuyển đơn vị + chuỗi trận đánh bằng Timeline; nút tua lượt địch x1/x2/x4/Bỏ qua) · **hit-stop + rung camera** khi chí mạng/hạ gục ✅ (mục 1.1; kèm bảng **Cài đặt** rung/âm thanh ✅) · sửa lỗi ✅, UX mobile ✅: **nút chính ở vùng ngón cái**, bảng dự báo không che mục tiêu (mục 1.1) · GitHub Pages ✅ (bật 29/11, nguồn `main` / root) · checklist mobile/hiệu năng/bot chơi thử ✅ (rút từ `threejs-game-skills`; `perf_probe` chưa chạy) · **rà soát độc lập** ✅ (29/11, 1 lần, không lỗi nghiêm trọng; đã sửa 5 điểm) | **Bản 0.1 ✅** (29/11: `main` `a75f0f3`, tag + Release `v0.1`) |
| 7 | Hình ảnh: đèn, hiệu ứng, camera; **dựng nhân vật theo nguyên tắc tạo hình (mục 7): module tạo hình theo nhóm người/ma/yêu thú ✅** (mục 1, 29/11, `main` `1b5d91d`) · **hiệu ứng hình ảnh 4 kỹ năng của Đăng** ✅ (mục 2, `main` `c0c104a`; logic đã có) · tham khảo shader lửa/đom đóm/nước (`interactive-low-poly-environment`) và rừng instancing (`PolyworldJs`) · **bảng màu ban ngày** ✅ (mục 3, 29/11, `main` `5dad0db`; Ch.1–3, mục 9.1) · **cây cối/đồ vật đặc thù Việt – nhiệt đới** ✅ (mục 3: dừa, chuối, tre, mía, bèo, cổ thụ; mục 9.1) · quyết định có dùng asset pack (icon) không | |
| 8 | **Trạng thái ✅** (mục 1, 02/12, `main` `ecd6471`: `data/status.json`, `src/35-status.js`, vào dự báo/trận/lượt/AI/lưu tạm, icon + nhãn; mục 2.7) · **kỹ năng + môi trường chạy thật ✅** (mục 2, 02/12, `main` `370b4e6`: đẩy, Soi, đốt rừng, Hát Xẩm) · **cơ chế quái Ch.1–3 ✅** (mục 3, 02/12, `main` `0c15024`: Ma da kéo + ẩn nước, trành tiếp sức Hùm tinh, Ma đè Ngủ; AI hai phe; hình; mục 8) · **sương & ánh sáng ✅** (mục 4, 02/12, `main` `5ed5fa5`; mục 3.3) · **đạo tặc ✅ · viện binh ✅ · thăng class ✅** (mục 5, 02/12, `main` `ddfe313`; mục 4, 5.3, 5.4, 8) · hiểm họa theo chương (thủy triều, rễ lan…) chuyển sang tuần 9–10 cùng chương · Thắp tháp → tuần 9 (Ch.5) | **✅ Đóng 02/12** (`main` `ddfe313`) |
| 9 | **Ch.4 Chợ Ma ✅** (mục 1, 03/12, `main` `a354c18`: map D `cho_ma`, Mèo mở rương, Sư Không chiêu mộ bằng Nói chuyện + Tịnh Tâm / Tụng Kinh / Trừ Tà, Ngạ quỷ viện binh từ miếu, chỉ huy Viện, rương trên mái) · **Thắp tháp + Linh thăng Đèn Thiêng ✅** (mục 2, `main` `cb2d8ad`: hành động Thắp, điều kiện thắng `light`, AI ngắt tháp / hộ tống, móc khoảnh khắc `P.cut`) · **Vật phẩm + quan tiền + cửa hàng (dữ liệu, luồng mua bán) + rơi đồ ✅** (mục 3, `main` `5bcaf28`; mục 5.5) · **Ch.5 Đầm Hồ Tinh ✅** (mục 4, `main` `78d9dce`: map E `dam_ho`, Lam Thủy, Hồ tinh, pháp sư Viện; mục 2.8, 7, 8, 9.2; `chay_bot.cmd` chạy Ch.1→5) | **✅ Đóng 03/12** (`main` `78d9dce`) |
| 10 | **Mục 0 ✅** (03/12): cập nhật GDD 0.24 (tuần 9) · sửa AI phe ta **giữ đội hình trong sương** (bot Ch.4 thua lượt 2; mục 4, 9.2) · **Ch.6 Rễ Mộc Tinh ✅** (mục 1, 03/12, `main` `b5aaab6`: map C dùng lại + tháp 2, Sơn Nhạn, Mộc tinh rễ lan + Trói, Chặt rễ, Miêu quỷ + Quỷ nhập tràng, kết chương Vô Minh bắt Linh + "Còn tiếp"; bot Ch.1→6 trên máy người dùng thắng cả 6) · **Ch.7 Đêm Rằm Tháng Bảy ✅** (mục 2, `main` `6c25b18`) · **Ch.8 hiệp 1 ✅** (mục 3a, 04/12, `main` `2495b42`: map A đêm ngập, thủy triều theo lượt, đèn lồng của dân, Vô Minh + Hộ Đăng; mục 2.8, 9, 9.2) · **Ch.8 hiệp 2 ✅** (mục 3b-1, 04/12, `main` `2e49cdf`: chương nhiều hiệp, Ngư tinh, Thuồng luồng, tháp cuối) · **Ch.8 hình + kết game ✅** (mục 3b-2, `main` `ec1cad5`: cutscene rước đèn, màn Hết chiến dịch, bot Ch.8) · **khung Nghỉ chân + cutscene ✅** (mục 4, `main` `f73650a`: mục 9.3; cảnh và chữ tạm) | **✅ Đóng 04/12** (`main` `f73650a`) |
| 11 | **Mục 0** (04/12): gộp GDD 0.27 + đóng tuần 10 · Giả lập cân bằng (gồm **kinh tế**: giá, tiền thưởng), âm thanh · **cảnh 3D Nghỉ chân** (lửa trại, đom đóm, ruộng lúa / mía, bến sông, chợ) · **chữ chính thức các lần Nghỉ chân** · **cửa hàng riêng cho Làng** · **quyết định `index.html` +60,8 KB** (mục 4 tuần 10) ✅ chấp nhận (04/12) · thẻ việc Codex `docs/codex/tasks/T11-1…3` · **nhạc nền + tiếng nền ✅** (mục 1a, 05/12, `main` `0d10a28`; mục 1.1) · **T11-3 QA tổng ✅** (Codex, PR #2) · **T11-1 mô phỏng cân bằng 8 chương ✅** (Codex, PR #3) · **cảnh 3D Nghỉ chân ✅** (`32fec20`) · **cân bằng Ch.1–4 ✅** (mục 3a) · **cân bằng Ch.5–8 + kinh tế + cửa hàng Làng ✅** (mục 3b, `bb52855` + `6fd59fa`) · **T11-2 soát tiếng Anh ✅** (Codex, PR #4, gộp 06/12) · **chữ chính thức 7 lần Nghỉ chân + Sổ tay 29 thẻ ✅** (mục 4, 06/12, PR #6; mục 9.3) · câu nhạc Sáo trúc → chuyển tuần 12 | **✅ Đóng 06/12** (`main` `9229264`) |
| 12 | **Đã làm (06/12):** HUD xuống dòng ✅ (T12-1, PR #5) · mô phỏng đội chuẩn ✅ (T12-2, PR #7) · sửa bot Ch.8 kẹt + `pickLevels` + `tools/test_pick_tide.js` ✅ (PR #8) · camera xoay 360° + chạm thân quân ✅ (PR #9) · quy trình phiên ngắn + thẻ việc T12-3 / T12-4 / T12-5 ✅ (PR #10) · Sổ tay `.body` đợt 1 (10/29 thẻ) + `loreInfo` ✅ (PR #15) · đợt 2 (20/29) ✅ (PR #16) · đợt 3 (29/29) ✅ (PR #17) · **T12-4 Kỷ vật ✅** (Codex, PR #11) · **T12-5 `perf_probe` 8 chương ✅** (Codex, PR #12) · **AI phe ta bớt đứng chờ Ch.8 ✅** (PR #13) · **cân bằng đội chuẩn Ch.5–8 ✅** (PR #14; *07/12 gộp cả 7 PR*) · *còn:* **T12-3** cân bằng đội chuẩn Ch.1–4 (thẻ đã sửa 07/12 theo PR #13, #14 — sẵn giao Codex; cấu hình ở `tools/sim/`) · Ch.8 có đèn lên ≥ 90% · câu nhạc Sáo trúc · Hoàn thiện, màn demo AI · **chữ cutscene cốt truyện** (cùng đợt dịch; chữ Nghỉ chân đã chuyển sang tuần 11) · **Sổ tay: Kỷ vật + thẻ có hình (tranh Oger) + HUD đọc `.body` / `loreInfo`** (mục 9.3) · **rà soát độc lập** trước khi phát hành | **Bản 1.0** |

**Dự phòng khi thiếu hạn mức:** gộp còn 6 chương → bỏ Support → bỏ rẽ nhánh class.

**Quy tắc tiết kiệm hạn mức:** mỗi giai đoạn một chat mới trong Project · Sonnet cho việc thường, Opus cho kiến trúc/AI · gom yêu cầu vào một tin nhắn · đọc đúng file cần · **không dùng mô hình nhiều agent** (cố vấn + agent phụ) trên gói Pro; agent phụ chỉ dùng cho rà soát độc lập ở bản 0.1 và 1.0. *(04/12)* Mục nặng (vd Ch.8) **tách 2 chat** (8a / 8b), báo trước khi bắt đầu.

**Giữ phiên ngắn (chốt 06/12, PR #10; `docs/codex/QUY_TRINH.md` mục 7, `TASK_TEMPLATE.md` v2):** một chat = một thẻ việc = một PR, tiêu chí xong **đo được** — đạt thì dừng, việc phát sinh thành thẻ mới · chỉ đọc file ghi trong thẻ (không đọc `index.html` hay cả `src/`) · vòng sửa dùng đường nhanh `tools/qa_all.sh nhanh` hoặc `QA_ONLY='^(tên)$'`; QA đầy đủ + bot nhiều seed **chạy một lần cuối**, ưu tiên giao Codex · **không chạy song song** test / QA / bot trên máy ít CPU (làm nhau quá giờ, lỗi giả) · debug ~3 lần chưa ra nguyên nhân thì ghi giả thuyết đã loại rồi mở chat mới · không cài Spec Kit (`AGENTS.md` = constitution, GDD + thẻ việc = spec).

**Thói quen mỗi chat (thay cho "cố vấn"):** (1) trước khi làm: nêu kế hoạch ngắn; (2) lỗi lặp lại lần hai: dừng lại xem có sửa sai chỗ không; (3) trước khi báo xong: tự hỏi "bỏ sót gì?" và thêm ít nhất 1 bài test.

**Lệnh chạy lâu (chốt 29/11):** mọi lệnh chạy lâu (bot, Chrome không giao diện, giả lập) **phải có timeout**; bot chơi thử có giới hạn cứng 30 lượt/chương và 3 phút/lần chạy, quá thì ghi "hòa"/"treo" vào báo cáo rồi dừng. *(02/12)* Bot chạy **từng chương** (`BOT_CH=ch1|ch2|ch3`), vẫn giữ 3 phút/lần, **chạy trên máy người dùng** (bấm đúp `chay_bot.cmd` trong `C:\Users\PC\VanDang`; cần Node LTS + Chrome, không cần Git). *(03/12, tuần 9 mục 4)* `chay_bot.cmd` chạy **Ch.1 → Ch.5**, mỗi chương ≤ 4 phút (`BOT_MAX_MS` = 240 000). *(03/12, tuần 10 mục 0)* Container của Claude chạy được bot từng chương nếu nới giới hạn (Ch.4 244 s, Ch.5 357 s); kết quả chính thức vẫn lấy từ máy người dùng. *(03/12, tuần 10 mục 1)* Trên máy người dùng: **`chay_bot.cmd` + `chay_bot.ps1`** (tải bản `main` dạng zip, cài Playwright lần đầu, ghi `ket_qua_bot.txt` đúng UTF-8) chạy **Ch.1 → Ch.6**, mỗi chương ≤ **5 phút** (`BOT_MAX_MS` = 300 000, ngắt cứng sau 330 s); **chạy riêng một chương: `chay_bot.cmd ch6`**. Bản `tools/chay_bot.cmd` trong repo cũng chạy Ch.1→6, 5 phút/chương. Lần chạy 03/12: thắng cả 6 chương, Ch.6 lâu nhất 239 s. *(04/12, tuần 10 mục 3b-2)* `chay_bot.cmd` chạy **Ch.1 → Ch.8**, Ch.8 tối đa **12 phút**.

---

## 11. Quy tắc sở hữu trí tuệ

- **Không** dùng tên, nhân vật, hình ảnh, âm thanh, dữ liệu của Nintendo (Fire Emblem, Advance Wars), Square Enix (FFTA), CD PROJEKT (The Witcher), Larian (BG3).
- **Không** thiết kế nhân vật có tổ hợp ngoại hình nhận ra được là nhân vật có bản quyền.
- **Được:** cơ chế/luật chơi; tên và cơ chế class D&D từ SRD 5.1 (CC-BY-4.0, ghi nguồn); truyện dân gian, truyền thuyết Việt Nam.
- Không chép dữ liệu từ các fangame/engine (ví dụ Lex Talionis có kèm nội dung Nintendo), và **không dùng code dịch ngược từ ROM** Fire Emblem.
- Asset pack mua ngoài: kiểm tra giấy phép từng gói trước khi dùng.
- Code/mô hình từ repo ngoài: chỉ dùng khi có giấy phép rõ ràng; repo **không có giấy phép thì không lấy code**; CC BY thì ghi công; tài nguyên cấm phân phối lại thì không nhúng vào bản build công khai.
- Thư viện có giấy phép riêng (vd GSAP): giữ nguyên dòng bản quyền trong file, ghi chú giấy phép ở `vendor/`, chỉ dùng phần lõi (không plugin).
- *(29/11, tuần 7 mục 1)* Hình nhân vật/quái Ch.1–3 dựng hoàn toàn bằng code, theo trang phục dân gian Việt (nón mê, áo the, áo tứ thân, nón chóp, mũ trụ); không dùng mô hình/asset ngoài.
- *(29/11, tuần 7 mục 3)* Cây cối (dừa, chuối, tre, mía, bèo, cổ thụ) và bảng màu Ch.1–3 dựng hoàn toàn bằng code; PolyworldJs chỉ tham khảo ý tưởng instancing, không lấy code.
- *(02/12, tuần 8 mục 5)* Tên class thăng và vật phẩm thăng là thiết kế gốc theo dân gian Việt (Kim Quy, phách tre, ấn đèn); không dùng tên class của FE.
- *(03/12, tuần 9 mục 4)* Lam Thủy (áo dài, trâm san hô), Hồ tinh (cáo trắng 5 đuôi, hồ hỏa — từ truyện Hồ tinh / Lạc Long Quân), sen, lau, bảng màu đầm lầy: dựng hoàn toàn bằng code, thiết kế gốc.
- *(03/12, tuần 10 mục 1)* Sơn Nhạn (áo lá rừng, gậy trúc rêu), Mộc tinh (cổ thụ thành tinh tán tím — truyện Mộc tinh), Miêu quỷ (mèo đen gọi xác — tín ngưỡng dân gian mèo nhảy qua xác), Quỷ nhập tràng (xác quấn vải liệm, không theo hình tượng cương thi có bùa dán trán), Vô Minh, rễ / vách / đất / xác: dựng hoàn toàn bằng code, thiết kế gốc; không theo nhân vật cây / mèo nào có bản quyền.
- *(04/12, tuần 10 mục 3a)* Hộ Đăng, đèn ông sao Trung Thu trên cột tre, mặt nước triều, bảng màu đêm Trung Thu: dựng hoàn toàn bằng code, thiết kế gốc theo lễ hội Trung Thu Việt.
- *(04/12, tuần 10 mục 3b)* Ngư tinh (theo truyền thuyết Ngư Tinh biển Đông), Thuồng luồng, cầu gãy: dựng hoàn toàn bằng code, thiết kế gốc; không theo rồng / thủy quái có bản quyền. Chữ nháp từ ChatGPT được Claude chỉnh; đồ họa vẫn sinh bằng code.

---

## 12. Quyết định đã chốt / còn mở

**Đã chốt:** khung FE + gia vị D&D/BG3 · có Thể (Con)/Nặng (Wt) · độ bền chỉ cho vũ khí mạnh · 4 hạng vũ khí · Casual mặc định + Classic + Vùng Chết · độ cao bản nhẹ · thế giới dân gian Việt · 8 chương / 5 map · *(tuần 2)* luật chênh độ cao cả lên lẫn xuống, dốc cho vượt chênh, chi phí leo +1/bậc lên · xuyên quân cùng phe; NPC chặn đường; rương chặn quân đi đất, quân bay bay qua · *(tuần 3)* True Hit 2RN, chí mạng 1RN chỉ quay khi trúng; tách `forecast` (không đổi trạng thái, dùng cho AI/UI) và `fight` (ghi HP, trả nhật ký đòn); quy ước tính ở mục 2.3 · giá trị khắc chế khởi điểm: ×1.5 và +15 trúng (Ma, Yêu), Uy lực ×2 (Bay), ×1.5 (Thủy/Ướt), giáo không khắc; quy ước ở mục 2.4, chỉnh lại ở tuần 11 · độ bền trừ khi trúng, gãy thì đổi món kế; chưa đủ hạng thì không đánh/phản đòn (mục 2.5) · không có điểm hành động · thao tác đánh + bảng dự báo dọc 2 cột; đã đánh thì không Hoàn tác (mục 2.1) · đổi vũ khí tự do khi chọn Đánh, món dùng để đánh quyết định phản đòn lượt địch (mục 2.5) · khung kỹ năng: kỹ năng sát thương 1 đòn, không phản đòn, không đánh đôi; tầm ≤ 1/3 cạnh ngắn map (`rangeCap` = 4); tài nguyên tối đa ghi ở mẫu đơn vị (mục 2.6) · *(tuần 4)* AI chấm điểm theo kỳ vọng (2RN + chí mạng, thứ tự đòn), rủi ro ô đứng giới hạn theo HP còn lại, chỉ đánh khi hơn phương án không đánh; NPC không vũ khí đứng yên; trọng số ở `data/ai.json` (mục 4) · *(tuần 5)* lưu game 2 ô (lưu chương tự động khi thắng + 1 ô lưu tạm kèm trạng thái RNG, nạp lại ra đúng kết quả cũ); trạng thái chiến dịch JSON có phiên bản; độ bền vũ khí giữ qua chương; rương giữ được = không bị đạo tặc mang thoát; quân ra trận = roster `A` của map; thua không tự lưu; bản lưu hỏng/khác phiên bản thì báo, không nạp (mục 5.4) · class ghi `weaponTypes`, túi/hạng vũ khí phải thuộc class (mục 2.5, 5.2) · vũ khí bẩm sinh của quái: nanh vuốt, âm khí (phép) (mục 2.5) · cung/nỏ đứng cao +1 tầm, áp cả phản đòn và AI (mục 3.2) · Cuội không cầm vũ khí (thay bằng Nhạc khí ngày 28/11), Nói Phét = −20 trúng + 25% Mê hoặc (mục 2.6, 7) · Hùng Nỏ: Nỏ tay, hạng nỏ C (mục 7) · hành vi AI mặc định của quân Ch.1–3, Hùm tinh giữ vị trí bán kính 2 (mục 4) · cơ chế quái khai báo ở `traits`, chạy ở tuần 8 (mục 8) · *(28/11)* **GSAP (lõi)** cho hoạt ảnh hiển thị, chạy theo vòng lặp game, đưa vào đầu tuần 6; **không dùng Motion** (mục 1) · **chưa mua asset pack**, xem lại ở tuần 7, ưu tiên icon RPG (mục 1) · **không cài bộ `threejs-game-skills`**; tuần 6 rút checklist mobile/hiệu năng/bot chơi thử từ 3 skill `ui-designer`, `debug-profiler`, `qa-release` (mục 10) · **không dùng mô hình nhiều agent** trên gói Pro; rà soát độc lập bằng agent phụ chỉ ở bản 0.1 và 1.0 (mục 10) · *(28/11, tuần 5 mục 4)* danh sách chương ở **`data/chapters.json`** (thay `campaign.json`); chương ghi đè được lớp quân/roster của map; `deadzone` → `rules.deadZone` (mục 2.9, 5.4) · điều kiện thắng/thua chung `Core.outcome`: rout · reach · boss · area · survive; thua: Đăng/Linh ngã (xét trước) · quá N lượt · protect; `reach`/`area` chỉ tính quân đã xong hành động (mục 5.4) · luật chương `noSkills` chặn kỹ năng ở AI và `useSkill`; `noStatus`/`fog` mới ghi cờ (mục 2.6, 5.4; *`noStatus` chạy thật từ 02/12*) · luồng màn chương → trận → kết quả → lưu → chương sau (mục 5.4) · map có `exits` (ô đích mặc định) và `decor` (chỉ để vẽ) (mục 3.4) · Ch.1 "chạy tới thuyền" = Đăng **và** Linh cùng đứng trên ô thuyền và đã Chờ; 6 lính Viện; gợi ý hướng dẫn 2 lượt đầu (mục 9.2) · Ch.1 tạm dùng bảng màu `dunes`, bảng màu ban ngày làm ở tuần 7 (mục 10; *đã thay bằng `lang_chai` ngày 29/11*) · cân bằng Ch.1 để tuần 11 · *(28/11, tuần 5 mục 5)* **Ch.2 map B `ben_do`, Ch.3 map C `rung_co_thu`** theo phiếu 9.2; thắng Ch.2 = `area` dòng 0–4, Ch.3 = `boss` Hùm tinh · roster map gán thêm: kiếm Ch.2 **hộ vệ cung**, 1 Ma đè Ch.3 **hộ vệ Hùm tinh** (mục 9.2) · hành vi AI **Tới đích** (`toi_dich`) cho phe ta khi AI vs AI / demo (mục 4) · bảng màu tạm: Ch.2 `fen`, Ch.3 `ashen` (tuần 7 làm lại; *đã thay bằng `ben_do`, `rung_co_thu` ngày 29/11*) · cân bằng Ch.2–3 để tuần 11 · *(28/11)* Cuội dùng **Nhạc khí** (Sáo trúc, Ống thổi; Công = Kỹ, tầm tối thiểu 2), làm tuần 6 (mục 2.5) · **đa ngôn ngữ** Việt + Anh (sau thêm Trung), tên tiếng Anh thuần theo nghĩa/lore, hạ tầng tuần 6 (mục 12.1) · *(28/11, góp ý ngoài về độ hấp dẫn)* **hit-stop + rung camera** khi chí mạng/hạ gục và **UI vùng ngón cái** ở tuần 6 (mục 1.1) · **nguyên tắc tạo hình** dáng + màu + phụ kiện, module tạo hình theo nhóm người/ma/yêu thú, ma lướt nổi bán trong suốt, yêu thú to hẳn — tuần 7 (mục 7) · **hiệu ứng hình ảnh 4 kỹ năng Đăng** kéo lên tuần 7; trạng thái/môi trường/đặc tính quái **giữ tuần 8** (mục 1.1, 10) · tham khảo `interactive-low-poly-environment` (MIT) và `PolyworldJs` (CC BY 4.0, ghi công nếu lấy code); **không dùng** `polyfork-catalog`, `three-js-tutorial-app`; Kenney chỉ tham khảo tỷ lệ (mục 1, 11) · trang phục nhân vật **giữ theo mục 7** (vd Cuội: nón mê, áo the — không đổi sang áo bà ba/áo dài) · *(28/11, tuần 6 mục 1)* **GSAP 3.15.1 lõi**, giấy phép GreenSock Standard No Charge (không phải MIT, giữ dòng bản quyền) · **chỉ chuyển di chuyển + chuỗi trận đánh sang Timeline**; camera/UI/màn lên cấp xem lại khi làm hit-stop (tuần 6) và hình ảnh (tuần 7) · Timeline tạo ở trạng thái dừng, **tua theo đồng hồ của trận** (`P.anim.t`, `P.battle.t`), không dùng bộ đếm thời gian của GSAP · trượt thì bên bị đánh **né sang bên** · **tua lượt địch x1 → x2 → x4 → Bỏ qua**, chỉ áp cho lượt Địch/NPC, kết quả giống hệt ở mọi tốc độ, bảng Lên cấp không bị tua, tốc độ được nhớ (mục 1) · *(29/11, tuần 6 mục 2)* **hit-stop chí mạng 80 ms / hạ gục 100 ms** (lấy mức lớn hơn), nằm trong `P.battle.dur` qua `Play.beats`; rung camera tắt dần ~0,3 s, lệch tối đa ~0,1–0,15 ô; tua x2/x4 vẫn có hit-stop, Bỏ qua thì không (mục 1.1) · đòn thường vẫn có tia lửa nhỏ + tiếng chém nhẹ (mục 1.1) · **bảng Cài đặt**: Rung camera + Âm thanh Bật/Tắt, nhớ localStorage, `#manual` luôn bật; âm thanh hiệu ứng mở sau thao tác đầu tiên, chưa có nhạc/nền (mục 1.1) · *(29/11, tuần 6 mục 3)* **Hết lượt ở hàng nút đáy** (vùng ngón cái); cột trên phải chỉ còn Lưu tạm · Tua · Cài đặt; nút ≥ 44 px, chữ ≥ 12 px, chữ dài xuống dòng; bảng dự báo / thông tin / kỹ năng **tự dời** khi che quân, chỗ nào cũng che thì lấy chỗ che ít nhất (`HUD.place`) (mục 1.1) · chạm ô thử mặt từ cao xuống (`pickTile`) (mục 1.1) · **sang phe khác thì xét thắng/thua ngay, kể cả phe trống** (mục 5.4) · `index.html` kèm nguyên văn MIT của Cinderwatch (mục 1) · GitHub Pages: nguồn `main` / root, có `.nojekyll` (mục 10) · bot chơi thử có giới hạn cứng 30 lượt/chương, 3 phút/lần chạy; mọi lệnh chạy lâu có timeout (mục 10) · *(29/11, tuần 7 mục 1)* **tạo hình theo nhóm ở tầng vẽ**: `look.rig` → nhóm qua `RIG_GROUP` (55-units), **`look.form`** chọn dạng; **không đổi** `Core.LOOK_RIGS` (logic) (mục 7) · Ma trành, Ma đè chuyển sang rig `wraith` (lướt nổi như Ma da) (mục 7, 8) · người: màu áo `tint` / quần `tint2` / da riêng; phụ kiện qua khe `hat · coat · back · wrist · beard · flute · xbow` (mục 7) · ma dùng vật liệu riêng `MAT.ma` (độ mờ 0,74, không đổ bóng) + đốm ma trơi (mục 7) · Hùm tinh scale 1,55 (mục 7) · Đăng **cầm đại đao trên hình** (dữ liệu vẫn là kiếm, mục 12 còn mở) · lính giáo **cầm giáo** trên hình (trước là chùy tạm) · bộ phận mới dùng `soupRng` riêng để không đổi hình map · *(29/11, tuần 7 mục 3)* **bảng màu riêng theo map**: `lang_chai` (Ch.1 ban ngày, nắng ấm, biển xanh), `ben_do` (Ch.2 bình minh, sương sông), `rung_co_thu` (Ch.3 bóng râm); ban ngày `beacon: 0` (không quầng lửa cam) (mục 9.1) · **cây Việt sinh bằng code** (dừa, chuối, tre, mía, bèo, cổ thụ) khai báo ở `decor.forest` / `decor.water`, vẽ bằng **InstancedMesh** (`MAT.deco`), map không khai báo giữ cây cũ (mục 3.4, 9.1) · **cây hạ còn 30% chiều cao khi che quân hoặc ô đang chọn** (chọn hạ thấp thay vì làm trong suốt: không cần sắp xếp vật trong suốt, giữ bóng đổ) (mục 9.1) · PolyworldJs chỉ tham khảo, không lấy code (mục 1, 11) · *(02/12, tuần 8 mục 1)* **khung trạng thái** ở `data/status.json` + `src/35-status.js`: 6 trạng thái + 4 chỉ số tạm (−Thủ cộng dồn tới −6; −Trúng, +Sức, Khiên giữ mức mạnh hơn; trạng thái làm mới lấy thời hạn dài hơn) (mục 2.7) · **đếm lượt theo phe quân mang**, trừ ở cuối lượt phe đó, gắn trong chính lượt của phe đó thì lượt ấy không tính (mục 2.7) · Bỏng **không hạ gục**; Ngủ cũng **không phản đòn**; Ướt dập Bỏng và chặn Bỏng (mục 2.7) · **số liệu một trận chốt ở đầu trận** — trạng thái gắn giữa trận có tác dụng từ trận sau (mục 2.3, 2.7) · Khiên hút sau chí mạng, không phải đồ trang bị, hết thì mất (mục 2.7) · Mê hoặc: máy điều khiển, chỉ đánh đồng đội gần nhất, đánh được là đánh, không EXP; quân ta bị mê chạy đầu lượt ta (mục 2.7, 5.1) · **`noStatus` chặn 6 trạng thái, không chặn 4 chỉ số tạm** (mục 2.7, 5.4) · Ma đè gây Ngủ chạy thật (`gay_trang_thai` `live: true`) (mục 8) · Vè Khích áp cho mọi đồng minh trong bán kính 2 quanh ô đích (mục 2.6) · AI: trọng số **`wake` = 12** (điểm nội bộ của AI, chỉ áp cho Ngủ), quân Ngủ không tính rủi ro ô đứng, Khiên tính vào kỳ vọng (mục 4) · lưu tạm giữ trạng thái; trạng thái lạ trong bản lưu → báo hỏng (mục 5.4) · hiển thị: icon trên đầu quân, bảng thông tin, bảng dự báo, nhãn nổi `P.sfx` (mục 1.1) · *(02/12, tuần 8 mục 3)* **mọi trait quái `live: true`** (mục 8) · Ma da **kéo ở cuối trận** (không giữa các đòn), cần còn sống + trúng ≥ 1 đòn kể cả phản đòn; xuống ô nước kề đứng được, gần Ma da nhất; Ướt 2 lượt (`noStatus` chặn Ướt, vẫn kéo); quân bay / Trói không bị kéo; tối đa 1 lần/trận (mục 8) · trận có kéo dài thêm **`PULL_TIME` 0,6 s** trong `P.battle.dur` qua `Play.beats` → `tPull` (mục 1.1) · Ma da **lặn đầu lượt phe nó** khi đứng ô nước, **nổi khi tấn công**, **Soi làm lộ**; ẩn = không nhắm được nhưng **vẫn chiếm ô, vẫn thấy gợn nước** (chưa phải sương thật) (mục 8, 3.3) · **tiếp sức** lưu ở `u.aura`, cộng qua `effStats`, tính lại sau mỗi trận / kỹ năng / đầu lượt; số liệu một trận vẫn chốt đầu trận (mục 2.3, 8) · `fight` nhận `ctx.S` để chạy cơ chế quái sau trận (mục 2.3) · trọng số AI **`pull` 6 · `keo` 4 · `tiepSuc` 2 · `sleep` 6 · `reveal` 3** (mục 4) · camera màn ngang **ngẩng thêm 1,5° dư** khi cần ngẩng (`camElevNeed`) để chạm được mọi ô (mục 1.1) · *(02/12, tuần 8 mục 5)* **hạ đạo tặc đang mang đồ → bên hạ nhận đồ** (kiểu FE, `Core.takeLoot` trong `afterFight`, cả khi hạ bằng kỹ năng); phe ta hạ thì rương tính là giữ được (mục 4, 5.4, 9) · **nút Mở rương phía ta** cho quân `moRuong` (móc nối Mèo), mở rồi không Hoàn tác (mục 2.1) · **viện binh** khai báo `reinforce` trong `chapters.json` (map thử khai báo trong map); xuất hiện **cuối lượt phe đó**, lượt sau mới đi; **báo trước** suốt lượt đó (ô tím + gợi ý + bảng thông tin); `block` → quân ta đứng bất kỳ ô chặn nào thì **cả đợt** không tới; không có `block` thì bỏ ô bị chiếm; không gọi RNG (mục 5.4) · **thăng class ở màn chương** (không dùng vật phẩm trong trận), lưu chương ngay; nhánh gọn: Đăng / Cuội / Hùng Nỏ 2 nhánh, Trấn 1 nhánh (sau Ch.3, không vật phẩm), Linh thăng theo cốt truyện Ch.5; vật phẩm thăng ở kho đồ chiến dịch, dùng xong mất (mục 5.3) · thăng xong **về cấp 1, giữ chỉ số, +1 Di chuyển**, `tier` 2; **EXP tính cấp + 20** cho quân đã thăng (mục 5.1, 5.3) · Thắp tháp của Linh **làm ở tuần 9 cùng Ch.5** (mục 9.2) · bot chơi thử **chạy từng chương** (`BOT_CH`), giữ 3 phút/lần (mục 10) · **đóng tuần 8** ngày 02/12 (`main` `ddfe313`) · *(02/12, sau tuần 8)* **có kinh tế**: quan tiền + cửa hàng + hành động Vật phẩm (mục 5.5) · **màn Nghỉ chân** giữa chương (Lửa trại / Chợ / Làng) làm **3D + cutscene** dữ liệu hóa, phát bằng GSAP theo đồng hồ game (mục 9.3) · **thăng class ở cả màn chương và Nghỉ chân** · xếp lộ trình: tuần 9 Vật phẩm + tiền, tuần 10 khung Nghỉ chân + cutscene, tuần 11 cảnh 3D + cân bằng kinh tế, tuần 12 viết chữ (mục 10) · *(03/12, tuần 9 mục 4)* **Map E `dam_ho` + Ch.5** theo phiếu 9.2: thắng **chỉ** bằng thắp tháp (`light`, 1 lượt, xua sương toàn map), hạ Hồ tinh không thắng, sương nhẹ, thưởng 300 quan, rương Ấn Đèn trên gò (mục 9.2) · ô **dẫn sét** = cờ `dan` (nước nông, nước sâu, đầm lầy) (mục 2.8, 3.1) · **Lam Thủy**: Pháp Thủy lv5, Giọt sét, 6 Linh lực; Triều 1 / Cuốn 1 (chỉ kéo) / Sương Mát 1 (hồi + Ướt) / Sét Ướt 2 (lan bán kính 2 qua ô dẫn / quân Ướt) (mục 2.8, 7) · **Hồ tinh**: boss Yêu, Mị hồ (âm khí), 50% Mê hoặc khi trúng, đi Nhẹ, giữ gò bán kính 3; **pháp sư Viện** lửa đèn (mục 8) · AI: trọng số **`flood` 3 · `chain` 1**; chương thắp tháp: Linh chỉ đánh từ ô rủi ro 0, lên tháp khi rủi ro < 60% HP, Đăng chỉ đánh từ ô rủi ro < ½ HP (mục 4) · `chay_bot.cmd` chạy Ch.1→5, 4 phút/chương (mục 10) · **đóng tuần 9** ngày 03/12 (`main` `78d9dce`) · *(03/12, tuần 10 mục 0)* **AI phe ta giữ đội hình trong sương** (Đăng/Linh ≤ 2 ô cạnh đồng đội thường, tránh ô ca xấu đủ hạ, được lùi; không áp ở chương thắp tháp; trọng số `cohesion` = 2) — sửa ở AI phe ta, không đổi dữ liệu Ch.4, không đổi AI địch (mục 4) · *(03/12, tuần 10 mục 1, `main` `b5aaab6`)* **Ch.6 dùng lại map C qua `chapters.json`**: chương ghi đè được `terrain` / `height` / `biome` / `decor`, thêm `corpses` / `roots` / `story`, cấp trên cùng `more` (mục 3.4, 5.4) · tháp 2 ở (5,6), **thắp 2 lượt**, bán kính 3, không sương, thưởng 350 quan (mục 9.2) · **rễ Mộc tinh** lan 4 ô/lượt cuối lượt địch về phía quân ta gần nhất, tất định, không RNG; quân đứng trên rễ → **Trói 1 lượt**; **vừa bị quấn thì miễn lần lan kế** (không khóa chân mãi) (mục 2.7, 8) · **Chặt rễ** = hành động mới thay Đánh (ô đứng + 4 ô kề); Hỏa / Dựng Vách / Đá Lở cũng phá rễ; **Mộc tinh ngã → rễ héo, không thắng chương** (mục 2.1, 8) · **xác** = xác đặt sẵn + quân Người phe địch / NPC đã ngã; Miêu quỷ đi qua / dừng → Quỷ nhập tràng dậy, lượt sau mới đi, tối đa 2 xác mỗi Miêu quỷ (mục 8) · **Sơn Nhạn**: Pháp Sơn lv6, Đá phép (đất đá), 6 Linh lực; Dựng Vách 1 (vách 3 lượt) · Nâng Đất 1 (+1 độ cao tới hết trận, không trên rừng / núi / miếu…) · Thạch Giáp 1 (+3 Thủ 1 lượt) · Đá Lở 2 (lấp ô sau lưng địch 2 lượt) (mục 2.8, 7) · loại vũ khí mới **đất đá** (phép, không khắc), chỉ số tạm mới **+Thủ** (mục 2.4, 2.5, 2.7) · mẫu **Vô Minh** (Nox) để làm người nói hội thoại kết Ch.6, dùng tiếp ở Ch.8 (mục 7) · kết Ch.6 ghi mốc **`ch6:linh_bi_bat`**; hết chương có sẵn mà cốt truyện chưa hết → **"Còn tiếp: Ch.N (đang làm)"** thay vì "Hết chiến dịch" (mục 5.4) · kình địch Sơn Nhạn – Lam Thủy **chỉ trong hội thoại** (mục 7) · AI: trọng số **`root` 4 · `cut` 2 · `wall` 3 · `goiXac` 6 · `armor` 1**; **AI chưa dùng Nâng Đất** (mục 4) · hình Ch.6 ở `src/57-moc.js` (+4 InstancedMesh khi map có rễ / vách / đất nâng / xác); tán Mộc tinh **tím** để không lẫn với cây rừng (mục 1.1, 7) · bot trên máy người dùng: `chay_bot.cmd` + `chay_bot.ps1`, Ch.1→6, **5 phút/chương**, chạy riêng `chay_bot.cmd chN` (mục 10) · *(04/12, tuần 10 mục 3a, `main` `2495b42`)* **Ch.8 tách 2 chat**: 8a = hiệp 1 + thủy triều + đèn lồng; 8b = hiệp 2 + kết game (mục 10) · **thủy triều là luật chương dữ liệu** (`tide`: `cycle` + `mask` 1–9), đổi mức **đầu lượt ta**, mức = d nông / mức > d sâu; **nước sâu đẩy quân lên ô khô gần nhất** (hòa → ô cao hơn → thứ tự đọc) + Ướt 2 lượt; bay / Thủy miễn; **báo trước 1 lượt** (ô lam / lam đậm) (mục 2.8) · **đường đê `=`, cầu, nhà, đất cao không ngập** → lúc triều cao nhất đường đê là lối khô duy nhất (mục 9.2) · **đèn lồng của dân** = `lanterns` (`fx` + `at` theo thứ tự), số đèn = `Save.lanterns`, mỗi đèn một hiệu ứng: soi sương bán kính 2 / +2 Sức / +3 Thủ bán kính 1 đầu lượt ta, **không cộng dồn**, dùng lại trạng thái `cong_suc` / `cong_thu` (mục 9) · "Đăng Sư Viện" của phiếu Ch.8 = mẫu mới **Hộ Đăng** (Lampwarden), không đặt tên "Đăng Sư Viện" vì trùng danh hiệu của Vô Minh (mục 7) · Ch.8 hiệp 1 thắng = hạ Vô Minh; thưởng 300 quan; `more: "ch8_2"` + chữ **`more.<id>`** trong i18n (mục 5.4) · lính Ch.8 lv6, Hộ Đăng lv7, **Linh xuất phát hàng sau** (mục 9.2) · AI trọng số **`tide` 3** (sâu) / ×0,3 (nông), ô dự phòng sắp ngập → ô ít nước nhất (mục 4) · mặt nước triều dùng **vật liệu riêng trong suốt**, không dùng `MAT.water` (mục 1.1) · biome **`trung_thu`** (mục 9.1) · `#den=N` để thử Ch.8 với N đèn (mục 3.4) · *(04/12, tuần 10 mục 3b-1)* chương nhiều hiệp khai báo bằng **`rounds`**; chuyển hiệp giữ nguyên trạng thái, không đổi đồ; hiệp mới bắt đầu lượt ta mới (mục 5.4) · hiệp 2 Ch.8 **chỉ thắng bằng thắp tháp**; hạ Ngư tinh chỉ hết triều cường (mục 9.2) · triều cường mỗi 3 lượt +1 mức (tối đa 3), sập cầu báo trước 1 lượt, huỷ nếu Thuồng luồng ngã / bị đẩy xa (mục 8) · loại di chuyển **`song`**; cầu sập được = `bridges` của chương (mục 3.1, 5.4) · tháp cuối 4 lượt, −1 mỗi 3 đèn lồng, tối thiểu 1 (mục 9.2) · *(tuần 10 mục 3b-2)* dữ liệu cutscene ở **`data/cutscenes.json`** theo id; thứ tự kết game: outro → cutscene → Hết chiến dịch (mục 5.4, 9.3) · có thể dùng **ChatGPT trên máy người dùng** viết nháp chữ, Claude chỉnh và ghép (mục 11) · *(tuần 10 mục 4)* **Nghỉ chân sau Ch.1–7**, dữ liệu `data/nghi_chan.json`; `rest` hẹn khi thắng chương, lưu ngay mọi thao tác (mục 5.4, 9.3) · tối đa 2 cuộc trò chuyện mỗi lần, chuyện Cuội tính riêng; Sổ tay mở cộng dồn; sau Ch.6 Linh vắng (mục 9.3) · cửa hàng chỉ ở Chợ / Làng, bán chạm 2 lần; thăng class cùng luồng `Save.promote` (mục 5.3, 5.5) · cảnh Nghỉ chân **tạm trên bàn cờ có sẵn**, chữ tạm (mục 9.3) · khoảnh khắc thắp tháp dùng chung hệ cutscene, thời lượng theo dữ liệu (mục 9.3) · **đóng tuần 10** ngày 04/12 (`main` `f73650a`); chuyển sang tuần 11: cảnh 3D Nghỉ chân, chữ chính thức các lần nghỉ, cửa hàng riêng cho Làng, quyết định `index.html` +60,8 KB (mục 10) · *(04/12, tuần 11)* **chấp nhận `index.html` +60,8 KB** của tuần 10 mục 4, không cắt · *(05/12, tuần 11 mục 1a)* **nhạc tự viết bằng WebAudio, không dùng ZzFXM / Tone.js / Suno** (nhẹ, có luyến / rung, không dựng sẵn buffer, không vướng giấy phép); 3 bài `ngay` / `dem` / `nghi` chọn theo bảng màu; nút **Nhạc** tách khỏi Âm thanh, tiếng nền thuộc Âm thanh (mục 1.1) · *(06/12, tuần 11 mục 4)* **xưng hô Linh – Đăng Cha → chú → Cha** (mục 7) · **chuyện phét hóa thật = vụ cược với Ngư tinh** (mục 9) · **Sổ tay 29 thẻ** mở theo lần nghỉ; tuần 12: **Kỷ vật** (hạ quái lần đầu mở thẻ), **thẻ có hình**, `lore.<id>.body` (mục 9.3) · **ảnh trong game chỉ dùng ảnh phạm vi công cộng / giấy phép rõ** (tranh Oger 1908–1911), chấp nhận +250–400 KB; **ảnh AI vẫn chỉ cho quảng bá** (Phụ lục G.1) · *(06/12, đóng tuần 11)* **HUD xuống dòng theo chiều rộng đo thật**, không ép ngang dưới 85%, chữ ≥ 12 px (mục 1.1) · **đội chuẩn** cho mô phỏng (`--team=chuan --den=N`, cấu hình ở `tools/`, mục 9.2) · `pickTile` tính cao độ ô mỗi lần chạm (`pickLevels`) · **camera xoay 360°** (↺ ↻ 90°, vặn hai ngón, Q / E / 0) + **chạm thân quân chọn ô quân đứng**; chỉ đảm bảo chạm sạch mọi ô ở góc gốc (mục 1.1) · **quy trình giữ phiên ngắn** (mục 10) · **đóng tuần 11** ngày 06/12 (`main` `9229264`) · **cấu hình chỉ cho công cụ để ở `tools/sim/`**, không ở `data/` (`build.py` nhúng mọi `data/*.json` vào game): `tools/sim/muc_tieu.json` (mục tiêu cân bằng) + `tools/sim/doi_chuan.json` (đội chuẩn, chuyển khỏi `sim_lib.js`), làm trong T12-3; `data/` chỉ chứa thứ game đọc (`AGENTS.md` mục 2). · *(07/12, PR #14)* **đội chuẩn = cấp đo bằng chuỗi bot + EXP thật** (Đăng không thăng trước Ch.8); **mục tiêu thắng Ch.5–6 (thắp tháp) ~85%**; **tháp Ch.6 cần 3 lượt**; địch Ch.5–8 tăng cấp (mục 9.2) · *(07/12, PR #13)* quân chỉ bám theo không làm neo đội hình khi không ai tự đi (mục 4).

**Còn mở:**
- ~~*(06/12, tuần 11 mục 3b)* **Bot Ch.8 kẹt** ở hiệp 1 lượt 5 (seed 42, container): Trấn ở tháp (5,9) đánh Hộ Đăng (5,8), "kẹt sau hành động", không chạm được ô (8,9).~~ *(06/12, PR #8: **đã xử lý**. Nguyên nhân chính là **lỗi bot**: nhắm cứng tâm ô (5,8) bị tháp (5,9) che gần hết (biên chạm 0,2), camera trôi vài px là chạm vào tháp → về menu. Kèm **lỗi game** nhỏ: đệm cao độ ô không theo triều → sửa bằng `pickLevels`. Bot nhắm phần ô nhìn thấy, chạm nhầm thì chạm lại; PR #9 thêm chạm thân quân. Bot Ch.8 seed 42 thắng cả 2 hiệp, 0 kẹt — mục 9.2.)*
- ~~*(06/12)* **AI phe ta Ch.8 đứng chờ khi có đèn lồng**: 4 đèn → đội mẫu 40%, 10/30 trận hòa ở hiệp 1 (đèn soi sương → luật giữ đội hình chặn bước?). Mã AI, không sửa bằng dữ liệu. *(06/12, PR #7: **đã tái hiện, chưa sửa** — `e6c5768`, `node tools/sim_balance.js ch8 30 --team=mau --den=4`: 13 thắng / 7 thua / 10 hòa, **hòa đều ở hiệp 1 lượt 40**, quân đứng chờ chủ yếu Đăng, Linh, Sư Không (seed 3, 5, 11, 13, 14, 19, 20, 22, 23, 29; dấu vết từng lượt ở `tools/shots/balance-ch8-mau-den4.json`). **Đội chuẩn 4 / 8 đèn không bị** (90/90). Dùng các seed này để soát kế hoạch di chuyển hiệp 1.)*~~ *(07/12, PR #13: **đã sửa** — mục 4; còn lại: Đăng / Linh quá thận trọng khi chỉ còn hai quân.)*
- *(07/12, PR #14)* **Ch.8 có đèn chỉ 87%** (mục tiêu ≥ 90%): đèn gần như không giúp hiệp 1 → đề xuất tăng tác dụng đèn ở hiệp 1 (đèn `thu` bán kính 2, hoặc thêm đèn gần Linh), không giảm cấp địch · **Linh ngã 22%** ở Ch.8 0 đèn (AI phe ta đẩy Linh lên trước?) · Ch.6, Ch.7 dễ hơn mục tiêu ~8–10 điểm (Ch.7 thêm +1 cấp lính, hay giữ vì chỉ thua do hết lượt?).
- *(07/12, PR #12)* **`perf_probe` 8 chương** (Chrome không GPU / SwiftShader, 390×844, CPU ×4 — số ms chỉ để so tương đối): đỉnh **p95 Ch.8** lúc triều / sương (~1 010 ms), **draw call Ch.6** 98 lúc phát kỹ năng, **tam giác Ch.3** 159 k. Đề xuất: giản lược cây xa Ch.3 (−10% tam giác), gom trang trí Ch.6 (−10 draw call), bỏ một cặp blur ở cấu hình thấp. **Chọn điện thoại mốc** để đo FPS thật bằng `#fps`?
- *(07/12, PR #11)* Dọn sau: 13 khóa i18n `status.relic.<id>` lặp lại câu của `relic.notice` (đường vòng vì nhãn trạng thái HUD chưa nhận tham số); `relic { id, name }` thừa (suy ra được từ id thẻ); JSON `cards` viết không cùng định dạng.
- ~~*(06/12)* Mô phỏng chưa có **đội chuẩn** (cấp theo chương, Linh đã thăng, N đèn lồng) → thẻ việc Codex T12-2.~~ *(06/12, PR #7: **đã xử lý**, mục 9.2.)*
- ~~*(06/12, PR #7)* Cấu hình đội chuẩn đang ở `tools/sim_lib.js` vì `build.py` nhúng mọi `data/*.json`; có tách ra một thư mục cấu hình chỉ cho công cụ (ngoài phạm vi build) không?~~ *(06/12: **đã chốt** `tools/sim/`, xem "Đã chốt".)*
- ~~*(06/12)* HUD **ép ngang** chữ dài (thấp nhất 55% ở Dựng Vách / Nâng Đất, màn nhỏ) → thẻ việc Codex T12-1 (xuống dòng thay ép).~~ *(06/12, PR #5: **đã xử lý** — thấp nhất **85,1%**, mục 1.1.)*
- *(06/12)* **76 chuỗi tiếng Anh dài hơn bản Việt > 60%** (HUD đã xuống dòng nên không còn vỡ bố cục). PR #5 đề xuất rút gọn en: Dựng Vách "Raise a wall on an empty tile (range 1–3) for 3 turns. Blocks paths and roots, crushing roots beneath it." · Nâng Đất "Raise an empty tile one level (range 1–2) for the battle. Bows shoot farther from higher ground." — chưa nhận. 3 khóa có vẻ không dùng: `boot.description` (dùng lúc build), `fx.igniteNo`, `money.name`.
- *(06/12, PR #9)* **`ngang/daubay7`: bảng dự báo che ô** (màn ngang, Ch.7 Đầu bay) — `qa_mobile` lỗi 1 cảnh, có sẵn trên `main` trước PR #9.
- *(06/12, PR #9)* **Ch.5 ở góc xoay khác 0°: ≤ 4 ô bị che** ở độ ngẩng tối đa 56° → chấp nhận (xoay về góc gốc để chạm) hay xử lý thêm (vật che trong suốt)?
- *(06/12, PR #9)* Bot Ch.8 sau khi có camera xoay mới chạy tới lượt 3 (dừng vì quá 180 s, container chậm): 0 kẹt, 0 hụt, 0 lỗi → cần một lần chạy trọn Ch.8 (máy người dùng hoặc Codex).
- *(06/12, PR #8)* `src/57-moc.js` dòng 87 còn `delete S._pickLv` (vô hại) → dọn khi sửa file đó.
- Tên game chính thức.
- Có làm **hướng đứng** (đánh sau lưng dễ trúng) ở mốc 2 không?
- Hệ thống Support (Sơn Nhạn – Lam Thủy, Đăng – Linh...)?
- Ch.7 có bật Vùng Chết không?
- Hệ số chi phí leo theo từng độ khó (nếu có nhiều độ khó).
- Vũ khí của Đăng: mục 7 tả "đại đao cán dài" nhưng dữ liệu đang cho kiếm (hạng kiếm C). Cả hai đều là thiết khí nên khắc chế không đổi. *(29/11: hình đã vẽ đại đao; dữ liệu vẫn là kiếm.)* *(02/12: nhánh Trấn Đăng nâng Đao lên C.)*
- Tên Cuội tiếng Anh: chốt **Jack**; phương án dự phòng **Puck** nếu muốn nghiêng về tinh nghịch.
- AI phe ta (demo / AI vs AI) chưa biết bảo vệ Đăng/Linh: trên map thử phe địch thắng 78/100. Xử lý bằng hành vi (tuần 4) và cân bằng (tuần 11). *(Tuần 5: đã có Tới đích cho `area`/`reach`; còn lại: khi chỉ còn Đăng/Linh thì AI quá thận trọng → 7 trận hòa ở Ch.3.)* *(02/12, mục 3: Ch.3 không còn trận hòa.)* *(03/12, tuần 10 mục 0: chương có sương đã có giữ đội hình.)*
- **Ch.1 quá dễ với AI vs AI** (ta thắng 100/100, Trấn hạ 597/600 lính, Đăng không đánh, địch gây trung bình ~3 sát thương/trận): AI hai phe quá thận trọng; chỉnh ở tuần 11 (vd lính nhắm Linh, bớt lính giữ bến). *(07/12: chốt phiếu "Ch.1 hấp dẫn hơn" mục 1 + 2 + 4 — mục 9.2 Ch.1; còn mở: cảnh cháy làng, lựa chọn cứu dân.)*
- **Ch.2: Cuội ngã 98/100** trong AI vs AI (chưa có vũ khí, AI không che); Ma da ngã 299/300 vì chưa kéo được. Xem lại sau khi có sáo / kéo nước, chỉnh ở tuần 11. *(02/12: Cuội ngã 10/100 sau khi có sáo + trạng thái. 02/12, mục 3: đã có kéo nước + ẩn nước; Ma da ngã 293/300.)*
- *(02/12, tuần 8 mục 3)* **Ma da hầu như không kéo được trong AI vs AI** (1 lần/100 trận ở Ch.2) vì AI phe ta né mép nước rất tốt, và cầu chỉ kề nước sâu → tuần 11 xem lại: đặt Ma da cạnh lối qua bắt buộc (bãi nông), thêm ô nước nông hai bên cầu, hoặc tăng tầm kéo.
- *(02/12, tuần 8 mục 3)* Ch.3: tiếp sức đã chạy nhưng **ta vẫn thắng 100/100** (AI ta ưu tiên hạ trành; Trấn vẫn gánh, hạ 241 quái) → cân bằng ở tuần 11.
- *(02/12, tuần 8 mục 3)* Ma da ẩn **vẫn chiếm ô và thấy gợn nước** → người chơi biết có quái ở đó; khi có sương (mục sau tuần 8) có giấu hẳn không?
- Màn chọn quân trước trận (khi đội đông hơn số ô xuất phát): làm ở tuần nào? *(Tuần 10 mục 1: Ch.6 ra trận cả 9 người.)* *(Tuần 10 mục 3a: Ch.8 cũng ra trận cả 9 người.)*
- ~~Hành động **Thắp tháp** của Linh: chưa có dữ liệu, làm cùng Ch.5 hoặc tuần 8.~~ *(02/12: chốt làm ở tuần 9 cùng Ch.5.)* *(03/12: đã làm, tuần 9 mục 2.)*
- Hit-stop và rung camera: đã có số khởi điểm (80/100 ms, lệch tối đa ~0,15 ô); chỉnh khi chơi thử trên điện thoại.
- *(29/11)* **Ch.3 màn ngang:** vách cao 2 bậc ở cột 9 che kín 8 ô ở cột 8 (dòng 4–9), không chạm được ở góc nhìn ngang → xử lý camera ở tuần 7 (vd xoay góc, làm vách trong suốt khi che ô đang chọn). *(Tuần 7 mục 3 chỉ xử lý cây che quân; vách vẫn còn che.)* *(02/12, tuần 8 mục 3: camera ngẩng thêm 1,5° dư (45° → 46,5°), `qa_mobile` chạm được mọi ô — đã xử lý.)*
- *(29/11)* **Bot chạy trọn Ch.1→3** cần ~12 phút, vượt giới hạn 3 phút/lần: chọn nâng giới hạn khi chạy trọn (`BOT_MAX_MS`) hay chạy từng chương; **đo hiệu năng** (`perf_probe`) và FPS trên điện thoại thật chưa làm. *(02/12: **đã xử lý** — chạy từng chương (`BOT_CH`) **trên máy người dùng** bằng `C:\Users\PC\VanDang\chay_bot.cmd` (tải repo dạng zip, cài Playwright, chạy Ch.1–3, mỗi chương ≤ 4 phút, ghi `ket_qua_bot.txt`): cả 3 chương thắng trong 2,5 phút/chương, 0 lỗi. Máy chạy của Claude (2 nhân) không đủ 3 phút/chương. Còn lại: `perf_probe` và FPS trên điện thoại thật.)*
- *(29/11)* Danh sách kỹ năng trên màn nhỏ (360×640, ngang) vẫn có thể che quân đang chọn (bảng chọn tạm thời; chưa tính là lỗi).
- *(29/11)* **Giấy phép cho phần mã riêng** của Vân Đăng: `LICENSE` hiện chỉ có MIT của Cinderwatch; có thêm dòng bản quyền/giấy phép riêng không?
- *(29/11, tuần 7 mục 1)* **Đăng và Linh cùng tông xanh** ở cỡ ~1 ô (phân biệt bằng kích thước, đèn lồng, đại đao): có cho Linh **đom đóm thường trực** không (mục 7 hiện ghi đom đóm chỉ khi sức mạnh thức dậy)?
- *(29/11, tuần 7 mục 1)* Số draw call tăng theo số loại quân trên map (mỗi bộ phận một lần vẽ; Ch.3 nhiều nhất) → đo cùng `perf_probe` / điện thoại thật. *(Tuần 10 mục 1: Ch.6 thêm 4 InstancedMesh + 4 loại quân mới.)* *(Tuần 10 mục 3a: Ch.8 thêm tối đa 3 mesh — nước nông, nước sâu, đèn lồng.)*
- ~~*(29/11, tuần 7 mục 3)* **Ch.8 dùng lại map A nhưng map đang gắn bảng màu ban ngày `lang_chai`:** cần cho chương ghi đè `biome` trong `chapters.json` và dựng bảng màu đêm Trung Thu (làm cùng Ch.8, tuần 10).~~ *(03/12, tuần 10 mục 1: chương **đã ghi đè được `biome`**.)* *(04/12, tuần 10 mục 3a: đã có bảng màu **`trung_thu`** — **đã xử lý**.)*
- *(29/11, tuần 7 mục 3)* **Ch.3 khung thường tăng ~2,5 lần tam giác** (34k → 85k; 108 khóm cây) dù khung nặng nhất giảm (172k → 159k): đo FPS trên điện thoại thật; nếu chậm thì giảm tre trong rừng Ch.3 hoặc bỏ đổ bóng cho cây nhỏ.
- *(29/11, tuần 7 mục 3)* Ruộng lúa (trong danh sách cây Việt ban đầu) chưa làm: chưa có map nào có ruộng; xem lại khi dựng map D/E hoặc thêm ô ruộng. *(02/12: làm cùng cảnh Nghỉ chân sau Ch.1, tuần 11, mục 9.3.)*
- *(02/12, tuần 8 mục 1)* **Vật phẩm giải trạng thái** (vd "nước gừng", dùng thay một hành động) cho Ch.3, hay chờ Sư Không ở Ch.4? *(02/12: chốt có **Nước gừng** bán ở chợ, mục 5.5; còn mở: có cho sẵn 1–2 chai từ Ch.3 không.)* Hiện ở Ch.3 người chơi không tự giải được trạng thái nào (Ngủ chỉ tỉnh khi bị đánh trúng hoặc hết lượt). *(03/12, tuần 9 mục 3: địch Ch.1–3 mang Thuốc / Nước gừng, hạ thì nhận.)*
- *(02/12, tuần 8 mục 1)* **Choáng có nên mất lượt không?** Hiện theo bảng 2.7: chỉ không phản đòn + −20 né.
- *(02/12, tuần 8 mục 1)* Nhãn nổi và icon trạng thái **chồng nhau khi quân đứng sát nhau**; chưa tính là lỗi, xem lại khi chơi thử trên điện thoại. *(04/12, tuần 10 mục 3b-2: **nhãn nổi đã xử lý** bằng `HUD.labelSlot`; icon trạng thái còn mở.)*
- ~~*(02/12, tuần 8 mục 1)* **Chưa có nguồn gây Trói, Mê hoặc của địch** (Mộc tinh, Hồ tinh ở Ch.5–6).~~ *(03/12, tuần 9 mục 4: Hồ tinh gây Mê hoặc.)* *(03/12, tuần 10 mục 1: rễ Mộc tinh gây Trói — 866 lần/100 trận Ch.6. **Đã xử lý.**)*
- *(02/12, tuần 8 mục 1)* Trọng số `wake` = 12 cố định, chưa tính quân bị đánh thức nguy hiểm đến đâu → chỉnh ở tuần 11.
- *(02/12, tuần 8 mục 5)* **Kỹ năng mới / quà vũ khí khi thăng class** (vd Đàn bầu cho Kép Đàn) chưa làm; nhánh hiện chỉ khác chỉ số cộng, growth, hạng vũ khí. Làm ở tuần 11 hay bỏ (dự phòng hạn mức)?
- *(02/12, tuần 8 mục 5)* **Điều kiện thắng `rout` (hạ hết địch) vẫn thắng ngay dù còn viện binh chưa tới.** Chương có viện binh nên dùng điều kiện khác, hoặc sửa `rout` chờ hết viện binh (xem khi làm Ch.4/Ch.7). *(Ch.4 dùng `boss` nên không vướng.)* *(Tuần 10 mục 2: đã sửa `rout` chờ hết viện binh — **đã xử lý**.)*
- *(02/12, tuần 8 mục 5)* **Ch.1–3 chưa có rương** → chỉ Trấn thăng được trước Ch.4; vật phẩm thăng đặt ở rương Ch.4–7 (mỗi loại 3–4 cái cả game, mục 5.3). *(Tuần 10 mục 1: Ch.6 không có rương.)*
- *(02/12, tuần 8 mục 5)* Rương đã mở **chưa đổi hình** (vẫn vẽ như rương đóng; bảng thông tin ghi "Rương đã bị mở"); quân thăng class chưa đổi hình.
- *(02/12, tuần 8 mục 5)* AI phe ta (AI vs AI / demo) **chưa biết đuổi đạo tặc hay đứng chặn miếu**; xem khi làm Ch.4 / Ch.7. *(03/12: Ch.4 AI vs AI — đạo tặc thoát 128 lần/100 trận, viện binh bị chặn ở miếu 0 đợt sau khi giữ đội hình (trước 71) → vẫn còn mở.)* *(Tuần 10 mục 2: đã có AI phe ta chặn miếu + đuổi đạo tặc cho Ch.7.)*
- *(02/12, Nghỉ chân)* Lộ trình 12 tuần **nặng thêm** (kinh tế + Nghỉ chân 3D + cutscene): nếu trễ, dùng dự phòng ở mục 9.3 và mục 10 (rút cutscene → cảnh tĩnh → 2D; gộp 6 chương).
- *(02/12, Nghỉ chân)* Số vật phẩm mỗi quân mang (tạm 4), giá, tiền thưởng chương; có **trò chơi nhỏ** dân gian ở chợ (ô ăn quan, thả diều…) không — mặc định **không** (tốn hạn mức).
- *(02/12, Nghỉ chân)* Cutscene có lồng **nhạc / tiếng** riêng không (tuần 11 âm thanh)? *(05/12: cutscene đang giữ bài của cảnh — Nghỉ chân: `nghi`, tháp sáng / kết game: bài trận.)*
- *(05/12, tuần 11 mục 1a)* **Câu nhạc khi Cuội thổi Sáo trúc** (mục 2.5) chưa làm; **nghe thử nhạc trên điện thoại thật** (mức to, loa nhỏ) chưa làm.
- *(03/12, tuần 9 mục 4)* *(06/12: đã cân bằng ở tuần 11 mục 3b — Ch.5 đội mẫu 87%.)* **Ch.5 AI vs AI chỉ 62/100** (thua 38 vì Đăng / Linh ngã, mỗi người 19); **Mèo ngã 100/100**, Cuội 82; Hồ tinh chỉ bị hạ 20/100 → cân bằng ở tuần 11 (vd bớt 1 pháp sư, lối đất nổi rộng hơn, Hồ tinh bán kính 2).
- *(03/12, tuần 9 mục 4)* **Sét Ướt lan trúng 0 lần / 100 trận** dù dùng 124 lần: địch ít khi đứng ô dẫn / đang Ướt cạnh mục tiêu → xem lại vị trí địch trên đầm, hoặc cho AI Lam Thủy dùng Triều trước rồi Sét Ướt. *(Tuần 10 mục 3a: Ch.8 thủy triều làm Ướt cả địch — Sét Ướt dùng 37 lần/100 trận hiệp 1; chưa đo số lần lan.)*
- *(03/12, tuần 9 mục 4)* **Cuốn chỉ kéo** (mô tả mục 7 ghi "kéo/đẩy"): có thêm chế độ đẩy không?
- *(03/12, tuần 10 mục 0)* **Ch.5 theo thứ tự bot** (Đăng/Linh đi sau cùng), mô phỏng seed 1–50 + 42: chỉ **31/51** thắng (seed 42 thắng) — AI phe ta hộ tống tháp còn yếu khi Linh đi sau đồng đội. Áp giữ đội hình vào Ch.5 thì thứ tự bot 49/51 nhưng thứ tự danh sách tụt 62 → 55 (Linh ngã 19 → 45) → chưa áp; xem lại cùng cân bằng Ch.5 (tuần 11).
- *(03/12, tuần 10 mục 0)* **Ch.4 AI vs AI 100/100** sau giữ đội hình (chỉ đo AI hai phe, không phải độ khó với người chơi) → cân bằng ở tuần 11 cùng Ch.1–3.
- ~~*(03/12, tuần 10 mục 0)* Bot Ch.5 trong container mất 357 s; trên máy người dùng cần dưới 240 s.~~ *(03/12, tuần 10 mục 1: máy người dùng **198 s** — đã xử lý.)*
- *(03/12, tuần 10 mục 1)* *(06/12: Ch.6 đội mẫu 89%, Mộc tinh 0% — giữ, đúng thiết kế.)* **Ch.6 AI vs AI 86/100, Mộc tinh hầu như không bị hạ (1/100)**; Mèo ngã 85/100 → cân bằng ở tuần 11 (vd rễ lan 5 ô, thêm Miêu quỷ, Mộc tinh đáng hạ hơn).
- *(03/12, tuần 10 mục 1)* Kình địch Sơn Nhạn – Lam Thủy có thành **cơ chế** không (vd đứng kề: cộng hưởng / khắc khẩu) hay chờ Support?
- *(03/12, tuần 10 mục 1)* **AI chưa dùng Nâng Đất**; kỹ năng Sơn Nhạn chưa có hiệu ứng phát riêng lúc dùng (chỉ có hình vách / đá / đất trồi lên + bụi).
- *(03/12, tuần 10 mục 1)* Quỷ nhập tràng **dậy ngay lúc Miêu quỷ bắt đầu đi** (logic chốt ngay), chưa đợi Miêu quỷ chạy tới xác trên hình.
- *(03/12, tuần 10 mục 1)* Bot Ch.6 trên máy người dùng **239 s**, chương lâu nhất; nếu Ch.7–8 dài hơn thì nâng tiếp `BOT_MAX_MS`.
- *(04/12, tuần 10 mục 3a)* **Ch.8 AI vs AI dùng chiến dịch mới** (Linh chưa thăng, cấp thấp) nên bi quan hơn thực tế (Hùng Nỏ ngã 99, Mèo 86); trận thật Linh đã thăng Đèn Thiêng. Có cho mô phỏng nạp đội hình "chuẩn" theo chương không? Cân bằng ở tuần 11. *(06/12, PR #7: **đã có đội chuẩn** — Ch.8 98,9–100%, mục 9.2.)*
- *(04/12, tuần 10 mục 3a)* **Nước cuốn chỉ 31 lần/100 trận** (AI hai phe né nước tốt) — thủy triều chủ yếu gây Ướt + chặn đường. Có cần mức nước dâng nhanh hơn / ô thấp nhiều hơn không? Xem cùng Ngư tinh ở hiệp 2.
- *(04/12, tuần 10 mục 3a)* **Đèn ông sao còn nhỏ** trên màn dọc (thấy chủ yếu là quầng sáng); xem lại khi chơi thử trên điện thoại.
- *(04/12, tuần 10 mục 3a)* Thủy triều **chưa có hoạt ảnh nước dâng / rút** (mặt nước hiện ngay khi đổi mức) và quân bị cuốn **dịch chuyển tức thì** (chỉ có nhãn "Nước cuốn!").
- *(04/12, tuần 10 mục 3a)* Quân đứng **sẵn** trên ô ngập nông qua nhiều lượt chỉ Ướt khi nước **lên thêm**; đi vào ô nước triều không bị Ướt (giống Triều của Lam Thủy).
- *(04/12, tuần 10 mục 3b-1)* *(06/12: đã xử lý — 16–49% sau mục 3b.)* **Ngư tinh chưa bị hạ lần nào** trong AI vs AI (AI phe ta không nhắm boss nước) → cân bằng tuần 11.
- *(04/12, tuần 10 mục 3b-1)* Hiệp 2 khá ngắn (TB 4,9 lượt, thua 6/72) với đội chiến dịch mới; đội thật mạnh hơn → có thể quá dễ, cân bằng tuần 11.
- *(04/12, tuần 10 mục 3b-1)* Ô tháp trên đỉnh đồi có từ hiệp 1 (hồi 20% HP, +2 Thủ, +20 Né) → hiệp 1 dễ thủ hơn; có giữ không?
- *(04/12, tuần 10 mục 3b-2)* Cutscene kết **chưa có dân làng (người) trên hình** — chỉ thấy dòng đèn ông sao + ánh trên đất; thêm ở tuần 11–12?
- *(04/12, tuần 10 mục 3b-2)* **Vô Minh bắt Linh** (kết Ch.6) chưa có cutscene. *(Khoảnh khắc tháp sáng Ch.5 / `thap_cuoi` đã chuyển sang hệ cutscene ở mục 4.)*
- *(04/12, tuần 10 mục 3b-2)* Hiệp 2 boss đứng trong **sương nhẹ** → lúc vào hiệp chưa thấy Ngư tinh / Thuồng luồng; có soi lộ boss lúc vào hiệp không?
- *(04/12, tuần 10 mục 3b-2)* Chưa đo FPS Ch.8 trên điện thoại thật.
- *(04/12, tuần 10 mục 4 → tuần 11)* **Cảnh 3D Nghỉ chân** thay cảnh tạm trên bàn cờ.
- ~~*(04/12, tuần 10 mục 4 → tuần 11)* **Chữ chính thức** 7 lần Nghỉ chân (trò chuyện, chuyện phét, thẻ Sổ tay, câu cutscene mở).~~ *(06/12, tuần 11 mục 4, PR #6: **đã xử lý**, mục 9.3.)*
- *(06/12, tuần 11 mục 4)* Chuyện phét sau Ch.3 / Ch.4 có câu của Hùng Nỏ / Sư Không: ở Classic người đó đã mất mà câu vẫn hiện → lọc câu theo người còn sống (cần `src/`) hay đổi người nói?
- *(06/12, PR #15)* Câu mở thẻ Ma da / Ma đè là **lời dặn truyền miệng** (không có văn bản gốc), nguồn ghi "Lời kể dân gian" — giữ hay tìm câu có văn bản?
- *(06/12, PR #16)* Thẻ Ma trơi mở bằng "Lập lòe như ma trơi" (lối ví dân gian, nguồn Thành ngữ) — giữ hay đổi câu khác?
- *(06/12, PR #17)* Thẻ Đèn ông sao mở bằng câu ca dao về **đèn kéo quân** ("Tháng tám chơi đèn kéo quân") vì chưa có câu dân gian cổ nói thẳng đèn ông sao — giữ hay đổi? · `mua_lan.rel` có `chua_lang` (lân chạm trên đình chùa) hơi xa — giữ hay bỏ?
- *(06/12, tuần 11 mục 4)* Tên kỷ vật (mục 9.3) còn tạm; tranh Oger cụ thể cho từng thẻ chưa chọn.
- *(04/12, tuần 10 mục 4 → tuần 11)* *(06/12: có `lang_trung_thu` — phần cửa hàng đã xử lý; còn hàng / giá theo đèn lồng.)* **Cửa hàng riêng cho Làng** (đang dùng lại `cho_chua_lang`); thêm hàng / giảm giá theo đèn lồng (mục 5.5) chưa làm.
- ~~*(04/12, tuần 10 mục 4 → tuần 11)* **`index.html` +60,8 KB** (1 903 685 → 1 964 488 byte): chấp nhận hay cắt bớt?~~ *(04/12, tuần 11: **chấp nhận**, không cắt — **đã xử lý**. Ngưỡng mặc định +50 KB cho thẻ việc Codex giữ nguyên.)*
- *(04/12, tuần 10 mục 4)* Chưa ghi số liệu `qa_mobile`, bot và toàn bộ test sau mục 4; chưa rõ bot trên máy người dùng đã chạy bản `f73650a`.
- *(04/12, tuần 10 mục 3a)* **Chi tiết Ch.7** (map, AI vs AI 100 trận, bot) chưa được ghi đầy đủ ở GDD từ chat mục 2 — cần bổ sung khi có số liệu.

---

## 12.1 Đa ngôn ngữ (chốt 28/11)

- Ngôn ngữ: **tiếng Việt** (gốc) + **tiếng Anh**; sau này thêm **tiếng Trung** (tên theo gốc Hán Việt: 燈, 靈, 鎮…).
- Hạ tầng chuỗi chữ (`data/i18n/vi.json`, `en.json`, …; tên, danh hiệu, hội thoại, menu) làm ở **tuần 6**, trước khi viết chữ cho Ch.4–8; dịch toàn bộ ở tuần 12 (tốn hạn mức, báo trước).
- **Tên tiếng Anh là tên thuần**, đồng nghĩa hoặc gợi nhân vật dân gian có lore giống; không dùng tên Việt bỏ dấu; không lấy nhân vật có bản quyền (vd Joker của DC) — mục 11.
- *(06/12, tuần 11, Codex T11-2 / PR #4)* `tools/i18n_audit.js` (khóa thiếu hai chiều, tham số `{…}` lệch, en dài hơn vi > 60%, khóa có vẻ không dùng) + bài trong `test_i18n.js` (thiếu khóa / lệch tham số = fail): **874 khóa** mỗi ngôn ngữ, 0 thiếu, 0 lệch. Bảng thuật ngữ **`docs/codex/glossary-en.md`**. Sửa 4 lỗi ngữ pháp en; nhận 4/5 câu đề xuất (Nghỉ chân sau Ch.1, 2, 7; cutscene tháp cuối; thẻ Trung Thu). `qa_mobile en` 123/123.
- *(29/11)* `tools/qa_mobile.js` chạy cả `vi` và `en` (chữ tiếng Anh dài hơn): đạt 33/33 ở cả hai. *(02/12, sau khung trạng thái: vẫn 33/33 ở cả hai, 0 lỗi console.)* *(02/12, sau cơ chế quái mục 3: 33/33 ở cả hai, 0 lỗi console — trước khi ngẩng camera thêm 1,5° thì bản `main` sau mục 2 chỉ đạt 32/33.)* *(02/12, sau mục 5: 33/33 ở cả hai, 0 lỗi console.)* *(03/12, sau tuần 10 mục 1: **69/69** ở cả hai, 0 lỗi console.)* *(04/12, sau tuần 10 mục 3a: **85/85** ở cả hai, 0 lỗi console.)*
- *(02/12, tuần 8 mục 1)* Chỉ số tạm: −Thủ · −Trúng · +Sức · Khiên = −Def · −Hit · +Str · Shield.
- *(02/12, tuần 8 mục 3)* Nhãn cơ chế quái: Bị kéo xuống nước! · Lặn · Nổi lên · Tiếp sức = Dragged under! · Dives · Surfaces · Empowered.
- *(02/12, tuần 8 mục 5)* Nhãn: Mở rương · Tẩu thoát! · Thu hồi · Viện binh! · Chặn viện binh · Thăng class = Open chest / Opened · Escaped! · Recovered · Reinforcements! · Blocks reinforcements · Promote / Promotion.
- *(02/12, tuần 8 mục 5)* Class thăng: Trấn Đăng · Hỏa Đăng · Lão Tướng · Kép Đàn · Trạng Phét · Thợ Săn · Xạ Nỏ · Đèn Thiêng = Lamp Bulwark · Lamp Pyre · Old General · Strummer · Tall-Tale Master · Woodland Hunter · Crossbow Marksman · Sacred Lamp. Vật phẩm thăng: Ấn Đèn · Phách tre · Vuốt Kim Quy = Lantern Seal · Bamboo Clapper · Golden Turtle Claw.
- *(03/12, tuần 9 mục 4)* Lam Thủy, Pháp Sư Dòng Nước = Marina, the Tide Mage · class Pháp Thủy · Pháp Sư · Yêu Hồ = Tide Mage · Mage · Fox Fiend · Pháp sư Viện = Order Mage · vũ khí Giọt sét · Mị hồ = Spark Drop · Fox Glamour · kỹ năng Triều · Cuốn · Sương Mát · Sét Ướt = Tide · Undertow · Cool Mist · Wet Lightning · map Đầm Hồ tinh = Fox Spirit Marsh · Ch.5 — Đầm Hồ Tinh = Ch.5 — The Fox Spirit Marsh.
- *(03/12, tuần 10 mục 1)* Sơn Nhạn, Pháp Sư Dòng Núi = Petra, the Stone Mage · Vô Minh, Đăng Sư Viện = Nox, Master of the Lantern Order · class Pháp Sơn · Yêu Mộc · Yêu Miêu · Quỷ Xác = Stone Mage · Wood Fiend · Cat Fiend · Corpse Fiend · loại vũ khí Đất đá = Earth · vũ khí Đá phép · Rễ quất · Vuốt mèo = Rune Stone · Lashing Root · Cat Claw · kỹ năng Dựng Vách · Nâng Đất · Thạch Giáp · Đá Lở = Raise Wall · Uplift · Stone Skin · Rockslide · chỉ số tạm +Thủ = +Def · nút / nhãn Chặt rễ · Xác dậy! · Còn tiếp = Cut roots · The dead rise! · To be continued · Ch.6 — Rễ Mộc Tinh = Ch.6 — Roots of the Wood Spirit.
- *(04/12, tuần 10 mục 3a)* Ch.8 — Đêm Trung Thu = Ch.8 — Mid-Autumn Night · Hộ Đăng, Đăng Sư hộ vệ Vô Minh = Lampwarden, Lampbearer guard of Nox · Thủy triều · Đèn lồng (của dân) = Tide · (Villagers') Lanterns · nhãn Nước cuốn! = Swept away! · hiệu ứng đèn soi sương · +Sức · +Thủ = clears fog · +Str · +Def · Còn tiếp: Ch.8 · Hiệp 2 = To be continued: Ch.8 · Round 2.
- *(04/12, tuần 10 mục 3b-1)* Ngư tinh · Thuồng luồng = Fish Spirit · River Serpent · danh hiệu Yêu biển · boss cuối / Yêu sông = Sea fiend · final boss / River fiend · class Yêu Ngư · Yêu Luồng = Sea Fiend · Serpent Fiend · vũ khí Sóng dữ · Đuôi quật = Wild Surge · Tail Lash · nhãn Cầu sập! · Triều cường! = Bridge down! · Surge! · nút Sang hiệp N = Round N.
- *(06/12, tuần 11 mục 4)* Tên dân gian trong chữ en **viết không dấu** (Lac Long Quan, Au Co, Co Loa, King An Duong, Hung king, Lady Hang, Xam singing) — `test_i18n` cấm chữ có dấu trong en. **Chú Cuội dân gian = the Moon Boy** ("Cuoi" bị cấm trong en; Cuội của đội vẫn là Jack, "Jack takes after him"). Thẻ mới: Con Rồng cháu Tiên = Dragon and Fairy · Lúa nước = Wet rice · Hát xẩm = Xam singing · Chợ phiên = Market days · Chùa làng = Village pagoda · Trấn yểm = Warding · Sơn Tinh – Thủy Tinh = Mountain and Water · Cây đa đầu làng = The village banyan · Rằm tháng Bảy = The seventh full moon · Chị Hằng = Lady Hang of the Moon · Múa lân = Lion dance.
- *(06/12, tuần 12, PR #15)* Chữ dài `.body` en cũng không dùng tên Việt bỏ dấu bị `test_i18n` chặn (Linh, Tran, Cuoi…): Lĩnh Nam chích quái = **Strange Tales of the South** · hoàng tử Trần Quốc Đĩnh = **Prince Quoc Dinh of the 13th-century royal house** · chú Cuội = the Moon Boy. *(PR #16)* Kim Quy = the Golden Turtle · Thăng Long tứ trấn = four guardian temples · Kinh Vu Lan Bồn = Ullambana Sutra · Khoa học = Science. Nguồn: Ca dao · Tục ngữ · Thành ngữ · Đồng dao · Truyện cổ tích · Lời kể dân gian · Tục lệ = Folk verse · Proverb · Idiom · Children's rhyme · Folk tale · Oral tradition · Custom. *(PR #17)* Thần thoại Trung Hoa = Chinese myth · cung Quảng Hàn = Palace of Vast Cold · cá Ông = Lord Fish · Bạch Long Vĩ = "White Dragon's Tail"; tránh cả chữ **Tran** khi nói triều Trần ("Tran-dynasty" bị `test_i18n` chặn → viết "medieval soldiers").
- *(04/12, tuần 10 mục 4)* Lửa trại · Chợ · Làng = Campfire · Market · Village · Trò chuyện · Cửa hàng · Sổ tay (dân gian) · Xem đội · Túi đồ · Thăng class · Mua · Bán = Talk · Shop · Folklore (notebook) · Team · Bags · Promote · Buy · Sell. Tên 7 lần nghỉ và thẻ Sổ tay: i18n (tạm).

| Tiếng Việt | Tiếng Anh |
|---|---|
| Đăng, Người Giữ Đèn | Lucian, the Lamp Warden |
| Linh, Đèn Sống | Ember, the Living Lamp |
| Lão tướng Trấn | Old Garrick |
| Cuội, Kẻ Nói Phét | Jack, the Teller of Tall Tales |
| Hùng Nỏ | Tell |
| Mèo | Kit |
| Sư Không | Brother Nil |
| Lam Thủy | Marina |
| Sơn Nhạn | Petra |
| Vô Minh | Nox |
| Đăng Viện | the Lantern Order |
| Ma da · Ma trành · Hùm tinh · Ma đè · Ma trơi | Riverwraith · Tiger Thrall · Tiger Spirit · Mara · Will-o'-wisp |
| Hồ tinh *(tuần 9 mục 4)* | Fox Spirit |
| Mộc tinh · Miêu quỷ · Quỷ nhập tràng *(tuần 10 mục 1)* | Wood Spirit · Cat Fiend · Hollow Corpse |
| Hộ Đăng *(tuần 10 mục 3a)* | Lampwarden |
| Ngư tinh · Thuồng luồng *(tuần 10 mục 3b-1)* | Fish Spirit · River Serpent |

---

## 13. Tài liệu tham khảo

- Cinderwatch: github.com/kevintngo/cinderwatch (nền kỹ thuật)
- GSAP: github.com/greensock/GSAP (hoạt ảnh hiển thị, Timeline; bản 3.15.1 lõi; giấy phép riêng gsap.com/standard-license, không phải MIT)
- majidmanzarpour/threejs-game-skills (MIT): tham khảo checklist UI mobile, sửa lỗi/hiệu năng, QA + bot chơi thử — không cài; đã rút checklist ở tuần 6 (`tools/CHECKLIST-0.1.md`)
- 1391819/interactive-low-poly-environment (MIT): shader lửa trại, đom đóm, mặt nước — tham khảo tuần 7
- eliemichel/PolyworldJs (CC BY 4.0): rừng low-poly sinh bằng code + instancing — tham khảo tuần 7 (mục 3: chỉ ý tưởng instancing, không lấy code)
- Kenney (isometric tiles/nhân vật): chỉ tham khảo tỷ lệ khối và bố cục trên ô
- excaliburjs/sample-tactics: ví dụ game chiến thuật kiểu Advance Wars (vòng lượt, AI)
- sviridoff/tactical-rpg: bản thử FE Heroes bằng JS (UI dự báo, thao tác mobile)
- Gollops Star: game chiến thuật three.js có giao diện mobile (tham khảo cảm giác)
- Fire Emblem Wiki: đối chiếu công thức
- D&D SRD 5.1 (CC-BY-4.0): tên/cơ chế class
- 5 bài phân tích (FE GBA phần 1–3, Advance Wars GBA, FFTA): giữ trên máy, đính kèm khi cần
