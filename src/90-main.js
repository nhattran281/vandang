// Camera: giữ nguyên từ Cinderwatch (MIT), chỉ thay updateCamera cho bàn cờ.
const CAM = { yaw: PI / 4, elev: 38 * PI / 180, dist: 90, x: 0, y: 0, z: 0, zoom: 1, fx: 0, fz: 0, sx: 0, sz: 0, man: false, mx: 0, mz: 0, mzoom: 1, base: 27, aspect: 1.6, za: null, yawOff: 0, yawTo: 0, twist: false };   // yawOff / yawTo: xoay camera quanh bàn cờ (tuần 12), cộng vào góc mặc định
const _cr = new THREE.Vector3(), _cu = new THREE.Vector3(), _cd = new THREE.Vector3(), _ct = new THREE.Vector3();
function applyCamera() {
  const cam = R.cam, e = CAM.elev, sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw);
  _cd.set(Math.cos(e) * sy, Math.sin(e), Math.cos(e) * cy); _cr.set(cy, 0, -sy); _cu.set(-Math.sin(e) * sy, Math.cos(e), -Math.sin(e) * cy);
  const aspect = R.dw / R.dh, base = Math.max(R.viewH, lerp(R.fitTall, R.fitW, smooth(.62, 1.15, aspect)) / aspect), vh = base / CAM.zoom / (CAM.punch || 1);
  CAM.base = base; CAM.aspect = aspect;
  R.px = vh / R.ih; R.viewW = vh * aspect; R.dofScale = base / R.viewH / CAM.zoom;
  _ct.set(CAM.x, CAM.y, CAM.z).addScaledVector(_cr, FX.shakeX).addScaledVector(_cu, FX.shakeY - R.shiftY + (R.hudTop || 0) / R.dh * vh * .5);
  const u = _ct.dot(_cr), v = _ct.dot(_cu), us = Math.round(u / R.px) * R.px, vs = Math.round(v / R.px) * R.px;
  R.sub.set((u - us) / R.px, (v - vs) / R.px);
  R.ditherOfs.set(((Math.round(us / R.px) % 8) + 8) % 8, ((Math.round(vs / R.px) % 8) + 8) % 8);
  _ct.addScaledVector(_cr, us - u).addScaledVector(_cu, vs - v);
  cam.left = -vh * aspect / 2; cam.right = vh * aspect / 2; cam.top = vh / 2; cam.bottom = -vh / 2; cam.near = 1; cam.far = 210;
  if (CAM.kp > 1 && G.kill) { const k = Math.min(1, (CAM.kp - 1) / (KILL_ZOOM - 1)) * .6; _ct.x += (G.kill.x - _ct.x) * k; _ct.z += (G.kill.z - _ct.z) * k; }   // khoảnh khắc hạ gục: tâm nhích về chỗ ngã
  if (CAM.hk > 0) { const k = Math.min(1, CAM.hk) * .6; _ct.x += (CAM.hx - _ct.x) * k; _ct.z += (CAM.hz - _ct.z) * k; }   // T13-9: zoom chốt hạ, tâm nhích về giữa hai bên
  cam.position.copy(_ct).addScaledVector(_cd, CAM.dist); cam.up.set(0, 1, 0); cam.lookAt(_ct);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  R.focusZ = CAM.dist;
  R.dofD = (BH - _ct.x) * _cd.x - _ct.y * _cd.y + (BH - _ct.z) * _cd.z;
}
// Màn thấp (C1, 09/12; cao < HUD.SHORT_H CSS px, iPhone ngang trong Safari ~280 pt): camera tự căn để thấy đủ quân ta + vùng chơi quanh họ (2 ô mỗi phía) + hai bên đang giao tranh,
// trong khung trừ chỗ HUD (thanh trên, cột nút phải / vòng nút, bảng quân dưới). Trả { x, z, zoom } (zoom 1–2,2) hoặc null khi cả bàn cờ đã vừa (đội rải rộng) → camera mặc định.
// Chỉ phần vẽ: không đụng logic / RNG.
function camFrame() {
  // 16/12: màn ngang thường (cao ≥ SHORT_H) cũng tự căn quanh đội ta để quân không còn ~20 px; chỉ zoom gần (≥ 1), không lùi xa hơn mặc định.
  const P = G.play, S = G.map; if (!P || !S || !R.cssH || (!S.flute && !S.trial && R.dw < R.dh)) return null;
  const tall = !S.flute && !S.trial && R.cssH >= HUD.SHORT_H;
  // Hộp bao (ô) của quân ta còn sống + hai bên đang giao tranh + ô đích 'reach' (thuyền Ch.1), không cấp phát mảng mỗi khung.
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0;
  const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; n++; };
  for (const u of S.units) if (u.side === 'ta' && u.hp > 0 && Core.inside(S, u.x, u.y)) add(u.x, u.y);
  const bv = Anim.battle(P); if (bv) for (const u of [bv.a, bv.d]) if (u && u.hp > 0 && u.side !== 'ta') add(u.x, u.y);
  if (G.sel && Core.inside(S, G.sel.x, G.sel.y)) add(G.sel.x, G.sel.y);
  if (!n) return null;
  if (!(tall && S.chapter === 'ch1')) for (const g of (S.goal && S.goal.win) || []) if (g.type === 'reach')   // Ch.1 màn ngang thường (16/12): zoom gần quanh đội, không kéo ô thuyền vào khung; thuyền tự vào khung khi đội tới gần for (const t of g.tiles || S.exits || []) add(t[0], t[1]);   // ô đích phải nằm trong khung (không thì người chơi không thấy mục tiêu)
  if (S.trial) { add(...S.trial.cfg.post); for (const [x,y] of S.trial.cfg.goal.tiles || S.trial.cfg.towers.at) add(x,y); }
  const M = S.flute || S.trial ? 1 : tall ? 3 : 2; x0 = Math.max(0, x0 - M); y0 = Math.max(0, y0 - M); x1 = Math.min(S.w - 1, x1 + M); y1 = Math.min(S.h - 1, y1 + M);
  const c = CAM._ff;   // bộ nhớ: cùng hộp / cỡ / góc → trả lại kết quả cũ (không tính + cấp phát lại mỗi khung)
  if (c && c.s === S && c.x0 === x0 && c.x1 === x1 && c.y0 === y0 && c.y1 === y1 && c.W === R.cssW && c.H === R.cssH && c.yaw === CAM.yaw && c.elev === CAM.elev && c.sf === R.safe) return c.r;
  const sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw), se = Math.sin(CAM.elev), ce = Math.cos(CAM.elev);
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let i = 0; i < 4; i++) { const w = tileWorld(S, i & 1 ? x1 : x0, i & 2 ? y1 : y0), u = w.x * cy - w.z * sy, v = -se * (w.x * sy + w.z * cy); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  v1 += 2 * ce; u0 -= .7; u1 += .7; v0 -= .7;   // thân quân cao ~2 đơn vị; nửa ô lề
  const k = 1 / R.dpr, sf = R.safe || [0, 0, 0, 0], ml = sf[0] * k + 10, mr = sf[2] * k + ((S.flute || S.trial) && R.cssH > R.cssW ? 10 : 100), mt = sf[1] * k + 76, mb = sf[3] * k + (tall ? 96 : 50), W = R.cssW, H = R.cssH;
  const zw = CAM.base * (W - ml - mr) / (H * (u1 - u0)), zh = CAM.base * (H - mt - mb) / (H * (v1 - v0)), zoom = tall ? Math.min(Math.min(zw, zh), 1.45) : clamp(Math.min(zw, zh), .85, 2.2);
  let r = null;
  if (tall ? zoom >= 1.08 : zoom >= .85) { const upp = CAM.base / zoom / H, cu = (u0 + u1) / 2 - (ml - mr) / 2 * upp, cv = (v0 + v1) / 2 + (mt - mb) / 2 * upp, w = (ce * CAM.y - cv) / se; r = { x: cy * cu + sy * w, z: -sy * cu + cy * w, zoom }; }
  CAM._ff = { s: S, x0, x1, y0, y1, W, H, yaw: CAM.yaw, elev: CAM.elev, sf: R.safe, r };
  return r;
}
// T13-21 (UX-02): chọn quân ta → camera zoom sao cho cạnh ngắn của ô ≥ SEL_TILE_PX CSS px (chuẩn chạm 36 px, tools/qa_touch.js) và căn quanh vùng đi (nếu vừa khung) hoặc quanh quân.
// Chạy trên cùng đường camFrame (fr → damp trong updateCamera), không thêm cơ chế zoom thứ hai; đang kéo / thu phóng tay (CAM.man) thì không tự zoom. Chỉ phần vẽ.
const SEL_TILE_PX = 37, _uv = { u0: 0, u1: 0, v0: 0, v1: 0 };
function camUV(S, x0, y0, x1, y1) {   // hộp ô → khoảng (u, v) trên màn hình theo yaw / elev hiện tại (cùng công thức camFrame); thân quân cao ~2, nửa ô lề
  const sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw), se = Math.sin(CAM.elev), ce = Math.cos(CAM.elev);
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let i = 0; i < 4; i++) { const w = tileWorld(S, i & 1 ? x1 : x0, i & 2 ? y1 : y0), u = w.x * cy - w.z * sy, v = -se * (w.x * sy + w.z * cy); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  _uv.u0 = u0 - .7; _uv.u1 = u1 + .7; _uv.v0 = v0 - .7; _uv.v1 = v1 + 2 * ce; return _uv;
}
function camMargins() {   // lề HUD (CSS px): trái, phải, trên, dưới — giống camFrame; màn dọc chừa khối nút + bảng dưới
  const k = 1 / R.dpr, sf = R.safe || [0, 0, 0, 0], port = R.dw < R.dh;
  return [sf[0] * k + 10, sf[2] * k + (port ? 10 : 100), sf[1] * k + 76, sf[3] * k + (port ? 130 : R.cssH >= HUD.SHORT_H ? 96 : 50)];
}
function camToView(u0, u1, v0, v1, zoom, m) {   // tâm hộp (u, v) → tâm camera thế giới, trừ lề HUD
  const sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw), se = Math.sin(CAM.elev), ce = Math.cos(CAM.elev), upp = CAM.base / zoom / R.cssH;
  const cu = (u0 + u1) / 2 - (m[0] - m[1]) / 2 * upp, cv = (v0 + v1) / 2 + (m[2] - m[3]) / 2 * upp, w = (ce * CAM.y - cv) / se;
  return { x: cy * cu + sy * w, z: -sy * cu + cy * w, zoom };
}
function camSelFrame(f0) {
  const P = G.play, S = G.map, u = P && P.unit;
  if (!u || u.side !== 'ta' || u.hp <= 0 || (P.mode !== 'chon' && P.mode !== 'menu') || !S || !R.cssH) return null;
  const c = CAM._sf, z0 = f0 ? f0.zoom : 1;
  if (c && c.S === S && c.u === u && c.ver === P.ver && c.mode === P.mode && c.ux === u.x && c.uy === u.y && c.W === R.cssW && c.H === R.cssH && c.yaw === CAM.yaw && c.elev === CAM.elev && c.sf === R.safe && c.z0 === z0) return c.r;
  const sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw), se = Math.sin(CAM.elev);
  const tl = TS * Math.min(Math.hypot(cy, se * sy), Math.hypot(sy, se * cy));   // cạnh ngắn của ô sau chiếu (đơn vị thế giới)
  const zoom = clamp(Math.max(SEL_TILE_PX * CAM.base / (R.cssH * tl), z0), camZoomMin(), 3), m = camMargins(), pxu = R.cssH * zoom / CAM.base;
  let x0 = u.x, x1 = u.x, y0 = u.y, y1 = u.y;
  if (P.mode === 'chon' && P.R) for (const i of P.R.stops) { const x = i % P.R.w, y = (i / P.R.w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  let b = camUV(S, x0, y0, x1, y1);
  if ((b.u1 - b.u0) * pxu > R.cssW - m[0] - m[1] || (b.v1 - b.v0) * pxu > R.cssH - m[2] - m[3]) b = camUV(S, u.x, u.y, u.x, u.y);   // vùng đi không vừa ở cỡ này: căn quanh quân (ô vẫn ≥ chuẩn)
  const r = camToView(b.u0, b.u1, b.v0, b.v1, zoom, m);
  CAM._sf = { S, u, ver: P.ver, mode: P.mode, ux: u.x, uy: u.y, W: R.cssW, H: R.cssH, yaw: CAM.yaw, elev: CAM.elev, sf: R.safe, z0, r };
  return r;
}
// Nút "Toàn cảnh" (☰ Menu): xem cả bàn cờ ở chế độ tay (CAM.man), zoom bằng camZoomTo; bấm lại (hoặc Góc gốc / phím F) để về khung tự căn.
function camIsOverview() { const o = CAM.ov; return !!(CAM.man && o && Math.abs(Math.log(CAM.mzoom / o.zoom)) < .03 && Math.hypot(CAM.mx - o.x, CAM.mz - o.z) < .6); }
function camOverview() {
  const S = G.map; if (!S || !R.cssH) return false;
  const b = camUV(S, 0, 0, S.w - 1, S.h - 1), m = camMargins(), zw = CAM.base * (R.cssW - m[0] - m[1]) / (R.cssH * (b.u1 - b.u0)), zh = CAM.base * (R.cssH - m[2] - m[3]) / (R.cssH * (b.v1 - b.v0));
  const zoom = clamp(Math.min(zw, zh), camZoomMin(), 3), r = camToView(b.u0, b.u1, b.v0, b.v1, zoom, m);
  camGrab(); CAM.ovT = { x: r.x, z: r.z }; CAM.ov = { x: r.x, z: r.z, zoom }; camZoomTo(zoom, undefined, undefined, 6); return true;
}
function updateCamera(dt) {
  // Camera tự nhìn vào giữa bàn cờ (hoặc ô đang chọn) cho tới khi người chơi kéo/thu phóng.
  // C1: sau resize / xoay (đổi cỡ ≥ 24 CSS px) bỏ chỗ kéo tay để camera căn lại — chờ người chơi nhả tay (CAM.touching) rồi mới căn, không giật giữa lúc kéo.
  if (CAM.dim && (Math.abs(CAM.dim[0] - R.cssW) > 24 || Math.abs(CAM.dim[1] - R.cssH) > 24)) CAM.refit = true;
  CAM.dim = [R.cssW, R.cssH];
  if (CAM.refit && !CAM.touching) { CAM.refit = false; if (CAM.man) camReset(); }
  const gate = !G.title && !G.intro && !G.rest && !G.cs && !CAM.man, f0 = gate ? camFrame() : null, fs = gate ? camSelFrame(f0) : null, fr = fs || f0, fk = (G.map ? G.map.id : '') + ':' + R.cssW + 'x' + R.cssH + (f0 ? 'f' : '');
  CAM.back = fs ? 1.6 : Math.max(0, (CAM.back || 0) - dt); const qk = fr || CAM.back > 0;   // T13-21: bỏ chọn → trả về khung cũ nhanh (không trượt chậm .7)
  if (CAM.frameKey !== fk) { CAM.frameKey = fk; if (fr) { CAM.fx = CAM.sx = fr.x; CAM.fz = CAM.sz = fr.z; CAM.zoom = fr.zoom; } }   // đổi cỡ / vào màn thấp: căn ngay, không trượt
  const sel = G.sel, tw = sel ? tileWorld(G.map, sel.x, sel.y) : { x: 0, z: 0 }, k = sel ? .2 : 0;
  CAM.fx = damp(CAM.fx, fr ? fr.x : tw.x * k, qk ? 3 : .9, dt); CAM.fz = damp(CAM.fz, fr ? fr.z : tw.z * k, qk ? 3 : .9, dt);
  CAM.sx = damp(CAM.sx, CAM.fx, qk ? 6 : .8, dt); CAM.sz = damp(CAM.sz, CAM.fz, qk ? 6 : .8, dt);
  if (CAM.za) { const a = CAM.za, z0 = CAM.man ? CAM.mzoom : CAM.zoom, r = a.to / z0; camZoomAt(Math.pow(r, 1 - Math.exp(-dt * (a.rate || 9))), a.px, a.py); if (Math.abs(Math.log(a.to / CAM.mzoom)) < .012 || Math.abs(CAM.mzoom - z0) < 1e-5) CAM.za = null; }
  if (CAM.ovT) { const o = CAM.ovT; CAM.mx = damp(CAM.mx, o.x, 7, dt); CAM.mz = damp(CAM.mz, o.z, 7, dt); if (CAM.touching) CAM.ovT = null; else if (Math.hypot(CAM.mx - o.x, CAM.mz - o.z) < .02) { CAM.mx = o.x; CAM.mz = o.z; CAM.ovT = null; } }   // Toàn cảnh: tâm trượt về giữa bàn cờ; kéo tay thì thôi
  if (CAM.man) { CAM.x = CAM.sx = CAM.mx; CAM.z = CAM.sz = CAM.mz; CAM.zoom = CAM.mzoom; }
  else { CAM.x = CAM.sx; CAM.z = CAM.sz; CAM.zoom = damp(CAM.zoom, fr ? fr.zoom : 1, qk ? 3 : .7, dt); }
  CAM.y = damp(CAM.y, .4, 1, dt);
  G.ov = camIsOverview();   // nhãn nút Toàn cảnh / Về khung quân trong ☰ Menu
  if (G.intro && G.intro.talk && !CAM.man) introCamera(dt);   // thoại mở chương: nhích vào đội ta
  // Màn hình dọc: xoay gần thẳng để chiều dài map (16 ô) chạy theo chiều dọc; màn hình ngang: góc isometric 45° như Cinderwatch.
  // Tuần 7 mục 4: nếu ở góc mặc định có ô bị sườn cao che kín (không chạm được) thì ngẩng camera thêm vừa đủ (camElevNeed, 35-board; tính một lần mỗi map).
  // Tuần 12: người chơi xoay camera 360° (nút ↺ ↻ mỗi lần 90°, vặn hai ngón, phím Q / E). yawOff bám yawTo; đang vặn tay thì đặt trực tiếp.
  // Góc ngẩng đủ để mọi ô chạm được tính lại theo từng góc xoay (camElevNeed, đệm theo bậc 3°, bậc 0 giữ _elevP / _elevL như cũ).
  const portrait = R.dw < R.dh, S = G.map; if (!CAM.twist) CAM.yawOff = Math.abs(CAM.yawTo - CAM.yawOff) < .002 ? CAM.yawTo : damp(CAM.yawOff, CAM.yawTo, 9, dt);
  if (!CAM.twist && CAM.yawOff === CAM.yawTo) { const k = Math.round(CAM.yawTo / TAU); if (k) { CAM.yawTo -= k * TAU; CAM.yawOff = CAM.yawTo; } }   // đã đứng yên: gộp vòng 360° về 0
  CAM.yaw = (portrait ? .22 : PI / 4) + CAM.yawOff + (G.title && !G.title.book ? .16 * Math.sin((G.t || 0) * .11) : 0);   // màn chính (16/12): camera lắc chậm quanh bàn cờ làm nền sống
  const e0 = (portrait ? 50 : 38) * PI / 180, bucket = Math.round(((CAM.yawOff % TAU) + TAU) % TAU / (PI / 60)) % 120, ek = bucket === 0 ? (portrait ? '_elevP' : '_elevL') : (portrait ? '_elevP' : '_elevL') + bucket;
  if (S && S[ek] === undefined) S[ek] = camElevNeed(S, CAM.yaw, e0);
  const eT = S ? S[ek] : e0; CAM.elev = CAM.elevT === undefined || Math.abs(CAM.yawTo - CAM.yawOff) < .002 && !CAM.twist ? eT : damp(CAM.elev, eT, 8, dt); CAM.elevT = eT;
  const lk = window.__vd && window.__vd.lock; if (lk) { CAM.x = lk[0]; CAM.z = lk[1]; CAM.zoom = lk[2] || 1; }
  killMoment(dt); hitZoom();
  if (G.rest) restCamera();   // Nghỉ chân: camera đứng (59-nghi)
  if (G.cs) cutCamera();   // cutscene (58-cut): camera theo Timeline
}

// Lần hạ gục đầu tiên của chương (view.killCam): camera nhích vào ~0,4 s rồi lùi ra, HUD hiện nhãn "Hạ gục!". Chỉ phần vẽ.
const KILL_ZOOM = 1.35;
function killMoment(dt) {
  CAM.punch = CAM.kp = 1;
  const P = G.play; if (!P || typeof chView !== 'function' || !chView(G.map).killCam) return;
  if (!G.kill) {
    const bv = Anim.battle(P), o = bv && bv.ko && [bv.a, bv.d].find(u => u.uid === bv.ko.uid);
    if (!o || o.side !== 'dich') return;
    const w = tileWorld(G.map, o.x, o.y); G.kill = { t: 0, x: w.x, z: w.z, at: { x: o.x, y: o.y } };
  }
  const t = (G.kill.t += dt);
  if (t < 1) CAM.punch = CAM.kp = 1 + (KILL_ZOOM - 1) * (t < .4 ? smooth(0, .4, t) : 1 - smooth(.6, 1, t));
}

// T13-9: zoom ngắn vào giữa hai bên khi đòn chí mạng / hạ gục (Timeline trận, Anim.zoom, theo đồng hồ trận). Tắt cùng nút Rung camera; Bỏ qua không có. Chỉ phần vẽ.
const _hv = { a: null, d: null };
function hitZoom() {
  CAM.hk = 0; const P = G.play, z = P && Anim.zoom(P, G.shakeOn); if (!z) return;
  _hv.a = _hv.d = null; for (const v of UNITS.views) { if (v.u.uid === z.a) _hv.a = v; else if (v.u.uid === z.d) _hv.d = v; }
  if (!_hv.a || !_hv.d) return;
  CAM.punch *= z.k; CAM.hk = (z.k - 1) / .25; CAM.hx = (_hv.a.x + _hv.d.x) / 2; CAM.hz = (_hv.a.z + _hv.d.z) / 2;
}
// Hướng đòn trên màn hình (vector đơn vị theo trục phải / lên của camera) từ quân from tới quân to, cho rung theo hướng đòn. Không thấy hai bên → null.
function hitDir(from, to) {
  let a = null, b = null; for (const v of UNITS.views) { if (v.u.uid === from) a = v; else if (v.u.uid === to) b = v; }
  if (!a || !b) return null;
  const dx = b.x - a.x, dz = b.z - a.z, sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw), se = Math.sin(CAM.elev), x = dx * cy - dz * sy, y = -se * (dx * sy + dz * cy), L = Math.hypot(x, y);
  return L > 1e-6 ? [x / L, y / L] : null;
}

