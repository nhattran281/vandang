// Kiểm thử cơ chế quái Ch.1–3 (tuần 8 mục 3, GDD 8) không cần trình duyệt: node tools/test_quai.js
// Ma trành tiếp sức Hùm tinh (u.aura, effStats, dự báo, hạ trành thì yếu đi) · Ma da kéo quân đứng mép nước xuống ô nước (mọi trường hợp biên,
// cả khi phản đòn, Ướt / noStatus / nhãn Thủy) · Ma da ẩn dưới nước (lặn, không nhắm được ở Play / kỹ năng / AI, nổi lên khi đánh, Soi làm lộ)
// · Ma đè gây Ngủ 2 lượt (khung trạng thái) · AI hai phe biết cơ chế (tránh mép nước, Ma da ưu tiên kéo, ưu tiên hạ trành, Ma đè ưu tiên gây Ngủ,
// Soi lộ quân ẩn) · Play: nhịp kéo trong trận, nhãn nổi · lưu tạm · tất định.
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
const mk = (terrain, rules, height) => { const S = Core.loadMap({ id: 'tmp', terrain, height: height || terrain.map(r => '0'.repeat(r.length)) }, DATA); S.rules = rules || {}; return S; };
const put = (S, tpl, side, x, y) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.length + 1); S.units.push(u); return u; };
const ids = u => (u.statuses || []).map(s => s.id);
const ctxOf = (S, a, d, seed, extra) => Object.assign({ distance: Math.abs(a.x - d.x) + Math.abs(a.y - d.y), atkTerrain: Core.terrainOf(S, a.x, a.y, DATA), defTerrain: Core.terrainOf(S, d.x, d.y, DATA), seed, data: DATA, S, phase: S.phase, noStatus: !!(S.rules && S.rules.noStatus) }, extra);
// Ma da đánh (hoặc bị đánh) tới khi có ít nhất 1 đòn của Ma da trúng mà mục tiêu còn sống. Trả về kết quả trận. Máu cao để không ai ngã.
function fightUntilHit(build, who) {
  for (let seed = 1; seed < 400; seed++) {
    const W = build(); W.md.hp = W.md.stats.hp = 99; W.v.hp = W.v.stats.hp = 99;
    const [a, d] = who === 'counter' ? [W.v, W.md] : [W.md, W.v];
    const res = Core.fight(a, d, ctxOf(W.S, a, d, seed));
    if (res.strikes.some(s => s.from === W.md.uid && s.hit)) return Object.assign(W, { res, seed });
  }
  throw new Error('không tìm được seed Ma da trúng');
}

// ---------- Dữ liệu ----------
t('units.json: mọi trait live; Ma da kéo 1 ô + Ướt 2 lượt; validate bắt lỗi dist / water; chữ vi/en đủ', () => {
  const TT = DATA.units.traitTypes; for (const k in TT) if (k !== '_doc') assert.strictEqual(TT[k].live, true, k);
  const k = DATA.units.templates.ma_da.traits[0]; eq([k.type, k.dist, k.water, k.waterTurns], ['keo_nuoc', 1, 'uot', 2]);
  eq(Core.validateUnits(DATA), []);
  const D = clone(DATA); D.units.templates.ma_da.traits[0].dist = 2; D.units.templates.ma_da.traits[0].water = 'khong_co';
  assert.strictEqual(Core.validateUnits(D).length, 2);
  for (const L of ['vi', 'en']) for (const key of ['status.pull', 'status.dive', 'status.surface', 'info.aura', 'info.hidden', 'fx.pull', 'fx.aura']) assert.ok(I18N[L][key], L + ' ' + key);
  for (const w of ['pull', 'keo', 'tiepSuc', 'sleep', 'reveal']) assert.ok(DATA.ai.weights[w] > 0, w);
});

