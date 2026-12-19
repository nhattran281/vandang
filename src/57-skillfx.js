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
// Tuần 7 mục 5: lửa đèn lồng vẽ bằng shader riêng + đom đóm là THREE.Points (58-anhsang); ngoại lệ "không thêm draw call": đom đóm +1.
// Tuần 8 mục 2 (GDD 1.1 luật "sống", mục 12 màu lửa): mọi lửa của đèn Trấn — luồng Hỏa, dấu Bỏng, ô rừng cháy, đốm Soi — dùng LỬA XANH shader loại 8
// như đèn lồng (lửaXanh, độ chập chờn denFlick). Vẽ thường trực theo logic: ô đang cháy (S.fires), nguồn sáng Soi (S.lights), quân đang Bỏng;
// mượn bể đèn đuốc (UNITS.torch, prio 2) cho ô cháy / nguồn sáng gần tâm nhìn → không thêm đèn, không thêm draw call.
// Tuần 9 mục 4 (Lam Thủy, nước xanh lam + sét trắng xanh): Triều = cột nước dâng + vòng sóng trên ô, rồi ô ngập vẽ thường trực (S.floods:
// mặt nước mờ + gợn tròn); Cuốn = xoáy nước dưới chân mục tiêu + vệt sóng kéo về phía Lam Thủy (trượt như Trấn); Sương Mát = màn sương lam
// mát trên đồng minh + giọt nước rơi; Sét Ướt = tia sét gấp khúc từ tay tới mục tiêu, sét lan là các tia nhỏ chạy sang quân bị lan (b.chain).
// Lam Thủy (look.wet): vệt nước loang dưới chân.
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
  veKhienChieu(S, P, t, A, SG);
  if (bs && !veChieuSatThuong(S, P, t, bs, A, SG)) veHoa(S, t, bs, A, SG);
  veMoiTruong(S, P, t, A);
  quaiFX(S, P, t, A, SG);   // cơ chế quái (tuần 8 mục 3, 57-quai)
  if (typeof thapFX === 'function') thapFX(S, P, t, A, SG);
  if (typeof trieuFX === 'function') trieuFX(S, P, t, A);
  if (typeof restFX === 'function' && G.rest) restFX(S, t, A);   // lửa trại / đèn lồng ở cảnh Nghỉ chân (59-nghi)
  if (typeof cutFX === 'function' && G.cs) cutFX(S, P, t, A, SG);   // cutscene rước đèn (tuần 10 mục 3b-2, 58-cut)   // thủy triều + đèn lồng của dân (tuần 10 mục 3a, 57-trieu)
  if (typeof mocFX === 'function') mocFX(S, P, t, A, SG);   // rễ Mộc tinh, vách đá, đất nâng, xác (tuần 10 mục 1, 57-moc)   // tháp đèn: lửa theo S.towers, tháp sáng, đom đóm khi thắp (tuần 9 mục 2, 57-thap)
  if (SKFX.light.alive) UNITS.torch.push(SKFX.light);
}

// ----- Đèn lồng của Đăng + đom đóm quanh Linh -----
function quanSang(S, P, t, cv) {
  const A = FX.add, bv = Anim.battle(P);
  domDomBegin();
  for (const v of UNITS.views) {
    const u = v.u, look = v.look, fighting = bv && (bv.a === u || bv.d === u);
    if (u.hp <= 0 && !fighting) continue;
    const casting = cv && cv.u === u ? cv.flare : 0, done = u.done && !fighting;
    if (look.lantern && v.light) {
      // Tuần 7 mục 5 (58-anhsang): một độ chập chờn denFlick(t) cho lửa shader, đèn điểm và quầng sáng; quân đã đi thì đèn dịu xuống.
      const fl = denFlick(t, v.seed), dk = done ? DEN.done : 1;
      // Đèn điểm thật của đèn lồng: ưu tiên giữ một đèn trong bể đuốc, bùng sáng khi dùng kỹ năng (V.flare).
      v.light.prio = 3; v.light.lI = 10 * fl * dk * (1 + 1.6 * casting); v.light.lCol = 0x6cb4ff;
      if (v.flame) { v.flame.size = .22 * (1 + .5 * casting); v.flame.fl = fl; v.flame.on = done ? DEN.doneFlame : 1; }
      // Quầng sáng xanh dịu trên đất (ánh đèn hắt xuống) — thấy được cả ban ngày: vòng ngoài rộng mờ + lõi nhỏ sáng hơn, nhấp nháy theo ngọn lửa.
      const g = dk * fl * (1 + casting);
      if (!done) {   // quân hết lượt: tắt quầng sáng dưới chân (B1d)
        A.push(v.x, v.y + .12, v.z, 3.6, 3.6, 0, 0, .16 * g, .36 * g, .9 * g, .7, 2, 0, 0, 1);
        A.push(v.x, v.y + .13, v.z, 1.6, 1.6, 0, 0, .2 * g, .44 * g, 1.05 * g, .55, 2, 0, 0, 1);
      }
    }
    // Đom đóm vàng ấm luôn bay quanh Linh (chốt 02/12): THREE.Points (58-anhsang); quân đã đi thì dịu. Hắt sáng rất nhẹ xuống đất.
    if (look.fireflies) {
      const k = done ? .55 : 1; domDomAdd(v, (look.fireflies | 0) + (typeof thapFireflies === 'function' ? thapFireflies(S, P, u) : 0), k);   // + đom đóm khi thắp tháp (57-thap)
      const b = k * (.85 + .15 * Math.sin(t * 1.7 + v.seed));
      if (!done) A.push(v.x, v.y + .11, v.z, 2.2, 2.2, 0, 0, .3 * b, .22 * b, .06 * b, .5, 2, 0, 0, 1);
    }
  }
  domDomEnd();
}

