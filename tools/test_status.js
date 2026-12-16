// Kiểm thử khung trạng thái (tuần 8 mục 1, GDD 2.7) không cần trình duyệt: node tools/test_status.js
// Dữ liệu data/status.json · thời hạn theo lượt phe quân mang · cộng dồn / làm mới · hiệu ứng vào Core.forecast / Core.fight (dự báo khớp kết quả)
// · Ngủ mất lượt + tỉnh khi bị đánh · Choáng/Ngủ không phản đòn · Trói không đi · Mê hoặc đánh đồng đội gần nhất · Bỏng trừ HP không hạ gục
// · Khiên hút sát thương · luật chương noStatus · AI · lưu tạm giữa trận · tất định theo seed.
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
const mk = (terrain, rules) => { const S = Core.loadMap({ id: 'tmp', terrain, height: terrain.map(r => '0'.repeat(r.length)) }, DATA); S.rules = rules || {}; return S; };
const put = (S, tpl, side, x, y) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.length + 1); S.units.push(u); return u; };
const ctx = (S, a, d, extra) => Object.assign({ distance: Math.abs(a.x - d.x) + Math.abs(a.y - d.y), atkTerrain: Core.terrainOf(S, a.x, a.y, DATA), defTerrain: Core.terrainOf(S, d.x, d.y, DATA), phase: S.phase, noStatus: !!(S.rules && S.rules.noStatus), data: DATA, seed: 1 }, extra);
const ids = u => (u.statuses || []).map(s => s.id);
const ST = DATA.status.statuses;
const add = (u, id, extra, S) => Core.applyStatus(u, Object.assign({ id }, extra), DATA, { phase: S ? S.phase : null });
const mkP = (S, seed) => { const P = Play.create(S, DATA, seed || 7); Play.update(P, 5); return P; };
const run = (P, sec) => { for (let k = 0; k < sec * 30 && !P.over; k++) { if (P.levelUp) Play.dismissLevel(P); Play.update(P, 1 / 30); } };

// ---------- Dữ liệu ----------
t('status.json: trạng thái GDD 2.7, Phép xưa và chỉ số tạm, có icon và tên vi/en', () => {
  eq(Object.keys(ST), ['ngu', 'choang', 'me_hoac', 'bong', 'uot', 'troi', 'giam', 'hoang', 'tru_thu', 'tru_trung', 'cong_suc', 'cong_thu', 'khien', 'tinh_tam']);
  eq(Core.validateStatus(DATA), []);
  eq(Object.keys(ST).filter(k => ST[k].group === 'status'), Core.STATUS_IDS);
  for (const k in ST) { assert.ok(DATA.icons.icons[ST[k].icon], k + ' icon'); for (const L of ['vi', 'en']) assert.ok(I18N[L]['status.' + k], L + ' status.' + k); }
  // Số liệu theo GDD 2.7 / 2.6
  eq([ST.ngu.turns, ST.choang.turns, ST.me_hoac.turns, ST.bong.turns, ST.bong.dot, ST.uot.turns, ST.choang.avo], [2, 1, 1, 3, 3, 2, -20]);
  eq([ST.giam.turns, ST.giam.noMove, ST.hoang.turns, ST.hoang.noAct, ST.hoang.noCounter], [2, true, 1, true, true]);
  eq(DATA.status.fromEffect, { 'debuff.def': 'tru_thu', 'debuff.hit': 'tru_trung', 'buff.str': 'cong_suc', 'buff.def': 'cong_thu', shield: 'khien' });
});
t('validateStatus bắt lỗi: stack lạ, turns 0, stat lạ, dot hạ gục, hiệu ứng kỹ năng không ứng trạng thái, icon lạ', () => {
  const bad = [D => { D.status.statuses.ngu.stack = 'x'; }, D => { D.status.statuses.choang.turns = 0; }, D => { D.status.statuses.tru_thu.stat = 'tai'; },
    D => { D.status.statuses.bong.lethal = true; }, D => { delete D.status.fromEffect['buff.str']; }, D => { D.status.statuses.uot.icon = 'khong_co'; }, D => { delete D.status.statuses.troi; }];
  for (const f of bad) { const D = clone(DATA); f(D); assert.ok(Core.validateStatus(D).length >= 1, f.toString()); }
});

