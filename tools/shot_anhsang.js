// ===== Vân Đăng · Chụp ánh sáng & hiệu ứng môi trường (tuần 7 mục 5, GDD 1.1, 7, 9.1) =====
// Mở một bản build trong Chrome không giao diện (#manual: công cụ tự tua đồng hồ game bằng V.tick), chụp:
//   • toàn map Ch.1–3 ở màn dọc 390×844 và ngang 844×390 → tools/shots/as-<nhãn>-<khung>-<chương>.png
//   • cận cảnh (màn dọc): đèn lồng của Đăng (chưa đi / đã đi), đom đóm quanh Linh, mép nước Ch.1 (bờ + thuyền), cầu Ch.2 (cột cầu + bèo)
//     → tools/shots/as-<nhãn>-can-<tên>.png
// Đo draw call / tam giác (12 khung, nhẹ nhất–nặng nhất) mỗi cảnh toàn map; kiểm tất định: chạy lại cùng chuỗi khung ở trang mới
// → ảnh cận cảnh đèn lồng + đom đóm trùng từng byte. In JSON, ghi tools/shots/as-<nhãn>.json. Thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_anhsang.js [index.html] [nhãn]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html')), TAG = process.argv[3] || 'sau';
setTimeout(() => { console.error('shot_anhsang: quá 240 s, dừng'); process.exit(2); }, 240000).unref();

async function open(browser, errors, ch, w, h, tag) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
  await page.goto('file://' + FILE + '#ch=' + ch + '&lang=vi&seed=3&skip=1&manual=1', { timeout: 30000 });
  await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
  await page.evaluate(() => { const V = __vd; V.G.intro = null; V.G.play.banner = null; V.G.play.tut = null; const h = document.getElementById('hud'); if (h) h.style.visibility = 'hidden'; });
  return { ctx, page };
}
// Tua n khung 1/60 s (đồng hồ game), vẽ khung cuối.
const run = (page, n) => page.evaluate(n => { const V = __vd; for (let i = 0; i < n; i++) V.tick(1 / 60, i === n - 1); }, n);
// Khoá camera vào toạ độ thế giới của một ô (lệch dx, dz ô), độ zoom z.
const lockTile = (page, x, y, z, dx = 0, dz = 0) => page.evaluate(([x, y, z, dx, dz]) => { const S = __vd.G.map; __vd.lock = [(x + dx - (S.w - 1) / 2) * 2, (y + dz - (S.h - 1) / 2) * 2, z]; }, [x, y, z, dx, dz]);
const lockUnit = (page, tpl, z) => page.evaluate(([tpl, z]) => { const v = __vd.UNITS.views.find(o => o.u.tpl === tpl && o.u.hp > 0); __vd.lock = [v.x, v.z, z]; return [v.u.x, v.u.y]; }, [tpl, z]);
const CLIP = (w, h) => ({ x: Math.round(w / 2 - 150), y: Math.round(h / 2 - 190), width: 300, height: 300 });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], stats = [], hashes = [];
  for (const V of [{ id: 'doc', w: 390, h: 844 }, { id: 'ngang', w: 844, h: 390 }]) for (const ch of ['ch1', 'ch2', 'ch3']) {
    const { ctx, page } = await open(browser, errors, ch, V.w, V.h, V.id + '/' + ch);
    await run(page, 110);
    await page.screenshot({ path: path.join(OUT, `as-${TAG}-${V.id}-${ch}.png`) });
    const st = await page.evaluate(() => { const V = __vd, i = V.R.renderer.info.render, c = [], t = [];
      for (let k = 0; k < 12; k++) { V.tick(1 / 60, true); c.push(i.calls); t.push(i.triangles); }
      return { calls: [Math.min(...c), Math.max(...c)], tris: [Math.min(...t), Math.max(...t)] }; });
    stats.push(Object.assign({ view: V.id, ch }, st)); console.log(JSON.stringify(stats[stats.length - 1]));
    if (V.id === 'doc') {
      const clip = CLIP(V.w, V.h), shot = async name => { await run(page, 40); const b = await page.screenshot({ path: path.join(OUT, `as-${TAG}-can-${name}.png`), clip }); return b; };
      if (ch === 'ch1') {
        await lockUnit(page, 'dang', 4.2); await shot('dang');
        await page.evaluate(() => { __vd.G.play.S.units.find(u => u.tpl === 'dang').done = true; }); await shot('dang-da-di');
        await page.evaluate(() => { __vd.G.play.S.units.find(u => u.tpl === 'dang').done = false; });
        await lockUnit(page, 'linh', 4.2); await shot('linh');
        await lockTile(page, 5, 2, 3.2, 0, .3); await shot('ch1-thuyen');
        await lockTile(page, 1, 3, 3.2, 0, -.3); await shot('ch1-bo');
        // tất định: cùng chuỗi khung từ đầu ở trang mới → cùng ảnh (đèn lồng + đom đóm theo đồng hồ game)
        for (let r = 0; r < 2; r++) {
          const o = await open(browser, errors, 'ch1', V.w, V.h, 'tat-dinh');
          await run(o.page, 30); await lockUnit(o.page, 'dang', 4.2); await run(o.page, 47);
          hashes.push(crypto.createHash('md5').update(await o.page.screenshot({ clip })).digest('hex'));
          await o.ctx.close();
        }
      }
      if (ch === 'ch2') { await lockTile(page, 4, 7, 3.2); await shot('ch2-cau'); await lockTile(page, 8, 6, 3.2, 0, -.5); await shot('ch2-bo'); }
    }
    await ctx.close();
  }
  await browser.close();
  const det = hashes.length === 2 && hashes[0] === hashes[1];
  if (hashes.length && !det) errors.push('ảnh hai lần chạy khác nhau: ' + hashes.join(' '));
  const res = { bytes: fs.statSync(FILE).size, stats, tatDinh: det };
  fs.writeFileSync(path.join(OUT, `as-${TAG}.json`), JSON.stringify(res, null, 1));
  console.log('tất định:', det, '· index.html', res.bytes, 'byte');
  if (errors.length) { console.error('LỖI CONSOLE:\n' + errors.join('\n')); process.exit(1); }
})();
