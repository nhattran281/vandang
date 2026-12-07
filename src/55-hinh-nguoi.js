// ===== Vân Đăng · Tạo hình nhóm NGƯỜI (tuần 7 mục 1, GDD 7 "Nguyên tắc tạo hình") =====
// Chỉ là phần vẽ. Quân người nhận ra qua dáng + màu chủ đạo + 1–2 phụ kiện, không qua mặt.
// Thân dùng kit "nguoi" (đầu trần, tóc búi; áo = look.tint, quần = look.tint2, da giữ màu da) dựng bằng rigHuman (50-rig);
// phụ kiện gắn theo khe trong look (data/units.json → _look): hat · coat · back · wrist · beard · bald · weapon · xbow · flute.
// Mọi hình dáng là thiết kế gốc theo trang phục dân gian Việt (nón mê, áo the, áo tứ thân, nón chóp, mũ trụ).
const HN = { hat: {}, coat: {}, back: {}, wrist: {}, mouth: {} };
// Vị trí tâm đèn lồng sau lưng Đăng, trong hệ tọa độ thân (M2) — lửa xanh + ánh sáng đặt ở đây.
const DEN_LONG_POS = [.12, .86, -.33];

function nguoiKit(cap) {
  const k = {}, limb = cap * 2, W = [.9, .9, .9], Wd = [.62, .62, .62], skin = COL.skin, hair = [.05, .045, .045], N = () => ({ l: L_CLOTH, jit: .03 });
  // Thân (tint = màu áo): thân hơi thuôn, cổ áo giao lĩnh sẫm hơn
  k.pelvis = new PartBatch(S => { S.box(.28, .14, .19, 0, 0, 0, Wd, N()); S.box(.3, .05, .2, 0, .06, 0, [.35, .35, .35], N()); }, cap, { rad: .12 });
  k.torso = new PartBatch(S => {
    S.box(.31, .42, .2, 0, .21, 0, W, N()); S.box(.33, .12, .21, 0, .38, 0, W, N());
    S.box(.05, .3, .012, .03, .3, .103, Wd, { jit: 0, r: [0, 0, -.5] }); S.box(.05, .3, .012, -.03, .3, .104, Wd, { jit: 0, r: [0, 0, .5] });
  }, cap, { rad: .17 });
  // Đầu (tint = da): mặt, tóc đen búi sau gáy, mắt
  k.head = new PartBatch(S => {
    S.box(.1, .08, .1, 0, .02, 0, skin, { jit: 0 });
    S.box(.21, .22, .2, 0, .15, .005, skin, { jit: .02 });
    S.box(.225, .09, .22, 0, .265, -.005, hair, { jit: 0 }); S.box(.225, .2, .07, 0, .17, -.085, hair, { jit: 0 });
    for (const s of [-1, 1]) S.box(.03, .12, .06, s * .11, .2, -.03, hair, { jit: 0 });
    S.ico(.06, 0, .3, -.08, hair, { d: 0, jit: 0 });
    for (const s of [-1, 1]) S.box(.032, .03, .02, s * .05, .15, .105, COL.black, { jit: 0 });
  }, cap, { rad: .14 });
  k.uArm = new PartBatch(S => { S.box(.1, .27, .1, 0, -.13, 0, W, N()); S.box(.12, .08, .12, 0, -.03, 0, W, N()); }, limb, { rad: .07, shadow: false });
  k.lArm = new PartBatch(S => { S.box(.085, .23, .085, 0, -.12, 0, skin, { jit: 0 }); S.box(.095, .08, .095, 0, -.27, 0, mulC(skin, .92), { jit: 0 }); }, limb, { rad: .07, shadow: false });
  k.uLeg = new PartBatch(S => { S.box(.115, .28, .115, 0, -.14, 0, W, N()); }, limb, { rad: .08, shadow: false });
  k.lLeg = new PartBatch(S => { S.box(.1, .26, .1, 0, -.13, 0, W, N()); S.box(.11, .06, .2, 0, -.29, .045, [.3, .3, .3], { jit: 0 }); }, limb, { rad: .08, shadow: false });
  return k;
}

