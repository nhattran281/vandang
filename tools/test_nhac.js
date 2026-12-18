// Kiểm thử nhạc nền + tiếng nền (tuần 11 mục 1a, GDD 1.1) không cần trình duyệt: node tools/test_nhac.js
// Nạp src/80-audio.js (không có window → không tạo AudioContext), kiểm dữ liệu bài: đủ 8 ô nhịp, mọi nốt trong ngũ cung của bài,
// ký hiệu đọc được hết, dựng lịch nốt tất định; bảng tiếng nền phủ mọi bảng màu của chương; logic không gọi AU; bảng Cài đặt có nút Nhạc
// (vi + en), đủ cỡ, không chồng nhau, nằm trong màn ở 3 khung nhìn.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const AU = vm.runInNewContext(src('src/80-audio.js') + '\nAU', { Math, setTimeout });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const SCALE = { ngay: [7, 9, 0, 2, 4], dem: [2, 5, 7, 9, 0], nghi: [0, 2, 5, 7, 9] };   // điệu Bắc (G), hơi oán (D), câu ru (C)

t('ba bài: trận ngày, trận đêm, nghỉ chân', () => assert.strictEqual(Object.keys(AU.SONGS).sort().join(), 'dem,ngay,nghi'));
t('mỗi bè giai điệu đủ đúng số móc của bài, mọi ký hiệu đọc được', () => {
  for (const [id, s] of Object.entries(AU.SONGS)) for (const p of s.parts) if (p.notes) {
    let sum = 0;
    for (const tk of p.notes.split(' ')) { const m = /^([\^_~]*)([A-G]\d|-)(?::(\d+))?$/.exec(tk); assert.ok(m, `${id} ký hiệu lạ "${tk}"`); sum += +(m[3] || 1); }
    assert.strictEqual(sum, s.bars * 8, `${id} ${p.ins}: ${sum} móc`);
  }
});
t('mọi nốt có cao độ nằm trong ngũ cung của bài; tầm âm vừa phải', () => {
  for (const [id, s] of Object.entries(AU.SONGS)) {
    AU.songEvents(s);
    for (const step of s.ev) for (const e of step) if (e.m) {
      assert.ok(SCALE[id].includes(e.m % 12), `${id} ${e.ins} nốt ${e.m} ngoài ngũ cung`);
      assert.ok(e.m >= 36 && e.m <= 84, `${id} nốt ${e.m} quá trầm / quá cao`);
    }
  }
});
t('vòng lặp 18–32 s, có giai điệu và có nhịp đệm', () => {
  for (const [id, s] of Object.entries(AU.SONGS)) {
    const loop = s.len * s.sd; assert.ok(loop >= 18 && loop <= 32, `${id} dài ${loop.toFixed(1)} s`);
    assert.ok(s.ev[0].length > 0, `${id} móc đầu trống`);
    assert.ok(s.ev.filter(x => x.some(e => ['sao', 'bau'].includes(e.ins))).length >= 16, `${id} ít nốt giai điệu`);
    assert.ok(s.ev.filter(x => x.some(e => e.ins === 'tranh' || e.ins === 'trong' || e.ins === 'mo')).length >= 4, `${id} thiếu nhịp đệm`);
  }
});
t('có luyến và rung (chất liệu dân ca)', () => {
  for (const [id, s] of Object.entries(AU.SONGS)) {
    const all = s.ev.flat();
    assert.ok(all.some(e => e.gl < 0) && all.some(e => e.gl > 0), `${id} thiếu luyến lên / xuống`);
    assert.ok(all.some(e => e.vib), `${id} thiếu rung`);
  }
});
t('lịch nốt tất định (không dùng ngẫu nhiên)', () => {
  for (const s of Object.values(AU.SONGS)) { const a = JSON.stringify(s.ev); AU.songEvents(s); assert.strictEqual(JSON.stringify(s.ev), a); }
});
t('bảng tiếng nền phủ mọi bảng màu của chương (ngày / đêm, gió / nước / côn trùng)', () => {
  const D = JSON.parse(src('data/chapters.json')), maps = fs.readdirSync(path.join(ROOT, 'data/maps')).map(f => JSON.parse(src('data/maps/' + f)));
  const used = new Set();
  for (const c of D.chapters || []) { const m = maps.find(x => x.id === c.map) || {}; used.add(c.biome || m.biome); }
  used.delete(undefined);
  assert.ok(used.size >= 6, 'đọc được bảng màu của chương: ' + [...used]);
  for (const b of used) { const v = AU.BIOME[b]; assert.ok(v, 'thiếu ' + b); assert.ok(AU.SONGS[v[0]]); for (let i = 1; i < 4; i++) assert.ok(v[i] >= 0 && v[i] <= 1); }
  assert.strictEqual(AU.BIOME.trung_thu[0], 'dem'); assert.strictEqual(AU.BIOME.lang_chai[0], 'ngay');
  assert.ok(AU.BIOME.dam_ho[3] > 0 && AU.BIOME.ben_do[2] > 0 && AU.BIOME.lang_chai[1] > 0, 'côn trùng đầm / nước bến / gió biển');
});
t('setScene chỉ đổi đích, không cần AudioContext; nghỉ chân dùng bài nghi', () => {
  AU.setScene('cho_ma', 'tran'); assert.strictEqual(AU.music().want, 'dem');
  AU.setScene('lang_chai', 'tran'); assert.strictEqual(AU.music().want, 'ngay');
  AU.setScene('trung_thu', 'nghi'); assert.strictEqual(AU.music().want, 'nghi');
  AU.setScene('xyz', 'chinh'); assert.strictEqual(AU.music().want, 'nghi');
  AU.setMusic(false); assert.strictEqual(AU.music().on, false); AU.setMusic(true);
  AU.update(0.016);   // chưa unlock: không làm gì, không lỗi
});
t('logic (34–39) không gọi âm thanh; cảnh âm thanh ở 90-main không đụng RNG / Core', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter(f => /^3[4-9]-/.test(f))) assert.ok(!/\bAU\./.test(src('src/' + f)), f);
  const m = src('src/90-main.js'), fn = m.slice(m.indexOf('function audioScene'), m.indexOf('\n', m.indexOf('function audioScene')));
  assert.ok(fn.length > 20 && !/rng|Core\.|Play\./i.test(fn), fn);
  assert.ok(/function setMusic\(on, keep = true\) \{[^\n]*HASH\.manual/.test(m), '#manual không phát nhạc');
  assert.ok(/visibilitychange[^\n]*AU\.setPaused\(document\.hidden\)/.test(m), 'tab ẩn → dừng');
  assert.ok(/'vandang\.music'/.test(m), 'nhớ qua các lần chơi');
});
t('i18n: khóa Nhạc có ở vi + en, có {v}', () => {
  for (const l of ['vi', 'en']) { const d = JSON.parse(src(`data/i18n/${l}.json`)); assert.ok(/\{v\}/.test(d['settings.music']), l); assert.ok(/N /.test(d['settings.keys']), l); }
});
t('bảng Cài đặt: có Nhạc và Xem đường đi, ≥ 44 px, không chồng nhau, trong màn', () => {
  const R = { dpr: 1, dw: 390, dh: 844, safe: [0, 0, 0, 0] };
  const ctx = { R, G: { shakeOn: true, soundOn: true, musicOn: false }, T: k => k, Icons: { has: () => false }, Core: {}, Play: {}, Anim: {}, DATA: {}, HASH: {}, THREE: {}, document: {}, Txt: {}, PX: {} };
  const HUD = vm.runInNewContext(src('src/72-hud.js') + '\n' + src('src/76-hud-ngang.js') + '\nHUD', ctx);
  const c = { fillRect() {}, strokeRect() {}, fillText() {}, measureText: s => ({ width: String(s).length * 8 }) };
  for (const [W, H] of [[390, 844], [360, 640], [844, 390], [640, 360], [667, 280]]) {
    R.dw = W; R.dh = H; R.cssH = H; HUD.settings(c, W, H, 1);
    const b = HUD.btns; assert.strictEqual(b.map(x => x.act).sort().join(), 'canhbao,chuco,dong_caidat,hoatanh,huongtran,ngonngu,nhac,rung,tieng,tuhetluot,xemduongdi', `${W}x${H}`);
    for (const x of b) { assert.ok(x.w >= 44 && x.h >= 44, `${W}x${H} ${x.act} nhỏ`); assert.ok(x.x >= 0 && x.y >= 0 && x.x + x.w <= W && x.y + x.h <= H, `${W}x${H} ${x.act} ra ngoài`); }
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const p = b[i], q = b[j]; assert.ok(p.x + p.w + 6 <= q.x || q.x + q.w + 6 <= p.x || p.y + p.h + 6 <= q.y || q.y + q.h + 6 <= p.y, `${W}x${H} ${p.act}/${q.act} chồng`); }
  }
});
// Câu sáo (GDD 2.5). AudioContext giả: chỉ ghi lại giờ bắt đầu của từng bộ dao động, đồng hồ chỉnh tay.
function fakeAU() {
  const starts = [], clock = { t: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = (extra) => Object.assign({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), pan: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }, extra);
  function AC() { return new Proxy({ sampleRate: 8000, state: 'running', destination: {}, get currentTime() { return clock.t; } }, { get(o, k) {
    if (k in o) return o[k];
    if (k === 'createBuffer') return (ch, len) => { const d = new Float32Array(len); return { duration: len / 8000, getChannelData: () => d }; };
    if (k === 'createOscillator') return () => node({ start(at) { starts.push(at); } });
    if (typeof k === 'string' && k.startsWith('create')) return () => node();
    return undefined;
  } }); }
  const A = vm.runInNewContext(src('src/80-audio.js') + '\nAU', { Math, setTimeout, Float32Array, window: { AudioContext: AC } });
  return { A, starts, clock };
}
t('câu sáo: vài biến thể, dài 1–1,5 s, ngũ cung, có luyến + rung, khác nhau', () => {
  assert.ok(AU.SAO.length >= 3);
  for (const s of AU.SAO) {
    const tks = s.parts[0].notes.split(' ');
    assert.strictEqual(tks.reduce((a, k) => { const m = /^[\^_~]*(?:[A-G]\d|-)(?::(\d+))?$/.exec(k); assert.ok(m, k); return a + +(m[1] || 1); }, 0), 8);
    AU.songEvents(s);
    const all = s.ev.flat(), dur = s.len * s.sd + 0.2;
    assert.ok(dur >= 1 && dur <= 1.5, 'dài ' + dur);
    assert.ok(all.every(e => e.ins === 'sao' && SCALE.ngay.includes(e.m % 12)));
    assert.ok(all.some(e => e.gl) && all.some(e => e.vib));
  }
  assert.strictEqual(new Set(AU.SAO.map(s => s.parts[0].notes)).size, AU.SAO.length);
});
t('câu sáo: xoay vòng theo số đòn, không dồn, lịch nốt tất định', () => {
  const run = () => { const f = fakeAU(); assert.strictEqual(f.A.flute(0), -1, 'chưa mở âm thanh'); f.A.unlock(); f.starts.length = 0;
    const got = []; for (let k = 0; k < 4; k++) { f.clock.t = k * 2; got.push(f.A.flute(0)); } return { got, starts: f.starts.join() }; };
  const a = run(); assert.strictEqual(a.got.join(), '0,1,2,0'); assert.strictEqual(run().starts, a.starts);
  const f = fakeAU(); f.A.unlock(); f.starts.length = 0;
  assert.strictEqual(f.A.flute(0), 0); const one = f.starts.length; assert.ok(one > 0);
  for (const at of [0.1, 0.6, 1.2]) { f.clock.t = at; assert.strictEqual(f.A.flute(0), -1, 'dồn lúc ' + at); }
  assert.strictEqual(f.starts.length, one);
  f.clock.t = 1.5; assert.strictEqual(f.A.flute(0), 1, 'câu bị bỏ không tính vào vòng');
});
t('câu sáo: Âm thanh Tắt thì không đặt nốt; Nhạc Tắt vẫn phát', () => {
  const f = fakeAU(); f.A.unlock(); f.starts.length = 0;
  f.A.setMuted(true); assert.strictEqual(f.A.flute(0), -1); assert.strictEqual(f.starts.length, 0);
  f.A.setMuted(false); f.A.setMusic(false); assert.strictEqual(f.A.flute(0), 0); assert.ok(f.starts.length > 0);
});
t('battleFX: chỉ đòn Sáo trúc gọi câu sáo (cả khi trượt); không có mốc trúng (Bỏ qua) thì im', () => {
  const code = src('src/55-units.js'), fn = code.slice(code.indexOf('function battleFX'), code.indexOf('\n}', code.indexOf('function battleFX')) + 2);
  let hits = [], calls = 0;
  const view = uid => ({ u: { uid, x: uid, y: 0 }, x: 0, y: 0, z: 0, look: {} });
  const fx = vm.runInNewContext(fn + '\nbattleFX', { Anim: { impacts: () => hits }, UNITS: { views: [view(1), view(3)] }, CAM: { x: 0 }, clamp: x => x, Math, fxSparks() {}, AU: { flute() { calls++; }, play() {} } });
  const strike = (wid, hit) => ({ s: { from: 1, to: 3, wid, hit }, heavy: false });
  hits = [strike('sao_truc', false)]; fx({}, {}); assert.strictEqual(calls, 1);
  hits = [strike('sao_truc', true)]; fx({}, {}); assert.strictEqual(calls, 2);
  hits = [strike('ong_thoi', true), strike('ong_thoi', false)]; fx({}, {}); assert.strictEqual(calls, 2);
  hits = []; fx({}, {}); assert.strictEqual(calls, 2);
});
console.log(`test_nhac: ${n} bài đạt`);
