
const R = {
  renderer: null, scene: null, cam: null, canvas: null,
  dw: 2, dh: 2, iw: 2, ih: 2, maxIH: 620, maxPix: 690000, quality: 1, cssW: 2, cssH: 2, safe: [0, 0, 0, 0], lite: 0, opt: !HASH.noopt,
  viewH: 27, fitW: 45, fitTall: 33, shiftY: 0, px: 0.04,
  sub: new THREE.Vector2(), ditherOfs: new THREE.Vector2(),
  focusZ: 60, fade: 0, exposure: 1.0,
  rt: {}, mats: {}, fsScene: null, fsCam: null, fsMesh: null,
  NL: 12, lightPos: [], lightCol: [],
};

const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const GLSL_BAYER = `
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a){ return bayer4(0.5 * a) * 0.25 + bayer2(a); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
`;

function fsMat(frag, uniforms) {
  return new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
}

function initRenderer() {
  const canvas = R.canvas = document.getElementById('gl');
  const r = R.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  r.setPixelRatio(1);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NoToneMapping;
  r.setClearColor(new THREE.Color(0.0035, 0.005, 0.011), 1);
  r.info.autoReset = false;
  R.scene = new THREE.Scene();
  R.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 220);
  R.scene.add(R.cam);
  for (let i = 0; i < R.NL; i++) { R.lightPos.push(new THREE.Vector3()); R.lightCol.push(new THREE.Vector3()); }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  R.fsScene = new THREE.Scene(); R.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  R.fsMesh = new THREE.Mesh(g, null); R.fsMesh.frustumCulled = false; R.fsScene.add(R.fsMesh);

  const M = R.mats;
  // Sương ma theo ô (tuần 8 mục 4, 59-suong), cuối shader atmo: độ dày mỗi ô (tFog, lọc tuyến tính) × sợi nhiễu cuộn theo gió, mỏng dần ở vách
  // dưới mép map; màu sương = uFogCol + 0,3 × uMistAmb (theo bảng màu). Đèn trong sương (uFogL xyz + w, uFogC màu; quầng tắt nhanh q²):
  // w > 0 đèn thật — làm sương ánh màu và rọi ấm lên chỗ đã tan; w < 0 đèn giả Ma trơi — chỉ làm sương tự sáng (xanh lục), sương vẫn dày.
  // uFogCol.w = 0: chương không sương, bỏ qua.
  // Nền trời chỉ hiện ngoài bàn cờ, nơi không có chiều sâu của hình học.
  M.atmo = fsMat(`
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform mat4 uInvVP; uniform vec3 uCamDir; uniform vec2 uPx; uniform float uTime;
uniform vec3 uLightPos[${R.NL}]; uniform vec3 uLightCol[${R.NL}];
uniform vec3 uMistAmb; uniform vec4 uMist; uniform vec4 uHorizon;
uniform vec3 uAO;
uniform vec2 uDither; uniform vec2 uWind;
uniform sampler2D tFog; uniform vec4 uFogMap; uniform vec4 uFogCol; uniform vec4 uFogL[6]; uniform vec3 uFogC[6];
uniform vec4 uHole[12]; uniform float uHoleN;
${GLSL_BAYER}
vec3 wpos(vec2 uv, float d){ vec4 p = uInvVP * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec3 col = texture2D(tColor, vUv).rgb;
  float d = texture2D(tDepth, vUv).x;
  if (d < 0.9999) {
    vec3 P = wpos(vUv, d);
    float dr = texture2D(tDepth, vUv + vec2(uPx.x, 0.0)).x, dl = texture2D(tDepth, vUv - vec2(uPx.x, 0.0)).x;
    float du = texture2D(tDepth, vUv + vec2(0.0, uPx.y)).x, dd = texture2D(tDepth, vUv - vec2(0.0, uPx.y)).x;
    vec3 ddx = abs(dr - d) < abs(d - dl) ? wpos(vUv + vec2(uPx.x, 0.0), dr) - P : P - wpos(vUv - vec2(uPx.x, 0.0), dl);
    vec3 ddy = abs(du - d) < abs(d - dd) ? wpos(vUv + vec2(0.0, uPx.y), du) - P : P - wpos(vUv - vec2(0.0, uPx.y), dd);
    vec3 N = normalize(cross(ddx, ddy)); if (dot(N, uCamDir) > 0.0) N = -N;
    float occ = 0.0, ang = bayer4(gl_FragCoord.xy + uDither) * 6.2831853;
    for (int i = 0; i < 10; i++) {
      float fi = (float(i) + 0.5) / 10.0, a = ang + float(i) * 2.39996;
      vec2 suv = vUv + vec2(cos(a), sin(a)) * uAO.y * sqrt(fi) * uPx;
      vec3 V = wpos(suv, texture2D(tDepth, suv).x) - P;
      float vv = dot(V, V);
      occ += max(0.0, dot(V, N) - 0.035) / (vv + 0.03) * step(vv, uAO.z);
    }
    float ao = clamp(1.0 - occ * uAO.x * 0.1, 0.0, 1.0);
    col *= ao;
    float n = vn(P.xz * 0.16 + uWind) * 0.65 + vn(P.xz * 0.47 - uWind * 1.7) * 0.35;
    float tau = min(uMist.z * exp(-(max(P.y, -1.0) - uMist.x) / uMist.y), 1.25) * smoothstep(0.34, 0.86, n) * smoothstep(-2.4, -1.1, P.y);
    // T13-11: lo suong quanh quan dang hien (uHole: xz, ban kinh, do giam), mem mep; ma co do giam nho hon nen giu suong day hon nguoi.
    float hole = 0.0;
    for (int i = 0; i < 12; i++) {
      if (float(i) >= uHoleN) break;
      vec2 dh = P.xz - uHole[i].xy; float hh = uHole[i].w * (1.0 - smoothstep(uHole[i].z * 0.3, uHole[i].z, length(dh)));
      hole = 1.0 - (1.0 - hole) * (1.0 - hh);
    }
    float f = (1.0 - exp(-tau)) * (1.0 - hole * 0.6);
    vec3 L = uMistAmb; vec3 Pm = P + vec3(0.0, 0.35, 0.0);
    for (int i = 0; i < ${R.NL}; i++) { vec3 dv = uLightPos[i] - Pm; L += uLightCol[i] / (dot(dv, dv) + 2.0); }
    col = mix(col, L * uMist.w, f);
    if (uFogCol.w > 0.5) {
      float fk = texture2D(tFog, (P.xz - uFogMap.xy) * uFogMap.zw).r;
      {
        float w2 = vn(P.xz * 0.55 - uWind * 2.3);
        float dens = clamp(fk * (0.7 + 0.42 * n + 0.28 * w2), 0.0, 1.0) * smoothstep(-2.4, -1.0, P.y) * (1.0 - hole);
        vec3 FL = (uFogCol.rgb + uMistAmb * 0.3) * (0.7 + 0.4 * w2);   // T13-11: fog base ~10% darker
        vec3 G = vec3(0.0);
        for (int i = 0; i < 6; i++) { vec3 dv = uFogL[i].xyz - P; float w = abs(uFogL[i].w), q = w / (dot(dv, dv) + w); vec3 c = uFogC[i] * q * q; FL += c; if (uFogL[i].w > 0.0) G += c; }
        col = mix(col + G * 0.7, FL, dens);
      }
    }
  } else if (uHorizon.w > 0.0) {
    vec2 q = (vUv - vec2(.33, .62)) * vec2(1.24, 1.6);
    float horizon = max(0.0, 1.0 - dot(q, q));
    col += uHorizon.rgb * horizon * horizon;
  }
  gl_FragColor = vec4(col, 1.0);
}`, {
    tColor: { value: null }, tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uCamDir: { value: new THREE.Vector3() }, uPx: { value: new THREE.Vector2() }, uTime: SH.uTime,
    uLightPos: { value: R.lightPos }, uLightCol: { value: R.lightCol }, uMistAmb: { value: new THREE.Vector3(0.05, 0.08, 0.14) }, uMist: { value: new THREE.Vector4(-0.3, 0.42, 0.75, 0.1) },
    uHorizon: { value: new THREE.Vector4() },
    uAO: { value: new THREE.Vector3(1.0, 18, 0.7) }, uDither: { value: R.ditherOfs }, uWind: { value: new THREE.Vector2() },
    tFog: { value: null }, uFogMap: { value: new THREE.Vector4(0, 0, 1, 1) }, uFogCol: { value: new THREE.Vector4(0, 0, 0, 0) },   // sương (59-suong)
    uFogL: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 1)) }, uFogC: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
    uHole: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uHoleN: { value: 0 },   // lo suong quanh quan (59-suong)
  });

  M.dof = fsMat(`
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uPx;
uniform vec4 uDof; uniform vec4 uNear;
uniform vec2 uDither;
${GLSL_BAYER}
float cocAt(float d){ float z = d - uDof.x; return z > 0.0 ? clamp((z - uDof.y) / uDof.z, 0.0, 1.0) * uDof.w : clamp((-z - uNear.x) / uNear.y, 0.0, 1.0) * uDof.w * uNear.z; }
void main(){
  float dc = texture2D(tDepth, vUv).x, cc = cocAt(dc);
  vec3 col = texture2D(tColor, vUv).rgb; float tot = 1.0;
  if (cc < uNear.w) {
    float near = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7853982; vec2 o = vec2(cos(a), sin(a)) * uPx * uDof.w * (mod(float(i), 2.0) < 0.5 ? 0.95 : 0.5);
      float sd = texture2D(tDepth, vUv + o).x; if (sd < dc) near = max(near, cocAt(sd));
    }
    if (near < 0.5) { gl_FragColor = vec4(col, 1.0); return; }
  }
  float rad = 0.75, ang = bayer4(gl_FragCoord.xy + uDither) * 6.2831853;
  for (int i = 0; i < 40; i++) {
    ang += 2.39996323;
    vec2 tc = vUv + vec2(cos(ang), sin(ang)) * uPx * rad;
    float sd = texture2D(tDepth, tc).x, sc = cocAt(sd);
    if (sd > dc) sc = clamp(sc, 0.0, cc * 2.0);
    float m = smoothstep(rad - 0.5, rad + 0.5, sc);
    col += mix(col / tot, texture2D(tColor, tc).rgb, m); tot += 1.0;
    rad += 1.35 / rad; if (rad > uDof.w) break;
  }
  gl_FragColor = vec4(col / tot, 1.0);
}`, { tColor: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uDof: { value: new THREE.Vector4(0.3, 0.02, 0.06, 9) }, uNear: { value: new THREE.Vector4(0.05, 0.04, 0.5, 0.25) }, uDither: { value: R.ditherOfs } });

  M.bright = fsMat(`
precision highp float; varying vec2 vUv; uniform sampler2D tColor; uniform vec2 uPx; uniform vec2 uThr;
void main(){
  vec3 c = texture2D(tColor, vUv + uPx * vec2(-0.5, -0.5)).rgb + texture2D(tColor, vUv + uPx * vec2(0.5, -0.5)).rgb + texture2D(tColor, vUv + uPx * vec2(-0.5, 0.5)).rgb + texture2D(tColor, vUv + uPx * vec2(0.5, 0.5)).rgb;
  c *= 0.25; float l = max(c.r, max(c.g, c.b));
  c *= smoothstep(uThr.x, uThr.x + uThr.y, l);
  gl_FragColor = vec4(min(c, vec3(24.0)), 1.0);
}`, { tColor: { value: null }, uPx: { value: new THREE.Vector2() }, uThr: { value: new THREE.Vector2(1.28, 1.7) } });   // T13-11: ngưỡng bloom nâng (1,1 → 1,28): chỉ quân ta, đèn, ô mục tiêu, đòn chí mạng mới nở sáng
  M.blur = fsMat(`
precision highp float; varying vec2 vUv; uniform sampler2D tColor; uniform vec2 uDir;
void main(){
  vec3 c = texture2D(tColor, vUv).rgb * 0.227027;
  c += (texture2D(tColor, vUv + uDir * 1.3846).rgb + texture2D(tColor, vUv - uDir * 1.3846).rgb) * 0.316216;
  c += (texture2D(tColor, vUv + uDir * 3.2308).rgb + texture2D(tColor, vUv - uDir * 3.2308).rgb) * 0.070270;
  gl_FragColor = vec4(c, 1.0);
}`, { tColor: { value: null }, uDir: { value: new THREE.Vector2() } });

  M.comp = fsMat(`
precision highp float; varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tBloomA; uniform sampler2D tBloomB;
uniform vec4 uGrade;
uniform vec3 uBloom;
uniform vec3 uLift; uniform vec2 uDither; uniform vec2 uRes; uniform float uFlash; uniform sampler2D tLut; uniform float uLutK;
uniform sampler2D tScene; uniform sampler2D tDepthS; uniform vec2 uPxO; uniform vec4 uOl; uniform vec3 uUP[24]; uniform vec3 uUC[24];
uniform vec4 uInk;
${GLSL_BAYER}
// Unit mask lives in scene alpha: unit materials write 0, everything else stays 1 (see 55-units, patchUnitMask).
float olM(vec2 o){ return 1.0 - step(0.3, texture2D(tScene, vUv + o).a); }
// T13-11: LUT mau 16x16x16 theo biome (dai 256x16, bake bang code o bakeLut). Lay mau noi suy giua hai lat xanh; tam texel de khong tran sang lat ke.
vec3 lutAt(vec3 c){
  c = clamp(c, 0.0, 1.0);
  float b = c.b * 15.0, s0 = floor(b), s1 = min(s0 + 1.0, 15.0), y = (c.g * 15.0 + 0.5) / 16.0;
  vec3 a = texture2D(tLut, vec2((s0 * 16.0 + c.r * 15.0 + 0.5) / 256.0, y)).rgb, d = texture2D(tLut, vec2((s1 * 16.0 + c.r * 15.0 + 0.5) / 256.0, y)).rgb;
  return mix(a, d, b - s0);
}
// Thử nét mực (thử nghiệm, chỉ Ch.8 — chapters.json view.ink; #ink=0 tắt, #ink=1 bật ở cảnh khác): tô giấy theo độ sáng + viền mực hai độ dày.
// Viền dày = bước nhảy chiều sâu (bóng dáng vật, quân, mép bàn cờ) đo cách 2 px; viền mảnh = mép độ sáng trong ảnh (Sobel 1 px). Không file ảnh nào.
// uInk: x = bật, y = giữ màu gốc (0–1), z = độ đậm viền, w = ngưỡng mép sáng.
float inkD(vec2 o){ return texture2D(tDepthS, vUv + o).x; }
float inkL(vec2 o){ return dot(texture2D(tColor, vUv + o).rgb, vec3(0.2126, 0.7152, 0.0722)); }
vec3 inkPaper(vec3 c){
  vec2 ox = vec2(uPxO.x, 0.0), oy = vec2(0.0, uPxO.y);
  float d0 = inkD(vec2(0.0));
  vec3 paper = vec3(0.925, 0.885, 0.80), ink = vec3(0.12, 0.10, 0.09);
  if (d0 > 0.9999) return paper * (0.97 + 0.03 * hash12(floor(vUv / uPxO * 0.5)));   // ngoài bàn cờ: giấy
  // viền dày: chiều sâu nhảy ở khoảng 2 px
  float dd = max(max(abs(inkD(2.0 * ox) - d0), abs(inkD(-2.0 * ox) - d0)), max(abs(inkD(2.0 * oy) - d0), abs(inkD(-2.0 * oy) - d0)));
  float thick = smoothstep(0.25 / 219.0, 0.9 / 219.0, dd);
  // viền mảnh: Sobel độ sáng 1 px
  float tl = inkL(-ox + oy), tc = inkL(oy), tr = inkL(ox + oy), ml = inkL(-ox), mr = inkL(ox), bl = inkL(-ox - oy), bc = inkL(-oy), br = inkL(ox - oy);
  float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl), gy = (tl + 2.0 * tc + tr) - (bl + 2.0 * bc + br);
  float thin = smoothstep(uInk.w, uInk.w * 2.5, sqrt(gx * gx + gy * gy)) * 0.55;
  // giấy: độ sáng → mực loang 5 nấc, tối nhất vẫn là xám mực chứ không đen
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float t = clamp(0.22 + 1.35 * l, 0.0, 1.0);
  float band = floor(t * 5.0) / 5.0; t = mix(band, t, 0.35);
  vec3 wash = mix(ink, paper, t);
  vec3 tint = c / max(l, 0.05) * wash;   // giữ sắc màu (đèn vàng, nước xanh) trên nền giấy
  vec3 o = mix(wash, clamp(tint, 0.0, 1.0), uInk.y);
  o *= 0.96 + 0.04 * hash12(floor(vUv / uPxO * 0.5));   // vân giấy nhẹ
  return mix(o, ink, max(thick, thin) * uInk.z);
}
vec3 filmic(vec3 x){ x = max(x, 0.0); return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main(){
  vec3 c = texture2D(tColor, vUv).rgb;
  c += texture2D(tBloomA, vUv).rgb * uBloom.x + texture2D(tBloomB, vUv).rgb * uBloom.y;
  // One-texel outline around units, at render resolution, from the mask + depth jumps. uOl: x = anchors, y = outer depth eps, z = inner depth step, w = inner darkening.
  if (uOl.x > 0.5) {
    vec2 ox = vec2(uPxO.x, 0.0), oy = vec2(0.0, uPxO.y);
    float mc = olM(vec2(0.0));
    vec4 mn = vec4(olM(ox), olM(-ox), olM(oy), olM(-oy));
    if (mc + mn.x + mn.y + mn.z + mn.w > 0.5) {
      float dc = texture2D(tDepthS, vUv).x;
      vec4 dn = vec4(texture2D(tDepthS, vUv + ox).x, texture2D(tDepthS, vUv - ox).x, texture2D(tDepthS, vUv + oy).x, texture2D(tDepthS, vUv - oy).x);
      if (mc < 0.5) {
        float ok = 0.0;
        for (int i = 0; i < 4; i++) ok = max(ok, mn[i] * step(dn[i] - uOl.y, dc));
        if (ok > 0.5) {
          vec2 pp = vUv / uPxO; float best = 1e9; vec3 oc = vec3(0.0);
          for (int i = 0; i < 24; i++) {
            if (float(i) >= uOl.x) break;
            vec2 dv = pp - uUP[i].xy; float sc = dot(dv, dv) / (uUP[i].z * uUP[i].z);
            if (sc < best) { best = sc; oc = uUC[i]; }
          }
          if (best < 6.25) c = oc;
        }
      } else {
        float inner = 0.0;
        for (int i = 0; i < 4; i++) inner = max(inner, mn[i] * step(uOl.z, dc - dn[i]));
        c *= 1.0 - inner * uOl.w;
      }
    }
  }
  c *= uGrade.x;
  vec2 q = (vUv - 0.5) * vec2(1.0, 0.92);
  float vig = smoothstep(0.9, 0.3, length(q) * 1.25);
  c *= mix(1.0 - uGrade.z, 1.0, vig);
  c = filmic(c);
  c = mix(c, vec3(1.0), uFlash * 0.32);   // T13-9: hit flash
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uGrade.y);
  c += uLift * (1.0 - smoothstep(0.0, 0.3, l)) * mix(0.55, 1.0, vig);
  c = pow(c, vec3(1.0 / 2.2));
  c = mix(c, lutAt(c), uLutK);
  if (uInk.x > 0.5) c = inkPaper(c);
  c *= uGrade.w;
  float b = bayer8(gl_FragCoord.xy + uDither);
  c = floor(c * uBloom.z + b) / uBloom.z;
  gl_FragColor = vec4(c, 1.0);
}`, {
    tColor: { value: null }, tBloomA: { value: null }, tBloomB: { value: null },
    uGrade: { value: new THREE.Vector4(1.0, 0.92, 0.55, 1.0) }, uBloom: { value: new THREE.Vector3(0.35, 0.5, 28) },
    uLift: { value: new THREE.Vector3(0.010, 0.016, 0.030) }, uDither: { value: R.ditherOfs }, uRes: { value: new THREE.Vector2() }, uFlash: { value: 0 }, tLut: { value: null }, uLutK: { value: 0 },
    tScene: { value: null }, tDepthS: { value: null }, uPxO: { value: new THREE.Vector2() }, uOl: { value: new THREE.Vector4(0, 0.35 / 219, 0.3 / 219, 0.5) },
    uUP: { value: Array.from({ length: 24 }, () => new THREE.Vector3(0, 0, 1)) }, uUC: { value: Array.from({ length: 24 }, () => new THREE.Vector3()) },
    uInk: { value: new THREE.Vector4(0, 0.45, 0.85, 0.18) },
  });

  M.up = fsMat(`
precision highp float; varying vec2 vUv;
uniform sampler2D tColor; uniform vec2 uTex; uniform vec2 uOut; uniform vec2 uSub; uniform float uGrain; uniform float uSeed;
${GLSL_BAYER}
void main(){
  vec2 texel = vUv * uTex + uSub, scale = max(uOut / uTex, vec2(1.0));
  vec2 tf = floor(texel), f = texel - tf, region = 0.5 - 0.5 / scale, cen = f - 0.5;
  vec2 off = (cen - clamp(cen, -region, region)) * scale + 0.5;
  vec3 c = texture2D(tColor, (tf + off) / uTex).rgb;
  float g = hash12(gl_FragCoord.xy + uSeed) - 0.5;
  c += g * uGrain * (0.35 + 0.65 * (1.0 - dot(c, vec3(0.333))));
  gl_FragColor = vec4(c, 1.0);
}`, { tColor: { value: null }, uTex: { value: new THREE.Vector2() }, uOut: { value: new THREE.Vector2() }, uSub: { value: R.sub }, uGrain: { value: 0.035 }, uSeed: { value: 0 } });
}