// ---------- Ma trành tiếp sức Hùm tinh ----------
t('Tiếp sức: mỗi trành còn sống +2 Sức +2 Tốc cho Hùm tinh cùng phe (u.aura, effStats, dự báo); trành ngã / khác phe thì không', () => {
  const S = mk(['......']), h = put(S, 'hum_tinh', 'dich', 0, 0), a = put(S, 'ma_tranh', 'dich', 1, 0), b = put(S, 'ma_tranh', 'dich', 2, 0), x = put(S, 'ma_tranh', 'ta', 5, 0);
  const v = put(S, 'tran', 'ta', 0, 1 - 1 + 0); v.x = 3; v.y = 0;
  Core.refreshAuras(S);
  eq(h.aura, { n: 2, stats: { str: 4, spd: 4 } }); assert.ok(!a.aura && !x.aura);
  const s0 = h.stats, e = Core.effStats(h); eq([e.str - s0.str, e.spd - s0.spd, e.def - s0.def], [4, 4, 0]); assert.strictEqual(h.stats.str, s0.str, 'chỉ số gốc không đổi');
  const fc4 = Core.forecast(h, v, { distance: 1 }).attacker;
  b.hp = 0; Core.refreshAuras(S); eq(h.aura, { n: 1, stats: { str: 2, spd: 2 } });
  const fc2 = Core.forecast(h, v, { distance: 1 }).attacker;
  assert.ok(fc4.atk === fc2.atk + 2 && fc4.as === fc2.as + 2, 'dự báo dùng chỉ số đã tiếp sức');
  a.hp = 0; Core.refreshAuras(S); assert.ok(!h.aura, 'hết trành thì hết tiếp sức');
  eq(Core.effStats(h), h.stats);
});
t('Tiếp sức: Ch.3 đầu chương Hùm tinh +8/+8 (4 trành); hạ trành bằng trận có S → tính lại ngay; lưu tạm giữ aura', () => {
  const C = Save.newCampaign(DATA, { seed: 3 }); C.chapter = 2; const S = Save.startChapter(C, DATA).S;
  const h = S.units.find(u => u.tpl === 'hum_tinh'), tr = S.units.filter(u => u.tpl === 'ma_tranh');
  eq([tr.length, h.aura], [4, { n: 4, stats: { str: 8, spd: 8 } }]);
  const d = S.units.find(u => u.tpl === 'tran'), q = tr[0]; q.hp = 1; d.x = q.x; d.y = q.y + 1; if (Core.unitAt(S, d.x, d.y) !== d) d.y = q.y - 1;
  let res = null; for (let seed = 1; seed < 99 && !(res && res.outcome); seed++) { q.hp = 1; res = Core.fight(d, q, ctxOf(S, d, q, seed)); }
  assert.ok(res.outcome && q.hp === 0); eq(h.aura, { n: 3, stats: { str: 6, spd: 6 } });
  const back = Save.unpackBattle(Save.packBattle(S)); eq(back.units.find(u => u.tpl === 'hum_tinh').aura, h.aura);
});