// Lúc thoại mở chương: camera vào giữa đội ta. Hết thoại thì tự lùi ra như thường (zoom damp về 1). Chỉ phần vẽ.
const INTRO_ZOOM = 1.8;
function introCamera(dt) {
  const vs = UNITS.views.filter(v => v.u.side === 'ta' && v.u.hp > 0); if (!vs.length) return;
  let x = 0, z = 0; for (const v of vs) { x += v.x; z += v.z; }
  // Chân quân đặt hơi dưới giữa phần màn hình trên khung thoại (thân người cao lên phía trên chân).
  const feet = clamp((HUD.talkTop || .7) / 2 + .07, .36, .52), off = (.5 - feet) * (CAM.base || R.viewH) / CAM.zoom / Math.sin(CAM.elev);
  CAM.x = CAM.sx = CAM.fx = damp(CAM.sx, x / vs.length + Math.sin(CAM.yaw) * off, 3, dt); CAM.z = CAM.sz = CAM.fz = damp(CAM.sz, z / vs.length + Math.cos(CAM.yaw) * off, 3, dt);
  CAM.zoom = damp(CAM.zoom, INTRO_ZOOM, 3, dt);
}

// Nhìn xuyên vật che (tuần 7 mục 4): ô đang chọn và các quân đang hành động (đi, đánh, dùng kỹ năng) — tối đa 4 điểm chân [x, y, z] (toạ độ thế giới).
// Vách / nhà / sườn cao / cây đứng trước và cao hơn các điểm này được đục lỗ dither trong shader thế giới (cwSee, 10-gfx). Chỉ phần vẽ.
function seeTargets() {
  const out = [], P = G.play, seen = new Set(), S = G.map;   // quân trong sương (fogShow, 59-suong) không đục lỗ nhìn xuyên — lộ vị trí
  const add = u => { if (!u || u.hp <= 0 || seen.has(u.uid) || out.length >= 4 || !fogShow(u)) return; const v = UNITS.views.find(o => o.u === u); if (!v) return; seen.add(u.uid); out.push([v.x, v.y, v.z]); };
  if (P) { if (P.battle) { add(P.battle.a); add(P.battle.d); } if (P.cast) { add(P.cast.u); add(P.cast.tg); } if (P.anim) add(P.anim.u); add(P.unit); }
  if (G.sel && out.length < 4) { const u = Core.unitAt(S, G.sel.x, G.sel.y); if (u && UNITS.views.some(o => o.u === u)) add(u); else { const w = tileWorld(S, G.sel.x, G.sel.y); out.push([w.x, standY(S, G.sel.x, G.sel.y), w.z]); } }
  return out;
}
const _seeV = new THREE.Vector3();
function updateSee() {
  const t = G.rest || G.title || G.intro || G.seeOff ? [] : seeTargets(), m = R.cam.matrixWorldInverse;   // G.seeOff: công cụ chụp so sánh (shot_camera)
  for (let i = 0; i < t.length; i++) { _seeV.set(t[i][0], t[i][1], t[i][2]).applyMatrix4(m); SH.uSee.value[i].set(_seeV.x, _seeV.y, _seeV.z, t[i][1]); }
  SH.uSeeN.value = t.length; SH.uSeeUp.value.set(0, 1.9, 0).transformDirection(m).multiplyScalar(1.9);
}

