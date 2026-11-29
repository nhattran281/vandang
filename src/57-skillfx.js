// ===== Vân Đăng · Hiệu ứng kỹ năng + ánh sáng quân (tuần 7 mục 2, GDD 1.1 luật "sống", 2.6) =====
// Chỉ là phần vẽ. Số liệu từng khung đọc từ Timeline GSAP (54-anim: Anim.cast, Anim.battleSkill), Timeline lại tua theo đồng hồ
// của Play (P.cast.t, P.battle.t) → cùng seed + cùng chuỗi dt ra cùng hình; không gọi RNG của logic, không ghi gì vào logic.
// Mọi hình đều đẩy vào các lô sẵn có của 40-fx (FX.add: quầng sáng / hạt cộng màu, FX.segs: nét sáng) → không thêm draw call.
// Ánh sáng: không tạo đèn mới (đổi số đèn = biên dịch lại shader); mượn bể 5 đèn điểm của đuốc (updateTorchLights) qua UNITS.torch.
//
// Soi: quầng sáng trên các ô bán kính 2 (khoảng cách ô như luật xua sương) + vòng sáng loang + đèn điểm xanh trắng.
// Trấn: sóng đẩy đi từ Đăng qua mục tiêu, mục tiêu bị đẩy lùi rồi về ô (đẩy thật ở tuần 8); Ma bị choáng: vòng sao vàng quay trên đầu.
// Hỏa (phát như trận): luồng lửa xanh tới mục tiêu; trúng → dấu hiệu Bỏng (lửa xanh nhỏ trên người); ô rừng → dấu hiệu ô cháy.
// Hộ: khiên vòm sáng quanh quân + vòng sáng dưới chân. Kỹ năng của Cuội (Hát Xẩm, Nói Phét, Vè Khích): nốt nhạc / chữ bay / vòng hô hào
// (chữ do HUD vẽ: HUD.skillText). Đèn lồng lửa xanh của Đăng: đèn điểm ưu tiên + quầng sáng dưới chân. Đom đóm quanh Linh (look.fireflies).
// Đom đóm và ngọn lửa tham khảo ý tưởng của 1391819/interactive-low-poly-environment (MIT: Points nhấp nháy theo sin, đèn dịu);
// mã ở đây viết lại cho lô sprite của Cinderwatch, không chép mã.
const SKFX = { light: { lI: 0, lx: 0, ly: 0, lz: 0, lCol: 0xa8dcff, lseed: 7.7, alive: false, prio: 3 } };
const skView = u => u ? UNITS.views.find(v => v.u === u) : null;
const skOf = v => (v && v.look.scale) || 1;
// Đồng minh trong bán kính 2 quanh ô dùng (Vè Khích) — cùng luật với hiệu ứng buff radius (data/skills.json), chỉ để vẽ.
function skillAllies(S, c) {
  const k = DATA.skills.skills[c.skill], e = k && k.effects.find(f => f.type === 'buff' && f.radius > 0); if (!e || !c.u) return [];
  const FOE = { ta: ['dich'], dich: ['ta', 'npc'], npc: ['dich'] };
  return S.units.filter(o => o.hp > 0 && !(FOE[c.u.side] || []).includes(o.side) && Math.abs(o.x - c.x) + Math.abs(o.y - c.y) <= e.radius);
}

// Gọi mỗi bước sau drawUnits / battleFX (90-main). t: đồng hồ vòng lặp game.
function skillFX(S, P, t) {
  const A = FX.add, SG = FX.segs, cv = Anim.cast(P), bs = Anim.battleSkill(P);
  quanSang(S, P, t, cv);
  for (const ev of Anim.skillEvents(P)) skillBurst(S, P, ev, cv);
  SKFX.light.alive = false;
  if (cv) veCast(S, P, t, cv, A, SG);
  if (bs) veHoa(S, t, bs, A, SG);
  if (SKFX.light.alive) UNITS.torch.push(SKFX.light);
}

