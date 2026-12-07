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
    HM.tranh = {
      body: B(S => {
        for (const sd of [-1, 1])
          S.seg([sd * .18, .76, .048], [sd * .255, .31, .10], .065, .007, robeD, { n: 4, sway: .45 });
        S.seg([.025, .65, .23], [.113, .26, .24], .016, .007, rope, { n: 4, sway: .45 });
        S.box(.3, .42, .2, 0, .66, 0, robe, { l: L_CLOTH, emis: .1, r: [.15, 0, 0] });
        S.box(.36, .08, .22, 0, .86, -.01, robeD, { l: L_CLOTH, emis: .1 });
        S.box(.17, .24, .18, 0, .973, .093, sk, { emis: .14, r: [.45, 0, 0] });
        for (const s of [-1, 1]) S.box(.035, .028, .02, s * .05, .99, .18, eye, { emis: 1.2, jit: 0 });
        S.cyl(.12, .03, 0, .9, .03, rope, { n: 6 }); S.seg([0, .89, .13], [.02, .55, .3], .01, .01, rope, { n: 3, sway: .3 }); S.seg([.02, .55, .3], [.05, .3, .26], .01, .01, rope, { n: 3, sway: .4 });
      }, 12, .3),
      tail: B(S => { tail(S, .48, .62, 0, robeD, 7); for (const a of [.4, 1.9, 3.1, 4.6]) S.box(.06, .16, .02, Math.sin(a) * .15, -.18, Math.cos(a) * .13, robe, { l: L_CLOTH, r: [0, a, 0], sway: .5 }); }, 12, .3),
      arm: B(S => { S.seg([0, 0, 0], [0, -.34, .06], .05, .04, robe, { n: 5, l: L_CLOTH }); S.box(.06, .08, .06, 0, -.38, .07, sk, { emis: .14 }); }, 24, .1),
      o: { hover: .18, shX: .18, shY: .84, shZ: 0, tailY: .48, arm: .15 },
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
    HM.xac = {
      body: B(S => {
        S.seg([.19, .72, .164], [.14, .26, .265], .042, .010, liem, { n: 4, sway: .35 });
        S.add(gCyl(8, .85, false), { s: [.26, .62, .2], p: [0, .58, 0], c: liem, l: L_CLOTH, emis: .1, deform: v => { v.x *= 1 + .08 * Math.sin(v.y * 9); } });   // thân quấn vải liệm
        for (const y of [.42, .58, .74]) S.box(.55, .041, .43, 0, y, 0, liemD, { jit: 0, emis: .06, r: [0, 0, (y - .58) * 1.5] });   // dây buộc liệm
        S.box(.3, .12, .03, .02, .36, .2, dat, { l: L_CLOTH, emis: .05, sway: .2 });   // vệt đất bám
        S.sph(.145, .075, 1.002, .05, sk, { emis: .12, w: 7, h: 5 });   // đầu ngoẹo
        S.add(gDome(8, 4), { s: [.15, .1, .15], p: [.05, 1.06, .04], c: liemD, emis: .08 });   // khăn liệm trùm đầu
        for (const sd of [-1, 1]) S.box(.025, .02, .02, .05 + sd * .045, 1.0, .17, eye, { emis: .9, jit: 0 });
      }, 8, .32),
      tail: B(S => tail(S, .55, .4, 0, liemD, 7), 8, .3),
      arm: B(S => { S.seg([0, 0, 0], [0, -.02, .36], .055, .045, liem, { n: 5, emis: .1 }); S.seg([0, -.02, .36], [0, -.05, .48], .04, .03, sk, { n: 4, emis: .12 });
        for (let k = -1; k <= 1; k++) S.seg([k * .02, -.05, .48], [k * .03, -.08, .56], .01, .006, skD, { n: 3 }); }, 16, .1),
      o: { hover: .06, shX: .22, shY: .84, shZ: .04, tailY: .32, arm: -.05 },
    };
  }
  // Đầu bay (tuần 10 mục 2, Ch.7 — ma lai trong dân gian): cái đầu lơ lửng cao, mặt tái xanh bị mái tóc đen dài rũ che gần kín, hai đốm mắt đỏ
  // le lói sau tóc; thay thân là dải tóc rối và làn khói đỏ sẫm kéo dài phía dưới. U ám, không máu me, không lộ ruột gan.
  {
    const sk = C(0xb8c8bc), hair = C(0x0a0b10), hairL = C(0x1c1e28), eye = C(0xff4a2a), mist = C(0x6a1c2a);
    HM.dau = {
      body: B(S => {
        for (const sd of [-1, 1])
          S.seg([sd * .116, .85, .135], [sd * .29, .425 + sd * .074, .071], .065, .008, hairL, { n: 4, sway: .46 });
        S.sph(.2, 0, .82, 0, sk, { emis: .14, w: 8, h: 6 });                                            // đầu
        S.add(gDome(8, 4), { s: [.23, .2, .23], p: [0, .9, -.01], c: hair, emis: .08 });               // tóc trùm đỉnh
        for (let i = -4; i <= 4; i++) S.box(.05, .34 + (i & 1) * .06, .03, i * .056, .683, .161 - Math.abs(i) * .012, hair, { jit: .12, sway: .5 });   // tóc rũ che mặt
        for (let i = -4; i <= 4; i++) S.box(.05, .4, .03, i * .048, .68, -.16, hairL, { jit: .12, sway: .5 });
        for (const sd of [-1, 1]) S.box(.035, .022, .02, sd * .062, .835, .22, eye, { emis: 1.4, jit: 0 });   // mắt đỏ sau tóc
      }, 8, .3),
      tail: B(S => { tail(S, .36, .7, -.05, mist, 11); for (const a of [.3, 1.4, 2.6, 3.8, 5.0]) S.box(.04, .5, .02, Math.sin(a) * .1, -.1, Math.cos(a) * .09, hair, { r: [0, a, 0], sway: .7, jit: .1 }); }, 8, .3),
      arm: B(S => { S.seg([0, 0, 0], [0, -.26, .04], .025, .01, hair, { n: 3, sway: .6 }); }, 16, .1),
      o: { hover: .6, shX: .17, shY: .76, shZ: 0, tailY: .62, arm: .25 },
    };
  }
  // Ma trơi (tuần 8 mục 4): đốm lửa ma lơ lửng cao — lõi tròn xanh lục lạnh trong suốt, vài tàn lửa nhỏ quay quanh (khe "tay"),
  // đuôi khói mỏng rủ xuống; không mặt, không thân người. Ngọn lửa xanh lục (55-units: v.flame) bay ngay trên lõi.
  {
    const g = C(0x7fffc0), gD = C(0x3f9f78), core = C(0xd8fff0);
    HM.troi = {
      body: B(S => {

        S.seg([-.075, .771, 0], [-.191, 1.045, -.08], .058, .004, gD, { n: 4, emis: .42, sway: .47 });
        S.seg([.072, .8, 0], [.149, 1.029, .016], .047, .004, g, { n: 4, emis: .55, sway: .36 }); S.ico(.192, 0, .78, 0, g, { d: 0, sc: [.86, 1.36, .9], emis: .78 }); S.ico(.13, 0, .8, .06, core, { d: 1, emis: 1.4, jit: 0 }); }, 8, .3),
      tail: B(S => tail(S, .38, .55, 0, gD, 3), 8, .3),
      arm: B(S => { S.ico(.06, 0, -.05, .1, g, { d: 0, emis: 1.2, jit: 0 }); }, 16, .1),
      o: { hover: .55, shX: .34, shY: .82, shZ: 0, tailY: .6, arm: 0 },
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
