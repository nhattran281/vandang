// ===== Vân Đăng · Tạo hình nhóm YÊU THÚ (tuần 7 mục 1, GDD 7 + 8) =====
// Chỉ là phần vẽ. Yêu thú / boss to hẳn quân thường, dáng thú bốn chân, màu và hoa văn rõ từ xa; u ám, không máu me.
// Dạng theo look.form (data/units.json): hum (Hùm tinh — hổ già vằn sẫm như than, mắt lân tinh, khói đen bốc từ vằn) ·
// meo (Miêu quỷ) · moc (Mộc tinh, đứng yên — veMoc), tuần 10 mục 1 ·
// ho (Hồ tinh, tuần 9 mục 4 — cáo trắng bạc ánh tím, mõm dài tai nhọn, mắt hồng tím phát sáng, 5 đuôi xòe như quạt, đầu đuôi tan thành
// khói ma; 3 đốm hồ hỏa hồng tím bay quanh). Thiết kế gốc theo truyền thuyết Hồ tinh Hồ Tây; không theo nhân vật cáo chín đuôi nào có bản quyền.
const HY = {};

function initHinhYeu() {
  const fur = C(0xc8681c), furL = C(0xe08a30), belly = C(0xe8d8b8), vang = C(0x141010), eye = C(0xc8ff60);
  const B = (f, cap, rad, o = {}) => new PartBatch(f, cap, Object.assign({ rad }, o));
  // Vằn: dải sẫm quấn ngang lưng và hông (mỗi dải = 3 hộp mỏng nối thành chữ V ngược)
  const stripes = (S, zs, r, y0, wid) => { for (const z of zs) { S.box(.05, .03, wid, 0, y0 + r * .98, z, vang, { jit: 0, r: [0, 0, 0] }); for (const s of [-1, 1]) S.box(.03, r * .9, wid * .9, s * r * .82, y0 + r * .35, z + .02, vang, { jit: 0, r: [.15, 0, s * .45] }); } };
  HY.hum = {
    body: B(S => {
      S.ico(.27, 0, .02, -.05, fur, { sc: [.85, .82, 1.6], d: 1, c2: [belly[0], belly[1], belly[2], v => smooth(-.05, -.22, v.y)] });
      S.ico(.277, 0, .079, .3, furL, { sc: [1.05, 1.02, .9], d: 1, c2: [belly[0], belly[1], belly[2], v => smooth(-.02, -.2, v.y)] });
      stripes(S, [-.4, -.28, -.16, -.04, .08, .2], .22, .03, .05);
      S.box(.16, .05, .1, 0, .26, .32, vang, { jit: 0 });   // gáy sẫm
    }, 3, .4),
    head: B(S => {
      for (const sd of [-1, 1]) {
        S.cone(.023, .092, sd * .071, -.131, .243, belly, { n: 4, r: [PI, 0, sd * .12] });
        S.seg([sd * .051, .086, .195], [sd * .135, .118, .142], .031, .034, vang, { n: 5, jit: 0 });
      }
      S.ico(.111, 0, -.137, .196, vang, { d: 0, sc: [1.08, .5, .93] });
      S.ico(.2, 0, 0, 0, furL, { sc: [1.05, .9, 1], d: 1 });
      for (const s of [-1, 1]) S.ico(.12, s * .15, -.06, .02, belly, { sc: [.8, 1, .9], d: 1 });   // má bạc
      S.box(.18, .12, .16, 0, -.07, .17, belly, { jit: 0 }); S.box(.08, .05, .04, 0, -.02, .26, C(0x2a1a18), { jit: 0 });
      S.box(.16, .04, .14, 0, -.15, .15, C(0x3a2020), { jit: 0 });
      for (const s of [-1, 1]) { S.cone(.06, .09, s * .13, .17, -.03, fur, { n: 4 }); S.box(.068, .036, .02, s * .082, .062, .196, eye, { emis: 1.4, jit: 0, r: [0, 0, s * .3] }); S.seg([s * .115, .075, .19], [s * .23, .15, .08], .016, .002, eye, { n: 3, emis: .8 }); S.box(.025, .1, .02, s * .05, .13, .17, vang, { jit: 0, r: [0, 0, s * .4] }); }
      S.box(.03, .12, .02, 0, .14, .16, vang, { jit: 0 });
    }, 3, .25),
    leg: B(S => {
      S.seg([0, 0, 0], [0, -.24, -.02], .085, .065, fur, { n: 6 }); S.seg([0, -.24, -.02], [0, -.44, .02], .06, .055, furL, { n: 6 });
      S.box(.03, .05, .12, 0, -.16, .0, vang, { jit: 0, r: [.3, 0, 0] }); S.box(.12, .06, .15, 0, -.46, .05, belly, { jit: 0 });
    }, 12, .1, { shadow: true }),
    tail: B(S => { let p = [0, 0, 0]; for (let i = 1; i <= 5; i++) { const q = [0, -.12 * i + Math.sin(i * .9) * .05, -.1 * i]; S.seg(p, q, .045 - i * .004, .04 - i * .004, i & 1 ? vang : fur, { n: 5 }); p = q; } S.ico(.04, p[0], p[1], p[2], vang, { d: 0 }); }, 3, .1, { shadow: false }),
    // khói đen bốc từ vằn (bán trong suốt, dùng vật liệu ma)
    smoke: B(S => { S.ico(.095, 0, 0, 0, C(0x0e0c10), { d: 0, jit: 0 }); S.ico(.055, .07, .09, -.04, C(0x1a141e), { d: 0, jit: 0 }); }, 24, .15, { mat: MAT.ma, shadow: false }),
    bom: B(S => {   // bờm gai sẫm dựng trên gáy — dấu hiệu hổ đã thành tinh
      for (let i = 0; i < 6; i++) { const z = .42 - i * .1, h = .24 - Math.abs(i - 2) * .033; S.seg([0, .2, z], [0, .2 + h, z - .13], .05, .003, vang, { n: 4 });
        for (const sd of [-1, 1]) S.seg([sd * .11, .17, z - .03], [sd * .22, .17 + h * .65, z - .17], .038, .003, vang, { n: 4 }); }
    }, 3, .45),
  };
  // Hồ tinh: cáo trắng bạc ánh tím — thân thon dài, ngực trắng, chân mảnh sẫm dần, đuôi to xù; mắt + đầu đuôi + hồ hỏa phát sáng hồng tím.
  const bac = C(0xd8d4e4), bacD = C(0xa49cba), tim = C(0x6c5a8e), nguc = C(0xf4f0f6), mat = C(0xff70d0), ho = C(0xff8ae0);
  HY.ho = {
    tails: 5,
    body: B(S => {
      for (const sd of [-1, 1])
        S.seg([sd * .069, .226, .352], [sd * .235, .165, .196], .083, .008, bacD, { n: 4 });
      S.ico(.22, 0, .02, -.04, bac, { sc: [.8, .78, 1.75], d: 1, c2: [nguc[0], nguc[1], nguc[2], v => smooth(-.04, -.2, v.y)] });
      S.ico(.2, 0, .08, .28, bac, { sc: [.85, .95, .85], d: 1, c2: [nguc[0], nguc[1], nguc[2], v => smooth(.0, -.18, v.y)] });
      S.ico(.12, 0, .2, .36, nguc, { sc: [1.1, .9, .8], d: 1 });   // lông cổ xù
      for (const z of [-.3, -.12, .06]) S.box(.04, .02, .08, 0, .23, z, tim, { jit: 0 });   // dải lông tím dọc sống lưng
    }, 2, .36),
    head: B(S => {
      S.ico(.16, 0, 0, 0, bac, { sc: [1, .85, 1], d: 1 });
      S.cone(.09, .22, 0, -.04, .17, bac, { n: 6, r: [HPI, 0, 0] }); S.ico(.03, 0, -.04, .29, C(0x1a1420), { d: 0, jit: 0 });   // mõm dài + mũi
      for (const s of [-1, 1]) { S.cone(.055, .2, s * .085, .17, -.02, bac, { n: 4, r: [-.15, 0, s * -.2] }); S.cone(.03, .12, s * .085, .16, .0, tim, { n: 4, r: [-.15, 0, s * -.2] });   // tai nhọn, lòng tai tím
        S.box(.05, .022, .02, s * .065, .045, .12, mat, { emis: 1.8, jit: 0, r: [0, 0, s * .35] }); S.ico(.07, s * .1, -.06, .05, nguc, { sc: [.7, .9, .9], d: 0 }); }   // mắt xếch phát sáng · má trắng
    }, 2, .22),
    leg: B(S => {
      S.seg([0, 0, 0], [0, -.24, -.03], .06, .045, bac, { n: 6 }); S.seg([0, -.24, -.03], [0, -.44, .01], .04, .032, bacD, { n: 6 });
      S.box(.07, .04, .1, 0, -.46, .03, tim, { jit: 0 });
    }, 8, .1, { shadow: true }),
    tail: B(S => {   // đuôi xù cong lên như ngọn lửa, vạt tím trước chót trắng cho 5 đuôi tách nhau
      let p = [0, 0, 0], radius = .04;
      for (const [y, z, next, color] of [[.07, -.17, .07, bacD], [.18, -.33, .115, bac], [.33, -.45, .125, bac], [.48, -.5, .095, tim], [.59, -.48, .065, nguc], [.72, -.39, .004, nguc]]) {
        const q = [0, y, z];
        S.seg(p, q, radius, next, color, { n: 7 });
        p = q; radius = next;
      }
    }, 10, .25, { shadow: false }),
    wisp: B(S => { S.ico(.06, 0, 0, 0, ho, { d: 0, jit: 0, emis: 2.4 }); }, 12, .07, { mat: MAT.ma, shadow: false }),   // hồ hỏa + khói đầu đuôi
  };
  // Miêu quỷ (tuần 10 mục 1): mèo đen gầy gò, lưng cong vồng, tai nhọn rách, mắt vàng lục phát sáng to, đuôi dài chẻ đôi ở chót,
  // khói tím ma bốc nhẹ từ sống lưng. Dân gian: mèo đen nhảy qua xác thì xác bật dậy — thiết kế gốc, không theo nhân vật mèo nào có bản quyền.
  const den = C(0x221e2c), denL = C(0x38324a), tim2 = C(0x7a4aa0), mat2 = C(0xd8ff50);
  HY.meo = {
    body: B(S => {
      for (const z of [-.21, -.04, .13])
        S.seg([0, .31, z], [0, .44 - Math.abs(z) * .22, z - .074], .037, .005, denL, { n: 4 });
      S.ico(.2, 0, .06, -.04, den, { sc: [.72, .8, 1.5], d: 1, deform: v => { v.y += .16 * Math.cos(v.z * 4); } });   // lưng cong vồng
      S.ico(.16, 0, .1, .26, denL, { sc: [.8, .9, .85], d: 1 });
      for (const z of [-.22, -.06, .1]) S.box(.035, .05, .05, 0, .3 + .04 * Math.cos(z * 4), z, tim2, { jit: 0, r: [.3, 0, 0] });   // lông dựng dọc sống lưng
    }, 4, .32),
    head: B(S => {
      S.ico(.15, 0, 0, 0, den, { sc: [1.05, .9, .95], d: 1 });
      S.box(.1, .07, .08, 0, -.05, .12, denL, { jit: 0 });
      for (const s of [-1, 1]) { S.cone(.06, .14, s * .09, .15, -.02, den, { n: 4, r: [-.1, 0, s * -.25] }); S.box(.02, .05, .02, s * .1, .19, .0, tim2, { jit: 0 });   // tai nhọn, mép rách
        S.ico(.05, s * .065, .04, .12, mat2, { d: 0, jit: 0, emis: 1.9, sc: [1.13, .57, .7] }); S.box(.008, .04, .01, s * .065, .03, .15, C(0x080808), { jit: 0 }); }   // mắt to phát sáng, đồng tử dọc
      for (const s of [-1, 1]) for (const k of [0, 1]) S.seg([s * .05, -.05, .14], [s * .2, -.04 - k * .04, .16], .004, .002, C(0xb8b0c8), { n: 2, jit: 0 });   // ria
    }, 4, .2),
    leg: B(S => { S.seg([0, 0, 0], [0, -.22, -.02], .045, .035, den, { n: 5 }); S.seg([0, -.22, -.02], [0, -.42, .02], .032, .028, denL, { n: 5 }); S.box(.06, .03, .08, 0, -.44, .03, den, { jit: 0 }); }, 16, .08, { shadow: true }),
    tail: B(S => { let p = [0, 0, 0]; for (let i = 1; i <= 6; i++) { const q = [0, .07 * i + Math.sin(i * .9) * .06, -.08 * i]; S.seg(p, q, .03, .026, den, { n: 4 }); p = q; }
      for (const s of [-1, 1]) S.seg(p, [s * .07, p[1] + .1, p[2] - .05], .022, .006, tim2, { n: 3 }); }, 4, .2, { shadow: false }),   // chót đuôi chẻ đôi ánh tím
    smoke: B(S => { S.ico(.06, 0, 0, 0, C(0x3a2050), { d: 0, jit: 0, emis: .4 }); }, 16, .07, { mat: MAT.ma, shadow: false }),
  };
  // Ngư tinh (boss cuối Ch.8, tuần 10 mục 3b-2): cá thành tinh cổ dưới biển làng chài — đầu bẹt rộng, miệng ngoác (răng nhỏ, không máu me),
  // 2 râu dài như râu cá trê đầu râu phát sáng lam ngọc, vảy chàm sẫm viền đồng, vây lưng gai rách màu nâu đỏ, hà bám + rong trên lưng,
  // mắt vàng đục phát sáng. Nổi nửa người trên mặt nước, đuôi vẫy; đánh = trồi lên, há miệng. Thiết kế gốc theo truyền thuyết Ngư Tinh biển Đông.
  const chamN = C(0x3a7280), chamL = C(0x5a98a0), dong = C(0xd8a850), bungN = C(0xe8e2c4), vay = C(0xb84c38), matN = C(0xffe070), rau = C(0x70ffd8), ha = C(0xe8e0c8), rong = C(0x4a8a3a);   // sáng hơn để đọc rõ trong đêm Trung Thu
  HY.ngu = {
    fish: true,
    body: B(S => {
      S.ico(.3, 0, 0, 0, chamN, { sc: [.95, .72, 1.5], d: 1, c2: [bungN[0], bungN[1], bungN[2], v => smooth(-.06, -.22, v.y)] });
      for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {   // vảy: hàng tấm viền đồng hai bên sườn
        const z = .3 - k * .16, y = .1 - r * .08; S.box(.012, .07, .1, s * (.27 - r * .02) * Math.cos(z * 1.1), y, z, (r + k) & 1 ? dong : chamL, { jit: 0, r: [0, s * .25, 0], emis: (r + k) & 1 ? .35 : 0 }); }
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) S.ico(.022, s * .265 * Math.cos((.32 - k * .13) * 1.1), .02, .32 - k * .13, rau, { d: 0, jit: 0, emis: 2 });   // đường bên phát sáng lam ngọc
      for (const [x, z] of [[.1, .05], [-.06, -.15], [.04, .25], [-.12, .18]]) S.ico(.035, x, .2, z, ha, { d: 0, sc: [1, .6, 1] });   // hà bám
      for (const [x, z] of [[-.08, -.05], [.12, -.25]]) S.seg([x, .18, z], [x * 1.6, .05, z - .12], .02, .006, rong, { n: 3 });         // rong
    }, 2, .45),
    head: B(S => {
      for (const sd of [-1, 1])
        S.seg([sd * .27, .124, .166], [sd * .124, .148, .229], .050, .039, chamN, { n: 5 });
      S.ico(.27, 0, 0, 0, chamL, { sc: [1.35, .66, 1.07], d: 1, c2: [bungN[0], bungN[1], bungN[2], v => smooth(-.02, -.16, v.y)] });
      S.ico(.2, 0, -.07, .15, C(0x241416), { sc: [1.2, .22, .8], d: 1, jit: 0 });   // khoang miệng
      S.seg([-.25, -.04, .2], [0, -.045, .31], .022, .028, dong, { n: 5 }); S.seg([0, -.045, .31], [.25, -.04, .2], .028, .022, dong, { n: 5 });   // môi trên viền đồng, cong
      for (let i = 0; i < 6; i++) S.cone(.015, .06, -.16 + i * .064, -.08, .3 - Math.abs(i - 2.5) * .02, ha, { n: 3, r: [PI, 0, 0] });   // răng nhỏ
      for (const s of [-1, 1]) {
        S.ico(.095, s * .2, .12, .09, chamN, { d: 1 }); S.ico(.065, s * .215, .15, .14, matN, { d: 1, jit: 0, emis: 2 }); S.box(.018, .07, .02, s * .22, .155, .202, C(0x1a1208), { jit: 0 });
        S.seg([s * .1, .21, .16], [s * .34, .24, .02], .035, .006, vay, { n: 4 });   // mắt lồi, đồng tử dọc, gờ mày gai
        let p = [s * .2, -.04, .2]; for (let k = 1; k <= 4; k++) { const q = [s * (.2 + k * .1), -.06 - k * .05 + Math.sin(k) * .03, .2 + k * .05 - k * k * .02]; S.seg(p, q, .018 - k * .003, .014 - k * .003, k < 4 ? chamL : rau, { n: 3, emis: k < 4 ? 0 : 1.6 }); p = q; }
        S.ico(.035, p[0], p[1], p[2], rau, { d: 0, jit: 0, emis: 2.6 });   // đầu râu phát sáng
      }
    }, 2, .35),
    jaw: B(S => { S.ico(.2, 0, -.035, .1, chamN, { sc: [1.2, .3, .75], d: 1, c2: [bungN[0], bungN[1], bungN[2], v => smooth(-.01, -.05, v.y)] }); for (let i = 0; i < 7; i++) S.cone(.014, .055, -.17 + i * .057, .035, .21 - Math.abs(i - 3) * .014, ha, { n: 3 }); }, 2, .25),
    chan: B(S => {   // chân đốt kiểu rết: gốc ở sườn, chìa ra (+x) rồi quặp xuống
      S.seg([0, 0, 0], [.14, .055, 0], .034, .026, vay, { n: 5 }); S.ico(.032, .14, .055, 0, dong, { d: 0 }); S.seg([.14, .055, 0], [.24, -.13, .02], .025, .004, ha, { n: 4 });
    }, 28, .2),
    dorsal: B(S => {   // vây lưng: gai xương + màng rách
      for (let i = 0; i < 6; i++) { const z = .28 - i * .13, h = .39 - Math.abs(i - 2) * .058; S.seg([0, .18, z], [0, .18 + h, z - .06], .022, .006, ha, { n: 3 }); S.box(.012, h * (i % 2 ? .7 : .9), .12, 0, .18 + h * .4, z - .06, vay, { jit: 0, r: [-.3, 0, 0], emis: .25 }); }
    }, 2, .35),
    tail: B(S => { S.ico(.2, 0, 0, -.14, chamN, { sc: [.8, .65, 1.4], d: 1, c2: [bungN[0], bungN[1], bungN[2], v => smooth(-.05, -.16, v.y)] }); for (const z of [-.05, -.2]) S.box(.18, .012, .05, 0, .12, z, dong, { jit: 0 }); }, 2, .3),
    fin: B(S => { for (const s of [-1, 1]) S.box(.012, .34, .22, 0, s * .16, -.14, vay, { jit: 0, r: [s * .55, 0, 0] }); S.box(.014, .1, .1, 0, 0, -.04, chamN, { jit: 0 }); }, 2, .3),
    pec: B(S => { S.box(.2, .012, .14, .1, 0, 0, vay, { jit: 0 }); for (let i = 0; i < 3; i++) S.box(.18, .016, .012, .1, .006, -.05 + i * .05, ha, { jit: 0 }); }, 4, .15),
  };
  // Thuồng luồng (boss phụ Ch.8, tuần 10 mục 3b-2): rắn nước khổng lồ của sông — thân dài ô liu sẫm loang đốm, bụng vàng nhạt có khía,
  // gai sống lưng xanh ngọc, đầu dẹt có 2 sừng ngắn màu xương + râu, mắt cam phát sáng. Thân uốn thành các khúc trồi lên khỏi mặt nước,
  // đầu ngẩng cao; đánh = đầu mổ tới. Thiết kế gốc theo truyện thuồng luồng sông nước Việt (không theo rồng / thủy quái có bản quyền).
  const oliu = C(0x5a7a5a), oliuL = C(0x7a9a70), bungL = C(0xe4d496), ngoc = C(0x5ae0a8), xuong = C(0xeee2c4), matL = C(0xff8a3a);   // sáng hơn để đọc rõ trong đêm
  HY.luong = {
    serpent: true, segs: 11,
    seg: B(S => {
      S.ico(.17, 0, 0, 0, oliu, { sc: [1, .85, 1.45], d: 1, c2: [bungL[0], bungL[1], bungL[2], v => smooth(-.03, -.12, v.y)] });
      for (const [x, z] of [[.08, .05], [-.07, -.08]]) S.ico(.04, x, .08, z, oliuL, { d: 0, sc: [1, .4, 1.3] });   // đốm loang
      S.seg([0, .104, .078], [0, .244, -.056], .043, .006, ngoc, { n: 4, emis: .62 });   // gai sống lưng (ánh ngọc)
      for (const z of [-.12, 0, .12]) S.box(.16, .01, .012, 0, -.115, z, C(0x8a7a48), { jit: 0 });   // khía bụng
      for (const s of [-1, 1]) S.ico(.02, s * .13, .04, 0, ngoc, { d: 0, jit: 0, emis: 1.6 });   // đốm ngọc hai bên sườn (đọc rõ thân trong đêm)
    }, 12, .25),
    head: B(S => {
      for (const sd of [-1, 1]) {
        S.seg([sd * .055, .086, .162], [sd * .135, .112, .051], .033, .026, oliu, { n: 5 });
      }
      S.ico(.17, 0, 0, 0, oliuL, { sc: [1, .7, 1.25], d: 1, c2: [bungL[0], bungL[1], bungL[2], v => smooth(-.02, -.1, v.y)] });
      S.ico(.1, 0, -.03, .17, oliu, { sc: [1.1, .7, 1.2], d: 1 });   // mõm
      S.box(.16, .02, .12, 0, -.07, .18, C(0x16100c), { jit: 0 });
      for (const s of [-1, 1]) {
        S.ico(.045, s * .1, .06, .07, matL, { d: 0, jit: 0, emis: 3 });
        S.seg([s * .07, .1, -.04], [s * .12, .26, -.16], .025, .008, xuong, { n: 4 });   // sừng ngắn
        S.seg([s * .07, -.05, .25], [s * .24, -.12, .2], .008, .003, xuong, { n: 3 }); S.seg([s * .24, -.12, .2], [s * .32, -.22, .1], .005, .002, xuong, { n: 3 });   // râu
        S.box(.012, .1, .08, s * .13, .02, -.1, ngoc, { jit: 0, r: [0, s * .5, s * .3] });   // mang / vây tai
      }
      for (let i = 0; i < 3; i++) S.cone(.03, .1, 0, .12, -.06 - i * .08, ngoc, { n: 4, r: [-.6, 0, 0], emis: .9 });
    }, 2, .3),
  };
  // Mộc tinh: mắt nằm sâu dưới gờ vỏ, cành tách nhánh và tán tím bất đối xứng.
  const vo = C(0x604733), voL = C(0x88664c), voD = C(0x301e1a), reu = C(0x545f32);
  const la = C(0x4e365e), laL = C(0x755184), matM = C(0xffb554);
  HY.moc = {
    tree: true,
    trunk: B(S => {
      S.seg([0, 0, 0], [-.06, .62, .02], .43, .32, vo, { n: 8, l: L_WOOD });
      S.seg([-.06, .62, .02], [.04, 1.24, .04], .33, .29, vo, { n: 8, l: L_WOOD });
      S.seg([.04, 1.24, .04], [-.07, 1.77, -.02], .29, .19, vo, { n: 7, l: L_WOOD });
      for (const sd of [-1, 1]) {
        S.seg([sd * .34, .04, .20], [sd * .25, .63, .23], .075, .05, voL, { n: 5, l: L_WOOD });
        S.seg([sd * .25, .63, .23], [sd * .10, .91, .316], .05, .027, voL, { n: 5, l: L_WOOD });
        S.seg([sd * .03, 1.05, .365], [sd * .251, 1.18, .33], .057, .076, voL, { n: 5, l: L_WOOD });
        S.box(.151, .073, .05, sd * .119, 1.042, .344, voD, { jit: 0, r: [0, sd * .22, sd * .24] });
        S.box(.108, .024, .026, sd * .12, 1.042, .376, matM, { emis: 1.65, jit: 0, r: [0, sd * .22, sd * .24] });
      }
      const khe = C(0x140d12);
      S.seg([-.154, .793, .293], [-.017, .86, .349], .022, .033, khe, { n: 4, jit: 0 });
      S.seg([-.017, .86, .349], [.145, .752, .303], .033, .011, khe, { n: 4, jit: 0 });
      for (const [x, y, z] of [[-.29, .29, .29], [.23, .49, .24], [-.22, 1.25, .18]])
        S.ico(.114, x, y, z, reu, { d: 0, sc: [1, 1.4, .45] });
    }, 1, .64),
    crown: B(S => {
      for (const [x, y, z] of [[-.72, 1.85, .04], [.73, 1.75, -.16], [-.18, 2.15, -.1], [.15, 1.88, -.5]])
        S.seg([-.04, 1.52, 0], [x, y, z], .13, .044, vo, { n: 5, l: L_WOOD });
      for (const [x, y, z, r, c] of [[-.68, 1.9, .05, .43, laL], [.68, 1.82, -.16, .43, la], [-.21, 2.13, -.11, .48, la], [.13, 2.25, .02, .35, laL], [.09, 1.87, -.47, .31, la], [.3, 1.82, .27, .31, laL]])
        S.ico(r, x, y, z, c, { d: 1, sc: [1.23, .42, 1], sway: .19 });
    }, 1, 1.16),
    arm: B(S => {
      S.seg([0, 0, 0], [0, -.13, .37], .115, .082, vo, { n: 6, l: L_WOOD });
      S.seg([0, -.13, .37], [.025, -.35, .67], .082, .035, vo, { n: 5, l: L_WOOD });
      for (const sd of [-1, 1]) {
        const fork = [sd * .12, -.22, .66];
        S.seg([0, -.20, .46], fork, .057, .029, voL, { n: 5, l: L_WOOD });
        S.seg(fork, [sd * .23, -.31, .82], .029, .006, voD, { n: 4, l: L_WOOD });
      }
    }, 2, .58),
    root: B(S => {
      S.seg([0, .38, 0], [.04, .17, .43], .16, .104, vo, { n: 5, l: L_WOOD });
      S.seg([.04, .17, .43], [-.06, .03, .84], .104, .034, voL, { n: 5, l: L_WOOD });
      S.seg([.04, .15, .43], [.21, .018, .73], .067, .015, voD, { n: 4, l: L_WOOD });
    }, 6, .56, { shadow: true }),
  };
}

