// ===== Vân Đăng · Tạo hình nhóm YÊU THÚ (tuần 7 mục 1, GDD 7 + 8) =====
// Chỉ là phần vẽ. Yêu thú / boss to hẳn quân thường, dáng thú bốn chân, màu và hoa văn rõ từ xa; u ám, không máu me.
// Dạng theo look.form (data/units.json): hum (Hùm tinh — hổ già vằn sẫm như than, mắt lân tinh, khói đen bốc từ vằn).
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
}

// Đi bốn chân (chéo nhau), đuôi quất; đánh = chồm lên vồ (thân ngửa, hai chân trước vươn); trúng đòn = giật đầu.
function veYeu(e, look) {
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
  K.tail.put(xf(_M[8], M0, 0, .08, -.5, .4 + g * .15 * mv, Math.sin(t * 1.4) * .5, 0), fl, d);
  for (let k = 0; k < 4; k++) {   // 4 cụm khói bay lên rồi tan, lệch pha
    const u = ((t * .35 + k * .25) % 1), sc = (1 - u) * (.6 + .5 * u);
    K.smoke.put(xf(_M[9], M0, Math.sin(k * 2.4) * .14, .22 + u * .7, -.3 + k * .18, 0, 0, 0, sc, sc, sc), 0, d);
  }
  return M0;
}
