// Kiểm thử Nhạc khí của Cuội + menu Kỹ năng cho người chơi (tuần 6 mục 2) không cần trình duyệt: node tools/test_nhac_khi.js
// Nhạc khí (GDD 2.5): Công = Kỹ + Uy lực, đánh vào Kháng, không ăn Trừ Ma; Sáo trúc tầm 2–3 (trúng: −2 Thủ 1 lượt, ghi nhận tới tuần 8);
//   Ống thổi tầm 2, đánh vào Thủ, trúng cao; mọi món tầm tối thiểu 2 → không đánh/không phản đòn khi bị áp sát. Bảng dự báo, Play, AI.
// Menu Kỹ năng (GDD 2.6): menu → Kỹ năng → chọn kỹ năng → ô mục tiêu → dự báo → xác nhận; tài nguyên trừ đúng; luật noSkills; Quay lại không tốn gì.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save } = vm.runInNewContext(['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {} };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const mk = (terrain, rules) => { const S = Core.loadMap({ id: 'tmp', terrain, height: terrain.map(r => '0'.repeat(r.length)) }, DATA); S.rules = rules || {}; return S; };
const put = (S, tpl, side, x, y) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.length + 1); S.units.push(u); return u; };
const W = id => DATA.weapons.items[id];
const ctx = (S, a, d, seed) => ({ distance: Math.abs(a.x - d.x) + Math.abs(a.y - d.y), atkTerrain: Core.terrainOf(S, a.x, a.y, DATA), defTerrain: Core.terrainOf(S, d.x, d.y, DATA), seed: seed || 1 });
const mkP = S => { const P = Play.create(S, DATA, 7); Play.update(P, 5); return P; };   // bỏ qua băng chữ đầu lượt
const run = (P, sec) => { for (let k = 0; k < sec * 30; k++) Play.update(P, 1 / 30); };
const toMenu = (P, x, y) => { Play.tap(P, x, y); Play.tap(P, x, y); Play.tap(P, x, y); Play.update(P, 1); assert.strictEqual(P.mode, 'menu'); };

// ---------- Dữ liệu ----------
t('Nhạc khí: loại mới (Công = Kỹ, vào Kháng, tầm tối thiểu 2, không khắc chế); Hát Rong cầm Nhạc khí; Cuội mang Sáo trúc + Ống thổi', () => {
  const ty = DATA.weapons.types.nhac_khi; eq([ty.atk, ty.vs, ty.minRange, ty.effective, !!ty.magic], ['skl', 'res', 2, [], false]);
  eq(DATA.classes.classes.hat_rong.weaponTypes, ['nhac_khi']);
  const c = DATA.units.templates.cuoi; eq(c.weapons, ['sao_truc', 'ong_thoi']); eq(c.ranks, { nhac_khi: 'E' });
  eq([W('sao_truc').range, W('sao_truc').rank, !!W('sao_truc').uses], [[2, 3], 'E', false]);
  eq([W('ong_thoi').range, W('ong_thoi').vs, !!W('ong_thoi').uses], [[2, 2], 'def', false]);
  assert.ok(W('ong_thoi').hit > W('sao_truc').hit && W('sao_truc').mt <= 2, 'Sáo sát thương thấp, Ống thổi trúng cao');
  eq(W('sao_truc').onHit, [{ type: 'debuff', stat: 'def', amount: -2, turns: 1 }]);
  for (const id in DATA.weapons.items) if (W(id).type === 'nhac_khi') assert.ok(W(id).range[0] >= 2, id);
  eq(Core.validateWeapons(DATA), []); eq(Core.validateUnits(DATA), []);
});
t('kiểm tra dữ liệu bắt lỗi: Nhạc khí tầm 1, vs lạ, onHit lạ, atk lạ', () => {
  const bad = [D => { D.weapons.items.sao_truc.range = [1, 3]; }, D => { D.weapons.items.ong_thoi.vs = 'mag'; }, D => { D.weapons.items.sao_truc.onHit = [{ type: 'push', dist: 1 }]; }, D => { D.weapons.types.nhac_khi.atk = 'tai'; }];
  for (const f of bad) { const D = clone(DATA); f(D); assert.ok(Core.validateWeapons(D).length >= 1, f.toString()); }
});