function camGrab() { if (!CAM.man) { CAM.man = true; CAM.mx = CAM.x; CAM.mz = CAM.z; CAM.mzoom = CAM.zoom; } }
function camZoomMin() { return Math.min(1, CAM.base * CAM.aspect / 56, CAM.base / 46); }
function camPan(dx, dy) {
  if (G.phase === 'crumble' || G.phase === 'rise' || G.phase === 'clear') return;
  camGrab(); const upp = CAM.base * CAM.aspect / CAM.mzoom / R.dw, se = Math.sin(CAM.elev), sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw), du = dx * upp, dv = -dy * upp;
  CAM.mx = clamp(CAM.mx - cy * du + sy * dv / se, -17, 17); CAM.mz = clamp(CAM.mz + sy * du + cy * dv / se, -17, 17);
}
function camZoomAt(f, px, py) {
  if (G.phase === 'crumble' || G.phase === 'rise' || G.phase === 'clear') return;
  camGrab(); const z0 = CAM.mzoom, z1 = clamp(z0 * f, camZoomMin(), 3), k = 1 - z0 / z1, upp = CAM.base * CAM.aspect / z0 / R.dw;
  const a = (px - R.dw / 2) * upp * k, b = -(py - R.dh / 2) * upp * k / Math.sin(CAM.elev), sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw);
  CAM.mx = clamp(CAM.mx + cy * a - sy * b, -17, 17); CAM.mz = clamp(CAM.mz - sy * a - cy * b, -17, 17); CAM.mzoom = z1;
}
function camReset() { CAM.man = false; CAM.za = null; CAM.ov = CAM.ovT = null; }
function camZoomTo(z, px, py, rate) { CAM.za = { to: clamp(z, camZoomMin(), 3), px: px === undefined ? R.dw / 2 : px, py: py === undefined ? R.dh / 2 : py, rate }; }
function camZoomNow() { return CAM.za ? CAM.za.to : CAM.man ? CAM.mzoom : CAM.zoom; }
function camZoomBy(f) { camZoomTo(camZoomNow() * f); }


// ===== Vân Đăng · Vòng lặp chính =====
// Trạng thái chạy của ứng dụng (không phải logic trận). 20-post đọc G.phase.
const G = { t: 0, phase: 'play', paused: false, speed: 1, map: null, B: null, sel: null, cursor: null, play: null, last: '' };
// G.shakeOn / G.soundOn (tuần 6): rung camera khi chí mạng / hạ gục, âm thanh; tắt được trong bảng Cài đặt (G.settings).
G.menu = null; G.detail = null; G.help = null; G.brief = null; G.orient = 'ngang'; G.portraitOk = false; G.goalOpen = false; G.autoEndOn = true; G.shakeOn = true; G.soundOn = true; G.musicOn = true; G.settings = false; G.fontBig = false; G.animMode = 'full';   // G.musicOn: nhạc nền (tuần 11)
// Lưu game (tuần 5, 39-save): G.store = nơi lưu; G.campaign = chiến dịch đang chơi (null khi chạy map thử #map=…).
// G.title = màn chính (Tiếp tục / Chơi mới) đang mở; G.ended = đã xử lý kết thúc trận; G.toast = thông báo ngắn.
Object.assign(G, { store: null, campaign: null, title: null, ended: false, toast: null });
// Chương (tuần 5 mục 4): G.chapter = chương đang chơi (data/chapters.json); G.intro = màn chương { ch, i, talk } (chưa talk = bảng chương; talk = thoại, i = câu đang hiện);
// G.outro = hội thoại kết sau khi thắng { lines, i }. Luồng: màn chính → màn chương → trận → kết quả (+ hội thoại kết) → lưu → Chương sau.
Object.assign(G, { chapter: null, intro: null, outro: null });
G.rest = null;   // màn Nghỉ chân (tuần 10 mục 4, 89-nghi): { id, view, ... }

// Tải lại trang để dựng bàn cờ của chương khác (đơn giản và chắc hơn gỡ/dựng lại cảnh three.js). go = vào thẳng trận, bỏ màn chính.
// #ch=… (công cụ / bot): giữ chế độ chương + lưu tạm trong sessionStorage qua lần tải lại (Sang hiệp N, Chơi lại) — tuần 10 mục 3b-2.
function relaunch(go) { G.leaving = true; const ch = HASH.ch || HASH.nghi; try { location.hash = go && ch ? 'ch=' + ch + '&seed=' + (HASH.seed || 1) + (HASH.den ? '&den=' + HASH.den : '') + '&cont=1' : go ? 'go=1' : ''; location.reload(); } catch (e) {} }
function chBackend() { try { const ss = sessionStorage; ss.setItem('vandang.test', '1'); ss.removeItem('vandang.test'); return ss; } catch (e) { return Save.memory(); } }
function toast(text) { G.toast = { text, t: 0, dur: 1.8 }; }
// Chơi mới: chiến dịch mới ở chương 1, xoá lưu tạm, lưu ngay (để Tiếp tục được). Có bản lưu cũ thì phải chạm 2 lần.
function newGame(mode) {
  const T = G.title;
  if (T && T.hasSave && T.confirm !== mode) { T.confirm = mode; return true; }
  const C = Save.newCampaign(DATA, { mode, skillProgress: true, seed: (Date.now() ^ (Math.random() * 4294967296)) >>> 0 });
  G.store.clear('suspend'); const w = G.store.saveChapter(C);
  if (!w.ok) { if (T) T.codes = ['write']; return false; }
  relaunch(true); return true;
}
// Kết thúc trận (gọi một lần): thắng → ghi chiến dịch sang chương sau + xoá lưu tạm.
function onBattleEnd(over) {
  if (!G.campaign) return;
  if (!over.win) { G.store.clear('suspend'); return; }   // thua: bỏ bản tự lưu để Tiếp tục không quay ngược lượt (GDD 5.4: về đầu chương)
  // Chương nhiều hiệp (tuần 10 mục 3b): thắng hiệp chưa cuối → dựng trận hiệp sau (giữ nguyên trạng thái), lưu tạm, hội thoại kết hiệp;
  //   nút "Sang hiệp N" tải lại trang → Tiếp tục từ lưu tạm (như nạp lưu tạm thường). Không đổi chiến dịch, không cửa hàng.
  const nr = Save.nextRound(G.campaign, G.map, DATA);
  if (nr) {
    const w = G.store.saveSuspend(G.campaign, { S: nr, rng: G.play.rng });
    over.saved = { ok: w.ok, round: nr.round + 1 };
    const o = Save.outroOf(G.chapter, G.map.round);
    if (o.lines.length) G.outro = { lines: o.lines, i: 0, ch: G.chapter.id, kind: o.kind };
    return;
  }
  const C = G.campaign = Save.finishChapter(G.campaign, G.map, DATA);
  G.store.clear('suspend'); const w = G.store.saveChapter(C), next = Save.chapterOf(C, DATA);
  over.saved = { ok: w.ok, done: !!C.done, more: C.done ? C.more || null : null, lanterns: C.done ? Save.lanterns(C) : 0, next: next ? next.id : null };   // more: còn tiếp (tuần 10 mục 1)   // chữ: HUD.savedText
  const rec = C.record[C.record.length - 1]; over.saved.money = { gain: (rec && rec.money) | 0, total: C.money | 0 };   // quan tiền nhận ở chương (tuần 9 mục 3)
  const o = Save.outroOf(G.chapter, G.map.round);
  if (o.lines.length) G.outro = { lines: o.lines, i: 0, ch: G.chapter.id, kind: o.kind };
}
// Màn chương → vào trận: băng chữ đầu trận hiện tên chương + mục tiêu.
function startBattle() { G.intro = null; const b = G.play.banner; if (b) b.t = 0; }

