// ===== Vân Đăng · Tạo hình nhóm MA (tuần 7 mục 1, GDD 7 + 8) =====
// Chỉ là phần vẽ. Ma: bán trong suốt (vật liệu riêng MAT.ma), ánh lạnh, LƯỚT NỔI trên mặt đất / mặt nước — không có chân,
// không dáng đi bộ; thân dưới tan thành dải khói. U ám chứ không ghê rợn: không máu me, mặt bị tóc/bóng che.
// Dạng theo look.form (data/units.json): da (Ma da) · tranh (Ma trành) · de (Ma đè) · troi (Ma trơi) · quy (Ngạ quỷ, tuần 9) · xac (Quỷ nhập tràng, tuần 10 mục 1) · dau (Đầu bay, tuần 10 mục 2). Mỗi dạng = thân + tay + đuôi khói.
const HM = {};

function initHinhMa() {
  const m = MAT.ma = litMaterial('inst'); m.transparent = true; m.opacity = .74; m.depthWrite = false;
  const G = { mat: m, shadow: false }, B = (f, cap, rad) => new PartBatch(f, cap, Object.assign({ rad }, G));
  // Thân dưới tan khói: ống thuôn mở đáy, mép dưới gợn theo nhiễu
  const tail = (S, r, h, y, c, sd) => S.add(gCyl(8, 1.6, true), { s: [r * .45, h, r * .4], p: [0, y, 0], c, l: L_CLOTH, dbl: true, emis: .14, jit: 0,
    deform: v => { if (v.y < 0) { const j = .6 + .7 * vnoise(Math.atan2(v.z, v.x) * 2.5 + sd, 1, 9); v.x *= j; v.z *= j; v.y *= .8 + .5 * j; } }, cf: v => .45 + .55 * sat(v.y * 1.6 + .6) });

  // Đuôi khói gọn (Ma trành, Đầu bay, Ma trơi): bắt đầu ĐÚNG dưới thân (gốc đặt ở tailY), thon dần thành chót — không bọc quanh người
  const khoi = (S, r, h, c, sd) => S.add(gCyl(7, 6, true), { s: [r / 6, h, r / 6 * .85], p: [0, -h / 2, 0], c, l: L_CLOTH, dbl: true, emis: .14, jit: 0,
    deform: v => { if (v.y < 0) { const j = .5 + vnoise(Math.atan2(v.z, v.x) * 2.5 + sd, 1, 9); v.x *= j; v.z *= j; v.y *= .75 + .5 * j; } }, cf: v => .45 + .55 * sat(v.y + .5) });

  // Ma da chồm thấp, một tay vươn qua mặt nước, mắt lộ giữa các lọn tóc ướt.
  {
    const sk = C(0x9ec9b3), skD = C(0x527d74), hair = C(0x101922), hairL = C(0x263541);
    const ao = C(0x35485e), eye = C(0xcaed9a);
    HM.da = {
      body: B(S => {
        S.seg([0, .23, -.19], [0, .53, .06], .17, .205, ao, { n: 6, l: L_CLOTH });
        S.ico(.14, 0, .60, .21, skD, { sc: [.9, 1.13, 1], d: 1, emis: .11 });
        S.ico(.108, 0, .57, .291, sk, { sc: [.97, 1.04, .55], d: 0, emis: .16 });
        S.ico(.15, 0, .68, .167, hair, { sc: [1.02, .76, 1], d: 1 });
        for (const sd of [-1, 1]) {
          S.ico(.095, sd * .18, .53, .023, ao, { sc: [1.2, .78, 1], d: 0 });
          S.seg([sd * .10, .73, .231], [sd * .123, .49, .264], .065, .044, hair, { n: 4 });
          S.seg([sd * .123, .49, .264], [sd * .157, .25, .35], .044, .012, hairL, { n: 4, sway: .28 });
          S.seg([sd * .10, .67, .067], [sd * .17, .29, -.1], .053, .019, hair, { n: 4, sway: .24 });
          S.box(.056, .025, .02, sd * .050, .612, .350, eye, { emis: 1.3, jit: 0, r: [0, 0, sd * .27] });
          S.box(.066, .027, .028, sd * .05, .644, .346, hair, { jit: 0, r: [0, 0, sd * .27] });
        }
        S.seg([-.04, .75, .23], [-.073, .46, .32], .036, .009, hairL, { n: 4 });
        S.box(.087, .018, .026, 0, .522, .344, hair, { jit: 0, r: [0, 0, -.13] });
      }, 8, .48),
      tail: B(S => tail(S, .51, .37, 0, skD, 2), 8, .3),
      arm: B(S => {
        S.seg([0, 0, 0], [0, -.25, .19], .049, .038, skD, { n: 5 });
        S.seg([0, -.25, .19], [0, -.34, .43], .038, .024, sk, { n: 5, emis: .12 });
        S.ico(.058, 0, -.35, .46, sk, { sc: [1.15, .57, 1], d: 0, emis: .14 });
        for (const k of [-1.5, -.5, .5, 1.5]) {
          const palm = [k * .029, -.349, .48], knuckle = [k * .053, -.352, .575 - Math.abs(k) * .02];
          S.seg(palm, knuckle, .018, .013, sk, { n: 4, emis: .12 });
          S.seg(knuckle, [k * .062, -.421, knuckle[2] + .045], .013, .004, skD, { n: 4 });
        }
      }, 16, .32),
      o: { hover: .09, shX: .18, shY: .53, shZ: .05, tailY: .28, arm: -.16, reach: .20 },
    };
  }
  // Ma trành: hồn người xám mờ, áo nâu sờn rách gấu, đầu gục, đôi đốm mắt vàng như mắt hổ, dây trói cổ thả dài
  {
    const sk = C(0xb4b8b0), robe = C(0x8a6a48), robeD = C(0x5e4834), eye = C(0xffc030), rope = C(0xa8946a);
    const toc = C(0x2a2420);
    HM.tranh = {
      body: B(S => {
        S.seg([0, .46, 0], [0, .72, .005], .125, .165, robe, { n: 8, l: L_CLOTH, emis: .1 });
        S.seg([0, .72, .005], [0, .9, .03], .165, .1, robe, { n: 8, l: L_CLOTH, emis: .1 });
        for (const sd of [-1, 1]) {
          S.ico(.085, sd * .155, .82, 0, robeD, { sc: [1.1, .75, 1], d: 1, emis: .1 });                    // vai xuôi
          S.seg([sd * .1, .84, .09], [sd * .01, .6, .16], .028, .018, robeD, { n: 4 });                   // vạt áo chéo
          S.seg([sd * .15, .72, .05], [sd * .21, .34, .09], .05, .006, robeD, { n: 4, sway: .45 });
        }
        S.seg([0, .88, .03], [0, .95, .1], .05, .045, sk, { n: 6, emis: .14 });                            // cổ chúi tới
        S.sph(.115, 0, .98, .14, sk, { emis: .14, w: 8, h: 6 });                                           // đầu gục
        S.ico(.125, 0, 1.025, .115, toc, { sc: [1.02, .72, 1.02], d: 1 });
        S.ico(.05, 0, 1.095, .06, toc, { d: 0 });                                                          // búi tóc
        for (const sd of [-1, 1]) { S.seg([sd * .09, 1.02, .17], [sd * .105, .86, .2], .03, .004, toc, { n: 4, sway: .3 });
          S.box(.038, .026, .02, sd * .045, .965, .252, eye, { emis: 1.5, jit: 0, r: [0, 0, sd * .2] }); }   // mắt vàng như mắt hổ
        S.add(gCyl(8, 1, true), { s: [.078, .035, .078], p: [0, .915, .065], r: [.5, 0, 0], c: rope, dbl: true, emis: .25, jit: 0 });   // dây trói cổ
        S.seg([0, .89, .14], [.035, .58, .22], .017, .015, rope, { n: 4, sway: .3, emis: .2 });
        S.seg([.035, .58, .22], [.08, .24, .2], .015, .012, rope, { n: 4, sway: .45, emis: .2 });
      }, 12, .3),
      tail: B(S => { khoi(S, .135, .46, robeD, 7); for (const a of [.4, 1.9, 3.1, 4.6]) S.seg([Math.sin(a) * .11, .02, Math.cos(a) * .1], [Math.sin(a) * .13, -.24, Math.cos(a) * .12], .035, .004, robe, { n: 4, l: L_CLOTH, sway: .5 }); }, 12, .3),
      arm: B(S => { S.seg([0, 0, 0], [0, -.34, .06], .05, .04, robe, { n: 5, l: L_CLOTH }); S.box(.06, .08, .06, 0, -.38, .07, sk, { emis: .14 }); }, 24, .1),
      o: { hover: .18, shX: .2, shY: .83, shZ: 0, tailY: .48, arm: .15 },
    };
  }
  // Ma đè: khối bóng tối lùn bè, không mặt, hai tay dài buông chạm đất, hơi lạnh tỏa quanh
  {
    const dk = C(0x4a3e6a), dkL = C(0x6a5a90), cold = C(0x8fb0ff);
    HM.de = {
      body: B(S => {
        for (const sd of [-1, 1])
          S.ico(.19, sd * .27, .61, .02, dkL, { sc: [1.1, .62, .93], d: 0 });
        S.ico(.36, 0, .48, 0, dk, { sc: [1.2, .95, 1], d: 1, emis: .12 }); S.ico(.22, 0, .82, .06, dkL, { sc: [1.1, .8, 1], d: 1, emis: .12 });
        S.ico(.15, 0, .82, .225, C(0x0a0810), { sc: [1.17, .66, .42], d: 0, jit: 0 });   // khoảng trống thay mặt
        for (const [x, y, z] of [[.3, .75, .1], [-.28, .7, .15], [.1, 1.0, -.1], [-.2, .95, -.05]]) S.ico(.025, x, y, z, cold, { d: 0, emis: .7, jit: 0 });
      }, 8, .4),
      tail: B(S => tail(S, .9, .45, .02, dk, 4), 8, .4),
      arm: B(S => { S.seg([0, 0, 0], [0, -.35, .12], .07, .05, dk, { n: 5, emis: .12 }); S.seg([0, -.35, .12], [0, -.62, .2], .05, .03, dkL, { n: 5, emis: .12 });
        for (let k = -1; k <= 1; k++) S.seg([0, -.62, .2], [k * .06, -.72, .27], .016, .006, dkL, { n: 3 }); }, 16, .15),
      o: { hover: .12, shX: .38, shY: .66, shZ: .05, tailY: .3, arm: -.1 },
    };
  }
  // Ngạ quỷ (tuần 9, Ch.4): ma đói — thân gầy trơ xương xám xanh, cổ dài mảnh như cây kim, bụng phình tròn, đầu nhỏ cúi gằm,
  // miệng chỉ là một chấm tối (dân gian: miệng nhỏ như lỗ kim, ăn mãi không no). Hai tay khẳng khiu chìa ra như xin ăn. U ám, không ghê rợn.
  {
    const sk = C(0x9aa89a), skD = C(0x66746a), belly = C(0xb8c0a8), rag = C(0x6a6450), eye = C(0xd8ffd0);
    HM.quy = {
      body: B(S => {
        S.seg([-.108, .77, .061], [-.076, .44, .24], .028, .009, rag, { n: 4, sway: .32 });
        S.ico(.21, 0, .5, .06, belly, { sc: [1.18, .88, 1.16], d: 1, emis: .12 });                         // bụng phình
        S.box(.2, .22, .14, 0, .72, -.02, sk, { emis: .12, r: [.1, 0, 0] });                           // ngực lép
        for (const y of [.68, .74, .8]) S.box(.21, .014, .145, 0, y, -.016, skD, { jit: 0, emis: .08 });   // xương sườn
        S.seg([0, .82, 0], [0, 1.135, .08], .025, .02, sk, { n: 4, emis: .12 });                        // cổ dài mảnh
        S.sph(.067, 0, 1.17, .106, sk, { emis: .12, w: 6, h: 4 });                                      // đầu nhỏ cúi
        for (const sd of [-1, 1]) S.box(.02, .018, .015, sd * .03, 1.177, .180, eye, { emis: 1, jit: 0 });
        S.box(.012, .012, .01, 0, 1.122, .18, C(0x050805), { jit: 0 });                                 // miệng như lỗ kim
        S.box(.24, .1, .03, 0, .4, -.1, rag, { l: L_CLOTH, sway: .4, emis: .06 }); S.box(.2, .12, .03, .02, .38, .17, rag, { l: L_CLOTH, sway: .4, emis: .06 });   // khố rách
      }, 16, .3),
      tail: B(S => tail(S, .34, .45, 0, skD, 5), 16, .3),
      arm: B(S => { S.seg([0, 0, 0], [0, -.2, .26], .025, .02, sk, { n: 4, emis: .12 }); S.seg([0, -.2, .26], [0, -.18, .4], .02, .015, sk, { n: 4, emis: .12 });
        for (let k = -1; k <= 1; k++) S.seg([0, -.18, .4], [k * .03, -.21, .47], .008, .004, skD, { n: 3 }); }, 32, .1),
      o: { hover: .16, shX: .12, shY: .8, shZ: 0, tailY: .36, arm: -.5 },
    };
  }
  // Quỷ nhập tràng (tuần 10 mục 1, Ch.6): xác bị yêu nhập — thân to bè xám xanh trong tấm vải liệm bạc màu lấm đất, đầu ngoẹo một bên,
  // hai tay duỗi cứng ra trước, mắt chỉ là hai đốm lục mờ; lướt rất thấp và chậm (chậm, lì đòn). U ám, không máu me.
  {
    const sk = C(0x8a988a), skD = C(0x5e6a60), liem = C(0xc8c2ae), liemD = C(0x8a8470), dat = C(0x5a4a34), eye = C(0xa8ff9a);
    const quanh = (S, rx, rz, y, nghieng, c) => S.add(gCyl(8, 1, true), { s: [rx, .036, rz], p: [0, y, 0], r: [0, 0, nghieng], c, dbl: true, jit: 0, emis: .08 });
    HM.xac = {
      body: B(S => {
        S.add(gCyl(8, .78, false), { s: [.245, .27, .175], p: [0, .76, 0], c: liem, l: L_CLOTH, emis: .1, r: [PI, 0, 0] });   // ngực vai bè (đáy rộng quay lên)
        S.seg([0, .63, 0], [0, .38, 0], .19, .17, liem, { n: 8, l: L_CLOTH, emis: .1 });                    // bụng
        S.seg([0, .38, 0], [.015, .04, .02], .17, .075, liem, { n: 8, l: L_CLOTH, emis: .08 });             // hai chân bó chung
        S.ico(.095, .015, .04, .05, liemD, { sc: [1.1, .65, 1.2], d: 0 });                                  // mối túm cuối vải
        quanh(S, .225, .185, .76, .1, dat); quanh(S, .2, .19, .47, -.08, dat); quanh(S, .115, .11, .16, .05, dat);   // lạt buộc
        for (const [x, y, z] of [[.04, .76, .19], [-.03, .47, .2]]) { S.ico(.035, x, y, z, dat, { d: 0 });
          for (const sd of [-1, 1]) S.seg([x, y, z], [x + sd * .055, y - .12, z + .025], .016, .006, dat, { n: 4, sway: .35 }); }
        S.seg([.19, .8, .1], [.215, .4, .19], .042, .006, liem, { n: 4, sway: .35 });                       // mép vải bung
        S.box(.15, .09, .02, -.05, .3, .165, dat, { l: L_CLOTH, emis: .05, r: [-.08, 0, .2] });             // vệt đất bám
        S.sph(.135, .075, 1.0, .05, sk, { emis: .12, w: 8, h: 6 });                                         // đầu ngoẹo
        S.add(gDome(8, 4), { s: [.152, .12, .152], p: [.06, 1.045, .035], r: [0, 0, -.3], c: liem, emis: .08 });   // khăn liệm trùm đầu
        S.ico(.045, .11, 1.17, .02, liem, { d: 0 }); S.seg([.11, 1.17, .02], [.2, 1.12, -.03], .024, .004, liemD, { n: 4 });   // nút khăn
        for (const sd of [-1, 1]) S.box(.028, .022, .02, .06 + sd * .045, 1.0, .178, eye, { emis: 1, jit: 0 });
      }, 8, .32),
      tail: B(S => { for (const sd of [-1, 1]) S.seg([sd * .12, .05, -.05], [sd * .2, -.22, -.1], .032, .004, liemD, { n: 4, l: L_CLOTH, sway: .5 }); }, 8, .3),
      arm: B(S => { S.seg([0, 0, 0], [0, -.02, .36], .055, .045, liem, { n: 5, emis: .1 }); S.seg([0, -.02, .36], [0, -.05, .48], .04, .03, sk, { n: 4, emis: .12 });
        for (let k = -1; k <= 1; k++) S.seg([k * .02, -.05, .48], [k * .03, -.08, .56], .01, .006, skD, { n: 3 }); }, 16, .1),
      o: { hover: .06, shX: .21, shY: .82, shZ: .04, tailY: .32, arm: -.05 },
    };
  }
  // Đầu bay (tuần 10 mục 2, Ch.7 — ma lai trong dân gian): cái đầu lơ lửng cao, mặt tái xanh bị mái tóc đen dài rũ che gần kín, hai đốm mắt đỏ
  // le lói sau tóc; thay thân là dải tóc rối và làn khói đỏ sẫm kéo dài phía dưới. U ám, không máu me, không lộ ruột gan.
  {
    const sk = C(0xb8c8bc), hair = C(0x0a0b10), hairL = C(0x1c1e28), eye = C(0xff4a2a), mist = C(0x6a1c2a);
    const khan = C(0x34467a), khanL = C(0x4a5e96);
    HM.dau = {
      body: B(S => {
        S.sph(.2, 0, .82, 0, sk, { emis: .16, w: 9, h: 7 });                                                // đầu
        S.add(gDome(8, 4), { s: [.22, .2, .22], p: [0, .9, -.01], c: hair, emis: .08 });                    // tóc trùm đỉnh
        for (const [y, r, c] of [[.935, .226, khan], [.975, .214, khanL], [1.012, .19, khan]])              // khăn vấn quấn nhiều vòng
          S.add(gCyl(10, .93, true), { s: [r, .04, r], p: [0, y, -.015], r: [-.12, 0, 0], c, dbl: true, jit: 0, emis: .14 });
        S.seg([-.18, .95, -.12], [-.26, .72, -.17], .035, .006, khanL, { n: 4, sway: .5 });                 // đuôi khăn
        // tóc rũ che gần kín: chừa hai khe hẹp cho đôi mắt đỏ và nước da tái
        for (const [x, y, z] of [[-.2, .5, .06], [-.15, .4, .15], [-.105, .52, .19], [-.005, .56, .215], [.11, .46, .19], [.155, .38, .14], [.2, .52, .05]])
          S.seg([x * .82, .93, z * .88 + .02], [x * 1.12, y, z], .036, .003, hair, { n: 4, sway: .5, jit: .1 });
        for (let i = -3; i <= 3; i++) S.seg([i * .05, .9, -.16], [i * .072, .36 + (i & 1) * .1, -.18], .045, .003, hairL, { n: 4, sway: .55, jit: .1 });
        for (const sd of [-1, 1]) S.box(.04, .024, .02, sd * .055, .825, .205, eye, { emis: 1.6, jit: 0, r: [0, 0, sd * .18] });
      }, 8, .3),
      tail: B(S => { khoi(S, .08, .42, mist, 11); for (const a of [.9, 2.3, 4.1, 5.4]) S.seg([Math.sin(a) * .08, .02, Math.cos(a) * .07], [Math.sin(a) * .15, -.2 - (a % 1) * .2, Math.cos(a) * .12], .02, .002, hair, { n: 3, sway: .7 });
        for (const [x, y, z] of [[.12, -.14, .03], [-.1, -.28, -.04], [.03, -.45, .05]]) S.ico(.032, x, y, z, mist, { d: 0, emis: .5 }); }, 8, .3),
      arm: B(S => { S.seg([0, 0, 0], [0, -.26, .04], .025, .01, hair, { n: 3, sway: .6 }); }, 16, .1),
      o: { hover: .6, shX: .17, shY: .76, shZ: 0, tailY: .64, arm: .25 },
    };
  }
  // Ma trơi (tuần 8 mục 4): đốm lửa ma lơ lửng cao — lõi tròn xanh lục lạnh trong suốt, vài tàn lửa nhỏ quay quanh (khe "tay"),
  // đuôi khói mỏng rủ xuống; không mặt, không thân người. Ngọn lửa xanh lục (55-units: v.flame) bay ngay trên lõi.
  {
    const g = C(0x7fffc0), gD = C(0x3f9f78), core = C(0xd8fff0);
    HM.troi = {
      body: B(S => {
        S.ico(.185, 0, .77, 0, gD, { d: 1, sc: [.95, 1.05, .95], emis: .45 });                              // bầu lửa
        S.seg([0, .84, 0], [.03, 1.2, -.03], .15, .004, gD, { n: 7, emis: .45, sway: .35 });                // ngọn thuôn lên
        S.seg([-.09, .8, 0], [-.21, 1.06, -.06], .065, .003, g, { n: 5, emis: .4, sway: .5 });
        S.seg([.09, .82, 0], [.17, 1.0, .02], .05, .003, g, { n: 5, emis: .45, sway: .4 });
        S.ico(.11, 0, .76, .095, core, { d: 1, sc: [.9, 1.15, .8], emis: .75, jit: 0 });
      }, 8, .3),
      tail: B(S => khoi(S, .15, .46, gD, 3), 8, .3),
      arm: B(S => { S.ico(.042, 0, -.05, .1, g, { d: 0, emis: .8, jit: 0 }); }, 16, .1),
      o: { hover: .55, shX: .32, shY: .82, shZ: 0, tailY: .66, arm: 0 },
    };
  }
}

