// ===== Vân Đăng · Hình ảnh cơ chế quái (tuần 8 mục 3, GDD 1.1 luật "sống", 8) =====
// Chỉ là phần vẽ: đọc logic (Core.isHidden, Core.traitOf, S.units) và Timeline trận (Anim.battle → pull), không ghi gì vào logic,
// không gọi RNG của logic. Mọi hình đẩy vào các lô sẵn có của 40-fx (FX.add, FX.segs) → không thêm draw call, không thêm đèn.
//   Ma da lặn: thân chìm dưới mặt nước (55-units, v.sink) + 2 vòng gợn nước loang trên ô; nổi lên / lặn xuống: bọt nước + tiếng splash.
//   Ma da kéo: trong trận (V.pull 0 → 1) vệt bọt nước kéo dài từ ô cũ theo quân bị kéo, tới nơi thì bắn nước.
//   Ma trành tiếp sức: dây mờ vàng cam (nét đứt chạy dần) từ mỗi trành còn sống tới Hùm tinh + đốm sáng chạy dọc dây; số tiếp sức do HUD vẽ.
const QFX = { pullFired: null };
const qView = u => u ? UNITS.views.find(v => v.u === u) : null;

function quaiFX(S, P, t, A, SG) {
  const pan = x => clamp((x - CAM.x) / 14, -1, 1);
  // --- Ma da lặn: gợn nước + bọt khi đổi trạng thái ---
  for (const v of UNITS.views) {
    const u = v.u;
    if (u.hp <= 0) { v.qHid = undefined; continue; }
    if (!fogShow(u)) { v.qHid = undefined; continue; }   // trong sương (tuần 8 mục 4): không gợn nước, không bọt
    const hid = Core.isHidden(S, u);
    if (v.qHid !== undefined && v.qHid !== hid) {   // vừa nổi lên / lặn xuống
      const p = tileWorld(S, u.x, u.y), y = ovlY(S, u.x, u.y);
      fxSparks(p.x, y + .1, p.z, hid ? 8 : 14, hid ? 2.2 : 3.4, .7, 1.2, 1.7, { size: .05, life: .6 });
      AU.play('splash', pan(p.x), hid ? .35 : .6);
    }
    v.qHid = hid;
    const k = v.sink || 0; if (k < .05) continue;
    const p = tileWorld(S, u.x, u.y), y = ovlY(S, u.x, u.y) + .015;
    for (let i = 0; i < 2; i++) {
      const ph = (t * .45 + i * .5 + v.seed * .17) % 1;
      A.push(p.x, y, p.z, TS * 1.7, TS * 1.7, 0, 0, .55 * k, .9 * k, 1.15 * k, (1 - ph) * .75 * k, 4, 0, .25 + ph * .75, 1);
    }
    A.push(p.x, y + .01, p.z, TS * .9, TS * .9, 0, 0, .12 * k, .3 * k, .4 * k, .5 * k, 2, 0, 0, 1);   // quầng tối xanh dưới nước
  }
  // --- Ma da kéo: vệt bọt nước từ ô cũ theo quân bị kéo ---
  const bv = Anim.battle(P), pl = bv && bv.pull;
  if (pl && pl.k > 0) {
    const vt = UNITS.views.find(v => v.u.uid === pl.uid), a = tileWorld(S, pl.from[0], pl.from[1]), ya = standY(S, pl.from[0], pl.from[1]);
    if (vt && pl.k < 1) {
      const N = 8, k = Math.sin(Math.min(1, pl.k * 1.2) * PI * .5);
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1) / N, x0 = lerp(a.x, vt.x, u0), z0 = lerp(a.z, vt.z, u0), x1 = lerp(a.x, vt.x, u1), z1 = lerp(a.z, vt.z, u1);
        const h0 = lerp(ya, vt.y, u0) + .12, h1 = lerp(ya, vt.y, u1) + .12, w = .06 + .1 * u1;
        SG.push(x0, h0, z0, w, x1, h1, z1, w, 1.3, 1.8, 2.4, k * (.35 + .65 * u1));
        A.push(x1, h1, z1, .55 * (.5 + u1), .55 * (.5 + u1), 0, 0, .7, 1.1, 1.5, k * .6 * u1, 2, 0, 0, 1);   // bọt nước trên đất / mặt nước
      }
      for (let i = 0; i < 6; i++) { const q = (pl.k * 2 + i / 6) % 1; A.push(lerp(a.x, vt.x, q), lerp(ya, vt.y, q) + .25 + .3 * Math.sin(q * PI), lerp(a.z, vt.z, q), .3, .3, 0, 0, 1.2, 1.6, 2.2, .85 * (1 - q), 0, 0, 0, 0); }
      // tay Ma da vươn tới quân bị kéo: nét xanh lục mờ từ Ma da tới quân
      const vm = UNITS.views.find(v => v.u.uid === pl.by);
      if (vm) for (let i = 0; i < 5; i++) { const u0 = i / 5, u1 = (i + 1) / 5, b0 = Math.sin(u0 * PI) * .25, b1 = Math.sin(u1 * PI) * .25;
        SG.push(lerp(vm.x, vt.x, u0), lerp(vm.y + .8, vt.y + .7, u0) + b0, lerp(vm.z, vt.z, u0), .05, lerp(vm.x, vt.x, u1), lerp(vm.y + .8, vt.y + .7, u1) + b1, lerp(vm.z, vt.z, u1), .05, .5, 1.5, 1.1, .7 * Math.sin(pl.k * PI)); }
    }
    if (pl.k >= .9 && QFX.pullFired !== P.battle) {   // tới nơi: bắn nước
      QFX.pullFired = P.battle;
      const b = tileWorld(S, pl.to[0], pl.to[1]), yb = ovlY(S, pl.to[0], pl.to[1]);
      fxSparks(b.x, yb + .1, b.z, 18, 3.8, .7, 1.2, 1.8, { size: .055, life: .7 });
      A.push(b.x, yb + .02, b.z, TS * 2, TS * 2, 0, 0, 1, 1.4, 1.9, .9, 4, 0, .3, 1);
      AU.play('splash', pan(b.x), .8);
    }
  }
  // --- Ma trành tiếp sức Hùm tinh: dây mờ nét đứt chạy dần + đốm sáng dọc dây ---
  for (const s of S.units) {
    if (s.hp <= 0) continue;
    const tr = Core.traitOf(s, 'tiep_suc'); if (!tr) continue;
    const vs = qView(s); if (!vs || !fogShow(s)) continue;
    for (const h of S.units) {
      if (h.hp <= 0 || h.side !== s.side || h.tpl !== tr.to) continue;
      const vh = qView(h); if (!vh || !fogShow(h)) continue;
      const ax = vs.x, ay = vs.y + .95 * ((vs.look.scale || 1)), az = vs.z, bx = vh.x, by = vh.y + 1.15 * (vh.look.scale || 1), bz = vh.z;
      const N = 14, off = Math.floor(t * 5);
      for (let i = 0; i < N; i++) {
        if ((i + off) % 3 === 0) continue;
        const u0 = i / N, u1 = (i + 1) / N, s0 = Math.sin(u0 * PI) * .35, s1 = Math.sin(u1 * PI) * .35;
        SG.push(lerp(ax, bx, u0), lerp(ay, by, u0) + s0, lerp(az, bz, u0), .025, lerp(ax, bx, u1), lerp(ay, by, u1) + s1, lerp(az, bz, u1), .025, 1.5, .85, .3, .3);
      }
      const q = (t * .5 + s.uid * .37) % 1;
      A.push(lerp(ax, bx, q), lerp(ay, by, q) + Math.sin(q * PI) * .35, lerp(az, bz, q), .3, .3, 0, 0, 1.6, .9, .3, .7 * Math.sin(q * PI), 0, 0, 0, 0);
    }
  }
}
