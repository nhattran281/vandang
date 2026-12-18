// ===== Vân Đăng · Lớp tô ô: vùng đi được + đường đi =====
// Chỉ đọc trạng thái Play (36-play); dựng lại hình khi P.ver đổi.
// Màu:  ô dừng được = xanh lam đèn · ô chỉ đi qua (có quân ta / có rương khi quân bay) = tím nhạt
//       đường đi = vàng đèn lồng, ô đích sáng hơn.
//       ô địch đang xem đánh tới được = đỏ hồng · quân đánh được địch đó (chờ chọn) = vàng đậm
//       chọn mục tiêu: tầm đánh = đỏ nhạt · địch trong tầm = đỏ · mục tiêu đang xem dự báo = đỏ sáng
//       ô đích của chương (reach / area, tuần 5 mục 4) = vàng nhạt, luôn hiện
//       mục tiêu kỹ năng (tuần 6 mục 2): địch = đỏ · đồng minh = xanh lam · ô = vàng nhạt · ô đang xem = sáng
const OVL = {
  COL: { stop: [.24, .55, 1, .42], pass: [.66, .5, .9, .34], dest: [.45, .75, 1, .62], path: [1, .82, .45, .95],
    reach: [1, .3, .2, .2], mark: [1, .2, .12, .55], foe: [1, .28, .18, .55], aim: [1, .45, .3, .85], goal: [1, .78, .3, .38], reinf: [.75, .35, 1, .5], tide: [.3, .62, 1, .42], tideDeep: [.15, .35, 1, .62], douse: [.25, 1, .78, .34], douseTower: [.35, 1, .85, .7], reinfOff: [.6, .6, .6, .3], ally: [.3, .7, 1, .5], skillAim: [.55, .9, 1, .85], skillTile: [1, .9, .55, .3], threat: [1, .16, .3, .5], pick: [1, .85, .25, .8] },
  mesh: null, stripes: null, passMesh: null, ver: -1,
};

// Một dải texture dùng chung cho hai hướng, chiếu theo trục ô ở góc camera gốc.
function overlayStripes() {
  const canvas = document.createElement('canvas');
  canvas.width = 48; canvas.height = 1;
  const ctx = canvas.getContext('2d');
  for (const x of [8, 24, 40]) {
    ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fillRect(x - 4, 0, 8, 1);
    ctx.clearRect(x - 3, 0, 6, 1);
    ctx.fillStyle = 'rgba(0,0,0,.9)'; ctx.fillRect(x - 3, 0, 6, 1);
  }
  return new THREE.CanvasTexture(canvas);
}

