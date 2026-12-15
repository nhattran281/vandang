// Kiểm thử Phép xưa đợt 1 + Yêu khí (chốt 15/12/2026) không cần trình duyệt: node tools/test_phepxua.js
// Hồ tinh (Ch.5): Ướt rồi Sét Ướt trúng → giam 2 lượt (không đi, không Mê hoặc), Yêu khí tan; thưởng dầu; gợi ý lượt 3 / 6.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Save } = vm.runInNewContext(['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-phet.js', '35-phepxua.js', '35-trieu.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Save })', {});
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), icons: rd('data/icons.json'), maps: {} };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const clone = o => JSON.parse(JSON.stringify(o));

// Map thử: chỉ Lam Thủy (lv 9, đủ Linh lực) và Hồ tinh đứng cách 2 ô; Cuội đứng xa.
function setup() {
  const S = Core.loadMap(DATA.maps.thu, DATA); S.units = []; S.phase = 'ta'; S.turn = 1;
  const free = []; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (Core.moveCost(S, x, y, 'bo', DATA) != null) free.push([x, y]);
  const a = free.find(([x, y]) => free.some(([p, q]) => p === x + 2 && q === y)), b = [a[0] + 2, a[1]], c = free.find(([x, y]) => Math.abs(x - a[0]) + Math.abs(y - a[1]) > 4 && !(x === b[0] && y === b[1]));
  const L = Core.makeUnit('lam_thuy', DATA, 'ta', a[0], a[1], 1, { lv: 9 }), H = Core.makeUnit('ho_tinh', DATA, 'dich', b[0], b[1], 2), C = Core.makeUnit('cuoi', DATA, 'ta', c[0], c[1], 3);
  L.skills = ['trieu', 'cuon', 'suong_mat', 'set_uot']; L.res = { linh_luc: 99 }; L.resMax = { linh_luc: 99 };
  H.hp = H.stats.hp = 999;   // không ngã giữa chừng
  S.units.push(L, H, C);
  return { S, L, H, C };
}
const tryBolt = (S, L, H, seed) => Core.useSkill(S, L, 'set_uot', H.x, H.y, DATA, { seed });

