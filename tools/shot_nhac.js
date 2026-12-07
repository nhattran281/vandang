// SAO_ONLY=1: chỉ phần câu sáo (tools/shots/sao-*.wav + một trận Cuội đánh thật).
// Nghe thử + kiểm nhạc nền trong Chrome không giao diện (tuần 11 mục 1a): CHROME=/usr/bin/google-chrome timeout 300 node tools/shot_nhac.js [giây]
// Gắn bộ thu sau bộ nén cuối (80-audio) qua addInitScript, mở từng cảnh, chạm để mở âm thanh, rồi:
//   · ghi tools/shots/nhac-<bài>.wav (mặc định 24 s mỗi bài) để nghe thử, đo mức to (RMS, đỉnh);
//   · kiểm bài đúng cảnh (Ch.1 ngày, Ch.7 đêm, Nghỉ chân), nút Nhạc tắt → nhạc dừng, tiếng nền còn; nhớ qua lần tải sau;
//   · tab ẩn → AudioContext tạm dừng; #manual không phát nhạc; 0 lỗi console.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const SECS = +(process.argv[2] || 24), URL = 'file://' + path.join(ROOT, 'index.html');
const TAP = `(() => { const R = []; const C = window.AudioContext || window.webkitAudioContext; const mk = C.prototype.createDynamicsCompressor;
  C.prototype.createDynamicsCompressor = function () { const n = mk.call(this); if (!this.__cap) { window.__sr = this.sampleRate; const sp = this.createScriptProcessor(4096, 2, 2); n.connect(sp); sp.connect(this.destination);
    this.__cap = sp; sp.onaudioprocess = e => { if (window.__rec) { const a = e.inputBuffer.getChannelData(0), b = e.inputBuffer.getChannelData(1); for (let i = 0; i < a.length; i++) window.__rec.push((a[i] + b[i]) / 2); } }; } return n; }; })()`;
