// ===== Vân Đăng · Vẽ thủy triều + đèn lồng của dân (tuần 10 mục 3a, Ch.8) =====
// Chỉ đọc logic (S.tide, S.lanterns, Core.tidePlan), không ghi gì vào logic. Gọi mỗi khung từ 57-skillfx (trieuFX), mọi chuyển động theo
// đồng hồ game t → record.js khớp từng khung.
//   - Nước triều: hai lớp mặt nước chàm trong suốt (nông mỏng sát đất — quân lội tới mắt cá; sâu cao hơn, tối hơn) phủ các ô đang ngập,
//     mắt cá), sâu thì cao hơn và tối hơn (thêm lớp sprite sẫm). Dựng lại khi mức nước đổi; gắn vào nhóm bàn cờ (đổi map là mất theo).
//   - Báo nước lên: ô sắp ngập nhấp nháy viền lam (lượt ta, khi rảnh tay) — ô vuông tô màu ở 56-overlay, đây chỉ thêm gợn sóng.
//   - Đèn lồng của dân: cột tre + đèn ông sao 5 cánh (vàng = soi sương, đỏ = +Sức, lam = +Thủ), quầng ấm chập chờn; đèn soi sương
//     có đèn điểm (bể đèn đuốc) + vòng sáng trên đất bán kính soi.
const TRIEU = { B: null, key: '', water: null, lamps: null, lights: [], broke: null, brokeKey: '', seen: {}, out: null, t0: -9, fk: 1 };
R.trieu = TRIEU;   // cho test_trieu_mau
const TRIEU_FADE = .6, TRIEU_SINK = .3;   // T13-12: mặt nước dâng / rút mượt trong ~0,6 s (đồng hồ trận G.t)
const TRIEU_COL = { sang: [1, .78, .32], suc: [1, .32, .2], thu: [.4, .7, 1] };

// Hai lớp nước (nông / sâu): mặt phẳng màu chàm trong suốt — vật liệu riêng không ánh sáng, vì MAT.water của bàn cờ đọc bản đồ độ sâu dựng
// lúc build (ô đất → coi là bờ, vẽ thành bọt trắng). Ánh trăng lấp lánh + gợn sóng thêm bằng sprite cộng màu ở trieuFX.
const TRIEU_MAT = {};
function trieuMat(k) {
  return TRIEU_MAT[k] || (TRIEU_MAT[k] = new THREE.MeshBasicMaterial({ color: k === 'sau' ? 0x0a1a32 : 0x1c3a58, transparent: true, opacity: k === 'sau' ? .86 : .62, depthWrite: false }));
}
function trieuWater(S) {
  const out = { nong: [], sau: [] };
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
    const down = (S.bridgesDown || []).some(b => b[0] === x && b[1] === y);   // cầu đã sập (tuần 10 mục 3b): phủ nước sâu + xác cầu gãy (trieuBroken, 3b-2)
    const st = down ? 'sau' : Core.tideAt(S, x, y); if (st !== 'nong' && st !== 'sau') continue;
    const p = tileWorld(S, x, y), top = (Core.tile(S, x, y).h | 0) * HS + (st === 'sau' ? (down ? .55 : .4) : .14), hf = TS / 2 + .02;
    const a = [p.x - hf, p.z - hf], b = [p.x + hf, p.z - hf], c = [p.x + hf, p.z + hf], d = [p.x - hf, p.z + hf];
    for (const q of [a, d, c, a, c, b]) out[st].push(q[0], top, q[1]);
  }
  return out;
}
function trieuLamps(S) {
  const L = new Soup(), wood = C(0x5a4a30);
  for (const l of S.lanterns || []) {
    const p = tileWorld(S, l.x, l.y), y = (Core.tile(S, l.x, l.y).h | 0) * HS, px = p.x + .74, pz = p.z - .74, col = TRIEU_COL[l.fx] || TRIEU_COL.sang;
    L.cyl(.035, 2.4, px, y + 1.2, pz, wood, { n: 5, l: L_WOOD });
    L.box(.03, .03, .55, px, y + 2.32, pz + .26, wood, { l: L_WOOD });
    const sx = px, sy = y + 1.95, sz = pz + .5, cc = col.slice();
    L.seg([sx, y + 2.32, sz], [sx, sy + .3, sz], .006, .006, COL.rope, { n: 3, jit: 0 });
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; L.box(.07, .3, .05, sx + Math.sin(a) * .14, sy + Math.cos(a) * .14, sz, cc, { r: [0, 0, -a], emis: 1.2, jit: 0 }); }   // 5 cánh sao
    L.ico(.1, sx, sy, sz, cc, { sc: [1, 1, .6], d: 1, emis: 1.4, jit: 0 });
    L.box(.02, .22, .02, sx, sy - .3, sz, C(0xe8c040), { emis: .4, jit: 0, sway: .4 });   // tua
  }
  return L;
}
function trieuDispose(m) { if (!m) return; if (m.parent) m.parent.remove(m); m.geometry.dispose(); }