// Xoay camera (tuần 12): mỗi lần bấm nút ±90°; "Góc gốc" về 0 theo đường ngắn nhất. Vặn hai ngón đặt yawOff / yawTo trực tiếp (initInput).
function camRotate(step) { CAM.yawTo += step; }
function camRotateReset() { CAM.yawTo = Math.round(CAM.yawTo / TAU) * TAU; }
const canRotate = () => !!G.play && !G.title && !G.intro && !G.rest && !G.cs && !G.ending && !G.settings;
// Chạm vào hình quân (tuần 12): ô bị vật che sát (Ch.8 (5,8) sau tháp (5,9)) chỉ lộ dải hẹp nên chạm ô khó; chạm vào thân quân thì chọn ô quân đứng.
// Thân quân = đoạn thẳng từ chân tới đầu chiếu lên màn hình, bán kính ~0,3 ô (nhân tỷ lệ quân); quân gần camera hơn thắng. Quân ẩn trong sương không chạm được.
const _pu = new THREE.Vector3();
function pickUnit(cssX, cssY, height = 1.05) {
  if (!G.play || !G.map || typeof UNITS === 'undefined') return null;
  const sc = (x, y, z) => { _pu.set(x, y, z).project(R.cam); return [(_pu.x + 1) / 2 * R.cssW, (1 - _pu.y) / 2 * R.cssH, _pu.z]; };
  let best = null;
  for (const v of UNITS.views) {
    const u = v.u; if (!u || u.hp <= 0 || v.hidden || u.escaped || !Core.inside(G.map, u.x, u.y) || (v.look && v.look.hide)) continue;
    const k = v.scale || (v.look && v.look.scale) || 1, a = sc(v.x, v.y, v.z), b = sc(v.x, v.y + height * k, v.z), r = sc(v.x + Math.cos(CAM.yaw) * .3 * k, v.y + .5 * k, v.z - Math.sin(CAM.yaw) * .3 * k), c = sc(v.x, v.y + .5 * k, v.z);
    const rad = Math.hypot(r[0] - c[0], r[1] - c[1]), vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1, t = clamp(((cssX - a[0]) * vx + (cssY - a[1]) * vy) / L2, 0, 1);
    const d = Math.hypot(cssX - (a[0] + vx * t), cssY - (a[1] + vy * t)); if (d > rad) continue;
    if (!best || c[2] < best.z) best = { x: u.x, y: u.y, z: c[2] };
  }
  return best && { x: best.x, y: best.y };
}
// Toạ độ màn hình (CSS px) giữa thân quân (cho QA / bot nhắm vào quân).
function unitScreen(u, lift = .5) { const v = UNITS.views.find(o => o.u === u); if (!v || v.hidden) return null; const k = v.scale || (v.look && v.look.scale) || 1; _pu.set(v.x, v.y + lift * k, v.z).project(R.cam); return [Math.round((_pu.x + 1) / 2 * R.cssW), Math.round((1 - _pu.y) / 2 * R.cssH)]; }
// Một lần chạm bàn cờ: chạm trúng thân quân thì lấy ô quân đứng, không thì ô theo tia (pickTile).
function pickAt(cssX, cssY) { return pickUnit(cssX, cssY) || pickTile(cssX, cssY); }
// Từ toạ độ màn hình (CSS px) ra ô map: chiếu tia camera xuống mặt phẳng, tinh chỉnh theo độ cao ô.
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _hit = new THREE.Vector3();
function pickTile(cssX, cssY) {
  const S = G.map; _ndc.set(cssX / R.cssW * 2 - 1, -(cssY / R.cssH) * 2 + 1); _ray.setFromCamera(_ndc, R.cam);
  // Thử các mặt ô từ cao xuống thấp: mặt đầu tiên tia cắt đúng ô có mặt ở độ cao đó là ô gần camera nhất.
  // (Trước tuần 6 mục 3: bắt đầu từ mặt 0 rồi trả null khi ra ngoài mép map → ô cao sát mép, vd hang Hùm tinh (4,0) ở Ch.3, không chạm được.)
  const lv = pickLevels(S);   // tính lại mỗi lần chạm: cao độ ô đổi theo triều / đất nâng (tuần 12: bản đệm làm ô ngập không chạm được)
  for (const y of lv) {
    _pl.constant = -y; if (!_ray.ray.intersectPlane(_pl, _hit)) continue;
    const p = worldTile(S, _hit.x, _hit.z);
    if (Core.inside(S, p.x, p.y) && Math.abs(standY(S, p.x, p.y) - y) < 1e-4) return p;
  }
  return null;
}
function screenOfTile(x, y) { const w = tileWorld(G.map, x, y), v = new THREE.Vector3(w.x, standY(G.map, x, y), w.z).project(R.cam); return [Math.round((v.x + 1) / 2 * R.cssW), Math.round((1 - v.y) / 2 * R.cssH)]; }
function selectTile(p) { G.sel = p && Core.inside(G.map, p.x, p.y) ? { x: p.x, y: p.y } : null; }
// Một lần chạm vào bàn cờ (p = null: chạm ra ngoài). Luật chọn/đi nằm trong Play (36-play); ở đây chỉ cập nhật con trỏ ô.
function tapTile(p) {
  G.goalOpen = false; G.brief = null;
  const P = G.play, ev = G.last = Play.tap(P, p ? p.x : null, p ? p.y : null);
  if (ev === 'chon') selectTile({ x: P.unit.x, y: P.unit.y });
  else if (ev === 'dich' || ev === 'xem' || ev === 'quaduoc' || ev === 'di') selectTile(p);
  else if (ev === 'huy' || ev === 'danh') G.sel = null;
  else if (ev === 'dubao') selectTile(p);
  else if (ev === 'didanh') selectTile(P.autoFoe || p);   // đi tới ô đánh được, con trỏ ở địch
  else if (ev === 'ngoaitam') { selectTile(p); toast(T('note.outOfRange')); }
  else if (ev === 'menu' || ev === 'kynang') selectTile({ x: P.unit.x, y: P.unit.y });
  else if (ev === 'dubaokn') selectTile(p);
  else if (ev === 'dungkn' || ev === 'dungvp') G.sel = null;
  else if (ev === 'dubaovp') selectTile(p);
  else if (ev === 'vatpham') selectTile({ x: P.unit.x, y: P.unit.y });
  return ev;
}
// Nút HUD: Chờ / Hoàn tác / Hết lượt
function hudAction(act) {
  const P = G.play; let ok = false;
  if (act === 'vandoc') { setPortraitOk(true); G.last = act; return true; }
  if (act === 'xoayngang') { lockLandscape(); G.last = act; return true; }
  if (Huong.paused(G, R) && !['rung', 'tieng', 'nhac', 'ngonngu'].includes(act)) return false;
  if (G.help) {
    if (act === 'help_dong') { G.help = null; ok = true; }
    else if (act === 'help_truoc' || act === 'help_sau') { G.help.page = clamp(G.help.page + (act === 'help_sau' ? 1 : -1), 0, HUD.HELP_PAGES - 1); ok = true; }
    G.last = act; return ok;
  }
  // Cài đặt: phím tắt R (rung) / M (tiếng) dùng được mọi lúc; khi bảng đang mở thì chỉ các nút của bảng có tác dụng.
  if (act === 'rung') { setShake(!G.shakeOn); G.last = act; return true; }
  if (act === 'tieng') { setSound(!G.soundOn); G.last = act; return true; }
  if (act === 'nhac') { setMusic(!G.musicOn); G.last = act; return true; }   // nhạc nền (tuần 11): phím N
  if (act === 'chuco' && G.settings) { setFontBig(!G.fontBig); G.last = act; return true; }   // Cỡ chữ Thường ↔ Lớn (T13-23)
  if (act === 'hoatanh' && G.settings) { setAnimMode(ANIM_MODES[(ANIM_MODES.indexOf(G.animMode) + 1) % ANIM_MODES.length]); G.last = act; return true; }   // Đầy đủ → Chỉ lượt mình → Tắt
  if (act === 'huongtran') { setOrient(G.orient === 'may' || G.portraitOk ? 'ngang' : 'may'); G.last = act; return true; }
  if (act === 'xemduongdi' && G.settings) {
    P.previewMove = !P.previewMove;
    P.target = null; P.path = null; P.ver++;
    savePref('previewMove', P.previewMove);
    G.last = act;
    return true;
  }
  if (act === 'tuhetluot') { setAutoEnd(!G.autoEndOn); G.last = act; return true; }
  if (act === 'caidat') { G.menu = null; G.settings = true; G.last = act; return true; }
  if (act === 'toancanh') { if (!canRotate()) return false; if (camIsOverview()) camReset(); else if (!camOverview()) return false; G.menu = null; G.last = act; return true; }   // T13-21: Toàn cảnh ↔ khung tự căn
  if (act === 'xoay_trai' || act === 'xoay_phai' || act === 'xoay_goc') { if (!canRotate()) return false; if (act === 'xoay_goc') camRotateReset(); else camRotate(act === 'xoay_phai' ? HPI : -HPI); G.menu = null; G.last = act; return true; }   // xoay camera (tuần 12)
  if (act === 'ngonngu') { setLang(nextLang()); G.last = act; return true; }   // màn chính / bảng Cài đặt / phím L
  if (G.settings) { if (act === 'dong_caidat') { G.settings = false; ok = true; } G.last = act; return ok; }
  if (G.cs) { if (act === 'bo_cs' || (act === 'bo_cut' && G.cs.moment)) ok = cutSkip(); G.last = act; return ok; }   // cutscene: chỉ Bỏ qua (tuần 10 mục 3b-2)
  if (G.ending) {   // màn Hết chiến dịch (+ CC-4: ◀ ▶ đổi thẻ "sau đêm ấy…")
    const E = G.ending, n = (E.cards || []).length;
    if (act === 'manchinh') { relaunch(false); ok = true; }
    else if ((act === 'ket_truoc' || act === 'ket_sau') && n > 1) { E.card = ((E.card | 0) + (act === 'ket_sau' ? 1 : n - 1)) % n; ok = true; }
    G.last = act; return ok;
  }
  if (G.title) {   // màn chính: chỉ các nút của nó
    if (act === 'tieptuc' && G.title.hasSave) { G.title = null; if (!restEnter() && !G.title_resumed && G.chapter) G.intro = { ch: G.chapter, i: 0 }; ok = true; }
    else if (act === 'moi_casual' || act === 'moi_classic') ok = newGame(act === 'moi_casual' ? 'casual' : 'classic');
    else if (act === 'tap_luyen') ok = showTraining();
    else if (act === 'sotay') { G.title.book = { view: 'lore', page: 0 }; ok = true; }
    else if (act === 'tat_a2hs') { a2hsDismiss(); ok = true; }
    else if (G.title.book) ok = bookAction(act);
    G.last = act; return ok;
  }
  if (G.rest) {   // màn Nghỉ chân (tuần 10 mục 4)
    ok = G.promo || act === 'thangclass' ? promoAction(act) : restAction(act); G.last = act; return ok;
  }
  if (G.intro) {   // màn chương: Tiếp (câu sau; hết câu thì vào trận) · Vào trận / Bỏ qua
    if (G.promo || act === 'thangclass') { ok = promoAction(act); G.last = act; return ok; }   // Thăng class (tuần 8 mục 5)
    if (act === 'chuan_bi' && G.campaign && !G.intro.talk) { ok = showPreparation(); G.last = act; return ok; }
    if (act === 'tiep') {   // bảng chương trước (talk chưa bật), đóng rồi mới chạy thoại
      const n = (G.intro.ch.intro || []).length; if (!G.intro.talk && n) G.intro.talk = true; else if (++G.intro.i >= n) startBattle(); ok = true; }
    else if (act === 'vaotran') { startBattle(); ok = true; }
    G.last = act; return ok;
  }
  // Menu ☰ (B1b): bảng mở thì chỉ các nút của bảng có tác dụng, trận tạm dừng.
  if (act === 'menu') { if (!P.over) { G.menu = { armed: false }; G.goalOpen = false; ok = true; } G.last = act; return ok; }
  if (act === 'vungnguyhiem' && !G.detail) {
    if (!Play.toggleDanger(P)) return false;
    if (P.danger && !G.dangerHint && !G.toast && !Play.busy(P)) {
      toast(T('danger.hint')); G.dangerHint = true;
    }
    G.menu = null; G.last = act; return true;
  }
  if (act === 'cachchoi') { G.menu = null; G.help = { page: 0, shot: helpShot() }; G.last = act; return true; }
  if (act === 'avatar') { const k = G.sel ? G.sel.x + ',' + G.sel.y : null; G.brief = G.brief === k ? null : k; G.last = act; return true; }
  if (act === 'muctieu_xem') { G.goalOpen = !G.goalOpen; G.last = act; return true; }
  if (act === 'chitiet') { const u = G.sel && Core.unitAt(G.map, G.sel.x, G.sel.y); if (u) { G.detail = u; ok = true; } G.last = act; return ok; }
  if (G.detail) { if (act === 'dong_chitiet') { G.detail = null; ok = true; } G.last = act; return ok; }
  if (G.menu) {
    if (act === 'caykynang') { showSkillTree(P); ok = true; }
    else if (act === 'dong_menu') { G.menu = null; ok = true; }
    else if (act === 'muctieu_menu') { G.menu = null; G.goalOpen = true; ok = true; }
    else if (act === 'hetluot_menu') ok = HUD.menuEndTurn(P);
    else if (act === 'tua') { ok = Play.nextSpeed(P); if (ok) saveSpeed(P.ff); }
    else if (act === 'luuve') { if (G.campaign && Play.canSuspend(P)) { ok = G.store.saveSuspend(G.campaign, P).ok; G.menu = null; if (ok) relaunch(false); else toast(T('save.err.write')); } }
    G.last = act; return ok;
  }
  if (act === 'tiep_ket' && G.outro) { G.outro.i++; ok = true; }
  else if (act === 'boqua_ket' && G.outro) { G.outro.i = G.outro.lines.length; ok = true; }
  else if (act === 'chuongsau' || act === 'choilai') { if (act === 'choilai') G.store.clear('suspend'); relaunch(true); ok = true; }
  else if (act === 'manchinh') { relaunch(false); ok = true; }
  else if (act === 'book_trial' && P.over && P.S.trial) { trialBook(P.S); return true; }
  else if (act.startsWith('trial.')) {
    ok = Play.useTrial(P, act.slice(6));
    if (ok) { G.sel = null; G.trialAt = G.t; }
  }
  else if (act === 'sao') { ok = Play.playFlute(P); if (ok) { G.fluteAt = G.t; AU.flute(0); G.sel = null; } }
  else if (act === 'sao_retry' && (P.S.flute || P.S.trial)) { location.reload(); return true; }
  else if (act === 'cho') { ok = Play.wait(P); if (ok) G.sel = null; }
  else if (act === 'danh_dich') {   // nút Đánh ở bảng địch (B1d): không bao giờ đánh ngay
    const d = G.sel && Core.unitAt(G.map, G.sel.x, G.sel.y), ev = Play.engage(P, d); ok = !!ev; if (ok) { G.brief = null; selectTile(d); } }
  else if (act === 'hoantac') { ok = Play.undo(P); if (ok) selectTile({ x: P.unit.x, y: P.unit.y }); }
  else if (act === 'hetluot') { ok = Play.endTurn(P); if (ok) G.sel = null; }
  else if (act === 'danh') ok = Play.attack(P);
  else if (act === 'moruong') { ok = Play.openChest(P); if (ok) G.sel = null; }
  else if (act === 'noichuyen') { ok = Play.talk(P); if (ok) G.sel = null; }   // chiêu mộ (tuần 9)
  else if (act === 'thap') { ok = Play.light(P); if (ok) G.sel = null; }        // Thắp tháp (tuần 9 mục 2)
  else if (act === 'chatre') { ok = Play.cutRoots(P); if (ok) G.sel = null; }   // Chặt rễ (tuần 10 mục 1)
  else if (act === 'bo_cut') ok = Play.skipCut(P);                              // bỏ qua khoảnh khắc tháp sáng
  else if (act === 'tiep_thoai') ok = Play.nextTalk(P);
  else if (act === 'quaylai') { ok = Play.back(P); if (ok) selectTile({ x: P.unit.x, y: P.unit.y }); }
  else if (act === 'kynang') ok = Play.skillMenu(P);
  else if (act.startsWith('kn:')) { ok = Play.pickSkill(P, act.slice(3)); if (ok && P.sAim) selectTile(P.sAim); }
  else if (act === 'kn_foe') { ok = Play.skillOnFoe(P); if (ok) selectTile({ x: P.unit.x, y: P.unit.y }); }       // Kỹ năng lên địch đang chạm (đợt 2)
  else if (act === 'vp_foe') { ok = Play.itemFromFoe(P); if (ok) selectTile({ x: P.unit.x, y: P.unit.y }); }   // Vật phẩm từ bảng dự báo
  else if (act === 'dungkn') { ok = Play.confirmSkill(P); if (ok) G.sel = null; }
  else if (act === 'vatpham') ok = Play.itemMenu(P);                                // Vật phẩm (tuần 9 mục 3)
  else if (act.startsWith('vp:')) { ok = Play.pickItem(P, act.slice(3)); if (ok && P.iAim) selectTile(P.iAim); }
  else if (act === 'dungvp') { ok = Play.confirmItem(P); if (ok) G.sel = null; }
  else if (act === 'vukhitruoc' || act === 'vukhisau') ok = Play.cycleWeapon(P, act === 'vukhitruoc' ? -1 : 1);
  else if (act === 'xacnhan') { ok = Play.confirm(P); if (ok) G.sel = null; }
  else if (act === 'lencap') ok = Play.dismissLevel(P);
  else if (act === 'tua') { ok = Play.nextSpeed(P); if (ok) saveSpeed(P.ff); }
  G.last = act; return ok;
}

