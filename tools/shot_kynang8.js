// ===== Vân Đăng · Ảnh kỹ năng chạy thật (tuần 8 mục 2, GDD 1.1 luật "sống", 2.6, 2.8) =====
// Như tools/shot_skills.js (logic thật qua Play: Core.useSkill; #manual tua 1/60 s mỗi khung), thêm các trường hợp của tuần 8:
// Trấn đẩy sang ô mới / bị chặn (va −2) / đẩy xuống nước (Ướt) · Hỏa đốt rừng (ô cháy lửa xanh còn lại sau trận) · Soi (nguồn sáng còn lại)
// · Hộ · Hát Xẩm (người được hát sáng lại, đi tiếp được) · Nói Phét · Vè Khích. Mỗi trường hợp: 3 khung trong lúc phát + 1 khung "sau"
// → tools/shots/k8-<ca>-<0..3>.png; ghép ngang bằng tools/sheet_kynang.py → media/tuan8-ky-nang-<ca>.jpg.
// Kiểm tra tất định (Trấn đẩy chạy 2 lần ở 2 trang mới → ảnh khung giữa trùng từng byte). Mọi bước có timeout; thoát mã 1 nếu lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_kynang8.js [index.html]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_kynang8: quá 300 s, dừng'); process.exit(2); }, 300000).unref();
// [ca, chương, kỹ năng, người dùng, ô người dùng, mục tiêu: [mẫu, x, y] | ô, quân phụ [[mẫu, x, y]], mốc chụp (giây P.cast.t / P.battle.t), ghi đè luật]
const CASES = [
  ['tran-day', 'ch3', 'tran', 'dang', [7, 13], ['ma_tranh', 8, 13], [], [.2, .42, .62]],
  ['tran-va', 'ch3', 'tran', 'dang', [5, 13], ['ma_tranh', 6, 13], [['hung_no', 7, 13]], [.2, .38, .55]],
  ['tran-nuoc', 'ch2', 'tran', 'dang', [6, 11], ['vien_kiem', 6, 10], [], [.2, .42, .7], { noStatus: false }],
  ['hoa', 'ch3', 'hoa', 'dang', [5, 14], ['ma_tranh', 5, 12], [], [.2, .5, .9]],
  ['soi', 'ch3', 'soi', 'dang', [5, 14], [5, 12], [], [.14, .4, .8]],
  ['ho', 'ch3', 'ho', 'dang', [5, 14], ['linh', 6, 14], [], [.2, .45, .75]],
  ['hat-xam', 'ch3', 'hat_xam', 'cuoi', [5, 14], ['linh', 4, 14], [], [.3, .55, .8]],
  ['noi-phet', 'ch3', 'noi_phet', 'cuoi', [5, 14], ['ma_tranh', 5, 12], [], [.2, .5, .8]],
  ['ve-khich', 'ch3', 've_khich', 'cuoi', [5, 14], [5, 14], [['linh', 4, 14], ['dang', 6, 13], ['tran', 5, 15]], [.3, .55, .85]],
];

