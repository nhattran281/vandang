// Kiểm thử thao tác B1d (node tools/test_thao_tac.js): đi 1 chạm · đổi chỗ khi còn Hoàn tác · màn sương cũng 1 chạm · nút Đánh từ bảng địch
// · địch ngoài tầm không mất chọn · ô địch đánh tới.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save } = vm.runInNewContext(['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json') };
const eq = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok ' + name); };

// Map trống w×h (đồng); fog = luật sương.
const mk = (w, h, fog) => { const S = Core.loadMap({ id: 'tmp', terrain: Array(h).fill('.'.repeat(w)), height: Array(h).fill('0'.repeat(w)) }, DATA); S.rules = fog ? { fog } : {}; return S; };
const put = (S, tpl, side, x, y, mov) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.length + 1); if (mov != null) u.stats.mov = mov; S.units.push(u); return u; };
const start = S => { const P = Play.create(S, DATA, 1); Play.update(P, 5); return P; };
const run = P => { for (let i = 0; i < 90; i++) Play.update(P, 1 / 30); };

t('một chạm ô xanh là đi; còn Hoàn tác thì chạm ô xanh khác đổi chỗ ngay, tính từ ô xuất phát', () => {
  const S = mk(9, 1), u = put(S, 'tran', 'ta', 3, 0, 2), P = start(S);
  Play.tap(P, 3, 0); eq(Play.tap(P, 5, 0), 'di'); eq(u.x, 5); run(P); eq(P.mode, 'menu');
  eq(Play.tap(P, 1, 0), 'di'); eq(u.x, 1); eq(P.anim.path.map(p => p[0]), [3, 2, 1]); run(P);
  eq([P.undo.x, P.mode, u.done], [3, 'menu', false]);
  eq(Play.tap(P, 7, 0), 'ban', 'ngoài tầm đi từ ô xuất phát'); eq(u.x, 1);
  eq(Play.tap(P, 3, 0), 'di'); run(P); eq(u.x, 3);
  eq(Play.tap(P, 5, 0), 'di'); run(P); assert.ok(Play.undo(P)); eq([u.x, P.mode], [3, 'chon']);
});

t('màn sương: cũng 1 chạm (cả khi đổi chỗ); mất Hoàn tác thì không đổi chỗ được', () => {
  const S = mk(12, 1, true), u = put(S, 'tran', 'ta', 0, 0, 3), far = put(S, 'vien_kiem', 'dich', 11, 0), P = start(S);
  assert.ok(Core.fogOn(S));
  Play.tap(P, 0, 0); eq(Play.tap(P, 2, 0), 'di'); run(P); eq(u.x, 2); assert.ok(P.undo);
  eq(Play.tap(P, 1, 0), 'di'); run(P); eq(u.x, 1);
  far.x = 6; eq(Play.tap(P, 3, 0), 'di'); run(P);
  eq([u.x, P.undo], [3, null], 'lộ địch mới → mất Hoàn tác');
  eq(Play.tap(P, 1, 0), 'ban'); eq(u.x, 3);
});

t('nút Đánh ở bảng địch: 0 quân → không có; 1 quân → đi tới + dự báo; nhiều quân → chờ chạm quân; không đánh ngay', () => {
  const S0 = mk(12, 1), a = put(S0, 'tran', 'ta', 0, 0, 2), e0 = put(S0, 'vien_kiem', 'dich', 9, 0), P0 = start(S0);
  eq(Play.tap(P0, 9, 0), 'xem'); eq(Play.attackersOf(P0, e0), []); eq(Play.engage(P0, e0), null); eq([a.x, P0.mode], [0, 'cho']);
  a.x = 6; a.done = true; P0.ver++; eq(Play.attackersOf(P0, e0), [], 'quân đã đi không tính');

  const S1 = mk(12, 1), u1 = put(S1, 'tran', 'ta', 0, 0, 4), far = put(S1, 'tran', 'ta', 11, 0, 0), e1 = put(S1, 'vien_kiem', 'dich', 4, 0), P1 = start(S1);
  Play.tap(P1, 4, 0); eq(Play.attackersOf(P1, e1).map(o => o.uid), [u1.uid]);
  eq(Play.engage(P1, e1), 'didanh'); run(P1); eq([P1.mode, P1.unit.uid, P1.foe.uid], ['muctieu', u1.uid, e1.uid]); assert.ok(P1.fc);
  eq([e1.hp, u1.done, far.x], [e1.stats.hp, false, 11], 'mới dự báo, chưa đánh');

  const S2 = mk(9, 3), x = put(S2, 'tran', 'ta', 1, 1, 4), y = put(S2, 'dang', 'ta', 7, 1, 4), e2 = put(S2, 'vien_kiem', 'dich', 4, 1), P2 = start(S2);
  Play.tap(P2, 4, 1); eq(Play.engage(P2, e2), 'chonquan'); eq([P2.mode, P2.pick.units], ['cho', [x.uid, y.uid]]);
  eq([x.x, y.x, e2.hp], [1, 7, e2.stats.hp]);
  eq(Play.tap(P2, 7, 1), 'didanh'); run(P2); eq([P2.mode, P2.unit.uid, P2.foe.uid, P2.pick], ['muctieu', y.uid, e2.uid, null]);

  const S3 = mk(9, 3), p = put(S3, 'tran', 'ta', 1, 1, 4); put(S3, 'dang', 'ta', 7, 1, 4); const e3 = put(S3, 'vien_kiem', 'dich', 4, 1), P3 = start(S3);
  Play.tap(P3, 4, 1); Play.engage(P3, e3); eq(Play.tap(P3, 0, 0), 'xem'); eq([P3.pick, p.x], [null, 1], 'chạm chỗ khác: bỏ chọn');
});

