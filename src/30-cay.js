// ===== Vân Đăng · Cây cối / đồ vật Việt – nhiệt đới (tuần 7 mục 3, GDD 9.1, 12) =====
// Chỉ phần vẽ. Map khai báo ở decor (data/maps/*.json):
//   decor.forest: { kind: trọng số }  → mỗi ô rừng 'F' một khóm theo trọng số (thay cây lá kim của Cinderwatch)
//   decor.water:  { beo: tỉ lệ }       → bèo trên ô nước '~' / 'W' (không đặt ở ô cầu)
//   decor.swamp:  { loại: tỉ lệ }      → trên ô đầm lầy 'S' (tuần 9 mục 4, map E): bèo, sen (lá tròn + bông hồng), lau (cụm lau sậy bông trắng)
// Mỗi loại dựng bằng code một lần (Soup, vài biến thể) rồi vẽ bằng InstancedMesh (MAT.deco): một draw call cho mỗi
// biến thể, không phụ thuộc số khóm. Cây cao tự hạ thấp khi che quân hoặc ô đang chọn (updateDeco).
// Tham khảo ý tưởng: rừng instancing của PolyworldJs (CC BY 4.0) — không lấy code; hình cây là thiết kế riêng.

// Màu mặc định (bảng màu chương ghi đè được qua biome.col; ghi cả vào COL0 vì applyBiomePalette dựng lại COL từ COL0)
const COL_CAY = {
  tre: C(0xa0aa58), treD: C(0x7c8a40), treLa: C(0x6a9a3c),
  chuoi: C(0x6f9e3c), chuoiD: C(0x4c7430), chuoiTh: C(0x7a7a4a), hoaChuoi: C(0x6a2a3a),
  dua: C(0x5a8a36), duaD: C(0x3e6a2a), duaTh: C(0x8a7c64), quaDua: C(0x6a7a2a),
  mia: C(0x7a5a56), miaD: C(0x5e4644), miaLa: C(0x86a84a),
  beo: C(0x4f8a3a), beoD: C(0x3a6a2c), hoaBeo: C(0xa98ad0),
  coThu: C(0x2a4e28), coThuL: C(0x43702f), reCo: C(0x5a4a3a), reCoD: C(0x3c3228),
  lua: C(0x9ab83e), luaD: C(0x6e9a32), luaV: C(0xc8bc4a),
  sen: C(0x4a7a3a), senD: C(0x355e2c), hoaSen: C(0xf0a0b8), hoaSenL: C(0xffd8e2), lau: C(0x9a9258), lauD: C(0x6e6a40), bongLau: C(0xe8e2d0),
};
Object.assign(COL, COL_CAY); Object.assign(COL0, COL_CAY);

