// ===== Vân Đăng · Ảnh cơ chế quái Ch.1–3 (tuần 8 mục 3, GDD 1.1 luật "sống", 8) =====
// Logic thật (Core.fight có S → kéo / nổi lên / tiếp sức), #manual tua 1/60 s mỗi khung như shot_kynang8.js.
//   an       Ch.2: Ma da đang lặn (gợn nước, không nhắm được) → Soi làm lộ → Ma da nổi lên đánh
//   keo      Ch.2: Ma da đánh quân ta đứng mép nước → vệt kéo → quân ta dưới nước (Ướt)
//   tiep-suc Ch.3: dây mờ trành → Hùm tinh, số "+8" trên đầu → hạ 2 trành → "+4"
//   ngu      Ch.3: Ma đè đánh trúng → Ngủ 2 lượt (khung trạng thái)
// Mỗi ca 4 khung → tools/shots/q8-<ca>-<0..3>.png; ghép bằng tools/sheet_quai.py → media/tuan8-quai-<ca>.jpg.
// Kiểm tra tất định (ca keo chạy 2 lần → khung giữa trùng từng byte). Mọi bước có timeout; thoát mã 1 nếu lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_quai.js [index.html]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_quai: quá 240 s, dừng'); process.exit(2); }, 240000).unref();

async function open(browser, errors, tag, ch) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
  await page.goto('file://' + FILE + '#ch=' + ch + '&lang=vi&seed=5&manual=1', { timeout: 30000 });
  await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
  await page.evaluate(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; P.tut = null; });
  return { ctx, page };
}
// Trong trang: tiện ích chung (đặt quân, khóa camera, tua, trận của quân máy).
const LIB = () => {
  const V = __vd, P = V.G.play, S = P.S, C = V.Core;
  window.Q = {
    by: (tpl, k) => S.units.filter(u => u.tpl === tpl && u.hp > 0)[k || 0],
    move(u, x, y) { const o = C.unitAt(S, x, y); if (o && o !== u) { o.x = u.x; o.y = u.y; } u.x = x; u.y = y; P.ver++; },
    look(x, y, z) { V.lock = [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2, z || 3.2]; window.__at = [x, y]; },
    run(sec, render) { for (let i = 0; i < Math.round(sec * 60); i++) V.tick(1 / 60, false); V.tick(1 / 60, render !== false); },
    // Trận do máy (quân a đánh d) phát qua P.battle như Play.act; trả về độ dài.
    fight(a, d) {
      const hp0 = { [a.uid]: a.hp, [d.uid]: d.hp }, dist = Math.abs(a.x - d.x) + Math.abs(a.y - d.y);
      const res = C.fight(a, d, { distance: dist, atkTerrain: C.terrainOf(S, a.x, a.y, V.DATA), defTerrain: C.terrainOf(S, d.x, d.y, V.DATA), atkH: C.heightAt(S, a.x, a.y), defH: C.heightAt(S, d.x, d.y), rng: P.rng, mode: S.mode, phase: S.phase, noStatus: !!(S.rules && S.rules.noStatus), data: V.DATA, S });
      P.battle = { a, d, res, hp0, growth: null, t: 0, dur: V.Play.beats(res).dur }; P.mode = 'danh'; P.ver++;
      return { pull: res.pull || null, surfaced: res.surfaced != null, strikes: res.strikes.map(s => (s.from === a.uid ? 'A' : 'D') + (s.hit ? s.damage : 'x')), effects: res.strikes.flatMap(s => (s.effects || []).map(e => e.status && e.status.id + ':' + e.status.kind)) };
    },
    toBattle(t) { let n = 0; while (P.battle && P.battle.t + 1 / 60 < t && n++ < 600) V.tick(1 / 60, false); V.tick(1 / 60, true); return P.battle ? +P.battle.t.toFixed(2) : 'xong'; },
    // Hết trận: trả về lượt ta, không cho Play chạy tiếp lượt máy (ảnh không bị băng chữ đầu lượt che).
    finish() { let n = 0; while ((P.battle || P.levelUp) && n++ < 900) { if (P.levelUp) V.Play.dismissLevel(P); V.tick(1 / 60, false); } S.phase = 'ta'; P.mode = 'cho'; P.queue = []; P.auto = false; P.note = null; P.banner = null; P.gap = 0; P.ver++; },
  };
  return true;
};
const CLIP = () => { const V = __vd, [a, b] = window.__at, p = V.screenOfTile(a, b), dy = window.__dy || -230;
  return { x: Math.max(0, Math.min(390 - 350, Math.round(p[0] - 175))), y: Math.max(0, Math.min(844 - 420, Math.round(p[1] + dy))), width: 350, height: 420 }; };