// ---------- Công thức ----------
t('Sáo trúc: Công = Kỹ + Uy lực, trừ Kháng (+Thủ địa hình); Sức/Phép không ảnh hưởng', () => {
  const S = mk(['.....']), c = put(S, 'cuoi', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 2, 0);
  const f = Core.forecast(c, e, ctx(S, c, e)).attacker;
  eq([c.weapon.id, f.atk, f.dmg, f.vs], ['sao_truc', c.stats.skl + W('sao_truc').mt, Math.max(0, c.stats.skl + W('sao_truc').mt - e.stats.res), 'res']);
  c.stats.str += 9; c.stats.mag += 9; const g = Core.forecast(c, e, ctx(S, c, e)).attacker; eq([g.atk, g.dmg], [f.atk, f.dmg]);
  e.stats.res += 3; assert.strictEqual(Core.forecast(c, e, ctx(S, c, e)).attacker.dmg, Math.max(0, f.dmg - 3));
  e.stats.def += 9; assert.strictEqual(Core.forecast(c, e, ctx(S, c, e)).attacker.dmg, Math.max(0, f.dmg - 3));   // Thủ không tính
});
t('Ống thổi: Công = Kỹ + Uy lực nhưng đánh vào Thủ; trúng cao hơn Sáo', () => {
  const S = mk(['.....']), c = put(S, 'cuoi', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 2, 0);
  c.weapon = c.inventory[1]; const f = Core.forecast(c, e, ctx(S, c, e)).attacker;
  eq([c.weapon.id, f.vs, f.dmg], ['ong_thoi', 'def', Math.max(0, c.stats.skl + W('ong_thoi').mt - e.stats.def)]);
  c.weapon = c.inventory[0]; assert.ok(f.hit > Core.forecast(c, e, ctx(S, c, e)).attacker.hit);
});
t('Nhạc khí không ăn Trừ Ma (Ma da là Ma): không khắc chế, không cộng trúng', () => {
  const S = mk(['.....']), c = put(S, 'cuoi', 'ta', 0, 0), m = put(S, 'ma_da', 'dich', 2, 0);
  const f = Core.forecast(c, m, ctx(S, c, m)).attacker; eq([f.effective, f.effHit], [[], 0]);
  assert.strictEqual(f.dmg, Math.max(0, c.stats.skl + W('sao_truc').mt - m.stats.res));
  const L = put(S, 'linh', 'ta', 4, 0); m.x = 3; assert.deepStrictEqual([...Core.forecast(L, m, ctx(S, L, m)).attacker.effective], ['tru_ma']);   // so: Lửa đèn của Linh có Trừ Ma
});
t('tầm tối thiểu 2: không đánh địch kề bên, không phản đòn khi bị áp sát; cách 2 thì phản đòn được', () => {
  const S = mk(['......']), c = put(S, 'cuoi', 'ta', 1, 0), e = put(S, 'vien_kiem', 'dich', 2, 0);
  assert.ok(!Core.forecast(c, e, ctx(S, c, e)).attacker.canAttack);
  const r = Core.fight(e, c, ctx(S, e, c, 3)); assert.ok(r.forecast.attacker.canAttack && !r.forecast.defender.canCounter); assert.ok(r.strikes.every(s => s.who === 'A'));
  const a = put(S, 'vien_cung', 'dich', 3, 0); assert.ok(Core.forecast(a, c, ctx(S, a, c)).defender.canCounter);   // cung cách 2 → Cuội phản đòn
});
t('Sáo trúc trúng: nhật ký đòn ghi −2 Thủ 1 lượt (applied: false, chưa trừ thật tới tuần 8)', () => {
  let hitSeen = false;
  for (let seed = 1; seed < 30 && !hitSeen; seed++) {
    const S = mk(['.....']), c = put(S, 'cuoi', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 2, 0), def0 = e.stats.def;
    const r = Core.fight(c, e, ctx(S, c, e, seed)), s = r.strikes[0];
    if (s.hit) { hitSeen = true; eq(s.effects, [{ target: e.uid, applied: false, type: 'debuff', stat: 'def', amount: -2, turns: 1 }]); assert.strictEqual(e.stats.def, def0); }
    else assert.ok(!s.effects);
  }
  assert.ok(hitSeen);
  const S = mk(['.....']), c = put(S, 'cuoi', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 2, 0); c.weapon = c.inventory[1];
  assert.ok(Core.fight(c, e, ctx(S, c, e, 2)).strikes.every(s => !s.effects));   // Ống thổi không có hiệu ứng
});

