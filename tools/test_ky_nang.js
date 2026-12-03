// Kiểm thử kỹ năng chạy thật (tuần 8 mục 2, GDD 2.6, 2.8, 7) không cần trình duyệt: node tools/test_ky_nang.js
// Trấn đẩy lùi (mọi trường hợp biên: ô trống, mép map, vách, quân, rương, ô cháy, ô cao hơn, nước sâu, Ma da lên bờ, nước nông → Ướt, Trói,
// va không hạ gục) + Choáng ở ô mới · Hỏa đốt rừng (cháy 2 lượt, chặn đường, Bỏng khi đứng trên, không lan, cháy cả khi trượt, noStatus)
// · Soi (nguồn sáng 3 lượt, Core.litAt) · Hát Xẩm (hành động thêm, không cho chính Cuội, không dây chuyền, mỗi lượt 1 lần, Play ta/máy)
// · dự báo khớp kết quả (400 thế trận ngẫu nhiên theo seed) · AI dùng đúng kỹ năng theo kết quả thật · lưu tạm · tất định.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save } = vm.runInNewContext(['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {} };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
const I18N = { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') };
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
// terrain: các dòng ASCII; height: tùy chọn (mặc định 0)
const mk = (terrain, rules, height) => { const S = Core.loadMap({ id: 'tmp', terrain, height: height || terrain.map(r => '0'.repeat(r.length)) }, DATA); S.rules = rules || {}; return S; };
const put = (S, tpl, side, x, y) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.length + 1); S.units.push(u); return u; };
const ids = u => (u.statuses || []).map(s => s.id);
const pushOf = r => r.effects.find(e => e.type === 'push');
const mkP = (S, seed) => { const P = Play.create(S, DATA, seed || 7); Play.update(P, 5); return P; };
const run = (P, sec) => { for (let k = 0; k < sec * 30 && !P.over; k++) { if (P.levelUp) Play.dismissLevel(P); Play.update(P, 1 / 30); } };

// ---------- Dữ liệu ----------
t('skills.json: mọi loại hiệu ứng live; Trấn có va 2 + Ướt khi đẩy xuống nước; Hỏa đốt gây Bỏng; Trói không bị đẩy; dữ liệu hợp lệ', () => {
  const E = DATA.skills.effects; for (const k in E) if (k[0] !== '_') assert.strictEqual(E[k].live, true, k);
  const tran = DATA.skills.skills.tran.effects[0], hoa = DATA.skills.skills.hoa.effects.find(e => e.type === 'ignite');
  eq([tran.type, tran.dist, tran.bump, tran.water, tran.waterTurns], ['push', 1, 2, 'uot', 2]);
  eq([hoa.turns, hoa.burn], [2, 'bong']); assert.strictEqual(DATA.status.statuses.troi.noPush, true);
  eq(Core.validateSkills(DATA), []); eq(Core.validateStatus(DATA), []);
  const D = clone(DATA); D.skills.skills.tran.effects[0].water = 'khong_co'; D.skills.skills.hat_xam.range = [0, 1];
  assert.ok(Core.validateSkills(D).length >= 2);
  for (const L of ['vi', 'en']) for (const k of ['fx.pushBump', 'fx.pushWet', 'fx.pushStuck', 'fx.igniteNo', 'status.bump', 'status.again', 'skill.again']) assert.ok(I18N[L][k], L + ' ' + k);
});

