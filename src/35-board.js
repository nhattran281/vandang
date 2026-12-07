// ===== Vân Đăng · Vẽ bàn cờ ô vuông =====
// Dựng bàn cờ 3D từ trạng thái map của Core, bằng Soup / vật liệu / ánh sáng của Cinderwatch.
// Chỉ đọc trạng thái, không sửa logic.
const BH = 18;               // nửa cạnh vùng chơi (Cinderwatch dùng cho camera và DOF)
const TS = 2;                // cạnh một ô, đơn vị thế giới
const HS = .7;               // chiều cao một bậc độ cao
const WATER_Y = -.14;        // mặt nước

function tileWorld(S, x, y) { return { x: (x - (S.w - 1) / 2) * TS, z: (y - (S.h - 1) / 2) * TS }; }
function worldTile(S, wx, wz) { return { x: Math.round(wx / TS + (S.w - 1) / 2), y: Math.round(wz / TS + (S.h - 1) / 2) }; }

// Cao độ mặt ô nơi quân đứng
function standY(S, x, y) {
  const t = Core.tile(S, x, y); if (!t) return 0;
  const g = t.h * HS;
  // Ô ngập do thủy triều (tuần 10 mục 3a, 35-trieu): vẫn là mặt đất cũ, quân lội trong nước (57-trieu vẽ mặt nước phía trên).
  if (S.tide && (t.c === '~' || t.c === 'W')) { const b = S.tide.base[y * S.w + x]; if (b && b !== '~' && b !== 'W') return g - .05; }
  switch (t.c) {
    case '~': return -.3;
    case 'W': return WATER_Y;
    case 'S': return g - .12;
    case 'B': return .26;
    case 'T': return g + .3;
    case 'P': return g + .24;
    default: return g;
  }
}

// Các cao độ mặt ô hiện có, cao → thấp (pickTile thử từng mức). KHÔNG đệm: standY đổi theo trạng thái trận
// (thủy triều làm ô ngập hạ 0,05; Nâng Đất, vách…) — bản đệm một lần của tuần 6 làm ô ngập không chạm được (bot Ch.8 kẹt, tuần 12).
function pickLevels(S) { return [...new Set(S.tiles.map(t => standY(S, t.x, t.y)))].sort((a, b) => b - a); }

// Góc ngẩng camera nhỏ nhất (radian, từ e0 tới tối đa eMax) để MỌI ô chạm được ở hướng nhìn yaw (tuần 7 mục 4):
// mô phỏng đúng pickTile (90-main) — tia song song (camera trực giao) cắt mặt ô từ cao xuống thấp, mặt đầu tiên rơi đúng ô có cao độ đó là ô được chạm.
// Ô thấp nằm sau sườn cao (vd Ch.3 cột 8 sau sườn 2 bậc cột 9 ở màn ngang) bị che thì nghiêng camera thêm từng 0,5°.
function camElevNeed(S, yaw, e0, eMax = 56 * PI / 180) {
  const lv = [...new Set(S.tiles.map(t => standY(S, t.x, t.y)))].sort((a, b) => b - a), sy = Math.sin(yaw), cy = Math.cos(yaw);
  const ok = e => {
    const dx = Math.cos(e) * sy, dz = Math.cos(e) * cy, dy = Math.sin(e);
    for (const t of S.tiles) {
      const w = tileWorld(S, t.x, t.y), y0 = standY(S, t.x, t.y);
      for (const y of lv) {
        if (y < y0 - 1e-4) break;
        const k = (y - y0) / dy, p = worldTile(S, w.x + dx * k, w.z + dz * k);
        if (Core.inside(S, p.x, p.y) && Math.abs(standY(S, p.x, p.y) - y) < 1e-4) { if (p.x !== t.x || p.y !== t.y) return false; break; }
      }
    }
    return true;
  };
  // Cần ngẩng thì cộng thêm 1,5° dư: tia thử chỉ đi qua tâm ô, còn chạm thật (pickTile) theo điểm ảnh làm tròn → sát mép vẫn bị sườn che (qa_mobile Ch.3 ngang, tuần 8 mục 3).
  for (let e = e0; e < eMax; e += .5 * PI / 180) if (ok(e)) return e > e0 ? Math.min(eMax, e + 1.5 * PI / 180) : e;
  return eMax;
}