// ----- Mốc một lần: âm thanh + hạt bắn ra (rnd của phần vẽ, tất định theo chuỗi khung) -----
function skillBurst(S, P, ev, cv) {
  const c = ev.battle ? null : cv, pan = x => clamp((x - CAM.x) / 14, -1, 1);
  if (ev.battle) { const b = P.battle, vf = skView(b && b.a); if (vf) AU.play(CHIEU_BATTLE[b.skill]?.sound || (b.skill === 'set_uot' ? 'zap' : 'ignite'), pan(vf.x), .8); return; }   // Hỏa: tiếng lửa lúc phóng · Sét Ướt: tiếng sét
  if (!c) return;
  const vu = skView(c.u), vt = skView(c.tg), w = tileWorld(S, c.x, c.y), y0 = standY(S, c.x, c.y), px = vu ? vu.x : w.x;
  if (ev.kind === 'start') {
    const snd = { soi: 'ignite', tran: 'charge', ho: 'charge', hat_xam: 'coin', noi_phet: 'uiClick', ve_khich: 'horn', trieu: 'splash', cuon: 'splash', suong_mat: 'splash' }[c.skill] || 'charge';
    AU.play(snd, pan(px), snd === 'horn' ? .35 : .6);
    return;
  }
  // tác động
  if (c.skill === 'soi') { fxEmbers(w.x, y0 + .2, w.z, 14, .9, .35, .75, 1.8); lightFlash(w.x, y0 + 1.6, w.z, 0xbfe4ff, 40, .35, 10); }
  else if (c.skill === 'tran' && vt) { fxDust(vt.x, vt.y, vt.z, 5, .7, { speed: 2 }); fxSparks(vt.x, vt.y + 1, vt.z, 8, 3.5, 1.6, 1.4, .7, { size: .05 }); AU.play('clash', pan(vt.x), .7); }
  else if (c.skill === 'ho' && vt) { fxSparks(vt.x, vt.y + 1, vt.z, 10, 2.2, 1.2, 1.6, 2.2, { size: .045, grav: 2 }); }
  else if (c.skill === 'hat_xam' && vt) { fxEmbers(vt.x, vt.y + .3, vt.z, 10, .5, 1.6, 1.25, .4); }
  else if (c.skill === 'noi_phet' && vt) { fxSparks(vt.x, vt.y + 1.9 * skOf(vt), vt.z, 6, 1.6, 1.4, .8, 1.7, { size: .045, grav: 1 }); }
  else if (c.skill === 'trieu') { fxSparks(w.x, y0 + .3, w.z, 16, 3, .45, .85, 1.6, { size: .05, grav: 6 }); AU.play('splash', pan(w.x), .7); }
  else if (c.skill === 'cuon' && vt) { fxSparks(vt.x, vt.y + .3, vt.z, 12, 2.4, .45, .85, 1.6, { size: .045, grav: 5 }); }
  else if (c.skill === 'suong_mat' && vt) { fxSparks(vt.x, vt.y + 2.1 * skOf(vt), vt.z, 10, 1.2, .55, .9, 1.5, { size: .04, grav: 4 }); }
  else if (c.skill === 've_khich') { for (const o of skillAllies(S, c)) { const v = skView(o); if (v) fxEmbers(v.x, v.y + .2, v.z, 5, .4, 1.8, .6, .3); } }
  else if (!CHIEU_CAST[c.skill] && vt) fxEmbers(vt.x, vt.y + .2, vt.z, 10, .45, .5, 1.6, .7);   // hồi máu: đốm xanh lá
}

