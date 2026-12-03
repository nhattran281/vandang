// ===== Vân Đăng · Chụp ảnh Map D + Ch.4 "Chợ Ma" (tuần 9 mục 1, GDD 9.1, 9.2, 7) =====
// Mở bản build trong Chrome không giao diện (390×844), vào #ch=ch4 và chụp vào tools/shots/ch4-*.png:
//   · toàn map có sương (như người chơi thấy lúc vào trận) + toàn map tắt sương (chỉ để xem kiến trúc: nhà phố mái ngói, mái đi được, miếu, sạp, đèn lồng giấy)
//   · cận cảnh quân mới: Mèo, Sư Không (trên miếu), Ngạ quỷ, chỉ huy Viện
//   · menu có nút Nói chuyện + hộp hội thoại chiêu mộ Sư Không
//   · viện binh Ngạ quỷ báo trước (ô tím) ở miếu
// Ghép bằng tools/sheet_ch4.py → media/tuan9-*.jpg. Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome timeout 200 node tools/shot_ch4.js [index.html]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
setTimeout(() => { console.error('shot_ch4: quá 180 s, dừng'); process.exit(2); }, 180000).unref();
const NOFOG = `(() => { const V = __vd; V.FOGV.on = false; V.R.mats.atmo.uniforms.uFogCol.value.w = 0; return 1; })()`;
const cam = (x, y, z) => `(() => { const S = __vd.G.map; __vd.lock = [(${x} - (S.w - 1) / 2) * 2, (${y} - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function shot(name, steps, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=ch4&lang=' + (opts.lang || 'vi') + '&seed=3');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    await page.evaluate(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; });
    for (const s of steps) await page.evaluate(s);
    if (opts.hud === false) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(OUT, `ch4-${name}.png`) });
    console.log('shot', name);
    await ctx.close();
  }
  await shot('suong', [], { hud: false });
  await shot('kientruc', [NOFOG], { hud: false });
  await shot('kientruc-gan', [NOFOG, cam(5, 6, 2.1)], { hud: false });
  const unit = tpl => `(() => { const u = __vd.G.map.units.find(o => o.tpl === '${tpl}'); return [u.x, u.y]; })()`;
  for (const [tpl, z] of [['meo', 5], ['su_khong', 5], ['nga_quy', 5], ['vien_chi_huy', 5]])
    await shot('quan-' + tpl, [NOFOG, `(() => { const [x, y] = ${unit(tpl)}; const S = __vd.G.map; __vd.lock = [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2, ${z}]; return 1; })()`], { hud: false, w: 390, h: 420 });
  const toMieu = `(() => { const V = __vd, P = V.G.play, u = P.S.units.find(o => o.tpl === 'linh'); u.x = 2; u.y = 4; P.ver++;
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); return P.mode; })()`;
  await shot('noi-chuyen', [toMieu]);
  await shot('thoai', [toMieu, `(() => { __vd.hudAction('noichuyen'); __vd.hudAction('tiep_thoai'); return 1; })()`]);
  await shot('thoai-en', [toMieu, `(() => { __vd.hudAction('noichuyen'); return 1; })()`], { lang: 'en' });
  await shot('vien-binh', [`(() => { const V = __vd, P = V.G.play; P.S.turn = 2; P.ver++; V.selectTile({ x: 2, y: 4 }); return 1; })()`, cam(2, 5, 2.2)]);
  await browser.close();
  if (errors.length) { console.log('LỖI CONSOLE:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('xong, lỗi console: 0');
})();