// Lá hai mặt dạng dải cong: gốc a, hướng ngang (dx, dz), dài len, rộng w, vươn lên rise, rủ xuống droop.
// shape(t) = bề rộng theo chiều dài (0..1); fold = gân giữa nhô lên (lá gấp hình chữ V).
function laDai(S, a, dx, dz, len, w, rise, droop, col, o = {}) {
  const n = o.n || 4, fold = o.fold === undefined ? .25 : o.fold, shape = o.shape || (t => Math.sin(Math.PI * Math.min(1, t * 1.1 + .05))), sw = o.sway === undefined ? .6 : o.sway;
  const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, px = -uz, pz = ux;   // hướng dọc lá và hướng ngang lá
  const pt = (t, side) => {
    const ww = w * shape(t) * .5, y = a[1] + rise * t - droop * t * t + (side ? 0 : fold * ww);
    return [a[0] + ux * len * t + px * ww * side, y, a[2] + uz * len * t + pz * ww * side];
  };
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, c = mulC(col, .86 + .22 * (i / n)), so = { sway: sw * (.3 + t1) };
    const l0 = pt(t0, -1), m0 = pt(t0, 0), r0 = pt(t0, 1), l1 = pt(t1, -1), m1 = pt(t1, 0), r1 = pt(t1, 1);
    for (const [p, q, r, s] of [[l0, m0, m1, l1], [m0, r0, r1, m1]]) {
      S.tri(p, q, r, c, L_PLAIN, .8, so); S.tri(p, r, s, c, L_PLAIN, .8, so);   // mặt trên
      S.tri(p, r, q, c, L_PLAIN, .8, so); S.tri(p, s, r, c, L_PLAIN, .8, so);   // mặt dưới
    }
  }
}
// Thân cong nhiều đốt (dừa, tre): các điểm theo đường cong bậc hai, trả về điểm ngọn.
function thanCong(S, base, lean, h, r0, r1, col, o = {}) {
  const n = o.n || 4, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([base[0] + lean[0] * t * t * h, base[1] + h * t, base[2] + lean[1] * t * t * h]); }
  for (let i = 0; i < n; i++) {
    const t = i / n, ra = lerp(r0, r1, t), rb = lerp(r0, r1, (i + 1) / n);
    S.seg(pts[i], pts[i + 1], ra, rb, o.ring && (i & 1) ? mulC(col, .82) : col, { n: o.sides || 5, l: L_WOOD, sway: o.sway ? o.sway * t : 0 });
    if (o.ring) S.cyl(ra * 1.18, .035, pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], mulC(col, .7), { n: o.sides || 5, l: L_WOOD, sway: o.sway ? o.sway * (i + 1) / n : 0 });
  }
  return pts[n];
}

