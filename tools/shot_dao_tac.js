// ===== Vân Đăng · Ảnh đạo tặc, viện binh, thăng class (tuần 8 mục 5, GDD 1.1 luật "sống", 4, 5.3, 8, 9) =====
// Map thử thu_dao_tac (#map=thu_dao_tac) + màn chương Ch.1 (#ch=ch1), logic thật, #manual tua 1/60 s mỗi khung như shot_suong.js.
//   dao-tac    vào trận (2 rương, 2 đạo tặc) · đạo tặc mở rương (nhãn + icon rương trên đầu) · chạm đạo tặc (bảng: "Đang mang") · tẩu thoát ở ô thoát
//   vien-binh  lượt 2: ô xuất hiện tô tím + gợi ý · chạm ô miếu (bảng: "Viện binh … cuối lượt địch") · cuối lượt địch: "Viện binh!" · đứng miếu: ô xám, "Chặn viện binh"
//   thang-class màn chương có nút Thăng class · chọn người · chọn nhánh (Đăng) · xác nhận
// Ảnh → tools/shots/s85-<ca>-<k>.png; ghép bằng tools/sheet_dao_tac.py → media/tuan8-<ca>.jpg. Mọi bước có timeout; thoát mã 1 nếu lỗi console.
// Kiểm tra tất định: ca vien-binh khung 2 chạy 2 lần → trùng từng byte.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_dao_tac.js [index.html]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_dao_tac: quá 240 s, dừng'); process.exit(2); }, 240000).unref();

async function open(browser, errors, tag, hash) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
  await page.goto('file://' + FILE + '#' + hash + '&lang=vi&seed=5&manual=1', { timeout: 30000 });
  await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
  return { ctx, page };
}
const LIB = () => {
  const V = __vd, P = V.G.play, S = P.S;
  if (!V.G.intro) P.banner = null;
  window.Q = {
    by: (tpl, k) => S.units.filter(u => u.tpl === tpl && u.hp > 0)[k || 0],
    look(x, y, z) { V.lock = [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2, z || 2.4]; window.__at = [x, y]; },
    run(sec, render) { for (let i = 0; i < Math.round(sec * 60); i++) V.tick(1 / 60, false); V.tick(1 / 60, render !== false); },
    // tua tới khi có nhãn kind mới (t nhỏ) hoặc hết giờ
    until(kind, max, auto) { for (let i = 0; i < (max || 6000); i++) { if (P.banner && S.phase === 'ta') P.banner = null; if (auto && S.phase === 'ta' && P.mode === 'cho') V.hudAction('hetluot'); if (P.levelUp) V.Play.dismissLevel(P); const e = P.sfx.find(e => e.kind === kind && e.t < .05); if (e) return e; V.tick(1 / 60, false); } return null; },
    toTurn(n) { for (let i = 0; i < 20000 && !(S.turn === n && S.phase === 'ta' && !P.banner && P.mode === 'cho'); i++) { if (S.phase === 'ta' && P.mode === 'cho' && !P.banner) V.hudAction('hetluot'); if (P.levelUp) V.Play.dismissLevel(P); if (P.banner && S.phase === 'ta') P.banner = null; V.tick(1 / 60, false); } V.tick(1 / 60, true); },
    lines(x, y) { return V.HUD.describe(S, x, y).map(l => typeof l === 'string' ? l : (l.segs ? l.segs.map(s => s[1]).join(' · ') : l.t)); },
  };
  return true;
};
const CLIP = () => { const V = __vd; if (!window.__at) return { x: 0, y: 0, width: 390, height: 844 };
  const [a, b] = window.__at, p = V.screenOfTile(a, b), dy = window.__dy || -210;
  return { x: Math.max(0, Math.min(390 - 350, Math.round(p[0] - 175))), y: Math.max(0, Math.min(844 - 420, Math.round(p[1] + dy))), width: 350, height: 420 }; };