function wav(file, data, sr) {
  const b = Buffer.alloc(44 + data.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + data.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(data[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
}
const level = d => { let s = 0, p = 0; for (const x of d) { s += x * x; p = Math.max(p, Math.abs(x)); } return { rms: Math.sqrt(s / Math.max(1, d.length)), peak: p }; };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files'] });
  const errs = [], fails = [], rep = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok ' : 'FAIL', m); };
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const open = async (hash) => {
    const page = await ctx.newPage(); page.on('console', m => { if (m.type() === 'error') errs.push(hash + ': ' + m.text()); }); page.on('pageerror', e => errs.push(hash + ': ' + e.message));
    await page.addInitScript(TAP); await page.goto(URL + '#' + hash); await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 60000 });
    await page.mouse.click(5, 420); await page.waitForTimeout(300); return page;
  };
  const record = async (page, secs) => {
    await page.evaluate(() => { window.__rec = []; });
    await page.waitForTimeout(secs * 1000);
    return page.evaluate(() => { const r = window.__rec; window.__rec = null; return { sr: window.__sr || 48000, data: Array.from(r) }; });
  };
  const SAO_ONLY = !!process.env.SAO_ONLY;
  for (const [hash, song, name] of SAO_ONLY ? [] : [['ch=ch1&skip=1', 'ngay', 'tran-ngay'], ['ch=ch7&skip=1', 'dem', 'tran-dem'], ['nghi=ch1', 'nghi', 'nghi-chan']]) {
    const page = await open(hash);
    await page.waitForTimeout(1500);
    const st = await page.evaluate(() => window.__vd.AU.music());
    ok(st.ctx === 'running' && st.song === song, `${hash}: đang phát "${st.song}" (cần "${song}"), ctx ${st.ctx}`);
    const r = await record(page, SECS), L = level(r.data);
    const rate = r.sr;
    wav(path.join(OUT, `nhac-${name}.wav`), r.data, rate);
    rep.push(`${name}: ${(r.data.length / rate).toFixed(1)} s · RMS ${L.rms.toFixed(3)} · đỉnh ${L.peak.toFixed(2)} · amb ${JSON.stringify(st.amb, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v)}`);
    ok(L.rms > 0.01 && L.peak < 1.0, `${name}: có tiếng, không vỡ (RMS ${L.rms.toFixed(3)}, đỉnh ${L.peak.toFixed(2)})`);
    if (song === 'ngay') {
      await page.evaluate(() => window.__vd.hudAction('nhac')); await page.waitForTimeout(2500);
      const off = await page.evaluate(() => ({ m: window.__vd.AU.music(), on: window.__vd.G.musicOn, ls: localStorage.getItem('vandang.music') }));
      const r2 = await record(page, 4), L2 = level(r2.data);
      ok(!off.on && off.m.song === null && off.ls === '0', `tắt Nhạc: nhạc dừng (song ${off.m.song}), lưu '${off.ls}'`);
      ok(L2.rms > 0.0005 && L2.rms < L.rms, `tắt Nhạc: tiếng nền còn (RMS ${L2.rms.toFixed(4)} < ${L.rms.toFixed(3)})`);
      rep.push(`tắt nhạc (chỉ tiếng nền gió + biển): RMS ${L2.rms.toFixed(4)}`);
      await page.reload(); await page.waitForFunction(() => window.__vd && window.__vd.G.play);
      ok(await page.evaluate(() => window.__vd.G.musicOn === false), 'tải lại: vẫn nhớ Nhạc tắt');
      await page.evaluate(() => window.__vd.hudAction('nhac'));
      ok(await page.evaluate(() => localStorage.getItem('vandang.music') === '1'), 'bật lại: lưu 1');
      await page.mouse.click(5, 420); await page.waitForTimeout(1500);
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForTimeout(800);
      ok(await page.evaluate(() => window.__vd.AU.music().ctx === 'suspended'), 'tab ẩn: AudioContext tạm dừng');
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForTimeout(800);
      ok(await page.evaluate(() => window.__vd.AU.music().ctx === 'running'), 'hiện lại: chạy tiếp');
    }
    await page.close();
  }
  // Câu sáo: từng biến thể (tắt Nhạc cho dễ nghe), một câu trên nền nhạc trận, rồi Cuội đánh thật ở Ch.2.
  { const page = await open('ch=ch2&skip=1');
    await page.waitForTimeout(2500);
    const take = async (name, want) => {
      await page.evaluate(() => { window.__rec = []; });
      const i = await page.evaluate(() => window.__vd.AU.flute(0));
      await page.waitForTimeout(2000);
      const r = await page.evaluate(() => { const d = window.__rec; window.__rec = null; return { sr: window.__sr || 48000, data: Array.from(d) }; }), L = level(r.data);
      wav(path.join(OUT, `sao-${name}.wav`), r.data, r.sr);
      ok(i === want && L.rms > 0.01 && L.peak < 1, `sao-${name}: câu ${i}, RMS ${L.rms.toFixed(3)}, đỉnh ${L.peak.toFixed(2)}`);
      rep.push(`sao-${name}: RMS ${L.rms.toFixed(3)} · đỉnh ${L.peak.toFixed(2)}`);
    };
    await take('tren-nhac', 0);
    await page.evaluate(() => window.__vd.hudAction('nhac')); await page.waitForTimeout(3000);
    await take('2', 1); await take('3', 2); await take('1', 0);
    await page.evaluate(() => window.__vd.hudAction('nhac'));
    const set = await page.evaluate(() => {
      const { G, Play, AU } = window.__vd, P = G.play, S = P.S;
      const a = S.units.find(u => u.weapon && u.weapon.id === 'sao_truc'), d = S.units.find(u => u.side === 'dich' && u.hp > 0);
      if (!a || !d) return 'thiếu quân';
      window.__fl = []; const real = AU.flute; AU.flute = p => { const i = real(p); window.__fl.push(i); return i; };
      d.x = a.x; d.y = a.y - 2; d.sub = false;
      P.banner = null; P.unit = a; P.foe = d; P.mode = 'muctieu'; P.wpn = null;
      return Play.confirm(P) ? 'ok' : 'không đánh được';
    });
    await page.waitForTimeout(4000);
    const fl = await page.evaluate(() => window.__fl || []);
    ok(set === 'ok' && fl.length >= 1 && fl[0] >= 0, `Cuội đánh thật: ${set}, gọi câu sáo [${fl}]`);
    await page.close(); }
  { const page = await open('ch=ch1&skip=1&manual=1');
    await page.evaluate(() => { window.__vd.AU.unlock(); for (let i = 0; i < 60; i++) window.__vd.AU.update(1 / 30); });
    await page.waitForTimeout(800);
    const m = await page.evaluate(() => window.__vd.AU.music());
    ok(!m.on && m.song === null, `#manual: không phát nhạc (on ${m.on}, song ${m.song})`); await page.close(); }
  await browser.close();
  ok(errs.length === 0, `lỗi console: ${errs.length}` + (errs.length ? '\n  ' + errs.join('\n  ') : ''));
  fs.writeFileSync(path.join(OUT, 'nhac-bao-cao.txt'), rep.join('\n') + '\n' + (fails.length ? 'FAIL:\n' + fails.join('\n') : 'Đạt hết') + '\n');
  console.log(rep.join('\n'));
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