// ===== T13-11: LUT màu theo biome, tự sinh bằng code (không asset ngoài) =====
// p (mảng số, nội suy được khi đổi biome): [0-2] tông vào bóng tối · [3-5] tông vào vùng sáng · [6] tương phản (S-curve) · [7] vibrance ·
// [8..19] 3 điểm nhấn × [r, g, b, mạnh] — kéo các màu gần hướng đó về màu điểm nhấn ở cùng độ sáng (màu tranh dân gian, DESIGN.md GD-04).
// Tính trong không gian hiển thị (sau gamma), trước khi nhân độ mờ. LUT 16 × 16 × 16 xếp thành dải 256 × 16 (xanh lam chạy dọc theo x).
const LUT_N = 20;
function bakeLut(data, p) {
  const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b, cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  let o = 0;
  const acc = [8, 12, 16].filter(i => p[i + 3] > .001).map(i => { const l = lum(p[i], p[i + 1], p[i + 2]) || .001, r = p[i] - l, g = p[i + 1] - l, b = p[i + 2] - l; return { c: [p[i], p[i + 1], p[i + 2]], l, v: [r, g, b], n: Math.hypot(r, g, b) || 1, k: p[i + 3] }; });
  for (let y = 0; y < 16; y++) for (let sl = 0; sl < 16; sl++) for (let x = 0; x < 16; x++) {
    let r = x / 15, g = y / 15, b = sl / 15;
    const l0 = lum(r, g, b), con = p[6];
    if (con) { const sm = v => v * v * (3 - 2 * v); r += (sm(r) - r) * con; g += (sm(g) - g) * con; b += (sm(b) - b) * con; }
    const l = lum(r, g, b), ws = (1 - l) * (1 - l), wh = l * l;
    r += p[0] * ws + p[3] * wh; g += p[1] * ws + p[4] * wh; b += p[2] * ws + p[5] * wh;
    if (p[7]) { const chroma = Math.max(r, g, b) - Math.min(r, g, b), l1 = lum(r, g, b), kv = 1 + p[7] * (1 - Math.min(1, chroma * 2.2)); r = l1 + (r - l1) * kv; g = l1 + (g - l1) * kv; b = l1 + (b - l1) * kv; }
    if (acc.length) {
      const l2 = lum(r, g, b), cr = r - l2, cg = g - l2, cb = b - l2, cn = Math.hypot(cr, cg, cb), gate = cn < .02 ? 0 : Math.min(1, (cn - .02) / .1);
      for (const a of acc) {
        const cs = (cr * a.v[0] + cg * a.v[1] + cb * a.v[2]) / (cn * a.n + 1e-6), w = Math.pow(Math.max(cs, 0), 4) * gate * a.k * .55, sc = l2 / a.l;
        r += (a.c[0] * sc - r) * w; g += (a.c[1] * sc - g) * w; b += (a.c[2] * sc - b) * w;
      }
    }
    data[o++] = Math.round(cl(r) * 255); data[o++] = Math.round(cl(g) * 255); data[o++] = Math.round(cl(b) * 255); data[o++] = 255;
  }
}
R.lut = { tex: null, data: null, cur: new Array(LUT_N).fill(0), has: false };
R.bakeLut = bakeLut; R.lutN = LUT_N;   // cho test_trieu_mau
// Đặt thông số LUT (applyLook gọi mỗi khung); chỉ bake lại khi lệch > 0,002.
function setLut(p) {
  const L = R.lut;
  if (!L.tex) {
    L.data = new Uint8Array(256 * 16 * 4); const t = L.tex = new THREE.DataTexture(L.data, 256, 16, THREE.RGBAFormat);
    t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace;
    R.mats.comp.uniforms.tLut.value = t;
  }
  let d = 0; for (let i = 0; i < LUT_N; i++) d = Math.max(d, Math.abs((p[i] || 0) - L.cur[i]));
  if (L.has && d < .002) return;
  for (let i = 0; i < LUT_N; i++) L.cur[i] = p[i] || 0;
  bakeLut(L.data, L.cur); L.tex.needsUpdate = true; L.has = true;
}