// ----- Kỹ năng không có trận -----
function veCast(S, P, t, c, A, SG) {
  const vu = skView(c.u), vt = skView(c.tg), f = c.fade, w = tileWorld(S, c.x, c.y), y0 = standY(S, c.x, c.y);
  const ve = CHIEU_CAST[c.skill];
  if (ve) { ve(S, P.cast, c, t, A, SG, vu, vt, w, y0); return; }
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
    luaXanh(A, w.x, y0 + .35, w.z, .6, g, 3.3, t);   // đốm lửa xanh trên ô (shader loại 8 như đèn lồng — tuần 8 mục 2)
    if (c.ring > 0 && c.ring < 1) A.push(w.x, y0 + .09, w.z, TS * 5.2, TS * 5.2, 0, 0, 1.1 * f, 1.6 * f, 2.6 * f, 1, 4, 0, c.ring, 1);
    // Tia đi từ tâm đèn, sau đó tách thành vòng sao ở ô được soi.
    if (vu) {
      const lamp = vu.light, x = lamp ? lamp.lx : vu.x, y = lamp ? lamp.ly - .3 : vu.y + 1.75 * skOf(vu);
      skBeam(SG, x, y, lamp ? lamp.lz : vu.z, w.x, y0 + .5, w.z, [.4, .75, 1.6], c.flare * .8);
    }
    if (c.ring > 0 && c.ring < 1) {
      const spread = easeOut(c.ring), life = Math.sin(PI * c.ring) * f;
      for (let i = 0; i < 8; i++) {
        const angle = i * TAU / 8 + spread * .42, r = .25 + spread * TS * 1.22;
        const x = w.x + Math.sin(angle) * r, z = w.z + Math.cos(angle) * r;
        const rise = .2 + spread * (.31 + (i % 3) * .13);
        A.push(x, y0 + rise, z, .2, .32, angle, 0, .55, 1.65, 2.8, life, 5, i, 0, 0);
      }
    }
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
  } else if (c.skill === 'trieu') {
    // Triều: cột nước lam dâng lên giữa ô rồi đổ xuống, mặt nước lan ra cả ô + vòng sóng loang (ô ngập thường trực vẽ ở veMoiTruong).
    const g = c.glow * f, h = Math.sin(Math.min(1, c.glow) * PI) * 1.6;
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + t * 2, r = .25 + .15 * Math.sin(t * 5 + i); A.push(w.x + Math.cos(a) * r, y0 + .2 + h * (.4 + .6 * ((i * 37) % 7) / 7), w.z + Math.sin(a) * r, .3, .5, 0, 0, .35 * g, .8 * g, 1.6 * g, .7, 2, 0, 0, 0); }
    A.push(w.x, y0 + .06, w.z, TS * 1.4 * c.glow, TS * 1.4 * c.glow, 0, 0, .25 * g, .6 * g, 1.2 * g, .8, 2, 0, 0, 1);
    if (c.ring > 0 && c.ring < 1) A.push(w.x, y0 + .08, w.z, TS * 2.6, TS * 2.6, 0, 0, .6 * f, 1.2 * f, 2 * f, 1, 4, 0, c.ring, 1);
    if (vu) skBeam(SG, vu.x, vu.y + 1.2 * skOf(vu), vu.z, w.x, y0 + .4, w.z, [.3, .6, 1.2], c.flare * .7);
    skLight(w.x, y0 + 1, w.z, 6 * g, 0x7fc0ff);
  } else if (c.skill === 'cuon' && vt) {
    // Cuốn: xoáy nước dưới chân mục tiêu (nét xoắn quay) + dải sóng chạy từ mục tiêu về Lam Thủy; mục tiêu trượt theo slide (55-units).
    const g = Math.max(c.wave < 1 ? c.wave : 0, c.slide >= 0 && c.slide < 1 ? 1 - c.slide : 0) * f, N = 16;
    if (g > .02) for (let j = 0; j < N; j++) { const a0 = j / N * TAU * 2 - t * 6, a1 = (j + 1) / N * TAU * 2 - t * 6, r0 = .15 + .55 * j / N, r1 = .15 + .55 * (j + 1) / N;
      SG.push(vt.x + Math.cos(a0) * r0, vt.y + .12, vt.z + Math.sin(a0) * r0, .05, vt.x + Math.cos(a1) * r1, vt.y + .12, vt.z + Math.sin(a1) * r1, .05, .5, 1.1, 1.9, g * (1 - j / N * .5)); }
    if (vu && c.wave > 0 && c.wave < 1) { const q = c.wave; for (let i = 0; i < 4; i++) { const u0 = clamp(q - i * .08, 0, 1), x = lerp(vt.x, vu.x, u0), z = lerp(vt.z, vu.z, u0); A.push(x, vt.y + .15 + Math.sin(u0 * PI) * .25, z, .6, .35, 0, 0, .3 * f, .7 * f, 1.4 * f, .8 - i * .15, 2, 0, 0, 0); } }
  } else if (c.skill === 'suong_mat' && vt) {
    // Sương Mát: màn sương lam mát phủ quanh người + giọt nước rơi; vòng sương loang dưới chân; đốm hồi máu xanh như hồi máu thường.
    const g = c.heal * f, sc = skOf(vt);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .7, yy = vt.y + (.5 + .25 * (i % 3)) * sc; A.push(vt.x + Math.cos(a) * .45 * sc, yy, vt.z + Math.sin(a) * .45 * sc, .9 * sc, .6 * sc, 0, 0, .3 * g, .55 * g, .8 * g, .55, 2, 0, 0, 0); }
    for (let i = 0; i < 5; i++) { const h = ((c.heal * 1.8 + i * .21) % 1), a = i * 2.3; A.push(vt.x + Math.cos(a) * .3 * sc, vt.y + (2.1 - h * 1.8) * sc, vt.z + Math.sin(a) * .3 * sc, .07, .14, 0, 0, .6 * g, 1.1 * g, 1.8 * g, 1 - h, 0, 0, 0, 0); }
    if (c.pulse > 0 && c.pulse < 1) A.push(vt.x, vt.y + .08, vt.z, TS * 2, TS * 2, 0, 0, .6 * f, 1.1 * f, 1.6 * f, 1, 4, 0, c.pulse, 1);
    if (vu && vu !== vt) skBeam(SG, vu.x, vu.y + 1.2 * skOf(vu), vu.z, vt.x, vt.y + 1 * sc, vt.z, [.4, .75, 1.2], c.flare * .5);
  } else if (vt) {   // kỹ năng khác (hồi máu của y sư Viện…): đốm xanh lá bay lên
    const g = c.heal * f; if (g > .01) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t, h = (c.heal * 1.6 + i * .27) % 1.6; A.push(vt.x + Math.cos(a) * .5, vt.y + .3 + h, vt.z + Math.sin(a) * .5, .12, .12, 0, 0, .6 * g, 2 * g, .8 * g, 1 - h / 1.6, 0, 0, 0, 0); }
  }
}

// ----- Hỏa: chồng lên Timeline trận -----
function veHoa(S, t, b, A, SG) {
  const vu = skView(b.a), vt = skView(b.d); if (!vu || !vt) return;
  if (b.skill === 'set_uot') return veSet(S, t, b, A, SG, vu, vt);   // Sét Ướt (tuần 9 mục 4)
  const ax = vu.x, ay = vu.y + 1.75 * skOf(vu), az = vu.z, bx = vt.x, by = vt.y + 1.05 * skOf(vt), bz = vt.z;
  // Luồng lửa xanh: đầu luồng đi từ đèn lồng tới mục tiêu (stream), đuôi đuổi theo rồi tắt (tail). 9 cục lửa + nét lõi.
  const head = b.stream, tail = b.stream >= 1 ? b.tail : 0;
  if (head > 0 && tail < 1) {
    const N = 9, at = u => [lerp(ax, bx, u), lerp(ay, by, u) + Math.sin(u * PI) * .45, lerp(az, bz, u)];
    for (let i = 0; i <= N; i++) {
      const u = tail + (head - tail) * i / N, [x, y, z] = at(u), j = Math.sin(t * 23 + i * 1.7) * .06, s = .28 + .22 * (i / N);
      A.push(x + j, y, z - j, s, s * 1.35, 0, 1, 1.9, 1.9, 1.9, 1 - tail, 8, 7.1 + i, denFlick(t, i), 0);   // lửa xanh loại 8 (tuần 8 mục 2)
    }
    for (let i = 0; i < 6; i++) { const u0 = tail + (head - tail) * i / 6, u1 = tail + (head - tail) * (i + 1) / 6, p = at(u0), q = at(u1); SG.push(p[0], p[1], p[2], .08, q[0], q[1], q[2], .08, .8, 1.4, 2.6, 1 - tail); }
    const [hx, hy, hz] = at(head); skLight(hx, hy, hz, 12 * (1 - tail), 0x5aa8ff);
  }
  if (b.burn > 0) {   // dấu hiệu Bỏng: 3 lưỡi lửa xanh nhỏ quanh người + quầng
    const g = b.burn, sc = skOf(vt);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + t * 1.3; luaXanh(A, vt.x + Math.cos(a) * .38 * sc, vt.y + (.45 + .4 * i) * sc, vt.z + Math.sin(a) * .38 * sc, .5 * g * sc, g, 2.1 + i, t); }
    A.push(vt.x, vt.y + 1 * sc, vt.z, 2 * sc, 2.4 * sc, 0, 0, .2 * g, .45 * g, 1.1 * g, .7, 2, 0, 0, 0);
  }
  if (b.fire > 0) {   // ô rừng bắt lửa: lửa xanh bùng lên trên ô (rồi veMoiTruong vẽ tiếp theo S.fires) — cùng màu đèn lồng (tuần 8 mục 2)
    const g = b.fire, f = b.fx, y0 = standY(S, f[0], f[1]), p = tileWorld(S, f[0], f[1]);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .6, r = i ? .65 : 0; luaXanh(A, p.x + Math.cos(a) * r, y0 + .15, p.z + Math.sin(a) * r, (i ? .8 : 1.3) * g, g, 5.3 + i, t); }
    A.push(p.x, y0 + .08, p.z, TS * 1.3, TS * 1.3, 0, 0, .35 * g, .7 * g, 1.6 * g, .7, 2, 0, 0, 1);
    if (!SKFX.light.alive) skLight(p.x, y0 + 1, p.z, 8 * g, 0x5aa8ff);
  }
}

