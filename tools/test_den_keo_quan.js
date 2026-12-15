// Kiểm thử Đèn kéo quân + Dầu Đa Thần + P6 (chốt 15/12/2026) không cần trình duyệt: node tools/test_den_keo_quan.js
// Bản chụp đầu lượt (TuLuu.snap), lùi lượt giữ RNG, tiêu / nhận / mượn dầu, lý do chưa lùi được.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, TuLuu } = vm.runInNewContext(['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js', '89-tuluu.js'].map(src).join('\n') + '\n({ Core, Play, Save, TuLuu })', {});
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), maps: {} };
// Chiến dịch thử 2 chương trên map thử (chapters.json thật bắt đầu từ Ch.1, kiểm ở test_chapter.js).
DATA.chapters = { chapters: [{ id: 'thu', map: 'thu', win: 'rout' }, { id: 'hanhvi', map: 'hanhvi', win: 'rout' }] };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const clone = o => JSON.parse(JSON.stringify(o));
const ta = S => S.units.filter(u => u.side === 'ta');
const byTpl = (S, id) => S.units.find(u => u.tpl === id);

// ---------- Chạy trận không đồ họa ----------
// Quân ta do AI chơi (Core.planTurn + Core.aiAct, dùng P.rng như Play); địch/NPC chạy qua chính Play.update.
// Nhật ký: mọi trận đánh (đòn, kết quả), growth, vị trí/HP cuối mỗi lượt.
function pump(P, log) {
  let last = null, g = 0;
  while ((Play.busy(P) && !P.over) && g++ < 1e5) {
    if (P.levelUp) Play.dismissLevel(P);
    Play.update(P, .05);
    if (P.battle && P.battle !== last) { last = P.battle; log.push(['tran', P.battle.a.uid, P.battle.d.uid, P.battle.res.strikes, P.battle.res.outcome, P.battle.growth]); }
    if (P.S.phase === 'ta' && P.mode === 'cho' && !P.banner && !P.battle && !P.levelUp && !P.anim) break;
  }
}
function playerTurn(P, log) {
  const S = P.S;
  for (const u of ta(S)) {
    if (u.hp <= 0 || u.done || P.over) continue;
    const plan = Core.planTurn(S, u, DATA), [x, y] = plan.path[plan.path.length - 1];
    u.x = x; u.y = y; u.done = true;
    if (plan.action) { const r = Core.aiAct(S, u, plan.action, DATA, { rng: P.rng, mode: S.mode }); log.push(['ta', u.uid, x, y, r.ok, r.combat && r.combat.strikes, r.combat && r.combat.outcome, r.growth]); }
    else log.push(['ta', u.uid, x, y]);
    if (S.units.some(o => o.hp <= 0 && Core.isLord(o) && o.side === 'ta')) { P.over = { win: false }; return; }
  }
  if (!Play.checkWin(P)) Play.endTurn(P);
}
function runTurns(P, k) {
  const log = [];
  pump(P, log);
  for (let i = 0; i < k && !P.over; i++) {
    playerTurn(P, log); pump(P, log);
    log.push(['luot', P.S.turn, P.S.units.map(u => [u.uid, u.x, u.y, u.hp, u.lv, u.exp])]);
  }
  return log;
}
const fresh = (seed) => { const C = Save.newCampaign(DATA, { seed: seed || 7 }); const r = Save.startChapter(C, DATA); return { C, S: r.S, P: Play.create(r.S, DATA, r.seed) }; };
const state = P => JSON.stringify([P.S.turn, P.S.phase, P.S.units.map(u => [u.uid, u.x, u.y, u.hp, u.exp, u.lv, u.done]), P.rng.state()]);