// Từng loại: dựng tại gốc (0,0,0), cạnh ô = 2 đơn vị. h = chiều cao (để xét che), r = bán kính tán.
const CAY = {
  // Dừa: thân xám nâu cong, có vòng đốt; tán lá dài rủ, chùm quả. Ch.1–2.
  dua: { h: 3.2, r: 1.1, variants: 2, build(S, rng, v) {
    const lean = v ? [.32, -.12] : [-.18, .26], top = thanCong(S, [0, 0, 0], lean, 2.7, .13, .085, COL.duaTh, { n: 5, ring: 1, sway: .25 });
    const k = 7; for (let i = 0; i < k; i++) {
      const a = i / k * TAU + rng.range(-.2, .2), len = rng.range(1.15, 1.45);
      laDai(S, top, Math.cos(a), Math.sin(a), len, .34, rng.range(.15, .4), rng.range(.9, 1.25), i & 1 ? COL.dua : COL.duaD, { n: 4, fold: .5, shape: t => (1 - t * .7) * Math.min(1, t * 6), sway: .9 });
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.1; S.ico(.11, top[0] + Math.cos(a) * .12, top[1] - .14, top[2] + Math.sin(a) * .12, COL.quaDua, { d: 0, l: L_PLAIN }); }
  } },
  // Chuối: 2–3 cây giả thân xanh, lá to bản cong, một buồng hoa tím. Ch.1–3.
  chuoi: { h: 1.9, r: .9, variants: 2, build(S, rng, v) {
    const stems = v ? [[0, 0, 1], [.42, .2, .75]] : [[0, 0, 1], [-.38, .25, .8], [.25, -.38, .65]];
    for (const [x, z, s] of stems) {
      const hh = 1.0 * s; S.cyl(.11 * s, hh, x, hh / 2, z, COL.chuoiTh, { n: 6, l: L_WOOD, rt: .7 });
      const top = [x, hh, z], k = 5;
      for (let i = 0; i < k; i++) {
        const a = i / k * TAU + rng.range(-.3, .3);
        laDai(S, top, Math.cos(a), Math.sin(a), rng.range(.75, 1.0) * s, .38 * s, rng.range(.55, .8) * s, rng.range(.7, 1.0) * s, i & 1 ? COL.chuoi : COL.chuoiD, { n: 4, fold: .12, sway: .7 });
      }
      if (s === 1) { S.seg([x, hh, z], [x + .18, hh - .25, z + .1], .03, .03, COL.chuoiD, { l: L_PLAIN }); S.cone(.07, .2, x + .2, hh - .36, z + .11, COL.hoaChuoi, { n: 5, l: L_PLAIN, r: [PI, 0, 0] }); }
    }
  } },
  // Tre: khóm 7–9 cây tre vóng ra ngoài, có đốt; ngọn rủ lá nhỏ. Ch.1–3.
  tre: { h: 3.0, r: .8, variants: 2, build(S, rng, v) {
    const k = v ? 7 : 9;
    for (let i = 0; i < k; i++) {
      const a = i / k * TAU + rng.range(-.3, .3), d = rng.range(.05, .28), b = [Math.cos(a) * d, 0, Math.sin(a) * d];
      const h = rng.range(2.3, 3.0), lean = [Math.cos(a) * rng.range(.18, .32), Math.sin(a) * rng.range(.18, .32)];
      thanCong(S, b, lean, h, .04, .022, i & 1 ? COL.tre : COL.treD, { n: 3, sides: 4, sway: .5 });
      for (let j = 0; j < 6; j++) {   // chùm lá ở nửa trên của thân
        const t = .45 + j * .09, p = [b[0] + lean[0] * t * t * h, h * t, b[2] + lean[1] * t * t * h], aa = a + rng.range(-1.4, 1.4);
        laDai(S, p, Math.cos(aa), Math.sin(aa), rng.range(.45, .62), .19, .04, .3, j & 1 ? COL.treLa : COL.leafL, { n: 1, fold: 0, sway: 1.1 });
      }
    }
  } },
  // Mía: ruộng mía nhỏ: thân tím có đốt, lá dài mảnh vươn rồi rủ. Ch.2.
  mia: { h: 1.7, r: .85, variants: 1, build(S, rng) {
    for (let i = 0; i < 8; i++) {
      const x = rng.range(-.6, .6), z = rng.range(-.6, .6), h = rng.range(1.05, 1.4);
      const top = thanCong(S, [x, 0, z], [rng.range(-.06, .06), rng.range(-.06, .06)], h, .035, .03, i & 1 ? COL.mia : COL.miaD, { n: 3, ring: 1, sides: 4, sway: .3 });
      for (let j = 0; j < 5; j++) { const a = j * 1.3 + rng() * 1.2; laDai(S, [top[0], top[1] - j * .1, top[2]], Math.cos(a), Math.sin(a), rng.range(.6, .8), .12, .35, .6, COL.miaLa, { n: 2, fold: .1, sway: 1 }); }
    }
  } },
  // Lúa (tuần 11 mục 2, cảnh Nghỉ chân Ch.1): mảng ruộng ~1×1 đơn vị, 4 khóm lúa, mỗi khóm 5 lá mảnh vươn rồi rủ, gốc ngập nước. Không che gì.
  lua: { h: 1.1, r: .6, variants: 2, flat: true, build(S, rng, v) {
    for (let i = 0; i < 4; i++) {
      const x = (i & 1 ? .25 : -.25) + rng.range(-.08, .08), z = (i & 2 ? .25 : -.25) + rng.range(-.08, .08);
      for (let j = 0; j < 5; j++) { const a = j * 1.26 + rng.range(-.5, .5) + i; laDai(S, [x, 0, z], Math.cos(a) * .35, Math.sin(a) * .35, rng.range(.3, .42), .08, rng.range(1.0, 1.25), .45, [COL.lua, COL.luaD, COL.luaV][(i + j + v) % 3], { n: 1, fold: 0, sway: 1.1, shape: t => 1 - t * .8 }); }
    }
  } },
  // Bèo: cụm lá tròn nổi, vài bông tím. Nằm trên mặt nước, không che gì.
  beo: { h: .1, r: .6, variants: 2, flat: true, build(S, rng, v) {
    const k = v ? 6 : 9;
    for (let i = 0; i < k; i++) {
      const x = rng.range(-.55, .55), z = rng.range(-.55, .55), r = rng.range(.12, .22);
      S.cyl(r, .03, x, .02, z, i % 3 ? COL.beo : COL.beoD, { n: 6, l: L_PLAIN, sway: .15 });
      if (rng() < .3) S.ico(.05, x, .09, z, COL.hoaBeo, { d: 0, l: L_PLAIN });
    }
  } },
  // Sen (tuần 9 mục 4): 3–4 lá tròn to nổi trên mặt nước, một bông sen hồng trên cuống (bông búp ở biến thể 1). Không che gì.
  sen: { h: .5, r: .7, variants: 2, flat: true, build(S, rng, v) {
    const k = v ? 3 : 4;
    for (let i = 0; i < k; i++) { const a = i / k * TAU + rng.range(-.4, .4), d = rng.range(.2, .5), r = rng.range(.2, .28); S.cyl(r, .025, Math.cos(a) * d, .02, Math.sin(a) * d, i & 1 ? COL.sen : COL.senD, { n: 8, l: L_PLAIN, sway: .1 }); }
    S.seg([0, 0, 0], [.04, .42, .02], .012, .01, COL.senD, { n: 3, l: L_PLAIN, sway: .3 });
    if (v) S.ico(.07, .04, .48, .02, COL.hoaSen, { d: 0, sc: [.8, 1.3, .8], l: L_PLAIN, sway: .3 });
    else for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; S.cone(.05, .11, .04 + Math.cos(a) * .05, .47, .02 + Math.sin(a) * .05, j & 1 ? COL.hoaSen : COL.hoaSenL, { n: 4, l: L_PLAIN, r: [Math.sin(a) * .5, 0, -Math.cos(a) * .5], sway: .3 }); }
  } },
  // Lau (tuần 9 mục 4): cụm lau sậy thân mảnh vàng úa, bông trắng ngà nghiêng theo gió. Thấp, không che quân.
  lau: { h: 1.0, r: .6, variants: 2, flat: true, build(S, rng, v) {
    const k = v ? 6 : 9;
    for (let i = 0; i < k; i++) {
      const x = rng.range(-.45, .45), z = rng.range(-.45, .45), h = rng.range(.6, .95), lean = [rng.range(-.12, .12), rng.range(-.12, .12)];
      const top = thanCong(S, [x, 0, z], lean, h, .014, .01, i & 1 ? COL.lau : COL.lauD, { n: 3, sides: 3, sway: .8 });
      if (rng() < .6) S.ico(.04, top[0], top[1] + .05, top[2], COL.bongLau, { d: 0, sc: [.6, 1.8, .6], l: L_PLAIN, sway: 1 });
    }
  } },
  // Cổ thụ: gốc to, rễ bạnh ra đất, cành lớn, tán thấp và rộng (không quá một ô để còn đọc được lối đi). Ch.3.
  co_thu: { h: 3.4, r: 1.0, variants: 2, build(S, rng, v) {
    S.seg([0, -.05, 0], [v ? .12 : -.1, 1.5, v ? -.05 : .08], .42, .26, COL.reCo, { n: 7, l: L_WOOD });
    const nr = 6; for (let i = 0; i < nr; i++) {   // rễ bạnh: dày ở gốc, mỏng dần ra đất
      const a = i / nr * TAU + rng.range(-.25, .25), l = rng.range(.65, .9);
      S.seg([Math.cos(a) * .2, .55, Math.sin(a) * .2], [Math.cos(a) * l, .02, Math.sin(a) * l], .16, .05, i & 1 ? COL.reCo : COL.reCoD, { n: 4, l: L_WOOD });
    }
    const top = [v ? .12 : -.1, 1.5, v ? -.05 : .08], nb = 4;
    for (let i = 0; i < nb; i++) {
      const a = i / nb * TAU + rng.range(-.3, .3), e = [top[0] + Math.cos(a) * .6, top[1] + rng.range(.35, .6), top[2] + Math.sin(a) * .6];
      S.seg(top, e, .14, .07, COL.reCo, { n: 5, l: L_WOOD });
      S.ico(rng.range(.48, .6), e[0] + Math.cos(a) * .12, e[1] + .38, e[2] + Math.sin(a) * .12, i & 1 ? COL.coThu : COL.coThuL, { d: 1, sc: [1.15, .7, 1.15], l: L_PLAIN, sway: .25 });
    }
    S.ico(.7, top[0], top[1] + 1.2, top[2], COL.coThu, { d: 1, sc: [1.1, .72, 1.1], l: L_PLAIN, sway: .3 });
    S.ico(.4, top[0] + .2, top[1] + 1.6, top[2] - .1, COL.coThuL, { d: 0, sc: [1.1, .7, 1.1], l: L_PLAIN, sway: .35 });
  } },
};

