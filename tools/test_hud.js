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
// ---------- Giao diện gọn (B1b): vẽ cả HUD trận bằng logic + chữ thật, ngữ cảnh vẽ giả ----------
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
const R2 = { dpr: 1, dw: 390, dh: 844, safe: [0, 47, 0, 34] }, G2 = {};
const g2 = { R: R2, G: G2, DATA, HASH: {}, THREE: {}, document: {}, PX: {}, Anim: { battle: () => null, cast: () => null, battleSkill: () => null }, Icons: { has: () => false, draw: () => false, drawOutlined: () => false, segs: () => 0, segsWidth: () => 1e9, fx: () => null } };
const files = ['05-i18n.js', '34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-trieu.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js', '72-hud.js', '75-hud-gon.js', '76-hud-ngang.js'];
const V = vm.runInNewContext(files.map(f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')).join('\n') + '\n({ HUD, I18N, Core, Play, Save, Huong })', g2);
V.I18N.load(DATA.i18n);
const texts = [];
const cv = { font: '', fillStyle: '', clearRect() {}, fillRect() {}, strokeRect() {}, strokeText() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, stroke() {}, fill() {}, closePath() {}, rect() {}, clip() {}, save() {}, restore() {}, translate() {}, rotate() {}, drawImage() {},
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
    { const n = texts.filter(o => o.t && o.y > goal.y + 20 && o.y < barBottom).length; assert.ok(open || n >= 1 && n <= 2, 'mục tiêu ≤ 2 dòng khi đóng (T13-1: xuống dòng thay vì cắt "…")'); }
  }
});
t('Vùng nguy hiểm có nút 44 px, tách khỏi mục tiêu và có nhãn Bật/Tắt trong Menu', () => {
  for (const [W, H] of [[360, 844], [667, 280], [844, 390]]) {
    const P = battle(W, H);
    draw();
    const button = V.HUD.btns.find(b => b.act === 'vungnguyhiem');
    const goal = V.HUD.btns.find(b => b.act === 'muctieu_xem');
    const neighbor = V.HUD.btns.find(b => b.act === (W > H ? 'tua' : 'menu'));
    assert.ok(button.w >= 44 && button.h >= 44);
    assert.ok(goal.x + goal.w <= button.x && button.x + button.w <= neighbor.x);
    assert.ok(V.HUD.menuItems(P, true).some(item => item.act === 'vungnguyhiem' && !item.main));
    V.Play.toggleDanger(P);
    assert.ok(V.HUD.menuItems(P, true).some(item => item.act === 'vungnguyhiem' && item.main));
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
// ---------- Trận màn ngang (B1c): 4 góc, vòng nút, bảng né mục tiêu, nhắc xoay ----------
const LAND = [[844, 390, [47, 0, 47, 21]], [740, 360, [44, 0, 44, 21]], [1280, 720, [0, 0, 0, 0]]];
const circleGap = (a, b) => a.round && b.round ? Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2) - a.w / 2 - b.w / 2
  : a.round || b.round ? (([o, q]) => Math.hypot(Math.max(q.x - o.x - o.w / 2, 0, o.x + o.w / 2 - q.x - q.w), Math.max(q.y - o.y - o.h / 2, 0, o.y + o.h / 2 - q.y - q.h)) - o.w / 2)(a.round ? [a, b] : [b, a])
  : Math.max(b.x - a.x - a.w, a.x - b.x - b.w, b.y - a.y - a.h, a.y - b.y - b.h);
function checkBtns(W, H, safe, tag) {
  const [sl, st, sr, sb] = safe, B = V.HUD.btns;
  for (const b of B) {
    assert.ok(Math.min(b.w, b.h) >= (b.round ? 54 : 44), `${tag}: nút ${b.act} nhỏ`);
    assert.ok(b.x >= sl && b.y >= st && b.x + b.w <= W - sr && b.y + b.h <= H - sb, `${tag}: nút ${b.act} ngoài vùng an toàn`);
    if (b.round) assert.ok(b.x > W / 2 && b.y + b.h / 2 > H / 3 - 20, `${tag}: nút vòng ${b.act} ngoài góc dưới phải`);
  }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) assert.ok(circleGap(B[i], B[j]) >= 6, `${tag}: ${B[i].act} / ${B[j].act} đè nhau`);
}
const withSafe = (safe, fn) => { const old = R2.safe; R2.safe = safe; try { fn(); } finally { R2.safe = old; V.HUD.focusOf = () => []; } };
t('màn ngang: 4 góc không đè nhau, vòng nút góc dưới phải (kể cả đủ 8 hành động)', () => {
  for (const [W, H, safe] of LAND) for (const lang of ['vi', 'en']) withSafe(safe, () => {
    const P = battle(W, H, lang), u = P.S.units.find(o => o.tpl === 'dang');
    G2.sel = { x: u.x, y: u.y }; draw(); checkBtns(W, H, safe, W);
    for (const a of ['menu', 'tua', 'muctieu_xem', 'avatar']) assert.ok(acts().includes(a), a);
    const at = a => V.HUD.btns.find(b => b.act === a);
    assert.ok(at('muctieu_xem').x < W / 3 && at('menu').x > W * .8 && at('tua').x > W * .7 && at('avatar').x < W / 3 && at('avatar').y > H / 2);
    G2.brief = u.x + ',' + u.y; draw(); checkBtns(W, H, safe, W + ' brief'); assert.ok(acts().includes('chitiet')); G2.brief = null;
    const full = V.HUD.menuActs; V.HUD.menuActs = () => ['hoantac', 'cho', 'kynang', 'vatpham', 'moruong', 'thap', 'chatre', 'noichuyen', 'danh'].map(a => [a, a]);
    P.mode = 'menu'; P.unit = u; P.undo = {}; draw(); V.HUD.menuActs = full; checkBtns(W, H, safe, W + ' vòng đủ');
    assert.strictEqual(V.HUD.btns.filter(b => b.round).length, 9);
    const c = at('hoantac'), d = at('danh'); assert.ok(c.x > d.x && c.y > d.y, 'Hoàn tác ở tâm góc, Đánh chéo trên-trái');
  });
});
t('màn ngang: Hết lượt không hiện khi còn quân chưa đi; mọi quân đã đi (tắt tự hết) thì ở tâm vòng', () => {
  withSafe(LAND[0][2], () => {
    const P = battle(844, 390); P.holdTurn = true; draw(); assert.ok(!acts().includes('hetluot'));
    for (const u of P.S.units) if (u.side === 'ta') u.done = true;
    draw(); const b = V.HUD.btns.find(b => b.act === 'hetluot'); assert.ok(b && b.round && b.x > 844 * .7 && b.y > 390 / 2);
  });
});
t('màn ngang: bảng dự báo không che ô mục tiêu ở mọi ô biên, không đè vòng nút / thanh trên', () => {
  for (const [W, H, safe] of LAND) withSafe(safe, () => {
    const P = battle(W, H), u = P.S.units.find(o => o.tpl === 'dang'), e = P.S.units.find(o => o.side === 'dich');
    P.mode = 'muctieu'; P.unit = u; P.foe = e; P.wpn = u.weapon; P.wpns = [u.weapon, u.weapon]; P.fc = V.Core.forecast(u, e, {});
    const panels = []; const panel0 = V.HUD.panel;
    V.HUD.panel = (c, x, y, w, h) => { if (c === cv) panels.push({ x, y, w, h }); };
    const xs = [], ys = [];
    for (let k = 0; k <= 12; k++) { xs.push(safe[0] + 20 + (W - safe[0] - safe[2] - 40) * k / 12); ys.push(70 + (H - 70 - safe[3] - 20) * k / 12); }
    const edge = [].concat(...xs.map(x => [[x, ys[0]], [x, ys[12]]]), ...ys.map(y => [[xs[0], y], [xs[12], y]]));
    for (const [x, y] of edge) {
      V.HUD.focusOf = () => [{ x: W / 2, y0: H / 2 - 40, y1: H / 2 }, { x, y0: y - 40, y1: y }];
      panels.length = 0; draw();
      assert.ok(panels.length >= 2);
      for (const p of panels) assert.ok(!(x >= p.x && x <= p.x + p.w && y >= p.y && y - 20 <= p.y + p.h), `${W}: bảng [${[p.x, p.y, p.w, p.h].map(Math.round)}] che ô (${Math.round(x)},${Math.round(y)})`);
      for (const p of panels) for (const b of V.HUD.btns.filter(b => b.round || b.act === 'menu' || b.act === 'tua')) assert.ok(circleGap({ x: p.x, y: p.y, w: p.w, h: p.h }, b) >= 0, `${W}: bảng đè nút ${b.act}`);
      assert.ok(acts().includes('xacnhan'), 'có nút xác nhận');
    }
    V.HUD.panel = panel0;
  });
});
t('cầm dọc giữa trận: tạm dừng + chỉ còn "Vẫn chơi dọc"; xoay lại thì tiếp, cùng trạng thái', () => {
  const P = battle(844, 390); R2.touch = true; assert.ok(!V.Huong.paused(G2, R2));
  const u = P.S.units.find(o => o.tpl === 'dang'); V.Play.tap(P, u.x, u.y); G2.sel = { x: u.x, y: u.y };
  const snap = () => JSON.stringify([P.mode, P.unit.uid, G2.sel, P.S.units, P.rng.state ? P.rng.state() : P.rng, P.S.turn]), before = snap();
  R2.dw = 390; R2.dh = 844; assert.ok(V.Huong.paused(G2, R2));
  for (let i = 0; i < 90; i++) V.Huong.advance(G2, V.Play, R2, 1 / 30);
  draw(); assert.deepStrictEqual(Array.from(acts()), ['vandoc']); assert.ok(texts.some(o => o.t === 'Xoay ngang để vào trận'));
  R2.dw = 844; R2.dh = 390; assert.ok(!V.Huong.paused(G2, R2)); assert.strictEqual(snap(), before);
  R2.dw = 390; R2.dh = 844; G2.portraitOk = true; assert.ok(!V.Huong.paused(G2, R2)); G2.portraitOk = false;
  G2.orient = 'may'; assert.ok(!V.Huong.paused(G2, R2)); G2.orient = 'ngang';
  G2.help = { page: 0 }; assert.ok(!V.Huong.paused(G2, R2), 'Cách chơi dùng được dọc'); G2.help = null;
  P.S.phase = 'dich'; assert.ok(!V.Huong.paused(G2, R2), 'lượt địch chạy xong mới dừng'); R2.touch = false;
});
t('Cách chơi: 3 trang, đủ nút ở dọc và ngang, chữ lấy từ i18n', () => {
  for (const [W, H] of [[844, 390], [390, 844]]) for (const lang of ['vi', 'en']) {
    battle(W, H, lang); G2.help = { page: 0 };
    for (let p = 0; p < 3; p++) { G2.help.page = p; draw(); assert.ok(acts().includes('help_dong')); assert.ok(texts.length >= 5); for (const o of texts) assert.ok(o.y < H && !/^help\./.test(o.t), o.t); }
  }
});
t('T13-3: trên đầu quân tối đa 2 icon trạng thái + "+N"; quân đang chọn / đang giao tranh hiện đủ', () => {
  const P = battle(844, 390, 'vi'), S = P.S, ids = Object.keys(DATA.status.statuses).filter(k => DATA.status.statuses[k].icon).slice(0, 4);
  assert.ok(ids.length === 4);
  const [a, b, e] = [S.units.find(u => u.side === 'ta'), S.units.filter(u => u.side === 'ta')[1], S.units.find(u => u.side === 'dich')];
  for (const u of [a, b, e]) u.statuses = ids.map(id => ({ id, turns: 2 }));
  let icons = 0; const g = V.HUD; g2.Icons.drawOutlined = () => { icons++; return true; };
  const run = () => { icons = 0; texts.length = 0; g.statusMarks(cv, P, 1); return { icons, plus: texts.filter(o => /^\+\d$/.test(o.t)).map(o => o.t) }; };
  try {
    const shown = [a, b, e].filter(u => g.shown(u) && V.Core.inside(S, u.x, u.y)).length;
    assert.ok(shown === 3, 'cả 3 quân trong bàn'); let r = run(); assert.strictEqual(r.icons, 2 * shown, 'mỗi quân 2 icon'); assert.deepStrictEqual(r.plus, Array(shown).fill('+2'));
    P.unit = a; r = run(); assert.strictEqual(r.icons, 4 + 2 * (shown - 1), 'quân đang chọn hiện đủ'); P.unit = null;
    P.battle = { a: b, d: e }; r = run(); assert.strictEqual(r.icons, 2 + 4 * (shown - 1), 'hai bên đang giao tranh hiện đủ'); P.battle = null;
    a.statuses = ids.slice(0, 2).map(id => ({ id, turns: 2 })); assert.deepStrictEqual(Array.from(g.statusShown(a, false).list.map(s => s.id)), ids.slice(0, 2)); assert.strictEqual(g.statusShown(a, false).more, 0);
    assert.strictEqual(g.statusShown(b, false).more, 2); assert.strictEqual(g.statusShown(b, true).list.length, 4);
  } finally { g2.Icons.drawOutlined = () => false; for (const u of [a, b, e]) u.statuses = []; }
});
// ---------- T13-5 (Ngư tinh hiệp 2): gợi ý "sắp dập lửa", nhãn nổi douse / retreat, thanh tiến độ tháp, dòng "Đang lặn" ----------
// Dựng trên trận Ch.1: thêm một tháp đang thắp dở + Ngư tinh thật (Core.makeUnit, trait dap_lua / lan_lui từ units.json).
const eq = (a, b, m) => assert.deepStrictEqual(a, b, m);
function douseBattle(lang, dist) {
  const P = battle(390, 844, lang), S = P.S, L = S.units.find(u => u.side === 'ta');
  S.towers = [{ x: L.x, y: L.y, need: 4, prog: 2, lit: false, by: L.uid, last: S.turn, hp: L.hp }];
  const F = V.Core.makeUnit('ngu_tinh', DATA, 'dich', L.x, L.y, 900); F.x = L.x + (dist != null ? dist : 2); F.y = L.y; S.units.push(F);
  return { P, S, F };
}
t('T13-5: gợi ý "Ngư tinh sắp dập lửa tháp" khi Core.dousePlan khác rỗng (vi + en); xa ngoài bán kính / đang lặn / tháp sáng thì không', () => {
  for (const lang of ['vi', 'en']) {
    const want = DATA.i18n[lang]['hint.douse'];
    let { P, F } = douseBattle(lang); assert.ok(V.Core.dousePlan(P.S).length); assert.ok(V.HUD.hint().includes(want), lang + ': có gợi ý');
    ({ P, F } = douseBattle(lang, 9)); assert.ok(!V.HUD.hint().includes(want), 'ngoài bán kính');
    ({ P, F } = douseBattle(lang)); F.retreat = P.S.turn + 1; assert.ok(!V.HUD.hint().includes(want), 'đang lặn');
    ({ P, F } = douseBattle(lang)); P.S.towers[0].lit = true; assert.ok(!V.HUD.hint().includes(want), 'tháp đã sáng');
  }
});
t('T13-5: nhãn nổi "Sóng dập lửa!" / "Lặn lùi!" / "Ngư tinh lặn sâu!" (P.sfx kind douse / retreat / retreatDeep) vi + en', () => {
  for (const lang of ['vi', 'en']) for (const kind of ['douse', 'retreat', 'retreatDeep']) {
    const { P, F } = douseBattle(lang); P.sfx = [{ uid: F.uid, kind, id: kind, t: .3 }]; texts.length = 0;
    V.HUD.statusFx(cv, P, 1);
    const want = DATA.i18n[lang]['status.' + kind]; assert.ok(texts.some(o => o.t === want), lang + ' ' + kind + ': ' + want);
  }
});
t('T13-5: thanh tiến độ tháp = need ô (prog ô vàng); vừa bị dập (sfx douse ở ô tháp) → ô vừa mất chớp lam; tháp sáng / chưa thắp mà không bị dập thì không vẽ', () => {
  const g = vm.runInContext('this', g2), keep = { THREE: g.THREE, tileWorld: g.tileWorld, standY: g.standY };
  g.THREE = { Vector3: class { set() { this.x = 0; this.y = 0; return this; } project() { return this; } } }; g.tileWorld = () => ({ x: 0, z: 0 }); g.standY = () => 0;
  try {
    const run = P => { const rects = [], c = Object.assign({}, cv, { fillRect(x, y, w, h) { rects.push([this.fillStyle, w, h]); } }); V.HUD._v = null; V.HUD.towerBars(c, P, 1); return rects; };
    const { P, F } = douseBattle('vi'), T0 = P.S.towers[0];
    let r = run(P); eq(r.filter(q => q[0] === '#ffd27a').length, 2); eq(r.filter(q => q[1] === 9 && q[2] === 9).length, 4, 'need ô');
    T0.prog = 1; P.sfx = [{ uid: F.uid, kind: 'douse', x: T0.x, y: T0.y, prog: 1, need: 4, t: .2 }]; r = run(P);
    eq(r.filter(q => q[0] === '#ffd27a').length, 1); eq(r.filter(q => q[0] === '#5fd8f0').length, 1, 'ô vừa mất chớp lam');
    T0.prog = 0; P.sfx = []; eq(run(P).length, 0, 'chưa thắp, không bị dập: không vẽ');
    T0.prog = 3; T0.lit = true; eq(run(P).length, 0, 'tháp sáng: không vẽ');
  } finally { Object.assign(g, keep); V.HUD._v = null; }
});
t('T13-5: bảng thông tin Ngư tinh đang lặn → "Đang lặn (còn N lượt)" (N = u.retreat − lượt), lượt cuối → "nổi lên lượt sau"; không lặn thì không có (vi + en)', () => {
  for (const lang of ['vi', 'en']) {
    const { P, F } = douseBattle(lang), S = P.S, TR = V.Core.terrainOf(S, F.x, F.y, DATA), line = () => { const out = []; V.HUD.unitBrief(S, F, TR, out); return out.filter(o => o && o.segs).map(o => o.segs[0][1]); };
    assert.ok(!line().some(t => t === DATA.i18n[lang]['info.retreatLast'] || t.startsWith(DATA.i18n[lang]['info.retreat'].split('{')[0])), 'không lặn: không có dòng');
    F.retreat = S.turn + 2; assert.ok(line().includes(DATA.i18n[lang]['info.retreat'].replace('{n}', 2)), lang + ' còn 2');
    F.retreat = S.turn; assert.ok(line().includes(DATA.i18n[lang]['info.retreatLast']), lang + ' lượt cuối');
  }
});
console.log(n + ' bài kiểm thử đạt');