// ---------- Trấn: đẩy lùi ----------
// Đăng đứng (1,1), địch ở (2,1) → đẩy sang (3,1).
const tran = (rows, setup, rules, height) => {
  const S = mk(rows, rules, height); S.phase = 'ta';
  const d = put(S, 'dang', 'ta', 1, 1), e = put(S, 'vien_kiem', 'dich', 2, 1);
  if (setup) setup(S, d, e);
  const fc = Core.skillForecast(S, d, 'tran', e.x, e.y, DATA), hp0 = e.hp;
  const r = Core.useSkill(S, d, 'tran', e.x, e.y, DATA, { seed: 1 }); assert.ok(r.ok, r.error);
  const p = pushOf(r); eq(fc.push, { from: p.from, to: p.to, moved: p.moved, bump: p.bump, wet: !!p.wet, why: p.why }, 'dự báo đẩy khớp kết quả');
  return { S, d, e, p, r, lost: hp0 - e.hp };
};
t('Trấn: ô sau lưng trống → bị đẩy 1 ô ra xa Đăng, không mất máu; hướng đẩy theo 4 phía', () => {
  let { e, p, lost } = tran(['.....', '.....', '.....']);
  eq([e.x, e.y, p.moved, lost, p.why], [3, 1, true, 0, null]);
  for (const [ex, ey, to] of [[1, 0, [1, -1]], [0, 1, [-1, 1]], [1, 2, [1, 3]]]) {   // trên → mép map, trái → mép map, dưới → mép map
    const S = mk(['...', '...', '...']), d = put(S, 'dang', 'ta', 1, 1), o = put(S, 'vien_kiem', 'dich', ex, ey); S.phase = 'ta';
    const q = pushOf(Core.useSkill(S, d, 'tran', ex, ey, DATA)); eq([q.why, q.bump, o.x, o.y], ['edge', 2, ex, ey], JSON.stringify(to));
  }
});
t('Trấn: bị chặn → đứng yên, va −2 HP (mép map, vách, quân khác, rương, ô cháy, ô cao hơn, nước sâu với quân bộ); quân bị va vào không sao', () => {
  eq((({ e, p, lost }) => [e.x, p.why, lost])(tran(['...', '...', '...'])), [2, 'edge', 2]);
  eq((({ e, p, lost }) => [e.x, p.why, lost])(tran(['.....', '...#.', '.....'])), [2, 'terrain', 2]);
  const other = []; eq((({ e, p, lost }) => [e.x, p.why, lost])(tran(['.....', '.....', '.....'], S => other.push(put(S, 'vien_giao', 'dich', 3, 1)))), [2, 'unit', 2]);
  assert.strictEqual(other[0].hp, other[0].stats.hp);
  eq((({ e, p, lost }) => [e.x, p.why, lost])(tran(['.....', '.....', '.....'], S => S.chests.push({ x: 3, y: 1, item: 'thuoc', open: false }))), [2, 'chest', 2]);
  eq((({ e, p, lost }) => [e.x, p.why, lost])(tran(['.....', '...F.', '.....'], S => { S.fires = [{ x: 3, y: 1, until: 9, burn: 'bong' }]; })), [2, 'fire', 2]);
  eq((({ e, p, lost }) => [e.x, p.why, lost])(tran(['.....', '.....', '.....'], null, null, ['00000', '00010', '00000'])), [2, 'up', 2]);
  eq((({ e, p, lost }) => [e.x, p.why, lost])(tran(['.....', '...W.', '.....'])), [2, 'terrain', 2]);
  // xuống thấp 1 bậc thì được (như đi bộ); vực ≥ 2 bậc không có dốc thì không
  eq((({ e, p }) => [e.x, p.why])(tran(['.....', '.....', '.....'], null, null, ['11111', '11101', '11111'])), [3, null]);
  eq((({ e, p }) => [e.x, p.why])(tran(['.....', '.....', '.....'], null, null, ['22222', '22202', '22222'])), [2, 'terrain']);
});
t('Trấn: va không hạ gục (còn 1 HP thì không mất máu); Trói không nhúc nhích, không mất máu', () => {
  eq((({ e, p, lost }) => [e.hp, p.bump, lost])(tran(['...', '...', '...'], (S, d, e) => { e.hp = 1; })), [1, 0, 0]);
  eq((({ e, p, lost }) => [e.hp, p.bump, lost])(tran(['...', '...', '...'], (S, d, e) => { e.hp = 2; })), [1, 1, 1]);
  const r = tran(['.....', '.....', '.....'], (S, d, e) => Core.applyStatus(e, { id: 'troi' }, DATA, {}));
  eq([r.e.x, r.p.why, r.p.moved, r.lost], [2, 'rooted', false, 0]);
});
t('Trấn: đẩy xuống nước nông → Ướt 2 lượt (dập Bỏng); noStatus chặn Ướt; quân bay / nhãn Thủy không Ướt; Ma da (Thủy) không lên bờ được', () => {
  let r = tran(['.....', '...~.', '.....'], (S, d, e) => Core.applyStatus(e, { id: 'bong' }, DATA, {}));
  eq([r.e.x, r.p.wet, ids(r.e)], [3, true, ['uot']]); eq(r.p.statuses.map(v => [v.id, v.kind, v.cured]), [['uot', 'on', ['bong']]]);
  r = tran(['.....', '...~.', '.....'], null, { noStatus: true });
  eq([r.e.x, r.p.wet, ids(r.e), r.p.statuses[0].kind], [3, true, [], 'blocked']);
  r = tran(['.....', '...~.', '.....'], (S, d, e) => { e.moveType = 'bay'; }); eq([r.e.x, !!r.p.wet], [3, false]);
  r = tran(['.....', '..~~.', '.....'], (S, d, e) => { e.tags = ['Ma', 'Thuy']; e.moveType = 'thuy'; }); eq([r.e.x, !!r.p.wet], [3, false]);
  r = tran(['.....', '..~..', '.....'], (S, d, e) => { e.tags = ['Ma', 'Thuy']; e.moveType = 'thuy'; }); eq([r.e.x, r.p.why, r.lost], [2, 'terrain', 2]);   // Ma da lên bờ: va
});
t('Trấn: Choáng (chỉ Ma) gắn ở ô mới sau khi đẩy; Ch.2 noStatus: đẩy + va vẫn chạy, Choáng bị chặn', () => {
  let r = tran(['.....', '.....', '.....'], (S, d, e) => { e.tags = ['Ma']; });
  eq([r.e.x, ids(r.e)], [3, ['choang']]);
  r = tran(['...', '...', '...'], (S, d, e) => { e.tags = ['Ma']; }, { noStatus: true });
  eq([r.e.x, r.lost, ids(r.e), r.r.effects[1].blocked], [2, 2, [], 'noStatus']);
});

