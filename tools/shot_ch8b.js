// ===== Vân Đăng · Chụp ảnh Ch.8 hiệp 2 + kết game (tuần 10 mục 3b-2, GDD 8, 9, 9.3) =====
// Chrome không giao diện, #manual (tự tua đồng hồ game bằng __vd.tick → ảnh tất định), vào thẳng #ch=ch8&round=2&den=6:
//   · toàn map hiệp 2, cận cảnh Ngư tinh + Thuồng luồng (đứng yên / đang đánh)
//   · cầu sập: xác cầu gãy + nước bắn; nhãn "Cầu sập!" và "Triều cường!" cùng lúc (không chồng nhau)
//   · cutscene rước đèn ở 4 thời điểm, màn Hết chiến dịch (vi + en), màn chính "Đã hoàn thành chiến dịch"
// Ảnh vào tools/shots/ch8b-*.png; ghép bằng tools/sheet_ch8b.py → media/tuan10-ch8-*.jpg. Thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome timeout 300 node tools/shot_ch8b.js [index.html]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_ch8b: quá 290 s, dừng'); process.exit(2); }, 290000).unref();
const cam = (x, y, z) => `(() => { const S = __vd.G.map; __vd.lock = [(${x} - (S.w - 1) / 2) * 2, (${y} - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`;
const nofog = `(() => { __vd.FOGV.on = false; return 1; })()`;   // cận cảnh boss: tắt sương (hiệp 2 boss đứng trong sương nhẹ)
const tick = s => `(() => { for (let i = 0; i < Math.round(${s} * 30); i++) __vd.tick(1 / 30, false); __vd.tick(1 / 30, true); return 1; })()`;
// Hết lượt ta tới đầu lượt ta kế (quân ta bất tử để chụp).
const nextTurn = `(() => { const V = __vd, P = V.G.play, S = P.S; for (const u of S.units) if (u.side === 'ta') { u.done = true; u.stats.hp = u.hp = 99; u.stats.def = u.stats.res = 40; }
  P.ff = 0; V.Play.endTurn(P);
  for (let i = 0; i < 6000 && S.phase !== 'ta'; i++) { if (P.levelUp) V.Play.dismissLevel(P); if (P.talk) V.Play.nextTalk(P); V.step(1 / 30); } P.ff = 1; P.banner = null;
  return 'lượt ' + S.turn + ' cầu sập ' + JSON.stringify(S.bridgesDown || []) + ' sfx ' + P.sfx.map(e => e.kind).join(','); })()`;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function shot(name, steps, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + (opts.url || '#ch=ch8&round=2&den=6&seed=3&skip=1&manual=1') + '&lang=' + (opts.lang || 'vi'));
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    if (!opts.url) await page.evaluate(() => { __vd.G.play.banner = null; });
    for (const s of steps) { const r = await page.evaluate(s); if (opts.log) console.log('  ', name, r); }
    if (opts.hud === false) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
    await page.evaluate(opts.url ? 'new Promise(r => setTimeout(r, 1500))' : tick(opts.t || 1));
    await page.screenshot({ path: path.join(OUT, `ch8b-${name}.png`) });
    console.log('shot', name);
    await ctx.close();
  }
    await shot('ngu-tinh', [nofog, cam(9, 8, 3.6)], { hud: false, w: 390, h: 420, t: 1.3 });
  await shot('thuong-luong', [nofog, cam(9, 4.5, 3.6)], { hud: false, w: 390, h: 420, t: 1.3 });
  await shot('cau-sap', [nofog, nextTurn, nextTurn, nextTurn, cam(9, 5, 2.6)], { log: true, t: .4 });
  await shot('cau-gay', [nofog, nextTurn, nextTurn, nextTurn, cam(9, 6, 3.2)], { hud: false, t: 2.5 });
  await shot('nhan', [`(() => { const V = __vd, P = V.G.play, S = P.S, n = S.units.find(o => o.tpl === 'ngu_tinh'), l = S.units.find(o => o.tpl === 'thuong_luong'); l.x = 9; l.y = 7; n.x = 9; n.y = 8;
      P.sfx = [{ kind: 'bridgeDown', id: 'bridgeDown', uid: l.uid, t: .3 }, { kind: 'surge', id: 'surge', uid: n.uid, t: .3 }]; return 1; })()`, nofog, cam(9, 7.5, 2.4)], { t: .05 });
  const cut = s => [`(() => { const V = __vd; V.G.campaign = V.Save.finishChapter(V.G.campaign, V.G.map, V.DATA); __vd.cutStart('ruoc_den'); return !!__vd.G.cs; })()`, tick(s)];
  await shot('cut-1', cut(1.4), { t: .05 });
  await shot('cut-2', cut(6.6), { t: .05 });
  await shot('cut-3', cut(9.6), { t: .05 });
  await shot('cut-4', cut(11.2), { t: .05 });
  await shot('cut-5', cut(17.5), { t: .05 });
  await shot('ket', [...cut(25)], { t: .05 });
  await shot('ket-en', [...cut(25)], { t: .05, lang: 'en' });
  // màn chính sau khi hết chiến dịch: ghi bản lưu chương "đã xong" vào localStorage rồi mở trang thường
  { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push('man-chinh: ' + m.text()); }); page.on('pageerror', e => errors.push('man-chinh: ' + e.message));
    await page.goto('file://' + FILE + '#ch=ch8&round=2&den=6&seed=3&skip=1&lang=vi'); await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    console.log('  man-chinh', await page.evaluate(() => { const V = __vd, C = V.Save.finishChapter(V.G.campaign, V.G.map, V.DATA); return [C.done, V.Save.store(null, V.DATA).saveChapter(C).ok]; }));
    await page.goto('file://' + FILE + '#lang=vi'); await page.reload(); await page.waitForFunction(() => window.__vd && window.__vd.G.title, null, { timeout: 30000 }); await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, 'ch8b-man-chinh.png') }); console.log('shot man-chinh', await page.evaluate(() => JSON.stringify(__vd.G.title))); await ctx.close(); }
  await browser.close();
  if (errors.length) { console.log('LỖI CONSOLE:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('xong, lỗi console: 0');
})();