// ---------- Ma da kéo nước ----------
// y0: bờ, ô (1,0) nước nông; y1: nước sâu. v đứng (2,0); Ma da ở (2,1) (nước sâu W, kề v); ô nước nông kề v là (1,0).
const edge = (rows, opts) => () => {
  opts = opts || {};
  const S = mk(rows || ['.~..', '.WWW', '.WWW'], opts.rules, opts.height); S.phase = opts.phase || 'dich';
  const md = put(S, 'ma_da', 'dich', 2, 1), v = put(S, opts.tpl || 'tran', 'ta', 2, 0);
  if (opts.setup) opts.setup(S, md, v);
  Core.monsterInit(S, DATA);   // Ma da lặn (ô nước sâu)
  return { S, md, v };
};
t('Kéo: Ma da đánh trúng quân đứng mép nước → kéo xuống ô nước nông kề + Ướt 2 lượt; dự báo (pullPreview) khớp', () => {
  const W0 = edge()(); const pv = Core.pullPreview(W0.S, W0.md, W0.v, DATA); eq([pv.from, pv.to, pv.wet], [[2, 0], [1, 0], true]);
  const W = fightUntilHit(edge());
  eq([W.v.x, W.v.y], [1, 0]); eq([W.res.pull.uid, W.res.pull.by, W.res.pull.from, W.res.pull.to], [W.v.uid, W.md.uid, [2, 0], [1, 0]]);
  assert.ok(ids(W.v).includes('uot')); eq(W.res.pull.statuses.map(e => [e.id, e.kind]), [['uot', 'on']]);
  assert.strictEqual(W.md.sub, undefined, 'Ma da đánh → nổi lên'); assert.strictEqual(W.res.surfaced, W.md.uid);
});
t('Kéo cả khi phản đòn: quân ta đánh Ma da từ bờ, Ma da phản đòn trúng → bị kéo', () => {
  const W = fightUntilHit(edge(null, { phase: 'ta' }), 'counter');
  eq([W.v.x, W.v.y], [1, 0]); assert.strictEqual(W.res.pull.by, W.md.uid); assert.ok(!W.res.surfaced, 'bị đánh không phải tự nổi');
});
t('Không kéo: trượt hết, Ma da ngã, mục tiêu ngã, quân bay, bị Trói, đã đứng dưới nước, chỉ có nước sâu, ô nước có quân / rương / cháy / cao hơn', () => {
  const none = (build, msg) => { const W = build(); W.md.hp = W.md.stats.hp = 99; W.v.hp = W.v.stats.hp = 99; assert.strictEqual(Core.pullPreview(W.S, W.md, W.v, DATA), null, msg); };
  none(edge(null, { tpl: 'tran', setup: (S, md, v) => { v.moveType = 'bay'; } }), 'quân bay');
  none(edge(null, { setup: (S, md, v) => Core.applyStatus(v, { id: 'troi' }, DATA, {}) }), 'Trói');
  none(edge(null, { setup: (S, md, v) => { v.x = 1; } }), 'đã ở dưới nước');
  none(edge(['.W..', '.WWW', '.WWW']), 'chỉ có nước sâu (quân bộ không đứng được)');
  none(edge(null, { setup: S => put(S, 'linh', 'ta', 1, 0) }), 'ô nước có quân');
  none(edge(null, { setup: S => S.chests.push({ x: 1, y: 0, item: 'x', open: false }) }), 'ô nước có rương');
  none(edge(null, { setup: S => { S.fires = [{ x: 1, y: 0, until: 9 }]; } }), 'ô nước đang cháy');
  none(edge(null, { height: ['0100', '0000', '0000'] }), 'ô nước cao hơn');
  // trượt hết: không kéo
  for (let seed = 1; seed < 300; seed++) {
    const W = edge()(); W.md.hp = W.md.stats.hp = 99; W.v.hp = W.v.stats.hp = 99;
    const r = Core.fight(W.md, W.v, ctxOf(W.S, W.md, W.v, seed));
    if (!r.strikes.some(s => s.from === W.md.uid && s.hit)) { assert.ok(!r.pull); eq([W.v.x, W.v.y], [2, 0]); break; }
  }
  // Ma da ngã trong trận (phản đòn của mục tiêu) → không kéo
  for (let seed = 1; seed < 300; seed++) {
    const W = edge()(); W.md.hp = 1; W.v.hp = W.v.stats.hp = 99;
    const r = Core.fight(W.md, W.v, ctxOf(W.S, W.md, W.v, seed));
    if (r.outcome && r.outcome.uid === W.md.uid && r.strikes.some(s => s.from === W.md.uid && s.hit)) { assert.ok(!r.pull); break; }
  }
  // mục tiêu ngã → không kéo
  for (let seed = 1; seed < 300; seed++) {
    const W = edge()(); W.md.hp = W.md.stats.hp = 99; W.v.hp = 1;
    const r = Core.fight(W.md, W.v, ctxOf(W.S, W.md, W.v, seed));
    if (r.outcome) { assert.ok(!r.pull); break; }
  }
});
t('Kéo: nhiều ô nước → ô gần Ma da nhất; noStatus (Ch.2) vẫn kéo nhưng không Ướt; nhãn Thủy không Ướt; không có S thì không kéo', () => {
  // v (1,0): ô nước nông (0,0)? không — dựng: y0 '~.~W', Ma da (3,0) → hai ô (0,0) và (2,0), (2,0) gần hơn.
  const S = mk(['~.~W', '....']); const md = put(S, 'ma_da', 'dich', 3, 0), v = put(S, 'tran', 'ta', 1, 0);
  eq(Core.pullPreview(S, md, v, DATA).to, [2, 0]);
  eq(Core.pullPreview(S, md, v, DATA, [0, 1]).to, [0, 0], 'AI đứng thử ô khác → tính từ ô đó');
  const W = fightUntilHit(edge(null, { rules: { noStatus: true } }));
  eq([W.v.x, W.v.y], [1, 0]); assert.ok(!ids(W.v).includes('uot')); eq(W.res.pull.statuses.map(e => e.kind), ['blocked']);
  const W2 = fightUntilHit(edge(null, { setup: (S, md, v) => v.tags.push('Thuy') }));
  eq([W2.v.x, W2.v.y], [1, 0]); assert.ok(!ids(W2.v).includes('uot'));
  const W3 = edge()(); W3.md.hp = 99; W3.v.hp = 99;
  for (let seed = 1; seed < 50; seed++) { const r = Core.fight(W3.md, W3.v, Object.assign(ctxOf(W3.S, W3.md, W3.v, seed), { S: null })); assert.ok(!r.pull); }
  eq([W3.v.x, W3.v.y], [2, 0]);
});

