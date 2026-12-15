// CHROME=/usr/bin/chromium timeout 300 node tools/qa_danger.js
// Dùng thao tác cảm ứng thật qua CDP và HTML đã build trên origin thử.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 },
      isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e); });
    await page.route('http://127.0.0.1/index.html', route => route.fulfill({
      path: path.resolve(__dirname, '../index.html'), contentType: 'text/html'
    }));
    await page.goto('http://127.0.0.1/index.html#ch=ch1&skip=1&lang=vi&seed=42');
    const waitButton = act => page.waitForFunction(id => window.__vd?.HUD.btns.some(b => b.act === id), act);
    const tap = async act => {
      await waitButton(act);
      const xy = await page.evaluate(id => {
        const b = __vd.HUD.btns.find(b => b.act === id);
        return [(b.x + b.w / 2) / __vd.R.dpr, (b.y + b.h / 2) / __vd.R.dpr];
      }, act);
      await page.touchscreen.tap(...xy);
    };
    await waitButton('vandoc'); console.log('Đã hiện nút chơi dọc');
    const frames = await page.evaluate(async () => {
      const { R, G } = __vd, before = R.renderer.info.render.frame, t = G.t;
      for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame);
      return [R.renderer.info.render.frame - before, G.t - t];
    });
    assert.deepEqual(frames, [0, 0]);
    await tap('vandoc');
    await waitButton('vungnguyhiem');
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const a = { x: 110, y: 320, id: 1 }, b = { x: 230, y: 350, id: 2 };
    await touch('touchStart', [a, b]);
    await touch('touchEnd', []);
    assert.deepEqual(await page.evaluate(() => [__vd.CAM.touching, !!__vd.G.sel]), [0, false]);
    await page.evaluate(() => { __vd.G.play.banner = null; });
    await tap('vungnguyhiem');
    const overlap = await page.evaluate(() => {
      const { Play, Core, G, DATA } = __vd, P = G.play, S = P.S;
      const expected = new Map();
      const units = S.units.filter(o => o.side !== 'dich' || (o.hp > 0 && Core.seenBy(S, 'ta', o, DATA)));
      if (units.length === S.units.length) throw new Error('Cần địch trong sương để kiểm tra');
      for (const u of units.filter(o => o.side === 'dich'))
        for (const i of Core.threatTiles({ ...S, units }, u, DATA)) expected.set(i, (expected.get(i) || 0) + 1);
      const actual = Play.dangerCounts(P);
      return [P.danger, actual.size === expected.size && [...expected].every(([i,n]) => actual.get(i) === n),
        [...actual.values()].filter(n => n > 1).length];
    });
    assert.ok(overlap[0] && overlap[1] && overlap[2] > 0, JSON.stringify(overlap));
    await page.setViewportSize({ width: 844, height: 390 });
    await waitButton('tua');
    await page.evaluate(() => { __vd.G.toast = null; });
    await page.screenshot({ path: path.join(__dirname, 'shots/danger.png') });
    await tap('vungnguyhiem');
    assert.equal(await page.evaluate(() => __vd.Play.dangerCounts(__vd.G.play).size), 0);
    assert.deepEqual(errors, []);
    console.log('Chờ xoay, chụm hai ngón, đổi hướng, bật/tắt vùng nguy hiểm OK. Số ô chồng tầm:', overlap[2]);
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
