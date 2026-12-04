// ===== Vân Đăng · Chụp ảnh Ch.8 "Đêm Trung Thu" hiệp 1 (tuần 10 mục 3a, GDD 9, 9.1, 9.2, 8) =====
// Mở bản build trong Chrome không giao diện (390×844), vào #ch=ch8&den=6 (6 đèn lồng của dân) và chụp vào tools/shots/ch8-*.png:
//   · hội thoại mở, toàn map A đêm Trung Thu (lượt 1 khô, ô sắp ngập tô lam), cận cảnh đèn lồng + bảng thông tin đèn
//   · nước lên: lượt 3 (bãi ven biển ngập sâu, đồng ngập nông), lượt 4 (đỉnh triều), Trấn đứng bãi bị nước cuốn lên ô khô ("Nước cuốn!")
//   · bảng thông tin ô sắp ngập sâu (vi + en), cận cảnh Vô Minh + Hộ Đăng
// Ghép bằng tools/sheet_ch8.py → media/tuan10-ch8-*.jpg. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome timeout 300 node tools/shot_ch8.js [index.html]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_ch8: quá 290 s, dừng'); process.exit(2); }, 290000).unref();
const cam = (x, y, z) => `(() => { const S = __vd.G.map; __vd.lock = [(${x} - (S.w - 1) / 2) * 2, (${y} - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`;
// Hết lượt ta (tua Bỏ qua) tới đầu lượt ta kế: nước đổi mức đầu lượt ta. Quân ta bất tử để chụp.
const nextTurn = (prep) => `(() => { const V = __vd, P = V.G.play, S = P.S; ${prep || ''} for (const u of S.units) if (u.side === 'ta') { u.done = true; u.stats.hp = u.hp = 99; u.stats.def = u.stats.res = 40; }
  P.ff = 0; V.Play.endTurn(P);
  for (let i = 0; i < 6000 && S.phase !== 'ta'; i++) { if (P.levelUp) V.Play.dismissLevel(P); if (P.talk) V.Play.nextTalk(P); V.step(1 / 30); } P.ff = 1; P.banner = null;
  return 'lượt ' + S.turn + ' mức ' + S.tide.level + ' sfx ' + P.sfx.map(e => e.kind).join(','); })()`;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function shot(name, steps, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=ch8&den=6&lang=' + (opts.lang || 'vi') + '&seed=3');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    if (opts.intro) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(OUT, `ch8-${name}.png`) }); console.log('shot', name); await ctx.close(); return; }
    await page.evaluate(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; });
    for (const s of steps) { const r = await page.evaluate(s); if (opts.log) console.log('  ', name, r); }
    if (opts.hud === false) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
    await page.waitForTimeout(opts.wait || 2200);
    await page.screenshot({ path: path.join(OUT, `ch8-${name}.png`) });
    console.log('shot', name);
    await ctx.close();
  }
  await shot('mo-dau', [], { intro: true });
  await shot('map', [], { hud: false });
  await shot('canh-bao', [], {});
  await shot('den-long', [cam(4.5, 11, 2.4), `(() => { __vd.selectTile({ x: 4, y: 10 }); return 1; })()`], { wait: 900 });
  const tran = `const t = S.units.find(o => o.tpl === 'tran'); t.x = 3; t.y = 4; P.ver++; `;
  await shot('nuoc-len', [nextTurn(tran), nextTurn()], { hud: false, log: true });
  await shot('nuoc-cuon', [nextTurn(tran), nextTurn(), cam(4, 4.5, 2.4)], { wait: 400, log: true });
  await shot('dinh-trieu', [nextTurn(), nextTurn(), nextTurn()], { hud: false, log: true });
  await shot('info-ngap', [nextTurn(), cam(1.5, 6, 2.4), `(() => { __vd.selectTile({ x: 1, y: 6 }); return 1; })()`], { wait: 900 });
  await shot('info-ngap-en', [nextTurn(), cam(1.5, 6, 2.4), `(() => { __vd.selectTile({ x: 1, y: 6 }); return 1; })()`], { wait: 900, lang: 'en' });
  await shot('vo-minh', [cam(5.5, 3.5, 4.5)], { hud: false, w: 390, h: 420 });
  await browser.close();
  if (errors.length) { console.log('LỖI CONSOLE:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('xong, lỗi console: 0');
})();