// ---------- Ma da ẩn dưới nước ----------
const hide = () => {
  const S = mk(['......', '.~WW..', '......']); S.phase = 'ta';
  const md = put(S, 'ma_da', 'dich', 2, 1), d = put(S, 'dang', 'ta', 2, 0), k = put(S, 'tran', 'ta', 2, 2);
  Core.monsterInit(S, DATA);
  return { S, md, d, k };
};
t('Ẩn: Ma da đứng ô nước lặn lúc dựng map (Ch.2: cả 3 con); không nhắm được (Play, kỹ năng, AI); vẫn chiếm ô', () => {
  const C = Save.newCampaign(DATA, { seed: 2 }); C.chapter = 1; const S2 = Save.startChapter(C, DATA).S;
  eq(S2.units.filter(u => u.tpl === 'ma_da').map(u => [!!u.sub, Core.isHidden(S2, u)]), [[true, true], [true, true], [true, true]]);
  const { S, md, d, k } = hide();
  assert.ok(Core.isHidden(S, md));
  assert.ok(!Play.targetsOf(S, k).includes(md), 'Play: không có trong danh sách mục tiêu');
  assert.ok(!Core.skillTargets(S, d, 'hoa', DATA).some(q => q.unit === md), 'kỹ năng: không nhắm được');
  assert.ok(!Core.skillTargets(S, d, 'tran', DATA).some(q => q.unit === md));
  const p = Core.planTurn(S, k, DATA); assert.ok(!p.action || p.action.target !== md.uid, 'AI không nhắm');
  assert.ok(!Core.reachable(S, k, DATA).stops.includes(md.y * S.w + md.x), 'vẫn chiếm ô');
  const P = Play.create(S, DATA, 3); Play.update(P, 5); Play.select(P, k); assert.ok(!Play.targetsOf(S, k).length);
});
t('Ẩn: Ma da đánh → nổi lên (nhắm được tới đầu lượt phe nó), lặn lại ở đầu lượt địch; Soi làm lộ trong vùng sáng', () => {
  const { S, md, d, k } = hide(); S.phase = 'dich';
  Core.fight(md, k, ctxOf(S, md, k, 5)); assert.ok(!md.sub && !Core.isHidden(S, md));
  S.phase = 'ta'; Core.envPhaseStart(S, 'ta', DATA); assert.ok(!Core.isHidden(S, md), 'lượt ta: vẫn nổi');
  assert.ok(Play.targetsOf(S, k).includes(md), 'nổi → quân kề bên nhắm được');
  assert.ok(Core.skillTargets(S, d, 'hoa', DATA).some(q => q.unit === md), 'nổi → Hỏa nhắm được');
  S.phase = 'dich'; const ev = Core.envPhaseStart(S, 'dich', DATA); assert.ok(md.sub && Core.isHidden(S, md)); eq(ev.filter(e => e.kind === 'dive').map(e => e.uid), [md.uid]);
  // Soi: ô Ma da trong vùng sáng → lộ (không cần nổi)
  S.phase = 'ta'; d.x = 0; d.y = 0; const r = Core.useSkill(S, d, 'soi', 1, 0, DATA, { seed: 1 }); assert.ok(r.ok, r.error);
  assert.ok(md.sub && !Core.isHidden(S, md), 'được soi → lộ'); assert.ok(Core.skillTargets(S, Object.assign(d, { x: 2, y: 0 }), 'hoa', DATA).some(q => q.unit === md));
  S.lights = []; assert.ok(Core.isHidden(S, md), 'hết sáng → ẩn lại');
});
t('Ẩn: Play — lượt địch Ma da lặn (nhãn "Lặn"), đánh xong nổi (nhãn "Nổi lên"); quân ta không chọn được Ma da đang lặn', () => {
  const S = mk(['......', '.~WW..', '......']); const k = put(S, 'vien_kiem', 'ta', 1, 0), md = put(S, 'ma_da', 'dich', 2, 1); k.hp = 4;
  md.ai = { type: 'lao_vao' }; Core.monsterInit(S, DATA); md.sub = false;   // giả sử vừa nổi ở lượt trước
  const P = Play.create(S, DATA, 9); Play.update(P, 5); Play.endTurn(P);
  const seen = new Set(); let surfaced = false;
  for (let i = 0; i < 2000 && S.phase !== 'ta'; i++) { if (P.levelUp) Play.dismissLevel(P); Play.update(P, 1 / 30); for (const e of P.sfx) seen.add(e.kind); if (P.lastAct && P.lastAct.combat && P.lastAct.combat.surfaced) surfaced = true; }
  assert.ok(seen.has('dive'), 'nhãn lặn'); assert.ok(surfaced && seen.has('surface'), 'nhãn nổi lên');
});