// Mộc tinh: đứng yên — tán và cành đung đưa chậm; đánh = hai cành quất tới; trúng đòn = thân rung, tán xao động.
function veMoc(e, K) {
  const s = e.scale || 1, fl = e.flash || 0, d = e.dim || null, t = SH.uTime.value + (e.lseed || 0);
  const at = e.atk >= 0 ? Math.sin(e.atk * PI) : 0, fz = e.flinch || 0, sw = Math.sin(t * .7) * .03;
  const M0 = xf(_M[0], null, e.x, e.y, e.z, sw + at * .12 - fz * .1, e.yaw, Math.sin(t * .5) * .02 + fz * .05 * Math.sin(t * 30), s * .62, s * .62, s * .62);
  K.trunk.put(M0, fl, d);
  K.crown.put(xf(_M[1], M0, 0, 0, 0, Math.sin(t * .9) * .03 - at * .05, 0, Math.sin(t * .8) * .03 + fz * .06, 1, 1, 1), fl, d);
  for (const sd of [-1, 1]) K.arm.put(xf(_M[sd > 0 ? 2 : 3], M0, sd * .27, 1.18, .01, .11 + Math.sin(t * 1.1 + sd) * .1 - at * 1.3 + fz * .4, sd * .76, sd * .26), fl, d);
  for (let i = 0; i < 6; i++) K.root.put(xf(_M[4 + i], M0, 0, 0, 0, 0, i / 6 * TAU + .25, 0), fl, d);
  RIGOUT.torch.set(0, 1.0, .3).applyMatrix4(M0);
  return M0;
}

