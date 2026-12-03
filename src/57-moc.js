// ===== Vân Đăng · Hình ảnh rễ Mộc tinh, vách đá, đất nâng, xác (tuần 10 mục 1, GDD 1.1 luật "sống", 2.8, 8, 9.2 Ch.6) — CHỈ phần vẽ =====
// Đọc S.roots / S.walls / S.raised / Core.corpsesOf (35-moc), không ghi gì vào logic, không gọi RNG; chuyển động theo đồng hồ game t.
// Bốn InstancedMesh dùng vật liệu cây cối (MAT.deco, 30-cay): rễ · đá (vách + đá lở) · khối đất nâng · xác — chỉ dựng khi map có thứ đó,
// gắn vào nhóm bàn cờ (G.B.group) nên đổi map là mất theo. Ô rễ sắp lan (Core.rootPlan) + quân bị rễ quấn + xác dậy: sprite của 40-fx.
//   · Rễ mới mọc: vươn dần từ đất trong 0,6 s; rễ héo / bị chặt: tắt ngay (logic đã xoá).
//   · Ô rễ sắp lan (lượt ta): vệt tím mờ nhấp nháy trên đất — người chơi thấy trước chỗ rễ tới.
//   · Quân đang Trói: vòng rễ quấn quanh chân (nét của 40-fx).
//   · Xác (corpses + quân Người địch đã ngã, khi map có Miêu quỷ): hình người nằm trong vải liệm; xác vừa dậy: khói tím ma bốc lên 1,2 s.
const MOC = { B: null, meshes: null, born: new Map(), seen: new Map(), cap: { root: 64, rock: 24, earth: 16, xac: 24 } };
const _mocM = new THREE.Matrix4(), _mocQ = new THREE.Quaternion(), _mocP = new THREE.Vector3(), _mocS = new THREE.Vector3(), _mocUp = new THREE.Vector3(0, 1, 0), _mocC = new THREE.Color();

function mocBuild() {
  const keep = soupRng; soupRng = makeRng(6061);
  const mk = (cap, f, shadow) => { const S = new Soup(); f(S, makeRng(cap * 13 + 7)); const m = new THREE.InstancedMesh(S.build(), MAT.deco, cap); m.count = 0; m.castShadow = !!shadow; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < cap; i++) m.setColorAt(i, _mocC.setRGB(1, 1, 1)); return m; };
  const vo = C(0x7a5a3a), voD = C(0x5a4028), tim = C(0x9a5ad0);
  const M = {
    // Rễ: 3 rễ cong vồng ngang ô, đầu nhọn cắm đất, vài đốm tím ma dọc rễ
    root: mk(MOC.cap.root, (S, rng) => {
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI + rng.range(-.3, .3), c = Math.cos(a), s = Math.sin(a), l = rng.range(.75, .95), hh = rng.range(.12, .22);
        S.seg([-c * l, -.02, -s * l], [-c * .2, hh, -s * .2], .08, .11, i & 1 ? vo : voD, { n: 5, l: L_WOOD }); S.seg([-c * .2, hh, -s * .2], [c * l, -.02, s * l], .11, .04, i & 1 ? voD : vo, { n: 5, l: L_WOOD });
        for (const f of [.35, .7]) S.ico(.04, -c * l * (1 - f) + c * .2 * f - c * .2, hh * f + .06, -s * l * (1 - f), tim, { d: 0, jit: 0, emis: 1.2 }); }
    }, true),
    // Đá: đống đá xám rêu (vách) — đá lở dùng cùng hình, thấp và nâu hơn (màu + tỉ lệ theo instance)
    rock: mk(MOC.cap.rock, (S, rng) => {
      S.rock(.62, 0, .5, 0, C(0xb4b2a8), { sq: 1 }); S.rock(.42, .38, .22, .28, C(0xa09e94)); S.rock(.38, -.4, .2, -.22, C(0x96948a)); S.rock(.36, .08, 1.1, -.08, C(0xbab8ae), { sq: 1 }); S.rock(.3, -.2, .25, .4, C(0x8c8a80));
      S.ico(.16, -.2, .95, .15, C(0x4f6e34), { d: 0, sc: [1.4, .4, 1.2] });
    }, true),
    // Khối đất nâng: hộp đất cao 1 bậc, mặt trên cỏ
    earth: mk(MOC.cap.earth, S => { S.box(TS * .98, HS, TS * .98, 0, -HS / 2, 0, C(0x9a7448), { l: L_DIRT }); S.box(TS * .98, .06, TS * .98, 0, -.03, 0, C(0x7aa048), { l: L_DIRT, jit: .02 }); for (const s2 of [-1, 1]) S.rock(.18, s2 * .6, -HS * .5, TS * .49, C(0x8a8478)); }, true),
    // Xác: người nằm trong vải liệm sẫm, đầu quấn khăn
    xac: mk(MOC.cap.xac, S => {
      S.ico(.2, 0, .12, 0, C(0x7a7262), { d: 1, sc: [.9, .45, 2.2], l: L_CLOTH }); S.ico(.12, 0, .13, .5, C(0x6a6252), { d: 1, sc: [1, .8, 1.1], l: L_CLOTH });
      for (const z of [-.25, .05, .3]) S.box(.4, .04, .05, 0, .17, z, C(0x4a4436), { jit: 0 });
    }, true),
  };
  soupRng = keep;
  return M;
}