function buildGridBoard(S, seed) {
  const baseBio = BIOMES.find(b => b.key === S.biome) || BIOMES[0];
  const art = HASH.benArt === '1' && baseBio.key === 'ben_do';
  const bio = art ? {
    ...baseBio,
    col: { ...baseBio.col, grass: 0x78844e, grassD: 0x52663e, road: 0xa69170, thatch: 0xb58d50 },
    hemi: [0xc8d3d8, 0x6d6251, 1.05], moon: [0xffd2a4, 2.6], fill: [0x90a8c4, .22],
    moonPos: [27, 30, 22], mist: [-.3, .7, .32, .45], sat: .94, expo: .91,
  } : baseBio;
  applyBiomePalette(bio);
  soupRng = makeRng(seed * 131 + 5); const rng = makeRng(seed * 9176 + 11);
  const land = new Soup(), water = new Soup(), fires = [], env = [];
  let beacon = null;
  const waterV = (W, x, y, z, u, w) => W.v(x, y, z, 0, 1, 0, 1, 1, 1, u, w, 0, .16, 0, 0);
  const waterQuad = (cx, cz, half) => { const a = [cx - half, cz - half], b = [cx + half, cz - half], c = [cx + half, cz + half], d = [cx - half, cz + half]; for (const p of [a, d, c, a, c, b]) waterV(water, p[0], WATER_Y, p[1], p[0] * .8, p[1] * .8); };
  const jc = (c, k = .12) => mulC(c, 1 - k + 2 * k * rng());
  const block = (cx, cz, top, col, layer, half = TS / 2) => { const bot = -2.6, h = top - bot; land.box(half * 2, h, half * 2, cx, bot + h / 2, cz, col, { l: layer, jit: .015 }); };
  const tree = (x, y, z, s) => {
    land.cyl(.09 * s, .9 * s, x, y + .45 * s, z, COL.bark, { n: 5, l: L_WOOD });
    land.cone(.62 * s, 1.1 * s, x, y + 1.1 * s, z, jc(COL.leaf, .15), { n: 7, l: L_PLAIN, rough: .9 });
    land.cone(.45 * s, .85 * s, x, y + 1.6 * s, z, jc(COL.leafL, .15), { n: 7, l: L_PLAIN, rough: .9 });
  };
  const minNb = (x, y) => { let m = 9; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = Core.tile(S, x + dx, y + dy); if (n && n.h < m) m = n.h; } return m; };

  // Chợ ma (tuần 9 mục 1, map D): nhà phố mái ngói, mái nhà đi được, sạp chợ, cột đèn lồng giấy — chỉ phần vẽ, gộp chung Soup (0 draw call thêm).
  const D = S.decor || {}, roofSet = new Set((D.roofs || []).map(([x, y]) => y * S.w + x));
  const ngoi = C(0x8a3c26), ngoiD = C(0x5a2a1c), voi = C(0xc4ac7c), voiD = C(0x96805a);
  const tileRows = (cx, cz, top, w, d, rx) => { for (let k = -2; k <= 2; k++) land.box(.035, .05, d, cx + k * w / 5.2, top, cz, ngoiD, { l: L_SLATE, jit: 0, r: [rx, 0, 0] }); };
  // Lát đá theo từng ô, khe vữa và mép vát thấp hơn cao độ đứng.
  const pave = (cx, cz, g, yard) => {
    const stone = yard ? C(0x908774) : C(0xb5a17d), mortar = C(0x5e5649);
    land.box(TS, .05, TS, cx, g - .024, cz, mortar, { jit: 0 });
    for (let row = 0; row < 4; row++) {
      const widths = row % 2 ? [.34, .65, .65, .36] : [.65, .7, .65];
      let edge = -1;
      for (const w of widths) {
        const x = cx + edge + w / 2, z = cz - .75 + row * .5;
        const col = jc(stone, .18);
        land.box(w - .025, .034, .466, x, g - .006, z, mulC(col, .78), { jit: 0 });
        land.box(w - .062, .018, .434, x, g + .015, z, col, { jit: 0 });
        edge += w;
      }
    }
  };
  const ferryHouse = (cx, cz, g) => {
    const v = C(0xb6a680), w = C(0x514035), r = C(0xa9783b), rd = C(0x654321);
    land.box(1.88, .16, 1.79, cx, g + .08, cz, C(0x7f7560), { l: L_MASON });
    land.box(1.65, 1.08, 1.44, cx, g + .68, cz, v, { l: L_MASON });
    for (const dx of [-.835, .835]) for (const dz of [-.734, .734])
      land.box(.085, 1.20, .085, cx + dx, g + .71, cz + dz, w, { l: L_WOOD });
    land.box(1.75, .12, .06, cx, g + 1.14, cz + .738, w, { l: L_WOOD });
    land.box(.46, .79, .045, cx - .22, g + .57, cz + .738, C(0x322a23), { l: L_WOOD });
    land.box(.52, .085, .24, cx - .22, g + .16, cz + .79, C(0x8d765d), { l: L_MASON });
    land.box(.38, .34, .045, cx + .46, g + .83, cz + .738, C(0x352a1d), {});
    for (const dx of [-.13, 0, .13])
      land.box(.025, .34, .03, cx + .46 + dx, g + .83, cz + .768, C(0xa38960), { jit: 0 });
    const slope = .49, pitch = Math.atan(slope);
    for (const side of [-1, 1]) {
      const eave = g + 1.31, ridge = eave + slope;
      const a = [cx-1.01, ridge, cz], b = [cx+1.01, ridge, cz];
      const c = [cx+1.03, eave, cz+side], d = [cx-1.03, eave, cz+side];
      if (side > 0) land.quad(a,d,c,b,r,L_THATCH,.94);
      else land.quad(a,b,c,d,r,L_THATCH,.94);
      for (let course = 0; course < 4; course++) {
        const frac = (course + .5) / 4, yy = ridge - frac * slope + .036;
        for (let col = 0; col < 9; col++) {
          const xx = cx - .9 + col * .225 + (course % 2 ? .028 : 0);
          land.box(.22, .075, .29, xx, yy, cz + side * frac, jc(course === 3 ? rd : r, .15),
            { l: L_THATCH, jit: 0, r: [side * pitch, 0, 0] });
        }
      }
      for (const dx of [-.827, .827]) {
        const gable = [[cx+dx,g+1.23,cz+side*.71],[cx+dx,ridge,cz],[cx+dx,g+1.23,cz]];
        land.tri(...gable, w, L_WOOD, .96);
        land.tri(...gable.slice().reverse(), w, L_WOOD, .96);
      }
    }
    land.seg([cx-1.09,g+1.83,cz],[cx+1.09,g+1.83,cz],.071,.071,rd,{n:6,l:L_THATCH});
  };
  for (const t of S.tiles) {
    const { x: cx, z: cz } = tileWorld(S, t.x, t.y), g = t.h * HS;
    if (t.c === '.' && roofSet.has(t.y * S.w + t.x)) {   // mái nhà đi được: thân nhà vôi vàng đất, mặt trên lát ngói (sân thượng phẳng) + gờ mái
      block(cx, cz, g - .06, jc(voiD, .06), L_MASON);
      land.box(TS * .99, .07, TS * .99, cx, g - .02, cz, jc(ngoi, .08), { l: L_SLATE, jit: .01 });
      for (let k = -3; k <= 3; k++) land.box(.04, .04, TS * .96, cx + k * .27, g + .03, cz, ngoiD, { l: L_SLATE, jit: 0 });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = Core.tile(S, t.x + dx, t.y + dy); if (n && n.h < t.h && !roofSet.has(n.y * S.w + n.x)) land.box(dx ? .1 : TS, .14, dy ? .1 : TS, cx + dx * .95, g + .05, cz + dy * .95, ngoiD, { l: L_SLATE }); }
      continue;
    }
    switch (t.c) {
      case '.': block(cx, cz, g, jc(mixC(COL.grass, COL.earth, .25 * rng())), L_DIRT);
        if (art && t.x >= 5 && t.x <= 8 && t.y >= 10 && t.y <= 12) { pave(cx, cz, g, true); break; }
        for (let k = 0; k < 3; k++) land.box(.06, .12, .06, cx + rr(-.8, .8), g + .06, cz + rr(-.8, .8), COL.tuftA, { l: L_PLAIN }); break;
      case '=': block(cx, cz, g - .04, jc(COL.road, .08), L_COBBLE);
        if (art) pave(cx, cz, g, false);
        break;
      case 'F': block(cx, cz, g, jc(COL.grassD), L_DIRT);
        if (S.decor && S.decor.forest) { for (let k = 0; k < 4; k++) land.box(.05, .16, .05, cx + rr(-.85, .85), g + .08, cz + rr(-.85, .85), COL.tuftA, { l: L_PLAIN }); break; }   // cây Việt: 30-cay (instancing)
        for (const [ox, oz] of [[-.45, -.4], [.5, -.15], [-.1, .5]]) tree(cx + ox + rr(-.12, .12), g, cz + oz + rr(-.12, .12), rr(.85, 1.1)); break;
      case 'M': block(cx, cz, g, jc(COL.stoneD), L_ROCK);
        land.rock(.75, cx - .2, g + .2, cz - .1, jc(COL.stone), { sq: .9 }); land.rock(.5, cx + .5, g + .1, cz + .45, jc(COL.stoneD), {}); land.rock(.35, cx - .55, g + .05, cz + .55, jc(COL.stone), {}); break;
      case '~': block(cx, cz, -.42, jc(COL.mud), L_DIRT); waterQuad(cx, cz, TS / 2); break;
      case 'W': block(cx, cz, -1.3, mulC(COL.mud, .6), L_DIRT); waterQuad(cx, cz, TS / 2); break;
      case 'B': block(cx, cz, -1.3, mulC(COL.mud, .6), L_DIRT); waterQuad(cx, cz, TS / 2);
        for (let k = 0; k < 6; k++) land.box(TS * .78, .08, .3, cx, .18, cz - .83 + k * .33, jc(COL.wood, .18), { l: L_WOOD });
        for (const sx of [-1, 1]) { land.box(.07, .07, TS, cx + sx * .8, .55, cz, COL.woodD, { l: L_WOOD }); for (const sz of [-.8, 0, .8]) land.box(.1, 1.6, .1, cx + sx * .8, -.25, cz + sz, COL.woodD, { l: L_WOOD }); } break;
      case 'S': { const wet = S.decor && S.decor.swamp && !t.h;   // đầm có nước đọng (map E, tuần 9 mục 4): bùn thấp hơn, phủ một lớp nước nông
        block(cx, cz, g - (wet ? .24 : .14), jc(mulC(COL.mud, .9)), L_DIRT); if (wet) waterQuad(cx, cz, TS / 2); }
        for (let k = 0; k < 5; k++) land.box(.04, rr(.3, .6), .04, cx + rr(-.85, .85), g, cz + rr(-.85, .85), COL.tuftB, { l: L_PLAIN, r: [rr(-.2, .2), 0, rr(-.2, .2)] }); break;
      case 'T': {
        block(cx, cz, g + .3, jc(COL.stoneD), L_MASON);
        const y0 = g + .3; land.cyl(.62, 1.4, cx, y0 + .7, cz, COL.stone, { n: 8, l: L_MASON, rt: .82 });
        land.cyl(.5, 1.2, cx, y0 + 2.0, cz, COL.stoneL, { n: 8, l: L_MASON, rt: .85 });
        for (let k = 0; k < 4; k++) { const a = k * HPI + PI / 4; land.box(.1, .55, .1, cx + Math.cos(a) * .42, y0 + 2.85, cz + Math.sin(a) * .42, COL.woodD, { l: L_WOOD }); }
        land.cone(.72, .6, cx, y0 + 3.4, cz, COL.slate, { n: 4, l: L_SLATE, r: [0, PI / 4, 0] });
        land.cyl(.28, .12, cx, y0 + 2.62, cz, COL.iron, { n: 8, l: L_METAL });
        const f = { x: cx, y: y0 + 2.78, z: cz, size: .55, tx: t.x, ty: t.y }; fires.push(f);   // tx/ty: tháp nào (57-thap bật/tắt lửa theo S.towers, tuần 9 mục 2) if (!beacon) beacon = { x: cx, y: y0 + 2.9, z: cz };
        break;
      }
      case 'P': {
        block(cx, cz, g + .24, jc(COL.stone), L_MASON); const y0 = g + .24;
        for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) land.box(.13, 1.1, .13, cx + sx * .55, y0 + .55, cz + sz * .55, COL.clothR, { l: L_WOOD });
        land.cone(1.05, .7, cx, y0 + 1.42, cz, COL.thatch, { n: 4, l: L_THATCH, r: [0, PI / 4, 0] });
        land.box(.5, .35, .3, cx, y0 + .17, cz - .3, COL.woodD, { l: L_WOOD });
        fires.push({ x: cx, y: y0 + .42, z: cz - .3, size: .14 });
        // Cổng âm (Ch.7 đêm rằm, tuần 10 mục 2): miếu là ô chặn viện binh trong chương tối hoàn toàn → thêm quầng tím lạnh dưới mái.
        const am = S.rules && S.rules.fog === 'toi' && (S.reinforce || []).some(w => (w.block || []).some(b => b[0] === t.x && b[1] === t.y));
        env.push(am ? { x: cx, y: y0 + .9, z: cz, c: 0x9a5cff, d: 7, I: 8, flick: true } : { x: cx, y: y0 + .8, z: cz - .2, c: 0xff8a3a, d: 6, I: 6, flick: true });
        break;
      }
      case '#': if (art && D.wall === 'nha') {
          block(cx, cz, g, COL.roadD, L_MASON);
          ferryHouse(cx, cz, g);
          break;
        }
        if (D.wall === 'pho') {   // nhà phố mái ngói (map D chợ ma): tường vôi vàng đất, cửa gỗ, mái hai mái ngói nâu đỏ, đầu đao cong
          block(cx, cz, g + .08, jc(COL.road, .06), L_COBBLE); const y0 = g + .08, hh = .95 + .25 * rng();
          land.box(1.82, hh, 1.72, cx, y0 + hh / 2, cz, jc(voi, .1), { l: L_MASON });
          land.box(.48, .7, .05, cx, y0 + .35, cz + .87, COL.woodD, { l: L_WOOD }); land.box(.34, .22, .05, cx + .55, y0 + .62, cz + .87, C(0x2a1a10), { l: L_WOOD });
          for (const sz of [-1, 1]) { land.box(2.0, .09, 1.12, cx, y0 + hh + .27, cz + sz * .46, jc(ngoi, .08), { l: L_SLATE, r: [sz * .55, 0, 0] }); tileRows(cx, cz + sz * .46, y0 + hh + .33, 2, 1.1, sz * .55); }
          land.box(2.06, .11, .16, cx, y0 + hh + .55, cz, ngoiD, { l: L_SLATE });
          for (const sx of [-1, 1]) land.cone(.06, .2, cx + sx * 1.02, y0 + hh + .64, cz, ngoiD, { n: 4, l: L_SLATE, r: [0, 0, sx * -.5] });
          break;
        }
        if (S.decor && S.decor.wall === 'nha') {   // nhà tranh (map A làng chài): nền đất, vách gỗ, mái tranh
          block(cx, cz, g + .12, jc(COL.earth), L_DIRT); const y0 = g + .12;
          land.box(1.5, .95, 1.3, cx, y0 + .48, cz, jc(COL.wood, .12), { l: L_WOOD });
          land.box(.34, .55, .06, cx + .25, y0 + .28, cz + .66, COL.woodD, { l: L_WOOD });
          land.cone(1.35, .95, cx, y0 + 1.42, cz, jc(COL.thatch, .1), { n: 4, l: L_THATCH, r: [0, PI / 4, 0] });
          break;
        }
        block(cx, cz, g + 1.5, jc(COL.stoneD, .08), L_MASON);
        for (const [sx, sz] of [[-1, -1], [1, 1]]) land.box(.6, .3, .6, cx + sx * .5, g + 1.65, cz + sz * .5, COL.stone, { l: L_MASON }); break;
      case '^': {
        const lo = Math.min(t.h, minNb(t.x, t.y)) * HS; block(cx, cz, lo, jc(COL.earth), L_DIRT);
        const n = 3; for (let k = 0; k < n; k++) { const top = lerp(lo, g, (k + 1) / n), d = TS * (n - k) / n; land.box(TS, top - lo + .01, d, cx, lo + (top - lo) / 2, cz + TS / 2 - d / 2, jc(COL.stoneD, .06), { l: L_MASON }); }
        break;
      }
      default: block(cx, cz, g, COL.earth, L_DIRT);
    }
  }
  for (const k of S.chests) {
    const { x, z } = tileWorld(S, k.x, k.y), y = standY(S, k.x, k.y);
    land.box(.7, .42, .48, x, y + .21, z, COL.wood, { l: L_WOOD }); land.box(.74, .08, .52, x, y + .4, z, COL.woodD, { l: L_WOOD });
    for (const sx of [-.22, .22]) land.box(.06, .46, .52, x + sx, y + .23, z, COL.brass, { l: L_METAL, emis: .02 });
  }
  // Thuyền neo ở bến (decor.boats; Ch.1 = ô đích 'chạy tới thuyền'): thân gỗ thuôn hai đầu + cột buồm cói.
  for (const [bx, by] of (S.decor && S.decor.boats) || []) {
    const { x, z } = tileWorld(S, bx, by), y = standY(S, bx, by) - .2;
    land.box(1.1, .3, 1.5, x, y + .1, z, COL.woodD, { l: L_WOOD });
    for (const sz of [-1, 1]) land.box(.7, .26, .4, x, y + .1, z + sz * .9, COL.woodD, { l: L_WOOD, r: [0, PI / 4, 0] });
    for (const sx of [-1, 1]) land.box(.08, .2, 1.6, x + sx * .55, y + .32, z, COL.wood, { l: L_WOOD });
    land.cyl(.04, 1.6, x, y + .95, z - .55, COL.woodD, { n: 5, l: L_WOOD });
    land.box(.05, .9, .7, x, y + 1.15, z - .2, COL.thatch, { l: L_THATCH });
  }
  // Sạp chợ ma (decor.stalls): sạp tre thấp lệch về một góc ô (quân vẫn đứng giữa ô), mái che vải, thúng mủng, hàng hóa vàng mã
  for (const [sx0, sy0] of D.stalls || []) {
    const { x, z } = tileWorld(S, sx0, sy0), y = standY(S, sx0, sy0), ox = x + .5, oz = z - .5, cloth = [C(0x8a2a22), C(0x2a3a6a), C(0x6a5a2a)][(sx0 + sy0) % 3];
    for (const [a, b] of [[-.32, -.2], [.32, -.2], [-.32, .2], [.32, .2]]) land.box(.04, .38, .04, ox + a, y + .19, oz + b, COL.woodD, { l: L_WOOD });
    land.box(.76, .05, .5, ox, y + .4, oz, C(0x8a7040), { l: L_WOOD }); land.box(.7, .02, .44, ox, y + .435, oz, C(0x6a5a34), { l: L_THATCH });
    for (const [a, b] of [[-.36, -.24], [.36, -.24]]) land.box(.03, .95, .03, ox + a, y + .48, oz + b, COL.woodD, { l: L_WOOD });
    land.box(.84, .03, .56, ox, y + .95, oz - .05, cloth, { l: L_CLOTH, r: [-.25, 0, 0], sway: .15 });
    land.cyl(.11, .1, ox - .18, y + .5, oz + .02, C(0x9a7a44), { n: 7, l: L_THATCH }); land.cyl(.09, .08, ox + .14, y + .49, oz - .06, C(0x9a7a44), { n: 7, l: L_THATCH });
    land.box(.12, .05, .08, ox + .14, y + .55, oz - .06, C(0xd8b040), { emis: .15 }); land.ico(.05, ox - .18, y + .58, oz + .02, C(0xc84a30), { d: 0 });
  }
  // Cột đèn lồng giấy (decor.lanterns): cột tre ở góc ô, xà ngang, hai đèn lồng giấy đỏ tự phát sáng + tua vàng. CHỈ để vẽ — không phải
  // nguồn sáng thật (không xua sương), tương phản với đèn giả xanh lục của Ma trơi.
  for (const [lx, ly] of D.lanterns || []) {
    const { x, z } = tileWorld(S, lx, ly), y = standY(S, lx, ly), px = x - .78, pz = z - .78, red = C(0xe0402a), gold = C(0xe8c040);
    land.cyl(.035, 2.3, px, y + 1.15, pz, C(0x6a5a34), { n: 5, l: L_WOOD }); land.box(.03, .03, .9, px, y + 2.2, pz + .4, C(0x6a5a34), { l: L_WOOD });
    for (const [dz, s] of [[.25, 1], [.7, .85]]) {
      land.seg([px, y + 2.2, pz + dz], [px, y + 2.05, pz + dz], .006, .006, COL.rope, { n: 3, jit: 0 });
      land.ico(.17 * s, px, y + 1.88, pz + dz, red, { sc: [1, 1.25, 1], d: 1, emis: 1.1, jit: 0 });
      land.box(.2 * s, .03, .2 * s, px, y + 2.06, pz + dz, C(0x2a1a10), { jit: 0 }); land.box(.2 * s, .03, .2 * s, px, y + 1.69, pz + dz, C(0x2a1a10), { jit: 0 });
      land.box(.02, .16, .02, px, y + 1.58, pz + dz, gold, { emis: .4, jit: 0, sway: .4 });
    }
  }
  // nền đá dưới bàn cờ
  land.box(S.w * TS + .4, 1.2, S.h * TS + .4, 0, -3.2, 0, mulC(COL.basalt, .8), { l: L_ROCK });

  const group = new THREE.Group();
  const mesh = new THREE.Mesh(land.build(), MAT.world); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  if (water.verts) { const wm = new THREE.Mesh(water.build(), MAT.water); wm.receiveShadow = true; group.add(wm); }
  group.add(buildGridLines(S));
  // Cây cối / đồ vật Việt khai báo ở decor (30-cay): InstancedMesh, rng riêng để không đổi phần còn lại của bàn cờ.
  const deco = buildDeco(S, makeRng(seed * 7703 + 29), t => { const w = tileWorld(S, t.x, t.y); return { x: w.x, z: w.z, y: '~W'.includes(t.c) ? WATER_Y : t.h * HS }; });
  group.add(deco.group);

  const B = {
    S, bio, art, group, fires, env, deco, wdepth: buildWaterDepth(S), beacon: beacon || { x: 0, y: 6, z: 0 }, mirrored: false,
    heightAt(wx, wz) { const p = worldTile(S, wx, wz), t = Core.tile(S, p.x, p.y); if (!t) return -2.6; return '~WB'.includes(t.c) ? WATER_Y : standY(S, p.x, p.y); },
  };
  return B;
}

