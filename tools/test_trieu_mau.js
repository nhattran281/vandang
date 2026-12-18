// T13-11 / T13-12 · Lỗ sương quanh quân, LUT màu theo biome, hoạt ảnh nước dâng + quân bị cuốn trượt. Chỉ phần vẽ.
// Cần Playwright + Chrome/Chromium (CHROME=… nếu không ở đường dẫn mặc định). Dùng index.html đã build ở gốc repo.
//   1. Lỗ sương (Ch.5, Ch.7): số lỗ = số quân đang vẽ (tối đa 12); quân địch bị sương che không có lỗ (không lộ chỗ đứng); ma có lỗ nhỏ hơn người;
//      ?nolo và đồ họa nhẹ (R.lite) tắt lỗ; bản có lỗ khác bản ?nolo.
//   2. LUT: thông số 0 cho LUT đồng nhất; Ch.2 có LUT (khác bản ?nolut); đồ họa nhẹ tắt LUT; hai lần chạy giống hệt.
//   3. Nước dâng (Ch.8, ép đổi mức nước + quân bị đẩy): lớp nước cũ chìm / mờ, lớp mới nổi / hiện dần trong ~0,6 s rồi dọn; quân bị cuốn trượt từ ô cũ
//      sang ô mới đơn điệu rồi dừng đúng ô mới; Bỏ qua (P.ff = 0) và Hoạt ảnh trận Tắt thì không có hoạt ảnh; hai lần chạy giống hệt.
// Ảnh 3 khung giữa hoạt ảnh nước dâng ghi vào QA_OUT (mặc định /tmp/trieu).
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const INDEX = path.join(__dirname, '..', 'index.html');
const URL = 'http://127.0.0.1/index.html';
const OUT = process.env.QA_OUT || '/tmp/trieu';
const exe = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
if (!exe) { console.log('test_trieu_mau: không có Chrome/Chromium (đặt CHROME=…) — chưa kiểm được.'); process.exit(0); }

const hashOf = (ch, extra = '') => new URLSearchParams({ ch, skip: '1', seed: '3', lang: 'vi', manual: '1' }).toString() + extra;

// Mở một cảnh ở lượt đầu; fn chạy trong trang với window.__vd. Trả [kết quả, ảnh PNG base64].
async function run(browser, ch, extra, fn, arg) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  try {
    await ctx.route(URL + '?*', r => r.fulfill({ path: INDEX, contentType: 'text/html' }));
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${URL}?capture=${ch}&r=${Math.random()}#${hashOf(ch, extra)}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__vd?.G.play);
    const res = await page.evaluate(fn, arg);
    if (errors.length) throw new Error(errors.join(', '));
    return [res, (await page.screenshot({ scale: 'css' })).toString('base64')];
  } finally { await ctx.close(); }
}

async function diff(browser, a, b) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async ([x, y]) => {
      const load = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
      const p = await load(x), q = await load(y); let n = 0;
      for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) > 12 || Math.abs(p[i + 1] - q[i + 1]) > 12 || Math.abs(p[i + 2] - q[i + 2]) > 12) n++;
      return n;
    }, [a, b]);
  } finally { await page.close(); }
}

// ----- chạy trong trang -----
// Mỗi hàm chạy riêng trong trang nên không dùng chung được hàm phụ: dựng cảnh = tick, 40 bước, vẽ một khung.
const holes = () => {
  { const W = window.__vd; W.tick(1 / 30); for (let i = 0; i < 40; i++) W.step(1 / 30); W.tick(1 / 30, true); }
  const V = window.__vd, U = V.R.mats.atmo.uniforms, n = U.uHoleN.value, H = U.uHole.value.slice(0, n).map(h => [h.x, h.y, h.z, h.w]);
  const vis = V.UNITS.views.filter(v => v.u.hp > 0 && !v.hidden && !v.u.escaped), hid = V.UNITS.views.filter(v => v.u.hp > 0 && v.hidden);
  const near = (v, h) => Math.hypot(h[0] - v.x, h[1] - v.z) < 0.01;
  return {
    n, vis: vis.length, hid: hid.length, lutK: V.R.mats.comp.uniforms.uLutK.value,
    leak: hid.filter(v => H.some(h => Math.hypot(h[0] - v.x, h[1] - v.z) < 0.5)).length,
    unmatched: H.filter(h => !vis.some(v => near(v, h))).length,
    maW: Math.max(0, ...vis.filter(v => v.group === 'ma').map(v => H.find(h => near(v, h))?.[3] ?? 0)),
    manW: Math.max(0, ...vis.filter(v => v.group !== 'ma').map(v => H.find(h => near(v, h))?.[3] ?? 0)),
    hasMa: vis.some(v => v.group === 'ma'),
  };
};
const lite = () => { const V = window.__vd; { const W = window.__vd; W.tick(1 / 30); for (let i = 0; i < 40; i++) W.step(1 / 30); W.tick(1 / 30, true); } V.R.lite = 1; V.step(1 / 30); V.tick(1 / 30, true); return { n: V.R.mats.atmo.uniforms.uHoleN.value, k: V.R.mats.comp.uniforms.uLutK.value }; };
const lutInfo = () => {
  { const W = window.__vd; W.tick(1 / 30); for (let i = 0; i < 40; i++) W.step(1 / 30); W.tick(1 / 30, true); } const V = window.__vd, L = V.R.lut, z = new Uint8Array(256 * 16 * 4); V.R.bakeLut(z, new Array(V.R.lutN).fill(0));
  let ident = 0; for (let y = 0; y < 16; y++) for (let s = 0; s < 16; s++) for (let x = 0; x < 16; x++) { const o = ((y * 256) + s * 16 + x) * 4; ident = Math.max(ident, Math.abs(z[o] - Math.round(x / 15 * 255)), Math.abs(z[o + 1] - Math.round(y / 15 * 255)), Math.abs(z[o + 2] - Math.round(s / 15 * 255))); }
  return { has: L.has, w: L.tex.image.width, h: L.tex.image.height, k: V.R.mats.comp.uniforms.uLutK.value, ident, con: L.cur[6], acc: L.cur[11] + L.cur[15] + L.cur[19] };
};