function mocPut(m, i, x, y, z, ry, sx, sy, sz, r, g, b) {
  _mocM.compose(_mocP.set(x, y, z), _mocQ.setFromAxisAngle(_mocUp, ry), _mocS.set(sx, sy, sz)); m.setMatrixAt(i, _mocM);
  m.setColorAt(i, _mocC.setRGB(r, g, b));
}

function mocFX(S, P, t, A, SG) {
  if (typeof G === 'undefined' || !G.B) return;
  const corpses = S.units.some(u => Core.traitOf(u, 'goi_xac')) ? Core.corpsesOf(S) : [];
  const any = S.roots || S.walls || S.raised || corpses.length || S.units.some(u => Core.traitOf(u, 're_lan'));
  if (!any && !MOC.meshes) return;
  if (MOC.B !== G.B) {   // map mới: dựng lại (nhóm cũ đi theo bàn cờ cũ)
    MOC.B = G.B; MOC.born.clear(); MOC.seen.clear(); MOC.meshes = mocBuild();
    for (const k in MOC.meshes) G.B.group.add(MOC.meshes[k]);
    MOC.raisedN = -1;
  }
  const M = MOC.meshes, key = (x, y) => y * S.w + x;
  // Rễ: vươn từ đất trong 0,6 s kể từ lúc thấy lần đầu
  const live = new Set(); let n = 0;
  for (const [x, y] of S.roots || []) {
    if (n >= MOC.cap.root) break;
    const k = key(x, y); live.add(k); if (!MOC.born.has(k)) MOC.born.set(k, t);
    const g = Math.min(1, (t - MOC.born.get(k)) / .6), e = 1 - (1 - g) * (1 - g), p = tileWorld(S, x, y), sd = x * 3.1 + y * 7.3;
    mocPut(M.root, n++, p.x, standY(S, x, y), p.z, sd % TAU, e, e * (1 + .04 * Math.sin(t * 1.3 + sd)), e, 1, 1, 1);
    A.push(p.x, standY(S, x, y) + .04, p.z, TS * 1.35 * e, TS * 1.35 * e, 0, 0, .32, .14, .42, .55, 2, 0, 0, 1);   // đất quanh rễ ánh tím: ô rễ đọc được từ xa
  }
  for (const k of [...MOC.born.keys()]) if (!live.has(k)) MOC.born.delete(k);
  M.root.count = n; M.root.instanceMatrix.needsUpdate = true; if (M.root.instanceColor) M.root.instanceColor.needsUpdate = true;
  // Vách / đá lở
  n = 0;
  for (const w of S.walls || []) {
    if (n >= MOC.cap.rock) break;
    const p = tileWorld(S, w.x, w.y), da = w.kind === 'da', sk = 'w' + key(w.x, w.y) + ':' + w.until; if (!MOC.seen.has(sk)) MOC.seen.set(sk, t);
    const age = t - MOC.seen.get(sk), g = Math.min(1, age / .4), last = (S.turn >= w.until - 1 ? .9 : 1) * (1 - (1 - g) * (1 - g)), y0 = standY(S, w.x, w.y);
    if (age < .8) { const k = 1 - age / .8; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = .5 + age * 1.4; A.push(p.x + Math.cos(a) * r, y0 + .15 + age * .5, p.z + Math.sin(a) * r, .7, .7, 0, 0, .55 * k, .48 * k, .36 * k, .8 * k, 2, 0, 0, 0); } }   // bụi đá khi dựng / lở
    mocPut(M.rock, n++, p.x, y0, p.z, (w.x * 1.7 + w.y) % TAU, 1.15 * last, (da ? .8 : 1.6) * last, 1.15 * last, da ? .82 : 1, da ? .7 : 1, da ? .55 : 1);
  }
  M.rock.count = n; M.rock.instanceMatrix.needsUpdate = true; if (M.rock.instanceColor) M.rock.instanceColor.needsUpdate = true;
  // Đất nâng: khối đất mỗi bậc nâng thêm (từ cao độ cũ tới mới); đổi số ô nâng → bỏ bộ nhớ đệm chạm ô (90-main pickTile)
  n = 0;
  for (const [x, y, was] of S.raised || []) {
    if (n >= MOC.cap.earth) break;
    const p = tileWorld(S, x, y), sk = 'e' + n + ':' + key(x, y); if (!MOC.seen.has(sk)) MOC.seen.set(sk, t);
    const age = t - MOC.seen.get(sk), g = Math.min(1, age / .5);   // đất trồi lên trong 0,5 s + bụi
    if (age < .8) { const k = 1 - age / .8; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = TS * .55 + age; A.push(p.x + Math.cos(a) * r, was * HS + .2 + age * .6, p.z + Math.sin(a) * r, .8, .8, 0, 0, .6 * k, .48 * k, .3 * k, .8 * k, 2, 0, 0, 0); } }
    mocPut(M.earth, n++, p.x, (was + g) * HS, p.z, 0, 1, Math.max(.02, g), 1, 1, 1, 1);
  }
  M.earth.count = n; M.earth.instanceMatrix.needsUpdate = true; if (M.earth.instanceColor) M.earth.instanceColor.needsUpdate = true;
  if (MOC.raisedN !== n) { MOC.raisedN = n; delete S._pickLv; }
  // Xác: quân vừa ngã chờ 1 s (hình ngã mờ dần ở 55-units) rồi mới nằm xuống
  n = 0;
  for (const c of corpses) {
    if (n >= MOC.cap.xac) break;
    const sk = c.uid != null ? 'u' + c.uid : 'c' + key(c.x, c.y); if (!MOC.seen.has(sk)) MOC.seen.set(sk, c.uid != null ? t + 1 : t - 9);
    if (t < MOC.seen.get(sk) || (typeof fogSeesTile === 'function' && !fogSeesTile(c.x, c.y))) continue;
    const p = tileWorld(S, c.x, c.y), sd = c.x * 2.3 + c.y * 5.9;
    mocPut(M.xac, n++, p.x + Math.sin(sd) * .2, standY(S, c.x, c.y), p.z + Math.cos(sd) * .2, sd % TAU, 1.5, 1.5, 1.5, 1, 1, 1);
    A.push(p.x, standY(S, c.x, c.y) + .05, p.z, TS * .9, TS * .9, 0, 0, .25, .12, .35, .35 + .1 * Math.sin(t * 1.5 + sd), 2, 0, 0, 1);   // quầng tím ma mờ dưới xác
  }
  M.xac.count = n; M.xac.instanceMatrix.needsUpdate = true; if (M.xac.instanceColor) M.xac.instanceColor.needsUpdate = true;
  // Ô rễ sắp lan (chỉ lượt ta, khi rảnh tay): vệt tím mờ nhấp nháy
  if (S.phase === 'ta' && S.roots && P && !P.battle) for (const [x, y] of Core.rootPlan(S, DATA)) {
    const p = tileWorld(S, x, y), k = .55 + .25 * Math.sin(t * 3 + x + y);
    A.push(p.x, standY(S, x, y) + .05, p.z, TS * 1.4, TS * 1.4, 0, 0, .5 * k, .18 * k, .7 * k, .8, 2, 0, 0, 1);
  }
  // Quân đang Trói: vòng rễ quấn quanh chân
  for (const v of UNITS.views) {
    const u = v.u; if (u.hp <= 0 || !Core.hasStatus(u, 'troi') || (typeof fogShow === 'function' && !fogShow(u))) continue;
    const sc = (v.look.scale || 1), N = 10;
    for (let r = 0; r < 2; r++) for (let j = 0; j < N; j++) {
      const a0 = j / N * TAU + r * 1.3 + t * .3, a1 = (j + 1) / N * TAU + r * 1.3 + t * .3, rr = (.38 - r * .06) * sc, y = v.y + (.12 + r * .2 + .05 * Math.sin(j)) * sc;
      SG.push(v.x + Math.cos(a0) * rr, y + j * .012, v.z + Math.sin(a0) * rr, .05, v.x + Math.cos(a1) * rr, y + (j + 1) * .012, v.z + Math.sin(a1) * rr, .05, .7, .45, .9, .55);
    }
  }
  // Xác vừa dậy: khói tím ma bốc lên 1,2 s tại chỗ quân mới
  for (const v of UNITS.views) {
    const u = v.u; if (!u.risen || u.hp <= 0) continue;
    const sk = 'r' + u.uid; if (!MOC.seen.has(sk)) MOC.seen.set(sk, t);
    const age = t - MOC.seen.get(sk); if (age > 1.2) continue;
    const k = 1 - age / 1.2;
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + age * 2, r = .3 + age * .5; A.push(v.x + Math.cos(a) * r, v.y + .2 + age * 1.6 + i * .08, v.z + Math.sin(a) * r, .9 * k + .3, .9 * k + .3, 0, 0, .55, .3, .85, .7 * k, 2, 0, 0, 0); }
    A.push(v.x, v.y + .08, v.z, TS * 1.6 * (1 - k * .5), TS * 1.6 * (1 - k * .5), 0, 0, .6, .3, .9, k, 4, 0, 1 - k, 1);
  }
}
