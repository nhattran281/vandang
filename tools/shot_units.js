// ===== Vân Đăng · Chụp ảnh tạo hình quân (tuần 7 mục 1, GDD 7 "Nguyên tắc tạo hình") =====
// Mở một bản build trong Chrome không giao diện, vào Ch.1–3 và chụp:
//   · toàn map ở cỡ thường (quân ~1 ô) → tools/shots/units-<nhãn>-<khung>-<chương>.png
//   · mỗi mẫu quân một ảnh: ô cắt quanh quân ở cỡ thường (phóng to ×3 để xem, không nội suy) + ảnh cận cảnh (camera zoom)
//     → tools/shots/units-<nhãn>-<khung>-<mẫu>-{o,can}.png
// Khung: dọc 390×844, ngang 844×390. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_units.js [index.html] [nhãn]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html')), TAG = process.argv[3] || 'sau';
const VIEWS = [{ id: 'doc', w: 390, h: 844 }, { id: 'ngang', w: 844, h: 390 }];
const CHS = ['ch1', 'ch2', 'ch3'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LIMIT_MS = 170000; setTimeout(() => { console.error('shot_units: quá 170 s, dừng'); process.exit(2); }, LIMIT_MS).unref();

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], done = new Set();
  for (const V of VIEWS) for (const ch of CHS) {
    const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${V.id}/${ch}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${V.id}/${ch}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=' + ch + '&lang=vi&seed=3');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    await page.evaluate(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; V.G.play.tut = null; });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: path.join(OUT, `units-${TAG}-${V.id}-${ch}.png`) });
    await page.evaluate(() => { const h = document.getElementById('hud'); if (h) h.style.visibility = 'hidden'; });   // ảnh từng quân: ẩn HUD
    // một quân mỗi mẫu (mẫu đã chụp ở chương trước thì bỏ qua)
    const list = await page.evaluate(() => { const V = __vd, P = V.G.play, seen = {}; return P.S.units.filter(u => u.hp > 0 && !seen[u.tpl] && (seen[u.tpl] = 1)).map(u => ({ tpl: u.tpl, x: u.x, y: u.y })); });
    const todo = list.filter(u => !done.has(V.id + '/' + u.tpl)); todo.forEach(u => done.add(V.id + '/' + u.tpl));
    // 1) ô cắt ở cỡ thường (camera chưa zoom): 2,6 ô quanh quân, tâm hơi cao hơn ô để lấy cả đầu
    for (const u of todo) {
      const r = await page.evaluate(({ x, y }) => { const V = __vd, a = V.screenOfTile(x, y), b = V.screenOfTile(x + 1, y), k = V.R.cssW / V.R.dw;
        return { x: a[0] * k, y: a[1] * k, t: Math.max(8, Math.hypot(b[0] - a[0], b[1] - a[1]) * k) }; }, u);
      const s = Math.round(r.t * 2.6), cx = Math.round(r.x - s / 2), cy = Math.round(r.y - s * .62);
      const clip = { x: Math.max(0, cx), y: Math.max(0, cy), width: Math.min(s, V.w - Math.max(0, cx)), height: Math.min(s, V.h - Math.max(0, cy)) };
      if (clip.width > 4 && clip.height > 4) await page.screenshot({ path: path.join(OUT, `units-${TAG}-${V.id}-${u.tpl}-o.png`), clip });
    }
    // 2) cận cảnh: khóa camera vào quân, zoom 5 (chỉ để soi chi tiết; người chơi không thấy cỡ này)
    for (const u of todo) {
      await page.evaluate(({ x, y }) => { const V = __vd, S = V.G.map; V.lock = [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2, 5]; /* = tileWorld, TS = 2 */ }, u);
      await page.waitForTimeout(700);
      const r = await page.evaluate(({ x, y }) => { const V = __vd, a = V.screenOfTile(x, y), k = V.R.cssW / V.R.dw; return { x: a[0] * k, y: a[1] * k }; }, u);
      const cw = Math.round(Math.min(V.w, V.h) * .62), cx = clamp(Math.round(r.x - cw / 2), 0, V.w - cw), cy = clamp(Math.round(r.y - cw * .86), 0, V.h - cw);
      await page.screenshot({ path: path.join(OUT, `units-${TAG}-${V.id}-${u.tpl}-can.png`), clip: { x: cx, y: cy, width: cw, height: cw } });
    }
    await page.evaluate(() => { __vd.lock = null; });
    await ctx.close();
  }
  // 3) trận đánh với rig mới (GSAP Timeline 54-anim: lao tới, vung, trúng/né, hit-stop, phản đòn) — dọc, Ch.3
  const FIGHTS = [['tran', 'ma_tranh'], ['dang', 'hum_tinh'], ['hung_no', 'ma_de'], ['cuoi', 'ma_da']];
  for (const [ta, dich] of FIGHTS) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`tran/${ta}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`tran/${ta}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=' + (dich === 'ma_da' ? 'ch2' : 'ch3') + '&lang=vi&seed=5&manual=1');   // manual: không tự chạy vòng lặp, công cụ tự tua
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    const ok = await page.evaluate(([ta, dich]) => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; P.tut = null;
      document.getElementById('hud').style.visibility = 'hidden';
      const u = S.units.find(o => o.tpl === ta), e = S.units.find(o => o.tpl === dich); if (!u || !e) return false;
      const rng = ['ma_da'].includes(dich) ? 2 : (ta === 'hung_no' ? 2 : 1);   // Cuội, Hùng Nỏ đánh xa
      const free = [[0, -rng], [rng, 0], [-rng, 0], [0, rng]].map(([dx, dy]) => [u.x + dx, u.y + dy]).find(([x, y]) => V.Core.inside(S, x, y) && !V.Core.unitAt(S, x, y));
      if (!free) return false; e.x = free[0]; e.y = free[1]; P.ver++;
      V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
      V.hudAction('danh'); V.tapTile(e);
      const W = (x, y) => [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2], a = W(u.x, u.y), b = W(e.x, e.y); V.lock = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 3.2];
      for (let i = 0; i < 40; i++) V.tick(1 / 60, false);   // camera tới chỗ khóa (chưa xác nhận đánh)
      V.hudAction('xacnhan'); return !!P.battle; }, [ta, dich]);
    if (!ok) { errors.push(`tran/${ta}: không dựng được trận với ${dich}`); await ctx.close(); continue; }
    // tua tay theo đồng hồ trận (P.battle.t): mỗi khung +0,2 s, vẽ ngay rồi chụp — không phụ thuộc tốc độ máy
    for (let k = 0; k < 8; k++) {
      const bt = await page.evaluate(() => { const V = __vd, P = V.G.play; for (let i = 0; i < 6; i++) V.tick(.2 / 7, false); V.tick(.2 / 7, true); return P.battle ? +P.battle.t.toFixed(2) : -1; });
      await page.screenshot({ path: path.join(OUT, `units-${TAG}-tran-${ta}-${k}.png`), clip: { x: 45, y: 230, width: 300, height: 300 } });
      if (k === 7) console.log(`tran ${ta}→${dich}: t=${bt}`);
    }
    await ctx.close();
  }
  await browser.close();
  console.log('mẫu đã chụp:', [...done].join(' '));
  if (errors.length) { console.log('LỖI CONSOLE:\n' + errors.slice(0, 20).join('\n')); process.exit(1); }
  console.log('shot_units: xong, 0 lỗi console');
})().catch(e => { console.error(e); process.exit(1); });