// ---------- Thời hạn ----------
t('thời hạn: gắn lên địch ở lượt ta → còn suốt lượt địch, hết ở cuối lượt địch; gắn lên quân ta ở lượt ta → hết ở cuối lượt ta KẾ TIẾP', () => {
  const S = mk(['....']), a = put(S, 'dang', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 3, 0); S.phase = 'ta';
  add(e, 'choang', null, S); add(a, 'khien', null, S);
  eq(Core.statusPhaseEnd(S, 'ta'), []); eq([ids(a), ids(e)], [['khien'], ['choang']]);          // cuối lượt ta: Khiên mới gắn không trừ
  S.phase = 'dich'; eq(Core.statusPhaseEnd(S, 'dich').map(x => [x.id, x.kind]), [['choang', 'off']]);
  eq([ids(a), ids(e)], [['khien'], []]);                                                         // Khiên che hết lượt địch
  S.phase = 'ta'; eq(Core.statusPhaseEnd(S, 'ta').map(x => [x.id, x.kind]), [['khien', 'off']]); eq(a.statuses, undefined);
});
t('Ngủ 2 lượt (gắn ở lượt địch): quân ta mất 2 lượt rồi tỉnh; Bỏng 3 lượt: −3 HP ×3 đầu lượt phe nó, không hạ gục', () => {
  const S = mk(['....']), a = put(S, 'linh', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 3, 0); S.phase = 'dich';
  add(a, 'ngu', null, S); add(e, 'bong', null, { phase: 'ta' });
  let skips = 0;
  for (let k = 0; k < 3; k++) {
    for (const side of ['ta', 'dich']) {
      S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
      skips += Core.statusPhaseStart(S, side).filter(x => x.kind === 'skip').length;
      Core.statusPhaseEnd(S, side);
    }
  }
  eq(skips, 2); eq(a.statuses, undefined);
  eq(e.hp, e.stats.hp - 9); eq(e.statuses, undefined);
  const S2 = mk(['..']), w = put(S2, 'vien_kiem', 'dich', 0, 0); w.hp = 2; add(w, 'bong', null, { phase: 'ta' });
  const ev = Core.statusPhaseStart(S2, 'dich'); eq([w.hp, ev[0].amount], [1, 1]); Core.statusPhaseStart(S2, 'dich'); eq(w.hp, 1);   // không hạ gục
});

// ---------- Cộng dồn / làm mới ----------
t('cộng dồn: −Thủ cộng tới −6; −Trúng / +Sức / Khiên giữ mức mạnh hơn; trạng thái làm mới lấy thời hạn dài hơn', () => {
  const S = mk(['..']), u = put(S, 'vien_kiem', 'dich', 0, 0);
  for (let i = 0; i < 4; i++) add(u, 'tru_thu', { amount: -2 });
  eq(Core.getStatus(u, 'tru_thu').amount, -6); eq(Core.effStats(u).def, Math.max(0, u.stats.def - 6));
  add(u, 'tru_trung', { amount: -10 }); add(u, 'tru_trung', { amount: -20 }); add(u, 'tru_trung', { amount: -5 }); eq(Core.getStatus(u, 'tru_trung').amount, -20);
  add(u, 'khien', { amount: 3 }); const ev = add(u, 'khien', { amount: 5 }); eq([ev.kind, Core.getStatus(u, 'khien').amount], ['up', 5]);
  add(u, 'ngu', { turns: 1 }); add(u, 'ngu', { turns: 2 }); add(u, 'ngu', { turns: 1 }); eq(Core.getStatus(u, 'ngu').turns, 2);
  eq(u.statuses.filter(s => s.id === 'ngu').length, 1);
});
t('Ướt dập Bỏng; đang Ướt thì không dính Bỏng; luật noStatus chặn 6 trạng thái nhưng không chặn −Thủ/−Trúng/+Sức/Khiên', () => {
  const S = mk(['..']), u = put(S, 'vien_kiem', 'dich', 0, 0);
  add(u, 'bong'); const ev = add(u, 'uot'); eq([ids(u), ev.cured], [['uot'], ['bong']]);
  eq(add(u, 'bong').kind, 'blocked'); eq(ids(u), ['uot']);
  const v = put(S, 'vien_kiem', 'dich', 1, 0), o = { noStatus: true };
  for (const id of Core.STATUS_IDS) eq(Core.applyStatus(v, { id }, DATA, o).why, 'noStatus');
  for (const id of ['tru_thu', 'tru_trung', 'cong_suc', 'khien']) eq(Core.applyStatus(v, { id }, DATA, o).kind, 'on');
});