// ---------- Hỏa: đốt rừng ----------
t('Hỏa: ô rừng cháy 2 lượt (tắt ở đầu lượt ta thứ 2 sau lượt đốt), không lan sang rừng kề, cháy cả khi trượt; ô không phải rừng không cháy', () => {
  const S = mk(['.FFF.']); S.phase = 'ta'; S.turn = 3; const d = put(S, 'dang', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 2, 0);
  e.stats.spd = 60; e.stats.lck = 60; d.stats.skl = 0; d.stats.lck = 0;   // chắc trượt
  const fc = Core.skillForecast(S, d, 'hoa', 2, 0, DATA); eq(fc.ignite, { turns: 2 });
  const r = Core.useSkill(S, d, 'hoa', 2, 0, DATA, { seed: 1 }); const ig = r.effects.find(x => x.type === 'ignite');
  assert.ok(!r.effects[0].hit); eq([ig.applied, ig.until], [true, 5]); eq(S.fires, [{ x: 2, y: 0, until: 5, burn: 'bong' }]);
  assert.ok(Core.fireAt(S, 2, 0) && !Core.fireAt(S, 1, 0) && !Core.fireAt(S, 3, 0));
  for (const [turn, on] of [[3, true], [4, true], [5, false]]) { S.turn = turn; Core.envPhaseStart(S, 'dich', DATA); Core.envPhaseStart(S, 'ta', DATA); assert.strictEqual(Core.fireAt(S, 2, 0), on, 'lượt ' + turn); }
  assert.strictEqual(S.fires, undefined);
  const T = mk(['.....']); T.phase = 'ta'; const d2 = put(T, 'dang', 'ta', 0, 0); put(T, 'vien_kiem', 'dich', 2, 0);
  const r2 = Core.useSkill(T, d2, 'hoa', 2, 0, DATA, { seed: 1 }); assert.ok(r2.effects.find(x => x.type === 'ignite').skipped); assert.strictEqual(T.fires, undefined);
  eq(Core.skillForecast(T, d2, 'hoa', 2, 0, DATA).ignite, null);
});
t('Ô cháy chặn đường mọi loại quân (cả quân bay); quân đứng trên vẫn đi ra được; đốt lại thì kéo dài', () => {
  const S = mk(['.....', '.....']); S.fires = [{ x: 2, y: 0, until: 9, burn: 'bong' }, { x: 2, y: 1, until: 9, burn: 'bong' }];
  const a = put(S, 'tran', 'ta', 0, 0); a.stats.mov = 8; let R = Core.reachable(S, a, DATA);
  assert.ok(!R.cost.has(2) && !R.cost.has(3), 'không qua được tường lửa');
  a.moveType = 'bay'; R = Core.reachable(S, a, DATA); assert.ok(!R.cost.has(2));
  const b = put(S, 'vien_kiem', 'dich', 2, 0); b.stats.mov = 3; R = Core.reachable(S, b, DATA); assert.ok(R.stops.includes(3) && R.stops.includes(1));
  S.phase = 'ta'; S.turn = 1; const d = put(S, 'dang', 'ta', 4, 0); S.units = S.units.filter(o => o !== a); S.fires = [{ x: 2, y: 0, until: 2, burn: 'bong' }];
  S.terrain = null; S.tiles[2].c = 'F'; Core.useSkill(S, d, 'hoa', 2, 0, DATA, { seed: 2 }); eq(S.fires, [{ x: 2, y: 0, until: 3, burn: 'bong' }]);
});
t('Đứng trên ô cháy: đầu lượt phe mình bị Bỏng rồi trừ 3 HP ngay (không hạ gục); noStatus: không Bỏng; Ướt chặn', () => {
  const S = mk(['.F...']); S.fires = [{ x: 1, y: 0, until: 9, burn: 'bong' }]; S.turn = 2;
  const e = put(S, 'vien_kiem', 'dich', 1, 0), hp = e.hp; S.phase = 'dich';
  const ev = Core.envPhaseStart(S, 'dich', DATA).concat(Core.statusPhaseStart(S, 'dich'));
  eq([ids(e), e.hp], [['bong'], hp - 3]); eq(ev.map(v => v.kind), ['on', 'dot']);
  Core.statusPhaseEnd(S, 'dich'); const ev2 = Core.envPhaseStart(S, 'dich', DATA).concat(Core.statusPhaseStart(S, 'dich'));
  eq([ev2.map(v => v.kind), Core.getStatus(e, 'bong').turns], [['dot'], 3]);   // vẫn đứng trên lửa: làm mới thời hạn, không báo "Bỏng" lần nữa
  const T = mk(['.F...'], { noStatus: true }); T.fires = [{ x: 1, y: 0, until: 9, burn: 'bong' }]; const f = put(T, 'vien_kiem', 'dich', 1, 0);
  eq(Core.envPhaseStart(T, 'dich', DATA).map(v => v.kind), ['blocked']); eq(ids(f), []);
  const U = mk(['.F...']); U.fires = [{ x: 1, y: 0, until: 9, burn: 'bong' }]; const g = put(U, 'vien_kiem', 'dich', 1, 0); Core.applyStatus(g, { id: 'uot' }, DATA, {});
  eq(Core.envPhaseStart(U, 'dich', DATA).map(v => [v.kind, v.why]), [['blocked', 'uot']]);
  const W = mk(['.F...']); W.fires = [{ x: 1, y: 0, until: 9, burn: 'bong' }]; put(W, 'vien_kiem', 'dich', 1, 0);
  eq(Core.envPhaseStart(W, 'ta', DATA), [], 'phe khác không bị Bỏng ở lượt ta');
});