// T13-12: mặt nước dâng / rút. Lớp cũ chìm xuống TRIEU_SINK và mờ đi, lớp mới từ dưới nổi lên và hiện dần, cùng một nhịp TRIEU_FADE theo đồng hồ trận t.
// Tất định: chỉ phụ thuộc t và lúc mức nước đổi; không đổi logic / RNG. Lớp đang chuyển dùng vật liệu nhân bản (userData.clone) để đổi độ mờ riêng.
function trieuMesh(m) { if (!m) return; if (m.parent) m.parent.remove(m); m.geometry.dispose(); if (m.userData.clone) m.material.dispose(); }
function trieuFade(t) {
  const cur = [TRIEU.water, TRIEU.shade].filter(Boolean);
  if (!TRIEU.out && !cur.some(m => m.userData.fading)) { TRIEU.fk = 1; return; }
  const f = Math.min(1, Math.max(0, (t - TRIEU.t0) / TRIEU_FADE)), k = f * f * (3 - 2 * f); TRIEU.fk = k;
  for (const m of TRIEU.out || []) { m.material.opacity = m.userData.from * (1 - k); m.position.y = -TRIEU_SINK * k; }
  for (const m of cur) if (m.userData.fading) { m.material.opacity = m.userData.base * k; m.position.y = -TRIEU_SINK * (1 - k); }
  if (f < 1) return;
  for (const m of TRIEU.out || []) trieuMesh(m);
  TRIEU.out = null;
  for (const m of cur) if (m.userData.fading) { m.userData.fading = false; m.material.opacity = m.userData.base; m.position.y = 0; }
}