// ----- Sét Ướt (tuần 9 mục 4): tia sét gấp khúc tay → mục tiêu, rồi các tia nhỏ chạy sát mặt nước sang quân bị lan -----
// Khúc gấp lấy từ hàm băm của (i, khung 1/12 s) → nhảy hình như sét thật, tất định theo đồng hồ (không gọi RNG).
function zigzag(SG, ax, ay, az, bx, by, bz, k, w, seed, t, n = 8, amp = .28) {
  if (!(k > .02)) return;
  const fr = Math.floor(t * 12), h = i => { const s = Math.sin(i * 12.9898 + fr * 78.233 + seed * 37.7) * 43758.5453; return s - Math.floor(s) - .5; };
  let p = [ax, ay, az];
  for (let i = 1; i <= n; i++) {
    const u = i / n, e = i === n ? 0 : amp * Math.sin(u * PI), q = [lerp(ax, bx, u) + h(i) * e, lerp(ay, by, u) + h(i + 50) * e, lerp(az, bz, u) + h(i + 99) * e];
    SG.push(p[0], p[1], p[2], w, q[0], q[1], q[2], w, 1.6, 2.1, 2.8, k); SG.push(p[0], p[1], p[2], w * 2.6, q[0], q[1], q[2], w * 2.6, .25, .45, 1.1, k * .5); p = q;
  }
}
function veSet(S, t, b, A, SG, vu, vt) {
  const ax = vu.x, ay = vu.y + 1.25 * skOf(vu), az = vu.z, bx = vt.x, by = vt.y + 1.0 * skOf(vt), bz = vt.z;
  const head = b.stream, tail = b.stream >= 1 ? b.tail : 0, k = 1 - tail;
  if (head > 0 && tail < 1) {
    zigzag(SG, ax, ay, az, lerp(ax, bx, head), lerp(ay, by, head), lerp(az, bz, head), k, .05, 1, t, 9, .35);
    A.push(ax, ay, az, .9, .9, 0, 0, .8 * k, 1.1 * k, 2 * k, .8, 2, 0, 0, 0);
    if (head >= 1) { A.push(bx, by, bz, 2.2, 2.2, 0, 0, .9 * k, 1.3 * k, 2.4 * k, .9, 2, 0, 0, 0); A.push(vt.x, vt.y + .08, vt.z, TS * 1.6, TS * 1.6, 0, 0, .5 * k, .9 * k, 1.8 * k, .8, 2, 0, 0, 1); }
    skLight(bx, by + .5, bz, 14 * k * (.7 + .3 * Math.sin(t * 40)), 0xbfe0ff);
  }
  if (b.arc > 0 && b.chain) for (let i = 0; i < b.chain.length; i++) {   // sét lan: tia nhỏ sát mặt nước từ mục tiêu sang từng quân bị lan
    const [cx, cy, hit] = b.chain[i], p = tileWorld(S, cx, cy), y0 = standY(S, cx, cy), g = b.arc * (hit ? 1 : .5);
    zigzag(SG, vt.x, vt.y + .25, vt.z, p.x, y0 + (hit ? .7 : .2), p.z, g, .035, 7 + i, t, 7, .22);
    if (hit) A.push(p.x, y0 + .8, p.z, 1.4, 1.4, 0, 0, .7 * g, 1 * g, 2 * g, .8, 2, 0, 0, 0);
    A.push(p.x, y0 + .07, p.z, TS * 1.2, TS * 1.2, 0, 0, .35 * g, .6 * g, 1.3 * g, .7, 2, 0, 0, 1);
  }
}

