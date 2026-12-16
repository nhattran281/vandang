// Kiểm quy tắc quanh điểm chụp đầu lượt, cả bốn Phép xưa và 14 cược.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const dataDir = path.join(root, 'data'), D = { maps: {} };
for (const f of fs.readdirSync(dataDir).filter(f => f.endsWith('.json'))) D[path.basename(f, '.json')] = JSON.parse(read('data/' + f));
for (const f of fs.readdirSync(path.join(dataDir, 'maps')).filter(f => f.endsWith('.json'))) {
  const map = JSON.parse(read('data/maps/' + f)); D.maps[map.id] = map;
}
const files = fs.readdirSync(path.join(root, 'src')).filter(f => /^(3[4-9]|89-tuluu).*\.js$/.test(f) && f !== '35-board.js');
const { Core, Play, Save, TuLuu } = vm.runInNewContext(files.sort().map(f => read('src/' + f)).join('\n') + '\n({ Core, Play, Save, TuLuu })');
const json = value => JSON.stringify(value);
const eq = (a, b) => assert.equal(json(a), json(b));
const chapter = n => {
  const C = { ...Save.newCampaign(D, { seed: 1 }), chapter: n - 1 };
  const { S, seed } = Save.startChapter(C, D);
  const P = Play.create(S, D, seed);
  P.banner = null;
  return { C, P, S };
};
const unit = (S, id) => S.units.find(u => u.tpl === id);
const advance = P => { for (let i = 0; Play.busy(P) && !P.over && i < 1000; i++) { if (P.levelUp) Play.dismissLevel(P); Play.update(P, .1); } };