const DECO = { SQ_Y: .3, SQ_XZ: .78, RATE: 9 };   // khi che: cao còn 30%, tán còn 78%; tốc độ hạ/dựng (1/s)

// Chọn chỗ đặt khóm theo decor của map (tất định theo rng của bàn cờ). Trả về [{ kind, v, x, y, z, ry, s, tx, ty }].
function decoSpots(S, rng, groundY) {
  const d = S.decor || {}, out = [];
  const pick = w => { let sum = 0; for (const k in w) sum += w[k]; let r = rng() * sum; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; };
  for (const t of S.tiles) {
    const c = groundY(t);
    if (t.c === 'F' && d.forest) {
      const kind = pick(d.forest), K = CAY[kind], two = (kind === 'chuoi' || kind === 'mia') && rng() < .35;
      for (let i = 0; i < (two ? 2 : 1); i++) out.push({ kind, v: rng.int(0, K.variants - 1), x: c.x + rng.range(-.3, .3) + (two ? (i ? .4 : -.4) : 0), y: c.y, z: c.z + rng.range(-.3, .3), ry: rng() * TAU, s: rng.range(.85, 1.1), tx: t.x, ty: t.y });
    } else if (t.c === 'S' && d.swamp) {   // đầm lầy (tuần 9 mục 4)
      for (const kind in d.swamp) if (rng() < d.swamp[kind]) out.push({ kind, v: rng.int(0, CAY[kind].variants - 1), x: c.x + rng.range(-.35, .35), y: c.y, z: c.z + rng.range(-.35, .35), ry: rng() * TAU, s: rng.range(.8, 1.15), tx: t.x, ty: t.y });
    } else if ((t.c === '~' || t.c === 'W') && d.water) {
      for (const kind in d.water) if (rng() < d.water[kind]) out.push({ kind, v: rng.int(0, CAY[kind].variants - 1), x: c.x + rng.range(-.35, .35), y: c.y, z: c.z + rng.range(-.35, .35), ry: rng() * TAU, s: rng.range(.8, 1.15), tx: t.x, ty: t.y });
    }
  }
  return out;
}