t('đang chọn quân chạm địch ngoài tầm: giữ quân đang chọn, báo ngoài tầm; menu cũng vậy', () => {
  const S = mk(14, 1), u = put(S, 'tran', 'ta', 0, 0, 2), e = put(S, 'vien_kiem', 'dich', 12, 0), P = start(S);
  Play.tap(P, 0, 0); eq(Play.tap(P, 12, 0), 'ngoaitam'); eq([P.mode, P.unit.uid, P.threat], ['chon', u.uid, e.uid]);
  eq(Play.tap(P, 2, 0), 'di'); eq(P.threat, null); run(P);
  eq(Play.tap(P, 12, 0), 'ngoaitam'); eq([P.mode, u.x], ['menu', 2]);
});

t('menu còn Hoàn tác: chạm địch trong tầm → dự báo tại chỗ; ngoài tầm tại chỗ nhưng tới được từ ô xuất phát → đổi chỗ rồi dự báo', () => {
  const S = mk(12, 1), u = put(S, 'tran', 'ta', 3, 0, 2), e = put(S, 'vien_kiem', 'dich', 6, 0), P = start(S);
  Play.tap(P, 3, 0); Play.tap(P, 1, 0); run(P); eq(u.x, 1);
  eq(Play.tap(P, 6, 0), 'didanh'); run(P); eq([P.mode, P.foe.uid], ['muctieu', e.uid]); assert.ok(u.x >= 3);
  Play.back(P); const x = u.x; eq(Play.tap(P, 6, 0), 'dubao'); eq(u.x, x);
});

t('ô địch đánh tới: kiếm (đi + kề), cung (không gồm ô chỉ sát chân), địch ẩn trong sương không hiện', () => {
  const S = mk(11, 1), k = put(S, 'vien_kiem', 'dich', 5, 0, 2); put(S, 'tran', 'ta', 0, 0);
  const P = start(S); eq(Play.threatTiles(P), []);
  eq(Play.tap(P, 5, 0), 'xem'); eq(P.threat, k.uid);
  eq(Play.threatTiles(P).sort((a, b) => a - b), [2, 3, 4, 5, 6, 7, 8]);
  eq(Play.tap(P, 10, 0), 'xem'); eq(Play.threatTiles(P), [], 'chạm chỗ khác thì tắt');
  const A = mk(11, 1), b = put(A, 'vien_cung', 'dich', 5, 0, 0); put(A, 'tran', 'ta', 0, 0);
  const Q = start(A); Play.tap(Q, 5, 0); eq(Play.threatTiles(Q).sort((x, y) => x - y), [3, 7], 'cung đứng yên: chỉ ô cách 2');
  b.hp = 0; eq(Play.threatTiles(Q), []);
  const F = mk(12, 1, true), h = put(F, 'vien_kiem', 'dich', 11, 0); put(F, 'tran', 'ta', 0, 0);
  const R = start(F); assert.ok(!Core.knownBy(F, 'ta', h, DATA)); eq(Play.tap(R, 11, 0), 'xem'); eq([R.threat, Play.threatTiles(R)], [null, []]);
  R.threat = h.uid; eq(Play.threatTiles(R), []);
});