// ----- Lửa xanh của đèn Trấn (tuần 8 mục 2): cùng shader loại 8 với đèn lồng (40-fx / 58-anhsang) -----
// (x, y, z) = chân ngọn lửa; s = cỡ; k = độ sáng 0–1; seed: lệch nhiễu cho từng ngọn. Không thêm draw call (lô sprite cộng màu).
function luaXanh(A, x, y, z, s, k, seed, t) {
  if (!(k > .01)) return;
  const fl = denFlick(t, seed);
  A.push(x, y - s * .08, z, s * (.9 + .1 * fl), s * 1.6 * (.8 + .25 * fl), 0, 1, 1.9, 1.9, 1.9, k, 8, seed, fl, 0);
}
// Môi trường thường trực theo logic (S.fires, S.lights, quân đang Bỏng). Chỉ đọc, không ghi gì vào logic.
const MT = { lights: [] };
function veMoiTruong(S, P, t, A) {
  let li = 0;
  const pool = (x, y, z, I, col, seed) => { const L = MT.lights[li] || (MT.lights[li] = { lI: 0, lx: 0, ly: 0, lz: 0, lCol: col, lseed: seed, alive: true, prio: 2 }); li++;
    L.lx = x; L.ly = y; L.lz = z; L.lI = I; L.lCol = col; L.lseed = seed; L.alive = true; UNITS.torch.push(L); };
  // Ô rừng đang cháy: cụm lửa xanh (1 lớn + 4 nhỏ quanh), quầng xanh trên đất, khói mỏng; đèn điểm xanh (ưu tiên sau đèn lồng).
  for (const f of S.fires || []) {
    const p = tileWorld(S, f.x, f.y), y0 = standY(S, f.x, f.y), sd = f.x * 7.1 + f.y * 3.3, left = Math.max(0, Math.min(1, (f.until - S.turn) / 2));
    const g = .7 + .3 * left;   // lượt cuối: lửa thấp hơn
    luaXanh(A, p.x, y0 + .1, p.z, 1.35 * g, 1, sd, t);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .7, r = .62; luaXanh(A, p.x + Math.cos(a) * r, y0 + .08, p.z + Math.sin(a) * r, .85 * g, .95, sd + i * 1.9, t); }
    // tán cây bốc cháy: 3 lưỡi lửa ở độ cao tán (thấy được cả khi cây che ô)
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + t * .4, r = .45; luaXanh(A, p.x + Math.cos(a) * r, y0 + 1.3 + .3 * i, p.z + Math.sin(a) * r, 1.05 * g, .95, sd + 11 + i * 2.3, t); }
    A.push(p.x, y0 + .08, p.z, TS * 1.6, TS * 1.6, 0, 0, .35, .75, 1.9, .85 * g, 2, 0, 0, 1);
    A.push(p.x, y0 + 1.4, p.z, 3, 3.8, 0, 0, .2, .45, 1.2, .75 * g, 2, 0, 0, 0);
    pool(p.x, y0 + 1.2, p.z, 9 * g * denFlick(t, sd), 0x5aa8ff, sd);
  }
  // Nguồn sáng Soi: đèn nhỏ lửa xanh trên ô + quầng sáng bán kính (dịu hơn lúc vừa thắp), tắt dần ở lượt cuối.
  for (const l of S.lights || []) {
    if (l.kind) continue;
    if (l.r === DATA.skills.skills.den_dan.effects[0].radius) {
      const d = P.cast;
      if (d?.skill === 'den_dan' && d.x === l.x && d.y === l.y && d.u.uid === l.uid && d.t < d.ti) continue;
      const p = tileWorld(S, l.x, l.y), y = standY(S, l.x, l.y);
      const last = S.turn >= l.until - 1, k = last ? .52 + .32 * Math.sin(t * 18 + l.x) : 1;
      chieuLantern(A, p.x + .16 * Math.sin(t * 1.9 + l.x), y + 2.3 + .1 * Math.cos(t * 2), p.z, .65, k, t);
      pool(p.x, y + 1.8, p.z, 9 * k, 0xffbc63, l.uid);
      continue;
    }   // đuốc / tháp của map (tuần 8 mục 4): vẽ ở 59-suong
    const p = tileWorld(S, l.x, l.y), y0 = standY(S, l.x, l.y), sd = 31 + l.x * 5.3 + l.y * 2.9, k = (S.turn >= l.until - 1 ? .6 : 1) * (.92 + .08 * Math.sin(t * 2.3 + sd));
    // đèn Soi lơ lửng trên ô (trên tầm tán cây): lửa xanh + lõi sáng + quầng; nhấp nhô nhẹ
    const hy = y0 + 2.3 + .12 * Math.sin(t * 1.6 + sd);
    luaXanh(A, p.x, hy - .25, p.z, .55, k, sd, t);
    A.push(p.x, hy, p.z, .22, .22, 0, 0, 2.4, 2.8, 3.4, k, 0, 0, 0, 0);
    A.push(p.x, hy, p.z, 2.2, 2.2, 0, 0, .35 * k, .6 * k, 1.2 * k, .7, 2, 0, 0, 0);
    for (let dy = -l.r; dy <= l.r; dy++) for (let dx = -l.r; dx <= l.r; dx++) {
      const d = Math.abs(dx) + Math.abs(dy), x = l.x + dx, y = l.y + dy; if (d > l.r || !Core.inside(S, x, y)) continue;
      const q = tileWorld(S, x, y), kk = k * (1 - d / (l.r + 1) * .6);
      A.push(q.x, standY(S, x, y) + .06, q.z, TS * 1.5, TS * 1.5, 0, 0, .5 * kk, .85 * kk, 1.6 * kk, .7, 2, 0, 0, 1);
    }
    pool(p.x, hy, p.z, 9 * k, 0xa8dcff, sd);
  }
  // Ô ngập do Triều (tuần 9 mục 4): mặt nước lam mờ phủ ô + 2 vòng gợn lan chậm; lượt cuối thì nhạt dần (ô sắp khô).
  for (const f of S.floods || []) {
    const p = tileWorld(S, f.x, f.y), y0 = standY(S, f.x, f.y), sd = f.x * 3.7 + f.y * 5.1, k = S.turn >= f.until - 1 ? .55 : 1;
    A.push(p.x, y0 + .05, p.z, TS * 1.55, TS * 1.55, 0, 0, .14 * k, .32 * k, .5 * k, .9, 2, 0, 0, 1);
    for (let i = 0; i < 2; i++) { const age = ((t * .35 + i * .5 + sd) % 1); A.push(p.x + Math.sin(sd + i) * .3, y0 + .07, p.z + Math.cos(sd * 1.3 + i) * .3, TS * .9, TS * .9, 0, 0, .25 * k, .45 * k, .7 * k, 1 - age, 4, 0, age, 1); }
  }
  // Lam Thủy (look.wet): chân trần để lại vệt nước — vũng sáng lam nhỏ dưới chân, gợn chậm.
  for (const v of UNITS.views) {
    if (!v.look.wet || v.u.hp <= 0 || !fogShow(v.u)) continue;
    const age = (t * .5 + v.seed) % 1;
    A.push(v.x, v.y + .06, v.z, TS * .75, TS * .75, 0, 0, .12, .28, .45, .8, 2, 0, 0, 1);
    A.push(v.x, v.y + .07, v.z, TS * .9, TS * .9, 0, 0, .2, .4, .6, 1 - age, 4, 0, age, 1);
  }
  // Quân đang Bỏng: 2 lưỡi lửa xanh nhỏ bám quanh người (thường trực, cùng màu với Hỏa).
  for (const v of UNITS.views) {
    const u = v.u; if (u.hp <= 0 || !u.statuses || !u.statuses.some(q => q.id === 'bong') || !fogShow(u)) continue;
    const sc = skOf(v);
    for (let i = 0; i < 2; i++) { const a = i * PI + t * 1.1 + v.seed; luaXanh(A, v.x + Math.cos(a) * .32 * sc, v.y + (.35 + .45 * i) * sc, v.z + Math.sin(a) * .32 * sc, .34 * sc, .85, v.seed + i * 4.1, t); }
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

// T13-10a · Hình vẽ theo nhịp Play đã có. Tất cả hình dùng lô FX chung, không thêm mesh hay draw call.
const CHIEU_GOLD = [1.55, .94, .28], CHIEU_BLUE = [.24, .65, 2], CHIEU_RED = [1.65, .38, .12];
const CHIEU_CAST = { den_dan: veDenDan, tran_hoa: veTranHoa, den_ho_menh: veDenHoMenh, che_chan: veCheChan, yem_ho: veYemHo };
const CHIEU_BATTLE = { tru_ta: { draw: veTruTa, sound: 'charge' }, da_lo: { draw: veDaLo, sound: 'clash' } };
const chieuCount = (full, lite) => R.lite ? lite : full;
const chieuApplied = (action, type) => action.effects?.find(e => e.type === type && e.applied);
const chieuLine = (SG, a, b, width, color, alpha) => SG.push(...a, width, ...b, width, ...color, alpha);

function chieuShape(kind, x, y, z, w, h, color, alpha, rot = 0) {
  FX.alpha.push(x, y, z, w, h, rot, 0, ...color, alpha, kind, 0, 0, 0);
}

function chieuRing(A, x, y, z, size, color, alpha, age) {
  A.push(x, y, z, size, size, 0, 0, ...color, alpha, 4, 0, age, 1);
}

function chieuLantern(A, x, y, z, size, alpha, t) {
  chieuShape(11, x, y, z, size, size * 1.28, [1, .66, .26], alpha, Math.sin(t * 3) * .12);
  A.push(x, y, z, size * 1.9, size * 1.9, 0, 0, 1.5, .76, .24, alpha * .65, 2, 0, 0, 0);
  A.push(x, y - size * .13, z, size * .37, size * .5, 0, 0, 2, 1.7, 1.27, alpha, 0, 0, 0, 0);
}

function veChieuSatThuong(S, P, t, b, A, SG) {
  const entry = CHIEU_BATTLE[b.skill];
  if (!entry) return false;
  const v = skView(b.d), action = P.battle;
  if (v) {
    const beat = Play.beats(action.res).strikes[0];
    const drop = clamp((action.t - beat.t0) / (beat.ti - beat.t0), 0, 1);
    const age = clamp((action.t - beat.ti - beat.stop) / .65, 0, 1);
    entry.draw(S, action, b, v, t, A, SG, drop, age, action.t >= beat.ti);
  }
  return true;
}

function veTruTa(S, action, b, v, t, A, SG, drop, age, impact) {
  const x = v.x, y = v.y, z = v.z;
  // Ấn hiện trước, vòng nét khép lại, rồi giữ một nhịp trước khi đóng xuống.
  const trace = clamp(drop / .38, 0, 1);
  const fall = clamp((drop - .68) / .32, 0, 1);
  if (!impact && trace > 0) {
    const n = chieuCount(16, 8), r = .77 - .18 * fall;
    const h = y + 2.65 - fall * fall * 1.2;
    for (let i = 0; i < Math.ceil(trace * n); i++) {
      const a = i * TAU / n + drop, b = a + TAU / n * .79;
      chieuLine(SG, [x + Math.cos(a) * r, h, z + Math.sin(a) * r],
        [x + Math.cos(b) * r, h, z + Math.sin(b) * r], .036, CHIEU_GOLD, .8);
    }
  }
  if (!impact || age < .34) {
    const h = 2.9 - fall * fall * 1.5, show = impact ? 1 - age / .34 : Math.min(1, .35 + drop * 3);
    chieuShape(9, x, y + h, z, 1.08, 1.08, [.82, .082, .045], show, drop * .12);
    A.push(x, y + h, z, 1.8, 1.8, 0, 0, 1.3, .15, .05, show * .8, 2, 0, 0, 0);
  }
  if (!impact || age >= 1 || !action.res.strikes[0].hit) return;
  const n = chieuCount(12, 5), f = 1 - age, r = .55 + age * 1.65;
  chieuRing(A, x, y + .08, z, 4, CHIEU_GOLD, f, age);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + age * .8, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = y + .25 + age * .85;
    const top = [px, h + .25, pz];
    chieuLine(SG, [px, h, pz], top, .033, CHIEU_GOLD, f);
    chieuLine(SG, [px + .15, h + .14, pz], [px - .14, h + .14, pz], .026, CHIEU_GOLD, f);
  }
  if (chieuApplied(action, 'status')?.id === 'choang') {
    skStars(A, v, t, f);
    for (let i = 0; i < chieuCount(6, 2); i++) {
      const a = i * 2.39, r = age * (1 + i * .12);
      FX.alpha.push(x + Math.cos(a) * r, y + 1 + age * 1.5, z + Math.sin(a) * r, .65, .92, a, 0, .06, .045, .07, f * .8, 0, i + 4, age, 0);
    }
  }
}