function initOverlay() {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = shader => {
    if (!mat.map) return;
    // Chồng nét có độ đậm cố định lên màu nền đang thở, trong cùng lượt vẽ.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
      #include <color_fragment>
      vec4 stripe = texture2D(map, vMapUv);
      if (stripe.a > 0.0) {
        float base = diffuseColor.a * (1.0 - stripe.a);
        diffuseColor.a = base + stripe.a;
        diffuseColor.rgb = (diffuseColor.rgb * base + stripe.rgb * stripe.a) / diffuseColor.a;
      }
    `);
  };
  OVL.mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); OVL.mesh.renderOrder = 3; OVL.mesh.frustumCulled = false; OVL.mesh.visible = false;
  R.scene.add(OVL.mesh);
  const pass = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  OVL.passMesh = new THREE.Mesh(new THREE.BufferGeometry(), pass);
  OVL.passMesh.renderOrder = 3.5; // Nét qua ô nằm trên ô sáng, dưới vòng đế.
  OVL.passMesh.frustumCulled = false; OVL.passMesh.visible = false;
  R.scene.add(OVL.passMesh);
}

// Cao độ đặt lớp tô: trên mặt ô, nhưng không chìm dưới mặt nước.
function ovlY(S, x, y) { const t = Core.tile(S, x, y); const tt = S.tide && Core.tideAt ? Core.tideAt(S, x, y) : null; if (tt === 'nong' || tt === 'sau') return t.h * HS + (tt === 'sau' ? .4 : .14) + .06;   // trên mặt nước triều (57-trieu)
  return (t && '~WB'.includes(t.c) ? Math.max(standY(S, x, y), WATER_Y) : standY(S, x, y)) + .06; }

function buildOverlay(P) {
  const S = P.S, pos = [], col = [];
  const stripes = [];
  const quad = (a, b, c, d, rgba, axis, span = 1) => {
    if (axis !== undefined) stripes.push({ offset: pos.length / 3, axis, span });
    for (const p of [a, b, c, a, c, d]) { pos.push(p[0], p[1], p[2]); col.push(rgba[0], rgba[1], rgba[2], rgba[3]); }
  };
  const sq = (x, y, c, k) => { const w = tileWorld(S, x, y), yy = ovlY(S, x, y), h = TS / 2 * (k || .9); quad([w.x - h, yy, w.z - h], [w.x - h, yy, w.z + h], [w.x + h, yy, w.z + h], [w.x + h, yy, w.z - h], c); };
  const diamond = (x, y, z, h, rgba) => quad(
    [x, y, z - h], [x - h, y, z], [x, y, z + h], [x + h, y, z], rgba);
  const goalMark = (x, y) => {
    const w = tileWorld(S, x, y), y0 = ovlY(S, x, y) + .026;
    const outer = TS * .28, inner = TS * .19;
    const points = r => [[w.x, y0, w.z - r], [w.x - r, y0, w.z], [w.x, y0, w.z + r], [w.x + r, y0, w.z]];
    const a = points(outer), b = points(inner);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      quad(a[j], a[k], b[k], b[j], [1, .8, .32, .88]);
    }
  };
  // Vùng nguy hiểm chung nằm dưới lớp chọn quân; viền chỉ chạy quanh mép ngoài.
  if (P.danger) {
    const danger = Play.dangerCounts(P);
    const fill = [1, .13, .34, .28], edge = [1, .29, .49, .80], h = TS / 2, inset = TS * .055;
    for (const [i, count] of danger) {
      const x = i % S.w, y = (i / S.w) | 0, w = tileWorld(S, x, y), yy = ovlY(S, x, y) - .01;
      const rect = (a, b, c, d, rgba, axis) => quad(
        [w.x + a, yy, w.z + b], [w.x + a, yy, w.z + d],
        [w.x + c, yy, w.z + d], [w.x + c, yy, w.z + b], rgba, axis);
      rect(-h, -h, h, h, count === 1 ? fill : [1, .055, .12, count === 2 ? .45 : .60], 0);
      // Hai vạch ở mép ô: nhiều địch cùng đánh tới, vẫn nhận ra dưới lớp xanh.
      if (count > 1) {
        const mark = [1, .8, .55, .95];
        rect(-.27 * h, .55 * h, -.065 * h, .85 * h, mark);
        rect(.065 * h, .55 * h, .27 * h, .85 * h, mark);
      }
      if (!x || !danger.has(i - 1)) rect(-h, -h, -h + inset, h, edge);
      if (x === S.w - 1 || !danger.has(i + 1)) rect(h - inset, -h, h, h, edge);
      if (!y || !danger.has(i - S.w)) rect(-h, -h, h, -h + inset, edge);
      if (y === S.h - 1 || !danger.has(i + S.w)) rect(-h, h - inset, h, h, edge);
    }
  }
  if (P.mode === 'muctieu' && P.unit) {
    // Tầm đánh: của món đang xem khi đã chọn mục tiêu; chưa chọn thì gộp tầm mọi vũ khí dùng được trong túi.
    const u = P.unit, ws = P.foe && P.wpn ? [P.wpn] : Play.usableWeapons(u);
    const lo = Math.min(...ws.map(w => w.minRange)), hi = Math.max(...ws.map(w => w.maxRange));
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      const d = Math.abs(x - u.x) + Math.abs(y - u.y); if (d < lo || d > hi || !ws.some(w => d >= w.minRange && d <= w.maxRange)) continue;
      const o = Core.unitAt(S, x, y), foe = o && P.targets.includes(o);
      sq(x, y, foe ? (o === P.foe ? OVL.COL.aim : OVL.COL.foe) : OVL.COL.reach);
    }
  }
  // Kỹ năng (tuần 6 mục 2): ô mục tiêu hợp lệ — địch = đỏ, đồng minh = xanh lam, ô trống (kỹ năng nhắm ô) = vàng nhạt; ô đang xem = sáng.
  if (P.mode === 'muctieu_kn') for (const t of P.sTargets) {
    const aim = P.sAim && P.sAim.x === t.x && P.sAim.y === t.y, o = t.unit;
    sq(t.x, t.y, aim ? (o && o.side !== P.unit.side ? OVL.COL.aim : OVL.COL.skillAim) : o ? (o.side !== P.unit.side ? OVL.COL.foe : OVL.COL.ally) : OVL.COL.skillTile);
  }
  // Vật phẩm (tuần 9 mục 3): đồng minh dùng được = xanh lam · ô cắm đuốc = vàng nhạt · đang xem = sáng.
  if (P.mode === 'muctieu_vp') for (const t of P.iTargets) {
    const aim = P.iAim && P.iAim.x === t.x && P.iAim.y === t.y;
    sq(t.x, t.y, aim ? OVL.COL.skillAim : t.unit ? OVL.COL.ally : OVL.COL.skillTile);
  }
  // Viện binh sắp tới (tuần 8 mục 5): ô xuất hiện tô tím suốt lượt trước khi tới; đợt đang bị chặn (quân ta đứng miếu) tô xám.
  if (Core.reinforceDue && !P.over) for (const w of Core.reinforceDue(S)) for (const [x, y] of w.tiles) sq(x, y, w.blocked.length ? OVL.COL.reinfOff : OVL.COL.reinf, .8);
  // Nước triều lên ở đầu lượt ta kế (tuần 10 mục 3a): ô sắp ngập nông tô lam nhạt, ngập sâu (bị đẩy) tô lam đậm — suốt lượt ta.
  if (S.tide && Core.tidePlan && S.phase === 'ta' && !P.over) for (const c of Core.tidePlan(S)) sq(c.x, c.y, c.to === 'sau' ? OVL.COL.tideDeep : OVL.COL.tide, .8);
  // Sóng dập lửa (Ngư tinh, T13-5): tháp đang thắp dở trong tầm → tô ô quanh tháp bán kính r (xanh ngọc nhạt — khác lam của nước triều; tháp đậm hơn) suốt lượt địch
  // và lượt ta trước khi dập (Core.dousePlan: theo vị trí hiện tại của Ngư tinh). Không tô khi đang lặn lùi (dousePlan rỗng).
  if (S.towers && Core.dousePlan && !P.over) for (const t of douseTiles(S)) sq(t[0], t[1], t[2] ? OVL.COL.douseTower : OVL.COL.douse, .8);
  // Ô đích của chương: reach (tiles hoặc exits) / area (rect hoặc tiles). Vẽ nhỏ hơn để vùng đi được vẫn đọc rõ khi chồng lên.
  if (S.trial && Core.trialAction(P) === 'phai' && !P.over) {
    for (const [x,y] of S.trial.cfg.drain) sq(x,y,[1,.67,.1,.8],.86);
    for (const [x,y] of S.trial.cfg.flood) sq(x,y,[.05,.45,1,.78],.86);
  }
  if (S.flute && !P.over) {
    const source = Play.canFlute(P) ? P.unit : S.noise && S.noise.turn === S.turn ? S.noise : null;
    if (source) {
      const seen = Core.visionGrid(S, 'ta', P.data);
      for (const [i, d] of Core.soundField(S, source.x, source.y))
        if (!seen || seen[i]) sq(i % S.w, Math.floor(i / S.w), [.12, 1, .72, .64 - .24 * d / S.flute.range], .88);
    }
  }
  if (S.goal && !P.over) for (const c of S.goal.win) {
    if (c.type === 'reach' || (c.type === 'area' && !c.rect)) {
      for (const [x, y] of Core.goalTiles(S, c)) {
        sq(x, y, OVL.COL.goal, .62);
        if (c.type === 'reach') goalMark(x, y);
      }
    }
    if (c.type === 'area' && c.rect) for (let y = c.rect[1]; y <= c.rect[3]; y++) for (let x = c.rect[0]; x <= c.rect[2]; x++) sq(x, y, OVL.COL.goal, .62);
  }
  const R0 = P.mode === 'chon' ? P.R : P.mode === 'menu' && !P.anim && P.undo ? P.undo.R : null;   // menu còn Hoàn tác: vẫn tô ô để đổi chỗ
  if (R0) {
    const stops = new Set(R0.stops), h = TS / 2 * .9;
    for (const i of R0.cost.keys()) {
      const x = i % S.w, y = (i / S.w) | 0, w = tileWorld(S, x, y), yy = ovlY(S, x, y);
      const dest = P.target && P.target.x === x && P.target.y === y;
      const c = dest ? OVL.COL.dest : stops.has(i) ? OVL.COL.stop : OVL.COL.pass;
      quad([w.x - h, yy, w.z - h], [w.x - h, yy, w.z + h], [w.x + h, yy, w.z + h], [w.x + h, yy, w.z - h], c, c === OVL.COL.pass ? 2 : undefined, .9);
    }
  }
  if (R0 && P.path && P.path.length > 1) {
    const c = OVL.COL.path, r = TS * .11, pts = P.path.map(([x, y]) => { const w = tileWorld(S, x, y); return [w.x, ovlY(S, x, y) + .02, w.z]; });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), nx = -dz / L * r, nz = dx / L * r;
      // đoạn đường: dải phẳng; đi lên/xuống bậc thì nối theo hai cao độ
      quad([a[0] + nx, a[1], a[2] + nz], [b[0] + nx, b[1], b[2] + nz], [b[0] - nx, b[1], b[2] - nz], [a[0] - nx, a[1], a[2] - nz], c);
      quad([a[0] - r, a[1], a[2] - r], [a[0] - r, a[1], a[2] + r], [a[0] + r, a[1], a[2] + r], [a[0] + r, a[1], a[2] - r], c); // khớp nối
    }
    for (const [x, y, z] of pts.slice(1, -1)) {
      diamond(x, y + .014, z, TS * .13, [1, .96, .72, 1]);
    }
    // Ô đích vàng nổi trên cả vùng đe dọa và vùng đi.
    const [x, y, z] = pts[pts.length - 1], h = TS * .41, l0 = TS * .21, edge = TS * .055;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = x + sx * h, b = z + sz * h, c0 = a - sx * edge, d = b - sz * edge;
      quad([a,y,b], [a,y,b - sz*l0], [c0,y,b - sz*l0], [c0,y,b], c);
      quad([c0,y,b], [c0,y,d], [a - sx*l0,y,d], [a - sx*l0,y,b], c);
    }
    // Mũi tên ở ô đích
    const e = pts[pts.length - 1], p = pts[pts.length - 2], dx = e[0] - p[0], dz = e[2] - p[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, s = .55;
    const tip = [e[0] + ux * s, e[1], e[2] + uz * s], l = [e[0] - ux * s * .3 - uz * s, e[1], e[2] - uz * s * .3 + ux * s], rr = [e[0] - ux * s * .3 + uz * s, e[1], e[2] - uz * s * .3 - ux * s];
    for (const q of [tip, l, rr]) { pos.push(q[0], q[1], q[2]); col.push(c[0], c[1], c[2], c[3]); }
  }
  // Tầm một địch đang xem (đè lên vùng đi: ô nhỏ hơn, cao hơn một chút) + quân đang chờ chọn để đánh.
  for (const i of Play.threatTiles(P)) { const x = i % S.w, y = (i / S.w) | 0, w = tileWorld(S, x, y), yy = ovlY(S, x, y) + .015, h = TS / 2 * (R0 ? .55 : .86);
    quad([w.x - h, yy, w.z - h], [w.x - h, yy, w.z + h], [w.x + h, yy, w.z + h], [w.x + h, yy, w.z - h], OVL.COL.threat, 0, h * 2 / TS); }
  if (P.pick) for (const o of S.units) if (o.hp > 0 && P.pick.units.includes(o.uid)) sq(o.x, o.y, OVL.COL.pick, .98);
  for (const o of Play.markFoes(P)) sq(o.x, o.y, OVL.COL.mark, .98);   // dấu đỏ mục tiêu (đợt 2): địch quân đang chọn đánh tới được
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const mat = OVL.mesh.material;
  let dangerUV;
  const passUV = [], passPos = [];
  for (const { offset, axis, span } of stripes) {
    const start = pos[offset * 3 + axis];
    for (let i = offset; i < offset + 6; i++) {
      const j = i * 3, u = .5 - span / 2 + (pos[j + axis] - start) / TS;
      if (axis === 0) { dangerUV ||= new Float32Array(pos.length / 3 * 2); dangerUV[i * 2] = u; }
      else { passUV.push(u, .5); passPos.push(pos[j], pos[j + 1], pos[j + 2]); }
    }
  }
  if (stripes.length) OVL.stripes ||= overlayStripes();
  if (dangerUV) g.setAttribute('uv', new THREE.BufferAttribute(dangerUV, 2));
  const map = dangerUV ? OVL.stripes : null;
  if (mat.map !== map) { mat.map = map; mat.needsUpdate = true; }
  OVL.mesh.geometry.dispose(); OVL.mesh.geometry = g; OVL.mesh.visible = pos.length > 0;
  const pass = OVL.passMesh; pass.visible = passPos.length > 0;
  if (pass.visible) {
    pass.geometry.dispose(); pass.geometry = new THREE.BufferGeometry();
    if (!pass.material.map) { pass.material.map = OVL.stripes; pass.material.needsUpdate = true; }
    pass.geometry.setAttribute('position', new THREE.Float32BufferAttribute(passPos, 3));
    pass.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(passUV, 2));
  }
}

function updateOverlay(P, t) {
  if (!OVL.mesh) return;
  if (P.ver !== OVL.ver) { OVL.ver = P.ver; buildOverlay(P); }
  OVL.mesh.material.opacity = .85 + .15 * Math.sin(t * 3);
}

// Ô trong tầm Sóng dập lửa (T13-5): [[x, y, làTháp]] — hợp các vòng bán kính r quanh tháp trong Core.dousePlan(S). Chỉ đọc logic.
function douseTiles(S) {
  const plan = Core.dousePlan ? Core.dousePlan(S) : [], seen = new Set(), out = [];
  for (const p of plan) for (let dy = -p.r; dy <= p.r; dy++) for (let dx = -p.r; dx <= p.r; dx++) {
    const x = p.x + dx, y = p.y + dy, i = y * S.w + x;
    if (Math.abs(dx) + Math.abs(dy) > p.r || !Core.inside(S, x, y) || seen.has(i)) continue;
    seen.add(i); out.push([x, y, !dx && !dy]);
  }
  return out;
}