// Thăng class ở màn chương (tuần 8 mục 5, GDD 5.3): chọn người → chọn nhánh → xác nhận → Save.promote → lưu chương; đơn vị trong trận
// sắp chơi (G.map) thăng tại chỗ bằng Core.promote để khớp với bản lưu. G.promo = { step, tpl?, to? }.
function promoAction(act) {
  const Q = G.promo;
  if (act === 'thangclass') { G.promo = { step: 'list' }; return true; }
  if (!Q) return false;
  if (act === 'pc_back') { G.promo = Q.step === 'confirm' && Save.promotable(G.campaign, DATA).find(e => e.tpl === Q.tpl).to.length > 1 ? { step: 'branch', tpl: Q.tpl } : Q.step === 'list' ? null : { step: 'list' }; return true; }
  if (act.startsWith('pc:')) { const e = Save.promotable(G.campaign, DATA).find(o => o.tpl === act.slice(3) && o.ok); if (!e) return false; G.promo = e.to.length > 1 ? { step: 'branch', tpl: e.tpl } : { step: 'confirm', tpl: e.tpl, to: e.to[0] }; return true; }
  if (act.startsWith('pb:') && Q.step === 'branch') { G.promo = { step: 'confirm', tpl: Q.tpl, to: act.slice(3) }; return true; }
  if (act === 'pc_ok' && Q.step === 'confirm') {
    const r = Save.promote(G.campaign, Q.tpl, Q.to, DATA); if (!r.ok) return false;
    G.campaign = r.C; const w = G.store.saveChapter(r.C);
    const u = G.map.units.find(o => o.side === 'ta' && o.tpl === Q.tpl); if (u) Core.promote(u, Q.to, DATA);
    G.promo = null;
    const learned = r.log.learned ? ' · ' + T('tree.new', { skills: r.log.learned.map(Txt.skill).join(', ') }) : '';
    toast(T('promo.done', { who: Txt.unit(Q.tpl), cls: Txt.cls(Q.to) }) + learned + (w.ok ? '' : ' · ' + T('save.err.write')));
    return true;
  }
  return false;
}