// ---------- Ma đè gây Ngủ (khung trạng thái, mục 1) ----------
t('Ma đè: trúng mà còn sống → Ngủ 2 lượt (cả khi phản đòn); noStatus chặn; Ngủ mất lượt + không phản đòn', () => {
  const S = mk(['....']); S.phase = 'dich'; const m = put(S, 'ma_de', 'dich', 0, 0), v = put(S, 'tran', 'ta', 1, 0); v.hp = v.stats.hp = 99;
  let ok = false;
  for (let seed = 1; seed < 200 && !ok; seed++) { delete v.statuses; const r = Core.fight(m, v, ctxOf(S, m, v, seed)); if (r.strikes.some(s => s.from === m.uid && s.hit)) { ok = true; eq(ids(v), ['ngu']); assert.strictEqual(Core.getStatus(v, 'ngu').turns, 2); } }
  assert.ok(ok);
  assert.ok(Core.forecast(m, v, { distance: 1 }).defender.canCounter === false, 'Ngủ không phản đòn');
  Core.statusPhaseStart(S, 'ta'); assert.ok(v.done, 'mất lượt');
  const S2 = mk(['....'], { noStatus: true }); S2.phase = 'dich'; const m2 = put(S2, 'ma_de', 'dich', 0, 0), v2 = put(S2, 'tran', 'ta', 1, 0); v2.hp = v2.stats.hp = 99;
  for (let seed = 1; seed < 60; seed++) Core.fight(m2, v2, ctxOf(S2, m2, v2, seed));
  eq(ids(v2), []);
});

