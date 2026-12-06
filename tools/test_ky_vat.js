const assert = require('node:assert/strict');
const { loadGame } = require('./sim_lib');
const { Core, Save, data } = loadGame();

function firstFight(seed) {
  const C = Save.newCampaign(data, { seed });
  C.chapter = Save.chapters(data).findIndex(ch => ch.id === 'ch2');
  const { S, seed: battleSeed } = Save.startChapter(C, data);
  const enemy = S.units.find(u => u.side === 'dich' && u.tpl === 'ma_da');
  const rng = Core.rng(battleSeed), before = rng.state();
  enemy.hp = 0;
  const events = Save.collectRelics(S, data);
  assert.equal(rng.state(), before);
  assert.equal(events.length, 1);
  assert.equal(events[0].id, 'relic.ma_da');
  assert.deepEqual(Array.from(S.relicFound), ['ma_da']);
  const second = S.units.find(u => u !== enemy && u.tpl === 'ma_da');
  if (second) second.hp = 0;
  assert.equal(Save.collectRelics(S, data).length, 0);
  assert.equal(C.lore.length, 0);
  return { C, S, rng, events };
}

const { C, S, rng, events } = firstFight(42);
assert.deepEqual(events, firstFight(42).events);
const resumed = Save.begin(JSON.parse(JSON.stringify(Save.envSuspend(C, { S, rng }, 1))), data);
assert.ok(resumed.ok);
assert.deepEqual(Array.from(resumed.S.relicFound), ['ma_da']);
assert.equal(Save.collectRelics(resumed.S, data).length, 0);
S.units.find(u => u.tpl === 'dang').hp = 0;
assert.equal(Save.finishChapter(C, S, data).lore.includes('ma_da'), false);
S.units.find(u => u.tpl === 'dang').hp = 1;
S.goal = Core.normalizeGoal('rout');
for (const u of S.units) if (u.side === 'dich') u.hp = 0;
const next = Save.finishChapter(C, S, data);
assert.deepEqual(Array.from(next.lore), ['ma_da']);
const loaded = Save.begin(JSON.parse(JSON.stringify(Save.envChapter(next, 1))), data);
assert.ok(loaded.ok);
assert.equal(Save.loreList(loaded.C, data).find(c => c.id === 'ma_da').seen, false);
assert.equal(Save.loreList(Save.readLore(loaded.C, 'ma_da', data).C, data).find(c => c.id === 'ma_da').seen, true);
for (const lang of ['vi', 'en']) {
  const dict = require('../data/i18n/' + lang + '.json');
  for (const c of Object.values(data.nghi_chan.cards).filter(c => c.relic)) {
    const label = dict['status.' + c.relic.name];
    assert.equal(label, dict['relic.notice'].replace('{name}', dict[c.relic.name]));
    assert.ok([...label].length <= 40, label);
  }
}
console.log('Kỷ vật: mở một lần, tất định, lưu tạm, thắng mới giữ và nhãn vi/en đạt.');
