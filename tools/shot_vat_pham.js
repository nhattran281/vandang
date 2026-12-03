// ===== Vân Đăng · Chụp ảnh Vật phẩm + quan tiền (tuần 9 mục 3, GDD 5.5, 2.1, 3.3) =====
// Mở bản build trong Chrome không giao diện (390×844), Ch.4 (#ch=ch4), chụp vào tools/shots/vp-*.png:
//   · menu     Trấn bị thương mang 4 món → menu sau khi đi có nút Vật phẩm → bảng Vật phẩm (Túi 4/4, Thuốc ×2, Nước gừng, Đuốc)
//   · dubao    chọn Thuốc → Linh kề bên (thiếu máu) tô xanh, bảng dự báo "+N HP (a → b)"
//   · thuoc    vừa Dùng: hiệu ứng hồi máu của Tụng Kinh trên Linh + nhãn "Dùng Thuốc" / "+N HP"
//   · duoc     Mèo cắm Đuốc trong sương: đuốc cháy trên ô, sương tan bán kính 2 (hiệu ứng Soi), nhãn "Cắm đuốc"
//   · chuong   màn chương có dòng Quan tiền
//   · ketqua   màn kết quả có "Quan tiền: +N (có M)"
//   · menu-en  như menu, tiếng Anh
//   · mang     Ch.1: lính Viện mang Thuốc — icon rương xanh trên đầu, bảng thông tin "Mang: Thuốc · hạ được thì rơi"
//   · nhat     Ch.1: Trấn hạ lính mang Thuốc → nhãn "Nhặt: Thuốc"
// Ghép bằng tools/sheet_vat_pham.py → media/tuan9-vat-pham.jpg. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome timeout 200 node tools/shot_vat_pham.js [index.html]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_vat_pham: quá 190 s, dừng'); process.exit(2); }, 190000).unref();

// Trấn (bị thương) mang 4 món, Linh kề bên thiếu máu; chọn Trấn → đứng tại chỗ → menu. Camera khoá gần.
const MENU = `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null;
  const u = S.units.find(o => o.tpl === 'tran'), l = S.units.find(o => o.tpl === 'linh');
  u.items = ['thuoc', 'thuoc', 'nuoc_gung', 'duoc']; u.hp -= 4; for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { const o = V.Core.unitAt(S, u.x + dx, u.y + dy), T = V.Core.terrainOf(S, u.x + dx, u.y + dy, V.DATA); if ((!o || o === l) && T && T.cost.bo != null) { l.x = u.x + dx; l.y = u.y + dy; break; } } l.hp -= 7; P.ver++;
  V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
  __vd.lock = [(u.x - (S.w - 1) / 2) * 2, (u.y - 1 - (S.h - 1) / 2) * 2, 1.7]; V.HUD.draw();
  const btn = V.HUD.btns.some(b => b.act === 'vatpham'); V.hudAction('vatpham'); return btn && P.mode === 'vatpham'; })()`;
const AIM = `(() => { const V = __vd, P = V.G.play, l = P.S.units.find(o => o.tpl === 'linh'); V.hudAction('vp:thuoc'); V.tapTile(l); return P.mode === 'muctieu_vp' && !!P.ifc && P.iAim.x === l.x && P.iAim.y === l.y; })()`;
const USE = `(() => { const V = __vd, P = V.G.play; V.hudAction('dungvp'); for (let i = 0; i < 14; i++) V.step(1 / 30); return !!P.cast && P.cast.item === 'thuoc'; })()`;
// Mèo mang Đuốc, cắm xuống ô kề phía trước (trong sương).
const TORCH = `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const m = S.units.find(o => o.tpl === 'meo');
  m.items = ['duoc']; P.ver++; V.tapTile(m); V.tapTile(m); V.tapTile(m); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
  V.hudAction('vatpham'); V.hudAction('vp:duoc'); const t = P.iTargets.filter(t => t.y < m.y).sort((a, b) => a.y - b.y)[0] || P.iTargets[0];
  V.tapTile(t); const ok = !!P.ifc && P.ifc.light; V.hudAction('dungvp'); for (let i = 0; i < 90 && P.cast; i++) V.step(1 / 30); for (let i = 0; i < 6; i++) V.step(1 / 30);
  __vd.lock = [(t.x - (S.w - 1) / 2) * 2, (t.y - (S.h - 1) / 2) * 2, 1.8]; V.selectTile(t);
  return ok && S.lights.some(l => l.kind === 'duoc' && l.x === t.x && l.y === t.y); })()`;