// ----- Đèn lồng của Đăng + đom đóm quanh Linh -----
function quanSang(S, P, t, cv) {
  const A = FX.add, bv = Anim.battle(P);
  for (const v of UNITS.views) {
    const u = v.u, look = v.look, fighting = bv && (bv.a === u || bv.d === u);
    if (u.hp <= 0 && !fighting) continue;
    const casting = cv && cv.u === u ? cv.flare : 0;
    if (look.lantern && v.light) {
      // Đèn điểm thật của đèn lồng: ưu tiên giữ một đèn trong bể đuốc, bùng sáng khi dùng kỹ năng (V.flare).
      v.light.prio = 3; v.light.lI = 10 * (1 + 1.6 * casting); v.light.lCol = 0x6cb4ff;
      if (v.flame) v.flame.size = .16 * (1 + .5 * casting);
      // Quầng sáng xanh dịu dưới chân (ánh đèn hắt xuống đất) — thấy được cả ban ngày, nhấp nháy theo ngọn lửa.
      const fl = .85 + .15 * n1(t * 5.3 + v.seed, 3), g = (u.done ? .45 : 1) * fl * (1 + casting);
      A.push(v.x, v.y + .12, v.z, 3.2, 3.2, 0, 0, .2 * g, .45 * g, 1.05 * g, .7, 2, 0, 0, 1);
    }
    if (look.fireflies) domDom(v, t, look.fireflies | 0, u.done ? .6 : 1);
  }
}
// Đom đóm: mỗi con bay vòng chậm quanh quân (quỹ đạo tất định theo t), nhấp nháy theo sin bậc cao (sáng ngắn, tối dài).
function domDom(v, t, n, k) {
  const A = FX.add, sc = skOf(v);
  for (let i = 0; i < n; i++) {
    const ph = v.seed * 3.1 + i * 2.399, sp = .5 + .13 * (i % 3), r = (.75 + .25 * Math.sin(t * .37 + ph)) * sc;
    const x = v.x + Math.cos(t * sp + ph) * r, z = v.z + Math.sin(t * sp * .83 + ph * 1.7) * r, y = v.y + (1.05 + .45 * Math.sin(t * .9 + ph * 1.3)) * sc;
    const b = Math.max(0, Math.sin(t * (1.6 + .35 * (i % 4)) + ph * 2.7)), blink = (.25 + .75 * b * b * b) * k;
    A.push(x, y, z, .11, .11, 0, 0, 2.6 * blink, 3.4 * blink, 1 * blink, 1, 0, 0, 0, 0);
    A.push(x, y, z, .6, .6, 0, 0, .7 * blink, 1.15 * blink, .3 * blink, .5, 2, 0, 0, 0);
  }
}

// ----- Mốc một lần: âm thanh + hạt bắn ra (rnd của phần vẽ, tất định theo chuỗi khung) -----
function skillBurst(S, P, ev, cv) {
  const c = ev.battle ? null : cv, pan = x => clamp((x - CAM.x) / 14, -1, 1);
  if (ev.battle) { const b = P.battle, vf = skView(b && b.a); if (vf) AU.play('ignite', pan(vf.x), .8); return; }   // Hỏa: tiếng lửa lúc phóng
  if (!c) return;
  const vu = skView(c.u), vt = skView(c.tg), w = tileWorld(S, c.x, c.y), y0 = standY(S, c.x, c.y), px = vu ? vu.x : w.x;
  if (ev.kind === 'start') {
    const snd = { soi: 'ignite', tran: 'charge', ho: 'charge', hat_xam: 'coin', noi_phet: 'uiClick', ve_khich: 'horn' }[c.skill] || 'charge';
    AU.play(snd, pan(px), snd === 'horn' ? .35 : .6);
    return;
  }
  // tác động
  if (c.skill === 'soi') { fxEmbers(w.x, y0 + .2, w.z, 14, .9, .35, .75, 1.8); lightFlash(w.x, y0 + 1.6, w.z, 0xbfe4ff, 40, .35, 10); }
  else if (c.skill === 'tran' && vt) { fxDust(vt.x, vt.y, vt.z, 5, .7, { speed: 2 }); fxSparks(vt.x, vt.y + 1, vt.z, 8, 3.5, 1.6, 1.4, .7, { size: .05 }); AU.play('clash', pan(vt.x), .7); }
  else if (c.skill === 'ho' && vt) { fxSparks(vt.x, vt.y + 1, vt.z, 10, 2.2, 1.2, 1.6, 2.2, { size: .045, grav: 2 }); }
  else if (c.skill === 'hat_xam' && vt) { fxEmbers(vt.x, vt.y + .3, vt.z, 10, .5, 1.6, 1.25, .4); }
  else if (c.skill === 'noi_phet' && vt) { fxSparks(vt.x, vt.y + 1.9 * skOf(vt), vt.z, 6, 1.6, 1.4, .8, 1.7, { size: .045, grav: 1 }); }
  else if (c.skill === 've_khich') { for (const o of skillAllies(S, c)) { const v = skView(o); if (v) fxEmbers(v.x, v.y + .2, v.z, 5, .4, 1.8, .6, .3); } }
  else if (vt) fxEmbers(vt.x, vt.y + .2, vt.z, 10, .45, .5, 1.6, .7);   // hồi máu: đốm xanh lá
}