t('dữ liệu hợp lệ: Phép xưa, Yêu khí, trạng thái giam, mẫu quân', () => {
  eq(Core.validatePhepxua(DATA), []);
  eq(Core.validateStatus(DATA), []);
  const yk = DATA.units.templates.ho_tinh.traits.find(x => x.type === 'yeu_khi') || {}; eq([yk.def, yk.classic], [2, 3]);
  assert.ok(!DATA.units.templates.ngu_tinh.traits.some(x => x.type === 'yeu_khi'), 'Ngư tinh không có Yêu khí');
  const I = { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') };
  for (const l in I) for (const k of ['status.giam', 'phepxua.label', 'phepxua.solved', 'info.yeuKhi', 'info.yeuKhiGone', 'info.phepxua', 'info.phepxuaDone', 'phepxua.ho_tinh.lore', 'phepxua.ho_tinh.hint1', 'phepxua.ho_tinh.hint2', 'phepxua.ho_tinh.recipe'])
    assert.ok(I[l][k] && I[l][k].length <= 140, `${l} ${k}`);
});

t('Yêu khí: Hồ tinh +2 Thủ (Casual), +3 (Classic) cho tới khi bị giải', () => {
  const { S, H } = setup();
  assert.strictEqual(Core.effStats(H).def, H.stats.def + 2);
  S.mode = 'classic'; Core.yeuKhiInit(S); assert.strictEqual(Core.effStats(H).def, H.stats.def + 3, 'Classic');
  S.mode = 'casual'; Core.yeuKhiInit(S); assert.strictEqual(Core.effStats(H).def, H.stats.def + 2, 'Casual');
  H.phepxua = true; assert.strictEqual(Core.effStats(H).def, H.stats.def);
});

t('Ướt rồi Sét Ướt trúng → Phép xưa: giam 2 lượt, không đi, Yêu khí tan, S.phepxua', () => {
  let done = null;
  for (let seed = 1; seed < 60 && !done; seed++) {
    const { S, L, H } = setup();
    Core.applyStatus(H, { id: 'uot', turns: 2 }, DATA, { phase: 'ta' });
    const r = tryBolt(S, L, H, seed); assert.ok(r.ok, r.error);
    const hit = r.effects.find(e => e.type === 'damage').hit, px = r.effects.find(e => e.type === 'phepxua');
    assert.strictEqual(!!px, hit, 'giải khi và chỉ khi đòn chính trúng');
    if (px) done = { S, H, px };
  }
  assert.ok(done, 'có seed trúng');
  const { S, H, px } = done;
  eq([px.tpl, H.phepxua, S.phepxua], ['ho_tinh', true, { ho_tinh: true }]);
  assert.ok(Core.hasStatus(H, 'giam') && !Core.canMove(H), 'bị giam');
  eq(Core.getStatus(H, 'giam').turns, 2);
  assert.strictEqual(Core.effStats(H).def, H.stats.def + (Core.statusFx(H).stats.def | 0), 'Yêu khí tan');
  eq(Save.unpackBattle(Save.packBattle(S)).phepxua, { ho_tinh: true }, 'lưu tạm giữ');
});

t('không Ướt, hoặc kỹ năng khác, thì không giải', () => {
  for (let seed = 1; seed < 20; seed++) {
    const { S, L, H } = setup(); const r = tryBolt(S, L, H, seed);
    assert.ok(!r.effects.some(e => e.type === 'phepxua') && !H.phepxua, 'chưa Ướt');
  }
  const { S, L, H } = setup(); Core.applyStatus(H, { id: 'uot', turns: 2 }, DATA, { phase: 'ta' });
  const r = Core.useSkill(S, L, 'cuon', H.x, H.y, DATA, { seed: 1 });
  assert.ok(!r.effects.some(e => e.type === 'phepxua'), 'Cuốn không phải đòn giải');
});

t('đang bị giam thì Hồ tinh không gây Mê hoặc', () => {
  let charmed = 0, free = 0;
  for (let seed = 1; seed < 80; seed++) {
    for (const giam of [false, true]) {
      const { S, L, H } = setup(); H.x = L.x + 1; L.hp = L.stats.hp = 999;
      if (giam) Core.applyStatus(H, { id: 'giam', turns: 2 }, DATA, { phase: 'ta' });
      Core.fight(H, L, { seed, S, data: DATA, distance: 1 });
      const me = Core.hasStatus(L, 'me_hoac'); if (giam) charmed += me ? 1 : 0; else free += me ? 1 : 0;
    }
  }
  assert.strictEqual(charmed, 0, 'giam tắt Mê hoặc'); assert.ok(free > 0, 'không giam thì có Mê hoặc');
});

t('gợi ý lượt 3 / 6 khi Cuội còn trong trận; màn thua liệt kê boss chưa giải', () => {
  const { S, C, H } = setup();
  eq(Core.phepxuaHint(S, DATA), null, 'lượt 1');
  S.turn = 3; eq(Core.phepxuaHint(S, DATA), { tpl: 'ho_tinh', level: 1 });
  S.turn = 6; eq(Core.phepxuaHint(S, DATA), { tpl: 'ho_tinh', level: 2 });
  S.phase = 'dich'; eq(Core.phepxuaHint(S, DATA), null, 'lượt địch'); S.phase = 'ta';
  C.hp = 0; eq(Core.phepxuaHint(S, DATA), null, 'Cuội đã ngã'); C.hp = 5;
  eq(Core.phepxuaOpen(S, DATA), ['ho_tinh']);
  H.phepxua = true; eq([Core.phepxuaHint(S, DATA), Core.phepxuaOpen(S, DATA)], [null, []]);
});

t('hết chương: giải lần đầu +1 giọt, dấu Sổ tay, lời phét phepxua thành', () => {
  const D = Object.assign({}, DATA, { chapters: { chapters: [{ id: 'thu', map: 'thu', win: 'rout', bets: [{ type: 'phepxua', tpl: 'ho_tinh' }] }, { id: 'hanhvi', map: 'hanhvi', win: 'rout' }] } });
  const C = Object.assign(Save.newCampaign(D, { seed: 5 }), { lantern: true, oil: 0 }), r = Save.startChapter(C, D);
  r.S.phepxua = { ho_tinh: true };
  const N = Save.finishChapter(C, r.S, D);
  eq([N.phepxuaDone, N.phet.thu, Save.oilOf(N)], [['ho_tinh'], [1], 2], 'giải + lời phét = 2 giọt');
  const N2 = Save.finishChapter(Object.assign(clone(N), { chapter: 0 }), r.S, D);
  eq([N2.phepxuaDone, Save.oilOf(N2)], [['ho_tinh'], 2], 'giải lại không cộng nữa');
});

// ---------- Ngư tinh (Ch.8): Khối sắt nung, ném ngay sau lượt nó đánh ----------
function setupNgu() {
  const { S } = setup(); S.units = [];
  const free = []; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (Core.moveCost(S, x, y, 'bo', DATA) != null) free.push([x, y]);
  const a = free.find(([x, y]) => free.some(([p, q]) => p === x + 2 && q === y) && free.some(([p, q]) => p === x && q === y + 1)), b = [a[0] + 2, a[1]];
  const D = Core.makeUnit('dang', DATA, 'ta', a[0], a[1], 1, { lv: 9 }), F = Core.makeUnit('ngu_tinh', DATA, 'dich', b[0], b[1], 2), K = Core.makeUnit('cuoi', DATA, 'ta', a[0] + 1, a[1], 3);
  F.hp = F.stats.hp = 60; K.items = ['khoi_sat'];
  S.units.push(D, F, K); S.tide = { surge: { uid: F.uid, from: 1, every: 3, add: 1, max: 3 } };
  return { S, D, F, K };
}
const R = { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') };
const DI = Object.assign({}, DATA, { i18n: R, chapters: rd('data/chapters.json') });

t('Ngư tinh: dữ liệu Khối sắt hợp lệ, rương ở Ch.8 hiệp 1, chữ vi/en', () => {
  eq(Core.validateItems(DI), []); eq(Core.validatePhepxua(DATA), []);
  eq(DATA.units.templates.ngu_tinh.phepxua, { item: 'khoi_sat_nung', after: 'attack', damage: 20 });
  const ch8 = DI.chapters.chapters.find(c => c.id === 'ch8'); eq(ch8.rounds[0].roster.C, ['khoi_sat']);
  assert.ok(ch8.rounds[0].units.some(r => r.includes('C')), 'có ô rương');
  for (const l in R) for (const k of ['item.khoi_sat', 'item.khoi_sat.desc', 'item.khoi_sat_nung', 'item.khoi_sat_nung.desc', 'item.hurl', 'item.riteHit', 'fc.hurl', 'status.heat', 'status.hurl', 'phepxua.ngu_tinh.lore', 'phepxua.ngu_tinh.hint1', 'phepxua.ngu_tinh.hint2', 'phepxua.ngu_tinh.recipe'])
    assert.ok(R[l][k] && R[l][k].length <= 140, `${l} ${k}`);
});

t('nung sắt: kề ô cháy đầu lượt ta, hoặc kề Đăng khi Đăng dùng Hỏa', () => {
  let { S, K } = setupNgu();
  eq(Core.heatIron(S, DATA), [], 'không có lửa'); eq(K.items, ['khoi_sat']);
  S.fires = [{ x: K.x + 1, y: K.y, until: 9, burn: 'bong' }];
  eq(Core.heatIron(S, DATA).map(e => e.kind), ['heat']); eq(K.items, ['khoi_sat_nung']);
  ({ S, K } = setupNgu());
  const { D, F } = { D: S.units[0], F: S.units[1] }; D.res = { dau_den: 99 }; D.resMax = { dau_den: 99 }; D.skills = ['hoa'];
  const r = Core.useSkill(S, D, 'hoa', F.x, F.y, DATA, { seed: 3 });
  assert.ok(r.ok, r.error); assert.ok(r.effects.some(e => e.type === 'heat' && e.target === K.uid), 'Cuội kề Đăng được nung'); eq(K.items, ['khoi_sat_nung']);
});

t('Phép xưa: Ngư tinh vừa đánh → lượt ta sau ném sắt nung: −20 HP, hết triều cường, sắt mất', () => {
  const { S, F, K } = setupNgu(); K.items = ['khoi_sat_nung'];
  S.phase = 'dich'; S.turn = 4; Core.fight(F, K, { seed: 1, S, data: DATA, distance: 1 }); K.hp = Math.max(K.hp, 1);
  eq(S.pxWindow, { ngu_tinh: 4 }, 'afterFight ghi lượt Ngư tinh đánh');
  S.phase = 'ta'; S.turn = 5; const hp = F.hp;
  eq(Core.itemForecast(S, K, 'khoi_sat_nung', F.x, F.y, DATA), { item: 'khoi_sat_nung', dmg: 20, rite: true });
  const r = Core.useItem(S, K, 'khoi_sat_nung', F.x, F.y, DATA);
  assert.ok(r.ok, r.error);
  eq([F.hp, F.phepxua, S.phepxua, S.tide.surge, K.items], [hp - 20, true, { ngu_tinh: true }, undefined, undefined]);
  assert.ok(r.effects.some(e => e.type === 'phepxua' && e.surgeEnd));
  eq(Core.phepxuaOpen(S, DATA), []);
  Core.tideSurgeInit(S); eq(S.tide.surge, undefined, 'đã giải thì không dâng triều lại');
});

t('ném hụt: sai lượt hoặc sắt nguội → sát thương nhỏ, sắt nguội lại không mất, không hạ được', () => {
  const { S, F, K } = setupNgu(); S.turn = 5; K.items = ['khoi_sat_nung'];
  eq(Core.itemForecast(S, K, 'khoi_sat_nung', F.x, F.y, DATA), { item: 'khoi_sat_nung', dmg: 5, rite: false }, 'chưa đánh thì không có ✦');
  let r = Core.useItem(S, K, 'khoi_sat_nung', F.x, F.y, DATA); assert.ok(r.ok);
  eq([F.hp, F.phepxua, K.items, S.tide.surge.uid], [55, undefined, ['khoi_sat'], F.uid]);
  S.pxWindow = { ngu_tinh: 4 };
  r = Core.useItem(S, K, 'khoi_sat', F.x, F.y, DATA); assert.ok(r.ok);
  eq([F.hp, F.phepxua, K.items], [53, undefined, ['khoi_sat']], 'sắt nguội đúng lúc vẫn không giải');
  F.hp = 3; r = Core.useItem(S, K, 'khoi_sat', F.x, F.y, DATA); eq(F.hp, 1, 'không hạ bằng sắt');
  eq(Core.itemTargets(S, K, 'khoi_sat', DATA).map(o => o.unit.uid), [F.uid], 'chỉ nhắm địch');
});

console.log(`${n} test đạt`);
