// ===== Vân Đăng · Chụp ảnh Ch.7 "Đêm Rằm Tháng Bảy" (tuần 10 mục 2, GDD 9.1, 9.2, 3.3, 5.4, 8) =====
// Mở bản build trong Chrome không giao diện (390×844), vào #ch=ch7 và chụp vào tools/shots/ch7-*.png:
//   · hội thoại mở, toàn map D ban đêm (tối hoàn toàn, quầng tím 3 cổng âm), cận cảnh quảng trường Bắc (Linh bị giữ + 2 lính canh)
//   · cận cảnh quân mới: Đầu bay, pháp sư Viện tầm xa (+ bảng thông tin Đầu bay)
//   · cổng âm: báo trước ô tím → Ngạ quỷ ra cuối lượt địch; quân ta đứng trên miếu chặn ("Chặn viện binh")
//   · nút Giải cứu (vi + en) + hội thoại giải cứu
// Ghép bằng tools/sheet_ch7.py → media/tuan10-ch7-*.jpg. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome timeout 300 node tools/shot_ch7.js [index.html]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_ch7: quá 290 s, dừng'); process.exit(2); }, 290000).unref();
const cam = (x, y, z) => `(() => { const S = __vd.G.map; __vd.lock = [(${x} - (S.w - 1) / 2) * 2, (${y} - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`;
// Hết lượt ta (tua Bỏ qua) tới đầu lượt ta kế: viện binh cuối lượt địch.
const enemyTurn = prep => `(() => { const V = __vd, P = V.G.play, S = P.S; ${prep || ''} for (const u of S.units) if (u.side === 'ta') u.done = true; P.ff = 0; V.Play.endTurn(P);
  for (let i = 0; i < 6000 && S.phase !== 'ta'; i++) { if (P.levelUp) V.Play.dismissLevel(P); if (P.talk) V.Play.nextTalk(P); V.step(1 / 30); } P.ff = 1;
  return S.phase + ' ngạ quỷ ' + S.units.filter(u => u.tpl === 'nga_quy' && u.hp > 0).length; })()`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function shot(name, steps, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=ch7&lang=' + (opts.lang || 'vi') + '&seed=3');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    if (opts.intro) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(OUT, `ch7-${name}.png`) }); console.log('shot', name); await ctx.close(); return; }
    await page.evaluate(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; });
    for (const s of steps) { const r = await page.evaluate(s); if (opts.log) console.log('  ', name, r); }
    if (opts.hud === false) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
    await page.waitForTimeout(opts.wait || 2200);
    await page.screenshot({ path: path.join(OUT, `ch7-${name}.png`) });
    console.log('shot', name);
    await ctx.close();
  }
  await shot('mo-dau', [], { intro: true });
  await shot('map', [], { hud: false });
  await shot('quang-truong', [cam(6, 2, 2.2)], { hud: false });
  const look = (tpl, z) => `(() => { const S = __vd.G.map, d = S.units.find(o => o.tpl === 'dang'), u = S.units.find(o => o.tpl === '${tpl}'); u.x = d.x + 1; u.y = d.y - 1; __vd.G.play.ver++;
    __vd.lock = [(u.x - (S.w - 1) / 2) * 2, (u.y - (S.h - 1) / 2) * 2, ${z}]; return [u.x, u.y]; })()`;
  await shot('quan-dau_bay', [look('dau_bay', 5.5)], { hud: false, w: 390, h: 420 });
  await shot('quan-vien_phap_xa', [look('vien_phap_xa', 5.5)], { hud: false, w: 390, h: 420 });
  await shot('info-dau_bay', [look('dau_bay', 2.6), `(() => { const S = __vd.G.map, u = S.units.find(o => o.tpl === 'dau_bay'); __vd.selectTile({ x: u.x, y: u.y }); return 1; })()`], { wait: 900 });
  // Cổng âm: lượt 1 báo trước ô tím (cổng Tây) → cuối lượt địch Ngạ quỷ ra; Trấn đứng trên miếu Đông chặn
  await shot('bao-truoc', [cam(1.5, 5, 2.4), `(() => { __vd.selectTile({ x: 1, y: 5 }); return 1; })()`], { wait: 900 });
  const chan = `const t = S.units.find(o => o.tpl === 'tran'); t.x = 11; t.y = 6; t.stats.hp = t.hp = 80; t.stats.def = 30; t.stats.res = 30; P.ver++; `;
  await shot('vien-binh', [enemyTurn(chan), cam(1.5, 5, 2.4)], { wait: 300, log: true });
  await shot('chan-mieu', [enemyTurn(chan), cam(10.5, 6.5, 2.4), `(() => { __vd.selectTile({ x: 11, y: 6 }); return 1; })()`], { wait: 300, log: true });
  // Giải cứu: Mèo kề Linh → nút Giải cứu; hội thoại
  const gc = `(() => { const V = __vd, P = V.G.play, S = P.S; const m = S.units.find(o => o.tpl === 'meo'); m.x = 7; m.y = 1; P.mode = 'menu'; P.unit = m; P.undo = null; P.ver++; V.selectTile({ x: 6, y: 1 }); V.HUD.draw(); return V.HUD.btns.map(b => b.act).join(','); })()`;
  await shot('giai-cuu', [cam(6.5, 2, 2.2), gc], { wait: 500, log: true });
  await shot('giai-cuu-en', [cam(6.5, 2, 2.2), gc], { wait: 500, lang: 'en' });
  await shot('thoai', [cam(6.5, 2, 2.2), gc, `(() => { __vd.hudAction('noichuyen'); return !!__vd.G.play.talk; })()`], { wait: 500, log: true });
  await browser.close();
  if (errors.length) { console.log('LỖI CONSOLE:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('xong, lỗi console: 0');
})();
