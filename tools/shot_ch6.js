// ===== Vân Đăng · Chụp ảnh Ch.6 "Rễ Mộc Tinh" (tuần 10 mục 1, GDD 9.1, 9.2, 7, 8, 2.7, 2.8) =====
// Mở bản build trong Chrome không giao diện (390×844), vào #ch=ch6 và chụp vào tools/shots/ch6-*.png:
//   · hội thoại mở, toàn map C dùng lại (tháp 2, rễ, xác), ô rễ sắp lan · cận cảnh quân mới: Sơn Nhạn, Mộc tinh, Miêu quỷ, Quỷ nhập tràng
//   · kỹ năng Sơn Nhạn đang phát (Timeline tua tay theo đồng hồ của Play): Dựng Vách, Nâng Đất, Thạch Giáp, Đá Lở
//   · rễ lan cuối lượt địch → Linh bị Trói (vòng rễ + icon + nhãn); nút Chặt rễ (vi + en); Miêu quỷ gọi xác dậy; Linh thắp tháp 2
// Ghép bằng tools/sheet_ch6.py → media/tuan10-*.jpg. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome timeout 300 node tools/shot_ch6.js [index.html]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_ch6: quá 290 s, dừng'); process.exit(2); }, 290000).unref();
const cam = (x, y, z) => `(() => { const S = __vd.G.map; __vd.lock = [(${x} - (S.w - 1) / 2) * 2, (${y} - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`;
const cast = (tpl, ux, uy, id, x, y, k, prep) => `(() => { const V = __vd, P = V.G.play, S = P.S; ${prep || ''}
  const u = S.units.find(o => o.tpl === '${tpl}'); u.x = ${ux}; u.y = ${uy}; P.ver++;
  V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
  V.hudAction('kynang'); V.hudAction('kn:${id}'); V.tapTile({ x: ${x}, y: ${y} }); V.tapTile({ x: ${x}, y: ${y} });
  const end = (P.cast || P.battle) ? (P.cast || P.battle).dur * ${k} : 0; for (let t = 0; t < end; t += 1 / 30) V.step(1 / 30); if (${k} > 1) P.note = null;
  return P.mode + ':' + !!(P.cast || P.battle); })()`;
