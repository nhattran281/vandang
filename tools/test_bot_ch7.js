const assert = require('node:assert/strict');
const { loadGame, buildCampaign, phaseQueue, act } = require('./sim_lib');
const { visibleBoard, planRoute } = require('./bot_route');

const game = loadGame(), { Core, Save, data } = game;
function play(seed) {
  const campaign = buildCampaign(game, 'ch7', seed, 'chuan');
  const start = Save.startChapter(campaign, data), S = start.S, rng = Core.rng(start.seed);
  const journal = [];
  for (; S.turn <= 20; S.turn++) {
    for (const side of ['ta', 'dich', 'npc']) {
      S.phase = side;
      for (const u of S.units) if (u.side === side) u.done = false;
      Core.envPhaseStart(S, side, data); Core.statusPhaseStart(S, side); Core.fogExplore(S, data);
      for (const u of phaseQueue(Core, S, side, true)) {
        if (Core.outcome(S) || u.hp <= 0 || u.done || !Core.canAct(u)) continue;
        let p;
        if (side === 'ta') p = planRoute(Core, visibleBoard(Core, S, data), u.uid, data);
        else { const old = u.ai; if (side === 'ta' && S.rules && S.rules.fog && !data.units.templates[u.tpl].ai) u.ai = { type: 'toi_dich' }; p = Core.planTurn(S, u, data); u.ai = old; }
        if (side === 'ta') p.path = Core.pathTo(Core.reachable(visibleBoard(Core, S, data), u, data), p.x, p.y) || [[u.x, u.y]];
        const walk = Core.walkPath(S, u, p.path);
        if (walk.ambush != null) p.action = null;
        [u.x, u.y] = walk.path[walk.path.length - 1]; u.done = true;
        const result = act(Core, S, u, p.action, data, { rng, mode: S.mode });
        if (result && !result.ok) throw new Error(`${side}/${u.tpl}: ${result.error}`);
        if (Core.outcome(S)) break;
      }
      const outcome = Core.outcome(S);
      if (side === 'ta') {
        const view = visibleBoard(Core, S, data), linh = S.units.find(u => u.tpl === 'linh');
        journal.push({ turn: S.turn, dang: pos(S.units.find(u => u.tpl === 'dang')), linh: `${linh.x},${linh.y}/${linh.side}`, allies: S.units.filter(u => u.side === 'ta' && u.hp > 0).map(u => `${u.tpl}@${u.x},${u.y}`).join(' '), visibleEnemies: view.units.filter(u => u.side === 'dich' && u.hp > 0).length });
      }
      if (outcome) return { outcome, turns: S.turn, journal };
      Core.statusPhaseEnd(S, side); Core.reinforce(S, side, data); Core.hazardPhaseEnd(S, side, data);
    }
  }
  return { outcome: Core.outcome(S), turns: S.turn - 1, journal };
}
function pos(u) { return `${u.x},${u.y}`; }

const start = Save.startChapter(buildCampaign(game, 'ch7', 42, 'chuan'), data);
const S = start.S, u = S.units.find(o => o.tpl === 'dang'), view = visibleBoard(Core, S, data), before = JSON.stringify(S);
const first = planRoute(Core, view, u.uid, data);
assert.deepEqual(planRoute(Core, view, u.uid, data), first, 'route must be deterministic');
assert.equal(JSON.stringify(S), before, 'planning must not mutate state');
const hidden = S.units.filter(o => o.side === 'dich' && !view.units.some(v => v.uid === o.uid));
assert.ok(hidden.length, 'seed 42 must include hidden enemies');
const expected = first;
for (const foe of hidden) { foe.x = (foe.x + 1) % S.w; foe.y = (foe.y + 1) % S.h; foe.hp += 20; }
assert.deepEqual(planRoute(Core, visibleBoard(Core, S, data), u.uid, data), expected, 'hidden enemy positions must not affect the route');

const results = [];
for (let seed = 1; seed <= 20; seed++) {
  const a = play(seed), b = play(seed);
  assert.deepEqual(a, b, `seed ${seed} must be deterministic`);
  results.push({ seed, turns: a.turns, outcome: a.outcome });
}
const wins = results.filter(r => r.outcome && r.outcome.win && r.outcome.type === 'rescue');
const seed42 = play(42);
assert.ok(seed42.outcome && seed42.outcome.win && seed42.outcome.type === 'rescue', `seed 42: ${JSON.stringify(seed42.outcome)} at turn ${seed42.turns}`);
assert.ok(wins.length > 0, 'the route must rescue Linh for at least one measured seed');
console.log(`PASS: deterministic, pure, hidden foes ignored; seeds=20 wins=${wins.length}/20 meanWinTurns=${wins.length ? (wins.reduce((n, r) => n + r.turns, 0) / wins.length).toFixed(2) : 'n/a'} outcomes=${results.map(r => `${r.seed}:${r.outcome && r.outcome.type || 'none'}@${r.turns}`).join(',')}; seed42=${seed42.outcome.type}@${seed42.turns}`);
