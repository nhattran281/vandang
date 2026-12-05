// ===== Vân Đăng · Cảnh 3D của Nghỉ chân (GDD 9.3; khung tuần 10 mục 4, cảnh riêng tuần 11 mục 2) — CHỈ phần vẽ =====
// Cảnh logic (Save.restScene) chỉ giữ toạ độ: chỗ ngồi + camera của cutscene. Cảnh có `set` (data/nghi_chan.json → scenes) được dựng bằng
// buildRestBoard thay cho bàn cờ: một tấm đất liền (không khối ô, không lưới), lõm xuống ở ruộng / sông, đồ vật theo `props`, cây theo 30-cay
// (InstancedMesh). Đống lửa, đèn lồng của dân và đom đóm là sprite cộng màu của 40-fx (restFX) → không thêm draw call. Mọi chuyển động theo
// đồng hồ game t; vị trí sinh bằng makeRng có seed cố định — không đụng RNG của logic.
// props (toạ độ tính bằng ô, lệch so với đống lửa / tâm cảnh; y âm = phía Bắc, xa camera):
//   ['ruong', x0, y0, x1, y1, cột, hàng]  ruộng lúa ngập nước chia thửa, bờ đất    ['mia', x0, y0, x1, y1]   ruộng mía
//   ['nuoc', x0, y0, x1, y1]               sông / đầm (đất lõm sâu + mặt nước)     ['ben', x, y0, y1]        cầu bến gỗ đi ra nước
//   ['thuyen', x, y, xoay 0|1]  ['sap', x, y]  sạp chợ   ['den', x, y]  cột đèn lồng giấy   ['rom', x, y]  đụn rơm
//   ['chua', x, y]  gian chùa làng   ['lu', x, y]  lư hương   ['thap', x, y]  tháp đèn đã sáng   ['san', x0, y0, x1, y1, 'gach'|'duong']  nền sân / đường
//   ['cay', loại, x, y, cỡ]  một cây   ['rung', { loại: trọng số }, x0, y0, x1, y1, số, cỡ?]  rải cây (bỏ qua vùng ngồi quanh lửa)
// flies: [[x, y, bán kính, số], …] đám đom đóm.
const NGHIV = { light: { lI: 0, lx: 0, ly: 0, lz: 0, lCol: 0xff9a3c, lseed: 4.2, alive: false, prio: 3 } };
const NGHI3 = { X: 13, N: 14, S: 8, STEP: .7, CAMP: 3.3, KINDS: ['ruong', 'mia', 'nuoc', 'ben', 'thuyen', 'sap', 'den', 'rom', 'chua', 'lu', 'thap', 'san', 'cay', 'rung'] };
function restScene() { const r = G.rest && Save.restById(G.rest.id, DATA); return r ? DATA.nghi_chan.scenes[r.scene] : null; }

// Dữ liệu thuần (test được trong Node): tâm cảnh + các hố (thửa ruộng, sông) theo toạ độ thế giới.
function restSet(S, sc) {
  const at = sc.fire || sc.center, o = tileWorld(S, at[0], at[1]), W = (dx, dy) => [o.x + dx * TS, o.z + dy * TS], pits = [];
  for (const p of sc.props || []) {
    if (p[0] === 'ruong') {
      const [, x0, y0, x1, y1, nx, ny] = p, cw = (x1 - x0) / nx, ch = (y1 - y0) / ny;
      const cx = (i, j) => x0 + i * cw + (i > 0 && i < nx ? (((i * 37 + j * 11) % 7) - 3) / 7 * .45 * cw : 0);   // bờ lệch theo hàng: thửa không thẳng lối như lưới ô
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = W(cx(i, j) + .16, y0 + j * ch + .16), b = W(cx(i + 1, j) - .16, y0 + (j + 1) * ch - .16); pits.push({ k: 'ruong', src: p, x0: a[0], z0: a[1], x1: b[0], z1: b[1], d: .14, sl: .3 }); }
    } else if (p[0] === 'nuoc') { const a = W(p[1], p[2]), b = W(p[3], p[4]); pits.push({ k: 'nuoc', src: p, x0: a[0], z0: a[1], x1: b[0], z1: b[1], d: 1, sl: 1.4 }); }
  }
  return { o, W, pits };
}
// Độ cao mặt đất tại (x, z): 0 ở chỗ khô, lõm dần vào thửa ruộng / sông.
function restGroundH(set, x, z) { let h = 0; for (const p of set.pits) { const e = Math.min(x - p.x0, p.x1 - x, z - p.z0, p.z1 - z); if (e > 0) h = Math.min(h, -p.d * Math.min(1, e / p.sl)); } return h; }