// Lướt nổi: bập bềnh, thân ngả theo hướng lướt; đánh = lao người tới + vươn hai tay; trúng đòn = giật ngửa ra sau.
function veMa(e, look) {
  const K = HM[look.form] || HM.tranh, o = K.o, s = e.scale || 1, fl = e.flash || 0, d = e.dim || null, t = SH.uTime.value + (e.lseed || 0);
  const at = e.atk >= 0 ? Math.sin(e.atk * PI) : 0, fz = e.flinch || 0, fw = at * .32 * s;
  const x = e.x + Math.sin(e.yaw) * fw, z = e.z + Math.cos(e.yaw) * fw;
  const M0 = xf(_M[0], null, x, e.y + (o.hover + Math.sin(t * 2.1) * .06 + at * .08) * s, z, .18 * e.mv + at * .35 - fz * .45, e.yaw, Math.sin(t * 1.3) * .06, s, s, s);
  K.body.put(M0, fl, d);
  K.tail.put(xf(_M[1], M0, 0, o.tailY, -.04 * e.mv, -.25 * e.mv - .1 * at, Math.sin(t * 1.7) * .25, Math.sin(t * 2.3) * .08), fl, d);
  for (const sd of [-1, 1]) {
    const reach = (o.reach || 0) * sd;
    K.arm.put(xf(_M[sd > 0 ? 2 : 3], M0, sd * o.shX, o.shY, o.shZ + reach,
      o.arm + reach + Math.sin(t * 1.6 + sd) * .18 - at * 1.1 + fz * .6, sd * -.15, sd * .08), fl, d);
  }
  // đốm ma trơi bay quanh (ánh lạnh): vị trí cho lửa / đèn của quân (55-units)
  RIGOUT.torch.set(Math.cos(t * .9) * .45, .9 + Math.sin(t * 1.7) * .12, Math.sin(t * .9) * .45).applyMatrix4(M0);
  return M0;
}