function initHinhNguoi() {
  KIT.nguoi = nguoiKit(24);
  SPEC.nguoi = Object.assign({}, SPEC.foot, { top: 1.45 });
  const I = KIT.item, B = (f, cap = 12, rad = .15) => new PartBatch(f, cap, { rad, shadow: false });
  const bronze = mulC(COL.bronze, 1.25), bronzeD = mulC(COL.bronze, .8), red = C(0xa8281e), redD = C(0x6a1812), gold = mulC(COL.gold, .9);
  const straw = C(0xb59a5c), strawD = C(0x7d6638), lacq = C(0x16120f), cham = C(0x26306e), chamD = C(0x1a2050), vien = C(0x8a2a1c), vienD = C(0x5a1a12), leaf = C(0x3c5a30);

  // Đầu riêng dùng cùng cổ và khớp của rig người để giữ nguyên các hoạt ảnh.
  const sk = COL.skin, toc = C(0x201917), tocL = C(0x494038), moi = C(0x805044);
  HN.head = {
    dang: B(S => {
      const da = mulC(sk, .88), ram = C(0x65463b);
      S.seg([0, 0, 0], [0, .092, 0], .059, .055, da, { n: 7, jit: 0 });
      S.sph(.125, 0, .193, -.004, da, { sc: [.85, 1.09, .81], w: 9, h: 6 });
      S.sph(.098, 0, .112, .026, da, { sc: [.92, .79, .77], w: 12, h: 7, jit: 0 });
      S.sph(.044, 0, .164, .085, da, { sc: [.46, 1.05, .87], w: 8, h: 6, r: [-.18, 0, 0], jit: 0 });
      S.seg([-.035, .109, .095], [.035, .106, .095], .005, .004, moi, { n: 5, jit: 0 });
      S.ico(.052, 0, .082, .074, ram, { sc: [1.27, .31, .54], d: 0, jit: 0 });
      S.add(gDome(9, 4), { s: [.114, .084, .114], p: [0, .245, -.012], c: toc, jit: 0 });
      S.ico(.064, 0, .271, -.116, toc, { sc: [1, .91, 1.05], d: 1 });
      for (const sd of [-1, 1]) {
        S.ico(.029, sd * .104, .161, -.001, da, { sc: [.56, 1.13, .73], d: 0 });
        S.seg([sd * .087, .285, -.036], [sd * .103, .200, .026], .031, .017, tocL, { n: 5, jit: 0 });
        S.box(.034, .012, .013, sd * .046, .186, .089, C(0x4c372e), { jit: 0, r: [0, sd * .25, sd * .12] });
        S.box(.019, .010, .008, sd * .045, .185, .096, C(0x493024), { jit: 0 });
        S.box(.052, .014, .013, sd * .048, .209, .096, toc, { jit: 0, r: [0, sd * .19, sd * .28] });
      }
    }, 4, .18),
    linh: B(S => {
      const da = mulC(sk, .99);
      S.seg([0, 0, 0], [0, .09, 0], .047, .046, da, { n: 6, jit: 0 });
      S.sph(.118, 0, .185, 0, da, { sc: [.86, 1.08, .87], w: 10, h: 7, jit: 0 });
      S.sph(.076, 0, .115, .028, da, { sc: [.98, .79, .89], w: 10, h: 7, jit: 0 });
      S.sph(.028, 0, .158, .092, da, { sc: [.60, .92, .87], w: 8, h: 5, jit: 0 });
      S.seg([-.027, .113, .097], [.027, .113, .097], .004, .004, moi, { n: 5, jit: 0 });
      for (const sd of [-1, 1]) {
        S.ico(.023, sd * .096, .156, -.003, da, { sc: [.59, 1.31, .74], d: 0, jit: 0 });
        S.box(.033, .014, .012, sd * .043, .182, .093, C(0x524138), { jit: 0, r: [0, sd * .21, sd * .09] });
        S.box(.019, .016, .008, sd * .042, .182, .102, toc, { jit: 0 });
        S.seg([sd * .023, .211, .103], [sd * .068, .207, .089], .008, .005, tocL, { n: 4, jit: 0 });
      }
    }, 4, .18),
  };
  for (const [id, head] of Object.entries(HN.head)) {
    KIT[id] = { ...KIT.nguoi, head };
    SPEC[id] = SPEC.nguoi;
  }
  // Chân tay thuôn theo khớp, bàn tay khum riêng và giày ôm chân.
  const ongVai = (S, y, r, rz, h, rt, c) =>
    S.cyl(r, h, 0, y, 0, c, { rz, rt, n: 9, smooth: true, l: L_CLOTH, jit: 0 });
  const boTayChan = (kit, adult) => {
    const vai = adult ? C(0x656c72) : C(0x65728b), nep = adult ? C(0x4b4b52) : C(0x454d65);
    const quan = adult ? C(0x92918a) : C(0xa0a5aa), giay = adult ? C(0x392c26) : C(0x302b2b);
    const da = mulC(sk, adult ? .90 : 1), coTay = adult ? .034 : .026;
    kit.uArm = B(S => {
      S.sph(adult ? .065 : .053, 0, -.034, 0, vai, { sc: [1, adult ? .92 : .82, .94], l: L_CLOTH });
      ongVai(S, -.138, adult ? .056 : .047, .049, .221, 1.2, vai);
      ongVai(S, -.232, adult ? .055 : .048, .047, .045, 1.02, nep);
    }, 8, .095);
    kit.lArm = B(S => {
      S.cyl(adult ? .042 : .035, .113, 0, -.047, 0, da, { rz: .036, rt: .95, n: 9, smooth: true, jit: 0 });
      S.cyl(coTay, .151, 0, -.151, .002, da, { n: 9, rt: 1.34, rz: coTay * .91, smooth: true, jit: 0 });
      S.sph(.043, 0, -.26, .012, da, { sc: [adult ? .83 : .67, 1.07, .62], jit: 0 });
      S.seg([-.022, -.238, .014], [-.029, -.275, .031], .014, .009, mulC(da, .9), { n: 6, smooth: true, jit: 0 });
      if (adult) for (const y of [-.10, -.145, -.19]) ongVai(S, y, .043 - (-y - .10) * .073, .035, .026, 1, nep);
    }, 8, .075);
    kit.uLeg = B(S => {
      S.sph(.066, 0, -.063, .004, quan, { sc: [adult ? 1.13 : .96, 1.41, .99], l: L_CLOTH });
      ongVai(S, -.161, adult ? .058 : .053, .051, .25, 1.28, quan);
    }, 8, .08);
    kit.lLeg = B(S => {
      ongVai(S, -.103, adult ? .046 : .038, .041, .212, 1.32, quan);
      ongVai(S, -.233, adult ? .047 : .038, .041, .11, 1.05, giay);
      S.sph(.064, 0, -.275, .045, giay, { sc: [adult ? .87 : .72, .47, 1.68], l: L_CLOTH, jit: 0 });
      S.sph(.064, 0, -.303, .045, C(0x5c4c3d), { sc: [adult ? .89 : .74, .17, 1.7], jit: 0 });
    }, 8, .12);
  };
  boTayChan(KIT.dang, true);
  boTayChan(KIT.linh, false);
  for (const [kit, vai] of [[KIT.dang, .165], [KIT.linh, .132]]) {
    kit.pelvis = B(S => {
      ongVai(S, -.004, kit === KIT.dang ? .141 : .108, .089, .136, .96, C(0x55595b));
    }, 4, .15);
    kit.torso = B(S => {
      S.sph(.167, 0, .242, 0, C(0x767e85), { sc: [vai / .167, 1.16, .64], l: L_CLOTH, jit: 0 });
      ongVai(S, .068, .108, .093, .166, 1.14, C(0x555c63));
      if (kit === KIT.linh) S.sph(.124, 0, .354, -.008, C(0x495b80), { sc: [1.14, .48, .71], l: L_CLOTH, jit: 0 });
    }, 4, .2);
  }
  SPEC.dang = { ...SPEC.nguoi, shX: .208, hipX: .102, idle: { shL: .13, elL: -.14, foot: .09, turn: -.13 } };
  SPEC.linh = { ...SPEC.nguoi, shX: .174, hipX: .073, idle: { shR: -.27, elR: -.27, rzR: .10, foot: -.065, turn: .096 } };
  HN.coat.giap_dang = B(S => {
    const nen = C(0x292e33), da = C(0x503e31), giap = C(0x746248), mep = C(0xae8860);
    S.ico(.229, 0, .234, 0, nen, { sc: [.86, 1.08, .62], d: 1 });
    for (let hang = 0; hang < 4; hang++) for (let cot = -2; cot <= 2; cot++) {
      const x = cot * .066 + (hang % 2 ? .017 : -.017), y = .35 - hang * .071;
      S.ico(.048, x, y, .135 - Math.abs(x) * .16, (hang + cot) % 3 === 0 ? mep : giap,
        { sc: [.8, 1, .26], d: 0, l: L_METAL, rough: .55, jit: 0 });
    }
    S.ico(.126, -.216, .405, .009, giap, { sc: [1, .54, 1.29], d: 1, l: L_METAL });
    S.ico(.105, .202, .406, -.014, nen, { sc: [.92, .61, 1.25], d: 1, l: L_CLOTH });
    S.seg([-.16, .402, .148], [.127, .101, .16], .031, .024, da, { n: 4, jit: 0 });
    S.cyl(.025, .017, -.082, .31, .17, mep, { n: 5, r: [HPI, 0, 0], l: L_METAL });
    S.box(.377, .059, .267, 0, .046, 0, da, { l: L_CLOTH, jit: 0 });
    for (const [x, y, r] of [[-.10, -.06, .12], [-.035, -.094, -.17], [.034, -.06, -.1]]) {
      S.box(.046, .157, .014, x, y, .147, C(0xc2a579), { l: L_PLAIN, sway: .22, r: [0, 0, r] });
      S.box(.012, .075, .016, x, y + .011, .151, redD, { jit: 0, sway: .22, r: [0, 0, r] });
    }
    for (const sd of [-1, 1])
      S.box(.17, .38, .035, sd * .092, -.19, -.103, nen, { l: L_CLOTH, sway: .26, r: [.12, 0, sd * .14] });
  }, 4, .3);
  HN.hat.khan_linh = B(S => {
    const vai = C(0x1e232b), nep = C(0x343c4a);
    S.add(gDome(9, 4), { s: [.122, .096, .116], p: [0, .239, -.006], c: vai, l: L_CLOTH });
    S.tri([-.11, .258, .047], [0, .231, .117], [.114, .264, .043], nep, L_CLOTH, 1);
    S.tri([.114, .264, .043], [0, .231, .117], [-.11, .258, .047], nep, L_CLOTH, 1);
    for (const sd of [-1, 1]) {
      S.seg([sd * .092, .273, .064], [sd * .107, .193, -.006], .036, .025, nep, { n: 4, l: L_CLOTH });
      S.seg([sd * .09, .244, -.071], [sd * .128, .057, -.083], .047, .014, vai, { n: 4, l: L_CLOTH, sway: .2 });
      S.seg([sd * .074, .22, -.109], [sd * .035, .056, -.155], .028, .01, nep, { n: 4, l: L_CLOTH, sway: .2 });
    }
  }, 4, .22);
  HN.coat.tu_than = B(S => {
    const nep = C(0x495b80), ao = C(0x354565), doDam = C(0x794035);
    S.ico(.201, 0, .225, 0, ao, { sc: [.82, 1.08, .56], d: 1, l: L_CLOTH });
    S.box(.135, .215, .016, 0, .252, .117, doDam, { l: L_CLOTH, jit: 0 });
    S.box(.337, .05, .235, 0, .069, .003, redD, { l: L_CLOTH, jit: 0 });
    for (const sd of [-1, 1]) {
      S.seg([sd * .089, .420, .084], [sd * .064, .072, .132], .024, .016, nep, { n: 4, l: L_CLOTH, jit: 0 });
      for (const z of [-.102, .104]) {
        const col = z > 0 ? ao : chamD;
        const trong = [sd * .037, .066, z], giua = [sd * .083, .073, z * 1.20], ngoai = [sd * .144, .069, z * .93];
        const gauTrong = [sd * .045, -.353, z * 1.25], gauGiua = [sd * .103, -.384, z * 1.55], gauNgoai = [sd * .214, -.367, z * 1.10];
        const vat = (a, b, c, d, color) => {
          S.quad(a, b, c, d, color, L_CLOTH, .96, { sway: .22 });
          S.quad(d, c, b, a, color, L_CLOTH, .96, { sway: .22 });
        };
        vat(trong, giua, gauGiua, gauTrong, col);
        vat(giua, ngoai, gauNgoai, gauGiua, mulC(col, .77));
        S.seg(gauTrong, gauGiua, .008, .008, nep, { n: 3, l: L_CLOTH, sway: .22 });
      }
    }
    S.seg([.036, .073, .125], [.063, -.125, .165], .025, .013, doDam, { n: 4, l: L_CLOTH, sway: .35 });
  }, 4, .27);

  // ---------- Mũ / nón (gắn vào đầu, M3) ----------
  // Nón mê rách (Cuội): vành rộng, thấp, một mẻ rách và vài sợi cói rủ — dáng tròn bẹt rất to so với đầu
  HN.hat.non_me = B(S => {
    const n = 12, r = .37, y0 = .27, h = .15;
    for (let i = 0; i < n; i++) {
      if (i === 3) continue;   // mẻ rách
      const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, rr = r * (i === 4 || i === 2 ? .85 : 1);
      const p0 = [Math.sin(a0) * rr, y0, Math.cos(a0) * rr], p1 = [Math.sin(a1) * rr, y0, Math.cos(a1) * rr], tp = [0, y0 + h, 0], c = mulC(i & 1 ? straw : strawD, i & 1 ? 1 : 1.15);
      S.tri(p0, p1, tp, c, L_THATCH, .95); S.tri(p0, tp, p1, mulC(c, .7), L_THATCH, .95);
    }
    for (const [a, l] of [[.9, .12], [1.5, .08], [4.2, .1]]) S.seg([Math.sin(a) * r * .95, y0, Math.cos(a) * r * .95], [Math.sin(a) * r * 1.02, y0 - l, Math.cos(a) * r * 1.02], .006, .004, strawD, { n: 3, jit: 0 });
    S.cyl(.12, .03, 0, .26, 0, strawD, { n: 8 });
  });
  // Nón chóp sơn đen (lính Đăng Viện): cao, nhọn, vành hẹp, ngù đỏ trên đỉnh
  HN.hat.non_chop = B(S => {
    S.cone(.2, .2, 0, .36, 0, lacq, { n: 8, rough: .45 }); S.cyl(.205, .025, 0, .265, 0, red, { n: 8 });
    S.cone(.035, .09, 0, .5, 0, red, { n: 5, r: [PI, 0, 0] }); S.ico(.03, 0, .47, 0, gold, { d: 0, l: L_METAL, jit: 0 });
  });
  // Mũ trụ đồng + chùm tua đỏ (Lão tướng Trấn)
  HN.hat.mu_tru = B(S => {
    S.add(gDome(8, 4), { s: [.155, .14, .16], p: [0, .21, 0], c: bronze, l: L_METAL, rough: .45 }); S.cyl(.17, .035, 0, .21, 0, bronzeD, { n: 8, l: L_METAL });
    S.box(.24, .12, .05, 0, .17, -.12, bronzeD, { l: L_METAL }); for (const s of [-1, 1]) S.box(.04, .12, .1, s * .13, .15, .02, bronzeD, { l: L_METAL });
    S.seg([0, .33, 0], [0, .42, -.02], .02, .015, gold, { n: 4, l: L_METAL });
    for (let i = 0; i < 6; i++) S.seg([0, .42, -.02], [(i - 2.5) * .04, .56 + (i & 1) * .04, -.16 - Math.abs(i - 2.5) * .02], .04, .012, C(0xd03020), { n: 4, jit: .05, emis: .06 });
  });
  // Khăn mỏ quạ (Linh): khăn đen ôm đầu, mỏ nhọn trên trán, đuôi buộc sau gáy
  HN.hat.khan_mo_qua = B(S => {
    S.add(gDome(8, 4), { s: [.14, .1, .14], p: [0, .29, -.005], c: lacq, l: L_CLOTH });
    S.box(.25, .08, .24, 0, .27, -.005, lacq, { l: L_CLOTH }); S.cone(.07, .12, 0, .37, .1, lacq, { n: 4, r: [.55, 0, 0], l: L_CLOTH });
    for (const s of [-1, 1]) S.box(.035, .14, .025, s * .035, .17, -.135, lacq, { l: L_CLOTH, r: [.35, 0, s * .2] });
  });
  // Khăn xếp xanh lá (Hùng Nỏ): dải khăn quấn trán, hai đuôi bay sau
  HN.hat.khan = B(S => {
    S.cyl(.12, .06, 0, .23, 0, leaf, { n: 8, l: L_CLOTH }); S.box(.07, .05, .05, 0, .24, .11, mulC(leaf, .8), { l: L_CLOTH });
    for (const s of [-1, 1]) S.box(.03, .17, .02, s * .035, .13, -.13, leaf, { l: L_CLOTH, r: [.5, 0, s * .25] });
  });
  // Khăn vấn tai mèo (Mèo, tuần 9): khăn chàm đen quấn đầu, hai múi thắt nhọn dựng trên đỉnh như tai mèo, một đuôi khăn dài phấp phới
  HN.hat.khan_meo = B(S => {
    const k = C(0x1c1e2a), kL = C(0x343a52);
    S.add(gDome(8, 4), { s: [.135, .1, .135], p: [0, .28, -.005], c: k, l: L_CLOTH }); S.cyl(.125, .05, 0, .24, 0, kL, { n: 8, l: L_CLOTH });
    for (const sd of [-1, 1]) S.cone(.05, .11, sd * .07, .4, -.01, k, { n: 4, l: L_CLOTH, r: [0, 0, sd * -.25] });
    S.box(.04, .3, .02, .03, .12, -.13, kL, { l: L_CLOTH, sway: .5, r: [.6, 0, .2] });
  });
  // Đầu cạo trọc (Sư Không, tuần 9): phủ màu da lên tóc búi của kit; vài chấm nhang trên đỉnh
  HN.hat.troc = B(S => {
    const sk = COL.skin;
    S.add(gDome(8, 4), { s: [.122, .1, .118], p: [0, .25, -.005], c: sk, jit: 0 }); S.box(.232, .2, .08, 0, .17, -.088, sk, { jit: 0 });
    for (const sd of [-1, 1]) S.box(.035, .12, .065, sd * .113, .2, -.03, sk, { jit: 0 });
    S.ico(.068, 0, .3, -.08, sk, { d: 0, jit: 0 });
    for (const [x, z] of [[-.04, .02], [0, .04], [.04, .02]]) S.box(.012, .006, .012, x, .352, z, mulC(sk, .6), { jit: 0 });
  });
  // Râu bạc (Trấn)
  HN.hat.rau = B(S => { const w = C(0xe6e2d6); S.box(.15, .09, .05, 0, .06, .09, w, { jit: 0 }); S.cone(.05, .09, 0, -.01, .09, w, { n: 5, r: [PI, 0, 0] }); S.box(.12, .025, .03, 0, .115, .108, w, { jit: 0 }); });

  // ---------- Áo / giáp (gắn vào thân, M2) ----------
  // Giáp đan bùa giấy, vảy đồng (Đăng): áo giáp vảy, bùa giấy vàng treo trước bụng, vạt áo xanh sẫm tới gối
  HN.coat.giap_bua = B(S => {
    S.box(.36, .36, .245, 0, .23, 0, bronzeD, { l: L_METAL, rough: .55 });
    for (const y of [.09, .17, .25, .33]) S.box(.37, .022, .25, 0, y, .002, bronze, { l: L_METAL, rough: .45, jit: .04 });
    for (const s of [-1, 1]) S.box(.16, .07, .26, s * .22, .42, 0, bronze, { l: L_METAL, rough: .45, r: [0, 0, s * -.35] });
    for (const x of [-.08, 0, .08]) { S.box(.05, .11, .01, x, .03, .128, C(0xd8c890), { l: L_PLAIN, jit: .05 }); S.box(.014, .07, .012, x, .03, .13, red, { jit: 0 }); }
    for (const s of [-1, 1]) S.box(.15, .4, .03, s * .08, -.2, .1, C(0x2a3044), { l: L_CLOTH, sway: .3 });
    S.box(.3, .4, .03, 0, -.2, -.1, C(0x232838), { l: L_CLOTH, sway: .3 });
  });
  // Giáp nặng (Lão tướng Trấn): ngực dày, vai rất to, bốn vạt giáp quanh hông → dáng vuông, to bè
  HN.coat.giap_nang = B(S => {
    const ir = mulC(COL.iron, 1.25), irL = mulC(COL.ironL, 1.1);
    S.box(.44, .4, .31, 0, .23, 0, ir, { l: L_METAL, rough: .5 }); S.box(.26, .24, .32, 0, .26, .004, irL, { l: L_METAL, rough: .45 });
    S.box(.46, .05, .33, 0, .05, 0, gold, { l: L_METAL, rough: .4 }); S.ico(.04, 0, .28, .17, gold, { d: 0, l: L_METAL, jit: 0 });
    for (const s of [-1, 1]) { S.box(.24, .15, .3, s * .3, .42, 0, irL, { l: L_METAL, rough: .45, r: [0, 0, s * -.3] }); S.box(.24, .04, .31, s * .31, .35, 0, gold, { l: L_METAL, r: [0, 0, s * -.3] }); }
    for (const [x, z, ry] of [[0, .16, 0], [0, -.16, 0], [.2, 0, HPI], [-.2, 0, HPI]]) S.box(.22, .32, .04, x, -.16, z, ir, { l: L_METAL, rough: .5, r: [z > 0 ? .1 : z < 0 ? -.1 : 0, ry, 0] });
  });
  // Áo the bạc màu (Cuội): áo dài the đen đã bạc, xẻ tà, dài tới bắp chân — dáng thuôn dài dưới nón rộng
  HN.coat.ao_the = B(S => {
    const the = C(0x3a3a40), theL = C(0x5a5a60);
    S.add(gCyl(8, .62, true), { s: [.27, 1.0, .22], p: [0, -.05, 0], c: the, l: L_CLOTH, dbl: true, deform: v => { if (v.y < -.3) { v.x *= 1.08; v.z *= 1.06; } }, cf: v => .75 + .3 * sat(v.y + .5) });
    S.box(.31, .4, .2, 0, .25, 0, the, { l: L_CLOTH }); S.box(.06, .4, .012, .07, .25, .102, theL, { jit: 0 });
    S.cyl(.2, .03, 0, .42, 0, theL, { n: 8 }); S.box(.32, .04, .21, 0, .05, 0, C(0x6a5a40), { jit: 0 });
  });
  // Áo chàm lá rừng (Hùng Nỏ): áo ngắn xanh lá, đai da, bao tay da, vạt ngắn
  HN.coat.ao_cham = B(S => {
    S.box(.33, .38, .22, 0, .22, 0, mulC(leaf, 1.1), { l: L_CLOTH }); S.box(.34, .05, .23, 0, .04, 0, COL.leather, { jit: 0 });
    S.box(.3, .2, .03, 0, -.1, .1, mulC(leaf, .85), { l: L_CLOTH, sway: .3 }); S.box(.3, .2, .03, 0, -.1, -.1, mulC(leaf, .75), { l: L_CLOTH, sway: .3 });
    S.box(.36, .07, .24, 0, .41, -.01, C(0x6a5a3a), { l: L_CLOTH });
  });
  // Áo nẹp lính Đăng Viện: áo đỏ gạch, đai đen, huy hiệu đèn lồng vàng trước ngực, vạt trước/sau tới gối
  HN.coat.ao_vien = B(S => {
    S.box(.34, .4, .22, 0, .22, 0, vien, { l: L_CLOTH }); S.box(.35, .05, .23, 0, .04, 0, lacq, { jit: 0 });
    S.box(.07, .09, .012, 0, .27, .114, C(0xf0c040), { jit: 0, emis: .05 }); S.box(.09, .02, .012, 0, .325, .114, C(0xf0c040), { jit: 0 });
    S.box(.24, .34, .03, 0, -.17, .1, vienD, { l: L_CLOTH, sway: .3 }); S.box(.26, .34, .03, 0, -.17, -.1, vienD, { l: L_CLOTH, sway: .3 });
  });

  // Áo ngắn bó + đai túi (Mèo, tuần 9): áo cánh ngắn sẫm, đai vải nâu đeo túi nhỏ, ống tay xắn — gọn gàng, nhanh nhẹn
  HN.coat.ao_ngan = B(S => {
    const a = C(0x2a2c38), aL = C(0x40445a), dai = C(0x6a4a2c);
    S.box(.32, .38, .21, 0, .23, 0, a, { l: L_CLOTH }); S.box(.07, .36, .012, .06, .23, .108, aL, { jit: 0, r: [0, 0, .15] });
    S.box(.34, .06, .225, 0, .05, 0, dai, { l: L_CLOTH, jit: 0 });
    for (const [x, z] of [[.15, .1], [-.13, .11], [.17, -.05]]) S.box(.07, .08, .05, x, -.01, z, mulC(dai, .8), { l: L_CLOTH });
    S.box(.03, .14, .02, -.1, -.05, .11, dai, { l: L_CLOTH, sway: .4 });
  });
  // Áo dài xanh nước luôn ướt (Lam Thủy, tuần 9 mục 4): thân ôm, cổ đứng, hai tà dài tới mắt cá xẻ từ eo, vệt sáng ướt chạy dọc tà;
  // vài giọt nước đọng ở gấu tà (ánh lam nhẹ). Quần trắng = tint2.
  HN.coat.ao_dai = B(S => {
    const xa = C(0x1f6e94), xaL = C(0x4fa8cc), xaD = C(0x174f6e), giot = C(0x9fe0ff);
    S.box(.3, .42, .2, 0, .22, 0, xa, { l: L_CLOTH, rough: .3 }); S.box(.1, .07, .1, 0, .46, .0, xa, { l: L_CLOTH, jit: 0 });   // thân ôm + cổ đứng
    S.box(.04, .36, .012, .07, .26, .102, xaL, { jit: 0, r: [0, 0, .12] }); S.box(.03, .03, .012, .02, .41, .104, xaL, { jit: 0 });   // đường cài chéo vai
    S.box(.24, .74, .025, 0, -.36, .105, xa, { l: L_CLOTH, sway: .5 }); S.box(.24, .74, .025, 0, -.36, -.105, xaD, { l: L_CLOTH, sway: .5 });   // tà trước / tà sau
    S.box(.03, .7, .01, -.06, -.36, .12, xaL, { jit: 0, sway: .5, emis: .06 }); S.box(.03, .6, .01, .05, -.38, -.12, xaL, { jit: 0, sway: .5, emis: .05 });   // vệt sáng ướt
    for (const [x, z] of [[-.08, .12], [.06, .12], [.0, -.12], [.1, -.12]]) S.ico(.018, x, -.73, z, giot, { d: 0, jit: 0, emis: .3 });   // giọt nước ở gấu tà
  });
  // Áo choàng lá rừng (Sơn Nhạn, tuần 10 mục 1): áo nâu đất dài, khoác ngoài lớp lá xếp vảy xanh rêu từ vai xuống lưng, đai dây leo.
  HN.coat.ao_la = B(S => {
    const nau = C(0x4e4030), nauD = C(0x382e22), la = C(0x4a6e32), laD = C(0x34522a), day = C(0x6a7a3a);
    S.add(gCyl(8, .6, true), { s: [.27, .95, .22], p: [0, -.05, 0], c: nau, l: L_CLOTH, dbl: true, cf: v => .75 + .3 * sat(v.y + .5) });
    S.box(.31, .4, .21, 0, .25, 0, nau, { l: L_CLOTH });
    for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const y = .4 - r * .17, z = -.12 - r * .015; S.ico(.07, i * .07 + (r & 1) * .035, y, z, (i + r) & 1 ? la : laD, { d: 0, sc: [.9, 1.3, .35], sway: .25 }); }   // vảy lá sau lưng
    for (const s2 of [-1, 1]) S.ico(.09, s2 * .16, .43, .0, la, { d: 0, sc: [1.1, .55, 1.2] });   // lá phủ vai
    S.box(.33, .04, .225, 0, .06, 0, day, { jit: 0 }); S.box(.03, .2, .02, .08, -.06, .115, nauD, { l: L_CLOTH, sway: .3 });
  });
  // Búi tóc + trâm gỗ (Sơn Nhạn): búi gọn sau gáy, trâm gỗ cắm ngang có chiếc lá non.
  HN.hat.tram_go = B(S => {
    const toc = C(0x15110e), go = C(0x8a6a40), la = C(0x6a9a3c);
    S.ico(.08, 0, .27, -.12, toc, { d: 1, jit: 0, sc: [1, .85, 1] });
    S.seg([-.12, .27, -.12], [.13, .3, -.12], .01, .01, go, { n: 3, l: L_WOOD }); S.ico(.03, .14, .31, -.12, la, { d: 0, jit: 0, sc: [1.4, .5, .9] });
  });
  // Búi tóc + trâm san hô (Lam Thủy): búi cao sau gáy, trâm san hô đỏ cam nhánh nhỏ cắm chéo, tóc mái rủ một bên.
  HN.hat.tram = B(S => {
    const toc = C(0x0c0a0c), san = C(0xe05a3a), sanL = C(0xff8a5a);
    S.ico(.085, 0, .29, -.11, toc, { d: 1, jit: 0, sc: [1.1, .9, 1] }); S.box(.07, .16, .03, -.08, .18, .1, toc, { jit: 0, r: [0, 0, .25] });
    S.seg([-.13, .26, -.1], [.14, .36, -.13], .012, .01, san, { n: 4 });
    for (const [x, y, dx, dy] of [[.08, .34, .05, .06], [.12, .35, .02, .07], [.04, .32, .03, .05]]) { S.seg([x, y, -.13], [x + dx, y + dy, -.14], .009, .006, sanL, { n: 3 }); S.ico(.012, x + dx, y + dy, -.14, sanL, { d: 0, jit: 0, emis: .15 }); }
  });
  // Áo cà sa (Sư Không, tuần 9): áo dài vàng nghệ tới mắt cá, tấm y nâu vắt chéo qua vai trái, chuỗi tràng hạt gỗ trước ngực
  HN.coat.ca_sa = B(S => {
    const nghe = C(0xc0801c), ngheD = C(0x8a5a14), y = C(0x7a4a1e), hat = C(0x3a2210);
    S.add(gCyl(8, .62, true), { s: [.28, 1.05, .23], p: [0, -.08, 0], c: nghe, l: L_CLOTH, dbl: true, deform: v => { if (v.y < -.3) { v.x *= 1.12; v.z *= 1.1; } }, cf: v => .72 + .32 * sat(v.y + .5) });
    S.box(.32, .4, .21, 0, .25, 0, nghe, { l: L_CLOTH });
    S.box(.36, .1, .23, 0, .27, .002, y, { l: L_CLOTH, r: [0, 0, .7] }); S.box(.12, .5, .03, -.1, .02, .11, y, { l: L_CLOTH, sway: .3 });
    S.box(.33, .04, .22, 0, .05, 0, ngheD, { jit: 0 });
    for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.2; S.ico(.018, Math.sin(a) * .11, .3 - Math.cos(a) * .1, .115, hat, { d: 0, jit: 0 }); }
    S.ico(.03, 0, .19, .118, hat, { d: 0, jit: 0 });
  });

  // ---------- Đồ sau lưng (M2) ----------
  // Đèn lồng đồng lửa xanh trên cần tre sau lưng (Đăng): cao hơn đầu → nhận ra ngay từ xa
  HN.back.den_long = B(S => {
    const [x, y, z] = DEN_LONG_POS, wood = COL.woodD;
    S.seg([.06, .05, -.14], [.1, 1.06, -.22], .018, .015, wood, { n: 4, l: L_WOOD }); S.seg([.1, 1.04, -.22], [x, 1.04, z], .014, .014, wood, { n: 4, l: L_WOOD });
    S.seg([x, 1.04, z], [x, y + .11, z], .005, .005, COL.rope, { n: 3, jit: 0 });
    S.cone(.085, .06, x, y + .1, z, bronze, { n: 6, l: L_METAL }); S.cyl(.075, .025, x, y - .1, z, bronze, { n: 6, l: L_METAL });
    for (let a = 0; a < 4; a++) S.box(.014, .19, .014, x + Math.cos(a * HPI + .78) * .07, y, z + Math.sin(a * HPI + .78) * .07, bronzeD, { l: L_METAL, jit: 0 });
    S.box(.1, .16, .1, x, y, z, C(0x6fc4ff), { emis: .5, jit: 0, l: L_PLAIN });
  }, 4, .2);
  // Đàn nguyệt đeo chéo sau lưng (Cuội): bầu tròn + cần dài
  HN.back.dan_nguyet = B(S => {
    S.cyl(.13, .04, 0, 0, 0, C(0x8a4a24), { n: 10, r: [HPI, 0, 0], l: L_WOOD });
    S.cyl(.05, .045, 0, 0, .002, C(0x2a1a10), { n: 6, r: [HPI, 0, 0] });
    S.seg([0, .1, 0], [0, .52, 0], .02, .016, C(0x5a3018), { n: 4, l: L_WOOD }); S.box(.05, .08, .03, 0, .55, 0, C(0x5a3018), { l: L_WOOD });
  }, 4, .2);
  // Ống tên (lính cung, Hùng Nỏ)
  HN.back.ong_ten = B(S => {
    S.cyl(.055, .34, 0, 0, 0, COL.leather, { n: 6 }); S.cyl(.06, .03, 0, .16, 0, mulC(COL.leather, .7), { n: 6 });
    for (const [x, z] of [[.02, .01], [-.02, .02], [0, -.02]]) S.box(.012, .09, .03, x, .22, z, COL.bone, { jit: 0 });
  }, 12, .1);

  // ---------- Cổ tay (M5, cẳng tay trái) ----------
  HN.wrist.chi_do = B(S => { S.cyl(.052, .025, 0, -.2, 0, red, { n: 6, jit: 0, emis: .08 }); S.ico(.022, 0, -.225, .05, gold, { d: 0, l: L_METAL, jit: 0, emis: .1 }); }, 4, .05);
  // ---------- Miệng (M3): sáo trúc thổi ngang ----------
  HN.mouth.sao = B(S => {
    const bam = C(0xc8b070); S.seg([-.06, .1, .13], [.3, .07, .2], .016, .016, bam, { n: 5, l: L_WOOD });
    for (let i = 1; i <= 4; i++) S.box(.012, .008, .012, -.06 + .072 * i, .088 - .006 * i, .13 + .014 * i + .015, C(0x2a1a10), { jit: 0 });
  }, 4, .1);

  // ---------- Vũ khí (cầm tay phải, trục +y) ----------
  // Đại đao cán dài (Đăng): cán đỏ sẫm, lưỡi rộng cong, tua đỏ ở chân lưỡi
  I.dai_dao = new PartBatch(S => {
    const steel = mulC(COL.steel, 1.15), wood = C(0x4a1c14);
    S.seg([0, -.62, 0], [0, .92, 0], .024, .022, wood, { n: 5, l: L_WOOD }); S.cone(.03, .07, 0, -.66, 0, bronze, { n: 5, r: [PI, 0, 0], l: L_METAL });
    S.box(.07, .06, .07, 0, .93, 0, bronze, { l: L_METAL });
    let p = [.96, .0]; for (const [y, z] of [[1.08, .05], [1.2, .08], [1.3, .07], [1.38, .02]]) { const dy = y - p[0], dz = z - p[1], l = Math.hypot(dy, dz); S.box(.02, l + .02, .12, 0, (y + p[0]) / 2, (z + p[1]) / 2 + .03, steel, { l: L_METAL, rough: .35, r: [Math.atan2(dz, dy), 0, 0] }); p = [y, z]; }
    S.box(.024, .36, .02, 0, 1.15, -.025, mulC(steel, .7), { l: L_METAL });
    S.cone(.05, .14, 0, .84, 0, red, { n: 5, r: [PI, 0, 0], l: L_CLOTH, sway: .4 });
  }, 4, { rad: .1, shadow: false });
  // Gậy trúc mọc rêu (Sơn Nhạn, tuần 10 mục 1): thân trúc có đốt, rêu bám từng búi, đầu gậy kẹp viên đá xanh ánh nhẹ.
  I.gay_truc = new PartBatch(S => {
    const truc = C(0x9a9258), dot = C(0x6a6438), reu = C(0x4f7a34);
    S.seg([0, -.6, 0], [0, 1.0, 0], .024, .022, truc, { n: 5, l: L_WOOD });
    for (const y of [-.3, .05, .4, .75]) S.cyl(.028, .02, 0, y, 0, dot, { n: 6 });
    for (const [y, a] of [[-.1, 0], [.3, 2], [.62, 4]]) S.ico(.035, Math.cos(a) * .02, y, Math.sin(a) * .02, reu, { d: 0, sc: [1.2, .8, 1.2] });
    for (let a = 0; a < 3; a++) S.seg([0, .98, 0], [Math.cos(a * 2.1) * .05, 1.08, Math.sin(a * 2.1) * .05], .012, .006, truc, { n: 3, l: L_WOOD });
    S.ico(.055, 0, 1.08, 0, C(0x6ab89a), { d: 1, emis: .35, jit: 0 });
  }, 4, { rad: .08, shadow: false });
  // Giáo (lính Viện): cán dài, mũi lá, tua đỏ
  I.giao = new PartBatch(S => {
    S.seg([0, -.6, 0], [0, 1.12, 0], .02, .018, COL.wood, { n: 5, l: L_WOOD });
    S.add(gOct(), { s: [.045, .17, .016], p: [0, 1.25, 0], c: mulC(COL.steel, 1.1), l: L_METAL, rough: .35 });
    S.cone(.04, .1, 0, 1.06, 0, red, { n: 5, r: [PI, 0, 0], l: L_CLOTH });
  }, 16, { rad: .08, shadow: false });
  // Nỏ tay (Hùng Nỏ): báng gỗ dọc theo tay trái (trục −y = hướng tay), cánh nỏ ngang ở đầu, dây
  HN.no = B(S => {
    const w = C(0x7a5430), wd = C(0x4a3220);
    S.box(.05, .5, .05, 0, -.1, .02, w, { l: L_WOOD });
    for (const s of [-1, 1]) { S.seg([0, -.33, .04], [s * .16, -.29, .05], .018, .014, wd, { n: 4, l: L_WOOD }); S.seg([s * .16, -.29, .05], [s * .25, -.2, .05], .014, .008, wd, { n: 4, l: L_WOOD }); S.seg([s * .25, -.2, .05], [0, -.12, .05], .003, .003, COL.bone, { n: 3, jit: 0 }); }
    S.box(.035, .02, .035, 0, .1, .055, bronze, { l: L_METAL }); S.box(.012, .3, .012, 0, -.22, .07, COL.bone, { jit: 0 });
  }, 4, .15);
}

