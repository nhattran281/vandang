// Đường thắng Ch.1 tất định qua bot nhìn tầm nhìn; chạy bằng Node, không cần Chrome.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname), read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { Core, Save } = vm.runInNewContext([
  '05-i18n.js', '34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js',
  '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'
].map(f => read('src/' + f)).join('\n') + '\n({ Core, Save })', {});
const bot = require('./bot_route.js');
const json = p => JSON.parse(read(p));
const DATA = {
  terrain: json('data/terrain.json'), units: json('data/units.json'), classes: json('data/classes.json'),
  weapons: json('data/weapons.json'), skills: json('data/skills.json'), status: json('data/status.json'),
  ai: json('data/ai.json'), items: json('data/items.json'), chapters: json('data/chapters.json'), maps: {},
  i18n: { vi: json('data/i18n/vi.json'), en: json('data/i18n/en.json') }
};
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) {
  const m = json('data/maps/' + f); DATA.maps[m.id] = m;
}

const SEED = 3;
const clone = value => JSON.parse(JSON.stringify(value));

function simulate(seed, taPolicy) {
  const C = Save.newCampaign(DATA, { mode: 'casual', seed });
  const { S, seed: chapterSeed } = Save.startChapter(C, DATA);
  const rng = Core.rng(chapterSeed), moves = [];
  let outcome = null;
  game: for (S.turn = 1; S.turn <= 30; S.turn++) {
    for (const side of ['ta', 'dich', 'npc']) {
      S.phase = side;
      for (const u of S.units) if (u.side === side) u.done = false;
      Core.envPhaseStart(S, side, DATA);
      Core.statusPhaseStart(S, side);
      if ((outcome = Core.outcome(S))) break game;
      for (const u of S.units.filter(unit => unit.side === side && unit.hp > 0)) {
        if (u.done) continue;
        const p = side === 'ta' ? taPolicy(S, u, moves) : Core.planTurn(S, u, DATA);
        assert.ok(Core.canStopAt(Core.reachable(S, u, DATA), p.x, p.y), `điểm đến không hợp lệ: ${u.tpl}`);
        u.x = p.x; u.y = p.y; u.done = true;
        if (p.wake) u.awake = true;
        if (p.action) {
          const r = Core.aiAct(S, u, p.action, DATA, { rng, mode: S.mode });
          assert.ok(r.ok, `${u.tpl}: ${p.action.type} thất bại: ${r.error}`);
        }
        if ((outcome = Core.outcome(S))) break game;
      }
      Core.statusPhaseEnd(S, side);
      if (S.reinforce) Core.reinforce(S, side, DATA);
    }
  }
  return { moves, outcome, turn: S.turn, S };
}

function routeTa(S, u, moves) {
  if (u.tpl !== 'dang' && u.tpl !== 'linh') return Core.planTurn(S, u, DATA);
  const view = bot.visibleBoard(Core, S, DATA);
  const grid = Core.visionGrid(S, 'ta', DATA);
  for (const enemy of S.units.filter(o => o.side === 'dich' && o.hp > 0)) {
    if (!Core.seenBy(S, 'ta', enemy, DATA, grid))
      assert.ok(!view.units.some(o => o.uid === enemy.uid), `địch ẩn ${enemy.uid} bị lộ cho bot`);
  }
  const p = bot.planRoute(Core, view, u.uid, DATA);
  // Chỉ so kế hoạch sau khi tìm được ô hợp lệ vẫn khuất trên bản sao bàn cờ.
  const hidden = S.units.find(o => o.side === 'dich' && o.hp > 0 &&
    !Core.seenBy(S, 'ta', o, DATA, grid));
  if (hidden) {
    const changed = clone(S), target = changed.units.find(o => o.uid === hidden.uid);
    const changedGrid = Core.visionGrid(changed, 'ta', DATA);
    const occupied = new Set(changed.units.filter(o => o.hp > 0 && o.uid !== target.uid)
      .map(o => o.y * changed.w + o.x));
    const reach = Core.reachable(changed, target, DATA);
    let alternate = null;
    for (const i of reach.stops) {
      const x = i % changed.w, y = Math.floor(i / changed.w);
      if (x === target.x && y === target.y || occupied.has(i)) continue;
      const moved = { ...target, x, y };
      if (!Core.seenBy(changed, 'ta', moved, DATA, changedGrid)) { alternate = [x, y]; break; }
    }
    if (alternate) {
      [target.x, target.y] = alternate;
      assert.ok(!Core.seenBy(changed, 'ta', target, DATA, changedGrid), 'địch đổi sang ô đang thấy');
      const changedView = bot.visibleBoard(Core, changed, DATA);
      const again = bot.planRoute(Core, changedView, u.uid, DATA);
      assert.deepStrictEqual([again.x, again.y, again.action], [p.x, p.y, p.action],
        'kế hoạch đổi khi chỉ đổi vị trí địch chưa thấy');
    } // Không có ô hợp lệ còn khuất thì bỏ qua lượt kiểm tra này.
  }
  moves.push([S.turn, u.tpl, p.x, p.y, p.action && p.action.type || '-']);
  return p;
}

function standStillTa(S, u) { return { x: u.x, y: u.y, action: null }; }

const first = simulate(SEED, routeTa), second = simulate(SEED, routeTa);
assert.deepStrictEqual(first.moves, second.moves, 'cùng seed phải cho cùng danh sách nước đi');
assert.ok(first.outcome && first.outcome.win && first.outcome.type === 'reach',
  `đường bot phải thắng bằng reach, nhận ${JSON.stringify(first.outcome)}`);
assert.ok(first.turn < 15, `thắng phải trước lượt 15, nhận lượt ${first.turn}`);
for (const tpl of ['dang', 'linh']) {
  const u = first.S.units.find(unit => unit.tpl === tpl && unit.side === 'ta');
  assert.ok(first.moves.some(m => m[1] === tpl), `thiếu nước đi của ${tpl}`);
  assert.ok(first.S.exits.some(([x, y]) => x === u.x && y === u.y), `${tpl} chưa tới ô thuyền`);
}

const idleResult = run => ({
  result: run.outcome ? `${run.outcome.win ? 'thắng' : 'thua'} ${run.outcome.type}` : 'chưa có kết quả',
  outcome: run.outcome, turn: run.turn
});
const idleFirst = idleResult(simulate(SEED, standStillTa));
const idleSecond = idleResult(simulate(SEED, standStillTa));
assert.deepStrictEqual(idleFirst, idleSecond, 'đứng yên cùng seed phải cho cùng kết quả');
assert.ok(idleFirst.outcome && !idleFirst.outcome.win,
  `đứng yên phải có kết quả thua trước hết 30 lượt, nhận ${JSON.stringify(idleFirst.outcome)}`);
console.log(`ok Ch.1 thắng reach lượt ${first.turn}, seed ${SEED}; ${first.moves.length} nước đi tất định; đứng yên với địch chạy AI: thua ${idleFirst.outcome.type}, lượt ${idleFirst.turn}`);
