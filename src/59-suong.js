// ===== Vân Đăng · Hiển thị sương & ánh sáng (tuần 8 mục 4, GDD 1.1 luật "sống", 3.3, 8) =====
// Chỉ là phần vẽ: đọc logic (Core.fogOn / visionGrid / fakeLights / explored, S.lights, Play) — không ghi gì vào logic, không gọi RNG của logic.
// Mọi chuyển động chạy theo đồng hồ của vòng lặp game (dt của step, SH.uTime = G.t) → record.js khớp từng khung.
//
// 1) Lớp sương theo ô: DataTexture w×h (1 texel / ô, lọc tuyến tính → mép mềm), đọc trong pass hậu kỳ có sẵn (M.atmo, 20-post) theo toạ độ
//    thế giới của từng điểm ảnh → KHÔNG thêm draw call, không thêm tam giác. Độ dày mỗi ô: đang thấy ≈ 0 (chỉ vài sợi sương) · đã khám phá
//    (S.explored) = sương mỏng, thấy địa hình nhưng không thấy quân · chưa khám phá = sương dày. Mỗi ô tan / dày dần theo dt (Soi: tan mượt).
//    Nhiễu cuộn theo gió làm sương có sợi, không thành ô vuông.
// 2) Ánh sáng trong sương (uFogL / uFogC, tối đa 6): đèn thật (Soi, đuốc, tháp, đèn lồng) làm mép sương ánh ấm / xanh; ĐÈN GIẢ của Ma trơi
//    làm sương tự sáng XANH LỤC LẠNH, chập chờn thất thường, trôi nhẹ — nhưng sương vẫn dày (không xua sương) → khác hẳn đèn thật.
// 3) Ẩn quân: quân địch đứng ô phe ta không thấy thì không vẽ (55-units, HUD, 57-*: fogShow); quân đang đánh / bị đánh luôn hiện.
// 4) Đuốc cắm của map (S.lights kind 'duoc'): lửa + cọc than hồng + đèn điểm trong bể đèn có sẵn (UNITS.torch) → không thêm đèn three.js.
const FOGV = { on: false, S: null, tex: null, data: null, cur: null, vis: null, lvl: null, L: [], C: [], NL: 6, flames: [], glow: [] };
// Độ dày đích theo mức sương: [đang thấy, đã khám phá, chưa khám phá], màu sương (tuyến tính).
const FOG_LOOK = {
  // 16/12: ô đã khám phá / chưa khám phá mỏng hơn để lưới và địa hình còn đọc được (Ch.5, Ch.7 trước đây xám / tím đục cả màn).
  suong: { k: [.05, .4, .8], col: [.03, .036, .044] },
  nhe:   { k: [.03, .2, .46], col: [.04, .046, .056] },
  toi:   { k: [.07, .44, .86], col: [.008, .008, .02] },
};