// ---------- AI hai phe ----------
t('AI phe ta tránh đứng mép nước khi có Ma da (pull); không có Ma da / pull = 0 thì không né', () => {
  // y0 bờ; y1 '~WWW~': ô (0,0) kéo được xuống (0,1) nông, ô (1,0) chỉ kề nước sâu → không kéo được. Vùng đích = {(0,0),(1,0)}.
  const run = (withMd, data) => {
    const S = mk(['.....', '~WWW~']); S.phase = 'ta'; S.goal = { win: [{ type: 'area', tiles: [[0, 0], [1, 0]] }], lose: [] };
    const k = put(S, 'tran', 'ta', 0, 0); k.ai = { type: 'toi_dich' };
    if (withMd) { put(S, 'ma_da', 'dich', 2, 1); Core.monsterInit(S, DATA); }
    return Core.planTurn(S, k, data || DATA);
  };
  const D0 = clone(DATA); D0.ai.weights.pull = 0;
  eq([run(true).x, run(true).y], [1, 0], 'có Ma da: rời mép nước'); eq([run(false).x, run(false).y], [0, 0]); eq([run(true, D0).x, run(true, D0).y], [0, 0]);
});
t('AI Ma da: thưởng kéo được mục tiêu (parts.monster); keo = 0 hoặc mục tiêu không kéo được thì 0', () => {
  const plan = (rows, data) => { const S = mk(rows); S.phase = 'dich'; const md = put(S, 'ma_da', 'dich', 2, 1), v = put(S, 'vien_kiem', 'ta', 2, 0); md.ai = { type: 'lao_vao' }; md.sub = false; return Core.planTurn(S, md, data || DATA); };
  const D0 = clone(DATA); D0.ai.weights.keo = 0;
  const a = plan(['.~..', '.WWW', '.WWW']), b = plan(['.~..', '.WWW', '.WWW'], D0), c = plan(['.W..', '.WWW', '.WWW']);
  const mon = p => p.action ? p.action.parts.monster : 0;
  assert.strictEqual(a.action.type, 'attack'); assert.ok(mon(a) > 0); eq([mon(b), mon(c)], [0, 0]);
  assert.ok(!b.action || a.action.score > b.action.score, 'có thưởng kéo thì điểm cao hơn (keo = 0: có thể không đánh)');
});
t('AI phe ta ưu tiên hạ trành khi Hùm tinh còn sống (tiepSuc); Hùm tinh ngã thì không thưởng', () => {
  const mkS = humAlive => { const S = mk(['.....']); S.phase = 'ta'; const k = put(S, 'tran', 'ta', 0, 0), q = put(S, 'ma_tranh', 'dich', 1, 0), h = put(S, 'hum_tinh', 'dich', 4, 0); q.hp = 2; if (!humAlive) h.hp = 0; Core.refreshAuras(S); q.ai = { type: 'giu_vi_tri', radius: 0 }; return { S, k, q }; };
  const A = mkS(true), B = mkS(false), pa = Core.planTurn(A.S, A.k, DATA), pb = Core.planTurn(B.S, B.k, DATA);
  assert.strictEqual(pa.action.target, A.q.uid); assert.ok(pa.action.parts.monster > 0); assert.strictEqual(pb.action.parts.monster, 0);
});
t('AI Ma đè thưởng gây Ngủ (sleep); mục tiêu đang ngủ / noStatus thì 0', () => {
  const plan = (rules, asleep) => { const S = mk(['...'], rules); S.phase = 'dich'; const m = put(S, 'ma_de', 'dich', 0, 0), v = put(S, 'linh', 'ta', 1, 0); v.hp = v.stats.hp = 60; v.inventory = []; v.weapon = null; m.ai = { type: 'lao_vao' };
    if (asleep) Core.applyStatus(v, { id: 'ngu' }, DATA, {}); return Core.planTurn(S, m, DATA); };
  const a = plan({}), b = plan({ noStatus: true }), c = plan({}, true);
  const mon = p => p.action ? p.action.parts.monster : 0; assert.ok(mon(a) > 0); eq([mon(b), mon(c)], [0, 0]);
});
t('AI Soi: thưởng reveal khi soi lộ Ma da đang ẩn; không có quân ẩn thì không Soi', () => {
  const plan = hidden => { const S = mk(['......', '.~WW..', '......']); S.phase = 'ta'; const d = put(S, 'dang', 'ta', 0, 0); d.inventory = []; d.weapon = null; d.stats.mov = 0;
    const md = put(S, 'ma_da', 'dich', 2, 1); Core.monsterInit(S, DATA); if (!hidden) md.sub = false; return Core.planTurn(S, d, DATA); };
  const a = plan(true), b = plan(false);
  eq([a.action && a.action.skill, a.action && a.action.target], ['soi', null]); assert.ok(!b.action || b.action.skill !== 'soi');
  // aiAct chạy được kỹ năng nhắm ô (target null)
  const S = mk(['......', '.~WW..', '......']); S.phase = 'ta'; const d = put(S, 'dang', 'ta', 0, 0); put(S, 'ma_da', 'dich', 2, 1); Core.monsterInit(S, DATA);
  const r = Core.aiAct(S, d, a.action, DATA, { seed: 1 }); assert.ok(r.ok, r.error); assert.ok(!Core.isHidden(S, S.units[1]));
});