function trieuFX(S, P, t, A) {
  if (typeof G === 'undefined' || !G.B || (!S.tide && !S.lanterns)) return;
  if (TRIEU.B !== G.B) { TRIEU.B = G.B; TRIEU.key = ''; TRIEU.water = TRIEU.shade = null; TRIEU.out = null; TRIEU.fk = 1; TRIEU.lamps = null; TRIEU.broke = null; TRIEU.brokeKey = ''; TRIEU.seen = {}; }
  if (S.bridgesDown && S.bridgesDown.length) trieuBrokenFX(S, t, A);   // cầu gãy (tuần 10 mục 3b-2)
  // mặt nước triều: dựng lại khi mức nước / ô ngập đổi
  if (S.tide) {
    const key = S.tide.level + ':' + S.tiles.map(q => q.c === '~' || q.c === 'W' ? q.c : '').join('');
    if (key !== TRIEU.key) {
      // Lần dựng đầu (vào trận, tải lưu, đổi map) hiện ngay. Mức nước đổi giữa trận: lớp cũ chìm + mờ, lớp mới nổi + hiện dần (trieuFade).
      // Bỏ qua (P.ff = 0) hoặc Hoạt ảnh trận Tắt: thay ngay, không hoạt ảnh.
      const anim = TRIEU.key !== '' && !!P && P.ff !== 0 && G.animMode !== 'off';
      TRIEU.key = key;
      for (const m of TRIEU.out || []) trieuMesh(m);
      TRIEU.out = null;
      const old = [TRIEU.water, TRIEU.shade].filter(Boolean);
      if (anim) { for (const m of old) { if (!m.userData.clone) { m.material = m.material.clone(); m.userData.clone = true; } m.userData.from = m.material.opacity; } TRIEU.out = old; TRIEU.t0 = t; }   // vật liệu chung phải nhân bản trước khi đổi độ mờ
      else for (const m of old) trieuMesh(m);
      TRIEU.water = TRIEU.shade = null;
      const w = trieuWater(S);
      for (const k of ['nong', 'sau']) {
        if (!w[k].length) continue;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(w[k], 3));
        const m = new THREE.Mesh(g, anim ? trieuMat(k).clone() : trieuMat(k)); m.renderOrder = 2; G.B.group.add(m);
        m.userData.base = trieuMat(k).opacity; m.userData.clone = anim; m.userData.fading = anim;
        if (anim) { m.material.opacity = 0; m.position.y = -TRIEU_SINK; }
        if (k === 'nong') TRIEU.water = m; else TRIEU.shade = m;
      }
    }
    trieuFade(t);
    // gợn sóng trên ô nước triều + ô sắp ngập (lượt ta, rảnh tay)
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      const st = Core.tideAt(S, x, y); if (st !== 'nong' && st !== 'sau') continue;
      const p = tileWorld(S, x, y), top = (Core.tile(S, x, y).h | 0) * HS + (st === 'sau' ? .42 : .16), sd = x * 3.1 + y * 5.7, age = (t * .3 + sd) % 1;
      A.push(p.x + Math.sin(sd) * .3, top, p.z + Math.cos(sd) * .3, TS * .8, TS * .8, 0, 0, .1, .2, .32, (1 - age) * .6 * (.4 + .6 * TRIEU.fk), 4, 0, age, 1);
      const tw = Math.max(0, Math.sin(t * 1.7 + sd * 2.3)); if (tw > .6) A.push(p.x + Math.cos(sd * 1.9) * .5, top + .02, p.z + Math.sin(sd * 1.3) * .5, .5, .5, 0, 0, 1.2, 1.05, .7, (tw - .6) * 1.6, 2, 0, 0, 1);   // ánh trăng lấp lánh
    }
    if (S.phase === 'ta' && P && !P.battle && !P.over) for (const c of Core.tidePlan(S)) {
      const p = tileWorld(S, c.x, c.y), y0 = (Core.tile(S, c.x, c.y).h | 0) * HS + .06, k = .5 + .3 * Math.sin(t * 3.2 + c.x + c.y), deep = c.to === 'sau';
      A.push(p.x, y0, p.z, TS * 1.45, TS * 1.45, 0, 0, .08 * k, (deep ? .2 : .32) * k, (deep ? .7 : .6) * k, .8, 2, 0, 0, 1);
    }
  }
  // đèn lồng của dân
  if (S.lanterns && S.lanterns.length) {
    if (!TRIEU.lamps) { const L = trieuLamps(S); TRIEU.lamps = new THREE.Mesh(L.build(), MAT.world); TRIEU.lamps.castShadow = true; G.B.group.add(TRIEU.lamps); }
    let li = 0;
    for (const l of S.lanterns) {
      const p = tileWorld(S, l.x, l.y), y = (Core.tile(S, l.x, l.y).h | 0) * HS, sx = p.x + .74, sy = y + 1.95, sz = p.z - .24, sd = l.x * 2.7 + l.y * 4.3;
      const col = TRIEU_COL[l.fx] || TRIEU_COL.sang, fl = .85 + .15 * Math.sin(t * 7.3 + sd) * Math.sin(t * 2.1 + sd * 1.7);
      A.push(sx, sy, sz, .9 * fl, .9 * fl, 0, 0, col[0] * 1.4, col[1] * 1.4, col[2] * 1.4, .9, 2, 0, 0, 0);
      A.push(sx, sy, sz, 2.4, 2.4, 0, 0, col[0] * .35, col[1] * .35, col[2] * .35, .7 * fl, 2, 0, 0, 0);
      const f = S.lanternCfg.fx[l.fx] || {};
      if (f.light) {   // đèn soi sương: vòng sáng ấm trên đất bán kính soi + đèn điểm
        for (let dy = -f.light; dy <= f.light; dy++) for (let dx = -f.light; dx <= f.light; dx++) {
          const d = Math.abs(dx) + Math.abs(dy), x = l.x + dx, yy = l.y + dy; if (d > f.light || !Core.inside(S, x, yy)) continue;
          const q = tileWorld(S, x, yy), kk = (1 - d / (f.light + 1) * .6) * .5;
          A.push(q.x, standY(S, x, yy) + .06, q.z, TS * 1.5, TS * 1.5, 0, 0, .9 * kk, .6 * kk, .22 * kk, .6, 2, 0, 0, 1);
        }
        const Lt = TRIEU.lights[li] || (TRIEU.lights[li] = { lI: 0, lx: 0, ly: 0, lz: 0, lCol: 0xffc070, lseed: sd, alive: true, prio: 2 }); li++;
        Lt.lx = sx; Lt.ly = sy; Lt.lz = sz; Lt.lI = 7 * fl; Lt.lCol = 0xffc070; Lt.lseed = sd; Lt.alive = true; UNITS.torch.push(Lt);
      }
    }
  }
}