// ---------- Soi ----------
t('Soi: nguồn sáng bán kính 2 trong 3 lượt (Core.litAt — móc nối cho sương); hết hạn thì tắt', () => {
  const S = mk(['.......', '.......', '.......', '.......']); S.phase = 'ta'; S.turn = 1; const d = put(S, 'dang', 'ta', 0, 0);
  eq(Core.skillForecast(S, d, 'soi', 3, 1, DATA).light, { radius: 2, turns: 3 });
  const r = Core.useSkill(S, d, 'soi', 2, 1, DATA); assert.ok(r.ok && r.effects[0].applied);
  assert.ok(Core.litAt(S, 2, 1) && Core.litAt(S, 4, 1) && Core.litAt(S, 3, 2) && !Core.litAt(S, 5, 1) && !Core.litAt(S, 4, 2));
  const out = [];
  for (let turn = 2; turn <= 4; turn++) { S.turn = turn; out.push(Core.envPhaseStart(S, 'ta', DATA).map(e => e.kind).join() + ':' + Core.litAt(S, 2, 1)); }
  eq(out, [':true', ':true', 'lightOut:false']);
});

// ---------- Hát Xẩm ----------
const xam = () => {
  const S = mk(['.....', '.....']); S.phase = 'ta';
  const c = put(S, 'cuoi', 'ta', 2, 0), d = put(S, 'dang', 'ta', 1, 0), l = put(S, 'linh', 'ta', 3, 0), e = put(S, 'vien_kiem', 'dich', 0, 1);
  return { S, c, d, l, e };
};
t('Hát Xẩm: chỉ nhắm đồng đội kề đã đi xong; không chính Cuội; không quân Ngủ / Mê hoặc; người được hát đi + hành động lại', () => {
  const { S, c, d, l } = xam();
  eq(Core.skillTargets(S, c, 'hat_xam', DATA), []);   // chưa ai đi xong
  d.done = true; l.done = true; Core.applyStatus(l, { id: 'ngu' }, DATA, {});
  eq(Core.skillTargets(S, c, 'hat_xam', DATA).map(o => o.unit.tpl), ['dang']);
  l.statuses = []; Core.applyStatus(l, { id: 'me_hoac' }, DATA, {}); eq(Core.skillTargets(S, c, 'hat_xam', DATA).map(o => o.unit.tpl), ['dang']);
  assert.strictEqual(Core.skillForecast(S, c, 'hat_xam', 1, 0, DATA).refresh, true);
  const r = Core.useSkill(S, c, 'hat_xam', 1, 0, DATA); eq([r.effects[0].applied, d.done, d.refreshed], [true, false, true]);
  assert.ok(!Core.useSkill(S, c, 'hat_xam', 2, 0, DATA).ok, 'không tự hát cho mình');
});
t('Hát Xẩm: không dây chuyền (không hát cho người có Hát Xẩm), mỗi quân tối đa 1 lần mỗi lượt; cờ refreshed xoá ở đầu lượt phe nó', () => {
  const { S, c, d } = xam(); const c2 = put(S, 'cuoi', 'ta', 2, 1); c2.done = true; d.done = true;
  eq(Core.skillTargets(S, c, 'hat_xam', DATA).map(o => o.unit.tpl), ['dang']);   // Cuội thứ hai đã đi xong vẫn không được hát
  Core.useSkill(S, c, 'hat_xam', 1, 0, DATA); d.done = true; c.res.nhip_dan = 4;
  eq(Core.skillTargets(S, c, 'hat_xam', DATA), [], 'đã được hát lượt này');
  Core.envPhaseStart(S, 'dich', DATA); assert.ok(d.refreshed, 'đầu lượt địch không xoá cờ của quân ta');
  Core.envPhaseStart(S, 'ta', DATA); assert.ok(!d.refreshed);
});
t('Play (người chơi): Hát Xẩm xong người được hát chọn lại được, đi + đánh thêm; lượt không tự kết thúc', () => {
  const { S, c, d, e } = xam(); e.x = 0; e.y = 1; e.hp = 99; e.stats.hp = 99;
  const P = mkP(S); d.done = true;
  Play.select(P, c); P.target = { x: c.x, y: c.y }; P.path = [[c.x, c.y]]; Play.tap(P, c.x, c.y); run(P, 1); assert.strictEqual(P.mode, 'menu');
  assert.ok(Play.skillMenu(P) && Play.pickSkill(P, 'hat_xam') && Play.aimSkill(P, 1, 0)); assert.strictEqual(P.sfc.refresh, true);
  Play.confirmSkill(P); for (let k = 0; k < 200 && P.cast; k++) Play.update(P, 1 / 30);
  assert.ok(!d.done && Play.ready(P, d) && c.done); assert.strictEqual(S.phase, 'ta');
  assert.ok(P.sfx.some(x => x.kind === 'again' && x.uid === d.uid), 'nhãn "Hành động thêm"');
  Play.tap(P, d.x, d.y); Play.tap(P, d.x, d.y); Play.tap(P, d.x, d.y); run(P, 1); assert.strictEqual(P.mode, 'menu');
  assert.ok(Play.attack(P)); Play.aim(P, e); Play.confirm(P); run(P, 6); assert.ok(d.done);
});
t('Play (máy): Cuội phe máy hát cho lính đã đánh → lính được lập lượt lần 2 ngay sau Cuội, trong cùng lượt địch', () => {
  const S = mk(['.......', '.......', '.......']); S.phase = 'ta';
  const me = put(S, 'tran', 'ta', 3, 0); me.hp = me.stats.hp = 60; me.stats.def = 0; me.inventory = []; me.weapon = null;   // bao cát: không phản đòn
  const k = put(S, 'vien_kiem', 'dich', 2, 0), c = put(S, 'cuoi', 'dich', 2, 1); c.inventory = []; c.weapon = null; c.stats.mov = 0;
  const P = mkP(S); Play.endTurn(P);
  const plans = []; let guard = 0, last = null;
  while (S.phase !== 'ta' && guard++ < 4000) { if (P.levelUp) Play.dismissLevel(P); Play.update(P, 1 / 30); if (P.lastPlan && P.lastPlan !== last) { last = P.lastPlan; plans.push([last.uid, last.action && (last.action.skill || last.action.type)]); } }
  eq(plans, [[k.uid, 'attack'], [c.uid, 'hat_xam'], [k.uid, 'attack']]);
  assert.ok(k.refreshed && me.hp < 60);   // cờ refreshed của địch còn tới đầu lượt địch sau
});

