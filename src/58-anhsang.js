// ===== Vân Đăng · Ánh sáng & hiệu ứng môi trường (tuần 7 mục 5, GDD 1, 1.1 luật "sống", 7, 9.1) =====
// Chỉ là phần vẽ: đọc trạng thái map / quân, không ghi gì vào logic (34–39), không gọi RNG của logic.
// Mọi chuyển động chạy theo đồng hồ của vòng lặp game (SH.uTime = G.t, 90-main) → record.js khớp từng khung.
//
// 1) Đèn lồng của Đăng: lửa xanh vẽ bằng shader riêng (loại 8 trong lô sprite cộng màu của 40-fx → không thêm draw call),
//    độ chập chờn denFlick(t) dùng chung cho ngọn lửa, đèn điểm và quầng sáng trên đất; quân đã đi thì đèn dịu xuống.
// 2) Đom đóm của Linh (look.fireflies, luôn bay quanh — chốt 02/12): vài đốm THREE.Points, quỹ đạo + nhấp nháy tính trong
//    vertex shader theo uTime; màu VÀNG ẤM để không lẫn với đốm ma trơi XANH LỤC của nhóm ma (55-units). 1 draw call cho mọi đom đóm.
// 3) Nước theo độ sâu (Ch.1, Ch.2): bản đồ độ sâu / bờ 4 texel mỗi ô (DataTexture) dựng từ lớp địa hình + cầu + thuyền;
//    shader nước (10-gfx) tô nước nông sáng/trong hơn, nước sâu tối hơn, vệt bọt ở mép bờ và quanh cột cầu / thuyền.
//    Bật theo bảng màu (biome.depth); map không khai báo thì giữ nước cũ.
// Ý tưởng (không chép mã) từ 1391819/interactive-low-poly-environment (MIT): lửa trại bằng nhiễu cuộn lên, đom đóm Points nhấp nháy
// theo sin, màu nước theo độ sâu + bọt ở chỗ giao. Ở đây nước đục (không có pass độ sâu) nên độ sâu lấy từ lớp địa hình của map.

// ----- 1) Đèn lồng -----
// Độ chập chờn 0,78–1,08 theo đồng hồ game (tất định), dùng chung cho lửa, đèn điểm, quầng sáng.
function denFlick(t, seed) { return .93 + .09 * n1(t * 7.3 + seed, seed) + .05 * n1(t * 17.9 + seed * 2, seed + 1) + .02 * Math.sin(t * 2.1 + seed); }
const DEN = { done: .45, doneFlame: .55 };   // hệ số khi quân đã đi: đèn điểm / quầng sáng, độ cao ngọn lửa

// ----- 2) Đom đóm (Points) -----
const DOMDOM = { cap: 24, mesh: null, own: null, seedA: null, col: [1.0, .74, .26] };   // vàng ấm (ma trơi: xanh lục 0x7fffd0)
const DD_VERT = `
attribute vec4 aSeed; attribute vec4 aOwn; uniform float uTime; uniform float uPx; varying float vB;
void main(){
  float ph = aSeed.x, sp = aSeed.y, sc = aSeed.w, t = uTime;
  float r = (0.75 + 0.25 * sin(t * 0.37 + ph)) * sc;
  vec3 p = aOwn.xyz + vec3(cos(t * sp + ph) * r, (1.05 + 0.45 * sin(t * 0.9 + ph * 1.3)) * sc, sin(t * sp * 0.83 + ph * 1.7) * r);
  float b = max(0.0, sin(t * (1.6 + 0.35 * aSeed.z) + ph * 2.7));
  vB = (0.22 + 0.78 * b * b * b) * aOwn.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_PointSize = aOwn.w > 0.0 ? max(5.0, uPx * (0.5 + 0.3 * vB)) : 0.0;   // ~0.5-0.8 world units incl. halo, at least 5 px on the full-map view
}`;
const DD_FRAG = `
precision highp float; varying float vB; uniform vec3 uCol;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard;
  float core = 1.0 - smoothstep(0.0, 0.34, r), halo = pow(max(0.0, 1.0 - r), 2.2) * 0.55;
  gl_FragColor = vec4(uCol * (core * 3.2 + halo) * vB, 1.0);
}`;
function domDomInit() {
  if (DOMDOM.mesh) return DOMDOM.mesh;
  const N = DOMDOM.cap, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  DOMDOM.seedA = new THREE.BufferAttribute(new Float32Array(N * 4), 4); DOMDOM.own = new THREE.BufferAttribute(new Float32Array(N * 4), 4);
  DOMDOM.seedA.setUsage(THREE.DynamicDrawUsage); DOMDOM.own.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aSeed', DOMDOM.seedA); g.setAttribute('aOwn', DOMDOM.own);
  const m = new THREE.ShaderMaterial({
    vertexShader: DD_VERT, fragmentShader: DD_FRAG, uniforms: { uTime: SH.uTime, uPx: { value: 20 }, uCol: { value: new THREE.Vector3().fromArray(DOMDOM.col) } },
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
  });
  const p = DOMDOM.mesh = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; p.visible = false; R.scene.add(p);
  return p;
}
// Gọi mỗi bước từ quanSang (57-skillfx): gán đốm cho các quân có look.fireflies. k: độ sáng (quân đã đi: dịu).
const DD_LIST = [];
function domDomBegin() { DD_LIST.length = 0; }
function domDomAdd(v, n, k) { DD_LIST.push([v, n, k]); }
function domDomEnd() {
  if (!DD_LIST.length && !DOMDOM.mesh) return;
  const P = domDomInit(), S = DOMDOM.seedA.array, O = DOMDOM.own.array; let i = 0;
  for (const [v, n, k] of DD_LIST) for (let j = 0; j < n && i < DOMDOM.cap; j++, i++) {
    S[i * 4] = v.seed * 3.1 + j * 2.399; S[i * 4 + 1] = .5 + .13 * (j % 3); S[i * 4 + 2] = j % 4; S[i * 4 + 3] = (v.look.scale || 1);
    O[i * 4] = v.x; O[i * 4 + 1] = v.y; O[i * 4 + 2] = v.z; O[i * 4 + 3] = k;
  }
  for (let j = i; j < DOMDOM.cap; j++) O[j * 4 + 3] = 0;
  DOMDOM.seedA.needsUpdate = DOMDOM.own.needsUpdate = true; P.geometry.setDrawRange(0, i); P.visible = i > 0;
  // Số điểm ảnh (khung vẽ trong) của một đơn vị thế giới, camera trực giao.
  P.material.uniforms.uPx.value = R.cam.projectionMatrix.elements[5] * (R.ih || 800) / 2;
}