// ----- Kỹ năng không có trận -----
function veCast(S, P, t, c, A, SG) {
  const vu = skView(c.u), vt = skView(c.tg), f = c.fade, w = tileWorld(S, c.x, c.y), y0 = standY(S, c.x, c.y);
  if (c.skill === 'soi') {
    // Quầng sáng bán kính 2 (khoảng cách ô): ô giữa sáng nhất, mép mờ dần; vòng sáng loang ra lúc tác động.
    const g = c.glow * f;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const d = Math.abs(dx) + Math.abs(dy), x = c.x + dx, y = c.y + dy; if (d > 2 || !Core.inside(S, x, y)) continue;
      const p = tileWorld(S, x, y), k = g * (1 - d * .28) * (.9 + .1 * Math.sin(t * 3 + d));
      A.push(p.x, standY(S, x, y) + .07, p.z, TS * 1.5, TS * 1.5, 0, 0, .7 * k, 1.2 * k, 2.2 * k, .8, 2, 0, 0, 1);
      if (d) A.push(p.x, standY(S, x, y) + 1, p.z, 1.6, 2.6, 0, 0, .25 * k, .45 * k, .85 * k, .6, 2, 0, 0, 0);   // ánh sáng hắt lên (thấy được cả khi ô có cây)
    }
    A.push(w.x, y0 + 1.6, w.z, 4.2, 5.2, 0, 0, .7 * g, 1.1 * g, 2 * g, .7, 2, 0, 0, 0);
    A.push(w.x, y0 + .5, w.z, .55 + .1 * Math.sin(t * 9), 1.1, 0, 1, 1.15, 2.5, 5.9, g, 1, 3.3, 0, 0);   // đốm lửa xanh trên ô
    if (c.ring > 0 && c.ring < 1) A.push(w.x, y0 + .09, w.z, TS * 5.2, TS * 5.2, 0, 0, 1.1 * f, 1.6 * f, 2.6 * f, 1, 4, 0, c.ring, 1);
    if (vu) skBeam(SG, vu.x, vu.y + 1.75 * skOf(vu), vu.z, w.x, y0 + .5, w.z, [.4, .75, 1.6], c.flare * .8);   // đèn lồng → ô
    skLight(w.x, y0 + 1.6, w.z, 16 * g, 0xa8dcff);
  } else if (c.skill === 'tran' && vu && vt) {
    // Sóng đẩy: vòng sáng trên đất loang từ Đăng + bức sóng cong đi qua mục tiêu.
    const dx = vt.x - vu.x, dz = vt.z - vu.z, L = Math.hypot(dx, dz) || 1, nx = dx / L, nz = dz / L, q = c.wave;
    if (q > 0 && q < 1) {
      A.push(vu.x, vu.y + .08, vu.z, TS * 3.2, TS * 3.2, 0, 0, 1.4 * f, 1.25 * f, .7 * f, 1, 4, 0, q, 1);
      const cx = vu.x + nx * L * q * 1.35, cz = vu.z + nz * L * q * 1.35, a = (1 - q) * f;
      for (let r = 0; r < 3; r++) {
        const h = vu.y + .25 + r * .5;
        for (let j = -3; j < 3; j++) {
          const u0 = j / 3, u1 = (j + 1) / 3, b0 = (1 - u0 * u0) * .35, b1 = (1 - u1 * u1) * .35;
          SG.push(cx - nz * u0 * 1.1 + nx * b0, h, cz + nx * u0 * 1.1 + nz * b0, .07, cx - nz * u1 * 1.1 + nx * b1, h, cz + nx * u1 * 1.1 + nz * b1, .07, 1.5, 1.3, .7, a);
        }
      }
    }
    if (c.stun > 0) skStars(A, vt, t, c.stun * f);
    if (vu && c.flare > .05) skLight(vu.x, vu.y + 1.6, vu.z, 10 * c.flare, 0x9fd0ff);
  } else if (c.skill === 'ho' && vt) {
    // Khiên vòm: 3 vòng nét sáng xoay chậm + quầng mờ; vòng loang dưới chân lúc dựng.
    const sh = c.shield * f, sc = skOf(vt), R0 = .95 * sc, cy = vt.y + .95 * sc, N = 12;
    if (sh > .01) {
      for (let r = 0; r < 3; r++) {
        const el = (r - 1) * .55, rr = R0 * Math.cos(el) * (.9 + .1 * c.shield), yy = cy + R0 * Math.sin(el) * 1.15;
        for (let j = 0; j < N; j++) {
          const a0 = j / N * TAU + t * (.6 + r * .2), a1 = a0 + TAU / N;
          SG.push(vt.x + Math.cos(a0) * rr, yy, vt.z + Math.sin(a0) * rr, .045, vt.x + Math.cos(a1) * rr, yy, vt.z + Math.sin(a1) * rr, .045, .9, 1.25, 1.7, sh * (r === 1 ? .9 : .6));
        }
      }
      A.push(vt.x, cy, vt.z, R0 * 2.9, R0 * 3.1, 0, 0, .25 * sh, .38 * sh, .6 * sh, 1, 2, 0, 0, 0);
    }
    if (c.pulse > 0 && c.pulse < 1) A.push(vt.x, vt.y + .08, vt.z, TS * 1.9, TS * 1.9, 0, 0, 1.2 * f, 1.5 * f, 2 * f, 1, 4, 0, c.pulse, 1);
    if (vu && vu !== vt) skBeam(SG, vu.x, vu.y + 1.75 * skOf(vu), vu.z, vt.x, cy, vt.z, [.5, .8, 1.5], c.flare * .6);
    skLight(vt.x, cy + .4, vt.z, 7 * sh, 0xbad8ff);
  } else if (c.skill === 'hat_xam' && vu && vt) {
    // Nốt nhạc vàng bay theo cung từ Cuội tới đồng đội (chữ ♪ do HUD vẽ); đồng đội sáng lên (được hành động thêm — tuần 8).
    for (let i = 0; i < 4; i++) {
      const p = clamp(c.notes * 1.5 - i * .17, 0, 1); if (p <= 0 || p >= 1) continue;
      const x = lerp(vu.x, vt.x, p), z = lerp(vu.z, vt.z, p), y = lerp(vu.y + 1.7, vt.y + 1.8, p) + Math.sin(p * PI) * 1.1 + Math.sin(t * 7 + i) * .08;
      A.push(x, y, z, .5, .5, 0, 0, 1.4 * f, 1.1 * f, .35 * f, .6, 2, 0, 0, 0);
    }
    if (c.lift > 0) { const g = c.lift * f; A.push(vt.x, vt.y + 1.1 * skOf(vt), vt.z, 2.4, 3, 0, 0, .9 * g, .7 * g, .25 * g, .8, 2, 0, 0, 0); A.push(vt.x, vt.y + .07, vt.z, TS * 1.3, TS * 1.3, 0, 0, 1 * g, .8 * g, .3 * g, .6, 2, 0, 0, 1); }
  } else if (c.skill === 'noi_phet' && vu && vt) {
    // Chữ bay (HUD) + vệt tím nhạt; trúng → quầng tím chóng mặt quanh đầu (−Trúng 1 lượt — tuần 8).
    if (c.words < 1) { const p = c.words; A.push(lerp(vu.x, vt.x, p), lerp(vu.y + 1.8, vt.y + 2, p) + Math.sin(p * PI) * .7, lerp(vu.z, vt.z, p), .7, .7, 0, 0, .9 * f, .5 * f, 1.3 * f, .6, 2, 0, 0, 0); }
    if (c.daze > 0) skDaze(SG, vt, t, c.daze * f);
  } else if (c.skill === 've_khich' && vu) {
    // Vòng hô hào bán kính 2 quanh Cuội + quầng đỏ cam và mũi tên lên trên mỗi đồng minh (+Sức 1 lượt — tuần 8; chữ do HUD vẽ).
    if (c.ring > 0 && c.ring < 1) A.push(w.x, y0 + .09, w.z, TS * 5.2, TS * 5.2, 0, 0, 1.8 * f, .8 * f, .35 * f, 1, 4, 0, c.ring, 1);
    if (c.up > 0) for (const o of skillAllies(S, c)) {
      const v = skView(o); if (!v) continue; const g = c.up * f, sc = skOf(v), yy = v.y + (1.2 + c.up * .9) * sc;
      A.push(v.x, v.y + .07, v.z, TS * 1.2, TS * 1.2, 0, 0, 1.2 * g, .45 * g, .15 * g, .7, 2, 0, 0, 1);
      SG.push(v.x, yy - .45, v.z, .06, v.x, yy + .2, v.z, .06, 1.8, .8, .3, g);
      SG.push(v.x - .22, yy - .05, v.z, .05, v.x, yy + .2, v.z, .05, 1.8, .8, .3, g); SG.push(v.x + .22, yy - .05, v.z, .05, v.x, yy + .2, v.z, .05, 1.8, .8, .3, g);
    }
  } else if (vt) {   // kỹ năng khác (hồi máu của y sư Viện…): đốm xanh lá bay lên
    const g = c.heal * f; if (g > .01) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t, h = (c.heal * 1.6 + i * .27) % 1.6; A.push(vt.x + Math.cos(a) * .5, vt.y + .3 + h, vt.z + Math.sin(a) * .5, .12, .12, 0, 0, .6 * g, 2 * g, .8 * g, 1 - h / 1.6, 0, 0, 0, 0); }
  }
}