t('Dầu Đa Thần: chưa có đèn thì 0; hết Ch.1 Cuội đưa đèn + 1 giọt (một lần); trần 3', () => {
  const D = clone(DATA); D.chapters.chapters[0].id = Save.LANTERN_CH;
  const C = Save.newCampaign(D, { seed: 3 }); C.oil = 2; assert.strictEqual(Save.oilOf(C), 0, 'chưa có đèn');
  const r = Save.startChapter(C, D), N = Save.finishChapter(C, r.S, D);
  eq([N.lantern, Save.oilOf(N)], [true, 3]);
  const N2 = Save.finishChapter(Object.assign(clone(N), { chapter: 0, oil: 1 }), r.S, D); assert.strictEqual(Save.oilOf(N2), 1, 'không đưa lần hai');
  eq(Save.addOil(N, 2), { C: Object.assign(clone(N), { oil: 3 }), gain: 0 }); eq(Save.spendOil(Object.assign(clone(N), { oil: 0 })), null);
  assert.strictEqual(Save.oilOf(Save.spendOil(N)), 2);
});
t('thua liền 2 lần một chương thì Cuội cho mượn 1 giọt (chỉ khi đã có đèn), đổi chương thì đếm lại; thắng xoá đếm', () => {
  let C = Object.assign(Save.newCampaign(DATA), { lantern: true, oil: 0 }), r;
  r = Save.noteLoss(C, 'ch3'); eq([r.lent, r.C.losses.n], [0, 1]);
  r = Save.noteLoss(r.C, 'ch4'); eq([r.lent, r.C.losses], [0, { ch: 'ch4', n: 1 }], 'đổi chương');
  r = Save.noteLoss(r.C, 'ch4'); eq([r.lent, Save.oilOf(r.C), r.C.losses.n], [1, 1, 0]);
  r = Save.noteLoss(Save.noteLoss(Save.newCampaign(DATA), 'ch2').C, 'ch2'); eq([r.lent, Save.oilOf(r.C)], [0, 0], 'chưa có đèn');
  r = Save.noteLoss(Save.noteLoss(Object.assign(clone(C), { oil: 3 }), 'ch2').C, 'ch2'); eq([r.lent, Save.oilOf(r.C)], [0, 3], 'đầy thì không thêm');
  const { S } = fresh(); const W = Save.finishChapter(Object.assign(Save.newCampaign(DATA), { losses: { ch: 'thu', n: 1 } }), S, DATA); assert.ok(!W.losses);
  assert.strictEqual(Save.store(Save.memory(), DATA).saveChapter(Object.assign(clone(C), { oil: 4 })).ok, true);
});
t('bản lưu kiểm lantern / oil / losses; bản chụp đầu lượt đọc lại được', () => {
  const st = Save.store(Save.memory(), DATA), { C, P } = fresh(5); pump(P, []);
  for (const bad of [{ lantern: 1 }, { oil: 4 }, { oil: -1 }, { losses: { ch: 2, n: 0 } }]) { st.saveChapter(Object.assign(clone(C), bad)); assert.strictEqual(st.load('chapter').ok, false, JSON.stringify(bad)); }
  st.saveTurn(C, P, 'thu'); const r = st.load('turn'); assert.ok(r.ok); eq([r.data.kind, r.data.key], ['turn', Save.turnKey('thu', P.S)]);
  st.saveRaw('turn', Object.assign(clone(r.data), { key: undefined })); assert.strictEqual(st.load('turn').ok, false, 'thiếu khoá');
});
t('lùi lượt: nạp bản chụp, làm lại đúng nước cũ thì ra đúng kết quả cũ (giữ RNG), kể cả qua lượt địch', () => {
  for (const seed of [3, 9, 21]) {
    const { C, P } = fresh(seed), store = Save.store(Save.memory(), DATA); store.saveChapter(C);
    const G = { campaign: C, store, play: P, chapter: { id: 'thu' } }; pump(P, []);
    runTurns(P, 1); assert.ok(TuLuu.turnStart(G, Play).ok); const env = G.turnEnv; assert.ok(env && env.key === Save.turnKey('thu', P.S));
    const before = state(P), a = runTurns(P, 2), after = state(P);
    store.saveRaw('suspend', Save.rewindEnv(env, Object.assign(clone(C), { lantern: true, oil: 1 })));
    const r = store.resume(); assert.ok(r.ok && r.resumed); eq(r.C.oil, 1, 'chiến dịch mới đi kèm');
    const Q = Play.create(r.S, DATA, r.rng); pump(Q, []); assert.strictEqual(state(Q), before, 'về đúng đầu lượt');
    const b = runTurns(Q, 2); eq(b, a, 'cùng diễn biến'); assert.strictEqual(state(Q), after);
  }
});
t('lý do chưa lùi được: chưa có đèn · đang bận · không có / sai bản chụp · cảnh phim · chưa đi quân · hết dầu', () => {
  const { C, P } = fresh(4); pump(P, []); const store = Save.store(Save.memory(), DATA);
  const G = { campaign: C, store, play: P, chapter: { id: 'thu' } }; TuLuu.turnStart(G, Play); const E = G.turnEnv;
  const L = o => Object.assign(clone(C), { lantern: true, oil: 1 }, o || {}), why = (c, env) => Save.rewindWhy(c, P, env, 'thu');
  assert.strictEqual(why(C, E), 'lantern');
  assert.strictEqual(why(L(), null), 'none'); assert.strictEqual(why(L(), Object.assign(clone(E), { key: 'thu:0:99' })), 'none');
  assert.strictEqual(why(L(), E), 'fresh');
  const u = P.S.units.find(o => o.side === 'ta'); u.done = true;
  assert.strictEqual(why(L(), E), null); assert.strictEqual(why(L({ oil: 0 }), E), 'oil');
  assert.strictEqual(why(L(), Object.assign(clone(E), { scene: true })), 'scene');
  P.S.trial = {}; assert.strictEqual(why(L(), E), 'lantern', 'màn thử không có đèn'); delete P.S.trial;
  P.S.phase = 'dich'; assert.strictEqual(why(L(), E), 'busy'); P.S.phase = 'ta';
  P.over = { win: false }; assert.strictEqual(why(L(), E), 'busy', 'đã thua: dùng P6');
});
t('bản chụp: chỉ giữ bản cũ ngay sau khi nạp lưu tạm và đúng lượt; trận mới luôn chụp lại; cảnh phim đánh dấu đúng lượt', () => {
  const { C, P } = fresh(6); pump(P, []); const store = Save.store(Save.memory(), DATA);
  const old = Object.assign(Save.envTurn(C, P, 'thu', 1), { marker: 1 }); store.saveRaw('turn', old);
  let G = { campaign: C, store, play: P, chapter: { id: 'thu' } }; TuLuu.turnStart(G, Play); assert.ok(!G.turnEnv.marker, 'trận mới: chụp lại');
  store.saveRaw('turn', old); G = { campaign: C, store, play: P, chapter: { id: 'thu' }, title_resumed: true }; TuLuu.turnStart(G, Play); assert.strictEqual(G.turnEnv.marker, 1, 'vừa nạp: giữ');
  G.cs = {}; TuLuu.markScene(G); assert.ok(G.turnEnv.scene && store.load('turn').data.scene, 'đánh dấu và ghi lại');
  P.S.trial = {}; G.autoKey = null; TuLuu.snap(G); assert.strictEqual(G.turnEnv, null, 'màn thử không chụp'); delete P.S.trial;
});
console.log(n + ' bài kiểm thử đạt');