function veDaLo(S, action, b, v, t, A, SG, drop, age, impact) {
  const { x, y, z } = v, color = [.65, .54, .43];
  if (!impact) {
    const r = .56 + drop * drop * 1.2;
    FX.alpha.push(x, y + .07, z, r, r, 0, 0, .11, .08, .075, .83, 0, 13, 0, 1);
    const fall = clamp((drop - .18) / .82, 0, 1);
    chieuShape(10, x, y + .26 + (1 - fall * fall * fall) * 4.4, z, 1.52, 1.36, color, 1, fall * 1.45);
    return;
  }
  if (age >= 1) return;
  const wall = chieuApplied(action, 'wall'), dest = wall ? tileWorld(S, wall.x, wall.y) : v;
  const wallY = wall ? standY(S, wall.x, wall.y) : y;
  chieuRing(A, x, y + .07, z, 3.4, [.75, .54, .34], (1 - age) * .8, age);
  for (let i = 0; i < chieuCount(9, 4); i++) {
    const a = i * 2.39, r = age * (1.2 + i * .07), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    FX.alpha.push(px, y + .17 + age * .28, pz, .65 + age, .45 + age * .5, a, 0, .59, .49, .38, (1 - age) * .72, 0, i, age, 0);
    const q = clamp(age * 1.9 - i * .047, 0, 1), scatter = .32 * Math.cos(a);
    chieuShape(10, lerp(x, dest.x + scatter, q), lerp(y, wallY + (wall ? i % 3 * .32 : 0), q) + .2 + Math.sin(q * PI) * .75,
      lerp(z, dest.z + scatter, q), .45, .34, color, 1 - age * age, a + q * 5);
  }
}