// ---------- Play: nhịp kéo, nhãn ----------
t('Play: trận có kéo dài thêm PULL_TIME (beats.tPull), nhãn "Bị kéo" + Ướt; trận không kéo thì không', () => {
  const W = fightUntilHit(edge()); const B = Play.beats(W.res);
  assert.ok(B.tPull != null && Math.abs(B.dur - (B.tKO + Play.PULL_TIME + Play.TIMING.END_TIME + (W.res.outcome ? Play.TIMING.KO_TIME : 0))) < 1e-9);
  const plain = Object.assign({}, W.res); delete plain.pull; assert.strictEqual(Play.beats(plain).tPull, null); assert.ok(Play.beats(plain).dur < B.dur);
  // Play đầy đủ: Ma da (lao_vao, đã nổi) đánh quân ta đứng mép nước ở lượt địch → nhãn pull trong P.sfx, quân ta xuống nước.
  for (let seed = 1; seed < 200; seed++) {
    const S = mk(['.~..', '.WWW', '.WWW']); const v = put(S, 'tran', 'ta', 2, 0), md = put(S, 'ma_da', 'dich', 2, 1); v.hp = v.stats.hp = 99; v.inventory = []; v.weapon = null; md.ai = { type: 'lao_vao' };
    const P = Play.create(S, DATA, seed); Play.update(P, 5); Play.endTurn(P); const kinds = new Set();
    for (let i = 0; i < 3000 && S.phase !== 'ta'; i++) { if (P.levelUp) Play.dismissLevel(P); Play.update(P, 1 / 30); for (const e of P.sfx) kinds.add(e.kind); }
    if (P.lastAct && P.lastAct.combat && P.lastAct.combat.pull) { assert.ok(kinds.has('pull')); eq([v.x, v.y], [1, 0]); return; }
  }
  throw new Error('không có trận kéo nào trong 200 seed');
});

// ---------- Lưu tạm + tất định ----------
t('Lưu tạm giữ cờ lặn (sub) + tiếp sức; nạp lại vẫn ẩn', () => {
  const { S, md } = hide(); const back = Save.unpackBattle(Save.packBattle(S)), m2 = back.units.find(u => u.uid === md.uid);
  assert.ok(m2.sub && Core.isHidden(back, m2));
});
t('Tất định: cùng seed → cùng kết quả kéo; AI vs AI Ch.2/Ch.3 ngắn (10 trận) giữ tiếp sức khớp số trành sau mỗi hành động', () => {
  const r1 = fightUntilHit(edge()), r2 = fightUntilHit(edge()); eq([r1.seed, r1.res.strikes, r1.res.pull], [r2.seed, r2.res.strikes, r2.res.pull]);
  for (const chapter of [1, 2]) for (let seed = 1; seed <= 5; seed++) {
    const C = Save.newCampaign(DATA, { seed }); C.chapter = chapter; const r = Save.startChapter(C, DATA), S = r.S, rng = Core.rng(r.seed);
    for (const u of S.units) if (u.side === 'ta') u.ai = { type: 'toi_dich' };
    let out = null, pulls = 0;
    loop: for (S.turn = 1; S.turn <= 12; S.turn++) for (const side of ['ta', 'dich', 'npc']) {
      S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
      Core.envPhaseStart(S, side, DATA); Core.statusPhaseStart(S, side);
      for (const u of S.units.filter(o => o.side === side)) {
        if (u.hp <= 0 || u.done) continue;
        const p = Core.planTurn(S, u, DATA); u.x = p.x; u.y = p.y; u.done = true;
        if (p.action) {
          if (p.action.target != null) assert.ok(!Core.isHidden(S, S.units.find(o => o.uid === p.action.target)), 'AI nhắm quân ẩn');
          const res = Core.aiAct(S, u, p.action, DATA, { rng, mode: S.mode }); assert.ok(res.ok, res.error); if (res.combat && res.combat.pull) pulls++;
        }
        const h = S.units.find(o => o.tpl === 'hum_tinh'), alive = S.units.filter(o => o.tpl === 'ma_tranh' && o.hp > 0).length;
        if (h && h.hp > 0) assert.strictEqual(alive ? h.aura.n : 0, alive, 'tiếp sức khớp số trành');
        const pos = S.units.filter(o => o.hp > 0).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, 'chồng ô');
        if ((out = Core.outcome(S))) break loop;
      }
      Core.statusPhaseEnd(S, side);
    }
  }
});

console.log(n + ' bài kiểm thử đạt');
