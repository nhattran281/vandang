// ===== Vân Đăng · Ảnh kiểm tra hiển thị trạng thái (tuần 8 mục 1) =====
// Ch.3, 390×844: (1) icon trên đầu quân + bảng thông tin quân có trạng thái, (2) bảng dự báo có hàng icon trạng thái + Khiên,
// (3) nhãn nổi lúc gắn / hết / Bỏng trừ máu / mất lượt. Trạng thái gắn bằng Core.applyStatus (chỉ dựng cảnh).
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_status.js [lang]   → tools/shots/status-<lang>-<1|2|3>.png
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const LANG = process.argv[2] || 'vi';
const PREP = `(() => { const V = __vd, P = V.G.play, S = P.S, D = V.DATA; V.hudAction('vaotran'); P.banner = null;
  const by = t => S.units.find(o => o.tpl === t), ap = (u, id, x) => V.Core.applyStatus(u, Object.assign({ id }, x), D, {});
  const tran = by('tran'), dang = by('dang'), linh = by('linh'), hum = by('hum_tinh'), tr = S.units.filter(o => o.tpl === 'ma_tranh');
  ap(tran, 'khien', { amount: 5 }); ap(tran, 'cong_suc', { amount: 2 }); ap(tran, 'troi', { turns: 2 });
  ap(linh, 'ngu'); ap(dang, 'tru_trung', { amount: -20 });
  ap(tr[0], 'bong'); ap(tr[0], 'tru_thu', { amount: -4 }); ap(tr[1], 'choang'); ap(tr[2], 'me_hoac');
  window.__st = { tran, dang, linh, tr }; return true; })()`;
const STEPS = {
  1: `(() => { const V = __vd, P = V.G.play, u = window.__st.tran; V.selectTile(u); return P.S.units.length; })()`,
  2: `(() => { const V = __vd, P = V.G.play, S = P.S, u = window.__st.tran, e = window.__st.tr[0];
    const free = [[0,-1],[1,0],[-1,0],[0,1]].map(([dx,dy]) => [u.x+dx, u.y+dy]).find(([x,y]) => V.Core.inside(S,x,y) && !V.Core.unitAt(S,x,y));
    e.x = free[0]; e.y = free[1]; P.ver++;
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    V.hudAction('danh'); V.tapTile(e); return P.mode; })()`,
  3: `(() => { const V = __vd, P = V.G.play, s = window.__st;
    P.sfx.push({ uid: s.tr[0].uid, id: 'bong', kind: 'dot', amount: 3, t: .35 }, { uid: s.tr[1].uid, id: 'choang', kind: 'on', t: .3 },
      { uid: s.linh.uid, id: 'ngu', kind: 'skip', t: .3 }, { uid: s.dang.uid, id: 'tru_trung', kind: 'off', t: .4 }, { uid: s.tran.uid, id: 'khien', kind: 'on', t: .3 }); P.ver++; return P.sfx.length; })()`,
};
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  for (const k of Object.keys(STEPS)) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
    await page.goto('file://' + ROOT + '/index.html#ch=ch3&seed=3&lang=' + LANG);
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 60000 }); await page.waitForTimeout(800);
    await page.evaluate(PREP); console.log(k, await page.evaluate(STEPS[k]));
    await page.evaluate(() => { for (let i = 0; i < 3; i++) __vd.tick(1 / 60, true); });
    await page.screenshot({ path: path.join(OUT, `status-${LANG}-${k}.png`) });
    await page.close();
  }
  await browser.close();
  console.log('lỗi console:', errs.length); if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