function veDenDan(S, action, c, t, A, SG, vu, vt, w, y0) {
  if (vu && !c.imp) {
    const q = clamp(c.t / action.ti, 0, 1);
    chieuLantern(A, lerp(vu.x, w.x, q), lerp(vu.y + 1.65, y0 + 2.3, q) + Math.sin(q * PI) * .95, lerp(vu.z, w.z, q), .65, 1, t);
  }
  if (c.imp && chieuApplied(action, 'light')) {
    const q = clamp((c.t - action.ti) / (c.dur - action.ti), 0, 1);
    chieuRing(A, w.x, y0 + .08, w.z, TS * 7, CHIEU_GOLD, 1.25, q);
  }
}

function chieuPushProgress(c, action) {
  return clamp((c.t - action.ti) / .32, 0, 1);
}

function veTranHoa(S, action, c, t, A, SG, vu, vt, w, y0) {
  if (!vu || !vt) return;
  const dx = w.x - vu.x, dz = w.z - vu.z, len = Math.hypot(dx, dz) || 1, nx = dx / len, nz = dz / len;
  const q = clamp(c.t / (action.ti + .24), 0, 1), f = c.fade, n = chieuCount(8, 4);
  for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, bd = (1 - u * u) * .48, d = len * q * 1.38 + bd;
    const x = vu.x + nx * d - nz * u, z = vu.z + nz * d + nx * u;
    luaXanh(A, x, lerp(vu.y, y0, q) + .26, z, .46 + bd * .6, f, 3 + i, t);
  }
  if (!c.imp || !c.pushFx) return;
  const p = chieuPushProgress(c, action);
  if (c.pushFx.moved) {
    for (let i = 0; i < n; i++) {
      const s = i / n * p;
      luaXanh(A, lerp(w.x, vt.x, s), y0 + .11, lerp(w.z, vt.z, s), .55 * f, f, 7 + i, t);
    }
  } else if (c.pushFx.bump) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39, x = vt.x + nx * .5, z = vt.z + nz * .5, y = vt.y + .36 + p * .83;
      chieuLine(SG, [x, y, z], [x + Math.cos(a) * p, y + .24, z + Math.sin(a) * p], .037, CHIEU_BLUE, (1 - p) * f);
    }
  }
}

function chieuPetals(SG, v, t, opacity, crack, build = 1) {
  const n = chieuCount(32, 16), r = .94 * skOf(v);
  function point(a) {
    const wave = .5 + .5 * Math.cos(a * 5);
    return [v.x + Math.cos(a) * r, v.y + .22 + wave * r * 1.55 * build, v.z + Math.sin(a) * r];
  }
  for (let i = 0; i < n; i++) {
    if (i >= Math.ceil(n * build) || (crack > 0 && i % 5 === 0)) continue;
    const a = i / n * TAU + t * .42;
    chieuLine(SG, point(a), point(a + TAU / n), .035, [1.3, .66, .89], opacity);
  }
}

function veDenHoMenh(S, action, c, t, A, SG, vu, vt) {
  if (!vu || !vt || (c.imp && chieuApplied(action, 'shield'))) return;
  const q = clamp(c.t / action.ti, 0, 1);
  chieuLantern(A, lerp(vu.x, vt.x, q), lerp(vu.y, vt.y, q) + 1.8 + Math.sin(q * PI) * .45, lerp(vu.z, vt.z, q), .46, c.fade, t);
  chieuPetals(SG, vt, t, q * .78, 0, q);
}

function chieuFacing(S, v, ally) {
  let foe = null, distance = Infinity;
  for (const u of S.units) {
    if (u.hp <= 0 || u.side !== 'dich' || !fogShow(u)) continue;
    const d = Math.abs(u.x - v.u.x) + Math.abs(u.y - v.u.y);
    if (d < distance) { distance = d; foe = skView(u); }
  }
  const aim = foe || ally, dx = (aim?.x ?? v.x) - v.x, dz = (aim?.z ?? v.z + 1) - v.z;
  const len = Math.hypot(dx, dz) || 1;
  return [dx / len, dz / len];
}

function chieuShieldPos(S, v, ally) {
  const [nx, nz] = chieuFacing(S, v, ally);
  return [v.x + nx * .65, v.y + .8 * skOf(v), v.z + nz * .65];
}

