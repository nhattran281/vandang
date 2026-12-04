// ===== Vân Đăng · Vẽ thủy triều + đèn lồng của dân (tuần 10 mục 3a, Ch.8) =====
// Chỉ đọc logic (S.tide, S.lanterns, Core.tidePlan), không ghi gì vào logic. Gọi mỗi khung từ 57-skillfx (trieuFX), mọi chuyển động theo
// đồng hồ game t → record.js khớp từng khung.
//   - Nước triều: hai lớp mặt nước chàm trong suốt (nông mỏng sát đất — quân lội tới mắt cá; sâu cao hơn, tối hơn) phủ các ô đang ngập,
//     mắt cá), sâu thì cao hơn và tối hơn (thêm lớp sprite sẫm). Dựng lại khi mức nước đổi; gắn vào nhóm bàn cờ (đổi map là mất theo).
//   - Báo nước lên: ô sắp ngập nhấp nháy viền lam (lượt ta, khi rảnh tay) — ô vuông tô màu ở 56-overlay, đây chỉ thêm gợn sóng.
//   - Đèn lồng của dân: cột tre + đèn ông sao 5 cánh (vàng = soi sương, đỏ = +Sức, lam = +Thủ), quầng ấm chập chờn; đèn soi sương
//     có đèn điểm (bể đèn đuốc) + vòng sáng trên đất bán kính soi.
const TRIEU = { B: null, key: '', water: null, lamps: null, lights: [] };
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
    const down = (S.bridgesDown || []).some(b => b[0] === x && b[1] === y);   // cầu đã sập (tuần 10 mục 3b): phủ nước sâu (hình cầu gãy ở mục 3b-2)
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

function trieuFX(S, P, t, A) {
  if (typeof G === 'undefined' || !G.B || (!S.tide && !S.lanterns)) return;
  if (TRIEU.B !== G.B) { TRIEU.B = G.B; TRIEU.key = ''; TRIEU.water = TRIEU.shade = null; TRIEU.lamps = null; }
  // mặt nước triều: dựng lại khi mức nước / ô ngập đổi
  if (S.tide) {
    const key = S.tide.level + ':' + S.tiles.map(q => q.c === '~' || q.c === 'W' ? q.c : '').join('');
    if (key !== TRIEU.key) {
      TRIEU.key = key; trieuDispose(TRIEU.water); trieuDispose(TRIEU.shade); TRIEU.water = TRIEU.shade = null;
      const w = trieuWater(S);
      for (const k of ['nong', 'sau']) {
        if (!w[k].length) continue;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(w[k], 3));
        const m = new THREE.Mesh(g, trieuMat(k)); m.renderOrder = 2; G.B.group.add(m);
        if (k === 'nong') TRIEU.water = m; else TRIEU.shade = m;
      }
    }
    // gợn sóng trên ô nước triều + ô sắp ngập (lượt ta, rảnh tay)
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      const st = Core.tideAt(S, x, y); if (st !== 'nong' && st !== 'sau') continue;
      const p = tileWorld(S, x, y), top = (Core.tile(S, x, y).h | 0) * HS + (st === 'sau' ? .42 : .16), sd = x * 3.1 + y * 5.7, age = (t * .3 + sd) % 1;
      A.push(p.x + Math.sin(sd) * .3, top, p.z + Math.cos(sd) * .3, TS * .8, TS * .8, 0, 0, .1, .2, .32, (1 - age) * .6, 4, 0, age, 1);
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