// Tốc độ tua lượt địch là thói quen của người chơi: nhớ qua các trận (localStorage). Công cụ chụp/quay (#manual) luôn bắt đầu x1.
const FF_KEY = 'vandang.ff';
function loadSpeed() {
  if (HASH.manual) return 1;
  try {
    const saved = localStorage.getItem(FF_KEY);
    if (saved === null) return 2;
    return Play.SPEEDS.includes(+saved) ? +saved : 1;
  } catch (e) { return 1; }
}
function saveSpeed(v) { if (HASH.manual) return; try { localStorage.setItem(FF_KEY, String(v)); } catch (e) {} }
// Cài đặt (tuần 6): rung camera (GDD 1.1, cho người nhạy cảm) và âm thanh. Nhớ qua các lần chơi như tốc độ tua;
// #manual luôn mặc định (bật cả hai) và không ghi localStorage. G.settings = bảng Cài đặt đang mở.
const PREF = { shake: 'vandang.shake', sound: 'vandang.sound', music: 'vandang.music', autoend: 'vandang.autoend', previewMove: 'vandang.previewMove', fontBig: 'vandang.fontBig' };
function loadPref(k, fallback = true) {
  if (HASH.manual) return fallback;
  try {
    const v = localStorage.getItem(PREF[k]);
    return v === null ? fallback : v !== '0';
  } catch (e) { return fallback; }
}
function savePref(k, on) { if (!HASH.manual) try { localStorage.setItem(PREF[k], on ? '1' : '0'); } catch (e) {} }
function setShake(on, keep = true) { G.shakeOn = !!on; FX.shakeK = G.shakeOn ? 1 : 0; if (!G.shakeOn) FX.shake = 0; if (keep) savePref('shake', G.shakeOn); }
// Cỡ chữ Lớn (T13-23, UX-10): ×1,15 cho mọi chữ HUD (72-hud scaleFont đọc G.fontBig); nhớ qua các lần chơi, #manual luôn Thường.
function setFontBig(on, keep = true) { G.fontBig = !!on; if (keep) savePref('fontBig', G.fontBig); }
// Hoạt ảnh trận (T13-23, UX-11): 'full' = như cũ (nút tua lượt địch vẫn có tác dụng) · 'mine' = lượt địch / NPC bỏ qua như nút Bỏ qua · 'off' = cả lượt ta.
// Chỉ đổi nhịp hiển thị: cùng thứ tự tính toán, cùng số lần gọi RNG → kết quả y hệt (xem playAdvance, gọi ở step).
const ANIM_MODES = ['full', 'mine', 'off'], ANIM_KEY = 'vandang.anim';
function loadAnimMode() { if (HASH.manual) return 'full'; try { const v = localStorage.getItem(ANIM_KEY); return ANIM_MODES.includes(v) ? v : 'full'; } catch (e) { return 'full'; } }
function setAnimMode(v, keep = true) { G.animMode = ANIM_MODES.includes(v) ? v : 'full'; if (keep && !HASH.manual) try { localStorage.setItem(ANIM_KEY, G.animMode); } catch (e) {} }
// Tự hết lượt (B1b): tắt → Play giữ lượt ta, HUD hiện nút Hết lượt khi mọi quân đã đi.
function setAutoEnd(on, keep = true) { G.autoEndOn = !!on; if (G.play) G.play.holdTurn = !G.autoEndOn; if (keep) savePref('autoend', G.autoEndOn); }
// Hướng trận: 'ngang' | 'may'; "Vẫn chơi dọc" nhớ theo phiên
function loadOrient() { if (!HASH.manual) try { G.orient = localStorage.getItem('vandang.orient') || 'ngang'; G.portraitOk = sessionStorage.getItem('vandang.doc') === '1'; } catch (e) {} }
// Nhắc "Thêm vào Màn hình chính" (C2): chỉ trình duyệt iOS (navigator.standalone là false, nơi khác là undefined) chưa chạy ở chế độ standalone;
// tắt thì nhớ (vandang.a2hs = 0). #manual không hiện; #a2hs=1 ép hiện để chụp / test. Chỉ màn chính, không đụng trận.
function a2hsWanted() {
  if (HASH.manual) return false;
  try { if (localStorage.getItem('vandang.a2hs') === '0') return false; } catch (e) {}
  if (HASH.a2hs) return true;
  try { return navigator.standalone === false && !(window.matchMedia && matchMedia('(display-mode: standalone)').matches); } catch (e) { return false; }
}
function a2hsDismiss() { if (G.title) G.title.a2hs = false; try { localStorage.setItem('vandang.a2hs', '0'); } catch (e) {} }
function setPortraitOk(on) { G.portraitOk = on; if (!HASH.manual) try { sessionStorage.setItem('vandang.doc', on ? '1' : '0'); } catch (e) {} }
// Nút "Xoay ngang": toàn màn hình rồi khóa hướng ngang (Android được cả khi máy đang khóa xoay; iPhone không hỗ trợ → theo dòng hướng dẫn).
function lockLandscape() {
  const el = document.documentElement, lock = () => { try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p) p.catch(() => {}); } catch (e) {} };
  try { const p = !document.fullscreenElement && el.requestFullscreen && el.requestFullscreen(); if (p) p.then(lock, () => {}); else lock(); } catch (e) {}
}
function setOrient(v) { G.orient = v; if (v === 'ngang') setPortraitOk(false); if (!HASH.manual) try { localStorage.setItem('vandang.orient', v); } catch (e) {} }
// Cách chơi: chụp ngay sau khi vẽ (WebGL không giữ buffer)
function helpShot() {
  const S = G.map, k = Math.min(1, 1200 / R.dw), img = document.createElement('canvas'), v = new THREE.Vector3();
  R.fade = 1; applyCamera(); renderFrame(); img.width = Math.round(R.dw * k); img.height = Math.round(R.dh * k); img.getContext('2d').drawImage(R.canvas, 0, 0, img.width, img.height);
  const px = (x, y, z) => { v.set(x, y, z).project(R.cam); return [(v.x + 1) / 2 * img.width, (1 - v.y) / 2 * img.height]; };
  const pt = (x, y, up = 0) => { const w = tileWorld(S, x, y); return px(w.x, standY(S, Math.round(x), Math.round(y)) + up, w.z); };
  const quad = (x, y, fill, line) => { const w = tileWorld(S, x, y), h = standY(S, x, y), e = (tileWorld(S, 1, 0).x - tileWorld(S, 0, 0).x) / 2;
    return { q: [[-e, -e], [e, -e], [e, e], [-e, e]].map(([i, j]) => px(w.x + i, h, w.z + j)), fill, line }; };
  const alive = s => S.units.filter(u => u.side === s && u.hp > 0 && Core.inside(S, u.x, u.y));
  const me = alive('ta')[0] || S.units[0], gap = u => Math.abs(u.x - me.x) + Math.abs(u.y - me.y), foe = alive('dich').filter(fogShow).sort((a, b) => gap(a) - gap(b))[0], f = foe || me;
  const Q = Core.reachable(S, me, DATA), stops = Q.stops.map(i => ({ x: i % Q.w, y: (i / Q.w) | 0 }));
  const to = stops.slice().sort((a, b) => gap(b) - gap(a) || a.y - b.y)[0] || me, py = Math.max(0, f.y - 2);
  const head = u => pt(u.x, u.y, 1.5), dest = pt(to.x, to.y), t0 = pt(me.x, me.y), t1 = pt(me.x + 1, me.y);
  return { img, tile: Math.max(24, Math.hypot(t1[0] - t0[0], t1[1] - t0[1])), pages: [
    { at: pt((me.x + to.x) / 2, (me.y + to.y) / 2), tiles: stops.map(o => quad(o.x, o.y, 'rgba(60,140,255,.38)', '#96c8ff')).concat(quad(to.x, to.y, 'rgba(255,255,255,.3)', '#fff')), marks: [[1, head(me)], [2, dest], [3, pt(to.x, to.y, .9)]] },
    { at: pt(f.x, f.y), tiles: [quad(me.x, me.y, 'rgba(255,255,255,.2)', '#fff')].concat(foe ? quad(foe.x, foe.y, 'rgba(255,70,50,.45)', '#ff8f74') : []), marks: [[2, head(me)]].concat(foe ? [[1, head(foe)]] : []) },
    { at: pt(f.x, f.y), tiles: [quad(f.x, py, 'rgba(170,80,230,.55)', '#d7a6ff')], marks: [[1, pt(f.x, py)], [3, head(f)]], icons: ['status.bong', 'status.troi', 'status.uot', 'status.choang'] },
  ] };
}
function setSound(on, keep = true) { G.soundOn = !!on; AU.setMuted(!G.soundOn); if (keep) savePref('sound', G.soundOn); }
// Nhạc nền (tuần 11 mục 1a): Bật/Tắt riêng với Âm thanh (Âm thanh tắt thì câm cả nhạc). #manual (công cụ chụp/quay) không bao giờ phát nhạc.
function setMusic(on, keep = true) { G.musicOn = !!on; AU.setMusic(G.musicOn && !HASH.manual); if (keep) savePref('music', G.musicOn); }
// Cảnh âm thanh: bài + tiếng nền theo bảng màu của bàn cờ; Nghỉ chân / màn chính / Hết chiến dịch dùng bài nghỉ. Chỉ đọc G, không đổi gì.
function audioScene() { AU.setScene(G.map && G.map.biome, G.rest ? 'nghi' : (G.title || G.ending) ? 'chinh' : 'tran'); }
// Ngôn ngữ (GDD 12.1, tuần 6 mục 2): nhớ qua các lần chơi; #lang=en ghi đè (công cụ chụp). #manual không ghi localStorage.
const LANG_KEY = 'vandang.lang';
function loadLang() { if (HASH.lang) return HASH.lang; let v = null; if (!HASH.manual) try { v = localStorage.getItem(LANG_KEY); } catch (e) {} return I18N.pick(v, HASH.manual ? 'vi' : (navigator.language || '')); }
function setLang(l, keep = true) { if (!I18N.setLang(l)) return false; try { document.documentElement.lang = l; document.title = T('game.title'); } catch (e) {} if (keep && !HASH.manual) try { localStorage.setItem(LANG_KEY, l); } catch (e) {} return true; }
function nextLang() { const L = I18N.LANGS; return L[(L.indexOf(I18N.lang()) + 1) % L.length]; }
const placeOf = (x, y) => { const w = tileWorld(G.map, x, y); return { x: w.x, y: standY(G.map, x, y), z: w.z }; };

function initInput() {
  const el = R.canvas, pts = new Map(); let drag = 0, pinch = 0;
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); CAM.touching = pts.size; if (pts.size === 1) {
      drag = pinch = 0;
      HUD.pressAct = HUD.hit(e.clientX, e.clientY);
    } else {
      HUD.pressAct = null;
      pinch = 1;
    } });
  el.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') el.style.cursor = HUD.hit(e.clientX, e.clientY) ? 'pointer' : '';
      return;
    }
    if (HUD.pressAct && HUD.hit(e.clientX, e.clientY) !== HUD.pressAct) HUD.pressAct = null;
    if (G.help || G.settings || Huong.paused(G, R)) { if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 8) drag = 1; return; }
    if (pts.size === 1) { const dx = e.clientX - p.x, dy = e.clientY - p.y; if (drag || Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 8) { drag = 1; if (!bookScroll(dy)) camPan(dx * R.dpr, dy * R.dpr); } }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y), an0 = Math.atan2(b.y - a.y, b.x - a.x); p.x = e.clientX; p.y = e.clientY;
      const d1 = Math.hypot(a.x - b.x, a.y - b.y), an1 = Math.atan2(b.y - a.y, b.x - a.x);
      if (d0 > 0) camZoomAt(d1 / d0, (a.x + b.x) / 2 * R.dpr, (a.y + b.y) / 2 * R.dpr);
      if (d0 > 24 && d1 > 24 && canRotate()) { const da = angDiff(an0, an1); if (Math.abs(da) < 1) { CAM.twist = true; CAM.yawOff += da; CAM.yawTo = CAM.yawOff; } }   // vặn hai ngón: xoay camera (tuần 12), quay cùng chiều ngón
      pinch = drag = 1; return;
    }
    p.x = e.clientX; p.y = e.clientY;
  });
  // Âm thanh (80-audio): trình duyệt chỉ cho bật sau một thao tác của người chơi. Nhạc + tiếng nền chạy ở AU.update trong frame (tuần 11).
  const sound = () => { try { AU.unlock(); if (HUD.pressAct) AU.play('uiClick'); } catch (e) {} };   // T13-23 (UX-08): mọi nút HUD có tiếng bấm ngắn (theo nút Âm thanh); pressAct đã được pointerdown phía trên đặt
  el.addEventListener('pointerdown', sound); window.addEventListener('keydown', sound);
  const up = e => { const p = pts.get(e.pointerId); if (!p) return; HUD.pressAct = null; pts.delete(e.pointerId); CAM.touching = pts.size; if (pts.size < 2) CAM.twist = false; if (!drag && !pinch && pts.size === 0 && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) <= 8) { const act = HUD.hit(e.clientX, e.clientY); if (act) hudAction(act); else if (Huong.paused(G, R) || G.help || G.settings) {} else if (G.menu) hudAction('dong_menu'); else if (G.detail) hudAction('dong_chitiet'); else if (G.cs && G.cs.moment) hudAction('bo_cut'); else if (G.rest) restTap(e.clientX, e.clientY); else if (G.intro) hudAction('tiep'); else if (G.cs || G.ending) { /* cutscene / Hết chiến dịch: chỉ nút */ } else if (G.outro && G.play.over) hudAction('tiep_ket'); else if (!G.title && !G.settings) tapTile(pickAt(e.clientX, e.clientY)); } if (pts.size === 0) pinch = 0; };
  el.addEventListener('pointerup', up);
  const cancel = e => {
    if (!pts.delete(e.pointerId)) return;
    CAM.touching = pts.size; drag = 1; HUD.pressAct = null;
    if (pts.size < 2) CAM.twist = false;
  };
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('lostpointercapture', cancel);
  window.addEventListener('blur', () => { pts.clear(); CAM.touching = 0; CAM.twist = false; HUD.pressAct = null; });
  const wheelBlocked = () => G.help || G.settings || Huong.paused(G, R);
  el.addEventListener('wheel', e => { e.preventDefault(); if (!wheelBlocked() && !bookScroll(-e.deltaY)) camZoomAt(Math.exp(-e.deltaY * .0015), e.clientX * R.dpr, e.clientY * R.dpr); }, { passive: false });
  window.addEventListener('keydown', e => {
    if (document.querySelector('#skill-tree[open], .campaign-dialog[open]')) return;
    if (e.key !== 'Escape' && e.target.closest?.('#hud-keys')) return;
    if (e.key === 'Tab' && (G.menu || G.detail || G.settings || G.help || G.cs || G.rest || G.intro || G.title || G.play.levelUp || G.play.talk)) return;
    const s = G.sel; let m = null;
    const P = G.play;
    if (e.key === 'r' || e.key === 'R') { hudAction('rung'); return; }
    if (e.key === 'm' || e.key === 'M') { hudAction('tieng'); return; }
    if (e.key === 'n' || e.key === 'N') { hudAction('nhac'); return; }
    if (canRotate() && !G.settings) { if (e.key === 'q' || e.key === 'Q') { hudAction('xoay_trai'); return; } if (e.key === 'e' || e.key === 'E') { hudAction('xoay_phai'); return; } if (e.key === '0') { hudAction('xoay_goc'); return; } }
    if ((e.key === 'l' || e.key === 'L') && (G.title || G.settings)) { hudAction('ngonngu'); return; }
    if (G.settings) { if (e.key === 'Escape' || e.key === 'Enter') hudAction('dong_caidat'); return; }
    if (G.help) { if (e.key === 'Escape') hudAction('help_dong'); else if (e.key === 'ArrowLeft') hudAction('help_truoc'); else if (e.key === 'ArrowRight') hudAction('help_sau'); return; }
    if (Huong.paused(G, R)) return;
    if (G.menu) { if (e.key === 'Escape') hudAction('dong_menu'); return; }
    if (G.detail) { if (e.key === 'Escape' || e.key === 'Enter') hudAction('dong_chitiet'); return; }
    if (G.title) { if (e.key === 'Escape' && G.title.book) hudAction('nghi_back'); return; }
    if (G.intro) { if (e.key === 'Escape') hudAction('vaotran'); else if (e.key === 'Enter' || e.key === ' ') hudAction('tiep'); return; }
    if (G.cs) { if (e.key === 'Escape' || e.key === 'Enter' || (G.cs.moment && e.key === ' ')) hudAction(G.cs.moment ? 'bo_cut' : 'bo_cs'); return; }   // cutscene: Bỏ qua
    if (G.rest) { if (e.key === 'Escape') hudAction(G.promo ? 'pc_back' : 'nghi_back'); else if (e.key === 'Enter' || e.key === ' ') hudAction('nghi_tiep'); return; }
    if (P.over) { if (G.outro && (e.key === 'Enter' || e.key === ' ')) hudAction('tiep_ket'); else if (G.outro && e.key === 'Escape') hudAction('boqua_ket'); return; }
    if (P.levelUp) { hudAction('lencap'); return; }
    if (P.talk) { hudAction('tiep_thoai'); return; }
    if (P.cut && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { hudAction('bo_cut'); return; }   // tháp sáng: bỏ qua
    if (P.mode === 'menu') { if (e.key === 'Enter' || e.key === ' ') hudAction('cho'); else if (e.key === 'Escape' || e.key === 'Backspace') hudAction('hoantac'); else if ((e.key === 'l' || e.key === 'L') && Play.towerOf(P)) hudAction('thap'); else if (e.key === 'x' || e.key === 'X') hudAction('danh'); else if (e.key === 'k' || e.key === 'K') hudAction('kynang'); else if (e.key === 'i' || e.key === 'I') hudAction('vatpham'); return; }
    if (P.mode === 'kynang') { if (e.key === 'Escape' || e.key === 'Backspace') hudAction('quaylai'); else if (/^[1-9]$/.test(e.key) && P.skills[+e.key - 1]) hudAction('kn:' + P.skills[+e.key - 1].id); return; }
    if (P.mode === 'vatpham') { if (e.key === 'Escape' || e.key === 'Backspace') hudAction('quaylai'); else if (/^[1-9]$/.test(e.key) && P.bag[+e.key - 1]) hudAction('vp:' + P.bag[+e.key - 1].id); return; }
    if (P.mode === 'muctieu_vp') { if (e.key === 'Escape' || e.key === 'Backspace') hudAction('quaylai'); else if (P.ifc && (e.key === 'Enter' || e.key === ' ')) hudAction('dungvp'); else if (e.key === 'Tab' && P.iTargets.length) { e.preventDefault(); const l = P.iTargets, i = (l.findIndex(t => P.iAim && t.x === P.iAim.x && t.y === P.iAim.y) + 1) % l.length; Play.aimItem(P, l[i].x, l[i].y); selectTile(l[i]); } return; }
    if (P.mode === 'muctieu_kn') { if (e.key === 'Escape' || e.key === 'Backspace') hudAction('quaylai'); else if (P.sfc && (e.key === 'Enter' || e.key === ' ')) hudAction('dungkn'); else if (e.key === 'Tab' && P.sTargets.length) { e.preventDefault(); const l = P.sTargets, i = (l.findIndex(t => P.sAim && t.x === P.sAim.x && t.y === P.sAim.y) + 1) % l.length; Play.aimSkill(P, l[i].x, l[i].y); selectTile(l[i]); } return; }
    if (P.mode === 'muctieu') { if (e.key === 'Escape' || e.key === 'Backspace') hudAction('quaylai'); else if (P.fc && (e.key === 'Enter' || e.key === ' ')) hudAction('xacnhan'); else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') hudAction(e.key === 'ArrowLeft' ? 'vukhitruoc' : 'vukhisau'); else if (e.key === 'Tab') { e.preventDefault(); const l = P.targets, i = (l.indexOf(P.foe) + 1) % l.length; Play.aim(P, l[i]); selectTile(l[i]); } return; }
    if (e.key === 'Escape') { Play.cancel(P); G.sel = null; }
    else if (e.key === 'e' || e.key === 'E') hudAction('hetluot');
    else if (e.key === 't' || e.key === 'T') hudAction('tua');
    else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) tapTile(s);
    else if (e.key === 'f' || e.key === 'F' || e.key === '0') camReset();
    else if (e.key === 'ArrowUp' || e.key === 'w') m = [0, -1]; else if (e.key === 'ArrowDown' || e.key === 's') m = [0, 1];
    else if (e.key === 'ArrowLeft' || e.key === 'a') m = [-1, 0]; else if (e.key === 'ArrowRight' || e.key === 'd') m = [1, 0];
    if (m) selectTile(s ? { x: clamp(s.x + m[0], 0, G.map.w - 1), y: clamp(s.y + m[1], 0, G.map.h - 1) } : { x: 0, y: 0 });
  });
}