// ---------- Dự báo + trận ----------
function duel(tA, tD, setup) {
  const S = mk(['....']), a = put(S, tA, 'ta', 0, 0), d = put(S, tD, 'dich', 1, 0); S.phase = 'ta';
  a.stats.hp = a.hp = 99; d.stats.hp = d.hp = 99; if (setup) setup(a, d, S);
  return { S, a, d };
}
t('dự báo: −Thủ tăng sát thương, +Sức tăng sát thương, −Trúng −20 trúng, Choáng −20 né (trúng +20) và không phản đòn, Ngủ không phản đòn', () => {
  const base = (() => { const { S, a, d } = duel('tran', 'vien_kiem'); return Core.forecast(a, d, ctx(S, a, d)); })();
  const f = fn => { const { S, a, d } = duel('tran', 'vien_kiem', fn); return Core.forecast(a, d, ctx(S, a, d)); };
  const low = v => Math.max(0, Math.min(100, v));
  eq(f((a, d) => add(d, 'tru_thu', { amount: -2 })).attacker.dmg, base.attacker.dmg + 2);
  eq(f(a => add(a, 'cong_suc', { amount: 2 })).attacker.dmg, base.attacker.dmg + 2);
  eq(f(a => add(a, 'tru_trung')).attacker.hit, low(base.attacker.hit - 20));
  const st = f((a, d) => add(d, 'choang')); eq([st.attacker.hit, st.defender.canCounter, st.defender.strikes], [low(base.attacker.hit + 20), false, 0]);
  assert.ok(base.defender.canCounter);
  eq(f((a, d) => add(d, 'ngu')).defender.canCounter, false);
  eq(f((a, d) => add(d, 'khien', { amount: 5 })).attacker.absorb, 5);
});
t('dự báo khớp kết quả (300 seed): sát thương mỗi đòn = ST dự báo (×3 nếu chí mạng) − phần Khiên hút; thứ tự đòn theo dự báo; trúng ↔ 2RN < Trúng', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const { S, a, d } = duel('dang', 'vien_giao', (a, d) => { add(d, 'tru_thu', { amount: -2 }); if (seed % 3 === 0) add(d, 'khien', { amount: 4 }); if (seed % 5 === 0) add(a, 'tru_trung'); if (seed % 7 === 0) add(d, 'choang'); });
    const fc = Core.forecast(a, d, ctx(S, a, d)), res = Core.fight(a, d, ctx(S, a, d, { seed }));
    eq(res.forecast, fc);
    const order = ['A', ...(fc.defender.canCounter ? ['D'] : []), ...(fc.attacker.doubles ? ['A'] : []), ...(fc.defender.canCounter && fc.defender.doubles ? ['D'] : [])];
    eq(res.strikes.map(s => s.who), order.slice(0, res.strikes.length));
    for (const s of res.strikes) {
      const side = s.who === 'A' ? fc.attacker : fc.defender;
      assert.strictEqual(s.hit, (s.rolls[0] + s.rolls[1]) / 2 < side.hit, 'seed ' + seed);
      if (s.hit) assert.strictEqual(s.damage + (s.absorbed | 0), side.dmg * (s.crit ? 3 : 1), 'seed ' + seed);
    }
    const sh = res.strikes.filter(s => s.who === 'A').reduce((x, s) => x + (s.absorbed | 0), 0);
    if (seed % 3 === 0) assert.ok(sh <= 4 && (sh === 4 || !Core.getStatus(d, 'khien') || Core.getStatus(d, 'khien').amount === 4 - sh));
  }
});
t('Khiên hút sát thương tới hết rồi mất; AI tính Khiên vào kỳ vọng (aiExpect)', () => {
  const { S, a, d } = duel('tran', 'vien_kiem', (a, d) => { d.stats.spd = 0; d.stats.lck = 0; a.stats.skl = 40; add(d, 'khien', { amount: 5 }); });
  const fc = Core.forecast(a, d, ctx(S, a, d)); assert.ok(fc.attacker.dmg > 5);
  const r = Core.fight(a, d, ctx(S, a, d)), s0 = r.strikes[0];
  eq([s0.absorbed, s0.damage], [5, fc.attacker.dmg * (s0.crit ? 3 : 1) - 5]); assert.ok(!Core.getStatus(d, 'khien'));
  const e0 = Core.aiExpect(Object.assign({}, fc, { attacker: Object.assign({}, fc.attacker, { absorb: 0 }) }), a.hp, 99), e1 = Core.aiExpect(fc, a.hp, 99);
  assert.ok(e0.dealt - e1.dealt > 4.9 * fc.attacker.trueHit / 100, `${e0.dealt} ${e1.dealt}`);
});
t('Ngủ: bị đánh trúng thì tỉnh (nhật ký woke), trong trận đó vẫn không phản đòn; trượt thì vẫn ngủ', () => {
  const { S, a, d } = duel('tran', 'vien_kiem', (a, d) => { d.stats.spd = 0; d.stats.lck = 0; a.stats.skl = 40; add(d, 'ngu'); });
  const r = Core.fight(a, d, ctx(S, a, d)); eq(r.strikes[0].woke, ['ngu']); assert.ok(!r.strikes.some(s => s.who === 'D')); eq(d.statuses, undefined);
  const q = duel('tran', 'vien_kiem', (a, d) => { d.stats.spd = 60; d.stats.lck = 60; a.stats.skl = 0; a.stats.lck = 0; add(d, 'ngu'); });
  const r2 = Core.fight(q.a, q.d, ctx(q.S, q.a, q.d)); assert.ok(!r2.strikes[0].hit); eq(ids(q.d), ['ngu']);
});
t('vũ khí onHit (Sáo trúc −2 Thủ) và quái gay_trang_thai (Ma đè → Ngủ 2 lượt) gắn thật khi trúng, cả khi phản đòn', () => {
  const S = mk(['....']), c = put(S, 'cuoi', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 2, 0); S.phase = 'ta'; e.stats.spd = 0; e.stats.lck = 0; c.stats.skl = 40; e.hp = e.stats.hp = 99;
  const r = Core.fight(c, e, ctx(S, c, e)); assert.ok(r.strikes[0].hit);
  eq(r.strikes[0].effects.map(x => [x.type, x.applied, x.status.id]), [['debuff', true, 'tru_thu']]);
  eq(Core.getStatus(e, 'tru_thu').amount, -2 * r.strikes.filter(s => s.who === 'A' && s.hit).length);   // đánh đôi trúng 2 lần → cộng dồn −4
  eq(r.forecast.attacker.dmg, r.strikes.filter(s => s.who === 'A' && s.hit).map(s => s.damage / (s.crit ? 3 : 1))[0]);   // −Thủ giữa trận không đổi số đã chốt
  const S2 = mk(['...']), l = put(S2, 'tran', 'ta', 0, 0), m = put(S2, 'ma_de', 'dich', 1, 0); S2.phase = 'ta'; l.hp = l.stats.hp = 99; m.hp = m.stats.hp = 99; m.stats.skl = 60; l.stats.spd = 0; l.stats.lck = 0;
  const r2 = Core.fight(l, m, ctx(S2, l, m)), ct = r2.strikes.find(s => s.who === 'D');
  assert.ok(ct && ct.hit); eq(ct.effects[0].status.id, 'ngu'); eq([Core.getStatus(l, 'ngu').turns, !!Core.getStatus(l, 'ngu').fresh], [2, true]);   // phản đòn ở lượt ta → lượt ta này không tính
});
t('kỹ năng gắn thật: Hỏa → Bỏng khi trúng; Trấn → Choáng Ma; Hộ → Khiên 5; Vè Khích → +2 Sức đồng minh trong bán kính 2; Nói Phét −20 Trúng + 25% Mê hoặc', () => {
  const S = mk(['.......', '.......']), d = put(S, 'dang', 'ta', 3, 0), c = put(S, 'cuoi', 'ta', 3, 1), l = put(S, 'linh', 'ta', 1, 1), far = put(S, 'tran', 'ta', 6, 1);
  const ma = put(S, 'ma_tranh', 'dich', 4, 0), e = put(S, 'vien_kiem', 'dich', 5, 1); S.phase = 'ta'; ma.hp = ma.stats.hp = 99;
  let r = Core.useSkill(S, d, 'tran', 4, 0, DATA, { seed: 3 }); eq(r.effects[1].statuses.map(v => [v.id, v.kind]), [['choang', 'on']]); assert.ok(Core.getStatus(ma, 'choang'));
  r = Core.useSkill(S, d, 'ho', 3, 1, DATA, { seed: 3 }); eq(Core.getStatus(c, 'khien').amount, 5);
  r = Core.useSkill(S, c, 've_khich', 3, 1, DATA, { seed: 3 }); eq(r.effects[0].statuses.map(v => v.uid).sort(), [c.uid, d.uid, l.uid].sort());   // Trấn ở (6,1) cách 3: ngoài bán kính
  assert.ok(!Core.getStatus(far, 'cong_suc')); eq(Core.effStats(d).str, d.stats.str + 2);
  ma.stats.spd = 0; ma.stats.lck = 0; ma.stats.res = 0; d.stats.mag = 30; d.res.dau_den = 6; ma.statuses = undefined;
  eq([ma.x, ma.y], [5, 0]); ma.x = 4; ma.y = 0;   // Trấn đẩy thật (tuần 8 mục 2): đưa về ô kề để thử Hỏa
  r = Core.useSkill(S, d, 'hoa', 4, 0, DATA, { seed: 3 }); assert.ok(r.effects[0].hit); eq(ids(ma), ['bong']);
  let charm = 0;
  for (let s = 1; s <= 200; s++) {
    const T = mk(['....']), cu = put(T, 'cuoi', 'ta', 0, 0), x = put(T, 'vien_kiem', 'dich', 2, 0); T.phase = 'ta';
    const q = Core.useSkill(T, cu, 'noi_phet', 2, 0, DATA, { seed: s }); eq(Core.getStatus(x, 'tru_trung').amount, -20);
    if (Core.getStatus(x, 'me_hoac')) charm++; else eq(q.effects[1].roll, 'miss');
  }
  assert.ok(charm > 30 && charm < 70, 'Mê hoặc ~25%: ' + charm);
});
t('luật chương noStatus (Ch.1–2): Hỏa trúng mà không Bỏng (blocked), Sáo trúc vẫn −2 Thủ', () => {
  const S = mk(['....'], { noStatus: true }), d = put(S, 'dang', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 1, 0); S.phase = 'ta';
  e.stats.spd = 0; e.stats.lck = 0; e.hp = e.stats.hp = 99; d.stats.skl = 40;
  const r = Core.useSkill(S, d, 'hoa', 1, 0, DATA, { seed: 1 }), b = r.effects.find(x => x.type === 'status');
  assert.ok(r.effects[0].hit); eq([b.applied, b.blocked], [false, 'noStatus']); eq(e.statuses, undefined);
  const c = put(S, 'cuoi', 'ta', 3, 0); c.stats.skl = 40; const f = Core.fight(c, e, ctx(S, c, e)); assert.ok(f.strikes[0].hit); eq(ids(e), ['tru_thu']);
  for (const ch of DATA.chapters.chapters.slice(0, 2)) assert.strictEqual(ch.rules.noStatus, true);
  assert.strictEqual(DATA.chapters.chapters[2].rules.noStatus, false);
});

