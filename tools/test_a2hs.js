// ===== Vân Đăng · Kiểm tra cài lên Màn hình chính (C2, 09/12) =====
// Playwright + Chrome không giao diện, mở index.html (file://) và kiểm:
//   · <link rel=manifest> (data URL) tải được, JSON hợp lệ: display standalone, orientation landscape, màu = meta theme-color, icon 192 + 512 là PNG đúng cỡ
//   · <link rel=apple-touch-icon> 180×180 PNG; các meta apple-mobile-web-app-* còn nguyên
//   · dòng nhắc ở màn chính: chỉ khi navigator.standalone === false (iOS Safari) — không hiện khi undefined (trình duyệt khác) hay true (đã cài);
//     nút ✕ ≥ 44 px, tắt thì nhớ trong localStorage (vandang.a2hs = 0) và không hiện lại; không hiện khi đang trong trận / #manual
// Chạy: CHROME=/usr/bin/google-chrome timeout 240 node tools/test_a2hs.js
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), html = process.env.QA_A2HS_HTML || path.join(ROOT, 'index.html');
const http = process.env.QA_A2HS_HTTP === '1';
const URL = http ? 'http://127.0.0.1/index.html' : 'file://' + html;
const chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()]
  .find(file => fs.existsSync(file));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : ' LỖI  ') + m); if (!c) fails++; };
