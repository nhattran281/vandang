// Kiểm thử bố cục HUD (tuần 6 mục 3, GDD 1.1, checklist M5–M6) không cần trình duyệt: node tools/test_hud.js
// Nạp src/72-hud.js với ngữ cảnh vẽ giả (ghi lại khung bảng + nút) và toạ độ quân giả (HUD.focusOf), rồi kiểm HUD.place:
// - bảng nằm sát trên hàng nút khi không che quân; dời lên trên (dưới chữ gợi ý, dưới nút ở nửa trên) khi che;
// - không dời nếu chỗ mới cũng che; màn ngang dùng bản hẹp cạnh cột nút; lần vẽ thử không để lại nút; giữ chỗ suốt một trận (key).
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const R = { dpr: 1, dw: 390, dh: 844, safe: [0, 47, 0, 34] };
const ctx = { R, G: { map: { w: 12, h: 16 } }, Core: { inside: () => true }, T: k => k, Txt: {}, PX: {}, Play: {}, Anim: {}, DATA: {}, HASH: {}, THREE: {}, document: {}, Icons: { has: () => false, draw: () => false, segs: () => 0, segsWidth: () => 0, fx: () => null } };
const HUD = vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/72-hud.js'), 'utf8') + '\nHUD', ctx);
const real = { font: '', measureText: t => ({ width: String(t).length * 7 }) };
HUD.ctx = real;
const mk = () => { const c = { drawn: [], font: '', fillRect() {}, strokeRect() {}, fillText() {}, strokeText() {}, measureText: real.measureText }; return c; };
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
// Bảng giả cao 160, rộng w: ghi khung vào c.drawn (chỉ với ngữ cảnh thật) và đẩy 1 nút ◀ (như thanh đổi vũ khí) để kiểm lần vẽ thử.
const panel = (c, w) => (cc, b, x = 12, ww = w) => { if (cc === c) c.drawn.push({ x, y: b - 160, w: ww, h: 160 }); HUD.btns.push({ x, y: b - 40, w: 40, h: 40, act: 'thu' }); return 160; };
const setFocus = pts => { HUD.focusOf = () => pts.map(([x, y]) => ({ x, y0: y - 40, y1: y })); };
const reset = (W, H) => { R.dw = W; R.dh = H; HUD.btns = []; HUD.textTop = 120; HUD._placed = null; };
const over = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

t('không che quân: bảng sát trên mép được cho (vùng ngón cái)', () => {
  reset(390, 844); setFocus([[200, 300]]); const c = mk();
  const top = HUD.place(c, panel(c, 366), 700, 12, 366, [{}]);
  assert.strictEqual(c.drawn.length, 1); assert.strictEqual(c.drawn[0].y + 160, 700); assert.strictEqual(top, 540);
});
t('che quân: dời lên dưới chữ gợi ý và dưới nút nửa trên; chỗ mới không che', () => {
  reset(390, 844); setFocus([[200, 620]]); const c = mk();
  HUD.btns.push({ x: 274, y: 163, w: 104, h: 44, act: 'tua' });
  HUD.place(c, panel(c, 366), 700, 12, 366, [{}]);
  const p = c.drawn[0]; assert.ok(p.y >= 163 + 44 + 8, 'nằm dưới nút tua'); assert.ok(p.y >= HUD.textTop);
  assert.ok(!(p.y <= 620 && p.y + p.h >= 580), 'không che quân');
});
t('lần vẽ thử không để lại nút; chỉ vẽ thật một lần', () => {
  reset(390, 844); setFocus([[200, 620]]); const c = mk(); HUD.place(c, panel(c, 366), 700, 12, 366, [{}]);
  assert.strictEqual(HUD.btns.filter(b => b.act === 'thu').length, 1); assert.strictEqual(c.drawn.length, 1);
});
t('chỗ nào cũng che: chọn chỗ che ít nhất; bằng nhau thì giữ ở đáy', () => {
  reset(390, 844); setFocus([[200, 620], [200, 330]]); const c = mk(); HUD.place(c, panel(c, 366), 700, 12, 366, [{}]);
  const F = HUD.focusOf(), p = c.drawn[0]; assert.ok(HUD.overlap(p.x, p.y, p.w, p.h, F) <= HUD.overlap(12, 540, 366, 160, F), 'không che nhiều hơn ở đáy');
  reset(390, 844); setFocus([[200, 600], [200, 600 - 420]]); const c2 = mk(); HUD.textTop = 120; HUD.place(c2, panel(c2, 366), 700, 12, 366, [{}]);
  const q = c2.drawn[0], F2 = HUD.focusOf(); if (HUD.overlap(12, 540, 366, 160, F2) === HUD.overlap(q.x, q.y, q.w, q.h, F2)) assert.strictEqual(q.y + 160, 700);
});
t('màn ngang: không đủ chỗ trên/dưới bên trái → bản hẹp cạnh cột nút phải, không đè nút', () => {
  reset(844, 390); HUD.textTop = 70; setFocus([[280, 280], [300, 260]]); const c = mk();
  const col = { x: 681, y: 116, w: 104, h: 44, act: 'tua' }, row = [{ x: 560, y: 297, w: 106, h: 50, act: 'quaylai' }, { x: 678, y: 297, w: 106, h: 50, act: 'xacnhan' }];
  HUD.btns.push(col, ...row);
  HUD.place(c, panel(c, 400), 345, 59, 400, [{}]);
  const p = c.drawn[0]; assert.ok(p.w <= 320, 'bản hẹp'); assert.ok(p.x > 330, 'nằm bên phải quân');
  for (const b of [col, ...row]) assert.ok(!over(p, b), 'không đè nút ' + b.act);
});
t('Ch.7 ngang: bảng 420×176 tránh ô Đầu bay ở (296,242)', () => {
  reset(844, 390); R.safe = [47, 0, 47, 21]; HUD.textTop = 54;
  setFocus([[296, 242]]);
  const c = mk();
  HUD.btns.push({ x: 580, y: 64, w: 100, h: 44 }, { x: 681, y: 116, w: 104, h: 44 },
    { x: 645, y: 307, w: 140, h: 50 });
  const draw = (cc, b, x, w) => {
    const h = w >= 400 ? 176 : 206;
    if (cc === c) c.drawn.push({ x, y: b - h, w, h });
    return h;
  };
  HUD.place(c, draw, 357, 59, 420, [{}]);
  const p = c.drawn[0];
  assert.ok(!HUD.covers(p.x, p.y, p.w, p.h, HUD.focusOf()), 'không che ô');
  for (const b of HUD.btns) assert.ok(!over(p, b), 'không đè nút');
  R.safe = [0, 47, 0, 34];
});
t('giữ chỗ theo key suốt một trận (quân lao tới / lùi về không làm bảng nhảy)', () => {
  reset(390, 844); const c = mk(), key = {}, ref = {};
  setFocus([[200, 620]]); HUD.place(c, panel(c, 366), 700, 12, 366, [ref], key); const y0 = c.drawn[0].y;
  setFocus([[200, 300]]); HUD.place(c, panel(c, 366), 700, 12, 366, [ref], key); assert.strictEqual(c.drawn[1].y, y0);
  HUD.place(c, panel(c, 366), 700, 12, 366, [ref], {}); assert.strictEqual(c.drawn[2].y + 160, 700, 'trận mới tính lại');
});
console.log(n + ' bài kiểm thử đạt');