// Một khung hình của Play (qua Huong.advance: đứng khi mở bảng / chờ xoay) có tính Hoạt ảnh trận. Lượt địch / NPC: ép P.ff = 0 (= nút Bỏ qua) chỉ trong lời gọi này,
// nên tốc độ tua người chơi đã chọn không bị ghi đè. Tắt: lượt ta cũng chạy liền băng chữ / đi / trận / kỹ năng tới khi xong (cùng cách Bỏ qua; dừng ở bảng Lên cấp, hội thoại, cutscene).
function playAdvance(P, dt) {
  const ff0 = P.ff;
  if (G.animMode !== 'full' && P.S.phase !== 'ta') P.ff = 0;
  Huong.advance(G, Play, R, dt);
  P.ff = ff0;
  if (G.animMode === 'off' && P.S.phase === 'ta' && !G.title && !G.intro && !G.rest && !G.settings && !G.menu && !G.detail && !G.help && !Huong.paused(G, R))
    for (let i = 0; i < 600 && !P.over && !P.levelUp && !P.talk && !P.cut && P.S.phase === 'ta' && (P.banner || P.anim || P.battle || P.cast || P.mode === 'may'); i++) Play.update(P, 1);
}
function step(dt) {
  G.t += dt; SH.uTime.value = G.t;
  if (G.B && G.B.sluice && G.map.trial.open)
    G.B.sluice.position.y = 1.1 * smooth(0, .8, G.t - G.trialAt);
  beginParts();
  updateFX(dt, G.t);
  playAdvance(G.play, dt);         // đứng khi mở bảng / chờ xoay; Hoạt ảnh trận Chỉ lượt mình / Tắt (T13-23)
  if (!HASH.manual) { const w = TuLuu.turnStart(G, Play); if (w && !w.ok) toast(T('save.err.write')); }   // tự lưu đầu lượt ta (B1b)
  cutSync(G.play);                // khoảnh khắc tháp sáng → cutscene theo P.cut (58-cut)
  Anim.sync(G.play, placeOf);   // tua Timeline GSAP tới đồng hồ của Play (54-anim)
  if (G.play.over && !G.ended) { G.ended = true; G.endT = G.t; onBattleEnd(G.play.over); if (G.map.trial && G.play.over.win && G.map.trial.found) trialRecord(G.map); }
  // Hết chiến dịch (tuần 10 mục 3b-2): xong hội thoại kết → cutscene kết game (chapters.json → ending) → màn Hết chiến dịch.
  { const O = G.play.over; if (O && O.saved && O.saved.done && !O.saved.more && !G.cs && !G.csDone && !G.play.levelUp && !(G.outro && G.outro.i < G.outro.lines.length)) cutStart((DATA.chapters && DATA.chapters.ending) || 'ruoc_den'); }
  if (G.cs) cutStep(dt);
  if (G.toast && (G.toast.t += dt) >= G.toast.dur) G.toast = null;
  if (G.play.note && !G.play.battle && !G.play.cast && !G.play.levelUp && (G.play.note.t += dt) >= HUD.NOTE_TIME) G.play.note = null;   // thông báo sau khi dùng kỹ năng
  fogVisibility(G.play);          // sương (59-suong): lưới tầm nhìn phe ta theo vị trí đang vẽ — trước khi vẽ quân
  drawUnits(G.map, G.t, G.play);
  battleFX(G.map, G.play);       // vệt chém / chớp / tia lửa / tiếng trúng ở mốc trúng (55-units)
  skillFX(G.map, G.play, G.t);   // hiệu ứng kỹ năng, đèn lồng của Đăng, đom đóm quanh Linh (57-skillfx)
  fogDraw(dt, G.play, G.t);      // sương tan / dày dần, đèn trong sương, đuốc của map (59-suong)
  { const sk = Anim.shake(G.play, G.t, G.shakeOn, hitDir); FX.shakeX += sk[0]; FX.shakeY += sk[1]; R.flash = Anim.flash(G.play, G.shakeOn); }   // rung camera chốt hạ theo hướng đòn + đảo sáng (Timeline trận); tắt rung → 0
  updateOverlay(G.play, G.t);
  const c = G.cursor; if (G.sel) { const w = tileWorld(G.map, G.sel.x, G.sel.y); c.visible = true; c.position.set(w.x, standY(G.map, G.sel.x, G.sel.y) + .04, w.z); c.material.opacity = .6 + .3 * Math.sin(G.t * 5); } else c.visible = false;
  updateBiomeLook(dt);
  { const pts = []; for (const v of UNITS.views) if (v.u.hp > 0) pts.push([v.x, v.y + .15, v.z], [v.x, v.y + 1.0, v.z]);   // cây không che quân / ô đang chọn (30-cay)
    if (G.sel) { const w = tileWorld(G.map, G.sel.x, G.sel.y); pts.push([w.x, standY(G.map, G.sel.x, G.sel.y), w.z]); }
    updateDeco(G.B.deco, dt, pts); }
  updateCamera(dt);
  updateLights(dt, G.t, CAM.x, CAM.z);
  updateTorchLights(dt, UNITS.torch, CAM.x, CAM.z);
  collectMistLights();
  endParts(); endFX();
}

let _last = 0, _acc = 0, _frames = 0, _slow = 0, _fast = 0, _hold = 0, _back = 12;
let rotateInsets = null;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { _last = now; return; }
  if (now - _last < 10.5) return;
  const raw = (now - _last) / 1000, rdt = Math.min(.05, Math.max(.001, raw)); _last = now; R.frameDt = rdt;
  // Khi chờ xoay, giữ khung nền. resizeRenderer luôn tạo R.safe mới.
  const waiting = Huong.paused(G, R);
  if (waiting && rotateInsets === R.safe) {
    AU.update(rdt);
    return;
  }
  rotateInsets = waiting ? R.safe : null;
  if (G.paused) updateCamera(rdt); else for (let i = 0; i < G.speed; i++) step(rdt);
  R.fade = Math.min(1, R.fade + rdt * 1.6);
  applyCamera(); updateSee(); renderFrame(); HUD.draw();
  if (!G.paused) { audioScene(); AU.update(rdt); }   // nhạc + tiếng nền theo vòng lặp game (tuần 11); không đụng logic / RNG
  if (waiting || raw > 1) { _acc = 0; _frames = 0; return; }
  _acc += raw; _frames++;
  if (_acc >= 2) { // tự hạ độ phân giải khi máy chậm (giữ từ Cinderwatch)
    const ms = _acc / _frames * 1000;
    const ri = R.renderer.info.render;   // #fps (đo trên điện thoại thật, tuần 7 mục 4): fps · ms/khung · độ phân giải vẽ · hệ số chất lượng tự hạ · draw call · tam giác
    R.fpsText = (1000 / ms).toFixed(0) + ' fps ' + ms.toFixed(1) + 'ms  ' + R.iw + 'x' + R.ih + ' q' + R.quality.toFixed(2) + '  calls ' + ri.calls + '  ' + Math.round(ri.triangles / 1000) + 'k tris';
    if (ms > 22.5) { _slow++; _fast = 0; } else { _slow = 0; _fast = ms < 18.6 ? _fast + 1 : 0; }
    _hold -= _acc;
    if (!HASH.noscale) {
      if (_slow >= 2 && R.quality > .55) { R.quality = Math.max(.55, R.quality - .15); resizeRenderer(); _slow = 0; _hold = _back; _back = Math.min(480, _back * 2); }
      else if (_fast >= 3 && R.quality < 1 && _hold <= 0) { R.quality = Math.min(1, R.quality + .15); resizeRenderer(); _fast = 0; }
    }
    _acc = 0; _frames = 0;
  }
}