// Đi bốn chân (chéo nhau), đuôi quất; đánh = chồm lên vồ (thân ngửa, hai chân trước vươn); trúng đòn = giật đầu.
function veYeu(e, look) {
  if (HY[look.form] && HY[look.form].tree) return veMoc(e, HY[look.form]);   // Mộc tinh (tuần 10 mục 1)
  if (HY[look.form] && HY[look.form].fish) return veNgu(e, HY[look.form]);      // Ngư tinh (tuần 10 mục 3b-2)
  if (HY[look.form] && HY[look.form].serpent) return veLuong(e, HY[look.form]); // Thuồng luồng (tuần 10 mục 3b-2)
  const K = HY[look.form] || HY.hum, s = e.scale || 1, fl = e.flash || 0, d = e.dim || null, ph = e.ph, mv = e.mv, g = Math.sin(ph * 2), t = SH.uTime.value + (e.lseed || 0);
  const at = e.atk >= 0 ? Math.sin(e.atk * PI) : 0, fz = e.flinch || 0, fw = at * .22 * s;
  const breathe = Math.sin(t * 1.6) * .012;
  const M0 = xf(_M[0], null, e.x + Math.sin(e.yaw) * fw, e.y + (.5 + Math.abs(g) * .05 * mv + at * .18 + breathe) * s, e.z + Math.cos(e.yaw) * fw, g * .06 * mv - at * .45 - fz * .25, e.yaw, 0, s, s, s);
  K.body.put(M0, fl, d);
  K.head.put(xf(_M[1], M0, 0, .14, .5, .1 + at * .3 - fz * .5 + Math.sin(t * .8) * .04, Math.sin(t * .5) * .12 * (1 - mv), 0), fl, d);
  for (let i = 0; i < 4; i++) {
    const fr = i < 2, sd = (i & 1) ? -1 : 1, a = Math.sin(ph * 2 + (fr ? 0 : 2.6) + (sd > 0 ? 0 : PI)) * .8 * mv - (fr ? at * 1.2 : -at * .3);
    K.leg.put(xf(_M[4 + i], M0, sd * .16, -.08, fr ? .3 : -.36, a, 0, 0), fl, d);
  }
  if (K.tails) {   // Hồ tinh: nhiều đuôi xòe như quạt sau lưng, đung đưa lệch pha; đầu đuôi tan thành khói ma, 3 đốm hồ hỏa bay quanh
    for (let i = 0; i < K.tails; i++) {
      const fan = (i - (K.tails - 1) / 2) * .48, sw = Math.sin(t * 1.3 + i * .9) * .18;
      const MT_ = xf(_M[10 + i], M0, 0, .1, -.42, .55 + Math.cos(fan) * .1 + g * .1 * mv, fan + sw, fan * .35);
      K.tail.put(MT_, fl, d);
      const u = (t * .4 + i * .23) % 1, sc = (1 - u) * .7; K.wisp.put(xf(_M[16 + i], MT_, 0, .72 + u * .3, -.39 - u * .12, 0, 0, 0, sc, sc, sc), 0, d);
    }
    for (let k = 0; k < 3; k++) { const a = t * 1.1 + k / 3 * TAU, r = .75 + .08 * Math.sin(t * 2 + k); K.wisp.put(xf(_M[22 + k], M0, Math.cos(a) * r, .55 + .2 * Math.sin(t * 1.7 + k * 2), Math.sin(a) * r, 0, 0, 0, 1.2, 1.2, 1.2), 0, d); }
    return M0;
  }
  if (K.bom) K.bom.put(M0, fl, d);
  K.tail.put(xf(_M[8], M0, 0, .08, -.5, .4 + g * .15 * mv, Math.sin(t * 1.4) * .5, 0), fl, d);
  const nk = K.bom ? 7 : 4;   // cụm khói bay lên rồi tan, lệch pha (Hùm tinh dày hơn Miêu quỷ)
  for (let k = 0; k < nk; k++) {
    const u = ((t * .35 + k / nk) % 1), sc = (1 - u) * (.6 + .5 * u);
    K.smoke.put(xf(_M[9], M0, Math.sin(k * 2.4) * .14, .22 + u * .7, -.36 + (k % 4) * .2, 0, 0, 0, sc, sc, sc), 0, d);
  }
  return M0;
}