function initFogView(S) {
  FOGV.S = S; FOGV.on = !!Core.fogOn(S);
  const U = R.mats.atmo.uniforms;
  if (!U.tFog) return;
  U.uHoleN.value = 0;
  for (let i = 0; i < FOGV.NL; i++) { FOGV.L.push(new THREE.Vector4()); FOGV.C.push(new THREE.Vector3()); }
  U.uFogL.value = FOGV.L; U.uFogC.value = FOGV.C;
  if (!FOGV.on) { U.uFogCol.value.w = 0; return; }
  const n = S.w * S.h; FOGV.data = new Uint8Array(n * 4); FOGV.cur = new Float32Array(n).fill(1);
  const t = FOGV.tex = new THREE.DataTexture(FOGV.data, S.w, S.h, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace;
  U.tFog.value = t; U.uFogMap.value.set(-S.w * TS / 2, -S.h * TS / 2, 1 / (S.w * TS), 1 / (S.h * TS));
  const C = Core.fogCfg(S, DATA); FOGV.lvl = FOG_LOOK[C.id] || FOG_LOOK.suong;
  const tint = (G.B && G.B.bio && G.B.bio.fogTint) || FOGV.lvl.col;
  U.uFogCol.value.set(tint[0], tint[1], tint[2], 1);
  // Mới vào trận: sương đứng sẵn theo trạng thái hiện tại (không tan từ đặc ra).
  fogVisibility(G.play); fogTargets(FOGV.cur); fogUpload();
}

// Gọi mỗi bước TRƯỚC drawUnits: lưới tầm nhìn phe ta theo vị trí đang vẽ (quân ta đang đi tính theo ô đang đi qua).
function fogVisibility(P) {
  if (!FOGV.on || !P) { FOGV.vis = null; return; }
  const a = P.anim, ap = a && a.u.side !== 'dich' ? Play.animPos(P, a.u) : null;
  FOGV.vis = Core.visionGrid(P.S, 'ta', DATA, ap ? { uid: a.u.uid, x: Math.round(ap.x), y: Math.round(ap.y) } : undefined);
}
// Quân u có được vẽ không (phe ta luôn thấy quân mình và NPC; quân trong trận / kỹ năng đang phát luôn hiện).
function fogShow(u) {
  if (!FOGV.on || !FOGV.vis || !u || u.side !== 'dich') return true;
  const P = G.play;
  if (P && ((P.battle && (P.battle.a === u || P.battle.d === u)) || (P.cast && (P.cast.u === u || P.cast.tg === u)))) return true;
  let x = u.x, y = u.y;
  const ap = P && P.anim && P.anim.u === u ? Play.animPos(P, u) : null; if (ap) { x = Math.round(ap.x); y = Math.round(ap.y); }
  return !!FOGV.vis[y * FOGV.S.w + x];
}
// Cấu hình chỉ-để-vẽ của chương (chapters.json → view): đốm đèn lính ngoài tầm nhìn, lính đuốc, khoảnh khắc hạ gục.
const chView = S => { const L = (S && S.chapter && DATA.chapters && DATA.chapters.chapters) || [], c = L.find(o => o.id === S.chapter); return (c && c.view) || {}; };
// Ô (x,y) phe ta đang thấy (HUD: bảng thông tin).
const fogSeesTile = (x, y) => !FOGV.on || !FOGV.vis || !!FOGV.vis[y * FOGV.S.w + x];

function fogTargets(out) {
  const S = FOGV.S, K = FOGV.lvl.k, v = FOGV.vis;
  for (let i = 0; i < S.w * S.h; i++) {
    const x = i % S.w, y = (i / S.w) | 0;
    out[i] = Core.litAt(S, x, y) ? 0 : v && v[i] ? K[0] : Core.explored(S, x, y) ? K[1] : K[2];
  }
  return out;
}
function fogUpload() { const D = FOGV.data, c = FOGV.cur; for (let i = 0; i < c.length; i++) { D[i * 4] = Math.round(Math.min(1, Math.max(0, c[i])) * 255); D[i * 4 + 3] = 255; } FOGV.tex.needsUpdate = true; }

const _fogT = { a: null };
// Gọi mỗi bước SAU drawUnits (UNITS.torch đã có đèn của quân): tan / dày dần, đẩy texture, đèn trong sương, đuốc của map.
function fogDraw(dt, P, t) {
  if (!FOGV.on || !P) return;
  const S = P.S, cur = FOGV.cur, tg = _fogT.a && _fogT.a.length === cur.length ? _fogT.a : (_fogT.a = new Float32Array(cur.length));
  fogTargets(tg);
  let moved = false;
  for (let i = 0; i < cur.length; i++) {
    const d = tg[i] - cur[i]; if (Math.abs(d) < .002) { if (d) { cur[i] = tg[i]; moved = true; } continue; }
    cur[i] += d * (1 - Math.exp(-dt * (d < 0 ? 3.6 : 2))); moved = true;   // tan ~0,6 s, dày lại chậm hơn (~1,1 s)
  }
  if (moved) fogUpload();
  // Ánh sáng trong sương: đèn giả trước (quan trọng nhất), rồi đèn thật gần tâm camera.
  const list = [];
  for (const f of Core.fakeLights(S)) {
    const v = UNITS.views.find(o => o.u.uid === f.uid), p = tileWorld(S, f.x, f.y), sd = f.uid * 3.7;
    // chập chờn thất thường (khác đèn thật đều đặn): nhiễu nhanh + thỉnh thoảng gần tắt; trôi nhẹ quanh ô
    const fl = Math.max(.15, .62 + .38 * n1(t * 3.1 + sd, sd) + .3 * n1(t * 11.7 + sd, sd + 2) - (n1(t * .7 + sd, sd + 5) > .55 ? .45 : 0));
    const x = (v && fogShow(v.u) ? v.x : p.x) + Math.sin(t * .8 + sd) * .5, z = (v && fogShow(v.u) ? v.z : p.z) + Math.cos(t * .63 + sd) * .5;
    list.push([x, standY(S, f.x, f.y) + 1.1, z, -(5 + 3 * f.r), .3 * fl, 1.1 * fl, .62 * fl, 0]);   // w < 0: đèn giả (shader không rọi đất)
  }
  for (const l of S.lights || []) {
    const p = tileWorld(S, l.x, l.y), y = standY(S, l.x, l.y), r = (Math.min(l.r, 6) + .5) * TS;   // tháp xua sương cả map (r = w + h): quầng ấm chỉ tới 6 ô
    const c = l.kind === 'duoc' ? [.95, .5, .18] : l.kind === 'thap' ? [1, .72, .3] : l.kind === 'thapDo' ? [.8, .55, .22] : l.kind === 'am' ? [.62, .34, 1] : l.kind === 'den' ? [1, .74, .34] : [.35, .6, 1];   // am: cổng âm ở miếu (Ch.7, tuần 10 mục 2)   // thapDo: tháp đang thắp dở (le lói)
    list.push([p.x, y + 1.2, p.z, r * r, c[0] * .3, c[1] * .3, c[2] * .3, 1]);
  }
  for (const v of UNITS.views) if (v.u.hp > 0 && v.u.light > 0) { const r = (v.u.light + .5) * TS; list.push([v.x, v.y + 1.4, v.z, r * r, .08, .16, .36, 1]); }
  list.sort((a, b) => a[7] - b[7] || ((a[0] - CAM.x) ** 2 + (a[2] - CAM.z) ** 2) - ((b[0] - CAM.x) ** 2 + (b[2] - CAM.z) ** 2));
  for (let i = 0; i < FOGV.NL; i++) { const e = list[i]; if (e) { FOGV.L[i].set(e[0], e[1], e[2], e[3]); FOGV.C[i].set(e[4], e[5], e[6]); } else { FOGV.L[i].set(0, -99, 0, 1); FOGV.C[i].set(0, 0, 0); } }
  // Đuốc cắm của map: lửa (lô sprite 40-fx) + cọc than hồng (FX.segs) + đèn điểm trong bể đèn có sẵn.
  const A = FX.add, SG = FX.segs; let k = 0;
  for (const l of S.lights || []) {
    if (l.kind !== 'duoc') continue;
    const p = tileWorld(S, l.x, l.y), y0 = standY(S, l.x, l.y), sd = l.x * 5.1 + l.y * 2.7;
    const fl = FOGV.flames[k] || (FOGV.flames[k] = addFlame({ x: p.x, y: y0 + 1.25, z: p.z + .55, size: .26, embers: .6, glow: .9 }));
    fl.x = p.x + .55; fl.y = y0 + 1.25; fl.z = p.z + .55; fl.on = 1;
    SG.push(p.x + .55, y0, p.z + .55, .05, p.x + .55, y0 + 1.15, p.z + .55, .04, .55, .2, .06, .9);
    A.push(p.x + .55, y0 + .05, p.z + .55, TS * 1.3, TS * 1.3, 0, 0, .9, .45, .15, .55, 2, 0, 0, 1);   // quầng lửa trên đất
    const L = FOGV.glow[k] || (FOGV.glow[k] = { lI: 7, lx: 0, ly: 0, lz: 0, lCol: 0xff9a50, lseed: 17 + k, alive: true, prio: 1.5 });
    L.lx = p.x + .55; L.ly = y0 + 1.6; L.lz = p.z + .55; L.lI = 7 * (.9 + .1 * Math.sin(t * 7 + sd)); UNITS.torch.push(L); k++;
  }
  for (let j = k; j < FOGV.flames.length; j++) FOGV.flames[j].on = 0;
  // T13-11: Ch.7 điểm màu ấm cạnh mỗi cổng âm (đèn cúng vàng + ba nén nhang đỏ) để đêm rằm không chỉ một màu tím. Chỉ vẽ, không phải nguồn sáng (không xua sương).
  for (const l of S.lights || []) {
    if (l.kind !== 'am') continue;
    const p = tileWorld(S, l.x, l.y), y0 = standY(S, l.x, l.y), sd = l.x * 3.3 + l.y * 1.9, bx = p.x + .55, bz = p.z + .5;
    const fl = .85 + .15 * Math.sin(t * 6.1 + sd) * Math.sin(t * 2.3 + sd * 1.7);
    SG.push(bx, y0, bz, .09, bx, y0 + .24, bz, .07, .5, .36, .12, .9);                       // chân đèn
    A.push(bx, y0 + .34, bz, .95 * fl, .95 * fl, 0, 0, 2.2, 1.45, .42, .95, 2, 0, 0, 0);        // đèn cúng vàng
    A.push(bx, y0 + .05, bz, TS * 1.4, TS * 1.4, 0, 0, 1.0, .66, .18, .5 * fl, 2, 0, 0, 1);   // quầng vàng trên đất
    for (let q = -1; q <= 1; q++) {                                                           // nhang đỏ: thân mảnh + đầu hồng cháy lập lòe
      const x = bx - .34 + q * .08, z = bz - .08 + q * .03, g = .7 + .3 * Math.sin(t * 3.4 + sd + q * 2.1);
      SG.push(x, y0, z, .012, x, y0 + .42, z, .01, .45, .1, .06, .9);
      A.push(x, y0 + .44, z, .14, .14, 0, 0, 2.2, .3, .1, .95 * g, 2, 0, 0, 0);
    }
  }
  fogHoles();
}

// T13-11: lỗ sương quanh quân (lỗ ~1 ô, mép mềm). Chỉ quân đang được vẽ (v.hidden = quân địch trong sương không lộ chỗ đứng), tối đa 12, gần tâm camera trước;
// ma (v.group 'ma') giữ sương dày hơn người (độ giảm nhỏ hơn). Tắt ở đồ họa nhẹ, trong cutscene và ?nolo. Chỉ phần vẽ, không đọc / ghi RNG.
const FOG_HOLE = { r: TS * 1.05, rMa: TS * .8, k: .85, kMa: .38, N: 12 };
function fogHoles() {
  const U = R.mats.atmo.uniforms, H = U.uHole.value; let n = 0;
  if (!R.lite && !HASH.nolo && !G.cs) {
    const list = [];
    for (const v of UNITS.views) if (v.u.hp > 0 && !v.hidden && !v.u.escaped) list.push(v);
    list.sort((a, b) => ((a.x - CAM.x) ** 2 + (a.z - CAM.z) ** 2) - ((b.x - CAM.x) ** 2 + (b.z - CAM.z) ** 2));
    for (const v of list) { if (n >= FOG_HOLE.N) break; const ma = v.group === 'ma'; H[n++].set(v.x, v.z, ma ? FOG_HOLE.rMa : FOG_HOLE.r, ma ? FOG_HOLE.kMa : FOG_HOLE.k); }
  }
  U.uHoleN.value = n;
}
