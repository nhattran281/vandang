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
      S.ico(.24, 0, .06, .3, furL, { sc: [.95, .95, .9], d: 1, c2: [belly[0], belly[1], belly[2], v => smooth(-.02, -.2, v.y)] });
      stripes(S, [-.4, -.28, -.16, -.04, .08, .2], .22, .03, .05);
      S.box(.16, .05, .1, 0, .26, .32, vang, { jit: 0 });   // gáy sẫm
    }, 3, .4),
    head: B(S => {
      S.ico(.2, 0, 0, 0, furL, { sc: [1.05, .9, 1], d: 1 });
      for (const s of [-1, 1]) S.ico(.12, s * .15, -.06, .02, belly, { sc: [.8, 1, .9], d: 1 });   // má bạc
      S.box(.18, .12, .16, 0, -.07, .17, belly, { jit: 0 }); S.box(.08, .05, .04, 0, -.02, .26, C(0x2a1a18), { jit: 0 });
      S.box(.16, .04, .14, 0, -.15, .15, C(0x3a2020), { jit: 0 });
      for (const s of [-1, 1]) { S.cone(.06, .09, s * .13, .17, -.03, fur, { n: 4 }); S.box(.05, .03, .02, s * .08, .06, .19, eye, { emis: 1.4, jit: 0 }); S.box(.025, .1, .02, s * .05, .13, .17, vang, { jit: 0, r: [0, 0, s * .4] }); }
      S.box(.03, .12, .02, 0, .14, .16, vang, { jit: 0 });
    }, 3, .25),
    leg: B(S => {
      S.seg([0, 0, 0], [0, -.24, -.02], .085, .065, fur, { n: 6 }); S.seg([0, -.24, -.02], [0, -.44, .02], .06, .055, furL, { n: 6 });
      S.box(.03, .05, .12, 0, -.16, .0, vang, { jit: 0, r: [.3, 0, 0] }); S.box(.12, .06, .15, 0, -.46, .05, belly, { jit: 0 });
    }, 12, .1, { shadow: true }),
    tail: B(S => { let p = [0, 0, 0]; for (let i = 1; i <= 5; i++) { const q = [0, -.12 * i + Math.sin(i * .9) * .05, -.1 * i]; S.seg(p, q, .045 - i * .004, .04 - i * .004, i & 1 ? vang : fur, { n: 5 }); p = q; } S.ico(.04, p[0], p[1], p[2], vang, { d: 0 }); }, 3, .1, { shadow: false }),
    // khói đen bốc từ vằn (bán trong suốt, dùng vật liệu ma)
    smoke: B(S => { S.ico(.07, 0, 0, 0, C(0x0e0c10), { d: 0, jit: 0 }); }, 12, .08, { mat: MAT.ma, shadow: false }),
  };
  // Hồ tinh: cáo trắng bạc ánh tím — thân thon dài, ngực trắng, chân mảnh sẫm dần, đuôi to xù; mắt + đầu đuôi + hồ hỏa phát sáng hồng tím.
  const bac = C(0xd8d4e4), bacD = C(0xa49cba), tim = C(0x6c5a8e), nguc = C(0xf4f0f6), mat = C(0xff70d0), ho = C(0xff8ae0);
  HY.ho = {
    tails: 5,
    body: B(S => {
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
    tail: B(S => {   // đuôi to xù: các khối cầu nối nhau, to dần rồi thon lại; đầu đuôi trắng
      let p = [0, 0, 0]; for (let i = 1; i <= 5; i++) { const q = [0, .08 * i + Math.sin(i * .8) * .04, -.11 * i], r = .07 + .025 * Math.sin(i / 5 * PI) * 2; S.ico(r, q[0], q[1], q[2], i < 4 ? bac : nguc, { d: 1, sc: [1, 1, 1.25] }); p = q; }
      void p;
    }, 10, .25, { shadow: false }),
    wisp: B(S => { S.ico(.06, 0, 0, 0, ho, { d: 0, jit: 0, emis: 2.4 }); }, 12, .07, { mat: MAT.ma, shadow: false }),   // hồ hỏa + khói đầu đuôi
  };
  // Miêu quỷ (tuần 10 mục 1): mèo đen gầy gò, lưng cong vồng, tai nhọn rách, mắt vàng lục phát sáng to, đuôi dài chẻ đôi ở chót,
  // khói tím ma bốc nhẹ từ sống lưng. Dân gian: mèo đen nhảy qua xác thì xác bật dậy — thiết kế gốc, không theo nhân vật mèo nào có bản quyền.
  const den = C(0x221e2c), denL = C(0x38324a), tim2 = C(0x7a4aa0), mat2 = C(0xd8ff50);
  HY.meo = {
    body: B(S => {
      S.ico(.2, 0, .06, -.04, den, { sc: [.72, .8, 1.5], d: 1, deform: v => { v.y += .1 * Math.cos(v.z * 4); } });   // lưng cong vồng
      S.ico(.16, 0, .1, .26, denL, { sc: [.8, .9, .85], d: 1 });
      for (const z of [-.22, -.06, .1]) S.box(.035, .05, .05, 0, .3 + .04 * Math.cos(z * 4), z, tim2, { jit: 0, r: [.3, 0, 0] });   // lông dựng dọc sống lưng
    }, 4, .32),
    head: B(S => {
      S.ico(.15, 0, 0, 0, den, { sc: [1.05, .9, .95], d: 1 });
      S.box(.1, .07, .08, 0, -.05, .12, denL, { jit: 0 });
      for (const s of [-1, 1]) { S.cone(.06, .14, s * .09, .15, -.02, den, { n: 4, r: [-.1, 0, s * -.25] }); S.box(.02, .05, .02, s * .1, .19, .0, tim2, { jit: 0 });   // tai nhọn, mép rách
        S.ico(.05, s * .065, .04, .12, mat2, { d: 0, jit: 0, emis: 2.8, sc: [1, .8, .7] }); S.box(.008, .04, .01, s * .065, .03, .15, C(0x080808), { jit: 0 }); }   // mắt to phát sáng, đồng tử dọc
      for (const s of [-1, 1]) for (const k of [0, 1]) S.seg([s * .05, -.05, .14], [s * .2, -.04 - k * .04, .16], .004, .002, C(0xb8b0c8), { n: 2, jit: 0 });   // ria
    }, 4, .2),
    leg: B(S => { S.seg([0, 0, 0], [0, -.22, -.02], .045, .035, den, { n: 5 }); S.seg([0, -.22, -.02], [0, -.42, .02], .032, .028, denL, { n: 5 }); S.box(.06, .03, .08, 0, -.44, .03, den, { jit: 0 }); }, 16, .08, { shadow: true }),
    tail: B(S => { let p = [0, 0, 0]; for (let i = 1; i <= 6; i++) { const q = [0, .07 * i + Math.sin(i * .9) * .06, -.08 * i]; S.seg(p, q, .03, .026, den, { n: 4 }); p = q; }
      for (const s of [-1, 1]) S.seg(p, [s * .07, p[1] + .1, p[2] - .05], .022, .006, tim2, { n: 3 }); }, 4, .2, { shadow: false }),   // chót đuôi chẻ đôi ánh tím
    smoke: B(S => { S.ico(.06, 0, 0, 0, C(0x3a2050), { d: 0, jit: 0, emis: .4 }); }, 16, .07, { mat: MAT.ma, shadow: false }),
  };
  // Mộc tinh (boss Ch.6, tuần 10 mục 1): cây cổ thụ thành tinh — thân xù xì vặn xoắn phủ rêu, hốc mắt hổ phách phát sáng trên mắt gỗ,
  // miệng là vết nứt tối; hai cành lớn làm tay, tán lá sẫm u ám; 6 rễ to bám đất (đứng yên, không có chân). Thiết kế gốc theo truyện Mộc tinh.
  const vo = C(0x5a4636), voD = C(0x33281e), reu = C(0x4a6a30), la = C(0x3e2e4e), laL = C(0x56426c), matM = C(0xffb040);   // tán tím sẫm u ám — khác hẳn cây rừng thường
  HY.moc = {
    tree: true,
    trunk: B(S => {
      S.seg([0, 0, 0], [.05, .7, .02], .34, .26, vo, { n: 8, l: L_WOOD, deform: v => { const a = Math.atan2(v.z, v.x); v.x *= 1 + .12 * Math.sin(a * 5 + v.y * 6); v.z *= 1 + .12 * Math.cos(a * 4 + v.y * 5); } });
      S.seg([.05, .7, .02], [-.04, 1.25, .0], .26, .18, vo, { n: 8, l: L_WOOD });
      for (const [y, a] of [[.35, .4], [.75, 2.4], [1.05, 4.2]]) S.ico(.1, Math.cos(a) * .26, y, Math.sin(a) * .26, reu, { d: 0, sc: [1.2, .5, 1.2] });   // rêu
      S.ico(.13, 0, .95, .2, voD, { d: 1, sc: [1.2, .9, .5] });   // mắt gỗ lớn quanh hốc mắt
      for (const s of [-1, 1]) { S.ico(.045, s * .07, .97, .27, matM, { d: 0, jit: 0, emis: 2.4, sc: [1, .8, .5] }); S.box(.07, .015, .02, s * .07, 1.03, .27, voD, { jit: 0, r: [0, 0, s * -.4] }); }
      S.box(.16, .035, .03, 0, .82, .27, C(0x0a0806), { jit: 0 });   // miệng là vết nứt tối
    }, 1, .5),
    crown: B(S => {
      for (const [x, y, z, r, c] of [[0, 1.55, 0, .5, la], [.32, 1.38, .1, .34, laL], [-.3, 1.42, -.08, .36, la], [.05, 1.42, -.3, .32, laL], [-.06, 1.36, .3, .3, la], [.12, 1.82, .05, .3, laL]])
        S.ico(r, x, y, z, c, { d: 1, sc: [1.15, .75, 1.15], l: L_PLAIN, sway: .25 });
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .3; S.seg([0, 1.2, 0], [Math.cos(a) * .4, 1.45, Math.sin(a) * .4], .06, .03, vo, { n: 4, l: L_WOOD }); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5; S.ico(.06, Math.cos(a) * .5, 1.5 + .15 * Math.sin(i * 2.3), Math.sin(a) * .5, matM, { d: 0, jit: 0, emis: 2.2 }); }   // quả đèn hổ phách trên tán: thấy rõ từ trên cao
      S.ico(.07, .02, 2.02, .02, matM, { d: 0, jit: 0, emis: 2.4 });
    }, 1, .7),
    arm: B(S => { S.seg([0, 0, 0], [0, -.15, .35], .085, .05, vo, { n: 5, l: L_WOOD }); S.seg([0, -.15, .35], [0, -.35, .55], .05, .025, voD, { n: 5, l: L_WOOD });
      for (const s of [-1, 1]) S.seg([0, -.25, .45], [s * .12, -.3, .62], .025, .008, voD, { n: 3, l: L_WOOD }); S.ico(.09, 0, -.05, .3, la, { d: 0, sc: [1.2, .7, 1.2] }); }, 2, .4),
    root: B(S => { S.seg([0, .32, 0], [0, .08, .38], .12, .07, vo, { n: 5, l: L_WOOD }); S.seg([0, .08, .38], [0, .0, .7], .07, .025, voD, { n: 5, l: L_WOOD }); }, 6, .4, { shadow: true }),
  };
}