function resizeRenderer() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const dw = Math.max(8, Math.floor(window.innerWidth * dpr)), dh = Math.max(8, Math.floor(window.innerHeight * dpr));
  R.dw = dw; R.dh = dh; R.dpr = dpr; R.cssW = dw / dpr; R.cssH = dh / dpr;
  { const el = document.getElementById('safe'), cs = el ? getComputedStyle(el) : null, v = k => cs ? Math.round((parseFloat(cs[k]) || 0) * dpr) : 0; R.safe = [v('paddingLeft'), v('paddingTop'), v('paddingRight'), v('paddingBottom')]; }
  // Gán lại width / height là xoá trắng canvas (nháy màn): chỉ đổi khi cỡ thật sự khác.
  // Máy chậm: giảm cả lượt phóng ảnh cuối. HUD và tọa độ chạm vẫn theo DPR gốc.
  const scale = R.quality < .8 ? Math.min(1, (R.quality <= .55 ? 1.5 : 2) / dpr) : 1;
  const ow = Math.round(dw * scale), oh = Math.round(dh * scale);
  const cv = R.renderer.domElement; if (cv.width !== ow || cv.height !== oh) R.renderer.setSize(ow, oh, false);
  const texel = Math.max(2, Math.sqrt(dw * dh / R.maxPix), Math.min(dw, dh) / R.maxIH);
  let ih = Math.round(dh / texel * R.quality);
  ih = Math.max(ih, Math.min(dh, 240));
  let iw = Math.max(8, Math.round(dw * ih / dh));
  if (iw > 1500) { ih = Math.round(ih * 1500 / iw); iw = 1500; }
  const hud = document.getElementById('hud'); if (hud.width !== dw || hud.height !== dh) { hud.width = dw; hud.height = dh; }
  if (R.iw === iw && R.ih === ih && R.rt.scene) return;   // cỡ vẽ không đổi: giữ nguyên render target
  R.iw = iw; R.ih = ih;
  for (const k in R.rt) { R.rt[k].dispose(); if (R.rt[k].depthTexture) R.rt[k].depthTexture.dispose(); }
  const mk = (w, h, type, filter, depth) => {
    const t = new THREE.WebGLRenderTarget(w, h, { type, format: THREE.RGBAFormat, minFilter: filter, magFilter: filter, depthBuffer: !!depth, stencilBuffer: false, generateMipmaps: false });
    if (depth) { t.depthTexture = new THREE.DepthTexture(w, h); t.depthTexture.type = THREE.UnsignedIntType; }
    return t;
  };
  const HF = THREE.HalfFloatType, NE = THREE.NearestFilter, LI = THREE.LinearFilter;
  R.rt.scene = mk(iw, ih, HF, NE, true);
  R.rt.atmo = mk(iw, ih, HF, NE, false);
  R.rt.dof = mk(iw, ih, HF, LI, false);
  const bw = Math.max(4, iw >> 1), bh = Math.max(4, ih >> 1), cw = Math.max(2, iw >> 2), ch = Math.max(2, ih >> 2);
  R.rt.bA = mk(bw, bh, HF, LI, false); R.rt.bA2 = mk(bw, bh, HF, LI, false);
  R.rt.bB = mk(cw, ch, HF, LI, false); R.rt.bB2 = mk(cw, ch, HF, LI, false);
  R.rt.final = mk(iw, ih, THREE.UnsignedByteType, LI, false);
}