for (let n = 1; n <= 8; n++) {
  const { C, P, S } = chapter(n), store = Save.store(Save.memory(), D), G = { campaign: C, store, play: P };
  assert.ok(TuLuu.turnStart(G, Play).ok);
  const before = Save.packBattle(S), state = P.rng.state(), first = P.rng();
  S.units[0].hp--; S.units[0].x++; S.fires = [{ x: 1, y: 2, until: 4 }]; S.towerCut = ['moc']; S.tiles[0].h++;
  if (S.chests.length) S.chests[0].open = true;
  if (S.tide) S.tide.level++;
  assert.ok(TuLuu.hidden(G, Play).ok);
  const live = store.resume();
  assert.equal(live.S.units[0].hp, S.units[0].hp);
  P.turnStart = live.turnStart;
  assert.equal(P.turnStart.rng, state);
  assert.equal(Save.restartTurn(C, P, true) === null, n === 1);
  if (n > 1) {
    const r = Save.restartTurn(C, P, true);
    eq(Save.packBattle(r.P.S), before);
    assert.equal(r.P.rng(), first);
    assert.equal(Save.banyanOil(r.C, D), 0);
    store.saveSuspend(r.C, r.P);
    assert.equal(Save.banyanOil(store.resume().C, D), 0);
    assert.equal(Save.restartTurn(r.C, P, true), null);
  }
  P.over = { win: false };
  P.S.phase = 'dich';
  const free = Save.restartTurn(C, P, false);
  eq(Save.packBattle(free.P.S), before);
  assert.equal(free.C, C);
  P.rewindBlocked = true;
  assert.equal(Save.restartTurn(C, P, false), null);
}
{
  const { C, P, S } = chapter(2), a = unit(S, 'dang'), d = S.units.find(u => u.side === 'dich');
  for (const u of S.units) if (u !== a && u !== d) u.done = true;
  S.rules.fog = false;
  a.x = 1; a.y = 1; d.x = 2; d.y = 1;
  P.turnStart = Save.turnSnapshot(P); P.lanternReady = true;
  const fight = Q => {
    const A = unit(Q.S, 'dang'), B = Q.S.units.find(u => u.uid === d.uid);
    Play.tap(Q, A.x, A.y); Play.tap(Q, A.x, A.y); advance(Q);
    assert.ok(Play.attack(Q)); Play.aim(Q, B); assert.ok(Play.confirm(Q));
    const log = Q.battle.res.strikes;
    advance(Q);
    assert.equal(Play.undo(Q), false);
    return log;
  };
  const log = fight(P);
  assert.equal(P.S.phase, 'ta');
  assert.equal(Play.endPrompt(P), true);
  const r = Save.restartTurn(C, P, true);
  const restored = Play.create(r.P.S, D, r.P.rng.state());
  restored.banner = null; restored.holdTurn = true;
  eq(fight(restored), log);
}
{
  const { P, S } = chapter(2), a = unit(S, 'dang');
  Play.tap(P, a.x, a.y); Play.tap(P, a.x, a.y); advance(P);
  assert.ok(Play.wait(P)); assert.equal(Play.undo(P), false);
  assert.ok(Play.endTurn(P)); assert.equal(Play.undo(P), false);
}
{
  const { C, S } = chapter(1), gift = Save.finishChapter(C, S, D);
  assert.equal(Save.hasLantern(C), false);
  assert.equal(Save.hasLantern(gift), true);
  assert.equal(Save.banyanOil(gift, D), 1);
  const n = chapter(2).S;
  const first = Save.chapterLoss({ ...gift, banyanOil: 0 }, n, D), second = Save.chapterLoss(first.C, n, D);
  assert.equal(first.loan, false); assert.equal(second.loan, true);
  assert.equal(Save.chapterLoss(second.C, n, D).loan, false);
}
{
  const { S } = chapter(3), a = unit(S, 'dang'), b = unit(S, 'hum_tinh'), ghosts = S.units.filter(u => u.tpl === 'ma_tranh');
  for (const g of ghosts.slice(0, 2)) {
    a.x = g.x; a.y = g.y + 1;
    assert.ok(Core.useSkill(S, a, 'soi', g.x, g.y, D).ok);
    assert.equal(g.hp, 0);
  }
  assert.equal(b.aura, undefined); assert.equal(b.yeuKhi, undefined);
  assert.ok(Core.hasStatus(b, 'hoang')); assert.ok(S.legend.solved);
}
{
  const { S } = chapter(5), a = unit(S, 'lam_thuy'), b = unit(S, 'ho_tinh');
  S.rules.fog = false;
  a.x = b.x; a.y = b.y + 1;
  assert.ok(Core.useSkill(S, a, 'trieu', b.x, b.y, D).ok);
  assert.ok(Core.hasStatus(b, 'uot'));
  const r = Core.useSkill(S, a, 'set_uot', b.x, b.y, D, { seed: 1 });
  assert.ok(r.ok && r.combat.strikes[0].hit);
  assert.equal(Core.getStatus(b, 'giam').turns, 2);
  assert.equal(Core.canMove(b), false); assert.ok(S.legend.solved);
}
{
  const { S } = chapter(6), b = unit(S, 'moc_tinh'), a = unit(S, 'dang');
  a.x = b.x; a.y = b.y + 1;
  S.roots = [[a.x, a.y], [a.x - 1, a.y], [a.x + 1, a.y]];
  assert.ok(Core.cutRoots(S, a, D).ok);
  assert.ok(S.legend.solved); assert.equal(b.yeuKhi, undefined); assert.equal(Core.rootPlan(S, D).length, 0);
}
{
  const { C, S } = chapter(8), R = Save.nextRound(C, S, D), a = unit(R, 'dang'), b = unit(R, 'ngu_tinh');
  a.x = b.x; a.y = b.y + 1;
  const id = Core.legendItem(R, a, D);
  assert.equal(id, 'khoi_sat'); assert.equal(Core.itemTargets(R, a, id, D).length, 0);
  R.fires = [{ x: a.x, y: a.y + 1, until: R.turn + 2 }];
  assert.ok(Core.useItem(R, a, id, a.x, a.y + 1, D).ok);
  assert.equal(Core.itemTargets(R, a, id, D).length, 0);
  R.phase = 'dich';
  Core.fight(b, a, { S: R, data: D, distance: 1, seed: 2 });
  R.phase = 'ta'; R.turn++;
  assert.equal(Core.itemTargets(R, a, id, D).length, 1);
  assert.equal(Core.itemForecast(R, a, id, b.x, b.y, D).damage, 24);
  assert.ok(Core.useItem(R, a, id, b.x, b.y, D).ok);
  assert.ok(Save.finishChapter(C, R, D).record.at(-1).legend); assert.equal(R.tide.surge, undefined);
}
const states = (S, finished) => Core.legendBoasts(S, D, finished).map(b => b.state);
for (let n = 2; n <= 8; n++) {
  const { C, S } = chapter(n);
  assert.equal(states(S).length, 2);
  eq(states(S), ['open', 'open']);
  S.boasts = { guardedKill: true };
  S.legend = { solved: true };
  S.chests.forEach(c => { c.takenBy = { uid: S.units[0].uid, side: 'ta' }; });
  eq(states(S, true), ['won', 'won']);
  assert.equal(Save.banyanOil(Save.finishChapter(C, S, D), D), 3);
  S.turn = 99; S.legend.solved = false;
  S.boasts = { pulled: true, fell: true, unguardedKill: true, escaped: true, escapedChest: true };
  S.chests.forEach(c => { delete c.takenBy; });
  eq(states(S, true), ['lost', 'lost']);
}
console.log('ok chụp/lùi 8 chương, RNG, dầu, thử lại, 4 Phép xưa và 14 cược');
