// ===== Vân Đăng · Chụp ảnh Map E + Ch.5 "Đầm Hồ Tinh" (tuần 9 mục 4, GDD 9.1, 9.2, 7, 8) =====
// Mở bản build trong Chrome không giao diện (390×844), vào #ch=ch5 và chụp vào tools/shots/ch5-*.png:
//   · toàn map có sương nhẹ (như người chơi thấy lúc vào trận) + tắt sương (đầm lầy, lối đất nổi, đảo tháp, sen / lau / bèo)
//   · cận cảnh quân mới: Lam Thủy, Hồ tinh, pháp sư Viện
//   · kỹ năng Lam Thủy đang phát (Timeline tua tay theo đồng hồ của Play): Triều, Cuốn, Sương Mát, Sét Ướt (sét lan)
//   · Linh thắp tháp → tháp sáng xua sương toàn map; Hồ tinh Mê hoặc (nhãn + icon)
// Ghép bằng tools/sheet_ch5.py → media/tuan9-*.jpg. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome timeout 240 node tools/shot_ch5.js [index.html]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_ch5: quá 230 s, dừng'); process.exit(2); }, 230000).unref();
const NOFOG = `(() => { const V = __vd; V.FOGV.on = false; V.R.mats.atmo.uniforms.uFogCol.value.w = 0; return 1; })()`;
const cam = (x, y, z) => `(() => { const S = __vd.G.map; __vd.lock = [(${x} - (S.w - 1) / 2) * 2, (${y} - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`;
// Dọn sạch địch quanh chỗ diễn (chỉ dựng cảnh) rồi cho quân tpl dùng kỹ năng id lên ô (x,y); tua Timeline tới mốc k (0–1) của P.cast / P.battle.
const cast = (tpl, ux, uy, id, x, y, k, prep) => `(() => { const V = __vd, P = V.G.play, S = P.S; ${prep || ''}
  const u = S.units.find(o => o.tpl === '${tpl}'); u.x = ${ux}; u.y = ${uy}; P.ver++;
  V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
  V.hudAction('kynang'); V.hudAction('kn:${id}'); V.tapTile({ x: ${x}, y: ${y} }); V.tapTile({ x: ${x}, y: ${y} });
  const end = (P.cast || P.battle) ? (P.cast || P.battle).dur * ${k} : 0; for (let t = 0; t < end; t += 1 / 30) V.step(1 / 30);
  return P.mode + ':' + !!(P.cast || P.battle); })()`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function shot(name, steps, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=ch5&lang=' + (opts.lang || 'vi') + '&seed=3');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    if (opts.intro) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(OUT, `ch5-${name}.png`) }); console.log('shot', name); await ctx.close(); return; }
    await page.evaluate(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; });
    for (const s of steps) { const r = await page.evaluate(s); if (opts.log) console.log('  ', name, r); }
    if (opts.hud === false) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
    await page.waitForTimeout(opts.wait || 2200);
    await page.screenshot({ path: path.join(OUT, `ch5-${name}.png`) });
    console.log('shot', name);
    await ctx.close();
  }
  await shot('mo-dau', [], { intro: true });
  await shot('suong', [], { hud: false });
  await shot('dam', [NOFOG], { hud: false });
  await shot('dam-gan', [NOFOG, cam(6, 8, 2.1)], { hud: false });
  const unit = tpl => `(() => { const u = __vd.G.map.units.find(o => o.tpl === '${tpl}'); return [u.x, u.y]; })()`;
  for (const [tpl, z] of [['lam_thuy', 5.5], ['ho_tinh', 5], ['vien_phap', 5.5]])
    await shot('quan-' + tpl, [NOFOG, `(() => { const [x, y] = ${unit(tpl)}; const S = __vd.G.map; __vd.lock = [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`], { hud: false, w: 390, h: 420 });
  // Kỹ năng Lam Thủy (dựng cảnh: dời quân tới chỗ diễn; địch ở xa không ảnh hưởng)
  const clear = `S.units.filter(o => o.side === 'dich' && o.tpl !== 'ma_da').forEach(o => { if (o.y > 5) { o.x = o.x; } }); `;
  await shot('trieu', [NOFOG, cast('lam_thuy', 3, 13, 'trieu', 4, 12, .45, clear), cam(4, 12, 2.4)], { wait: 300, log: true });
  await shot('trieu-xong', [NOFOG, cast('lam_thuy', 3, 13, 'trieu', 4, 12, 1.2, clear), cam(4, 12, 2.4)], { wait: 1200 });
  const kiem = `const k = S.units.find(o => o.tpl === 'vien_kiem' && o.x === 4 && o.y === 9); k.x = 2; k.y = 10; const md = S.units.find(o => o.tpl === 'ma_da' && o.x === 3); md.x = 3; md.y = 11; md.hp = 0; `;
  await shot('cuon', [NOFOG, cast('lam_thuy', 4, 10, 'cuon', 2, 10, .5, kiem), cam(3, 10, 2.4)], { wait: 200, log: true });
  const bong = `const d = S.units.find(o => o.tpl === 'dang'); d.x = 4; d.y = 13; d.hp = 9; V.Core.applyStatus(d, { id: 'bong' }, V.DATA, { phase: 'dich' }); `;
  await shot('suong-mat', [NOFOG, cast('lam_thuy', 4, 14, 'suong_mat', 4, 13, .55, bong), cam(4, 13, 2.4)], { wait: 200, log: true });
  // Sét Ướt: Ma da ở ao (3,10) + lính kiếm đứng đầm (4,11) + Ma da (5,10) → sét lan
  const set = `const md = S.units.filter(o => o.tpl === 'ma_da'); md[0].x = 3; md[0].y = 10; md[1].x = 5; md[1].y = 10; md[2].x = 5; md[2].y = 11; md.forEach(o => { delete o.sub; o.stats.hp = o.hp = 40; });
    const k = S.units.find(o => o.tpl === 'vien_kiem' && o.x === 4 && o.y === 9); k.x = 4; k.y = 11; k.stats.hp = k.hp = 40; `;
  await shot('set-uot', [NOFOG, cast('lam_thuy', 2, 11, 'set_uot', 3, 10, .3, set), cam(4, 10.5, 2.2)], { wait: 150, log: true });
  await shot('set-lan', [NOFOG, cast('lam_thuy', 2, 11, 'set_uot', 3, 10, .55, set), cam(4, 10.5, 2.2)], { wait: 150, log: true });
  // Linh thắp tháp → đầu lượt ta kế tháp sáng (sương tan toàn map)
  const thap = `(() => { const V = __vd, P = V.G.play, S = P.S; const l = S.units.find(o => o.tpl === 'linh'); l.x = 6; l.y = 7; P.mode = 'menu'; P.unit = l; V.hudAction('thap');
    for (const u of S.units) if (u.side === 'ta') u.done = true; S.units.filter(o => o.side === 'dich').forEach(o => { o.inventory = []; o.weapon = null; }); P.ff = 0; V.Play.endTurn(P);
    for (let i = 0; i < 4000 && S.phase !== 'ta'; i++) V.step(1 / 30); if (P.cut) { P.cut.t = P.cut.dur * .6; } return S.towers[0].lit; })()`;
  await shot('thap-sang', [thap], { log: true, wait: 1500 });
  await shot('thap-sang-xa', [thap, `(() => { const P = __vd.G.play; P.cut = null; document.getElementById('hud').style.visibility = 'hidden'; return 1; })()`], { wait: 2500 });
  // Hồ tinh Mê hoặc: Trấn bị mê (icon + nhãn) cạnh Hồ tinh
  const me = `(() => { const V = __vd, P = V.G.play, S = P.S; const t = S.units.find(o => o.tpl === 'tran'), h = S.units.find(o => o.tpl === 'ho_tinh'); t.x = 6; t.y = 4; h.x = 6; h.y = 3;
    V.Core.applyStatus(t, { id: 'me_hoac', turns: 1 }, V.DATA, { phase: 'dich' }); P.sfx.push({ uid: t.uid, id: 'me_hoac', kind: 'on', t: .3 }); P.ver++; V.selectTile({ x: 6, y: 4 }); return 1; })()`;
  await shot('me-hoac', [NOFOG, me, cam(6, 4, 2.2)], { wait: 400 });
  await shot('me-hoac-en', [NOFOG, me, cam(6, 4, 2.2)], { wait: 400, lang: 'en' });
  await browser.close();
  if (errors.length) { console.log('LỖI CONSOLE:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('xong, lỗi console: 0');
})();