// Ch.8: ép mức nước 0 → 2 ở lượt 3: Đăng đứng ô nước 1 bị đẩy lên; trả mốc theo thời gian (toạ độ thế giới của quân qua từng khung).
const tideRun = ({ mode, ff, frames }) => {
  const V = window.__vd, { G, Core, R } = V, P = G.play, S = P.S, TR = R.trieu;
  if (mode) G.animMode = mode; if (ff != null) P.ff = ff;
  P.banner = null;   // băng chữ đầu lượt không che ảnh
  V.tick(1 / 30); for (let i = 0; i < 20; i++) V.step(1 / 30);
  const u = S.units.find(o => o.tpl === 'dang'), T = S.tide, view = () => V.UNITS.views.find(v => v.u === u);
  let spot = null; for (let y = 0; y < S.h && !spot; y++) for (let x = 0; x < S.w; x++) if (T.mask[y][x] === '1' && !Core.unitAt(S, x, y)) { spot = [x, y]; break; }
  u.x = spot[0]; u.y = spot[1]; V.step(1 / 30);
  const o = { x: view().x, z: view().z };   // chỗ vẽ ở ô cũ
  S.turn = 3;
  const ev = Core.tidePhaseStart(S, 'ta', P.data), push = ev.find(e => e.kind === 'tidePush' && e.uid === u.uid);
  for (const e of ev) if (e.uid != null) P.sfx.push(Object.assign({ t: 0 }, e));
  const rows = [];
  for (let i = 0; i < frames; i++) {
    V.tick(1 / 30, i === frames - 1);   // tick đã gồm một bước step
    const v = view(), mk = [TR.water, TR.shade].filter(Boolean);
    rows.push({ x: v.x, z: v.z, out: !!TR.out, op: mk.length ? mk[0].material.opacity : null, py: mk.length ? mk[0].position.y : null, fk: TR.fk });
  }
  return { from: push.from, to: push.to, o, rows };
};