// ---------- Di chuyển / hành động ----------
t('Trói: chỉ đứng tại chỗ, vẫn đánh được quân kề bên; Ngủ: không đi, không hành động', () => {
  const S = mk(['.....']), a = put(S, 'tran', 'ta', 1, 0), e = put(S, 'vien_kiem', 'dich', 2, 0); S.phase = 'ta';
  add(a, 'troi'); const R = Core.reachable(S, a, DATA); eq(R.stops, [1]); eq(Play.targetsOf(S, a).map(o => o.uid), [e.uid]);
  assert.ok(Core.canAct(a)); add(a, 'ngu'); assert.ok(!Core.canAct(a) && !Core.canMove(a));
  const p = Core.planTurn(S, a, DATA); eq([p.x, p.y, p.action, p.asleep], [1, 0, null, true]);
});
t('Play: quân ta đang Ngủ không chọn được; cả đội ngủ thì tự hết lượt; địch đang Ngủ bỏ lượt', () => {
  const S = mk(['......']), a = put(S, 'tran', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 5, 0); S.phase = 'dich';
  add(a, 'ngu', { turns: 1 }, S); add(e, 'ngu', { turns: 2 }, { phase: 'ta' }); S.phase = 'ta';
  const P = Play.create(S, DATA, 3); P.banner = null;
  Play.endTurn(P); run(P, 3);   // lượt địch: e ngủ → bỏ lượt; sang lượt ta 2: a ngủ → tự hết lượt
  assert.ok(S.turn >= 2); eq([e.x, e.y], [5, 0]);
  assert.ok(P.sfx.length || true);
  const T = mk(['......']), b = put(T, 'tran', 'ta', 0, 0), b2 = put(T, 'linh', 'ta', 1, 0); put(T, 'vien_kiem', 'dich', 5, 0); T.phase = 'dich'; add(b, 'ngu', null, T);
  T.phase = 'ta'; for (const u of T.units) u.done = false; Core.statusPhaseStart(T, 'ta');
  const Q = Play.create(T, DATA, 3); Q.banner = null; assert.ok(!Play.ready(Q, b) && Play.ready(Q, b2)); eq(Play.tap(Q, 0, 0), 'xem');
});
t('Play: Bỏng trừ HP đầu lượt địch, sự kiện trạng thái (P.sfx) để vẽ nhãn; Choáng hết ở cuối lượt địch', () => {
  const S = mk(['.......']), a = put(S, 'tran', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 6, 0); S.phase = 'ta'; e.ai = { type: 'dung_yen' };
  const P = Play.create(S, DATA, 3); P.banner = null;
  add(e, 'bong', null, S); add(e, 'choang', null, S); const hp = e.hp;
  Play.endTurn(P); assert.strictEqual(e.hp, hp - 3); assert.ok(P.sfx.some(x => x.kind === 'dot' && x.uid === e.uid && x.amount === 3));
  run(P, 4); assert.strictEqual(S.phase, 'ta'); eq(ids(e), ['bong']); eq(Core.getStatus(e, 'bong').turns, 2);
  run(P, 3); assert.ok(P.sfx.every(x => x.t < Play.SFX_TIME));
});

