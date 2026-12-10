// QA camera màn thấp (C1, #47): ô thuyền Ch.1 và quân ta phải nằm trong khung, tránh vùng HUD (thanh trên 54, dưới 50, cột nút phải 100 CSS px) ở màn ngang thấp.
// Cần Playwright + Chrome (CHROME=/đường/dẫn). Chạy: CHROME=/usr/bin/google-chrome timeout 240 node tools/qa_cam_man_thap.js ; không nằm trong test_*.js vì cần trình duyệt.
const path = require('path'), assert = require('assert'), { chromium } = require('playwright');
const FILE = 'file://' + path.join(__dirname, '..', 'index.html') + '#ch=ch1&skip=1&lang=vi&seed=3';
const SIZES = [[360, 640], [390, 844], [844, 390], [667, 375], [667, 280], [844, 280]];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0;
  for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await ctx.newPage();
    await page.goto(FILE); await page.waitForFunction(() => window.__vd && __vd.G.play && !__vd.G.title);
    const r = await page.evaluate(() => { const V = __vd; for (let i = 0; i < 240; i++) V.tick(1 / 30, false); V.tick(1 / 30, true);
      const S = V.G.map, f = (x, y) => V.screenOfTile(x, y); return { W: V.R.cssW, H: V.R.cssH, boats: S.exits.map(([x, y]) => f(x, y)), ta: S.units.filter(u => u.side === 'ta').map(u => f(u.x, u.y)) }; });
    const short = w > h && h < 340, [l, t, rr, bb] = short ? [10, 54, 100, 50] : [0, 0, 0, 0];
    const ok = ([x, y]) => x >= l && x <= r.W - rr && y >= t && y <= r.H - bb;
    const miss = [...r.boats.map((p, i) => ['thuyền' + i, p]), ...r.ta.map((p, i) => ['quân' + i, p])].filter(([, p]) => !ok(p));
    console.log(`${w}x${h}: ${miss.length ? 'LỖI ' + JSON.stringify(miss) : 'đạt'}`); bad += miss.length;
    await ctx.close();
  }
  await b.close(); assert.strictEqual(bad, 0, bad + ' điểm ngoài khung'); console.log('camera màn thấp đạt');
})().catch(e => { console.error(e.message); process.exit(1); });