(async () => {
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fail = 0;
  const check = (ok, msg) => { console.log((ok ? 'ok ' : 'LỖI ') + msg); if (!ok) fail++; };
  try {
    // 1. Lỗ sương
    for (const ch of ['ch5', 'ch7']) {
      const [h, on] = await run(browser, ch, '', holes);
      check(h.n > 0 && h.n === Math.min(12, h.vis), `${ch}: ${h.n} lỗ sương = ${h.vis} quân đang vẽ (tối đa 12)`);
      check(h.unmatched === 0, `${ch}: mọi lỗ nằm đúng chỗ một quân đang vẽ`);
      check(h.leak === 0, `${ch}: ${h.hid} quân bị sương che không có lỗ (không lộ chỗ đứng)`);
      if (h.hasMa) check(h.maW < h.manW, `${ch}: ma giữ sương dày hơn người (độ giảm ${h.maW} < ${h.manW})`);
      const [h0, off] = await run(browser, ch, '&nolo=1', holes);
      check(h0.n === 0, `${ch}: ?nolo tắt lỗ sương`);
      const d = await diff(browser, on, off);
      check(ch === 'ch5' ? d > 0 : d > 100, `${ch}: bản có lỗ sương khác bản ?nolo ở ${d} điểm (Ch.5 sương mỏng sẵn quanh quân nên khác ít)`);
      const [l] = await run(browser, ch, '', lite);
      check(l.n === 0 && l.k === 0, `${ch}: đồ họa nhẹ tắt lỗ sương và LUT`);
    }
    // 2. LUT
    const [li, c1] = await run(browser, 'ch2', '', lutInfo), [, c2] = await run(browser, 'ch2', '', lutInfo), [, c0] = await run(browser, 'ch2', '&nolut=1', lutInfo);
    check(li.has && li.w === 256 && li.h === 16 && li.k === 1, `ch2: LUT ${li.w}×${li.h} đã bake và đang bật`);
    check(li.ident <= 1, `thông số 0 cho LUT đồng nhất (lệch lớn nhất ${li.ident}/255)`);
    check(li.con > 0 && li.acc > 0, `ch2: biome ben_do có tương phản (${li.con}) và điểm nhấn màu`);
    const dl = await diff(browser, c1, c0);
    check(dl > 2000, `ch2: bản có LUT khác bản ?nolut ở ${dl} điểm`);
    check(await diff(browser, c1, c2) === 0, 'ch2: hai lần chạy cùng cảnh giống hệt (tất định)');
    // 3. Nước dâng
    const FR = 30;
    const [t1, s1] = await run(browser, 'ch8', '', tideRun, { frames: FR }), [t2, s2] = await run(browser, 'ch8', '', tideRun, { frames: FR });
    const e = t1.rows[t1.rows.length - 1], dd = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), span = dd(t1.o, e);
    const r = t1.rows.map(q => ({ ...q, d0: dd(q, t1.o), d1: dd(q, e) }));
    check(!!t1.from && !!t1.to, `Ch.8: Đăng bị nước cuốn từ ô ${t1.from} sang ô ${t1.to}`);
    check(span > 1 && r[0].d0 < span * 0.2 && r[r.length - 1].d1 < 1e-6, 'quân bị cuốn bắt đầu ở ô cũ và dừng đúng ô mới');
    let mono = true; for (let i = 1; i < r.length; i++) if (r[i].d0 + 1e-6 < r[i - 1].d0) mono = false;
    check(mono, 'quân trượt đơn điệu từ ô cũ sang ô mới');
    const mid = r[8];
    check(mid.d0 > 0.05 * span && mid.d1 > 0.05 * span, 'giữa hoạt ảnh quân còn đang ở giữa hai ô (không dịch chuyển tức thì)');
    check(r[1].out && r[1].op < 0.15 && r[1].py < -0.2, 'đầu hoạt ảnh: lớp nước cũ còn, lớp mới gần trong suốt và còn chìm');
    check(r[8].op > r[1].op && r[8].py > r[1].py, 'lớp nước mới hiện dần và nổi lên');
    check(!r[FR - 1].out && Math.abs(r[FR - 1].py) < 1e-6 && r[FR - 1].fk === 1, 'sau ~0,6 s lớp nước cũ đã dọn, lớp mới ở đúng chỗ');
    check(JSON.stringify(t1) === JSON.stringify(t2) && s1 === s2, 'hai lần chạy cùng cảnh giống hệt (tất định)');
    for (const [name, arg] of [['Bỏ qua (P.ff = 0)', { ff: 0 }], ['Hoạt ảnh trận Tắt', { mode: 'off' }]]) {
      const [q] = await run(browser, 'ch8', '', tideRun, { ...arg, frames: 4 });
      const f = q.rows[q.rows.length - 1];
      check(q.rows.every(x => !x.out && Math.hypot(x.x - f.x, x.z - f.z) < 1e-6 && (x.op == null || x.op > 0.5)) && Math.hypot(f.x - q.o.x, f.z - q.o.z) > 1, `${name}: không hoạt ảnh (quân ở ô mới ngay, nước thay ngay)`);
    }
    fs.mkdirSync(OUT, { recursive: true });
    for (const k of [0, 1, 2]) { // 3 khung giữa hoạt ảnh: chạy lại tới khung 6, 10, 14
      const frames = [6, 10, 14][k] + 1;
      const [, s] = await run(browser, 'ch8', '', tideRun, { frames });
      fs.writeFileSync(path.join(OUT, `nuoc-dang-${k + 1}.png`), Buffer.from(s, 'base64'));
    }
    console.log('ảnh 3 khung giữa hoạt ảnh nước dâng: ' + OUT);
  } finally { await browser.close(); }
  if (fail) { console.log(`test_trieu_mau: ${fail} lỗi`); process.exit(1); }
  console.log('test_trieu_mau: đạt');
})().catch(e => { console.error(e.message); process.exit(1); });
