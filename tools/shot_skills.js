// ===== Vân Đăng · Chụp hiệu ứng kỹ năng + ánh sáng (tuần 7 mục 2, GDD 1.1 luật "sống") =====
// Mở bản build ở 390×844 (#manual: công cụ tự tua đồng hồ), vào Ch.3, đặt quân vào bãi trống phía Nam rồi dùng từng kỹ năng qua Play
// (logic thật: Core.useSkill), tua 1/60 s mỗi khung và chụp 3 khung mỗi kỹ năng → tools/shots/kn-<nhãn>-<kỹ năng>-<0..2>.png.
// Thêm: cận cảnh đèn lồng của Đăng + đom đóm quanh Linh, cả bàn cờ; draw call / tam giác ở khung thường, giữa trận Hỏa, giữa Soi;
// kiểm tra tất định: chạy lại cùng chuỗi khung ở trang mới → ảnh khung giữa Trấn trùng từng byte.
// Bản build cũ (không có P.cast) vẫn chạy được: chỉ đo draw call + chụp Hỏa. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_skills.js [index.html] [nhãn]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html')), TAG = process.argv[3] || 'sau';
setTimeout(() => { console.error('shot_skills: quá 240 s, dừng'); process.exit(2); }, 240000).unref();
// [kỹ năng, người dùng, ô người dùng, mục tiêu: [mẫu, x, y] | ô, quân phụ đặt thêm [[mẫu, x, y]], mốc chụp (giây của P.cast.t / P.battle.t)]
const CASES = [
  ['soi', 'dang', [5, 14], [5, 12], [], [.14, .4, .8]],
  ['tran', 'dang', [5, 14], ['ma_tranh', 5, 13], [], [.24, .4, .7]],
  ['hoa', 'dang', [5, 14], ['ma_tranh', 5, 12], [], [.2, .5, .9]],
  ['ho', 'dang', [5, 14], ['linh', 6, 14], [], [.2, .45, .75]],
  ['hat_xam', 'cuoi', [5, 14], ['linh', 4, 14], [], [.3, .55, .8]],
  ['noi_phet', 'cuoi', [5, 14], ['ma_tranh', 5, 12], [], [.2, .5, .8]],
  ['ve_khich', 'cuoi', [5, 14], [5, 14], [['linh', 4, 14], ['dang', 6, 13], ['tran', 5, 15]], [.3, .55, .85]],
];

async function open(browser, errors, tag) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
  await page.goto('file://' + FILE + '#ch=ch3&lang=vi&seed=5&manual=1', { timeout: 30000 });
  await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
  await page.evaluate(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; P.tut = null; });
  return { ctx, page };
}
// Dựng tình huống + dùng kỹ năng. Trả về 'cast' | 'battle' | lỗi.
const SETUP = ([skill, who, at, tg, extra]) => {
  const V = __vd, P = V.G.play, S = P.S, C = V.Core;
  const move = (tpl, x, y) => { const u = S.units.find(o => o.tpl === tpl && o.hp > 0 && !o._placed); if (!u) return null; const o = C.unitAt(S, x, y); if (o && o !== u) { o.x = u.x; o.y = u.y; } u.x = x; u.y = y; u._placed = 1; return u; };
  // dọn bãi phía Nam: quân không dùng tới chuyển lên phía Bắc
  let park = 0; for (const o of S.units) if (o.y >= 11 && o.side !== 'ta') { o.x = 2 + (park % 8); o.y = 1 + Math.floor(park / 8); park++; }
  const u = move(who, at[0], at[1]); if (!u) return 'không có ' + who;
  let tx = tg[0], ty = tg[1];
  if (typeof tg[0] === 'string') { const o = move(tg[0], tg[1], tg[2]); if (!o) return 'không có ' + tg[0]; tx = tg[1]; ty = tg[2]; }
  for (const [tpl, x, y] of extra) move(tpl, x, y);
  for (const o of S.units) delete o._placed;
  for (const o of S.units) if (o.side === 'ta' && o !== u) o.done = true;
  P.ver++; V.selectTile(null);
  V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
  if (!V.Play.skillMenu(P)) return 'không mở được menu kỹ năng (' + P.mode + ')';
  if (!V.Play.pickSkill(P, skill)) return 'không chọn được ' + skill + ' ' + JSON.stringify(P.skills);
  if (!V.Play.aimSkill(P, tx, ty)) return 'ô mục tiêu sai ' + tx + ',' + ty;
  const W = (x, y) => [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2], a = W(u.x, u.y), b = W(tx, ty); V.lock = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 3.4];
  for (let i = 0; i < 50; i++) V.tick(1 / 60, false);
  V.Play.confirmSkill(P);
  window.__kn = [u.x, u.y, tx, ty];
  return P.cast ? 'cast' : P.battle ? 'battle' : 'không có hiệu ứng';
};
// Ô cắt 350×420 quanh giữa người dùng và mục tiêu (toạ độ CSS).
const CLIP = () => { const V = __vd, [a, b, c, d] = window.__kn, p = V.screenOfTile(a, b), q = V.screenOfTile(c, d), x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2 - 40;
  return { x: Math.max(0, Math.min(390 - 350, Math.round(x - 175))), y: Math.max(0, Math.min(844 - 420, Math.round(y - 210))), width: 350, height: 420 }; };