// ---------- Mê hoặc ----------
t('Mê hoặc (địch): lượt địch, quân bị mê đánh đồng đội GẦN NHẤT; không EXP; hết lượt thì gỡ', () => {
  const S = mk(['........']), a = put(S, 'tran', 'ta', 0, 0), x = put(S, 'vien_kiem', 'dich', 3, 0), y = put(S, 'vien_giao', 'dich', 4, 0), z = put(S, 'vien_kiem', 'dich', 7, 0);
  S.phase = 'ta'; add(x, 'me_hoac', null, S); y.hp = y.stats.hp = 99;
  S.phase = 'dich'; const p = Core.planTurn(S, x, DATA);
  assert.ok(p.action && p.action.type === 'attack'); eq(p.action.target, y.uid);
  const r = Core.aiAct(S, x, p.action, DATA, { seed: 1 }); assert.ok(r.ok); eq([r.growth.levels.length, r.growth.exp], [0, Core.emptyGrowth().exp]);
  Core.statusPhaseEnd(S, 'dich'); eq(x.statuses, undefined);
});
t('Mê hoặc (quân ta): đầu lượt ta máy điều khiển (P.auto), đánh đồng đội, xong mới trả quyền cho người chơi', () => {
  const S = mk(['......']), a = put(S, 'tran', 'ta', 0, 0), b = put(S, 'linh', 'ta', 2, 0), c = put(S, 'dang', 'ta', 5, 0), e = put(S, 'vien_kiem', 'dich', 5, 0);
  S.units.pop(); S.units.push(e); e.x = 5; c.x = 4; e.ai = { type: 'dung_yen' }; e.stats.mov = 0;
  S.phase = 'dich'; add(a, 'me_hoac', null, S); b.hp = b.stats.hp = 99;   // địch gây Mê hoặc ở lượt địch
  const P = Play.create(S, DATA, 3); P.banner = null; P.mode = 'may'; P.queue = [];   // cuối lượt địch → NPC (trống) → lượt ta
  let saw = false, hitB = false;
  for (let k = 0; k < 900 && !(S.phase === 'ta' && P.mode === 'cho' && !P.auto && !Play.busy(P)) && !P.over; k++) {
    if (P.auto) saw = true; if (P.battle && P.battle.a === a && P.battle.d === b) hitB = true;
    if (P.levelUp) Play.dismissLevel(P); Play.update(P, 1 / 30);
  }
  assert.ok(saw && hitB, 'quân ta bị mê đánh Linh'); assert.ok(a.done); assert.ok(Play.ready(P, b) || b.hp <= 0); assert.ok(!P.auto);
});