// Mỗi ca: hàm trong trang nhận k (0..3) → dựng / tua tới khung k, trả về ghi chú.
const CASES = {
  an: ['ch2', k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core, md = Q.by('ma_da', 1), d = Q.by('dang'), t = Q.by('tran');
    if (k === 0) { Q.move(d, 3, 10); Q.move(t, md.x + 1, md.y); Q.look(md.x, md.y); Q.run(.5); V.selectTile({ x: md.x, y: md.y }); Q.run(.1); return { an: C.isHidden(S, md), targets: V.Play.targetsOf(S, t).length }; }
    if (k === 1) { V.selectTile(null); S.lights = [{ x: md.x, y: md.y - 1, r: 2, until: S.turn + 3, uid: d.uid }]; Q.run(.6); return { an: C.isHidden(S, md), targets: V.Play.targetsOf(S, t).length }; }
    if (k === 2) { S.lights = []; Q.run(.4); S.phase = 'dich'; md.hp = md.stats.hp; t.hp = t.stats.hp = 60; const r = Q.fight(md, t); Q.toBattle(.12); window.__r = r; return { an: C.isHidden(S, md), r }; }
    Q.finish(); Q.run(.5); return { an: C.isHidden(S, md), sub: !!md.sub };
  }],
  keo: ['ch2', k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core;
    if (k === 0) {
      S.rules.noStatus = false;   // cho thấy Ướt (Ch.2 thật chặn trạng thái — vẫn kéo, chỉ không Ướt)
      const md = Q.by('ma_da', 0), v = Q.by('tran'); Q.move(md, 3, 8); Q.move(v, 3, 9); md.stats.skl = 40; v.hp = v.stats.hp = 60; S.phase = 'dich';
      C.dive(S, 'dich', V.DATA); Q.look(3, 9, 3.4); Q.run(.3);
      window.__r = Q.fight(md, v); Q.toBattle(.3); return window.__r;
    }
    const B = V.Play.beats(P.battle.res), at = [0, B.tPull + .12, B.tPull + .32, 0][k];
    if (k < 3) return { t: Q.toBattle(at) };
    Q.finish(); Q.run(.4); const v = Q.by('tran'); return { tran: [v.x, v.y, (v.statuses || []).map(s => s.id)] };
  }],
  'tiep-suc': ['ch3', k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core, h = Q.by('hum_tinh');
    if (k === 0) { Q.look(h.x, h.y + 2, 3.9); window.__at = [h.x, h.y]; window.__dy = -150; Q.run(.4); return { aura: h.aura }; }
    if (k === 1) { V.selectTile({ x: h.x, y: h.y }); Q.run(.1); return { aura: h.aura }; }
    if (k === 2) { V.selectTile(null); for (const u of S.units.filter(u => u.tpl === 'ma_tranh').slice(0, 2)) { u.hp = 0; u.retreated = true; } C.refreshAuras(S); P.ver++; Q.run(.4); return { aura: h.aura }; }
    for (const u of S.units.filter(u => u.tpl === 'ma_tranh')) { u.hp = 0; u.retreated = true; } C.refreshAuras(S); P.ver++; Q.run(.4); return { aura: h.aura || null };
  }],
  ngu: ['ch3', k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core;
    if (k === 0) { const m = Q.by('ma_de', 1), c = Q.by('cuoi'); Q.move(m, 6, 13); Q.move(c, 6, 14); m.stats.skl = 40; c.hp = c.stats.hp = 40; S.phase = 'dich'; Q.look(6, 14, 3.4); Q.run(.3); window.__r = Q.fight(m, c); Q.toBattle(.3); return window.__r; }
    if (k < 3) return { t: Q.toBattle([0, .55, 1.2][k]) };
    Q.finish(); Q.run(.5); const c = Q.by('cuoi'); return { cuoi: (c.statuses || []).map(s => s.id + ':' + s.turns) };
  }],
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], report = { file: path.basename(FILE), bytes: fs.statSync(FILE).size, cases: {} };
  for (const ca in CASES) {
    const [ch, fn] = CASES[ca], { ctx, page } = await open(browser, errors, ca, ch);
    await page.evaluate(LIB); const notes = [];
    for (let k = 0; k < 4; k++) {
      try { notes.push(await page.evaluate(`(${fn.toString()})(${k})`)); } catch (e) { errors.push(`${ca} khung ${k}: ${e.message}`); break; }
      await page.screenshot({ path: path.join(OUT, `q8-${ca}-${k}.png`), clip: await page.evaluate(CLIP) });
    }
    report.cases[ca] = notes; console.log(ca + ': ' + JSON.stringify(notes));
    await ctx.close();
  }
  const h = [];
  for (let i = 0; i < 2; i++) {
    const { ctx, page } = await open(browser, errors, 'tatdinh' + i, 'ch2');
    await page.evaluate(LIB); const fn = CASES.keo[1].toString();
    await page.evaluate(`(${fn})(0)`); await page.evaluate(`(${fn})(2)`);
    const png = await page.screenshot({ clip: await page.evaluate(CLIP) });
    h.push(crypto.createHash('sha1').update(png).digest('hex').slice(0, 12)); await ctx.close();
  }
  report.deterministic = h[0] === h[1]; report.hash = h;
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'q8-report.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ bytes: report.bytes, deterministic: report.deterministic, hash: h }));
  if (errors.length) { console.log('LỖI:\n' + errors.slice(0, 20).join('\n')); process.exit(1); }
  if (!report.deterministic) { console.log('KHÔNG TẤT ĐỊNH'); process.exit(1); }
  console.log('shot_quai: xong, 0 lỗi console');
})().catch(e => { console.error(e); process.exit(1); });
