// ===== Vân Đăng · Chụp bảng màu + cây cối theo chương (tuần 7 mục 3, GDD 9.1, 12) =====
// Mở một bản build trong Chrome không giao diện, vào Ch.1–3 ở màn dọc 390×844 và ngang 844×390, ẩn HUD rồi chụp
// toàn map → tools/shots/biome-<nhãn>-<khung>-<chương>.png. Đo ở mỗi cảnh: số draw call và số tam giác của một khung
// (renderer.info sau renderFrame: gồm bóng đổ + hậu kỳ), in JSON một dòng mỗi cảnh và ghi tools/shots/biome-<nhãn>.json.
// Thêm cảnh "che": chọn ô có quân đứng sau rừng (Ch.3) để xem cây hạ thấp khi che quân / ô đang chọn.
// Mọi bước có timeout; thoát mã 1 nếu có lỗi console.
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_biome.js [index.html] [nhãn]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'index.html')), TAG = process.argv[3] || 'sau';
const VIEWS = [{ id: "doc", w: 390, h: 844 }, { id: "ngang", w: 844, h: 390 }].filter(v => !process.env.VIEW || v.id === process.env.VIEW);
const CHS = ['ch1', 'ch2', 'ch3'];
setTimeout(() => { console.error('shot_biome: quá 150 s, dừng'); process.exit(2); }, 150000).unref();

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], stats = [];
  for (const V of VIEWS) for (const ch of CHS) {
    const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(`${V.id}/${ch}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`${V.id}/${ch}: ${e.message}`));
    await page.goto('file://' + FILE + '#ch=' + ch + '&lang=vi&seed=3&skip=1');
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
    await page.evaluate(() => { const V = __vd; V.G.intro = null; V.G.play.banner = null; V.G.play.tut = null; const h = document.getElementById('hud'); if (h) h.style.visibility = 'hidden'; });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: path.join(OUT, `biome-${TAG}-${V.id}-${ch}.png`) });
    // 12 khung: bóng đổ không vẽ lại mỗi khung (scheduleShadows) → ghi khung nhẹ nhất và nặng nhất
    const st = await page.evaluate(() => { const V = __vd, i = V.R.renderer.info.render, c = [], t = [];
      for (let k = 0; k < 12; k++) { V.tick(1 / 60, true); c.push(i.calls); t.push(i.triangles); }
      return { calls: [Math.min(...c), Math.max(...c)], tris: [Math.min(...t), Math.max(...t)], deco: V.G.B.deco ? V.G.B.deco.n : 0 }; });
    // Cây không che quân: sau khi ổn định, không cây nào còn đứng thẳng (k > 0,9) mà che chân/thân của quân còn sống (30-cay).
    st.che = await page.evaluate(() => { const V = __vd, cam = V.R.cam, D = V.G.B.deco, v3 = new THREE.Vector3(), r3 = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      const pr = (x, y, z) => { v3.set(x, y, z).project(cam); return { x: v3.x, y: v3.y, z: v3.z }; }; let bad = 0, low = 0;
      for (const it of D.items) { if (it.k < .9) low++; if (!it.occ || it.k < .9) continue; const sp = it.sp, b = pr(sp.x, sp.y, sp.z), t = pr(sp.x, sp.y + it.h, sp.z), rr = pr(sp.x + r3.x * it.r, sp.y + it.h, sp.z + r3.z * it.r), rw = Math.abs(rr.x - t.x);
        const box = { x0: Math.min(b.x, t.x) - rw, x1: Math.max(b.x, t.x) + rw, y0: Math.min(b.y, t.y), y1: Math.max(b.y, t.y), z: b.z };
        for (const vw of V.UNITS.views) if (vw.u.hp > 0 && (V.decoHides(box, pr(vw.x, vw.y + .15, vw.z)) || V.decoHides(box, pr(vw.x, vw.y + 1, vw.z)))) bad++; }
      return { thap: low, che: bad }; });
    if (st.che.che) errors.push(`${V.id}/${ch}: ${st.che.che} cây còn che quân`);
    stats.push(Object.assign({ view: V.id, ch }, st)); console.log(JSON.stringify(stats[stats.length - 1]));
    if (process.env.CLOSE) {   // cận cảnh từng loại cây (chỉ để soi hình; người chơi không thấy cỡ này)
      const kinds = await page.evaluate(() => [...new Set(__vd.G.B.deco.items.map(o => o.sp.kind))]);
      for (const k of kinds) {
        await page.evaluate(k => { const V = __vd, d = V.G.B.deco.items, it = d.filter(o => o.sp.kind === k)[Math.floor(d.filter(o => o.sp.kind === k).length / 2)]; V.lock = [it.sp.x, it.sp.z, 4]; }, k);
        await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, `biome-${TAG}-${V.id}-${ch}-can-${k}.png`), clip: { x: Math.round(V.w / 2 - 130), y: Math.round(V.h / 2 - 170), width: 260, height: 260 } });
      }
      await page.evaluate(() => { __vd.lock = null; });
    }
    if (ch === 'ch3') {   // cảnh che: chọn một quân địch đứng sau rừng
      await page.evaluate(() => { const V = __vd, S = V.G.map, u = S.units.find(o => o.hp > 0 && o.tpl === 'ma_de') || S.units.find(o => o.side !== 'ta' && o.hp > 0); V.selectTile({ x: u.x, y: u.y }); });
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(OUT, `biome-${TAG}-${V.id}-ch3-che.png`) });
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, `biome-${TAG}.json`), JSON.stringify({ bytes: fs.statSync(FILE).size, stats }, null, 1));
  console.log('index.html', fs.statSync(FILE).size, 'byte');
  if (errors.length) { console.error('LỖI CONSOLE:\n' + errors.join('\n')); process.exit(1); }
})();