// ---------- Dự báo khớp kết quả ----------
t('Dự báo khớp kết quả: 400 thế trận ngẫu nhiên (theo seed) — đẩy (ô đến, va, Ướt, lý do), đốt ô, hành động thêm', () => {
  const R = Core.rng(2026); const pick = a => a[Math.floor(R() * a.length)];
  let moved = 0, bumped = 0, wet = 0, fire = 0;
  for (let i = 0; i < 400; i++) {
    const rows = [], hs = [];
    for (let y = 0; y < 5; y++) { let r = '', h = ''; for (let x = 0; x < 5; x++) { r += (x === 2 && y === 2) ? '.' : pick('....F~W#M'); h += pick('00001'); } rows.push(r); hs.push(h); }
    const S = mk(rows, R() < .3 ? { noStatus: true } : {}, hs); S.phase = 'ta';
    const d = put(S, 'dang', 'ta', 2, 2), [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    S.tiles[(2 + dy) * 5 + 2 + dx].c = R() < .4 ? 'F' : '.';   // ô mục tiêu: đồng hoặc rừng (Hỏa đốt được)
    const e = put(S, pick(['vien_kiem', 'ma_tranh', 'ma_da']), 'dich', 2 + dx, 2 + dy);
    if (R() < .3) put(S, 'vien_giao', 'dich', 2 + 2 * dx, 2 + 2 * dy).hp = 0 || 20;
    if (R() < .2) Core.applyStatus(e, { id: 'troi' }, DATA, {});
    if (R() < .2) e.hp = 1 + Math.floor(R() * 2);
    for (const id of ['tran', 'hoa']) {
      const T = clone(S); T.units.forEach((u, j) => { u.weapon = S.units[j].weapon; });
      const dd = T.units[0], ee = T.units[1]; dd.res.dau_den = 6;
      if (!Core.skillTargets(T, dd, id, DATA).some(q => q.x === ee.x && q.y === ee.y)) continue;
      const fc = Core.skillForecast(T, dd, id, ee.x, ee.y, DATA), r = Core.useSkill(T, dd, id, ee.x, ee.y, DATA, { seed: i });
      assert.ok(r.ok, r.error);
      if (id === 'tran') {
        const p = pushOf(r); eq(fc.push, { from: p.from, to: p.to, moved: p.moved, bump: p.bump, wet: !!p.wet, why: p.why }, 'seed ' + i);
        eq([ee.x, ee.y], p.to); moved += p.moved; bumped += p.bump > 0; wet += !!p.wet;
        const pos = T.units.filter(o => o.hp > 0).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, 'chồng ô');
        assert.ok(ee.hp >= 1);
      } else { const ig = r.effects.find(x => x.type === 'ignite'); assert.strictEqual(!!fc.ignite, !!(ig && ig.applied), 'seed ' + i); fire += !!fc.ignite; }
    }
  }
  console.log(`   400 thế trận: đẩy được ${moved} · va ${bumped} · Ướt ${wet} · đốt rừng ${fire}`);
  assert.ok(moved > 50 && bumped > 50 && wet > 3 && fire > 20, 'đủ mọi nhánh');
});