// Ngư tinh: nổi nửa người trên mặt nước, thân lắc nhẹ, đuôi vẫy; đánh = trồi lên + ngửa đầu, hàm há; trúng đòn = giật, lặn nhẹ.
function veNgu(e, K) {
  const s = e.scale || 1, fl = e.flash || 0, d = e.dim || null, t = SH.uTime.value + (e.lseed || 0);
  const at = e.atk >= 0 ? Math.sin(e.atk * PI) : 0, fz = e.flinch || 0, sw = Math.sin(t * 1.6) * (1 + (e.mv || 0)), bob = Math.sin(t * 1.1) * .03;
  const M0 = xf(_M[0], null, e.x + Math.sin(e.yaw) * at * .25 * s, e.y + (.12 + bob + at * .3 - fz * .08) * s, e.z + Math.cos(e.yaw) * at * .25 * s, -at * .45 + fz * .2, e.yaw + sw * .06, Math.sin(t * .9) * .05, s, s, s);
  K.body.put(M0, fl, d);
  const MH = xf(_M[1], M0, 0, .03, .5, -.16 - at * .15 + Math.sin(t * .7) * .03, sw * -.05, 0); K.head.put(MH, fl, d);
  K.jaw.put(xf(_M[2], MH, 0, -.05, .1, at * .45 + .24 + Math.max(0, Math.sin(t * .6)) * .06, 0, 0), fl, d);
  K.dorsal.put(M0, fl, d);
  for (let i = 0; i < 7; i++) for (const sd of [-1, 1]) {   // 7 đôi chân quẫy so le, ngắn dần về đuôi
    const sc = 1 - Math.abs(i - 2) * .075, quay = Math.sin(t * 2.4 - i * .8 + (sd > 0 ? 0 : PI)) * (.18 + .12 * (e.mv || 0));
    K.chan.put(xf(_M[10], M0, sd * (.25 - i * i * .002), -.03, .32 - i * .13, 0, (sd > 0 ? 0 : PI) + quay, 0, sc, sc, sc), fl, d);
  }
  const MT = xf(_M[3], M0, 0, 0, -.38, 0, sw * .3, 0); K.tail.put(MT, fl, d);
  K.fin.put(xf(_M[4], MT, 0, .02, -.3, 0, sw * .55, 0), fl, d);
  for (const sd of [-1, 1]) K.pec.put(xf(_M[sd > 0 ? 5 : 6], M0, sd * .25, -.06, .2, 0, sd > 0 ? 0 : PI, sd * (.25 + Math.sin(t * 2 + sd) * .2)), fl, d);
  return M0;
}
// Thuồng luồng: đầu ngẩng cao trên cổ cong, thân sau uốn sóng — các khúc trồi lên / chìm xuống nước theo nhịp; đánh = đầu mổ tới.
const _LP = []; for (let i = 0; i < 12; i++) _LP.push([0, 0, 0]);
function veLuong(e, K) {
  const s = e.scale || 1, fl = e.flash || 0, d = e.dim || null, t = SH.uTime.value + (e.lseed || 0), N = K.segs;
  const at = e.atk >= 0 ? Math.sin(e.atk * PI) : 0, fz = e.flinch || 0, mv = e.mv || 0;
  const M0 = xf(_M[0], null, e.x, e.y + .02 * s, e.z, 0, e.yaw, 0, s, s, s);
  const hx = Math.sin(t * .8) * .06, hy = .72 - at * .28 + fz * .1 + Math.sin(t * 1.3) * .03, hz = .28 + at * .42 - fz * .12;
  // điểm sống lưng: 3 khúc cổ nối đầu xuống mặt nước, rồi thân uốn sóng ra sau
  for (let i = 0; i < N; i++) {
    const P = _LP[i];
    if (i < 3) { const k = (i + 1) / 4; P[0] = hx * (1 - k); P[1] = hy - .12 + (0 - (hy - .12)) * k * k; P[2] = hz - .05 + (-.02 - (hz - .05)) * k; continue; }
    const j = i - 3, ph = t * (1.4 + mv * 2) - j * .9;
    P[0] = Math.sin(ph) * .16 * (.5 + j / 8); P[1] = Math.max(-.04, Math.sin(j * 1.15 - t * 1.2) * .3) + .1; P[2] = -.06 - j * .17;
  }
  for (let i = 0; i < N; i++) {
    const a = _LP[Math.max(0, i - 1)], b = _LP[Math.min(N - 1, i + 1)], P = _LP[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz)), r = i < 3 ? .85 : 1 - (i - 3) * .07;
    K.seg.put(xf(_M[2 + i], M0, P[0], P[1], P[2], pitch, yaw, 0, r, r, r), fl, d);
  }
  K.head.put(xf(_M[1], M0, hx, hy, hz, .25 - at * .5 + fz * .3 + Math.sin(t * .9) * .05, Math.sin(t * .6) * .15, 0, 1, 1, 1), fl, d);
  return M0;
}