// Hết lượt ta (tua Bỏ qua) tới đầu lượt ta kế: rễ lan + quấn cuối lượt địch, Miêu quỷ đi qua xác.
const enemyTurn = prep => `(() => { const V = __vd, P = V.G.play, S = P.S; ${prep || ''} for (const u of S.units) if (u.side === 'ta') u.done = true; P.ff = 0; V.Play.endTurn(P);
  for (let i = 0; i < 6000 && S.phase !== 'ta'; i++) { if (P.levelUp) V.Play.dismissLevel(P); if (P.talk) V.Play.nextTalk(P); V.step(1 / 30); } P.ff = 1; return S.phase + ' rễ ' + (S.roots || []).length + ' trói ' + S.units.filter(u => V.Core.hasStatus(u, 'troi')).map(u => u.tpl); })()`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function shot(name, steps, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=ch6&lang=' + (opts.lang || 'vi') + '&seed=3');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    if (opts.intro) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(OUT, `ch6-${name}.png`) }); console.log('shot', name); await ctx.close(); return; }
    await page.evaluate(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; });
    for (const s of steps) { const r = await page.evaluate(s); if (opts.log) console.log('  ', name, r); }
    if (opts.hud === false) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
    await page.waitForTimeout(opts.wait || 2200);
    await page.screenshot({ path: path.join(OUT, `ch6-${name}.png`) });
    console.log('shot', name);
    await ctx.close();
  }
  await shot('mo-dau', [], { intro: true });
  await shot('map', [], { hud: false });
  await shot('map-gan', [cam(5, 4, 2.0)], { hud: false });
  const unit = tpl => `(() => { const u = __vd.G.map.units.find(o => o.tpl === '${tpl}'); return [u.x, u.y]; })()`;
  for (const [tpl, z] of [['son_nhan', 5.5], ['moc_tinh', 3.6], ['meo_quy', 5.5], ['quy_nhap_trang', 5.5]])
    await shot('quan-' + tpl, [`(() => { const [x, y] = ${unit(tpl)}; const S = __vd.G.map; __vd.lock = [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`], { hud: false, w: 390, h: 420 });
  // Kỹ năng Sơn Nhạn
  await shot('dung-vach', [cast('son_nhan', 5, 12, 'dung_vach', 5, 10, .5), cam(5, 8.6, 2.4)], { wait: 300, log: true });
  await shot('dung-vach-xong', [cast('son_nhan', 5, 12, 'dung_vach', 5, 10, 1.3), cam(5, 8.6, 2.4)], { wait: 900 });
  await shot('nang-dat', [cast('son_nhan', 5, 12, 'nang_dat', 4, 12, 1.3), cam(4.5, 10.2, 2.4)], { wait: 900, log: true });
  const thg = `const d = S.units.find(o => o.tpl === 'dang'); d.x = 4; d.y = 12; `;
  await shot('thach-giap', [cast('son_nhan', 5, 12, 'thach_giap', 4, 12, .55, thg), cam(4.5, 9.8, 2.4)], { wait: 200, log: true });
  const dl = `const k = S.units.find(o => o.tpl === 'vien_kiem'); k.x = 5; k.y = 10; k.stats.hp = k.hp = 40; `;
  await shot('da-lo', [cast('son_nhan', 5, 12, 'da_lo', 5, 10, 1.4, dl), cam(5, 7.8, 2.4)], { wait: 900, log: true });
  // Rễ lan + Trói: Linh đứng sát rễ (4,5)
  const lin = `const l = S.units.find(o => o.tpl === 'linh'); l.x = 4; l.y = 5; l.stats.hp = l.hp = 80; l.stats.def = 30; l.stats.res = 30; `;
  await shot('re-lan', [enemyTurn(lin), cam(5, 4.5, 2.2), `(() => { __vd.selectTile({ x: 4, y: 5 }); return 1; })()`], { wait: 600, log: true });
  // Nút Chặt rễ (Đăng kề rễ (5,4))
  const chat = `(() => { const V = __vd, P = V.G.play, S = P.S; const d = S.units.find(o => o.tpl === 'dang'); d.x = 6; d.y = 4; P.mode = 'menu'; P.unit = d; P.undo = null; P.ver++; V.selectTile({ x: 6, y: 4 }); return V.Play.rootsOf(P).length; })()`;
  await shot('chat-re', [cam(5.5, 4.5, 2.2), chat], { wait: 500, log: true });
  await shot('chat-re-en', [cam(5.5, 4.5, 2.2), chat], { wait: 500, lang: 'en' });
  // Miêu quỷ gọi xác dậy (lượt địch đầu tiên)
  await shot('xac-day', [enemyTurn(), cam(2.5, 6, 2.6)], { wait: 350, log: true });
  // Linh thắp tháp 2 (2 lượt) → tháp sáng
  const thap = `(() => { const V = __vd, P = V.G.play, S = P.S; const l = S.units.find(o => o.tpl === 'linh'); delete S.roots;
    S.units.filter(o => o.side === 'dich' && o.tpl !== 'moc_tinh').forEach(o => { o.hp = 0; o.retreated = true; }); S.units.filter(o => o.side === 'dich').forEach(o => { o.inventory = []; o.weapon = null; });
    for (let k = 0; k < 2; k++) { l.x = 5; l.y = 6; P.mode = 'menu'; P.unit = l; V.hudAction('thap'); for (const u of S.units) if (u.side === 'ta') u.done = true; P.ff = 0; P.banner = null; V.Play.endTurn(P); for (let i = 0; i < 6000 && S.phase !== 'ta'; i++) { if (P.levelUp) V.Play.dismissLevel(P); V.step(1 / 30); } }
    if (P.cut) P.cut.t = P.cut.dur * .6; P.ff = 1; return S.towers[0].lit; })()`;
  await shot('thap-sang', [thap, cam(5, 6, 2.6)], { log: true, wait: 1200 });
  await browser.close();
  if (errors.length) { console.log('LỖI CONSOLE:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('xong, lỗi console: 0');
})();