// Bàn cảnh thay cho buildGridBoard: cùng giao diện (group, fires, env, deco, bio, beacon, heightAt) để activateGridBoard dùng lại.
function buildRestBoard(S, sc, seed) {
  const bio = BIOMES.find(b => b.key === S.biome) || BIOMES[0]; applyBiomePalette(bio);
  soupRng = makeRng(seed * 131 + 77); const rng = makeRng(seed * 4409 + 3), set = restSet(S, sc), { o, W } = set, gH = (x, z) => restGroundH(set, x, z);
  const L = new Soup(), Wt = new Soup(), fires = [], env = [], spots = [];
  const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  const rects = (sc.props || []).filter(p => p[0] === 'san').map(p => { const a = W(p[1], p[2]), b = W(p[3], p[4]); return [a[0], a[1], b[0], b[1], p[5]]; });
  const SAN = { gach: C(0x7a5c4c), duong: COL.road }, RUONG = mixC(COL.mud, [.1, .16, .2], .6);
  // 1) Mặt đất: lưới tam giác phẳng (low-poly), màu theo vùng: đất nện quanh lửa, sân / đường, bùn dưới nước, cỏ loang; mép xa tối dần.
  const col = (x, z, h) => {
    const n = hash(Math.round(x * 1.3), Math.round(z * 1.3)), d = Math.hypot(x - o.x, z - o.z);
    let c = mixC(COL.grass, COL.grassD, n * .7);
    if (n > .82) c = mixC(c, COL.earth, .4);
    for (const r of rects) if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) c = mixC(SAN[r[4]] || COL.road, COL.earthD, n * .25);
    if (d < NGHI3.CAMP * TS * .75) c = mixC(COL.earth, c, smooth(1.6, NGHI3.CAMP * TS * .75, d));
    if (h < -.05) c = h > -.2 ? mixC(c, RUONG, Math.min(1, -h * 9)) : mixC(c, COL.mud, Math.min(1, -h * 3));   // ruộng: nước nông tối, ánh trời (không dùng vật liệu nước để lúa nổi lên)
    return mulC(c, lerp(1, .45, smooth(16, 26, d)));
  };
  const st = NGHI3.STEP, x0 = o.x - NGHI3.X * TS, x1 = o.x + NGHI3.X * TS, z0 = o.z - NGHI3.N * TS, z1 = o.z + NGHI3.S * TS, nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st);
  const V = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * st, z = z0 + j * st, h = gH(x, z) + (Math.hypot(x - o.x, z - o.z) > 10 ? (hash(i, j) - .5) * .12 : 0); V.push([x, h, z, col(x, z, h)]); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = V[j * (nx + 1) + i], b = V[j * (nx + 1) + i + 1], c = V[(j + 1) * (nx + 1) + i + 1], d = V[(j + 1) * (nx + 1) + i];
    if ((i + j) & 1) { L.tri(a, d, c, null, L_DIRT, .95); L.tri(a, c, b, null, L_DIRT, .95); } else { L.tri(a, d, b, null, L_DIRT, .95); L.tri(b, d, c, null, L_DIRT, .95); }
  }
  L.box((x1 - x0) + 1, 1, (z1 - z0) + 1, o.x, -2.2, (z0 + z1) / 2, mulC(COL.mud, .5), { l: L_DIRT });   // đáy, che khe nhìn xuyên
  const water = (ax, az, bx, bz, y) => { for (const p of [[ax, az], [ax, bz], [bx, bz], [ax, az], [bx, bz], [bx, az]]) Wt.v(p[0], y, p[1], 0, 1, 0, 1, 1, 1, p[0] * .8, p[1] * .8, 0, .16, 0, 0); };
  const tree = (kind, x, z, s) => { const K = CAY[kind]; if (!K) return; const g = gH(x, z); spots.push({ kind, v: rng.int(0, K.variants - 1), x, y: K.flat && g < -.05 ? WATER_Y : g, z, ry: rng() * TAU, s, tx: -1, ty: -1 }); };
  const near = (x, z) => Math.hypot(x - o.x, z - o.z) < NGHI3.CAMP * TS;
  // 2) Đồ vật theo props
  for (const p of sc.props || []) {
    const [k] = p, at = p.length > 2 ? W(p[1], p[2]) : null;
    switch (k) {
      case 'ruong': for (const q of set.pits) if (q.src === p) {
        for (const [bx, bz, bw, bd] of [[(q.x0 + q.x1) / 2, q.z0 - .25, q.x1 - q.x0 + .7, .26], [(q.x0 + q.x1) / 2, q.z1 + .25, q.x1 - q.x0 + .7, .26], [q.x0 - .25, (q.z0 + q.z1) / 2, .26, q.z1 - q.z0 + .7], [q.x1 + .25, (q.z0 + q.z1) / 2, .26, q.z1 - q.z0 + .7]])
          L.box(bw, .2, bd, bx, -.03, bz, mixC(COL.grass, COL.earth, .3), { l: L_DIRT, jit: .04 });   // bờ ruộng
        for (let x = q.x0 + .4; x < q.x1 - .2; x += .9) for (let z = q.z0 + .4; z < q.z1 - .2; z += .9) spots.push({ kind: 'lua', v: rng.int(0, 1), x: x + rng.range(-.12, .12), y: -.14, z: z + rng.range(-.12, .12), ry: rng.int(0, 3) * HPI, s: rng.range(.9, 1.1), tx: -1, ty: -1 });
      } break;
      case 'mia': { const a = W(p[1], p[2]), b = W(p[3], p[4]); for (let x = a[0] + .8; x < b[0]; x += 1.9) for (let z = a[1] + .8; z < b[1]; z += 2.5) { const xx = x + rng.range(-.15, .15), zz = z + rng.range(-.2, .2); if (!near(xx, zz)) tree('mia', xx, zz, rng.range(1, 1.25)); } break; }
      case 'nuoc': { const a = W(p[1], p[2]), b = W(p[3], p[4]); water(a[0], a[1], b[0], b[1], WATER_Y); break; }
      case 'ben': { const [x, za] = W(p[1], p[2]), zb = W(0, p[3])[1], lo = Math.min(za, zb), hi = Math.max(za, zb);   // cầu bến: ván ngang + cột hai bên
        for (let z = lo; z <= hi; z += .34) L.box(1.6, .07, .28, x, .14, z, mulC(COL.wood, .85 + .3 * rng()), { l: L_WOOD });
        for (let z = lo; z <= hi; z += 1.3) for (const sx of [-.75, .75]) L.box(.12, 1.6, .12, x + sx, -.6, z, COL.woodD, { l: L_WOOD }); break; }
      case 'thuyen': { const t = p[3] ? 1 : 0, y = WATER_Y - .2, bx = (w, h, d, dx, dy, dz, c, op) => L.box(t ? d : w, h, t ? w : d, at[0] + (t ? dz : dx), y + dy, at[1] + (t ? dx : dz), c, op);
        bx(1.1, .3, 1.5, 0, .1, 0, COL.woodD, { l: L_WOOD });
        for (const sz of [-1, 1]) L.box(.7, .26, .4, at[0] + (t ? sz * .9 : 0), y + .1, at[1] + (t ? 0 : sz * .9), COL.woodD, { l: L_WOOD, r: [0, PI / 4, 0] });
        for (const sx of [-1, 1]) bx(.08, .2, 1.6, sx * .55, .32, 0, COL.wood, { l: L_WOOD });
        bx(.9, .5, .7, 0, .45, .2, COL.thatch, { l: L_THATCH });   // mui thuyền
        break; }
      case 'sap': { const [x, z] = at, y = 0, cloth = [C(0x8a2a22), C(0x2a3a6a), C(0x6a5a2a)][rng.int(0, 2)];   // sạp tre, mái vải, thúng mủng
        for (const [a, b] of [[-.42, -.28], [.42, -.28], [-.42, .28], [.42, .28]]) L.box(.05, .45, .05, x + a, y + .22, z + b, COL.woodD, { l: L_WOOD });
        L.box(1, .06, .66, x, y + .46, z, C(0x8a7040), { l: L_WOOD }); L.box(.92, .02, .58, x, y + .5, z, C(0x6a5a34), { l: L_THATCH });
        for (const [a, b] of [[-.46, -.32], [.46, -.32]]) L.box(.04, 1.15, .04, x + a, y + .58, z + b, COL.woodD, { l: L_WOOD });
        L.box(1.1, .03, .74, x, y + 1.15, z - .06, cloth, { l: L_CLOTH, r: [-.25, 0, 0], sway: .15 });
        L.cyl(.14, .12, x - .24, y + .56, z + .02, C(0x9a7a44), { n: 7, l: L_THATCH }); L.cyl(.12, .1, x + .2, y + .55, z - .08, C(0x9a7a44), { n: 7, l: L_THATCH });
        L.ico(.07, x - .24, y + .64, z + .02, [C(0xc84a30), C(0xd8b040), C(0x7a9a3a)][rng.int(0, 2)], { d: 0 }); L.ico(.06, x + .2, y + .62, z - .08, C(0xd8a040), { d: 0 });
        break; }
      case 'den': { const [x, z] = at, red = C(0xe0402a), gold = C(0xe8c040);   // cột tre, xà, hai đèn lồng giấy tự sáng (không phải nguồn sáng thật)
        L.cyl(.035, 2.3, x, 1.15, z, C(0x6a5a34), { n: 5, l: L_WOOD }); L.box(.03, .03, .9, x, 2.2, z + .4, C(0x6a5a34), { l: L_WOOD });
        for (const [dz, s] of [[.25, 1], [.7, .85]]) {
          L.ico(.17 * s, x, 1.88, z + dz, red, { sc: [1, 1.25, 1], d: 1, emis: 1.1, jit: 0 });
          L.box(.2 * s, .03, .2 * s, x, 2.06, z + dz, C(0x2a1a10), { jit: 0 }); L.box(.02, .16, .02, x, 1.58, z + dz, gold, { emis: .4, jit: 0, sway: .4 });
        } break; }
      case 'rom': { const [x, z] = at;   // đụn rơm quanh cây cọc
        L.cyl(.6, .7, x, .35, z, COL.thatch, { n: 9, l: L_THATCH, rt: 1.08 }); L.cone(.7, 1.0, x, 1.2, z, mulC(COL.thatch, 1.1), { n: 9, l: L_THATCH });
        L.cyl(.03, .5, x, 1.85, z, COL.woodD, { n: 4, l: L_WOOD }); break; }
      case 'chua': { const [x, z] = at, voi = C(0xc8b48a), son = C(0x8a2a1e), ngoi = C(0x7a3a26), ngoiD = C(0x4e2418);   // gian chùa: nền cao, cột son, mái ngói đầu đao cong
        L.box(10, .45, 4.4, x, .22, z, mulC(COL.stone, 1.05), { l: L_MASON }); L.box(3.2, .24, .7, x, .12, z + 2.5, COL.stoneD, { l: L_MASON });
        for (const cx of [-4, -2.4, -.8, .8, 2.4, 4]) L.cyl(.12, 1.7, x + cx, 1.3, z + 1.6, son, { n: 7, l: L_WOOD });
        L.box(9.2, 1.7, .2, x, 1.3, z - 1.4, voi, { l: L_MASON }); for (const sx of [-1, 1]) L.box(.2, 1.7, 3, x + sx * 4.6, 1.3, z, voi, { l: L_MASON });
        for (const dx of [-2.2, 0, 2.2]) L.box(1.1, 1.3, .06, x + dx, 1.1, z - 1.28, C(0x5a2a18), { l: L_WOOD });
        L.box(10.8, .14, 2.7, x, 2.42, z + .95, ngoi, { l: L_SLATE, r: [.42, 0, 0] }); L.box(10.8, .14, 2.7, x, 2.42, z - .95, ngoi, { l: L_SLATE, r: [-.42, 0, 0] });
        for (let k = -5; k <= 5; k++) for (const sz of [-1, 1]) L.box(.05, .05, 2.6, x + k * .98, 2.5, z + sz * .95, ngoiD, { l: L_SLATE, jit: 0, r: [sz * .42, 0, 0] });
        L.box(10.6, .2, .26, x, 3.02, z, ngoiD, { l: L_SLATE });
        for (const sx of [-1, 1]) { L.cone(.1, .5, x + sx * 5.4, 2.2, z + 2, ngoiD, { n: 4, l: L_SLATE, r: [-.5, 0, sx * -.7] }); L.cone(.08, .45, x + sx * 5.3, 3.2, z, ngoiD, { n: 4, l: L_SLATE, r: [0, 0, sx * -.6] }); }
        L.ico(.2, x, 3.32, z, C(0xe0b040), { d: 1, emis: .25 });   // mặt nguyệt trên bờ nóc
        env.push({ x, y: 1.2, z: z - .6, c: 0xff9a40, d: 6, I: 3, flick: true }); break; }
      case 'lu': { const [x, z] = at, dong = C(0x8a6a3a);   // lư hương đồng trên bệ đá, ba nén hương đỏ đầu
        L.box(.9, .4, .9, x, .2, z, COL.stone, { l: L_MASON }); L.cyl(.34, .42, x, .62, z, dong, { n: 10, l: L_METAL, rt: .8 }); L.cyl(.42, .07, x, .84, z, dong, { n: 10, l: L_METAL });
        for (const a of [-.08, 0, .08]) { L.box(.02, .36, .02, x + a, 1.0, z, C(0x6a3a2a), { jit: 0 }); L.box(.03, .03, .03, x + a, 1.19, z, C(0xff6a30), { emis: 1.2, jit: 0 }); } break; }
      case 'thap': { const [x, z] = at, y0 = .5;   // tháp đèn đã sáng (Ch.5): bệ đá giữa đầm, ngọn lửa của 40-fx
        L.box(2.2, 2, 2.2, x, y0 - 1, z, COL.stoneD, { l: L_MASON }); L.cyl(.62, 1.4, x, y0 + .7, z, COL.stone, { n: 8, l: L_MASON, rt: .82 }); L.cyl(.5, 1.2, x, y0 + 2, z, COL.stoneL, { n: 8, l: L_MASON, rt: .85 });
        for (let q = 0; q < 4; q++) { const a = q * HPI + PI / 4; L.box(.1, .55, .1, x + Math.cos(a) * .42, y0 + 2.85, z + Math.sin(a) * .42, COL.woodD, { l: L_WOOD }); }
        L.cone(.72, .6, x, y0 + 3.4, z, COL.slate, { n: 4, l: L_SLATE, r: [0, PI / 4, 0] }); L.cyl(.28, .12, x, y0 + 2.62, z, COL.iron, { n: 8, l: L_METAL });
        fires.push({ x, y: y0 + 2.78, z, size: .55 }); env.push({ x, y: y0 + 3, z, c: 0xffb050, d: 14, I: 10, flick: true }); break; }
      case 'cay': { const w = W(p[2], p[3]); tree(p[1], w[0], w[1], p[4] || 1); break; }
      case 'rung': { const ws = p[1], a = W(p[2], p[3]), b = W(p[4], p[5]), ks = Object.keys(ws), sum = ks.reduce((s, q) => s + ws[q], 0);
        for (let i = 0; i < p[6]; i++) {
          const x = rng.range(a[0], b[0]), z = rng.range(a[1], b[1]); let r = rng() * sum, kind = ks[0]; for (const q of ks) { r -= ws[q]; if (r <= 0) { kind = q; break; } }
          if (!near(x, z) && (CAY[kind].flat || gH(x, z) > -.05)) tree(kind, x, z, rng.range(.85, 1.15) * (p[7] || 1));
        } break; }
    }
  }
  // 3) Chỗ ngồi: chiếu cói dưới mỗi chỗ (người vắng thì chiếu bỏ trống); đống lửa: vòng đá, củi bắt chéo, tro.
  if (sc.fire) {
    for (const who in sc.sit) { const s = sc.sit[who], w = tileWorld(S, s[0], s[1]); L.box(1.05, .035, .8, w.x, .018, w.z, mixC(COL.thatch, C(0xb09a62), .4), { l: L_THATCH, jit: .05 }); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; L.rock(.15, o.x + Math.cos(a) * .58, .06, o.z + Math.sin(a) * .58, mulC(COL.stone, .8 + .3 * rng()), {}); }
    L.cyl(.48, .03, o.x, .015, o.z, C(0x2a2420), { n: 9, l: L_DIRT });
    for (let i = 0; i < 3; i++) { const a = i * 2.1; L.cyl(.07, .9, o.x, .14, o.z, C(0x3a2a1e), { n: 5, l: L_WOOD, r: [HPI, a, .25] }); }
  }
  // Ánh lửa: một đèn môi trường mềm ở đống lửa / giữa sân (đèn điểm chập chờn của restFX vẫn giữ).
  env.push({ x: o.x, y: 1.4, z: o.z, c: 0xff9a50, d: 10, I: sc.fire ? 5 : 2, flick: !!sc.fire });
  const group = new THREE.Group(), mesh = new THREE.Mesh(L.build(), MAT.world); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  if (Wt.verts) { const wm = new THREE.Mesh(Wt.build(), MAT.water); wm.receiveShadow = true; group.add(wm); }
  const deco = buildDeco(S, makeRng(seed * 7703 + 41), null, spots); for (const it of deco.items) if (it.sp.kind === 'mia') it.m.castShadow = false;   // ruộng mía dày: bỏ bóng đổ cho nhẹ
  group.add(deco.group);
  return { S, bio, group, fires, env, deco, wdepth: null, beacon: { x: o.x, y: 1.5, z: o.z }, mirrored: false, rest: true, heightAt: gH };
}