// Mộc tinh: đứng yên — tán và cành đung đưa chậm; đánh = hai cành quất tới; trúng đòn = thân rung, tán xao động.
function veMoc(e, K) {
  const s = e.scale || 1, fl = e.flash || 0, d = e.dim || null, t = SH.uTime.value + (e.lseed || 0);
  const at = e.atk >= 0 ? Math.sin(e.atk * PI) : 0, fz = e.flinch || 0, sw = Math.sin(t * .7) * .03;
  const M0 = xf(_M[0], null, e.x, e.y, e.z, sw + at * .12 - fz * .1, e.yaw, Math.sin(t * .5) * .02 + fz * .05 * Math.sin(t * 30), s * .62, s * .62, s * .62);
  K.trunk.put(M0, fl, d);
  K.crown.put(xf(_M[1], M0, 0, 0, 0, Math.sin(t * .9) * .03 - at * .05, 0, Math.sin(t * .8) * .03 + fz * .06, 1, 1, 1), fl, d);
  for (const sd of [-1, 1]) K.arm.put(xf(_M[sd > 0 ? 2 : 3], M0, sd * .24, 1.05, .05, .2 + Math.sin(t * 1.1 + sd) * .1 - at * 1.3 + fz * .4, sd * -.5, sd * .4), fl, d);
  for (let i = 0; i < 6; i++) K.root.put(xf(_M[4 + i], M0, 0, 0, 0, 0, i / 6 * TAU + .25, 0), fl, d);
  RIGOUT.torch.set(0, 1.0, .3).applyMatrix4(M0);
  return M0;
}