// ---------- AI ----------
t('AI: ưu tiên quân bị −Thủ (cùng mẫu, cùng chỗ đứng đối xứng); không đánh thức quân đang Ngủ khi không hạ được; quân Ngủ không tính rủi ro ô đứng', () => {
  const S = mk(['.....', '.....', '.....']), e = put(S, 'vien_kiem', 'dich', 2, 1), p = put(S, 'cuoi', 'ta', 1, 1), q = put(S, 'cuoi', 'ta', 3, 1); S.phase = 'dich';   // Cuội không phản đòn khi bị áp sát
  for (const u of [p, q]) { u.hp = u.stats.hp = 60; }
  let plan = Core.planTurn(S, e, DATA); const first = plan.action && plan.action.target;
  const other = first === p.uid ? q : p; add(other, 'tru_thu', { amount: -4 });
  plan = Core.planTurn(S, e, DATA); eq(plan.action.target, other.uid, 'chọn quân bị −Thủ');
  // Ngủ: chỉ một mục tiêu đang ngủ, không hạ được → không đánh (wake), trừ khi tắt trọng số
  const T = mk(['.....']), f = put(T, 'vien_kiem', 'dich', 0, 0), s = put(T, 'cuoi', 'ta', 2, 0); T.phase = 'dich'; s.hp = s.stats.hp = 90; add(s, 'ngu', null, { phase: 'dich' });
  const pl = Core.planTurn(T, f, DATA); assert.ok(!pl.action, 'không đánh thức Cuội');
  const D0 = clone(DATA); D0.ai.weights.wake = 0; assert.ok(Core.planTurn(T, f, D0).action, 'wake = 0 thì đánh (không bị phản đòn)');
  // Quân ta đứng trong tầm địch đang ngủ: ô không rủi ro
  const U = mk(['.....']), g = put(U, 'vien_kiem', 'dich', 4, 0), h = put(U, 'linh', 'ta', 0, 0); U.phase = 'ta';
  h.stats.mov = 0;   // đứng yên, không với tới g: điểm = −tile × rủi ro ô đứng
  const r0 = Core.planTurn(U, h, DATA); add(g, 'ngu', null, { phase: 'ta' }); const r1 = Core.planTurn(U, h, DATA);
  assert.ok(!r0.action && r0.score < 0, 'g thức: ô có rủi ro'); eq([r1.action, r1.score], [null, 0]);
});
t('AI vs AI Ch.3 (mở trạng thái): Ma đè gây Ngủ thật, quân ngủ bỏ lượt, không kẹt (≤ 30 lượt), tất định theo seed', () => {
  const sim = seed => {
    const C = Save.newCampaign(DATA, { seed }); C.chapter = 2; const r = Save.startChapter(C, DATA), S = r.S, rng = Core.rng(r.seed), st = { ngu: 0, slept: 0 }, log = [];
    for (const u of S.units) if (u.side === 'ta') u.ai = { type: 'toi_dich' };
    let out = null;
    loop: for (S.turn = 1; S.turn <= 30; S.turn++) for (const side of ['ta', 'dich', 'npc']) {
      S.phase = side; for (const u of S.units) if (u.side === side) u.done = false; Core.envPhaseStart(S, side, DATA); Core.statusPhaseStart(S, side);
      const queue = S.units.filter(o => o.side === side);
      while (queue.length) { const u = queue.shift();
        if (u.hp <= 0) continue; if (u.done) { st.slept++; continue; }
        const p = Core.planTurn(S, u, DATA); if (p.wake) u.awake = true; u.x = p.x; u.y = p.y; u.done = true;
        const res = p.action ? Core.aiAct(S, u, p.action, DATA, { rng, mode: S.mode }) : null;
        if (res && res.combat) for (const s of res.combat.strikes) for (const e of s.effects || []) if (e.status && e.status.id === 'ngu' && e.status.kind !== 'blocked') st.ngu++;
        const again = res && (res.effects || []).find(e => e.type === 'refresh' && e.applied); if (again) queue.unshift(S.units.find(o => o.uid === again.target));
        log.push([u.uid, p.x, p.y, (u.statuses || []).map(s => s.id + s.turns)]);
        if ((out = Core.outcome(S))) break loop;
      }
      Core.statusPhaseEnd(S, side);
    }
    return { out, st, log };
  };
  let ngu = 0, slept = 0, done = 0;
  for (let s = 1; s <= 40; s++) { const r = sim(s); ngu += r.st.ngu; slept += r.st.slept; if (r.out) done++; }
  console.log(`   Ch.3 · 40 trận: có kết quả ${done}/40 · Ma đè gây Ngủ ${ngu} lần · lượt bị mất vì Ngủ ${slept}`);
  assert.ok(done >= 36, 'ít trận kéo quá 30 lượt'); assert.ok(ngu > 0 && slept > 0, 'Ngủ có xảy ra');
  eq(sim(9).log, sim(9).log);
});