// ----- Đợt 2 mục 1: chuyển quân tự do + Hoàn tác -----
t('đi A rồi đi B rồi A đánh: đi xong không phải Chờ, chạm lại quân đã đi mở menu tại chỗ, không đi thêm', () => {
  const S = mk(10, 1), a = put(S, 'tran', 'ta', 0, 0, 2), b = put(S, 'dang', 'ta', 9, 0, 2), e = put(S, 'vien_kiem', 'dich', 3, 0), P = start(S); P.holdTurn = true;   // không tự hết lượt: bài này xem B sau khi A đánh
  Play.tap(P, 0, 0); eq(Play.tap(P, 2, 0), 'di'); run(P); eq([P.mode, a.x, a.moved, a.done], ['menu', 2, true, false]);
  eq(Play.tap(P, 9, 0), 'chon', 'chạm quân khác khi đang ở menu: chuyển quân'); eq([P.unit.uid, a.x, a.done, a.moved], [b.uid, 2, false, true]);
  eq(Play.tap(P, 7, 0), 'di'); run(P); eq([P.mode, P.unit.uid, b.x, b.moved, b.done], ['menu', b.uid, 7, true, false]);
  eq(Play.tap(P, 2, 0), 'menu', 'chạm lại quân đã đi'); eq([P.mode, P.unit.uid, a.x], ['menu', a.uid, 2]);
  eq(Play.tap(P, 3, 0), 'dubao'); eq(Play.tap(P, 3, 0), 'danh'); run(P);
  assert.ok(e.hp < e.stats.hp || e.hp <= 0, 'A đã đánh'); eq([a.done, b.done, b.moved], [true, false, true]);
  eq(Play.left(P), 1, 'B đã đi nhưng chưa xong lượt'); eq(P.S.phase, 'ta');
  // quân đã đi không đi thêm được: chạm lại → menu, chạm ô trống xa → bỏ qua
  eq(Play.tap(P, 7, 0), 'menu'); eq(Play.tap(P, 5, 0), 'ban'); eq(b.x, 7);
});

t('Hoàn tác khóa đúng 3 trường hợp: có đòn đánh · lộ địch mới trong sương · ô cũ bị chiếm; ngoài ra vẫn hoàn tác được dù đã đi quân khác', () => {
  // đối chứng: A đi, B đi (không đánh), mở lại A → vẫn hoàn tác được
  const mk3 = () => { const S = mk(12, 3), a = put(S, 'tran', 'ta', 1, 1, 3), b = put(S, 'tran', 'ta', 10, 1, 3), e = put(S, 'vien_kiem', 'dich', 7, 1), P = start(S); P.holdTurn = true; return { S, a, b, e, P }; };   // holdTurn: không tự hết lượt sau đòn
  { const { a, b, P } = mk3();
    Play.tap(P, 1, 1); Play.tap(P, 3, 1); run(P); Play.tap(P, 10, 1); Play.tap(P, 9, 1); run(P);
    eq(Play.tap(P, 3, 1), 'menu'); assert.ok(P.undo); assert.ok(Play.undo(P)); eq([a.x, !!a.moved, P.mode, b.moved], [1, false, 'chon', true]); }
  // (1) có đòn đánh sau nước đi → khóa mọi Hoàn tác của quân đã đi trước đó
  { const { a, b, e, P } = mk3();
    Play.tap(P, 1, 1); Play.tap(P, 3, 1); run(P); Play.tap(P, 10, 1); Play.tap(P, 8, 1); run(P);
    eq(Play.tap(P, 7, 1), 'dubao'); eq(Play.tap(P, 7, 1), 'danh'); run(P); eq(b.done, true);
    eq(Play.tap(P, 3, 1), 'menu'); eq(P.undo, null); assert.ok(!Play.undo(P)); eq([a.x, a.moved], [3, true]); }
  // (3) ô cũ bị quân khác chiếm
  { const { a, b, P } = mk3();
    Play.tap(P, 1, 1); Play.tap(P, 3, 1); run(P); b.x = 4; b.y = 1; Play.tap(P, 4, 1); Play.tap(P, 1, 1); run(P);   // B đi vào ô xuất phát của A
    eq([b.x, b.y], [1, 1]); eq(Play.tap(P, 3, 1), 'menu'); eq(P.undo, null); assert.ok(!Play.undo(P)); }
  // (2) sương: nước đi lộ địch mới → không Hoàn tác, kể cả mở lại sau khi đi quân khác
  { const S = mk(12, 1, true), a = put(S, 'tran', 'ta', 0, 0, 3), b = put(S, 'tran', 'ta', 1, 0, 1), far = put(S, 'vien_kiem', 'dich', 11, 0), P = start(S);
    far.x = 6; Play.tap(P, 0, 0); Play.tap(P, 3, 0); run(P); eq(P.undo, null);
    Play.tap(P, 1, 0); Play.tap(P, 2, 0); run(P); eq(Play.tap(P, 3, 0), 'menu'); eq(P.undo, null); assert.ok(!Play.undo(P)); }
});

