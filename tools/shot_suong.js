// ===== Vân Đăng · Ảnh sương & ánh sáng (tuần 8 mục 4, GDD 1.1 luật "sống", 3.3, 8) =====
// Map thử thu_suong (#map=thu_suong, rules.fog bật sẵn), logic thật, #manual tua 1/60 s mỗi khung như shot_quai.js.
//   tong     toàn map lúc vào trận · Đăng đi lên (ô đã khám phá = sương mỏng, đang thấy = trong) · chạm ô trong sương (bảng: "Trong sương", không lộ quân) · cùng cảnh khi tắt sương
//   soi      Đăng dùng Soi vào vùng sương có lính ẩn: trước · 0,25 s · 0,6 s (sương đang tan) · 1,4 s (lính lộ)
//   ma-troi  đèn giả Ma trơi trong sương (sương tự sáng xanh lục, vẫn dày) · đuốc thật (sương tan, ánh lửa ấm) · chạm ô đèn giả ("Ánh sáng lạ") · Soi lên Ma trơi → đèn giả tắt, Ma trơi lộ
// Mỗi ca 4 khung → tools/shots/s8-<ca>-<0..3>.png; ghép bằng tools/sheet_suong.py → media/tuan8-suong-<ca>.jpg.
// Đo draw call / tam giác: cùng một cảnh bật / tắt sương (sương nằm trong pass hậu kỳ → không thêm draw call / tam giác).
// Kiểm tra tất định (ca soi chạy 2 lần → khung giữa trùng từng byte). Mọi bước có timeout; thoát mã 1 nếu lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_suong.js [index.html]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_suong: quá 240 s, dừng'); process.exit(2); }, 240000).unref();

async function open(browser, errors, tag) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
  await page.goto('file://' + FILE + '#map=thu_suong&lang=vi&seed=5&manual=1', { timeout: 30000 });
  await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
  await page.evaluate(() => { const P = __vd.G.play; P.banner = null; });
  return { ctx, page };
}
const LIB = () => {
  const V = __vd, P = V.G.play, S = P.S, C = V.Core;
  window.Q = {
    by: (tpl, k) => S.units.filter(u => u.tpl === tpl && u.hp > 0)[k || 0],
    look(x, y, z) { V.lock = [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2, z || 2.4]; window.__at = [x, y]; },
    run(sec, render) { for (let i = 0; i < Math.round(sec * 60); i++) V.tick(1 / 60, false); V.tick(1 / 60, render !== false); },
    walk(u, x, y) { V.tapTile({ x: u.x, y: u.y }); V.tapTile({ x, y }); V.tapTile({ x, y }); let n = 0; while (P.anim && n++ < 600) V.tick(1 / 60, false); return { at: [u.x, u.y], undo: !!P.undo, sfx: P.sfx.map(e => e.kind) }; },
    info() { const r = V.R.renderer.info.render; return { calls: r.calls, tris: r.triangles }; },
    fogOff() { V.FOGV.on = false; V.R.mats.atmo.uniforms.uFogCol.value.w = 0; },
  };
  return true;
};
const CLIP = () => { const V = __vd; if (!window.__at) return { x: 0, y: 0, width: 390, height: 844 };
  const [a, b] = window.__at, p = V.screenOfTile(a, b), dy = window.__dy || -210;
  return { x: Math.max(0, Math.min(390 - 350, Math.round(p[0] - 175))), y: Math.max(0, Math.min(844 - 420, Math.round(p[1] + dy))), width: 350, height: 420 }; };