// ---------- AI ----------
const snap = S => JSON.stringify(S.units.map(u => [u.x, u.y, u.hp, u.done, u.res, u.statuses || null, u.refreshed || null]).concat([S.fires || null, S.lights || null]));
t('AI Hộ: Đăng che khiên cho Linh đang bị đe dọa khi không đánh được ai', () => {
  const S = mk(['.........']); S.phase = 'ta';
  const d = put(S, 'dang', 'ta', 3, 0), l = put(S, 'linh', 'ta', 4, 0); d.inventory = []; d.weapon = null; d.res.dau_den = 1;
  put(S, 'vien_kiem', 'dich', 8, 0).stats.mov = 5;
  const before = snap(S), p = Core.planTurn(S, d, DATA); eq(snap(S), before, 'planTurn không đổi trạng thái');
  eq([p.action && p.action.skill, p.action && p.action.target], ['ho', l.uid]);
});
t('AI Trấn: đẩy địch (Di chuyển 0) ra khỏi tầm đánh Linh; Ma sát vách + đồng đội chưa đi → đẩy va + Choáng', () => {
  let S = mk(['......', '......']); S.phase = 'ta';
  let d = put(S, 'dang', 'ta', 1, 0), l = put(S, 'linh', 'ta', 2, 1), e = put(S, 'vien_kiem', 'dich', 2, 0);
  d.inventory = []; d.weapon = null; d.stats.mov = 0; e.stats.mov = 0; e.stats.str = 14; e.stats.res = 40;   // Hỏa vô hiệu
  let p = Core.planTurn(S, d, DATA); eq([p.action && p.action.skill, p.action && p.action.target], ['tran', e.uid]);
  let r = Core.aiAct(S, d, p.action, DATA, { seed: 1 }); assert.ok(r.ok); eq([e.x, e.y], [3, 0]);
  S = mk(['.....#', '......']); S.phase = 'ta';
  d = put(S, 'dang', 'ta', 3, 0); const m = put(S, 'ma_tranh', 'dich', 4, 0); put(S, 'tran', 'ta', 0, 1); put(S, 'hung_no', 'ta', 0, 0);
  d.inventory = []; d.weapon = null; d.stats.mov = 0; m.stats.res = 40; Core.applyStatus(d, { id: 'khien' }, DATA, {});   // Hỏa vô hiệu, đã có khiên
  p = Core.planTurn(S, d, DATA);
  eq([p.action && p.action.skill, p.action && p.action.target], ['tran', m.uid]); assert.ok(p.action.parts.support >= DATA.ai.weights.stun + 2);
  r = Core.aiAct(S, d, p.action, DATA, { seed: 1 }); assert.ok(r.ok); eq([m.x, m.hp, ids(m)], [4, m.stats.hp - 2, ['choang']]);
});
t('AI Nói Phét: Cuội làm yếu địch mạnh đang đe dọa đội (−Trúng giảm sát thương kỳ vọng thật)', () => {
  const S = mk(['........']); S.phase = 'ta';
  const c = put(S, 'cuoi', 'ta', 0, 0), l = put(S, 'linh', 'ta', 1, 0), e = put(S, 'vien_kiem', 'dich', 3, 0);
  c.inventory = []; c.weapon = null; c.stats.mov = 0; e.stats.str = 25; e.stats.skl = 5;
  const p = Core.planTurn(S, c, DATA); eq([p.action && p.action.skill, p.action && p.action.target], ['noi_phet', e.uid]);
});
t('AI Vè Khích: đồng minh dùng Sức chưa đi đứng trong bán kính 2 → +2 Sức; quân dùng Phép / Kỹ không tính', () => {
  const S = mk(['.......', '.......']); S.phase = 'ta';
  const c = put(S, 'cuoi', 'ta', 3, 0); c.inventory = []; c.weapon = null; c.stats.mov = 0;
  put(S, 'tran', 'ta', 2, 0); put(S, 'vien_kiem', 'ta', 4, 1);
  let p = Core.planTurn(S, c, DATA); eq(p.action && p.action.skill, 've_khich');
  const T = mk(['.......', '.......']); T.phase = 'ta'; const c2 = put(T, 'cuoi', 'ta', 3, 0); c2.inventory = []; c2.weapon = null; c2.stats.mov = 0;
  put(T, 'linh', 'ta', 2, 0);   // Linh dùng lửa đèn (Phép): +Sức vô ích
  p = Core.planTurn(T, c2, DATA); assert.strictEqual(p.action, null);
});
t('AI Hát Xẩm: đồng đội đã đi còn hạ được địch → hát; không ai có nước tốt thì không hát', () => {
  const S = mk(['.......']); S.phase = 'ta';
  const c = put(S, 'cuoi', 'ta', 0, 0), tr = put(S, 'tran', 'ta', 1, 0), e = put(S, 'vien_kiem', 'dich', 3, 0);
  c.inventory = []; c.weapon = null; c.stats.mov = 0; tr.done = true; e.hp = 3;
  let p = Core.planTurn(S, c, DATA); eq([p.action && p.action.skill, p.action && p.action.target], ['hat_xam', tr.uid]);
  e.hp = 0; p = Core.planTurn(S, c, DATA); assert.strictEqual(p.action, null);
});
t('AI Hỏa: cộng điểm Bỏng; noStatus (Ch.2) thì không', () => {
  const run1 = rules => { const S = mk(['.....'], rules); S.phase = 'ta'; const d = put(S, 'dang', 'ta', 0, 0); d.inventory = []; d.weapon = null; d.stats.mov = 0; const e = put(S, 'vien_kiem', 'dich', 2, 0); e.hp = e.stats.hp = 40; e.stats.mov = 0; return Core.planTurn(S, d, DATA); };
  const a = run1({}), b = run1({ noStatus: true });
  assert.strictEqual(a.action.skill, 'hoa'); assert.ok(a.action.score > (b.action ? b.action.score : -Infinity), `${a.action.score} > ${b.action && b.action.score}`);
});