// Đi bốn chân (chéo nhau), đuôi quất; đánh = chồm lên vồ (thân ngửa, hai chân trước vươn); trúng đòn = giật đầu.
function veYeu(e, look) {
  if (HY[look.form] && HY[look.form].tree) return veMoc(e, HY[look.form]);   // Mộc tinh (tuần 10 mục 1)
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
      const fan = (i - (K.tails - 1) / 2) * .38, sw = Math.sin(t * 1.3 + i * .9) * .18;
      const MT_ = xf(_M[10 + i], M0, 0, .1, -.42, .55 + Math.cos(fan) * .1 + g * .1 * mv, fan + sw, fan * .35);
      K.tail.put(MT_, fl, d);
      const u = (t * .4 + i * .23) % 1, sc = (1 - u) * .7; K.wisp.put(xf(_M[16 + i], MT_, 0, .45 + u * .35, -.6 - u * .1, 0, 0, 0, sc, sc, sc), 0, d);
    }
    for (let k = 0; k < 3; k++) { const a = t * 1.1 + k / 3 * TAU, r = .75 + .08 * Math.sin(t * 2 + k); K.wisp.put(xf(_M[22 + k], M0, Math.cos(a) * r, .55 + .2 * Math.sin(t * 1.7 + k * 2), Math.sin(a) * r, 0, 0, 0, 1.2, 1.2, 1.2), 0, d); }
    return M0;
  }
  K.tail.put(xf(_M[8], M0, 0, .08, -.5, .4 + g * .15 * mv, Math.sin(t * 1.4) * .5, 0), fl, d);
  for (let k = 0; k < 4; k++) {   // 4 cụm khói bay lên rồi tan, lệch pha
    const u = ((t * .35 + k * .25) % 1), sc = (1 - u) * (.6 + .5 * u);
    K.smoke.put(xf(_M[9], M0, Math.sin(k * 2.4) * .14, .22 + u * .7, -.3 + k * .18, 0, 0, 0, sc, sc, sc), 0, d);
  }
  return M0;
}