const hasBtn = page => page.evaluate(() => { const b = __vd.HUD.btns.find(x => x.act === 'tat_a2hs'); return b ? { w: b.w, h: b.h, x: b.x, y: b.y } : null; });
(async () => {
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  const open = async (hash, { standalone, viewport = { width: 844, height: 390 } } = {}) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await ctx.newPage();
    // Cloud chặn file://. Dùng cùng HTML dưới origin loopback để kiểm localStorage.
    if (http) await ctx.route(URL, route => route.fulfill({ path: html, contentType: 'text/html' }));
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    if (standalone !== undefined) await page.addInitScript(v => Object.defineProperty(navigator, 'standalone', { get: () => v }), standalone);
    await page.goto(URL + hash); await page.waitForFunction(() => window.__vd && __vd.G.title !== undefined && (!!__vd.G.title || !!__vd.G.play)); await page.waitForTimeout(600);
    await page.evaluate(() => __vd.HUD.draw());
    return { ctx, page };
  };
  // 1) manifest + icon
  { const { ctx, page } = await open('#lang=en&seed=3');
    const r = await page.evaluate(async () => {
      const m = document.querySelector('link[rel=manifest]'), a = document.querySelector('link[rel=apple-touch-icon]');
      const mf = m ? await (await fetch(m.href)).json() : null;
      const dim = src => new Promise(res => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res(null); i.src = src; });
      return { mf, mfHref: m && m.href.slice(0, 40), apple: a && { sizes: a.sizes.value, dim: await dim(a.href) }, icons: mf ? await Promise.all(mf.icons.map(i => dim(i.src))) : [],
        theme: document.querySelector('meta[name=theme-color]').content, meta: ['apple-mobile-web-app-capable', 'apple-mobile-web-app-status-bar-style', 'apple-mobile-web-app-title'].map(n => !!document.querySelector('meta[name=' + n + ']')) };
    });
    ok(!!r.mf, 'manifest tải được (' + r.mfHref + '…)');
    if (r.mf) {
      ok(r.mf.display === 'standalone' && r.mf.orientation === 'landscape', 'display standalone, orientation landscape');
      ok(r.mf.theme_color === r.theme && r.mf.background_color === r.theme, 'màu manifest = meta theme-color ' + r.theme);
      ok(r.mf.name && r.mf.short_name, 'name / short_name: ' + r.mf.name + ' / ' + r.mf.short_name);
      ok(r.mf.icons.length === 2 && r.icons[0] && r.icons[0].join() === '192,192' && r.icons[1].join() === '512,512' && r.mf.icons.every(i => i.type === 'image/png'), 'icon manifest 192 + 512 PNG giải mã đúng cỡ');
    }
    ok(r.apple && r.apple.sizes === '180x180' && r.apple.dim && r.apple.dim.join() === '180,180', 'apple-touch-icon 180×180 PNG');
    ok(r.meta.every(Boolean), 'meta apple-mobile-web-app-* (capable, status-bar-style, title) còn nguyên');
    await ctx.close(); }
  // 2) dòng nhắc theo navigator.standalone
  for (const [label, st, want] of [['iOS Safari (standalone=false)', false, true], ['đã cài (standalone=true)', true, false], ['trình duyệt khác (undefined)', undefined, false]]) {
    const { ctx, page } = await open('#lang=en&seed=3', { standalone: st }); const b = await hasBtn(page);
    ok(!!b === want, label + ': ' + (want ? 'hiện' : 'không hiện') + ' dòng nhắc'); await ctx.close(); }
  // 3) nút ✕ đủ lớn, trong khung; tắt thì nhớ; tải lại không hiện
  for (const [id, vp] of [['ngang 844×390', { width: 844, height: 390 }], ['ngang 667×375', { width: 667, height: 375 }], ['dọc 390×844', { width: 390, height: 844 }]]) {
    const { ctx, page } = await open('#lang=vi&seed=3', { standalone: false, viewport: vp }); const b = await hasBtn(page);
    ok(b && b.w >= 44 && b.h >= 44, id + ': nút ✕ ≥ 44 px (' + (b ? b.w.toFixed(0) + '×' + b.h.toFixed(0) : 'không có') + ')');
    const inside = await page.evaluate(() => { const b = __vd.HUD.btns.find(x => x.act === 'tat_a2hs'); return b && b.x >= 0 && b.y >= 0 && b.x + b.w <= __vd.R.dw + 1 && b.y + b.h <= __vd.R.dh + 1; });
    ok(!!inside, id + ': nút nằm trong khung');
    const overlap = await page.evaluate(() => { const b = __vd.HUD.btns.find(x => x.act === 'tat_a2hs'); return b ? __vd.HUD.btns.filter(o => o !== b && o.x < b.x + b.w && b.x < o.x + o.w && o.y < b.y + b.h && b.y < o.y + o.h).map(o => o.act) : []; });
    ok(overlap.length === 0, id + ': không đè nút khác' + (overlap.length ? ' (' + overlap + ')' : ''));
    await ctx.close(); }
  { const { ctx, page } = await open('#lang=vi&seed=3', { standalone: false });
    await page.evaluate(() => __vd.hudAction('tat_a2hs')); await page.evaluate(() => __vd.HUD.draw());
    ok(!(await hasBtn(page)), 'bấm ✕ → dòng nhắc ẩn');
    ok(await page.evaluate(() => localStorage.getItem('vandang.a2hs')) === '0', 'localStorage vandang.a2hs = 0');
    await page.reload(); await page.waitForFunction(() => window.__vd && __vd.G.title !== undefined); await page.waitForTimeout(500); await page.evaluate(() => __vd.HUD.draw());
    ok(!(await hasBtn(page)), 'tải lại → không hiện lại'); await ctx.close(); }
  // 4) không hiện khi đang chơi trận, và #manual
  { const { ctx, page } = await open('#ch=ch1&skip=1&lang=en&seed=3', { standalone: false }); await page.evaluate(() => __vd.HUD.draw());
    ok(await page.evaluate(() => !__vd.G.title && !!__vd.G.play) && !(await hasBtn(page)), 'đang chơi trận (#ch=ch1): không hiện'); await ctx.close(); }
  { const { ctx, page } = await open('#lang=en&seed=3&manual=1', { standalone: false }); ok(!(await hasBtn(page)), '#manual: không hiện'); await ctx.close(); }
  { const { ctx, page } = await open('#lang=en&seed=3', { standalone: false });   // rời màn chính sang trận → dòng nhắc không vẽ
    await page.evaluate(() => { __vd.G.title = null; __vd.HUD.draw(); });
    ok(!(await hasBtn(page)), 'rời màn chính: không hiện'); await ctx.close(); }
  ok(errs.length === 0, 'không lỗi console' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); console.log(fails ? '\n' + fails + ' LỖI' : '\nĐẠT'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