// ----- Hỏa: chồng lên Timeline trận -----
function veHoa(S, t, b, A, SG) {
  const vu = skView(b.a), vt = skView(b.d); if (!vu || !vt) return;
  const ax = vu.x, ay = vu.y + 1.75 * skOf(vu), az = vu.z, bx = vt.x, by = vt.y + 1.05 * skOf(vt), bz = vt.z;
  // Luồng lửa xanh: đầu luồng đi từ đèn lồng tới mục tiêu (stream), đuôi đuổi theo rồi tắt (tail). 9 cục lửa + nét lõi.
  const head = b.stream, tail = b.stream >= 1 ? b.tail : 0;
  if (head > 0 && tail < 1) {
    const N = 9, at = u => [lerp(ax, bx, u), lerp(ay, by, u) + Math.sin(u * PI) * .45, lerp(az, bz, u)];
    for (let i = 0; i <= N; i++) {
      const u = tail + (head - tail) * i / N, [x, y, z] = at(u), j = Math.sin(t * 23 + i * 1.7) * .06, s = .28 + .22 * (i / N);
      A.push(x + j, y, z - j, s, s * 1.35, 0, 1, 1.1, 2.4, 6.2, 1 - tail, 1, 7.1 + i, 0, 0);
    }
    for (let i = 0; i < 6; i++) { const u0 = tail + (head - tail) * i / 6, u1 = tail + (head - tail) * (i + 1) / 6, p = at(u0), q = at(u1); SG.push(p[0], p[1], p[2], .08, q[0], q[1], q[2], .08, .8, 1.4, 2.6, 1 - tail); }
    const [hx, hy, hz] = at(head); skLight(hx, hy, hz, 12 * (1 - tail), 0x5aa8ff);
  }
  if (b.burn > 0) {   // dấu hiệu Bỏng: 3 lưỡi lửa xanh nhỏ quanh người + quầng
    const g = b.burn, sc = skOf(vt);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + t * 1.3; A.push(vt.x + Math.cos(a) * .38 * sc, vt.y + (.45 + .4 * i) * sc, vt.z + Math.sin(a) * .38 * sc, .5 * g, .75 * g, 0, 1, 1, 2.3, 5.9, g, 1, 2.1 + i, 0, 0); }
    A.push(vt.x, vt.y + 1 * sc, vt.z, 2 * sc, 2.4 * sc, 0, 0, .2 * g, .45 * g, 1.1 * g, .7, 2, 0, 0, 0);
  }
  if (b.fire > 0) {   // dấu hiệu ô rừng cháy: lửa thường (cam) trên ô mục tiêu
    const g = b.fire, d = b.d, y0 = standY(S, d.x, d.y), p = tileWorld(S, d.x, d.y);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .6, r = i ? .65 : 0; A.push(p.x + Math.cos(a) * r, y0 + .15, p.z + Math.sin(a) * r, (i ? .75 : 1.1) * g, (i ? 1.2 : 1.8) * g, 0, 1, 3.3, 3.3, 3.3, g, 1, 5.3 + i, 0, 0); }
    A.push(p.x, y0 + .08, p.z, TS * 1.3, TS * 1.3, 0, 0, 1.2 * g, .45 * g, .12 * g, .7, 2, 0, 0, 1);
    if (!SKFX.light.alive) skLight(p.x, y0 + 1, p.z, 8 * g, 0xff8a40);
  }
}

