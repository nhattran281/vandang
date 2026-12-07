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
t('giữ chỗ theo key suốt một trận (quân lao tới / lùi về không làm bảng nhảy)', () => {
  reset(390, 844); const c = mk(), key = {}, ref = {};
  setFocus([[200, 620]]); HUD.place(c, panel(c, 366), 700, 12, 366, [ref], key); const y0 = c.drawn[0].y;
  setFocus([[200, 300]]); HUD.place(c, panel(c, 366), 700, 12, 366, [ref], key); assert.strictEqual(c.drawn[1].y, y0);
  HUD.place(c, panel(c, 366), 700, 12, 366, [ref], {}); assert.strictEqual(c.drawn[2].y + 160, 700, 'trận mới tính lại');
});
// ---------- Giao diện gọn (B1b): vẽ cả HUD trận bằng logic + chữ thật, ngữ cảnh vẽ giả ----------
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
const R2 = { dpr: 1, dw: 390, dh: 844, safe: [0, 47, 0, 34] }, G2 = {};
const g2 = { R: R2, G: G2, DATA, HASH: {}, THREE: {}, document: {}, PX: {}, Anim: { battle: () => null, cast: () => null, battleSkill: () => null }, Icons: { has: () => false, draw: () => false, drawOutlined: () => false, segs: () => 0, segsWidth: () => 1e9, fx: () => null } };
const files = ['05-i18n.js', '34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js', '72-hud.js', '75-hud-gon.js'];
const V = vm.runInNewContext(files.map(f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')).join('\n') + '\n({ HUD, I18N, Core, Play, Save })', g2);
V.I18N.load(DATA.i18n);
const texts = [];
const cv = { font: '', fillStyle: '', clearRect() {}, fillRect() {}, strokeRect() {}, strokeText() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, stroke() {}, fill() {}, closePath() {}, save() {}, restore() {}, translate() {}, rotate() {}, drawImage() {},
  measureText(t) { return { width: String(t).length * (parseFloat(/(\d+(?:\.\d+)?)px/.exec(this.font || '12px')[1]) * .52) }; },
  fillText(t, x, y) { const px = parseFloat(/(\d+(?:\.\d+)?)px/.exec(this.font)[1]); texts.push({ t: String(t), x, y, h: px }); } };
V.HUD.ctx = cv; V.HUD.focusOf = () => []; V.HUD.headOf = V.HUD.footOf = () => [0, 0];   // không có camera trong Node
// Trận Ch.1 ở lượt ta, rảnh tay.
function battle(W, H, lang) {
  V.I18N.setLang(lang || 'vi'); R2.dw = W; R2.dh = H;
  const C = V.Save.newCampaign(DATA, { seed: 3 }), st = V.Save.startChapter(C, DATA), P = V.Play.create(st.S, DATA, st.seed);
  P.banner = null;
  for (const k of Object.keys(G2)) delete G2[k];
  Object.assign(G2, { map: st.S, play: P, campaign: C, chapter: V.Save.chapterOf(C, DATA), sel: null });
  return P;
}
const draw = () => { texts.length = 0; V.HUD.draw(); return V.HUD.btns; };
const acts = () => V.HUD.btns.map(b => b.act);

t('thanh trên không đè gợi ý ở 360 / 390 / 430 px (vi + en), chỉ còn một nút ☰ ≥ 44 px bên phải', () => {
  for (const W of [360, 390, 430]) for (const lang of ['vi', 'en']) for (const open of [false, true]) {
    battle(W, 844, lang); G2.goalOpen = open; draw();
    const menu = V.HUD.btns.find(b => b.act === 'menu'), goal = V.HUD.btns.find(b => b.act === 'muctieu_xem');
    assert.ok(menu && menu.w >= 44 && menu.h >= 44 && goal && goal.h >= 44, 'nút ' + W);
    assert.ok(goal.x + goal.w + 6 <= menu.x, 'mục tiêu không đè ☰');
    const barBottom = Math.max(menu.y + menu.h, goal.y + goal.h), below = texts.filter(o => o.t && o.y >= barBottom);
    assert.ok(below.length, 'có gợi ý dưới thanh');
    for (const o of texts) assert.ok(!o.t || o.y + o.h <= barBottom || o.y >= barBottom, `chữ "${o.t}" chờm mép thanh ở ${W} px`);
    assert.ok(!acts().some(a => ['tua', 'caidat', 'xoay_trai', 'xoay_phai'].includes(a)), 'nút cũ đã vào Menu');
    assert.ok(open || texts.filter(o => o.t && o.y > goal.y + 20 && o.y < barBottom).length === 1, 'mục tiêu 1 dòng khi đóng');
  }
});
t('không có nút Hết lượt khi còn quân chưa đi; tắt Tự hết lượt + mọi quân đã đi thì có nút lớn', () => {
  const P = battle(390, 844); assert.ok(V.Play.left(P) > 0); draw(); assert.ok(!acts().includes('hetluot'));
  P.holdTurn = true; draw(); assert.ok(!acts().includes('hetluot'), 'còn quân chưa đi');
  for (const u of P.S.units) if (u.side === 'ta') u.done = true;
  V.Play.update(P, .1); assert.strictEqual(P.S.phase, 'ta', 'giữ lượt khi tắt Tự hết lượt');
  draw(); const b = V.HUD.btns.find(b => b.act === 'hetluot'); assert.ok(b && b.h >= 44 && b.y > 844 * 2 / 3);
  P.holdTurn = false; V.Play.update(P, .1); assert.strictEqual(P.S.phase, 'dich', 'bật lại thì tự sang lượt địch');
});
t('Menu ☰ → Hết lượt: còn quân chưa đi phải chạm 2 lần', () => {
  const P = battle(390, 844), n = V.Play.left(P);
  G2.menu = { armed: false }; draw(); assert.ok(acts().includes('hetluot_menu') && acts().includes('luuve'));
  assert.ok(V.HUD.menuEndTurn(P)); assert.strictEqual(P.S.phase, 'ta'); assert.ok(G2.menu.armed);
  draw(); assert.ok(texts.some(o => o.t === `Còn ${n} quân chưa đi · chạm lần nữa`));
  assert.ok(V.HUD.menuEndTurn(P)); assert.strictEqual(P.S.phase, 'dich'); assert.strictEqual(G2.menu, null);
});
t('bảng gọn: không tọa độ / độ cao / chi phí đi / EXP; có Công·Trúng·Né·Thủ khớp hàm combat; Chi tiết đủ 8 chỉ số', () => {
  const txt = l => typeof l === 'string' ? l : l.cols ? l.cols.join(' · ') : l.segs ? l.segs.map(g => g[1]).join(' · ') : l.t;
  const P = battle(390, 844), S = P.S, u = S.units.find(o => o.tpl === 'dang');
  const brief = V.HUD.describe(S, u.x, u.y).map(txt).join('\n');
  assert.ok(!/\(\d+,\s*\d+\)|cao \d|Đi: |EXP|Hạng/.test(brief), brief);
  const a = V.Core.forecast(u, S.units.find(o => o.side === 'dich'), { atkTerrain: V.Core.terrainOf(S, u.x, u.y, DATA) }).attacker;
  assert.ok(brief.includes(`Công ${a.atk} · Trúng ${a.hitStat} · Né ${a.avoid} · Thủ `), brief);
  assert.ok(brief.includes('tầm '));
  const full = V.HUD.describe(S, u.x, u.y, true).map(txt).join('\n');
  for (const k of ['Sức mạnh', 'Phép', 'Kỹ năng', 'Tốc độ', 'May mắn', 'Thủ', 'Kháng', 'Di chuyển', 'EXP', 'Hạng', 'Cách đi']) assert.ok(full.includes(k), k);
  // Ô trống: chỉ dòng địa hình ngắn
  let free = null; for (let y = 0; y < S.h && !free; y++) for (let x = 0; x < S.w; x++) if (!V.Core.unitAt(S, x, y) && V.Core.terrainOf(S, x, y, DATA).id === 'rung') { free = [x, y]; break; }
  if (free) assert.strictEqual(V.HUD.describe(S, free[0], free[1]).map(txt)[0], 'Rừng: Né +20 · Thủ +1');
  G2.sel = { x: u.x, y: u.y }; draw(); const b = V.HUD.btns.find(b => b.act === 'chitiet'); assert.ok(b && b.h >= 44);
  G2.detail = u; draw(); assert.deepStrictEqual(Array.from(acts()), ['dong_chitiet']);
});
console.log(n + ' bài kiểm thử đạt');
