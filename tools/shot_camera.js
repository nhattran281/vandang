// ===== Vân Đăng · Ảnh kiểm camera nhìn xuyên vật che (tuần 7 mục 4) =====
// Đặt một quân sau vật che (nhà tranh Ch.1, sườn cao 2 bậc Ch.3), chọn quân đó, chụp TẮT / BẬT nhìn xuyên (G.seeOff) ở màn dọc và ngang;
// Ch.3 màn ngang chụp thêm ở góc cũ 38° (trước khi camera tự ngẩng) để thấy vách che. Đồng hồ tua tay (#manual) → ảnh tất định.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_camera.js   → tools/shots/cam-*.png
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const CASES = [
  { id: 'ch1-nha-doc', ch: 'ch1', w: 390, h: 844, put: [2, 7] },        // sau nhà (2,8) khi nhìn dọc
  { id: 'ch1-nha-ngang', ch: 'ch1', w: 844, h: 390, put: [1, 7] },      // sau nhà (2,8) khi nhìn ngang
  { id: 'ch3-suon-ngang38', ch: 'ch3', w: 844, h: 390, put: [8, 6], elev: 38 },   // góc cũ: sườn cột 9 che cột 8
  { id: 'ch3-suon-ngang', ch: 'ch3', w: 844, h: 390, put: [8, 6] },
];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  for (const C of CASES) for (const see of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: C.w, height: C.h }, deviceScaleFactor: 2 }), page = await ctx.newPage();
    page.on('pageerror', e => errors.push(C.id + ': ' + e.message));
    await page.goto('file://' + ROOT + '/index.html#manual=1&skip=1&seed=3&ch=' + C.ch);
    await page.waitForFunction(() => window.__vd && window.__vd.G.play);
    await page.evaluate(([C, see]) => {
      const V = window.__vd, P = V.G.play, S = P.S; P.banner = null; V.G.seeOff = !see;
      if (C.elev) V.G.map._elevL = C.elev * Math.PI / 180;
      const u = S.units.find(o => o.side === 'ta' && o.tpl !== 'dang' && o.tpl !== 'linh') || S.units.find(o => o.side === 'ta');
      u.x = C.put[0]; u.y = C.put[1]; P.ver++; V.selectTile({ x: u.x, y: u.y });
      for (let i = 0; i < 90; i++) V.tick(1 / 30, false);
      V.tick(1 / 30, true);
    }, [C, see]);
    await page.screenshot({ path: path.join(OUT, `cam-${C.id}-${see ? 'xuyen' : 'tat'}.png`) });
    await ctx.close();
  }
  await browser.close();
  console.log(errors.length ? 'LỖI:\n  ' + errors.join('\n  ') : `ok ${CASES.length * 2} ảnh → tools/shots/cam-*.png`);
  process.exit(errors.length ? 1 : 0);
})();