function fsPass(mat, target) {
  R.fsMesh.material = mat; R.renderer.setRenderTarget(target); R.renderer.render(R.fsScene, R.fsCam);
}

const _ivp = new THREE.Matrix4();
function renderFrame() {
  const r = R.renderer, M = R.mats, T = R.rt, cam = R.cam;
  r.info.reset();
  scheduleShadows(G.phase === 'crumble' || G.phase === 'rise');
  r.setRenderTarget(T.scene); r.render(R.scene, cam);
  const px = M.atmo.uniforms.uPx.value.set(1 / R.iw, 1 / R.ih);
  let u = M.atmo.uniforms;
  u.tColor.value = T.scene.texture; u.tDepth.value = T.scene.depthTexture;
  _ivp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); u.uInvVP.value.copy(_ivp);
  cam.getWorldDirection(u.uCamDir.value);
  u.uAO.value.y = 0.85 / R.px;
  u.uWind.value.set(SH.uTime.value * 0.05, SH.uTime.value * 0.021);
  fsPass(M.atmo, T.atmo);
  u = M.dof.uniforms; u.tColor.value = T.atmo.texture; u.tDepth.value = T.scene.depthTexture; u.uPx.value.copy(px);
  const zr = cam.far - cam.near;
  const dsc = R.dofScale || 1;
  u.uDof.value.set((R.focusZ - cam.near) / zr, 3.2 * dsc / zr, 11.5 * dsc / zr, HASH.nodof || R.lite ? 0.6 : Math.max(2, Math.min(R.ih, R.iw * 1.6) * 0.0145));
  const nd = R.dofD || 20;
  u.uNear.value.set(Math.max(4 * dsc, 0.55 * nd) / zr, Math.max(6, nd) / zr, 0.6, R.opt ? 0.25 : -1);
  fsPass(M.dof, T.dof);
  u = M.bright.uniforms; u.tColor.value = T.dof.texture; u.uPx.value.copy(px); fsPass(M.bright, T.bA);
  u = M.blur.uniforms;
  u.tColor.value = T.bA.texture; u.uDir.value.set(1 / T.bA.width, 0); fsPass(M.blur, T.bA2);
  u.tColor.value = T.bA2.texture; u.uDir.value.set(0, 1 / T.bA.height); fsPass(M.blur, T.bA);
  u.tColor.value = T.bA.texture; u.uDir.value.set(1 / T.bB.width, 0); fsPass(M.blur, T.bB2);
  u.tColor.value = T.bB2.texture; u.uDir.value.set(0, 1 / T.bB.height); fsPass(M.blur, T.bB);
  u.tColor.value = T.bB.texture; u.uDir.value.set(1.6 / T.bB.width, 0); fsPass(M.blur, T.bB2);
  u.tColor.value = T.bB2.texture; u.uDir.value.set(0, 1.6 / T.bB.height); fsPass(M.blur, T.bB);
  u = M.comp.uniforms; u.tColor.value = T.dof.texture; u.tBloomA.value = T.bA.texture; u.tBloomB.value = T.bB.texture;
  u.uGrade.value.x = R.exposure; u.uGrade.value.w = R.fade; u.uRes.value.set(R.iw, R.ih); u.uFlash.value = R.flash || 0;
  u.uLutK.value = R.lite || HASH.nolut || !R.lut.has ? 0 : 1;   // T13-11: LUT theo biome, tắt ở đồ họa nhẹ và khi ?nolut (so trước / sau)
  // T13-25 (GA-01): viền nét quanh quân / quái; tắt ở đồ họa nhẹ và khi ?novien (55-units: outlineUnits)
  u.tScene.value = T.scene.texture; u.tDepthS.value = T.scene.depthTexture; u.uPxO.value.copy(px);
  u.uOl.value.x = R.lite || HASH.novien || typeof outlineUnits !== 'function' ? 0 : outlineUnits(u.uUP.value, u.uUC.value);
  u.uInk.value.x = HASH.ink === '0' ? 0 : HASH.ink === '1' ? 1 : (typeof chView === 'function' && G.map && !G.title && chView(G.map).ink ? 1 : 0);   // thử nét mực (chỉ Ch.8)
  fsPass(M.comp, T.final);
  u = M.up.uniforms; u.tColor.value = T.final.texture; u.uTex.value.set(R.iw, R.ih); u.uOut.value.set(R.canvas.width, R.canvas.height); u.uSeed.value = (SH.uTime.value * 60 % 1000) * 7.13;
  fsPass(M.up, null);
}