// ---------- Lưu tạm + tất định ----------
t('Lưu tạm giữ ô cháy, nguồn sáng, cờ refreshed; nạp lại đúng', () => {
  const { S, c, d } = xam(); S.fires = [{ x: 4, y: 1, until: 3, burn: 'bong' }]; S.lights = [{ x: 0, y: 0, r: 2, until: 4, uid: 2 }]; d.refreshed = true;
  const back = Save.unpackBattle(Save.packBattle(S));
  eq([back.fires, back.lights, back.units.find(u => u.uid === d.uid).refreshed], [S.fires, S.lights, true]);
});
t('Tất định: cùng seed → cùng kết quả kỹ năng + AI vs AI Ch.2 (đủ Hát Xẩm / Hộ)', () => {
  const go = seed => {
    const C = Save.newCampaign(DATA, { seed }); C.chapter = 1; const r = Save.startChapter(C, DATA), S = r.S;
    for (const u of S.units) if (u.side === 'ta') u.ai = { type: 'toi_dich' };
    const P = Play.create(S, DATA, r.seed); P.ff = 0; const log = [];
    // AI điều khiển cả phe ta: cho quân ta vào hàng đợi máy như phe địch
    for (let k = 0; k < 20000 && !P.over && S.turn <= 12; k++) {
      if (P.levelUp) Play.dismissLevel(P);
      if (S.phase === 'ta' && P.mode === 'cho' && !Play.busy(P)) { P.mode = 'may'; P.auto = true; P.queue = S.units.filter(u => u.side === 'ta' && u.hp > 0 && !u.done).map(u => u.uid); }
      const a = P.lastAct; Play.update(P, 1 / 30); if (P.lastAct !== a && P.lastAct) log.push([S.turn, P.lastPlan && P.lastPlan.uid, P.lastPlan && P.lastPlan.action && (P.lastPlan.action.skill || P.lastPlan.action.type)]);
    }
    return { log, over: P.over && P.over.type };
  };
  const a = go(3), b = go(3); eq(a, b); console.log('   Play + AI Ch.2 seed 3:', a.over, '·', a.log.filter(x => typeof x[2] === 'string' && x[2] !== 'attack').map(x => x[2]).join(','));
});

console.log(n + ' bài kiểm thử đạt');