async function open(browser, errors, tag, ch) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
  await page.goto('file://' + FILE + '#ch=' + (ch || 'ch3') + '&lang=vi&seed=5&manual=1', { timeout: 30000 });
  await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
  await page.evaluate(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; P.tut = null; });
  return { ctx, page };
}
// Dựng tình huống + dùng kỹ năng. Trả về 'cast' | 'battle' | lỗi.
const SETUP = ([skill, who, at, tg, extra, , rules]) => {
  const V = __vd, P = V.G.play, S = P.S, C = V.Core;
  const move = (tpl, x, y) => { const u = S.units.find(o => o.tpl === tpl && o.hp > 0 && !o._placed); if (!u) return null; const o = C.unitAt(S, x, y); if (o && o !== u) { o.x = u.x; o.y = u.y; } u.x = x; u.y = y; u._placed = 1; return u; };
  // dọn bãi phía Nam: quân không dùng tới chuyển lên phía Bắc
  let park = 0; for (const o of S.units) if (o.y >= 11 && o.side !== 'ta') { o.x = 2 + (park % 8); o.y = 1 + Math.floor(park / 8); park++; }
  const u = move(who, at[0], at[1]); if (!u) return 'không có ' + who;
  let tx = tg[0], ty = tg[1];
  if (typeof tg[0] === 'string') { const o = move(tg[0], tg[1], tg[2]); if (!o) return 'không có ' + tg[0]; tx = tg[1]; ty = tg[2]; }
  for (const [tpl, x, y] of extra) move(tpl, x, y);
  for (const o of S.units) delete o._placed;
  if (rules) Object.assign(S.rules, rules);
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

// Hết hiệu ứng: tua thêm ~0,6 s (ô cháy / nguồn sáng / người được hát sáng lại vẫn còn), vẽ khung đó. Trả về trạng thái để ghi báo cáo.
const AFTER = () => { const V = __vd, P = V.G.play, S = P.S; let n = 0; while ((P.cast || P.battle || P.levelUp) && n++ < 600) { if (P.levelUp) V.Play.dismissLevel(P); V.tick(1 / 60, false); }
  for (let i = 0; i < 24; i++) V.tick(1 / 60, false); P.note = null; P.banner = null; V.tick(1 / 60, true);   // ẩn dòng thông báo + băng chữ lượt để thấy ô cháy / nguồn sáng (chỉ hiển thị)
  return { fires: S.fires || [], lights: S.lights || [], sfx: (P.sfx || []).map(e => e.kind + ':' + e.id), units: S.units.filter(u => u.hp > 0 && u.y >= 9).map(u => [u.tpl, u.x, u.y, u.hp, u.done, (u.statuses || []).map(s => s.id)]) }; };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], report = { file: path.basename(FILE), bytes: fs.statSync(FILE).size, cases: {} };
  for (const C of CASES) {
    const [ca, ch] = C, args = C.slice(2);
    const { ctx, page } = await open(browser, errors, ca, ch);
    const kind = await page.evaluate(SETUP, args);
    if (kind !== 'cast' && kind !== 'battle') { errors.push(`${ca}: ${kind}`); await ctx.close(); continue; }
    const got = [];
    for (let k = 0; k < args[5].length; k++) {
      const r = await page.evaluate(TO, args[5][k]); got.push(r.t);
      await page.screenshot({ path: path.join(OUT, `k8-${ca}-${k}.png`), clip: await page.evaluate(CLIP) });
    }
    const after = await page.evaluate(AFTER); report.cases[ca] = Object.assign({ kind, t: got }, after);
    await page.screenshot({ path: path.join(OUT, `k8-${ca}-3.png`), clip: await page.evaluate(CLIP) });
    console.log(`${ca} (${kind}): khung t = ${got.join(', ')} · sau: ${JSON.stringify(after)}`);
    await ctx.close();
  }
  const h = [];
  for (let i = 0; i < 2; i++) {
    const { ctx, page } = await open(browser, errors, 'tatdinh' + i, 'ch3');
    await page.evaluate(SETUP, CASES[0].slice(2)); await page.evaluate(TO, .42);
    const png = await page.screenshot({ clip: await page.evaluate(CLIP) });
    h.push(crypto.createHash('sha1').update(png).digest('hex').slice(0, 12)); await ctx.close();
  }
  report.deterministic = h[0] === h[1]; report.hash = h;
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'k8-report.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ bytes: report.bytes, deterministic: report.deterministic, hash: h }));
  if (errors.length) { console.log('LỖI:\n' + errors.slice(0, 20).join('\n')); process.exit(1); }
  if (!report.deterministic) { console.log('KHÔNG TẤT ĐỊNH'); process.exit(1); }
  console.log('shot_kynang8: xong, 0 lỗi console');
})().catch(e => { console.error(e); process.exit(1); });