const CHAPTER = `(() => { const V = __vd; if (!V.G.campaign || !V.G.intro) return false; V.G.campaign.money = 350; V.HUD.draw(); return true; })()`;
const CARRY = `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const e = S.units.find(o => o.side === 'dich' && o.items);
  __vd.lock = [(e.x - (S.w - 1) / 2) * 2, (e.y - (S.h - 1) / 2) * 2, 1.7]; V.selectTile({ x: e.x, y: e.y }); V.HUD.draw(); return !!e; })()`;
const PICK = `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const e = S.units.find(o => o.side === 'dich' && o.items), t = S.units.find(o => o.tpl === 'tran');
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const T = V.Core.terrainOf(S, e.x + dx, e.y + dy, V.DATA); if (!V.Core.unitAt(S, e.x + dx, e.y + dy) && T && T.cost.bo != null) { t.x = e.x + dx; t.y = e.y + dy; break; } }
  e.hp = 1; e.stats.spd = 0; e.stats.lck = 0; e.stats.def = 0; P.ver++; V.tapTile(t); V.tapTile(t); V.tapTile(t); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
  V.hudAction('danh'); V.tapTile(e); V.hudAction('xacnhan'); for (let i = 0; i < 400 && P.battle; i++) V.step(1 / 30); for (let i = 0; i < 6; i++) V.step(1 / 30);
  __vd.lock = [(t.x - (S.w - 1) / 2) * 2, (t.y - (S.h - 1) / 2) * 2, 1.7]; return e.hp <= 0 && (t.items || []).includes('thuoc'); })()`;
const RESULT = `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null;
  P.over = { win: true, type: 'boss', turns: 9, saved: { ok: true, done: false, lanterns: 0, next: 'ch4', money: { gain: 450, total: 800 } } }; V.G.ended = true; return true; })()`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], res = {};
  async function shot(name, steps, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=' + (opts.ch || 'ch4') + '&lang=' + (opts.lang || 'vi') + '&seed=3');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    await page.waitForTimeout(300);
    res[name] = [];
    for (const s of steps) res[name].push(await page.evaluate(s));
    await page.waitForTimeout(opts.wait || 1500);
    await page.screenshot({ path: path.join(OUT, `vp-${name}.png`) });
    console.log('shot', name, JSON.stringify(res[name]));
    await ctx.close();
  }
  await shot('menu', [MENU]);
  await shot('dubao', [MENU, AIM]);
  await shot('thuoc', [MENU, AIM, USE], { wait: 250 });
  await shot('duoc', [TORCH], { wait: 1800 });
  await shot('chuong', [CHAPTER], { wait: 600 });
  await shot('ketqua', [RESULT], { wait: 900 });
  await shot('menu-en', [MENU], { lang: 'en' });
  await shot('mang', [CARRY], { ch: 'ch1', wait: 900 });
  await shot('nhat', [PICK], { ch: 'ch1', wait: 200 });
  await browser.close();
  const bad = Object.entries(res).filter(([k, v]) => v.some(x => x === false));
  if (errors.length) console.log('LỖI CONSOLE:\n  ' + errors.join('\n  '));
  if (bad.length) console.log('KHÔNG DỰNG ĐƯỢC:', JSON.stringify(bad));
  process.exit(errors.length || bad.length ? 1 : 0);
})();