// Cầu gãy (tuần 10 mục 3b-2): ô cầu đã sập (S.bridgesDown) — mặt nước sâu đã phủ ở trieuWater; thêm xác cầu trên mặt nước: hai nửa sàn tre gãy
// chúc xuống nước từ hai đầu, cọc gãy nham nhở nhô lên, đoạn lan can lủng lẳng, 2 tấm ván trôi bập bềnh. Lúc vừa sập: nước bắn tung + bọt loang 1,2 s.
// Hướng cầu theo lối đi: hai ô kề không phải nước sâu ở trục nào thì sàn chạy theo trục đó (cầu Ch.8 bắc ngang lạch cột 9 → trục x).
function trieuBroken(S) {
  const L = new Soup(), wood = C(0xa07a48), woodD = C(0x6a5232), rope = COL.rope, out = [];
  for (const [bx, by] of S.bridgesDown) {
    const p = tileWorld(S, bx, by), wy = (Core.tile(S, bx, by).h | 0) * HS + .55;
    const land = (x, y) => Core.inside(S, x, y) && !['W', 'B'].includes((S.tide && S.tide.base[y * S.w + x]) || Core.tile(S, x, y).c);
    const ax = land(bx - 1, by) || land(bx + 1, by) || !(land(bx, by - 1) || land(bx, by + 1));   // true: sàn chạy theo x
    const P = (u, v, h) => ax ? [p.x + u, h, p.z + v] : [p.x + v, h, p.z + u], R = r => ax ? [0, 0, r] : [-r, 0, 0];
    for (const sd of [-1, 1]) {   // nửa sàn gãy từ mỗi đầu chúc xuống nước
      for (let k = 0; k < 3; k++) { const u = sd * (.95 - k * .26), h = wy + .32 - k * .14, q = P(u, (k - 1) * .05, h);
        L.box(ax ? .26 : TS * .62, .07, ax ? TS * .62 : .26, q[0], q[1], q[2], k & 1 ? woodD : wood, { l: L_WOOD, r: R(sd * .45) }); }
      for (const v of [-.8, .8]) { const q = P(sd * .9, v, wy + .05); L.box(.11, 1.05 + (v > 0 ? .15 : 0), .11, q[0], q[1], q[2], woodD, { l: L_WOOD, r: R(sd * .2 * (v > 0 ? 1 : -.6)) }); }   // cọc đầu cầu
    }
    for (const [u, v, h] of [[-.25, -.75, .8], [.3, .7, .6]]) { const q = P(u, v, wy + h / 2 - .05); L.box(.1, h, .1, q[0], q[1], q[2], woodD, { l: L_WOOD, r: R(u * .8) }); }   // cọc gãy giữa lạch
    { const a = P(-.9, .8, wy + .55), b = P(-.15, .8, wy + .05); L.seg(a, b, .035, .03, woodD, { l: L_WOOD, n: 4 }); const c = P(-.15, .8, wy + .05), e = P(-.1, .78, wy - .1); L.seg(c, e, .01, .01, rope, { n: 3, jit: 0 }); }   // lan can lủng lẳng
    out.push({ x: bx, y: by, p, wy, ax });
  }
  return { L, out };
}
function trieuBrokenFX(S, t, A) {
  const key = S.bridgesDown.map(b => b.join(',')).join(';');
  if (key !== TRIEU.brokeKey) {
    TRIEU.brokeKey = key; trieuDispose(TRIEU.broke && TRIEU.broke.mesh); for (const f of (TRIEU.broke && TRIEU.broke.float) || []) trieuDispose(f.m);
    const { L, out } = trieuBroken(S), m = new THREE.Mesh(L.build(), MAT.world); m.castShadow = true; G.B.group.add(m);
    const float = [];
    out.forEach((b, i) => { for (let k = 0; k < 2; k++) {   // ván trôi: mesh riêng để nhấp nhô theo đồng hồ game
      const F = new Soup(); F.box(.7, .08, .26, 0, 0, 0, C(0xa07a48), { l: L_WOOD }); const fm = new THREE.Mesh(F.build(), MAT.world); G.B.group.add(fm);
      float.push({ m: fm, b, k, sd: i * 3.1 + k * 1.7 }); } });
    TRIEU.broke = { mesh: m, float, out };
  }
  for (const f of TRIEU.broke.float) {
    const b = f.b, u = (f.k ? .35 : -.4) + Math.sin(t * .4 + f.sd) * .12, v = (f.k ? -.35 : .45) + Math.cos(t * .3 + f.sd) * .1;
    f.m.position.set(b.p.x + (b.ax ? u : v), b.wy + .06 + Math.sin(t * 1.6 + f.sd) * .035, b.p.z + (b.ax ? v : u)); f.m.rotation.set(Math.sin(t * 1.3 + f.sd) * .08, f.sd + t * .05, Math.cos(t * 1.1 + f.sd) * .06);
  }
  for (const b of TRIEU.broke.out) for (const [u, v] of [[-.9, -.8], [-.9, .8], [.9, -.8], [.9, .8], [-.25, -.75], [.3, .7]]) {   // bọt quanh cọc gãy: đọc rõ chỗ cầu gãy
    const x = b.p.x + (b.ax ? u : v), z = b.p.z + (b.ax ? v : u), k = .6 + .3 * Math.sin(t * 2 + u * 5 + v * 3);
    A.push(x, b.wy + .02, z, .7, .7, 0, 0, .8 * k, .9 * k, 1 * k, .55, 4, 0, (t * .5 + u + v) % 1, 1);
  }
  for (const b of TRIEU.broke.out) {   // vừa sập: nước bắn + bọt loang (thời điểm = lần đầu thấy, theo đồng hồ game)
    const k = b.x + ',' + b.y, t0 = TRIEU.seen[k] != null ? TRIEU.seen[k] : (TRIEU.seen[k] = t), age = (t - t0) / 1.2; if (age >= 1) continue;
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = .3 + age * 1.6, h = Math.sin(age * PI) * (1.2 + (i % 3) * .4);
      A.push(b.p.x + Math.cos(a) * r, b.wy + h, b.p.z + Math.sin(a) * r, .35, .35, 0, 0, .85, .95, 1.1, (1 - age) * .9, 0, 0, 0, 0); }
    A.push(b.p.x, b.wy + .03, b.p.z, TS * (1 + age * 1.5), TS * (1 + age * 1.5), 0, 0, .7, .85, 1, (1 - age) * .7, 4, 0, age, 1);
  }
}
