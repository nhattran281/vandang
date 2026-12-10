const assert = require('node:assert/strict');
const { loadGame, phaseQueue, act } = require('./sim_lib');
const { visibleBoard, planRoute } = require('./bot_route');
const game = loadGame(), { Core, Save, data } = game;
const start = seed => Save.startChapter(Save.newCampaign(data, { seed }), data);

function simulate(seed) {
  const { S, seed: battleSeed } = start(seed);
  const rng = Core.rng(battleSeed);
  for (; S.turn <= 30; S.turn++) {
    for (const side of ['ta', 'dich', 'npc']) {
      S.phase = side;
      for (const u of S.units) if (u.side === side) u.done = false;
      Core.envPhaseStart(S, side, data);
      Core.statusPhaseStart(S, side);
      for (const u of phaseQueue(Core, S, side, true)) {
        if (Core.outcome(S) || u.hp <= 0 || u.done || !Core.canAct(u)) continue;
        let p;
        if (side === 'ta') {
          const view = visibleBoard(Core, S, data);
          p = planRoute(Core, view, u.uid, data);
          p.path = Core.pathTo(Core.reachable(view, u, data), p.x, p.y);
        } else p = Core.planTurn(S, u, data);
        if (p.wake) u.awake = true;
        const walk = Core.walkPath(S, u, p.path);
        if (walk.ambush != null) p.action = null;
        [u.x, u.y] = walk.path[walk.path.length - 1];
        if (side === 'ta' && p.action) {
          const target = S.units.find(o => o.uid === p.action.target);
          if (!Core.canTarget(S, u, target, data)) p.action = null;
        }
        u.done = true;
        const r = act(Core, S, u, p.action, data, { rng, mode: S.mode });
        if (r) assert.ok(r.ok, r.error);
      }
      const outcome = Core.outcome(S);
      if (outcome) return { win: outcome.win, turns: S.turn, linhFell: S.units.some(u => u.tpl === 'linh' && u.hp <= 0) };
      Core.statusPhaseEnd(S, side);
      Core.reinforce(S, side, data);
      Core.hazardPhaseEnd(S, side, data);
    }
  }
  return { win: false, turns: 30, linhFell: false, timeout: true };
}

const S = start(42).S, u = S.units.find(o => o.tpl === 'dang');
const view = visibleBoard(Core, S, data), before = JSON.stringify(S);
const plan = planRoute(Core, view, u.uid, data);
assert.deepEqual(planRoute(Core, view, u.uid, data), plan);
assert.equal(JSON.stringify(S), before);
assert.ok(Core.canStopAt(Core.reachable(view, u, data), plan.x, plan.y));
const hidden = S.units.filter(o => !view.units.includes(o));
assert.ok(hidden.length > 0);
assert.ok(!plan.action || view.units.some(o => o.uid === plan.action.target));
const unseen = new Set(hidden.map(o => o.uid));
for (const o of hidden) { o.hp += 100; o.stats.mov += 10; }
assert.ok(visibleBoard(Core, S, data).units.every(o => !unseen.has(o.uid)));
assert.deepEqual(planRoute(Core, visibleBoard(Core, S, data), u.uid, data), plan);
S.units = S.units.filter(o => !unseen.has(o.uid));
assert.deepEqual(planRoute(Core, visibleBoard(Core, S, data), u.uid, data), plan);
const [bx, by] = S.exits[0], [lx, ly] = S.exits[1];
const linh = S.units.find(o => o.tpl === 'linh');
[u.x, u.y, u.done] = [bx, by, true];
[linh.x, linh.y] = [lx, ly + 1];
assert.deepEqual(planRoute(Core, visibleBoard(Core, S, data), u.uid, data), { x: bx, y: by, action: null });
const finish = planRoute(Core, visibleBoard(Core, S, data), linh.uid, data);
assert.deepEqual(finish, { x: lx, y: ly, action: null });
[linh.x, linh.y, linh.done] = [finish.x, finish.y, true];
assert.equal(Core.outcome(S).type, 'reach');
console.log('PASS: tất định, không sửa trạng thái, ô dừng hợp lệ, không dùng quân khuất, lên hai ô thuyền và thắng reach');

if (process.argv.includes('--measure')) {
  const results = Array.from({ length: 100 }, (_, i) => simulate(i + 1));
  const wins = results.filter(r => r.win), sumTurns = list => list.reduce((n, r) => n + r.turns, 0);
  console.log(JSON.stringify({ seeds: results.length, wins: wins.length, losses: results.filter(r => !r.win && !r.timeout).length,
    timeouts: results.filter(r => r.timeout).length, meanTurns: sumTurns(results) / results.length,
    meanWinTurns: wins.length ? sumTurns(wins) / wins.length : null, linhFell: results.filter(r => r.linhFell).length, seed42: results[41] }));
}
