// ===== Vân Đăng · QA xoay camera + chạm hình quân (tuần 12) =====
// Chạy: CHROME=/usr/bin/google-chrome timeout 240 node tools/qa_xoay.js [ch8] [dọc|ngang]
// Kiểm trong trình duyệt: nút ↺ ↻ có trên HUD và chạm thật làm camera xoay 90° (tới đủ 360° về vị trí cũ); ở mỗi góc 0/90/180/270°
// mọi ô nằm trong màn hình chạm trúng đúng ô (pickTile); chạm vào thân từng quân chọn đúng ô quân đứng (pickAt); nút Góc gốc về 0.
// Ảnh: tools/shots/xoay-<chương>-<góc>.png. Thoát mã 1 nếu có ô / quân chạm sai hoặc lỗi console.
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const CH = process.argv[2] || 'ch8', LAND = process.argv[3] === 'ngang', [VW, VH] = LAND ? [844, 390] : [390, 844];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/GPU stall|ReadPixels/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
  await page.goto('file://' + ROOT + `/index.html#ch=${CH}&seed=42`); await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 60000 }); await sleep(1500);
  const ev = (f, a) => page.evaluate(f, a), tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] }); await sleep(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150); };
  const btn = act => ev(a => { const V = window.__vd, k = V.R.cssW / V.R.dw; V.HUD.draw(); const b = V.HUD.btns.find(b => b.act === a); return b ? [(b.x + b.w / 2) * k, (b.y + b.h / 2) * k, b.w * k, b.h * k] : null; }, act);
  for (let i = 0; i < 3 && await ev(() => !!window.__vd.G.intro); i++) { const b = await btn('vaotran'); if (b) await tap(b[0], b[1]); await sleep(800); }   // qua màn chương
  for (let i = 0; i < 20 && await ev(() => { const P = window.__vd.G.play; return P.S.phase !== 'ta' || window.__vd.Play.busy(P); }); i++) await sleep(500);
  const yawOff = () => ev(() => +(window.__vd.CAM.yawOff * 180 / Math.PI).toFixed(1)), settle = async () => { for (let i = 0; i < 40; i++) { await sleep(150); if (await ev(() => Math.abs(window.__vd.CAM.yawOff - window.__vd.CAM.yawTo) < .002)) return; } };
  let fails = 0; const bad = m => { fails++; console.log('LỖI:', m); }, ok = m => console.log('ok  ', m);
  const R = await btn('xoay_phai'), L = await btn('xoay_trai'); if (!R || !L) { bad('thiếu nút xoay trên HUD'); } else { if (R[2] < 44 || R[3] < 44) bad('nút xoay nhỏ hơn 44 px'); ok(`nút xoay ↺ ↻ ${Math.round(R[2])}×${Math.round(R[3])} px`); }
  for (let k = 0; k < 4; k++) {
    await settle(); const ang = await yawOff(); await page.screenshot({ path: path.join(OUT, `xoay-${CH}-${Math.round(ang)}.png`) });
    // chạm mọi ô nằm trong màn hình (trừ dưới nút HUD)
    const r = await ev(() => { const V = window.__vd, S = V.G.map; let n = 0, miss = []; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const [sx, sy] = V.screenOfTile(x, y); if (sx < 8 || sy < 8 || sx > V.R.cssW - 8 || sy > V.R.cssH - 8 || V.HUD.hit(sx, sy)) continue; n++; const p = V.pickTile(sx, sy); if (!p || p.x !== x || p.y !== y) miss.push([x, y]); } return { n, miss }; });
    if (r.miss.length) bad(`góc ${ang}°: ${r.miss.length}/${r.n} ô không chạm được ${JSON.stringify(r.miss.slice(0, 8))}`); else ok(`góc ${ang}°: ${r.n} ô chạm đúng`);
    // chạm thân từng quân: chọn đúng ô quân đứng
    const q = await ev(() => { const V = window.__vd; let n = 0, miss = []; for (const v of V.UNITS.views) { const u = v.u; if (!u || u.hp <= 0 || v.hidden) continue; const sp = V.unitScreen(u); if (!sp) continue; const [sx, sy] = sp; if (sx < 8 || sy < 8 || sx > V.R.cssW - 8 || sy > V.R.cssH - 8 || V.HUD.hit(sx, sy)) continue; n++; const p = V.pickAt(sx, sy); if (!p || p.x !== u.x || p.y !== u.y) miss.push([u.tpl, u.x, u.y, p && [p.x, p.y]]); } return { n, miss }; });
    if (q.miss.length) bad(`góc ${ang}°: chạm thân ${q.miss.length}/${q.n} quân sai ô ${JSON.stringify(q.miss.slice(0, 6))}`); else ok(`góc ${ang}°: ${q.n} quân chạm thân đúng ô`);
    const b = await btn('xoay_phai'); await tap(b[0], b[1]);
  }
  await settle(); const a360 = await yawOff(); if (Math.abs(a360) > .5 && Math.abs(a360 - 360) > .5) bad('sau 4 lần ↻ phải về 0° / 360°, được ' + a360); else ok('4 lần ↻ = 360° (gộp về ' + a360 + '°)');
  { const b = await btn('xoay_phai'); await tap(b[0], b[1]); await settle(); }
  const g = await btn('xoay_goc'); if (!g) bad('phải hiện nút Góc gốc khi đã xoay 90°'); if (!g) ok('không hiện Góc gốc khi chưa lệch góc'); else { await tap(g[0], g[1]); await settle(); const a = await yawOff(); if (Math.abs(a) > .5 && Math.abs(a - 360) > .5 && a % 360) bad('Góc gốc không về 0: ' + a); else ok('Góc gốc về ' + a + '°'); }
  const l = await btn('xoay_trai'); await tap(l[0], l[1]); await settle(); const al = await yawOff(); if (Math.abs(al + 90) > .5 && Math.abs(al - 270) > .5) bad('↺ phải −90°, được ' + al); else ok('↺ −90°');
  // vặn hai ngón: hai ngón quay quanh tâm màn hình 40° cùng chiều kim đồng hồ → camera xoay cùng chiều
  const y0 = await ev(() => window.__vd.CAM.yawOff), cx = VW / 2, cy = VH / 2, P = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const two = async a => cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: P(a, 90)[0], y: P(a, 90)[1], id: 0 }, { x: P(a + Math.PI, 90)[0], y: P(a + Math.PI, 90)[1], id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: P(0, 90)[0], y: P(0, 90)[1], id: 0 }, { x: P(Math.PI, 90)[0], y: P(Math.PI, 90)[1], id: 1 }] });
  for (let i = 1; i <= 10; i++) { await two(i * 4 * Math.PI / 180); await sleep(30); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(300);
  const y1 = await ev(() => window.__vd.CAM.yawOff), dg = (y1 - y0) * 180 / Math.PI; if (dg < 25 || dg > 55) bad('vặn hai ngón 40° cùng chiều kim đồng hồ phải xoay khoảng +40°, được ' + dg.toFixed(1)); else ok('vặn hai ngón +' + dg.toFixed(1) + '°');
  await page.screenshot({ path: path.join(OUT, `xoay-${CH}-vặn.png`) });
  if (errs.length) { bad('lỗi console: ' + errs.slice(0, 3).join(' | ')); }
  console.log(fails ? `${fails} lỗi` : 'qa_xoay đạt'); await Promise.race([browser.close(), sleep(5000)]); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