function boot() {
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches && !HASH.noscale) R.quality = .85;
  R.viewH = 26; R.fitW = 44; R.fitTall = 29; // khung nhìn vừa bàn cờ 12x16
  I18N.load(DATA.i18n); setLang(loadLang(), false);   // chữ cho người chơi (05-i18n) — trước mọi thứ vẽ chữ
  initRenderer(); initMaterials(); resizeRenderer(); initLights(); initFX(); initWeather(); initKits(); HUD.init();
  // Trận: #map=… chạy map thử như trước (không lưu). Còn lại là chiến dịch: nạp bản lưu (lưu tạm > lưu chương) hoặc dựng chiến dịch mới làm nền màn chính.
  G.store = Save.store(null, DATA);
  let S, seed = +(HASH.seed || 1);
  if (HASH.map) {
    const raw = DATA.maps[HASH.map]; if (!raw) throw new Error('không có map ' + HASH.map);
    S = Core.loadMap(raw, DATA);
    if (HASH.thu) Core.fieldTrial(S, HASH.thu, DATA);
    if (HASH.sao === '1' && raw.id === 'cho_ma') Core.fluteTrial(S, DATA);
  } else if (HASH.nghi) {
    // Chạy thẳng lần Nghỉ chân sau chương chN (công cụ chụp / thử): chiến dịch mới "thắng ngay" tới đó, lưu trong sessionStorage.
    G.store = Save.store(chBackend(), DATA);
    const C0 = Save.skipTo(Save.newCampaign(DATA, { seed }), HASH.nghi, DATA); if (!C0 || !C0.rest) throw new Error('không có lần nghỉ sau ' + HASH.nghi);
    G.store.clear('suspend'); G.store.saveChapter(C0);
    const r0 = G.store.resume(); G.campaign = r0.C; S = r0.S; seed = r0.rng; G.chapter = r0.chapter;
  } else if (HASH.ch) {
    // Chạy thẳng một chương (công cụ chụp/thử): chiến dịch mới trong bộ nhớ tạm, không đụng bản lưu thật.
    const i = Save.chapters(DATA).findIndex(c => c.id === HASH.ch); if (i < 0) throw new Error('không có chương ' + HASH.ch);
    G.store = Save.store(chBackend(), DATA);   // tuần 10 mục 3b-2: sessionStorage (riêng tab) thay bộ nhớ → Sang hiệp N tải lại được
    const r0 = HASH.cont ? G.store.resume() : null;
    if (r0 && r0.ok && !r0.done) { G.campaign = r0.C; S = r0.S; seed = r0.rng; G.chapter = r0.chapter; G.title_resumed = !!r0.resumed; if (!r0.resumed && !r0.C.rest) G.intro = { ch: G.chapter, i: 0 }; }
    else {
    if (!HASH.cont) { G.store.clear('suspend'); G.store.clear('chapter'); }
    const C = Object.assign(Save.newCampaign(DATA, { seed, skillProgress: HASH.skilltree === '1' }), { chapter: i });
    if (HASH.den) C.record = [{ chapter: 'thu', turns: 0, chests: +HASH.den | 0, kept: +HASH.den | 0, villages: 0, money: 0 }];   // #den=N: thử với N đèn lồng của dân (Ch.8, tuần 10 mục 3a)
    const st = Save.begin(Save.envChapter(C), DATA);
    G.campaign = C; S = st.S; seed = st.rng; G.chapter = st.chapter;
    // #round=N (chương nhiều hiệp, tuần 10 mục 3b): vào thẳng hiệp N (dựng hiệp trước rồi Save.nextRound — công cụ chụp / thử).
    for (let k = 1; HASH.round && k < +HASH.round; k++) { const n = Save.nextRound(C, S, DATA); if (!n) break; S = n; }
    G.store.saveChapter(C);
    if (!HASH.skip) G.intro = { ch: G.chapter, i: 0 };
    }
  } else {
    const r = G.store.resume(), usable = r.ok && !r.done;
    const C = usable ? r.C : Save.newCampaign(DATA), st = usable ? r : Save.begin(Save.envChapter(C), DATA);
    G.campaign = C; S = st.S; seed = st.rng; G.chapter = st.chapter || null; G.title_resumed = !!(usable && r.resumed);
    const errors = r.errors || [];
    G.title = HASH.go && usable ? null : { hasSave: usable, resumed: usable && r.resumed, done: !!(r.ok && r.done), more: r.ok && r.done && r.C ? r.C.more || null : null, lanterns: r.ok && r.done ? Save.lanterns(r.C) : 0, errors, codes: r.codes || [], confirm: null, a2hs: a2hsWanted(),
      C: r.ok && r.C ? r.C : C, book: null };   // Sổ tay xem từ màn chính: bản lưu thật, kể cả khi đã hết chiến dịch
    if (!G.title && !G.title_resumed && G.chapter) G.intro = { ch: G.chapter, i: 0 };   // vào chương mới (Chơi mới / Chương sau): màn chương trước
    if (HASH.go) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  // Nghỉ chân đang chờ (tuần 10 mục 4): lần tải này dựng cảnh của lần nghỉ (cảnh 3D, tuần 11 mục 2), màn chương để lần tải sau (Lên đường).
  const resting = !!(G.campaign && !G.title_resumed && Save.restOf(G.campaign, DATA));
  if (resting) { S = Save.restScene(G.campaign, DATA); G.intro = null; }
  G.map = S;
  if (HASH.biome) S.biome = HASH.biome;
  const rsc = resting && S.set ? DATA.nghi_chan.scenes[Save.restOf(G.campaign, DATA).scene] : null;   // cảnh 3D Nghỉ chân (tuần 11 mục 2, 59-nghi)
  const B = G.B = rsc ? buildRestBoard(S, rsc, +(HASH.seed || 1)) : buildGridBoard(S, +(HASH.seed || 1));
  R.scene.add(B.group); activateGridBoard(B);
  G.play = Play.create(S, DATA, seed); Play.setSpeed(G.play, loadSpeed());
  const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  setShake(loadPref('shake', !reduceMotion), false); setSound(loadPref('sound'), false); setMusic(loadPref('music'), false); setAutoEnd(loadPref('autoend'), false); loadOrient(); setFontBig(loadPref('fontBig', false), false); setAnimMode(loadAnimMode(), false);
  G.play.previewMove = loadPref('previewMove', false);
  R.touch = !HASH.manual && matchMedia('(pointer: coarse)').matches;
  if (S.chapter) G.play.banner.chapter = S.chapter;   // băng đầu trận: tên chương · Lượt N (chữ ghép ở HUD.bannerText)
  if (S.goal) { G.play.banner.sub = 'goal'; G.play.banner.dur = 2.6; }
  if (S.mode === 'deadzone') { G.play.banner.sub = 'deadZone'; G.play.banner.dur = 2.6; }
  if (G.title || G.intro || resting) G.play.banner.t = 0;
  if (S.flute || S.trial) {
    G.portraitOk = true; G.play.banner = null;
    const [x, y] = S.flute ? S.flute.cuoi : [S.units[0].x, S.units[0].y];
    Play.tap(G.play, x, y); Play.tap(G.play, x, y); G.sel = { x, y };
  }
  initUnitViews(S); initOverlay(); initFogView(S); G.cursor = makeTileCursor(); initInput();
  if (resting && !G.title) restEnter();
  window.addEventListener('resize', resizeRenderer);
  window.addEventListener('orientationchange', () => setTimeout(resizeRenderer, 120));
  // iOS Safari đôi khi chậm / bỏ sót sự kiện khi xoay máy: bắt thêm sau 400 ms, 1 s và kiểm cỡ cửa sổ mỗi nửa giây.
  window.addEventListener('orientationchange', () => { setTimeout(resizeRenderer, 400); setTimeout(resizeRenderer, 1000); });
  try { const mq = matchMedia('(orientation: portrait)'); (mq.addEventListener ? mq.addEventListener('change', resizeRenderer) : mq.addListener(resizeRenderer)); } catch (e) {}
  setInterval(() => { const d = Math.min(window.devicePixelRatio || 1, 3); if (Math.floor(window.innerWidth * d) !== R.dw || Math.floor(window.innerHeight * d) !== R.dh) resizeRenderer(); }, 500);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeRenderer);
  R.canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  R.canvas.addEventListener('webglcontextrestored', () => location.reload());
  const luuAn = () => { if (!HASH.manual) TuLuu.hidden(G, Play); };
  window.addEventListener('pagehide', luuAn);
  document.addEventListener('visibilitychange', () => { if (document.hidden) luuAn(); AU.setPaused(document.hidden); if (!document.hidden) _last = performance.now(); });   // tab ẩn: dừng âm thanh (tuần 11)
  // Móc cho công cụ (tools/cdp.js, tools/record.js): __vd, giữ tên cũ __cw để công cụ Cinderwatch vẫn chạy.
  window.__vd = window.__cw = { G, R, CAM, pickAt, pickUnit, unitScreen, camRotate, UNITS, FOGV, fogShow, fogVisibility, fogDraw, decoHides, LT, FX, AU, Core, Play, Save, OVL, DATA, Anim, restEnter, restAction, step, pickTile, screenOfTile, selectTile, tapTile, hudAction, HUD, seeTargets, cutStart, cutSkip, tick(dt, render) { R.frameDt = dt; step(dt); R.fade = 1; applyCamera(); updateSee(); if (render) renderFrame(); HUD.draw(); } };
  if (HASH.sel) { const [x, y] = HASH.sel.split(',').map(Number); selectTile({ x, y }); }
  if (HASH.ff) { const n = Math.round(+HASH.ff * 30); for (let i = 0; i < n; i++) step(1 / 30); R.fade = 1; }
  if (HASH.cam) window.__vd.lock = HASH.cam.split(',').map(Number);
  const ld = document.getElementById('load'); if (ld) ld.remove();
  if (HASH.manual) return;
  _last = performance.now();
  requestAnimationFrame(frame);
}
function start() {
  try { boot(); }
  catch (e) { const ld = document.getElementById('load'), msg = (window.__BOOT && window.__BOOT['boot.fail']) || T('boot.fail'); if (ld) ld.innerHTML = msg.replace(/</g, '&lt;') + '<br><small>' + String(e.message || e).replace(/</g, '&lt;') + '</small>'; throw e; }
}
if (HASH.manual || HASH.ff) start(); else requestAnimationFrame(() => setTimeout(start, 0));
