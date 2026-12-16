// ===== Vân Đăng · Cảnh xa sau bàn cờ — Bến đò sương lúc bình minh (Ch.2, biome ben_do) =====
// Chỉ phần vẽ: không đọc/ghi logic, không dùng RNG của logic (rng riêng theo hạt cố định).
// Camera nhìn từ góc +x,+z nên mọi thứ đặt ở phía x < mép tây hoặc z < mép bắc của bàn cờ: luôn nằm SAU bàn cờ theo độ sâu
// → không bao giờ che ô, quân, ô sáng (HUD là DOM nằm trên canvas).
// 4 draw call: mặt sông xa (shader riêng, đục), bờ xa (bóng tre phẳng tan vào sương), dải sương (trong suốt), đồ vật mép bàn (MAT.world).
// Tắt hẳn khi R.lite (đồ hoạ nhẹ): không dựng; bật/tắt lúc chạy qua visible (updateCanhXa, gọi từ updateBiomeLook).
const CX = { g: null };

const CX_GLSL_N = `
float cxH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cxN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cxH(i), cxH(i + vec2(1, 0)), f.x), mix(cxH(i + vec2(0, 1)), cxH(i + vec2(1, 1)), f.x), f.y); }`;

// e = khoảng cách ra ngoài mép bàn cờ (phía sau); mặt sông: nông cát-lục sát bờ → lòng sông ô liu sẫm → bạc xa (bắt sáng trời)
function cxWaterMat(bx, bz) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: SH.uTime, uB: { value: new THREE.Vector2(bx, bz) } },
    vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: CX_GLSL_N + `
uniform float uTime; uniform vec2 uB; varying vec3 vW;
void main() {
  vec2 o = max(vec2(-uB.x - vW.x, -uB.y - vW.z), 0.0);
  if (o.x <= 0.15 && o.y <= 0.15) discard;   // bàn cờ và mọi chỗ phía trước: không vẽ
  float e = length(o), far = smoothstep(14.0, 70.0, e);
  float n = cxN(vW.xz * 0.35 + vec2(uTime * 0.04, 0.0));
  vec3 shal = vec3(0.115, 0.13, 0.095), chan = vec3(0.06, 0.068, 0.052), silv = vec3(0.205, 0.21, 0.225);
  vec3 c = mix(shal, chan, smoothstep(0.8, 7.0, e + (n - 0.5) * 2.0));
  c = mix(c, silv, far * (0.7 + 0.3 * n));
  c += vec3(0.05, 0.03, 0.025) * far * smoothstep(0.55, 0.9, cxN(vW.xz * vec2(0.05, 0.4) + 3.0));   // ánh hồng của trời chỗ nước lặng
  // dòng chảy chậm theo trục x: vệt mảnh, đứt quãng
  float ln = sin(vW.z * 2.1 + cxN(vec2(vW.x * 0.08 - uTime * 0.06, vW.z * 0.5)) * 5.0);
  c += vec3(0.022, 0.024, 0.026) * smoothstep(0.93, 1.0, ln) * smoothstep(0.3, 0.7, cxN(vW.xz * vec2(0.12, 0.6) - vec2(uTime * 0.1, 0.0))) * (1.0 - far);
  // bóng cầu tàu dưới nước, vỡ theo gợn
  vec2 j = vW.xz - vec2(-uB.x - 3.6, 5.0); float rip = cxN(vec2(vW.x * 0.8, vW.z * 5.0 - uTime * 0.5));
  float jet = (1.0 - smoothstep(3.0, 3.6, abs(j.x))) * (1.0 - smoothstep(0.3, 1.6, j.y)) * step(0.0, j.y) * step(0.4, rip);
  c *= 1.0 - 0.32 * jet;
  gl_FragColor = vec4(c, 1.0);
}`,
  });
}

// Bờ xa: dải bóng tre phẳng, chân tan vào sương (màu chân = màu sương ⇒ không thấy mép)
function cxBankMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: SH.uTime },
    vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: CX_GLSL_N + `
varying vec3 vW;
void main() {
  float k = smoothstep(0.4, 4.2, vW.y + (cxN(vW.xz * 0.3) - 0.5) * 1.2);
  float warm = smoothstep(-40.0, 20.0, vW.x - vW.z * 0.3);
  vec3 mist = mix(vec3(0.2, 0.215, 0.24), vec3(0.25, 0.225, 0.215), warm), hedge = vec3(0.115, 0.125, 0.135);
  gl_FragColor = vec4(mix(mist, hedge, k * 0.8), 1.0);
}`,
  });
}