// Mỗi khung (57-skillfx): lửa trại, đèn lồng của dân (Làng), đom đóm.
function restFX(S, t, A) {
  const sc = restScene(); if (!sc) return;
  const at = sc.fire || sc.center, p = tileWorld(S, at[0], at[1]), y = standY(S, at[0], at[1]), fk = THAP.flick(t, 4.2);
  if (sc.fire) {
    for (let i = 0; i < 16; i++) {   // lưỡi lửa: đốm bốc lên, nhỏ dần
      const q = (t * (1.1 + (i % 3) * .25) + i / 16) % 1, a = i * 2.39, r = .34 * (1 - q);
      A.push(p.x + Math.cos(a) * r, y + .12 + q * 1.25, p.z + Math.sin(a) * r, .5 * (1 - q) + .1, .5 * (1 - q) + .1, 0, 0, 2.8, 1.5 - q, .3, Math.sin(Math.min(1, q * 1.4) * PI), 2, 0, 0, 0);
    }
    for (let i = 0; i < 6; i++) {   // tàn lửa bay cao, lệch theo gió
      const q = (t * .32 + i / 6) % 1, a = i * 1.7 + t * .4;
      A.push(p.x + Math.cos(a) * .25 + q * .5, y + .6 + q * 3.2, p.z + Math.sin(a) * .25, .07, .07, 0, 0, 3, 1.4, .3, Math.sin(q * PI) * .9, 2, 0, 0, 0);
    }
    A.push(p.x, y + .3, p.z, .9 * fk, .9 * fk, 0, 0, 3, 1.8, .5, .9, 2, 0, 0, 0);
    A.push(p.x, y + .08, p.z, TS * 3.4 * fk, TS * 3.4 * fk, 0, 0, 1, .55, .18, .65, 2, 0, 0, 1);
    const L = NGHIV.light; L.lx = p.x; L.ly = y + 1; L.lz = p.z; L.lI = 22 * fk; L.alive = true; UNITS.torch.push(L);
  }
  const r = Save.restById(G.rest.id, DATA);
  if (r.kind === 'lang' && G.campaign) {   // đèn lồng của dân treo quanh sân (tối đa 14)
    const n = Math.min(14, Save.lanterns(G.campaign));
    for (let i = 0; i < n; i++) {
      const a = i / Math.max(1, n) * TAU + .3, rr = TS * (2.1 + (i % 2) * .5), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, f = .85 + .15 * Math.sin(t * 5 + i * 2.4);
      const c = i % 3 === 1 ? [1, .32, .2] : i % 3 === 2 ? [1, .55, .2] : [1, .78, .32], h = y + 1.5 + Math.sin(t * 1.7 + i) * .05;
      A.push(x, h, z, .5 * f, .5 * f, 0, 0, c[0] * 1.7, c[1] * 1.7, c[2] * 1.7, .95, 2, 0, 0, 0);
      A.push(x, h, z, 1.7 * f, 1.7 * f, 0, 0, c[0] * .4, c[1] * .4, c[2] * .4, .7, 2, 0, 0, 0);
    }
  }
  let k = 0;   // đom đóm: lượn chậm theo quỹ đạo Lissajous quanh tâm đám, chớp tắt; vàng lục (đom đóm của Linh vàng ấm, 58-anhsang)
  for (const [fx, fy, fr, fn] of sc.flies || []) {
    const c = tileWorld(S, at[0] + fx, at[1] + fy);
    for (let i = 0; i < fn; i++, k++) {
      const ph = k * 2.399, sp = .18 + (k % 5) * .045, rr = fr * TS * (.35 + .65 * ((k * .618) % 1));
      const x = c.x + Math.cos(t * sp + ph) * rr, z = c.z + Math.sin(t * sp * .77 + ph * 1.3) * rr * .8, h = .45 + .9 * ((k * .37) % 1) + .25 * Math.sin(t * .9 + ph);
      const b = Math.max(0, Math.sin(t * (1.2 + (k % 4) * .3) + ph * 2.7)), v = .12 + .88 * b * b * b;
      A.push(x, h, z, .16, .16, 0, 0, 1.6 * v, 2.2 * v, .5 * v, 1, 2, 0, 0, 0);
      A.push(x, h, z, .75, .75, 0, 0, .22 * v, .34 * v, .06 * v, .8, 2, 0, 0, 0);
    }
  }
}
// Camera đứng ở cảnh nghỉ (gọi trong updateCamera, trước cutscene): nhìn phía Nam đống lửa một chút để người ngồi nằm trên hàng nút.
// Tuần 11: góc ngẩng thấp hơn trận (36° dọc / 30° ngang) để thấy cảnh như một khung hình, không như bàn cờ; __vd.lock (công cụ chụp) thắng.
function restCamera() {
  const sc = restScene(); if (!sc) return;
  CAM.elev = (R.dw < R.dh ? 36 : 30) * PI / 180; if (window.__vd && window.__vd.lock) return;
  const at = sc.fire || sc.center, portrait = R.dw < R.dh, p = tileWorld(G.map, at[0], at[1] + (portrait ? 1.5 : .8));
  CAM.man = false; CAM.x = CAM.sx = CAM.fx = p.x; CAM.z = CAM.sz = CAM.fz = p.z; CAM.zoom = portrait ? 1.8 : 1.5;   // tuần 11: lùi một chút để thấy cảnh quanh lửa
}