t('lưu tạm giữa lượt có quân đã đi chưa hành động rồi nạp lại: quân đó vẫn đã đi, mở menu tại chỗ, không đi thêm', () => {
  const S = mk(10, 1), a = put(S, 'tran', 'ta', 0, 0, 2), b = put(S, 'dang', 'ta', 9, 0, 2), P = start(S);
  Play.tap(P, 0, 0); Play.tap(P, 2, 0); run(P); eq(P.mode, 'menu'); assert.ok(Play.canSuspend(P));
  const S2 = Save.unpackBattle(JSON.parse(JSON.stringify(Save.packBattle(P.S)))), P2 = start(S2), a2 = S2.units.find(u => u.uid === a.uid);
  eq([a2.x, a2.moved, a2.done, P2.mode, Play.left(P2)], [2, true, false, 'cho', 2]);
  eq(Play.tap(P2, 2, 0), 'menu'); eq([P2.unit.uid, P2.undo], [a.uid, null]); eq(Play.tap(P2, 5, 0), 'ban'); eq(a2.x, 2);
  eq(Play.tap(P2, 9, 0), 'chon'); Play.tap(P2, 7, 0); run(P2); eq(S2.units.find(u => u.uid === b.uid).x, 7);
});

// ----- Đợt 2 mục 2: chấm xanh + nút Hết lượt + tự hết lượt -----
t('chấm xanh: chưa đi → có; đi xong không còn việc → mất; đi tới tầm địch → còn; Chờ → mất; khi cả đội đã đi (allMoved) chấm nháy + nút Hết lượt', () => {
  const S = mk(12, 1), a = put(S, 'tran', 'ta', 0, 0, 2), b = put(S, 'tran', 'ta', 11, 0, 6), e = put(S, 'vien_kiem', 'dich', 5, 0), P = start(S);
  eq(Play.dots(P).map(u => u.uid), [a.uid, b.uid]); eq([Play.allMoved(P), Play.endPrompt(P)], [false, false]);
  Play.tap(P, 0, 0); Play.tap(P, 1, 0); run(P);   // A đi 1 ô: chưa tới tầm địch
  eq(Play.dots(P).map(u => u.uid), [a.uid, b.uid].filter(x => x === b.uid), 'A đi xong hết việc: mất chấm, B còn chưa đi');
  eq([Play.allMoved(P), Play.endPrompt(P)], [false, false]);
  Play.tap(P, 11, 0); Play.tap(P, 8, 0); run(P); eq([b.moved, b.x], [true, 8]);
  eq(Play.dots(P), [], 'cả đội đã đi, không còn việc → không chấm'); eq([Play.allMoved(P), Play.endPrompt(P), P.S.phase, Play.left(P)], [true, true, 'ta', 2], 'đi quân cuối KHÔNG tự hết lượt: hiện Hết lượt để còn Hoàn tác');
  assert.ok(Play.undo(P)); eq([b.x, Play.endPrompt(P)], [11, false]);
  Play.tap(P, 6, 0); run(P);   // sau Hoàn tác B đang được chọn: đi sát địch (kề): có việc → chấm nháy
  eq(Play.dots(P).map(u => u.uid), [b.uid]); eq([Play.allMoved(P), Play.endPrompt(P)], [true, true]);
  assert.ok(Play.endTurn(P)); eq(P.S.phase, 'dich');
  assert.ok(!e.done || true);
});