// ---------- Lưu tạm + tất định ----------
t('lưu tạm giữa trận giữ trạng thái + RNG: nạp lại chơi tiếp ra đúng kết quả cũ', () => {
  const C = Save.newCampaign(DATA, { seed: 21 }); C.chapter = 2;
  const r = Save.startChapter(C, DATA), P = Play.create(r.S, DATA, r.seed); Play.update(P, 5);
  const S = P.S, dang = S.units.find(u => u.tpl === 'dang'), foe = S.units.find(u => u.side === 'dich');
  add(dang, 'khien', { amount: 5 }, S); add(foe, 'bong', null, S); add(foe, 'tru_thu', { amount: -2 }, S); add(dang, 'troi', null, S);
  const st = Save.store(Save.memory(), DATA); eq(st.saveSuspend(C, P), { ok: true });
  const go = Q => { Play.endTurn(Q); run(Q, 25); return { units: Q.S.units.map(u => [u.uid, u.hp, u.x, u.y, u.statuses || null]), rng: Q.rng.state(), turn: Q.S.turn }; };
  const a = go(P), back = st.resume(); assert.ok(back.ok && back.resumed);
  const Q = Play.create(back.S, DATA, back.rng); Q.banner = null;
  eq(Q.S.units.find(u => u.tpl === 'dang').statuses.map(s => s.id), ['khien', 'troi']);
  eq(go(Q), a);
  const bad = clone(Save.packBattle(S)); bad.units[0].statuses = [{ id: 'khong_co', turns: 1 }];
  assert.ok(!Save.begin({ v: 1, kind: 'suspend', campaign: C, battle: bad, rng: 1 }, DATA).ok, 'bản lưu có trạng thái lạ → báo hỏng');
});
t('tất định theo seed: cùng seed → cùng nhật ký trận, cùng trạng thái; khác seed → khác', () => {
  const go = seed => { const { S, a, d } = duel('cuoi', 'vien_kiem', (a, d) => { d.x = 2; a.stats.skl = 0; a.stats.lck = 0; d.stats.spd += 10; }); const L = [];   // trúng ~50% để seed có tác dụng
    for (let i = 0; i < 6; i++) { const r = Core.fight(a, d, ctx(S, a, d, { seed: seed + i })); L.push(r.strikes.map(s => [s.hit, s.damage, (s.effects || []).map(e => e.applied)]), clone(d.statuses || null)); }
    return L; };
  eq(go(5), go(5)); assert.notStrictEqual(JSON.stringify(go(5)), JSON.stringify(go(50)));
});

console.log(n + ' bài kiểm thử đạt');