// ---------- Play (menu Đánh, đổi vũ khí) + AI ----------
t('Play: cách 2 thì chọn được Sáo / Ống thổi (◀ ▶); cách 3 chỉ Sáo; kề bên không có Đánh', () => {
  const S = mk(['......']), c = put(S, 'cuoi', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 2, 0); c.stats.mov = 0;
  const P = mkP(S); toMenu(P, 0, 0); assert.ok(Play.attack(P)); Play.tap(P, 2, 0);
  eq(P.wpns.map(w => w.id), ['sao_truc', 'ong_thoi']); assert.ok(Play.cycleWeapon(P, 1)); assert.strictEqual(P.wpn.id, 'ong_thoi'); assert.strictEqual(P.fc.attacker.vs, 'def');
  e.x = 3; eq(Play.targetsOf(S, c).length, 1); eq(Play.usableWeapons(c).filter(w => w.maxRange >= 3).map(w => w.id), ['sao_truc']);
  e.x = 1; eq(Play.targetsOf(S, c).length, 0);
});
t('AI: Cuội (AI phe ta) đánh từ xa ≥ 2 ô, không đứng kề địch để đánh', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const S = mk(['........', '........', '........']), c = put(S, 'cuoi', 'ta', 0, 1), e = put(S, 'vien_kiem', 'dich', 5, 1 + (seed % 2));
    const p = Core.planTurn(S, c, DATA), [x, y] = p.path[p.path.length - 1];
    assert.ok(p.action && p.action.type === 'attack', JSON.stringify(p.action));
    assert.ok(Math.abs(x - e.x) + Math.abs(y - e.y) >= 2, `seed ${seed}: đứng (${x},${y})`);
    c.x = x; c.y = y; const r = Core.aiAct(S, c, p.action, DATA, { seed }); assert.ok(r.ok, r.error); assert.ok(['sao_truc', 'ong_thoi'].includes(r.combat.strikes[0].wid));
  }
});