// Dựng InstancedMesh cho mỗi (loại, biến thể) có mặt trên map. Hình mỗi loại tất định theo tên (không đổi theo map).
function buildDeco(S, rng, groundY, given) {   // given: danh sách chỗ đặt có sẵn (cảnh Nghỉ chân, 59-nghi)
  const spots = given || decoSpots(S, rng, groundY), group = new THREE.Group(), meshes = {}, items = [];
  for (const sp of spots) (meshes[sp.kind + sp.v] = meshes[sp.kind + sp.v] || []).push(sp);
  const keep = soupRng;
  for (const key in meshes) {
    const list = meshes[key], kind = list[0].kind, K = CAY[kind];
    soupRng = makeRng(key.length * 7919 + list[0].v * 31 + kind.charCodeAt(0));
    const Sp = new Soup(); K.build(Sp, makeRng(kind.charCodeAt(0) * 131 + list[0].v * 17 + 3), list[0].v);
    const m = new THREE.InstancedMesh(Sp.build(), MAT.deco, list.length);
    m.castShadow = !K.flat; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    list.forEach((sp, i) => {
      const it = { m, i, sp, h: K.h * sp.s, r: K.r * sp.s, k: 1, occ: !K.flat };
      m.setColorAt(i, _decoC.setRGB(1, 1, 1).multiplyScalar(.9 + .2 * rng())); decoPose(it); items.push(it);
    });
    m.instanceColor.needsUpdate = true; group.add(m);
  }
  soupRng = keep;
  return { group, items, n: items.length, meshes: Object.keys(meshes).length };
}
const _decoC = new THREE.Color(), _decoM = new THREE.Matrix4(), _decoQ = new THREE.Quaternion(), _decoP = new THREE.Vector3(), _decoS = new THREE.Vector3(), _decoUp = new THREE.Vector3(0, 1, 0);
function decoPose(it) {
  const sp = it.sp, k = it.k, sxz = sp.s * lerp(DECO.SQ_XZ, 1, (k - DECO.SQ_Y) / (1 - DECO.SQ_Y));
  _decoM.compose(_decoP.set(sp.x, sp.y, sp.z), _decoQ.setFromAxisAngle(_decoUp, sp.ry), _decoS.set(sxz, sp.s * k, sxz));
  it.m.setMatrixAt(it.i, _decoM);
}