function veCheChan(S, action, c, t, A, SG, vu, vt) {
  if (!vu || !vt || (c.imp && chieuApplied(action, 'shield'))) return;
  const p = chieuShieldPos(S, vu, vt);
  chieuShape(12, p[0], p[1], p[2], 1.02, 1.42, [.58, .33, .12], c.fade, (1 - c.k) * .21);
  chieuLine(SG, p, [vt.x, vt.y + .48, vt.z], .054, CHIEU_GOLD, c.k * .8);
}

function veYemHo(S, action, c, t, A, SG, vu, vt) {
  if (!vu || !vt) return;
  const q = clamp(c.t / action.ti, 0, 1), f = c.fade, x = lerp(vu.x, vt.x + .42, q), z = lerp(vu.z, vt.z + .35, q);
  const y = lerp(vu.y + 1.65, vt.y + .18, q) + Math.sin(q * PI) * 1.05;
  const tip = [x, y, z], tail = [x + .36, y + .47, z + .16];
  chieuLine(SG, tip, tail, .044, CHIEU_GOLD, f);
  const ribbon = [tail[0] + .37, tail[1] + .09 * Math.sin(t * 12), tail[2] + .22];
  chieuLine(SG, tail, ribbon, .085, CHIEU_RED, f);
  if (!c.imp || !chieuApplied(action, 'buff')) return;
  A.push(x, y + .17, z, .7, .8, 0, 0, ...CHIEU_RED, f, 2, 0, 0, 0);
  A.push(vt.x, vt.y + 1.1, vt.z, 2, 2.6, 0, 0, ...CHIEU_RED, .67 * f, 2, 0, 0, 0);
  const h = vt.y + 2.15 * skOf(vt) + c.k * .48, p = [vt.x, h + .35, vt.z];
  chieuLine(SG, [vt.x, h - .32, vt.z], p, .059, CHIEU_RED, f);
  chieuLine(SG, [vt.x - .24, h + .02, vt.z], p, .055, CHIEU_RED, f);
  chieuLine(SG, [vt.x + .24, h + .02, vt.z], p, .055, CHIEU_RED, f);
}

// Trạng thái khiên không lưu tên chiêu, nên chỉ nhớ nguồn trong phần vẽ của bàn hiện tại.
const CHIEU_SHIELDS = new Map();
let chieuShieldBoard;
function veKhienChieu(S, P, t, A, SG) {
  if (chieuShieldBoard !== S) { chieuShieldBoard = S; CHIEU_SHIELDS.clear(); }
  const c = P.cast;
  if (c && (c.skill === 'den_ho_menh' || c.skill === 'che_chan') && c.t >= c.ti && chieuApplied(c, 'shield')) {
    const id = chieuApplied(c, 'shield').statuses[0].id;
    if (CHIEU_SHIELDS.get(c.tg.uid)?.cast !== c) CHIEU_SHIELDS.set(c.tg.uid, { cast: c, id });
  }
  for (const [uid, entry] of CHIEU_SHIELDS) {
    const { cast, id } = entry, vt = skView(cast.tg), vu = skView(cast.u);
    if (!vt || !fogShow(vt.u) || vt.u.hp <= 0) { CHIEU_SHIELDS.delete(uid); continue; }
    const live = vt.u.statuses?.some(s => s.id === id);
    const battle = P.battle;
    const age = entry.hit?.battle === battle && battle ? battle.t - entry.hit.at : 1;
    const hit = clamp(1 - age / .37, 0, 1);
    if (!live && !hit) entry.out ??= t;
    const fade = entry.out == null ? 1 : clamp(1 - (t - entry.out) / .32, 0, 1);
    if (!fade) { CHIEU_SHIELDS.delete(uid); continue; }
    if (cast.skill === 'che_chan') {
      if (!vu || !fogShow(vu.u) || vu.u.hp <= 0) continue;
      const p = chieuShieldPos(S, vu, vt);
      chieuShape(12, p[0], p[1], p[2], 1.05, 1.48, [.58, .33, .12], fade);
      chieuLine(SG, p, [vt.x, vt.y + .48, vt.z], .055, CHIEU_GOLD, fade * .85);
    } else {
      const a = t * 2.6, r = .76 + hit * Math.sin(age * 28) * .22, x = vt.x + Math.cos(a) * r, z = vt.z + Math.sin(a) * r;
      const y = vt.y + 1.72 + .18 * Math.sin(a);
      if (entry.out == null) {
        chieuLantern(A, x, y, z, .47, 1, t);
        const build = cast === c ? clamp(.74 + (c.t - c.ti) * 3, .74, 1) : 1;
        chieuPetals(SG, vt, t, .8, hit, build);
        if (hit > 0) {
          const a0 = a + .65, dx = Math.cos(a0) * .75, dz = Math.sin(a0) * .75;
          const p = [vt.x + dx, vt.y + .55, vt.z + dz];
          const q = [vt.x + dx * .72, vt.y + 1.04, vt.z + dz * 1.18];
          const r = [vt.x + dx * 1.17, vt.y + 1.48, vt.z + dz * .82];
          const core = [1.8, 1.38, .89];
          chieuLine(SG, p, q, .039, core, hit);
          chieuLine(SG, q, r, .035, core, hit);
        }
      } else FX.alpha.push(x, y + 1 - fade, z, .5, .64, 0, 0, .72, .66, .61, fade * .65, 0, 9, 1 - fade, 0);
    }
  }
}

function chieuShieldImpact(S, P, strike, vt) {
  const entry = chieuShieldBoard === S ? CHIEU_SHIELDS.get(strike.to) : null;
  if (!entry || !strike.absorbed) return false;
  const battle = P.battle;
  const i = battle.res.strikes.indexOf(strike);
  entry.hit = { battle, at: Play.beats(battle.res).strikes[i].ti };
  if (entry.cast.skill !== 'che_chan') return false;
  const v = skView(entry.cast.u);
  if (!v || v.u.hp <= 0 || !fogShow(v.u)) return false;
  const [x, y, z] = chieuShieldPos(S, v, vt);
  fxSparks(x, y, z, chieuCount(10, 4), 3.4, 2.3, 1.6, .65, { size: .055, life: .48 });
  AU.play('clash', clamp((x - CAM.x) / 14, -1, 1), .62);
  return true;
}