// ----- 3) Nước theo độ sâu -----
const WD = { per: 4 };   // texel mỗi cạnh ô
// Dữ liệu thuần (chạy được trong Node, tools/test_anhsang.js): mảng RGBA w*per × h*per.
// R = độ sâu (đất 0 · nước nông '~' 0,3 · nước sâu 'W' / dưới cầu 'B' 1), đã làm mềm để nước sát bờ nông dần;
// G = bờ / vật cản (đất, cột cầu, thân thuyền = 1), làm mềm → dải 0–1 ở mép nước, shader vẽ bọt ở dải này.
function waterDepthData(S) {
  const K = WD.per, W = S.w * K, H = S.h * K, dep = new Float32Array(W * H), sh = new Float32Array(W * H);
  const DEP = { '~': .3, W: 1, B: 1 };
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
    const c = Core.tile(S, x, y).c, d = DEP[c] === undefined ? 0 : DEP[c], s = DEP[c] === undefined ? 1 : 0;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const p = (y * K + j) * W + x * K + i; dep[p] = d; sh[p] = s; }
  }
  // toạ độ thế giới → texel (tileWorld: tâm ô x ở (x - (w-1)/2)·TS; một ô = TS = 2 đơn vị)
  const put = (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H) sh[j * W + i] = Math.max(sh[j * W + i], v); };
  const mark = (wx, wz, v, r = 0) => { const i = Math.floor((wx / 2 + S.w / 2) * K), j = Math.floor((wz / 2 + S.h / 2) * K); for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) put(i + di, j + dj, di || dj ? v * .7 : v); };
  const ctr = (x, y) => [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2];
  for (const t of S.tiles) if (t.c === 'B') { const [cx, cz] = ctr(t.x, t.y); for (const sx of [-.8, .8]) for (const sz of [-.8, 0, .8]) mark(cx + sx, cz + sz, 1, 1); }   // cột cầu (35-board)
  for (const [bx, by] of (S.decor && S.decor.boats) || []) { const [cx, cz] = ctr(bx, by); for (let dz = -1.05; dz <= 1.06; dz += .35) for (const dx of [-.4, 0, .4]) mark(cx + dx, cz + dz, 1); }   // thân thuyền
  const blur = (a, n) => { const b = new Float32Array(a.length); for (let k = 0; k < n; k++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = Math.min(W - 1, Math.max(0, x + dx)), yy = Math.min(H - 1, Math.max(0, y + dy)); s += a[yy * W + xx]; c++; } b[y * W + x] = s / c; }
    a.set(b); } return a; };
  blur(dep, 3); blur(sh, 1);
  const out = new Uint8Array(W * H * 4);
  for (let p = 0; p < W * H; p++) { out[p * 4] = Math.round(dep[p] * 255); out[p * 4 + 1] = Math.round(Math.min(1, sh[p]) * 255); out[p * 4 + 2] = 0; out[p * 4 + 3] = 255; }
  return { data: out, W, H };
}
function buildWaterDepth(S) {
  if (!S.tiles.some(t => '~WB'.includes(t.c))) return null;
  const d = waterDepthData(S), tex = new THREE.DataTexture(d.data, d.W, d.H, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.generateMipmaps = false; tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true;
  return { tex, map: [-S.w * TS / 2, -S.h * TS / 2, 1 / (S.w * TS), 1 / (S.h * TS)] };
}
// Gọi khi kích hoạt bàn cờ + khi đổi bảng màu (35-board, 29-biome).
function applyWaterDepth(B) {
  const wd = B && B.wdepth, dp = B && B.bio && B.bio.depth;
  if (SH.uWDTex.value && (!wd || SH.uWDTex.value !== wd.tex)) SH.uWDTex.value.dispose();
  if (!wd || !dp) { SH.uWD.value.set(0, 0, 0, 0); SH.uWDTex.value = wd ? wd.tex : null; return; }
  SH.uWDTex.value = wd.tex; SH.uWDMap.value.fromArray(wd.map);
  SH.uWD.value.fromArray(dp.k); SH.uWatS.value.fromArray(dp.shal); SH.uFoamC.value.fromArray(dp.foam);
}
