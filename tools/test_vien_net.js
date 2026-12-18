// T13-25 (GA-01) · Viền nét quanh quân / quái: chỉ phần vẽ.
// Cần Playwright + Chrome/Chromium (CHROME=… nếu không ở đường dẫn mặc định). Dùng index.html đã build ở gốc repo.
//   1. Trong trận (Ch.3, Ch.5): bản có viền khác bản ?novien, vùng khác nhỏ (< 4% khung) và có thật (> 30 điểm).
//   2. Hai lần chạy cùng một cảnh cho ảnh giống hệt nhau (tất định).
//   3. Màn chính (title): có viền hay không đều giống hệt (viền ẩn ngoài trận).
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const INDEX = path.join(__dirname, '..', 'index.html');
const URL = 'http://127.0.0.1/index.html';
const exe = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
if (!exe) { console.log('test_vien_net: không có Chrome/Chromium (đặt CHROME=…) — chưa kiểm được.'); process.exit(0); }

async function shot(browser, query, hash, stage) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  try {
    await ctx.route(URL + '?*', r => r.fulfill({ path: INDEX, contentType: 'text/html' }));
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${URL}?${query}#${hash}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__vd?.G);
    if (stage) {
      await page.waitForFunction(() => window.__vd?.G.play);
      await page.evaluate(() => { const V = window.__vd; V.tick(1 / 30); for (let i = 0; i < 40; i++) V.step(1 / 30); V.tick(1 / 30, true); });
    } else {
      await page.waitForTimeout(1500);
      await page.evaluate(() => { const V = window.__vd; for (let i = 0; i < 10; i++) V.step(1 / 30); V.tick(1 / 30, true); });
    }
    if (errors.length) throw new Error(errors.join(', '));
    return (await page.screenshot({ scale: 'css' })).toString('base64');
  } finally { await ctx.close(); }
}

// Đếm điểm khác nhau (kênh nào lệch > 24) giữa hai ảnh PNG; trả [số điểm khác, tổng điểm].
async function diff(browser, a, b) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async ([x, y]) => {
      const load = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
      const p = await load(x), q = await load(y); let n = 0;
      for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) > 24 || Math.abs(p[i + 1] - q[i + 1]) > 24 || Math.abs(p[i + 2] - q[i + 2]) > 24) n++;
      return [n, p.length / 4];
    }, [a, b]);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fail = 0;
  const check = (ok, msg) => { console.log((ok ? 'ok ' : 'LỖI ') + msg); if (!ok) fail++; };
  try {
    for (const ch of ['ch3', 'ch5']) {
      const hash = new URLSearchParams({ ch, skip: '1', seed: '3', lang: 'vi', manual: '1' }).toString();
      const on = await shot(browser, 'capture=' + ch, hash, true), on2 = await shot(browser, 'capture=' + ch + '&r=2', hash, true);
      const off = await shot(browser, 'capture=' + ch + '&n=1', hash + '&novien=1', true);
      const [dn, tot] = await diff(browser, on, off), [same] = await diff(browser, on, on2);
      check(dn > 30 && dn < tot * 0.04, `${ch}: viền khác bản ?novien ở ${dn} / ${tot} điểm (30 < n < 4%)`);
      check(same === 0, `${ch}: hai lần chạy cùng cảnh giống hệt (tất định)`);
    }
    const tOn = await shot(browser, 'a=1', 'manual=1', false), tOff = await shot(browser, 'a=2', 'manual=1&novien=1', false);
    const [dt] = await diff(browser, tOn, tOff);
    check(dt === 0, `màn chính: viền ẩn (khác ${dt} điểm so với ?novien)`);
  } finally { await browser.close(); }
  if (fail) { console.log(`test_vien_net: ${fail} lỗi`); process.exit(1); }
  console.log('test_vien_net: đạt');
})().catch(e => { console.error(e.message); process.exit(1); });
