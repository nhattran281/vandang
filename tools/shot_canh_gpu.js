// ===== Vân Đăng · Chụp cảnh nền Ch.2 (Bến đò sương) bằng GPU thật của máy =====
// Mở bản build trong Chromium CÓ tăng tốc GPU (cửa sổ thật, ANGLE d3d11 trên Windows), đọc chuỗi renderer WebGL trước khi vẽ:
// không phải AMD/Radeon (vd SwiftShader / phần mềm) → dừng, mã thoát 3. Chụp Ch.2 dọc 390×844 và ngang 844×390,
// lúc vào trận ("dau") và giữa trận ("giua": hết lượt 2 lần cho địch tiến lên), thêm một ảnh đồ hoạ nhẹ (R.lite) mỗi khung.
// Ghi số draw call (renderer.info, khung nhẹ nhất/nặng nhất trong 12 khung) → tools/shots/canh/ch2/<nhãn>.json.
// Chạy (Windows, trong thư mục repo): node tools/shot_canh_gpu.js [index.html] [nhãn]
//   CHROME=<đường dẫn chrome.exe> nếu không dùng Chromium của Playwright. GPU_RE=regex nếu GPU khác AMD.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots', 'canh', 'ch2'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html')), TAG = process.argv[3] || 'sau';
const VIEWS = [{ id: 'doc', w: 390, h: 844 }, { id: 'ngang', w: 844, h: 390 }];
const GPU_RE = new RegExp(process.env.GPU_RE || 'AMD|Radeon', 'i');
setTimeout(() => { console.error('shot_canh_gpu: quá 180 s, dừng'); process.exit(2); }, 180000).unref();

(async () => {
  const browser = await chromium.launch({ headless: false, executablePath: process.env.CHROME || undefined,
    args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
  // 1) kiểm tra GPU trước khi vẽ bất cứ gì
  const p0 = await browser.newPage();
  const gpu = await p0.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    if (!gl) return 'KHÔNG CÓ WEBGL'; const x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) + ' | ' + gl.getParameter(x.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.RENDERER); });
  console.log('RENDERER: ' + gpu);
  if (/swiftshader|software|llvmpipe|basic render/i.test(gpu) || !GPU_RE.test(gpu)) { console.error('DỪNG: không phải GPU AMD/Radeon → không chụp'); await browser.close(); process.exit(3); }
  await p0.close();

  const errors = [], stats = { tag: TAG, renderer: gpu, bytes: fs.statSync(FILE).size, shots: [] };
  const calls = page => page.evaluate(() => { const V = __vd, i = V.R.renderer.info.render, c = [];
    for (let k = 0; k < 12; k++) { V.tick(1 / 60, true); c.push(i.calls); } return [Math.min(...c), Math.max(...c)]; });
  for (const V of VIEWS) {
    const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${V.id}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${V.id}: ${e.message}`));
    await page.goto('file:///' + FILE.replace(/\\/g, '/') + '#ch=ch2&lang=vi&seed=3&skip=1');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 40000 });
    await page.evaluate(() => { const V = __vd, G = V.G; G.intro = null; G.play.banner = null; G.play.tut = null; if (V.R.cssH > V.R.cssW) V.hudAction('vandoc'); });   // dọc: bỏ màn 'Xoay ngang để vào trận'
    await page.waitForTimeout(2000);
    const shot = async (moc, extra) => { const f = `${TAG}-${V.id}-${moc}.png`; await page.screenshot({ path: path.join(OUT, f) });
      const c = await calls(page); stats.shots.push(Object.assign({ view: V.id, moc, file: f, calls: c }, extra || {})); console.log(JSON.stringify(stats.shots[stats.shots.length - 1])); };
    await shot('dau');
    // giữa trận: hết lượt ta 2 lần, chạy khung cho tới khi về lượt ta (địch đã tiến)
    for (let r = 0; r < 2; r++) {
      const ok = await page.evaluate(() => { const V = __vd, P = V.G.play; V.G.sel = null; return V.Play.endTurn(P); });
      if (!ok) { errors.push(`${V.id}: không hết lượt được`); break; }
      await page.waitForFunction(() => { const V = __vd, P = V.G.play; for (let k = 0; k < 90; k++) V.tick(1 / 30, false);
        if (P.levelUp || P.talk) V.hudAction('tiep'); if (P.cut) V.hudAction('bo_cut'); if (V.G.cs) V.hudAction('bo_cs'); return P.over || (P.S.phase === 'ta' && !V.Play.busy(P)); }, null, { timeout: 60000, polling: 50 }).catch(() => errors.push(`${V.id}: chờ lượt địch quá lâu`));
    }
    await page.waitForTimeout(1500);
    await shot('giua', await page.evaluate(() => ({ turn: __vd.G.play.S.turn })));
    await page.evaluate(() => { __vd.R.lite = 1; }); await page.waitForTimeout(600);
    await shot('lite'); await page.evaluate(() => { __vd.R.lite = 0; });
    await ctx.close();
  }
  await browser.close();
  stats.errors = errors;
  fs.writeFileSync(path.join(OUT, `${TAG}.json`), JSON.stringify(stats, null, 1));
  console.log('index.html', stats.bytes, 'byte');
  if (errors.length) { console.error('LỖI:\n' + errors.join('\n')); process.exit(1); }
})();