// ----- Mảnh vẽ dùng chung -----
function skLight(x, y, z, I, col) { const L = SKFX.light; if (!(I > .3)) return; L.lx = x; L.ly = y; L.lz = z; L.lI = I; L.lCol = col; L.alive = true; }
function skBeam(SG, ax, ay, az, bx, by, bz, c, k) {
  if (!(k > .02)) return;
  for (let i = 0; i < 6; i++) { const u0 = i / 6, u1 = (i + 1) / 6, h0 = Math.sin(u0 * PI) * .5, h1 = Math.sin(u1 * PI) * .5;
    SG.push(lerp(ax, bx, u0), lerp(ay, by, u0) + h0, lerp(az, bz, u0), .05, lerp(ax, bx, u1), lerp(ay, by, u1) + h1, lerp(az, bz, u1), .05, c[0] * 2, c[1] * 2, c[2] * 2, k); }
}
// Choáng: 3 ngôi sao vàng quay vòng trên đầu.
function skStars(A, v, t, k) {
  const sc = skOf(v), y = v.y + 2.05 * sc;
  for (let i = 0; i < 3; i++) { const a = t * 4 + i / 3 * TAU, x = v.x + Math.cos(a) * .42 * sc, z = v.z + Math.sin(a) * .42 * sc;
    A.push(x, y + Math.sin(a * 2) * .05, z, .45 * k, .45 * k, t * 3 + i, 0, 2.2, 1.8, .6, k, 5, i, 0, 0);
    A.push(x, y, z, .09, .09, 0, 0, 3, 2.6, 1.2, k, 0, 0, 0, 0); }
}
// Chóng mặt (Nói Phét): vòng xoắn tím quanh đầu.
function skDaze(SG, v, t, k) {
  const sc = skOf(v), y = v.y + 2 * sc, N = 14;
  for (let j = 0; j < N; j++) { const a0 = j / N * TAU * 1.5 + t * 5, a1 = (j + 1) / N * TAU * 1.5 + t * 5, r0 = (.15 + .3 * j / N) * sc, r1 = (.15 + .3 * (j + 1) / N) * sc;
    SG.push(v.x + Math.cos(a0) * r0, y, v.z + Math.sin(a0) * r0, .04, v.x + Math.cos(a1) * r1, y, v.z + Math.sin(a1) * r1, .04, 1.3, .6, 1.8, k * (j / N)); }
}