// Sương là là mặt nước: dày ở 0,2–1,4, hết ở ~2,4; ấm ở phía nắng, xanh xám ở phía râm
function cxMistMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: SH.uTime },
    vertexShader: `attribute float aA; varying vec3 vW; varying float vA; void main() { vA = aA; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: CX_GLSL_N + `
uniform float uTime; varying vec3 vW; varying float vA;
void main() {
  float h = smoothstep(-0.2, 0.4, vW.y) * (1.0 - smoothstep(0.9, 2.4, vW.y));
  float n = cxN(vec2((vW.x + vW.z) * 0.12 + uTime * 0.05, vW.y * 0.8)) * 0.6 + cxN(vec2((vW.x - vW.z) * 0.31 - uTime * 0.03, vW.y * 1.7)) * 0.4;
  float warm = smoothstep(-30.0, 10.0, vW.x - vW.z * 0.3);
  vec3 c = mix(vec3(0.23, 0.25, 0.28), vec3(0.32, 0.28, 0.26), warm);
  gl_FragColor = vec4(c, h * smoothstep(0.25, 0.75, n) * vA);
}`,
  });
}

function buildCanhXa(B) {
  const S = B.S, hx = S.w * TS / 2, hz = S.h * TS / 2, rng = makeRng(2207), g = new THREE.Group(); g.name = 'canhXa';
  // 1) mặt sông xa: một tấm lớn ở cao độ nước, shader bỏ phần bàn cờ + phía trước
  const wg = new THREE.PlaneGeometry(220, 220, 1, 1); wg.rotateX(-HPI);
  const wm = new THREE.Mesh(wg, cxWaterMat(hx, hz)); wm.position.set(-hx - 60, WATER_Y - .01, -hz - 60); wm.renderOrder = -2; g.add(wm);
  // 2) bờ xa: hình chữ L (tây + bắc), răng cưa bụi tre thấp; hai hàng lệch độ sâu cho đỡ phẳng
  const P = [], idx = [];
  const strip = (x0, z0, x1, z1, base, amp) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / .7), i0 = P.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), clump = .5 + .5 * Math.sin(t * L * .23 + rng.range(0, .6));
      const top = base + amp * (.35 + .65 * clump) * (.75 + .25 * rng()) + (i & 1 ? .35 * clump : 0);
      P.push(x, -.4, z, x, top, z);
      if (i) { const a = i0 + (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
  };
  const W = -hx - 34, N = -hz - 30;
  strip(W, hz + 20, W, N, 1.6, 3.2); strip(W, N, hx + 30, N, 1.6, 3.2);
  strip(W - 7, hz + 26, W - 7, N - 7, 2.4, 4.2); strip(W - 7, N - 7, hx + 40, N - 7, 2.4, 4.2);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setIndex(idx);
  const bm = new THREE.Mesh(bg, cxBankMat()); bm.material.side = THREE.DoubleSide; bm.renderOrder = -1; g.add(bm);
  // 3) dải sương: các tấm đứng nối nhau dọc bờ xa và giữa dòng, phía sau bàn cờ
  const MP = [], MA = [], MI = [];
  const band = (x0, z0, x1, z1, a) => { const i0 = MP.length / 3; MP.push(x0, -.2, z0, x1, -.2, z1, x0, 2.6, z0, x1, 2.6, z1); MA.push(a, a, a, a); MI.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); };
  band(W + 2, hz + 20, W + 2, N + 2, .9); band(W + 2, N + 2, hx + 30, N + 2, .9);
  band(-hx - 16, hz + 10, -hx - 16, -hz - 14, .55); band(-hx - 16, -hz - 14, hx + 20, -hz - 14, .55);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(MP, 3)); mg.setAttribute('aA', new THREE.Float32BufferAttribute(MA, 1)); mg.setIndex(MI);
  const mm = new THREE.Mesh(mg, cxMistMat()); mm.material.side = THREE.DoubleSide; mm.renderOrder = 1; g.add(mm);
  // 4) đồ vật mép tây (ngoài bàn cờ, cạnh bờ nam): cầu tàu gỗ lim xám bạc, đò đáy bằng buộc thừng xơ dừa, đó/lờ tre xếp chồng; bãi lau giữa sông
  const L = new Soup(), wy = WATER_Y, x0 = -hx, jz = 5.0;
  const lim = C(0x8a8a84), limD = C(0x5e5e58), reu = C(0x3e4a30), van = C(0x7a7268), coir = C(0x8a6e48), tre = C(0x9a8c5c), treD = C(0x6e6440);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {   // cọc: rêu ở ngấn nước
    const px = x0 - .6 - i * 1.55, pz = jz + s * .62, h = 1.05 + rng.range(-.06, .08);
    L.cyl(.1, h, px, wy - .25 + h / 2, pz, lim, { n: 6, l: L_WOOD }); L.cyl(.112, .22, px, wy + .02, pz, reu, { n: 6, l: L_PLAIN });
  }
  for (let i = 0; i < 11; i++) L.box(.42, .06, 1.5, x0 - .35 - i * .5, wy + .74, jz + rng.range(-.03, .03), i & 1 ? van : mulC(van, .9), { l: L_WOOD, r: [0, rng.range(-.03, .03), 0] });
  for (const s of [-1, 1]) L.box(5.7, .1, .12, x0 - 2.9, wy + .66, jz + s * .64, limD, { l: L_WOOD });
  // đò đáy bằng, mạn thấp, buộc vào cọc cuối
  const fx = x0 - 3.9, fz = jz + 1.55, fy = wy + .12;
  L.box(3.4, .12, 1.15, fx, fy, fz, C(0x4e463a), { l: L_WOOD });
  for (const s of [-1, 1]) L.box(3.5, .3, .08, fx, fy + .18, fz + s * .56, C(0x5c5244), { l: L_WOOD });
  for (const s of [-1, 1]) L.box(.08, .3, 1.15, fx + s * 1.72, fy + .2, fz, C(0x5c5244), { l: L_WOOD, r: [0, 0, s * .35] });
  L.box(.4, .05, 1.0, fx - .6, fy + .22, fz, C(0x6a5e4c), { l: L_WOOD }); L.box(.4, .05, 1.0, fx + .8, fy + .22, fz, C(0x6a5e4c), { l: L_WOOD });
  L.seg([fx + 1.75, fy + .3, fz - .3], [x0 - .6 - 1.55 * 2, wy + .55, jz + .62], .022, .022, coir, { n: 4 });
  L.seg([fx - 1.75, fy + .3, fz - .3], [x0 - .6 - 1.55 * 3, wy + .45, jz + .62], .022, .022, coir, { n: 4 });
  L.cyl(.025, 2.2, fx - .9, fy + 1.1, fz + .25, treD, { n: 4, l: L_WOOD, r: [.5, 0, .15] });   // sào tre gác chéo
  // đó/lờ tre xếp ở đầu cầu tàu (sát bờ)
  for (const [ax, ay, az, rz] of [[-.9, .0, 4.6, 0], [-.9, .0, 5.35, .2], [-.9, .3, 5.0, -.1], [-1.55, .0, 4.7, HPI * .9]]) {
    const px = x0 + ax, py = wy + .9 + ay;
    L.cyl(.17, .62, px, py + .17, az, tre, { n: 7, l: L_THATCH, rt: .55, r: [HPI, 0, rz] });
    L.cyl(.12, .06, px, py + .17, az + .33, treD, { n: 7, l: L_THATCH, r: [HPI, 0, rz] });
  }
  // bãi lau sậy giữa sông, phía tây bắc
  const sx = -hx - 13, sz = -hz + 7;
  L.sph(1, sx, wy - .32, sz, C(0x6e6858), { sc: [2.6, .45, 6.5], l: L_PLAIN, w: 10, h: 4 });
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, TAU), r = Math.sqrt(rng()), px = sx + Math.cos(a) * r * 2.1, pz = sz + Math.sin(a) * r * 5.6, h = rng.range(.8, 1.5) * (1 - r * .4);
    const lx = rng.range(-.15, .15), lz = rng.range(-.1, .1);
    L.seg([px, wy, pz], [px + lx, wy + h, pz + lz], .025, .008, i % 3 ? C(0x7a7650) : C(0x8a845a), { n: 3, l: L_PLAIN, sway: .5 });
    if (i % 2) L.cone(.05, .28, px + lx * 1.05, wy + h + .1, pz + lz * 1.05, C(0xc0b8a4), { n: 4, l: L_PLAIN, sway: .7 });
  }
  const pm = new THREE.Mesh(L.build(), MAT.world); pm.receiveShadow = true; g.add(pm);
  return g;
}

// Gọi từ setBiomeLook (29-biome): dựng một lần cho mỗi bàn cờ Ch.2
function ensureCanhXa(B) {
  if (B.canhXa !== undefined || !B.S || B.S.id !== 'ben_do' || !B.bio || B.bio.key !== 'ben_do') return;
  B.canhXa = null; if (R.lite) return;
  B.canhXa = buildCanhXa(B); B.group.add(B.canhXa); CX.g = B.canhXa;
}
function updateCanhXa() { if (CX.g) CX.g.visible = !R.lite; }