// Tua tới mốc t (giây) của P.cast / P.battle rồi vẽ khung đó. Trả về { t, calls, tris }.
const TO = (tt) => { const V = __vd, P = V.G.play, cur = () => (P.cast || P.battle || { t: 99 }).t; let n = 0; while (cur() + 1 / 60 < tt && n++ < 400) V.tick(1 / 60, false); V.tick(1 / 60, true); const i = V.R.renderer.info.render; return { t: +cur().toFixed(3), calls: i.calls, tris: i.triangles }; };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], report = { file: path.basename(FILE), bytes: fs.statSync(FILE).size, calls: {} };
  const hasCast = fs.readFileSync(FILE, 'utf8').includes('function startCast');
  // 1) khung thường: cả bàn cờ (HUD hiện) + draw call; cận cảnh Đăng / Linh (HUD ẩn)
  {
    const { ctx, page } = await open(browser, errors, 'idle');
    const r = await page.evaluate(() => { const V = __vd; for (let i = 0; i < 90; i++) V.tick(1 / 60, false); V.tick(1 / 60, true); const i = V.R.renderer.info.render; return { calls: i.calls, tris: i.triangles }; });
    report.calls.idle = r; await page.screenshot({ path: path.join(OUT, `kn-${TAG}-ban-co.png`) });
    await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
    for (const tpl of ['dang', 'linh']) {
      const c = await page.evaluate(tpl => { const V = __vd, S = V.G.map, u = S.units.find(o => o.tpl === tpl); V.lock = [(u.x - (S.w - 1) / 2) * 2, (u.y - (S.h - 1) / 2) * 2, 5]; for (let i = 0; i < 70; i++) V.tick(1 / 60, false); V.tick(1 / 60, true); return V.screenOfTile(u.x, u.y); }, tpl);
      await page.screenshot({ path: path.join(OUT, `kn-${TAG}-sang-${tpl}.png`), clip: { x: Math.max(0, Math.min(110, c[0] - 140)), y: Math.max(0, c[1] - 200), width: 280, height: 280 } });
    }
    await ctx.close();
  }
  // 2) từng kỹ năng
  for (const C of CASES) {
    if (!hasCast && C[0] !== 'hoa') continue;
    const { ctx, page } = await open(browser, errors, C[0]);
    const kind = await page.evaluate(SETUP, C);
    if (kind !== 'cast' && kind !== 'battle') { errors.push(`${C[0]}: ${kind}`); await ctx.close(); continue; }
    const got = [];
    for (let k = 0; k < C[5].length; k++) {
      const r = await page.evaluate(TO, C[5][k]); got.push(r.t);
      if (k === 1) report.calls[C[0]] = { calls: r.calls, tris: r.tris };
      await page.screenshot({ path: path.join(OUT, `kn-${TAG}-${C[0]}-${k}.png`), clip: await page.evaluate(CLIP) });
    }
    console.log(`${C[0]} (${kind}): khung t = ${got.join(', ')}`);
    await ctx.close();
  }
  // 3) tất định: Trấn chạy hai lần ở hai trang mới → khung giữa trùng từng byte
  if (hasCast) {
    const h = [];
    for (let i = 0; i < 2; i++) {
      const { ctx, page } = await open(browser, errors, 'tatdinh' + i);
      await page.evaluate(SETUP, CASES[1]); await page.evaluate(TO, .4);
      const png = await page.screenshot({ clip: await page.evaluate(CLIP) });   // ảnh thật trên màn (canvas WebGL không giữ bộ đệm nên không đọc toDataURL)
      h.push(crypto.createHash('sha1').update(png).digest('hex').slice(0, 12)); await ctx.close();
    }
    report.deterministic = h[0] === h[1]; report.hash = h;
  }
  await browser.close();
  console.log(JSON.stringify(report));
  if (errors.length) { console.log('LỖI:\n' + errors.slice(0, 20).join('\n')); process.exit(1); }
  if (report.deterministic === false) { console.log('KHÔNG TẤT ĐỊNH'); process.exit(1); }
  console.log('shot_skills: xong, 0 lỗi console');
})().catch(e => { console.error(e); process.exit(1); });
