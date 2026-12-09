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

function play(seed) {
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
        let p;
        if (side === 'ta' && (u.tpl === 'dang' || u.tpl === 'linh')) {
          const view = bot.visibleBoard(Core, S, DATA);
          const grid = Core.visionGrid(S, 'ta', DATA);
          for (const enemy of S.units.filter(o => o.side === 'dich' && o.hp > 0)) {
            if (!Core.seenBy(S, 'ta', enemy, DATA, grid))
              assert.ok(!view.units.some(o => o.uid === enemy.uid), `địch ẩn ${enemy.uid} bị lộ cho bot`);
          }
          const first = bot.planRoute(Core, view, u.uid, DATA);
          // Địch ẩn đổi vị trí, dữ liệu bot vẫn lấy lại từ bàn đã lọc như khi chơi thật.
          const hidden = S.units.find(o => o.side === 'dich' && o.hp > 0 &&
            !Core.seenBy(S, 'ta', o, DATA, grid));
          if (hidden) {
            const changed = clone(S), target = changed.units.find(o => o.uid === hidden.uid);
            target.x = target.x === 0 ? S.w - 1 : 0; target.y = target.y === 0 ? S.h - 1 : 0;
            const changedView = bot.visibleBoard(Core, changed, DATA);
            const again = bot.planRoute(Core, changedView, u.uid, DATA);
            assert.deepStrictEqual([again.x, again.y, again.action], [first.x, first.y, first.action],
              'kế hoạch đổi khi chỉ đổi vị trí địch chưa thấy');
          }
          p = first;
          moves.push([S.turn, u.tpl, p.x, p.y, p.action && p.action.type || '-']);
        } else p = Core.planTurn(S, u, DATA);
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

const first = play(SEED), second = play(SEED);
assert.deepStrictEqual(first.moves, second.moves, 'cùng seed phải cho cùng danh sách nước đi');
assert.ok(first.outcome && first.outcome.win && first.outcome.type === 'reach',
  `đường bot phải thắng bằng reach, nhận ${JSON.stringify(first.outcome)}`);
assert.ok(first.turn < 15, `thắng phải trước lượt 15, nhận lượt ${first.turn}`);
for (const tpl of ['dang', 'linh']) {
  const u = first.S.units.find(unit => unit.tpl === tpl && unit.side === 'ta');
  assert.ok(first.moves.some(m => m[1] === tpl), `thiếu nước đi của ${tpl}`);
  assert.ok(first.S.exits.some(([x, y]) => x === u.x && y === u.y), `${tpl} chưa tới ô thuyền`);
}

// Phe ta đứng nguyên; địch/NPC vẫn chạy AI và toàn bộ luật đầu/cuối pha như trong play().
function standStill(seed) {
  const C = Save.newCampaign(DATA, { mode: 'casual', seed });
  const { S, seed: chapterSeed } = Save.startChapter(C, DATA), rng = Core.rng(chapterSeed);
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
        if (side === 'ta') {
          u.done = true;
          continue;
        }
        const p = Core.planTurn(S, u, DATA);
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
  const result = outcome ? `${outcome.win ? 'thắng' : 'thua'} ${outcome.type}` : 'chưa có kết quả';
  return { result, outcome, turn: S.turn };
}
const idleFirst = standStill(SEED), idleSecond = standStill(SEED);
assert.deepStrictEqual(idleFirst, idleSecond, 'đứng yên cùng seed phải cho cùng kết quả');
assert.ok(!idleFirst.outcome || !idleFirst.outcome.win, `đứng yên không được thắng: ${idleFirst.result}`);
console.log(`ok Ch.1 thắng reach lượt ${first.turn}, seed ${SEED}; ${first.moves.length} nước đi tất định; đứng yên với địch chạy AI: ${idleFirst.result}, lượt ${idleFirst.turn}`);
