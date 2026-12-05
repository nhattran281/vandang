// Các test cũ giữ thứ tự đội hình của từng kịch bản. Công cụ cân bằng dùng thứ tự bot.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.dirname(__dirname);

function phaseQueue(Core, S, side, lordsLast = false) {
  const queue = S.units.filter(unit => unit.side === side);
  if (lordsLast && side === 'ta') queue.sort((a, b) => Core.isLord(a) - Core.isLord(b) || a.uid - b.uid);
  return queue;
}

function walkPlan(Core, S, u, p) {
  if (p.wake) u.awake = true;
  const walk = Core.walkPath(S, u, p.path);
  if (walk.ambush != null) p.action = null;
  return walk;
}

function act(Core, S, u, action, data, context) {
  return action ? Core.aiAct(S, u, action, data, context) : null;
}

// Test có thể thêm quân vào hàng sau khi chiêu mộ hoặc cho quân đi lại.
function* plannedMoves(Core, S, side, data, lordsLast = false) {
  const queue = phaseQueue(Core, S, side, lordsLast);
  while (queue.length) {
    const u = queue.shift();
    if (u.hp <= 0 || u.done || u.side !== side) continue;
    const p = Core.planTurn(S, u, data);
    const w = walkPlan(Core, S, u, p);
    yield { u, p, w, end: w.path[w.path.length - 1], queue };
  }
}

function loadGame() {
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const sources = fs.readdirSync(path.join(root, 'src')).filter(f => /^(05-i18n|3[4-9]-.+)\.js$/.test(f)).sort();
  const game = vm.runInNewContext(sources.map(f => read('src/' + f)).join('\n') + '\n;({ Core, Save })', {});
  const data = {};
  for (const file of fs.readdirSync(path.join(root, 'data')).filter(f => f.endsWith('.json'))) {
    data[path.basename(file, '.json')] = JSON.parse(read('data/' + file));
  }
  data.maps = {};
  for (const file of fs.readdirSync(path.join(root, 'data/maps')).filter(f => f.endsWith('.json'))) {
    const map = JSON.parse(read('data/maps/' + file));
    data.maps[map.id] = map;
  }
  return { ...game, data };
}

// Mẫu: chiến dịch Casual mới ở thẳng chương, không mang bản lưu (như #ch của bot).
// Mạnh: cộng 2 cấp bằng growth thật cho mỗi quân ta khi gia nhập, dùng RNG riêng theo seed.
function simulate({ Core, Save, data }, chapter, seed, team) {
  const campaign = Save.newCampaign(data, { seed, mode: 'casual' });
  campaign.chapter = Save.chapters(data).findIndex(c => c.id === chapter);
  const start = Save.startChapter(campaign, data);
  let S = start.S;
  const rng = Core.rng(start.seed), growth = Core.rng(seed);
  const units = {}, skills = {}, rounds = [], boosted = new Set();
  const unitKey = u => [u.side, u.tpl, u.uid].join('/');
  function observe() {
    for (const u of S.units) {
      const key = unitKey(u);
      const row = units[key] ||= { fallen: false, boss: false, dealt: 0, received: 0 };
      row.fallen ||= u.hp <= 0 && !u.escaped;
      row.boss ||= !!u.boss;
      if (u.side === 'ta' && team === 'manh' && !boosted.has(u.tpl)) {
        boosted.add(u.tpl);
        Core.gainExp(u, 2 * (data.classes.expPerLevel || 100), data, growth);
      }
    }
  }
  function recordCombat(combat) {
    for (const hit of combat?.strikes || []) {
      const from = S.units.find(u => u.uid === hit.from), to = S.units.find(u => u.uid === hit.to);
      units[unitKey(from)].dealt += hit.damage;
      units[unitKey(to)].received += hit.damage;
    }
  }
  const sides = ['ta', 'dich', 'npc'];
  let phase = 0, fresh = true, firstTurn = S.turn, outcome;
  const maxTurns = 40;
  while (S.turn <= maxTurns) {
    const side = sides[phase];
    observe();
    if (fresh) {
      S.phase = side;
      for (const u of S.units) if (u.side === side) u.done = false;
      Core.envPhaseStart(S, side, data);
      Core.statusPhaseStart(S, side);
      Core.fogExplore(S, data);
    }
    fresh = true;
    const queue = phaseQueue(Core, S, side, true);
    while (!(outcome = Core.outcome(S)) && queue.length) {
      const u = queue.shift();
      if (u.hp <= 0 || u.done || u.escaped || u.side !== side) continue;
      const goal = [].concat(S.goal.win || []);
      if (side === 'ta' && !data.units.templates[u.tpl].ai && (S.rules?.fog || goal.some(g => ['area', 'light'].includes(g.type)))) u.ai = { type: 'toi_dich' };
      const p = Core.planTurn(S, u, data);
      const walk = walkPlan(Core, S, u, p);
      [u.x, u.y] = walk.path[walk.path.length - 1];
      u.done = true;
      Core.wakeCorpses(S, u, walk.path, data);
      const a = p.action, res = act(Core, S, u, a, data, { rng, mode: S.mode });
      if (!a) continue;
      if (!res.ok) throw new Error([chapter, seed, S.turn, u.tpl, a.type, res.error].join(' '));
      observe();
      recordCombat(res.combat);
      if (a.type === 'skill') skills[a.skill] = (skills[a.skill] || 0) + 1;
      for (const e of res.effects || []) {
        for (const hit of e.hits || []) recordCombat(hit.combat);
        if (e.type === 'refresh' && e.applied) queue.unshift(S.units.find(o => o.uid === e.target));
      }
      if (a.type === 'talk' && res.unit) {
        const ally = S.units.find(o => o.uid === res.unit);
        if (ally && !ally.done) queue.unshift(ally);
      }
    }
    observe();
    if (outcome) {
      rounds.push({ result: outcome.win ? 'thắng' : 'thua', turns: S.turn - firstTurn + 1 });
      if (outcome.win && S.round + 1 < Save.roundCount(start.chapter)) {
        S = Save.nextRound(campaign, S, data);
        phase = 0; fresh = false; firstTurn = S.turn;
        continue;
      }
      break;
    }
    Core.statusPhaseEnd(S, side);
    Core.reinforce(S, side, data);
    Core.hazardPhaseEnd(S, side, data);
    observe();
    phase = (phase + 1) % sides.length;
    if (!phase) S.turn++;
  }
  if (!outcome) rounds.push({ result: 'hòa', turns: maxTurns - firstTurn + 1 });
  return { result: outcome ? (outcome.win ? 'thắng' : 'thua') : 'hòa', turns: Math.min(S.turn, maxTurns),
    cause: outcome && !outcome.win ? S.units.find(u => u.uid === outcome.uid)?.tpl || outcome.type : null, units, rounds, skills };
}
module.exports = { phaseQueue, plannedMoves, act, loadGame, simulate };