// Kiểm che (thuần, test được trong Node): hộp màn hình của cây { x0, x1, y0, y1, z } (NDC, z = độ sâu gốc cây)
// che điểm p { x, y, z } khi p nằm trong hộp và gốc cây gần camera hơn p.
function decoHides(box, p) { return p.x >= box.x0 && p.x <= box.x1 && p.y >= box.y0 && p.y <= box.y1 && box.z < p.z - 1e-4; }

// Mỗi khung: điểm cần thấy = thân + chân của mọi quân còn sống, ô đang chọn. Cây che điểm nào thì hạ thấp dần, hết che thì dựng lại.
const _dv = new THREE.Vector3(), _dr = new THREE.Vector3();
function updateDeco(D, dt, pts) {
  if (!D || !D.items.length) return;
  const cam = R.cam; cam.updateMatrixWorld(); _dr.setFromMatrixColumn(cam.matrixWorld, 0);
  const P = pts.map(q => { _dv.set(q[0], q[1], q[2]).project(cam); return { x: _dv.x, y: _dv.y, z: _dv.z }; });
  const step = 1 - Math.exp(-dt * DECO.RATE), dirty = new Set();
  for (const it of D.items) {
    let hide = false;
    if (it.occ && P.length) {
      const sp = it.sp; _dv.set(sp.x, sp.y, sp.z).project(cam); const bx = _dv.x, by = _dv.y, bz = _dv.z;
      _dv.set(sp.x, sp.y + it.h, sp.z).project(cam); const tx = _dv.x, ty = _dv.y;
      _dv.set(sp.x + _dr.x * it.r, sp.y + it.h, sp.z + _dr.z * it.r).project(cam); const rw = Math.abs(_dv.x - tx);
      const box = { x0: Math.min(bx, tx) - rw, x1: Math.max(bx, tx) + rw, y0: Math.min(by, ty), y1: Math.max(by, ty), z: bz };
      for (const p of P) if (decoHides(box, p)) { hide = true; break; }
    }
    const goal = hide ? DECO.SQ_Y : 1;
    if (Math.abs(it.k - goal) > .002) { it.k += (goal - it.k) * step; if (Math.abs(it.k - goal) < .01) it.k = goal; decoPose(it); dirty.add(it.m); }
  }
  for (const m of dirty) m.instanceMatrix.needsUpdate = true;
}