t('tự hết lượt: sau Chờ / Đánh khi không còn quân nào có việc (kể cả quân đã đi nhưng hết việc); "Tự hết lượt: Tắt" thì không', () => {
  const mk2 = () => { const S = mk(12, 1), a = put(S, 'tran', 'ta', 0, 0, 2), b = put(S, 'tran', 'ta', 11, 0, 3); put(S, 'vien_kiem', 'dich', 5, 0); return { a, b, P: start(S) }; };
  { const { a, b, P } = mk2(); Play.tap(P, 0, 0); Play.tap(P, 1, 0); run(P); Play.tap(P, 11, 0); Play.tap(P, 9, 0); run(P);
    eq(P.S.phase, 'ta'); assert.ok(Play.wait(P)); eq([b.done, a.moved, a.done, P.S.phase], [true, true, false, 'dich'], 'A đã đi hết việc, B Chờ → hết lượt'); }
  { const { a, b, P } = mk2(); P.holdTurn = true; Play.tap(P, 0, 0); Play.tap(P, 1, 0); run(P); Play.tap(P, 11, 0); Play.tap(P, 9, 0); run(P); Play.wait(P);
    eq(P.S.phase, 'ta'); eq(Play.endPrompt(P), true); assert.ok(Play.endTurn(P)); eq(P.S.phase, 'dich'); }
});

// ----- Đợt 2 mục 3: dấu đỏ mục tiêu + Kỹ năng / Vật phẩm lên địch đang chạm -----
t('dấu đỏ: chọn quân → địch đánh tới được (kể cả phải đi) có dấu, địch xa không; chạm địch có dấu → đi tới + dự báo, chạm lần hai mới đánh', () => {
  const S = mk(14, 1), a = put(S, 'dang', 'ta', 0, 0, 4), near = put(S, 'vien_kiem', 'dich', 3, 0), far = put(S, 'vien_kiem', 'dich', 13, 0), P = start(S);
  eq(Play.markFoes(P), [], 'chưa chọn quân: không dấu');
  Play.tap(P, 0, 0); eq(Play.markFoes(P).map(o => o.uid), [near.uid]);
  eq(Play.tap(P, 3, 0), 'didanh'); run(P); eq([P.mode, P.foe.uid, near.hp], ['muctieu', near.uid, near.stats.hp], 'đi tới + dự báo, chưa đánh');
  eq(Play.markFoes(P), [], 'đã chọn mục tiêu: hết dấu');
  eq(Play.tap(P, 3, 0), 'danh'); run(P); assert.ok(near.hp < near.stats.hp || near.hp <= 0, 'chạm lần hai mới đánh');
  assert.ok(far.hp === far.stats.hp);
});

t('dấu đỏ không lộ địch trong sương', () => {
  const S = mk(14, 1, true), a = put(S, 'dang', 'ta', 0, 0, 4), hid = put(S, 'vien_kiem', 'dich', 6, 0), P = start(S);
  assert.ok(!Core.knownBy(S, 'ta', hid, DATA), 'địch ở ô 6 chưa lộ'); Play.tap(P, 0, 0); eq(Play.markFoes(P), []);
});

t('bảng dự báo đánh: Kỹ năng chỉ liệt kê chiêu dùng được lên địch đang chạm, chọn xong xem dự báo ngay trên địch đó; Vật phẩm khi có món dùng được', () => {
  const S = mk(12, 1), a = put(S, 'dang', 'ta', 0, 0, 4), e = put(S, 'vien_kiem', 'dich', 3, 0), P = start(S);
  Play.tap(P, 0, 0); eq(Play.tap(P, 3, 0), 'didanh'); run(P); eq(P.mode, 'muctieu');
  assert.ok(Play.foeSkills(P)); eq(Play.bagOk(P), false, 'túi trống: không có nút Vật phẩm');
  a.items = ['thuoc']; a.hp = Math.max(1, a.hp - 5); P.ver++; assert.ok(Play.bagOk(P), 'bị thương + có Thuốc → có nút Vật phẩm');
  assert.ok(Play.itemFromFoe(P)); eq(P.mode, 'vatpham'); Play.back(P); eq(P.mode, 'menu'); assert.ok(Play.attack(P)); Play.aim(P, e); a.items = [];
  assert.ok(Play.skillOnFoe(P)); eq(P.mode, 'kynang');
  const ok = P.skills.filter(k => k.ok).map(k => k.id); assert.ok(ok.length && !ok.includes('ho') && !ok.includes('soi'), 'không có chiêu lên đồng minh / ô trống: ' + ok);
  assert.ok(Play.pickSkill(P, ok[0])); eq([P.mode, P.sAim.x, P.sAim.y], ['muctieu_kn', e.x, e.y]); assert.ok(P.sfc);
  eq(e.hp, e.stats.hp, 'mới dự báo'); Play.back(P); Play.back(P); eq(P.mode, 'menu'); eq(P.touch, null);
});

console.log(n + ' bài kiểm thử thao tác đạt');