// ---------- Menu Kỹ năng ----------
const ch = (id, seed) => { const C = Object.assign(Save.newCampaign(DATA, { seed: seed || 5 }), { chapter: Save.chapters(DATA).findIndex(c => c.id === id) }); return Save.startChapter(C, DATA).S; };
t('Ch.1 (noSkills): không có nút Kỹ năng; Ch.2: có', () => {
  const S1 = ch('ch1'), d1 = S1.units.find(u => u.tpl === 'dang'), P1 = mkP(S1); toMenu(P1, d1.x, d1.y);
  assert.ok(!Play.canSkill(P1)); assert.ok(!Play.skillMenu(P1)); assert.strictEqual(P1.mode, 'menu');
  const S2 = ch('ch2'), d2 = S2.units.find(u => u.tpl === 'dang'), P2 = mkP(S2); toMenu(P2, d2.x, d2.y);
  assert.ok(Play.canSkill(P2)); assert.ok(Play.skillMenu(P2)); assert.strictEqual(P2.mode, 'kynang');
  eq(P2.skills.map(k => [k.id, k.cost, k.resource]), [['soi', 1, 'dau_den'], ['tran', 2, 'dau_den'], ['hoa', 2, 'dau_den'], ['ho', 1, 'dau_den']]);
});
// Bàn nhỏ: Đăng (0,1), Linh (0,0) kề bên, lính Viện (2,1) cách 2. Luật chương cho dùng kỹ năng.
const board = () => { const S = mk(['......', '......', '......']), d = put(S, 'dang', 'ta', 0, 1), l = put(S, 'linh', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 2, 1); d.stats.mov = 0; l.stats.mov = 0; return { S, d, l, e }; };
t('Hỏa: chọn kỹ năng → ô mục tiêu (chỉ địch trong tầm 1–2) → dự báo (không đổi trạng thái) → xác nhận → phát lại; trừ 2 Dầu đèn, không Hoàn tác', () => {
  const { S, d, e } = board(), P = mkP(S); toMenu(P, 0, 1); Play.skillMenu(P);
  eq(P.skills.map(k => [k.id, k.ok]), [['soi', true], ['tran', false], ['hoa', true], ['ho', true]]);   // Trấn: không có địch kề
  assert.ok(!Play.pickSkill(P, 'tran')); assert.ok(Play.pickSkill(P, 'hoa')); assert.strictEqual(P.mode, 'muctieu_kn');
  eq(P.sTargets.map(t => [t.x, t.y]), [[2, 1]]);
  assert.strictEqual(Play.tap(P, 0, 0), 'kynang');   // chạm ô không phải mục tiêu, chưa xem dự báo → về danh sách kỹ năng
  Play.pickSkill(P, 'hoa');
  const hp0 = e.hp, res0 = d.res.dau_den;
  assert.strictEqual(Play.tap(P, 2, 1), 'dubaokn'); assert.ok(P.sfc && P.sfc.damage); eq([e.hp, d.res.dau_den], [hp0, res0]);
  eq(P.sfc, Core.skillForecast(S, d, 'hoa', 2, 1, DATA, { mode: 'casual' }));
  assert.strictEqual(Play.tap(P, 2, 1), 'dungkn');
  assert.strictEqual(d.res.dau_den, res0 - 2); assert.ok(d.done); assert.strictEqual(P.mode, 'danh'); assert.strictEqual(P.battle.skill, 'hoa');
  assert.strictEqual(P.battle.res.strikes.length, 1); assert.ok(!P.battle.res.forecast.defender.canCounter);
  run(P, 10); assert.ok(['cho'].includes(P.mode)); assert.ok(!Play.undo(P));
  assert.strictEqual(e.hp, hp0 - P.lastSkill.combat.strikes.reduce((a, s) => a + s.damage, 0));
});
t('Quay lại: mục tiêu → danh sách → menu, không tốn tài nguyên, vẫn Hoàn tác được', () => {
  const { S, d } = board(), P = mkP(S); toMenu(P, 0, 1); Play.skillMenu(P); Play.pickSkill(P, 'hoa'); Play.tap(P, 2, 1);
  assert.ok(Play.back(P)); assert.strictEqual(P.mode, 'kynang'); assert.ok(Play.back(P)); assert.strictEqual(P.mode, 'menu');
  eq([d.res.dau_den, d.done], [6, false]); assert.ok(Play.undo(P)); assert.strictEqual(P.mode, 'chon');
});
t('Hộ (không sát thương): dùng lên đồng đội kề bên → không có trận, có thông báo (hiệu ứng ghi nhận), trừ 1 Dầu đèn, quân xong lượt', () => {
  const { S, d, l } = board(), P = mkP(S); toMenu(P, 0, 1); Play.skillMenu(P); Play.pickSkill(P, 'ho');
  eq(P.sTargets.map(t => t.unit.tpl).sort(), ['dang', 'linh']);
  Play.tap(P, 0, 0); assert.strictEqual(P.sfc.damage, null); Play.tap(P, 0, 0);
  assert.ok(!P.battle); assert.ok(d.done); assert.strictEqual(d.res.dau_den, 5);
  assert.ok(P.note && P.note.skill === 'ho' && P.note.effects[0].type === 'shield' && P.note.effects[0].applied === true); assert.strictEqual(P.note.effects[0].target, l.uid);
  eq(l.statuses.map(s => [s.id, s.amount]), [['khien', 5]]);   // tuần 8 mục 1: Khiên gắn thật
});
t('thiếu tài nguyên: kỹ năng xám, không chọn được; hết quân ta chưa đi thì tự sang lượt địch', () => {
  const { S, d, l } = board(); l.done = true; d.res.dau_den = 1; const P = mkP(S); toMenu(P, 0, 1); Play.skillMenu(P);
  eq(P.skills.map(k => [k.id, k.afford]), [['soi', true], ['tran', false], ['hoa', false], ['ho', true]]);
  assert.ok(!Play.pickSkill(P, 'hoa')); assert.ok(Play.pickSkill(P, 'soi'));
  Play.tap(P, 1, 1); Play.tap(P, 1, 1); assert.strictEqual(d.res.dau_den, 0);
  // tuần 7 mục 2: hiệu ứng kỹ năng phát trong P.cast (bận), xong mới tự sang lượt địch
  assert.ok(P.cast && Play.busy(P)); assert.strictEqual(S.phase, 'ta');
  for (let i = 0; i < 200 && P.cast; i++) Play.update(P, 1 / 60);
  assert.ok(!P.cast); assert.strictEqual(S.phase, 'dich');
});
t('Cuội: Nói Phét (địch tầm 1–3) qua menu → −20 Trúng gắn thật (tuần 8), Mê hoặc theo 25%; Hát Xẩm cần đồng đội kề bên', () => {
  const S = mk(['......', '......']), c = put(S, 'cuoi', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 3, 0); c.stats.mov = 0; put(S, 'dang', 'ta', 5, 1);
  const P = mkP(S); toMenu(P, 0, 0); Play.skillMenu(P);
  eq(P.skills.map(k => [k.id, k.ok]), [['hat_xam', false], ['noi_phet', true], ['ve_khich', true]]);
  Play.pickSkill(P, 'noi_phet'); Play.tap(P, 3, 0); Play.tap(P, 3, 0);
  assert.ok(!P.battle); assert.strictEqual(c.res.nhip_dan, 3); eq(P.note.effects.map(x => [x.type, x.applied || x.roll === 'miss']), [['debuff', true], ['status', true]]);
  eq(e.statuses.find(s => s.id === 'tru_trung').amount, -20);
  assert.strictEqual(!!Core.getStatus(e, 'me_hoac'), P.note.effects[1].applied);   // trúng 25% thì gắn Mê hoặc, trượt thì roll: 'miss'
});
t('cùng seed → cùng kết quả kỹ năng qua menu và gọi thẳng Core.useSkill', () => {
  const a = board(), P = mkP(a.S); toMenu(P, 0, 1); Play.skillMenu(P); Play.pickSkill(P, 'hoa'); Play.tap(P, 2, 1); Play.tap(P, 2, 1);
  const b = board(), Q = mkP(b.S); toMenu(Q, 0, 1); Play.skillMenu(Q); Play.pickSkill(Q, 'hoa'); Play.tap(Q, 2, 1); Play.tap(Q, 2, 1);
  eq(P.battle.res.strikes, Q.battle.res.strikes); eq(a.e.hp, b.e.hp);
});

t('bản lưu cũ: Cuội đã gia nhập khi chưa có vũ khí (túi trống, không hạng) → chương sau tự có Sáo trúc + Ống thổi, hạng Nhạc khí E', () => {
  const C = Object.assign(Save.newCampaign(DATA, { seed: 5 }), { chapter: 1 }), S2 = Save.startChapter(C, DATA).S, c = S2.units.find(u => u.tpl === 'cuoi');
  const m = Save.memberOf(c); m.inventory = []; m.ranks = {}; m.wexp = {}; m.lv = 3;
  const C3 = Object.assign(clone(C), { chapter: 2, party: [m] }), u = Save.startChapter(C3, DATA).S.units.find(x => x.tpl === 'cuoi');
  eq([u.lv, u.inventory.map(w => w.id), u.weapon && u.weapon.id, u.ranks], [3, ['sao_truc', 'ong_thoi'], 'sao_truc', { nhac_khi: 'E' }]);
});

console.log(n + ' bài kiểm thử đạt');