// Vẽ một quân người. e: tư thế từ drawUnits (55-units); look: data/units.json → look.
function veNguoi(e, look) {
  const human = !look.rig || look.rig === 'foot';
  const k = human ? HN.head[look.face] ? look.face : 'nguoi' : look.rig;   // ogre / skel / golem giữ kit cũ
  e.flute = !!look.flute; e.xbow = !!look.xbow; e.pole = look.weapon === 'dai_dao' || look.weapon === 'giao';
  if (human) { const lg = look.tint2 || [.3, .28, .27]; e.tintLeg = e.dim ? lg.map((c, i) => c * e.dim[i]) : lg; e.tintSkin = e.dim; }
  rigHuman(KIT[k], SPEC[k], e);
  const fl = e.flash || 0, d = e.dim || null, M2 = _M[2], M3 = _M[3];
  const put = (tab, id, M) => { if (id && tab[id]) tab[id].put(M, fl, d); };
  put(HN.hat, look.hat, M3); if (look.beard) HN.hat.rau.put(M3, fl, d); if (look.bald) HN.hat.troc.put(M3, fl, d);   // đầu trọc (Sư Không, tuần 9)
  put(HN.coat, look.coat, M2);
  if (look.back === 'dan_nguyet') HN.back.dan_nguyet.put(xf(_M[14], M2, 0, .22, -.15, 0, 0, .55), fl, d);
  else if (look.back === 'ong_ten') HN.back.ong_ten.put(xf(_M[14], M2, .1, .26, -.15, -.15, 0, -.35), fl, d);
  else put(HN.back, look.back, M2);
  put(HN.wrist, look.wrist, _M[5]);
  if (look.flute) HN.mouth.sao.put(M3, fl, d);
  if (look.xbow) HN.no.put(xf(_M[9], _M[5], 0, -SPEC[k].lArm, 0, 0, 0, 0), fl, d);
  if (look.back === 'den_long') RIGOUT.torch.set(DEN_LONG_POS[0], DEN_LONG_POS[1], DEN_LONG_POS[2]).applyMatrix4(M2);
}