const CASES = {
  tong: k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core, d = Q.by('dang');
    if (k === 0) { window.__at = null; V.lock = null; Q.run(.5); return { hidden: V.UNITS.views.filter(v => v.hidden).length, info: Q.info() }; }
    if (k === 1) { const r = Q.walk(d, 3, 10); Q.run(1.2); V.selectTile(null); return Object.assign(r, { hidden: V.UNITS.views.filter(v => v.hidden).map(v => v.u.tpl) }); }
    if (k === 2) { const e = Q.by('vien_kiem', 0); V.selectTile({ x: e.x, y: e.y }); Q.run(.1); return { tile: [e.x, e.y], seen: C.seenBy(S, 'ta', e, V.DATA), lines: V.HUD.describe(S, e.x, e.y).map(l => typeof l === 'string' ? l : (l.segs ? l.segs.map(s => s[1]).join(' · ') : l.t)) }; }
    V.selectTile(null); const on = Q.info(); Q.fogOff(); Q.run(.1); return { fogOn: on, fogOff: Q.info() };
  },
  soi: k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core, d = Q.by('dang'), e = Q.by('vien_giao');
    if (k === 0) { Q.walk(d, 3, 10); Q.look(3, 7.5, 2.3); window.__dy = -250; Q.run(.8); V.selectTile(null); return { e: [e.x, e.y], seen: C.seenBy(S, 'ta', e, V.DATA) }; }
    if (k === 1) { V.hudAction('kynang'); V.hudAction('kn:soi'); V.Play.aimSkill(P, 3, 7); V.hudAction('dungkn'); Q.run(.25); return { lit: C.litAt(S, 3, 5), seen: C.seenBy(S, 'ta', e, V.DATA) }; }
    if (k === 2) { Q.run(.35); return { fog: +V.FOGV.cur[e.y * S.w + e.x].toFixed(2) }; }
    Q.run(.8); return { fog: +V.FOGV.cur[e.y * S.w + e.x].toFixed(2), shown: V.fogShow(e) };
  },
  'ma-troi': k => {
    const V = __vd, P = V.G.play, S = P.S, C = V.Core, mt = Q.by('ma_troi', 0);
    if (k === 0) { Q.look(mt.x + 1, mt.y, 2.2); window.__dy = -230; Q.run(.6); return { fake: C.fakeLights(S).map(f => [f.x, f.y]), shown: V.fogShow(mt) }; }
    if (k === 1) { Q.look(5.5, 8, 2.2); Q.run(.3); return { torch: S.lights.filter(l => l.kind === 'duoc').map(l => [l.x, l.y]) }; }
    if (k === 2) { Q.look(mt.x + 1, mt.y, 2.2); V.selectTile({ x: mt.x, y: mt.y }); Q.run(.1); return { lines: V.HUD.describe(S, mt.x, mt.y).map(l => typeof l === 'string' ? l : (l.segs ? l.segs.map(s => s[1]).join(' · ') : l.t)) }; }
    V.selectTile(null); S.lights.push({ x: mt.x, y: mt.y + 1, r: 2, until: S.turn + 3, uid: Q.by('dang').uid }); P.ver++; Q.run(1.2); return { fake: C.fakeLights(S).length, shown: V.fogShow(mt) };
  },
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], report = { file: path.basename(FILE), bytes: fs.statSync(FILE).size, cases: {} };
  for (const ca in CASES) {
    const { ctx, page } = await open(browser, errors, ca);
    await page.evaluate(LIB); const notes = [];
    for (let k = 0; k < 4; k++) {
      try { notes.push(await page.evaluate(`(${CASES[ca].toString()})(${k})`)); } catch (e) { errors.push(`${ca} khung ${k}: ${e.message}`); break; }
      await page.screenshot({ path: path.join(OUT, `s8-${ca}-${k}.png`), clip: await page.evaluate(CLIP) });
    }
    report.cases[ca] = notes; console.log(ca + ': ' + JSON.stringify(notes));
    await ctx.close();
  }
  const h = [];
  for (let i = 0; i < 2; i++) {
    const { ctx, page } = await open(browser, errors, 'tatdinh' + i);
    await page.evaluate(LIB); const fn = CASES.soi.toString();
    await page.evaluate(`(${fn})(0)`); await page.evaluate(`(${fn})(1)`); await page.evaluate(`(${fn})(2)`);
    const png = await page.screenshot({ clip: await page.evaluate(CLIP) });
    h.push(crypto.createHash('sha1').update(png).digest('hex').slice(0, 12)); await ctx.close();
  }
  report.deterministic = h[0] === h[1]; report.hash = h;
  await browser.close();
  fs.writeFileSync(path.join(OUT, 's8-report.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ bytes: report.bytes, deterministic: report.deterministic, hash: h }));
  if (errors.length) { console.log('LỖI:\n' + errors.slice(0, 20).join('\n')); process.exit(1); }
  if (!report.deterministic) { console.log('KHÔNG TẤT ĐỊNH'); process.exit(1); }
  console.log('shot_suong: xong, 0 lỗi console');
})().catch(e => { console.error(e); process.exit(1); });