// Lưới ô mờ trên mặt đất: giúp đọc ô khi chơi chiến thuật
function buildGridLines(S) {
  const P = [], e = .02, half = TS / 2;
  for (const t of S.tiles) {
    if (t.c === '#') continue;
    const { x, z } = tileWorld(S, t.x, t.y), y = standY(S, t.x, t.y) + e;
    const a = [x - half, y, z - half], b = [x + half, y, z - half], c = [x + half, y, z + half], d = [x - half, y, z + half];
    P.push(...a, ...b, ...b, ...c, ...c, ...d, ...d, ...a);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: .09, depthWrite: false }));
  m.renderOrder = 3; return m;
}

function activateGridBoard(B) {
  B.flames = [];
  for (const f of B.fires) B.flames.push(addFlame({ x: f.x, y: f.y, z: f.z, size: f.size, embers: .6, glow: .9, smoke: f.size > .3 ? 2 : 0, on: 1 }));
  LT.beaconPos = B.beacon; LT.beaconOn = 1; LT.beaconLevel = 1; LT.beaconMul = (B.bio.beacon ?? 1) * .08;   // ban ngày: beacon 0 → tắt quầng cam giữa map (và bóng đổ của nó)
  LT.envSrc = B.env.slice(0, LT.env.length); LT.envK = 1;
  setBiomeLook(B, true); applyWaterDepth(B);   // nước theo độ sâu (58-anhsang)
  FX.groundAt = B.heightAt;
}

// Ô đánh dấu (con trỏ chọn ô)
function makeTileCursor() {
  const g = new THREE.RingGeometry(.72, .92, 4, 1, PI / 4); g.rotateX(-HPI);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: .85, depthWrite: false }));
  m.scale.setScalar(TS / 1.3); m.renderOrder = 4; m.visible = false; R.scene.add(m); return m;
}