const CASES = {
  'dao-tac': { hash: 'map=thu_dao_tac', n: 4, fn: k => {
    const V = __vd, P = V.G.play, S = P.S, th = S.units.find(u => u.tpl === 'vien_tac');
    if (k === 0) { window.__at = null; V.lock = null; Q.run(.4); return { chests: S.chests.map(c => [c.x, c.y, c.item]) }; }
    if (k === 1) { V.hudAction('hetluot'); const e = Q.until('open'); Q.look(th.x, th.y, 2.2); Q.run(.3); return { open: e && e.item, at: [th.x, th.y], loot: th.loot }; }
    if (k === 2) { V.selectTile({ x: th.x, y: th.y }); Q.run(.05); window.__dy = -330; return { lines: Q.lines(th.x, th.y) }; }
    V.selectTile(null); window.__dy = -210; const e = Q.until('escape', 20000, true); Q.look(th.x, th.y + 1, 2.2); Q.run(.25); return { escape: !!e, at: [th.x, th.y], escaped: !!th.escaped };
  } },
  'vien-binh': { hash: 'map=thu_dao_tac', n: 4, fn: k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core;
    if (k === 0) { Q.toTurn(2); window.__at = null; V.lock = null; Q.run(.1); return { due: C.reinforceDue(S).map(w => w.tiles), hint: V.HUD.hint() }; }
    if (k === 1) { V.selectTile({ x: 5, y: 4 }); Q.look(5, 4.5, 2.2); window.__dy = -330; Q.run(.05); return { lines: Q.lines(5, 4) }; }
    if (k === 2) { V.selectTile(null); window.__dy = -210; V.hudAction('hetluot'); const e = Q.until('reinforce', 20000); Q.look(5, 4.5, 2.2); Q.run(.3); return { ok: !!e, spawned: S.units.filter(u => u.reinf).map(u => [u.tpl, u.x, u.y]) }; }
    // đứng miếu: trang mới, Trấn đặt lên miếu từ đầu → lượt 2 ô xám → cuối lượt địch "Chặn viện binh"
    return null;
  } },
  'chan': { hash: 'map=thu_dao_tac', n: 2, fn: k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core, tr = Q.by('tran');
    if (k === 0) { tr.x = 5; tr.y = 4; P.ver++; Q.toTurn(2); Q.look(5, 4.5, 2.2); Q.run(.1); return { blocked: C.reinforceDue(S).map(w => w.blocked) }; }
    V.hudAction('hetluot'); const e = Q.until('rblock', 20000); Q.run(.3); return { ok: !!e, spawned: S.units.filter(u => u.reinf).length };
  } },
  'thang-class': { hash: 'ch=ch1', n: 5, fn: k => {
    const V = __vd, G = V.G, Sv = V.Save;
    if (k === 0) {
      const N = Sv.finishChapter(Sv.newCampaign(V.DATA), G.map, V.DATA); N.chapter = 0;
      for (const m of N.party) m.lv = m.tpl === 'linh' ? 4 : 10;
      N.convoy.push('an_den'); N.record.push({ chapter: 'ch3', turns: 9, chests: 1, kept: 1, villages: 0 });
      G.campaign = N; window.__at = null; G.intro.i = (G.intro.ch.intro || []).length - 1; Q.run(.1); return { list: Sv.promotable(N, V.DATA).map(e => [e.tpl, e.ok, e.why]) };
    }
    if (k === 1) { V.hudAction('thangclass'); Q.run(.05); return G.promo; }
    if (k === 2) { V.hudAction('pc:dang'); Q.run(.05); return G.promo; }
    if (k === 3) { V.hudAction('pb:dang_tran'); Q.run(.05); return G.promo; }
    V.hudAction('pc_ok'); const u = G.map.units.find(o => o.tpl === 'dang'); Q.run(.3);
    return { promoted: [u.cls, u.tier, u.lv, u.stats.mov], convoy: G.campaign.convoy, party: G.campaign.party.find(p => p.tpl === 'dang').cls };
  } },
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], report = { file: path.basename(FILE), bytes: fs.statSync(FILE).size, cases: {} };
  for (const ca in CASES) {
    const { ctx, page } = await open(browser, errors, ca, CASES[ca].hash);
    await page.evaluate(LIB); const notes = [];
    for (let k = 0; k < CASES[ca].n; k++) {
      let r; try { r = await page.evaluate(`(${CASES[ca].fn.toString()})(${k})`); } catch (e) { errors.push(`${ca} khung ${k}: ${e.message}`); break; }
      if (r === null) break;
      notes.push(r); await page.screenshot({ path: path.join(OUT, `s85-${ca}-${k}.png`), clip: await page.evaluate(CLIP) });
    }
    report.cases[ca] = notes; console.log(ca + ': ' + JSON.stringify(notes));
    await ctx.close();
  }
  const h = [];
  for (let i = 0; i < 2; i++) {
    const { ctx, page } = await open(browser, errors, 'tatdinh' + i, 'map=thu_dao_tac');
    await page.evaluate(LIB); const fn = CASES['vien-binh'].fn.toString();
    await page.evaluate(`(${fn})(0)`); await page.evaluate(`(${fn})(1)`); await page.evaluate(`(${fn})(2)`);
    const png = await page.screenshot({ clip: await page.evaluate(CLIP) });
    h.push(crypto.createHash('sha1').update(png).digest('hex').slice(0, 12)); await ctx.close();
  }
  report.deterministic = h[0] === h[1]; report.hash = h;
  await browser.close();
  fs.writeFileSync(path.join(OUT, 's85-report.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ bytes: report.bytes, deterministic: report.deterministic, hash: h }));
  if (errors.length) { console.log('LỖI:\n' + errors.slice(0, 20).join('\n')); process.exit(1); }
  if (!report.deterministic) { console.log('KHÔNG TẤT ĐỊNH'); process.exit(1); }
  console.log('shot_dao_tac: xong, 0 lỗi console');
})().catch(e => { console.error(e); process.exit(1); });
