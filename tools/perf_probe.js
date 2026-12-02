// ===== Vân Đăng · Đo hiệu năng (tuần 6 mục 3, checklist P1–P4 trong tools/CHECKLIST-0.1.md) =====
// Mở Ch.1 ở 390×844 (DPR 3), giả lập máy yếu (CPU chậm ×4), cho một quân ta đánh rồi hết lượt để lượt địch phát trận ở x1;
// trong lúc đó đo thời gian JS mỗi khung của phần logic + hoạt ảnh (step) và HUD (HUD.draw), cùng draw call / tam giác / bộ nhớ GPU.
// Chrome không giao diện vẽ bằng SwiftShader (CPU) nên thời gian vẽ WebGL và FPS KHÔNG đại diện cho điện thoại (playtest-bot.md);
// số đáng tin là JS/khung, draw call, tam giác và việc tự hạ độ phân giải (R.quality).
// Chạy: CHROME=/usr/bin/google-chrome timeout 120 node tools/perf_probe.js [ch1|ch2|ch3]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const CH = process.argv[2] || 'ch1';   // tuần 7 mục 4: chọn chương (ch3 nặng nhất)
  await page.goto('file://' + ROOT + '/index.html#ch=' + CH + '&skip=1&seed=5');
  await page.waitForFunction(() => window.__vd && window.__vd.G.play);
  // Bọc step / HUD.draw để đo thời gian JS (không đổi hành vi).
  await page.evaluate(() => {
    const V = window.__vd, M = window.__perf = { step: [], hud: [], gap: [] }; let last = performance.now();
    const st = V.HUD.draw.bind(V.HUD); V.HUD.draw = () => { const t = performance.now(); st(); M.hud.push(performance.now() - t); M.gap.push(t - last); last = t; };
    const P = V.Play, adv = P.advance; P.advance = (p, dt) => { const t = performance.now(); adv(p, dt); M.step.push(performance.now() - t); };
    V.G.play.banner = null;
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // Lượt ta: Trấn đánh lính gần nhất nếu với tới, rồi Hết lượt → lượt địch phát ở x1.
  await page.evaluate(() => { const V = window.__vd, P = V.G.play; V.hudAction('hetluot'); });
  await page.evaluate(() => { window.__perf.step.length = 0; window.__perf.hud.length = 0; window.__perf.gap.length = 0; });
  await sleep(12000);
  const r = await page.evaluate(() => {
    const V = window.__vd, M = window.__perf, i = V.R.renderer.info, q = a => { const s = a.slice().sort((x, y) => x - y); return { avg: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2), p95: +s[Math.floor(s.length * .95)].toFixed(2), max: +s[s.length - 1].toFixed(2), n: s.length }; };
    return { stepMs: q(M.step), hudMs: q(M.hud), frameGapMs: q(M.gap), quality: V.R.quality, render: V.R.iw + 'x' + V.R.ih, calls: i.render.calls, tris: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures,
      battles: V.G.play.lastFight ? 1 : 0, phase: V.G.play.S.phase, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
  });
  r.chapter = CH; r.htmlBytes = fs.statSync(path.join(ROOT, 'index.html')).size; r.errors = errors; r.cpuThrottle = 4;
  console.log(JSON.stringify(r, null, 1));
  fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'shots', 'perf-' + CH + '.json'), JSON.stringify(r, null, 1));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
