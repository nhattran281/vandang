// ===== Vân Đăng · Chụp ảnh cảnh 3D Nghỉ chân (tuần 11 mục 2, GDD 9.3) =====
// Mở bản build trong Chrome không giao diện (390×844 dọc; thêm 844×390 ngang cho Ch.1), vào #nghi=chN, bỏ cảnh mở, chụp vào
// tools/shots/nghi3d-chN.png (màn Nghỉ chân chính, đủ nút). Ghi số draw call / tam giác của khung. Mọi bước có timeout; lỗi console → mã 1.
// Chạy: CHROME=/usr/bin/google-chrome timeout 280 node tools/shot_nghi.js [index.html]   ·   NGHI_ONLY=ch1,ch5 chỉ chụp vài cảnh
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_nghi: quá 270 s, dừng'); process.exit(2); }, 270000).unref();
const ONLY = (process.env.NGHI_ONLY || '').split(',').filter(Boolean);
const READY = `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); for (let i = 0; i < 90; i++) V.step(1 / 30); V.HUD.draw();
  const r = V.R.renderer.info.render; return { ok: !!G.rest && !G.cs && !!G.B.rest, set: G.map.set, biome: G.map.biome, deco: G.B.deco.n, calls: r.calls, tris: r.triangles }; })()`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], bad = [];
  async function shot(name, hash, vp) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + '#' + hash);
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    await page.waitForTimeout(400);
    const r = await page.evaluate(READY);
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => { const i = __vd.R.renderer.info.render; return { calls: i.calls, tris: i.triangles }; });
    await page.screenshot({ path: path.join(OUT, `nghi3d-${name}.png`) });
    console.log('shot', name, JSON.stringify(Object.assign(r, info)));
    if (!r.ok) bad.push(name);
    await ctx.close();
  }
  for (let n = 1; n <= 7; n++) if (!ONLY.length || ONLY.includes('ch' + n)) await shot('ch' + n, `nghi=ch${n}&lang=vi`, { width: 390, height: 844 });
  if (!ONLY.length || ONLY.includes('ngang')) await shot('ngang', 'nghi=ch1&lang=en', { width: 844, height: 390 });
  await browser.close();
  if (errors.length) console.log('LỖI CONSOLE:\n  ' + errors.join('\n  '));
  if (bad.length) console.log('KHÔNG DỰNG ĐƯỢC:', bad.join(', '));
  process.exit(errors.length || bad.length ? 1 : 0);
})();
