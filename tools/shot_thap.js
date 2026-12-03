// ===== Vân Đăng · Chụp ảnh Thắp tháp + Linh thăng Đèn Thiêng (tuần 9 mục 2, GDD 2.1, 3.3, 7) =====
// Mở bản build trong Chrome không giao diện (390×844), vào map thử #map=thu_thap và chụp vào tools/shots/thap-*.png:
//   · truoc     Linh đứng trên tháp đèn chưa thắp (lửa tắt, sương nhẹ), menu có nút Thắp
//   · dang      vừa Thắp: tháp le lói, đom đóm bay xoắn từ Linh lên đỉnh tháp, bảng thông tin ô tháp "Đang thắp 1/1"
//   · cut       đầu lượt sau: khoảnh khắc tháp sáng (cột sáng, vòng sáng loang, dải chữ + "Linh thăng Đèn Thiêng") — giữa khoảnh khắc
//   · sang      sau khoảnh khắc: tháp sáng, sương tan bán kính 4; bảng thông tin của Linh (Đèn Thiêng, cấp 1)
//   · gian      bị đánh mất HP trong lượt địch → nhãn "Thắp bị gián đoạn!"
//   · cut-en    như cut, tiếng Anh
// Ghép bằng tools/sheet_thap.py → media/tuan9-thap-*.jpg. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome timeout 200 node tools/shot_thap.js [index.html]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_thap: quá 190 s, dừng'); process.exit(2); }, 190000).unref();

// Dọn đường: đặt Linh kề tháp (6,2), dời lính kiếm ở (6,1) ra xa (chỉ dựng cảnh), chọn Linh → đi lên tháp → menu.
const ONTOWER = `(() => { const V = __vd, P = V.G.play, S = P.S; P.banner = null;
  const k = S.units.find(o => o.tpl === 'vien_kiem' && o.x === 6 && o.y === 1); if (k) { k.x = 0; k.y = 0; }
  const l = S.units.find(o => o.tpl === 'linh'); l.x = 6; l.y = 4; P.ver++;
  V.tapTile(l); V.tapTile({ x: 6, y: 2 }); V.tapTile({ x: 6, y: 2 }); for (let i = 0; i < 90 && P.anim; i++) V.step(1 / 30);
  __vd.lock = [(6 - (S.w - 1) / 2) * 2, (3 - (S.h - 1) / 2) * 2, 1.9]; V.HUD.draw(); return P.mode === 'menu' && V.HUD.btns.some(b => b.act === 'thap'); })()`;
const LIGHT = `(() => { const V = __vd, P = V.G.play; V.hudAction('thap'); for (let i = 0; i < 20; i++) V.step(1 / 30); V.selectTile({ x: 6, y: 2 }); return !!V.Core.channelOf(P.S, P.S.units.find(o => o.tpl === 'linh')); })()`;
// Hết lượt ta (bỏ qua hoạt cảnh lượt địch) tới đầu lượt ta kế; hurt: Linh mất HP trong lượt địch (giả lập bị đánh).
const NEXT = hurt => `(() => { const V = __vd, P = V.G.play, S = P.S; V.selectTile(null); for (const u of S.units) if (u.side === 'ta') u.done = true;
  if (!${hurt ? 1 : 0}) S.units.filter(o => o.side === 'dich').forEach(o => { o.inventory = []; o.weapon = null; });   /* chỉ dựng cảnh: địch không đánh được */
  P.ff = 0; const ok = V.Play.endTurn(P), busy = JSON.stringify({ m: P.mode, b: !!P.banner, a: !!P.anim, c: !!P.cast, ph: S.phase });
  for (let i = 0; i < 4000 && S.phase !== 'ta'; i++) { if (${hurt ? 1 : 0} && S.phase === 'dich') { const l = S.units.find(o => o.tpl === 'linh'); if (l.hp === l.stats.hp) l.hp -= 3; } V.step(1 / 30); }
  return ok ? S.phase === 'ta' : 'endTurn lỗi ' + busy; })()`;
// Dừng khoảnh khắc ở giữa (k = .35) để chụp (đồng hồ thật vẫn chạy nhưng dur rất dài).
const HOLDCUT = `(() => { const P = __vd.G.play; if (!P.cut) return false; P.cut.dur = 1000; P.cut.t = 350; return true; })()`;
const AFTER = `(() => { const V = __vd, P = V.G.play; V.Play.skipCut(P); for (let i = 0; i < 60; i++) V.step(1 / 30); P.banner = null; const l = P.S.units.find(o => o.tpl === 'linh'); V.selectTile({ x: l.x, y: l.y }); return l.cls; })()`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], res = {};
  async function shot(name, steps, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + '#map=thu_thap&lang=' + (opts.lang || 'vi') + '&seed=3');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    await page.waitForTimeout(300);
    res[name] = [];
    for (const s of steps) res[name].push(await page.evaluate(s));
    await page.waitForTimeout(opts.wait || 1800);
    await page.screenshot({ path: path.join(OUT, `thap-${name}.png`) });
    console.log('shot', name, JSON.stringify(res[name]));
    await ctx.close();
  }
  await shot('truoc', [ONTOWER]);
  await shot('dang', [ONTOWER, LIGHT]);
  await shot('cut', [ONTOWER, LIGHT, NEXT(false), HOLDCUT]);
  await shot('sang', [ONTOWER, LIGHT, NEXT(false), AFTER], { wait: 2600 });
  await shot('gian', [ONTOWER, LIGHT, NEXT(true), `(() => { const P = __vd.G.play; P.banner = null; return P.sfx.map(e => e.kind).join(','); })()`], { wait: 500 });
  await shot('cut-en', [ONTOWER, LIGHT, NEXT(false), HOLDCUT], { lang: 'en' });
  await browser.close();
  const bad = Object.entries(res).filter(([k, v]) => v.slice(0, 2).some(x => x === false));
  if (errors.length) console.log('LỖI CONSOLE:\n  ' + errors.join('\n  '));
  if (bad.length) console.log('KHÔNG DỰNG ĐƯỢC:', JSON.stringify(bad));
  process.exit(errors.length || bad.length ? 1 : 0);
})();
