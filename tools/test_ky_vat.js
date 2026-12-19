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

// CT-C2-D3: 4 trang Sổ tay mới mở dần ở Nghỉ chân sau Ch.4 → Ch.7 (vào Ch.5 → Ch.8); trang lẫy nỏ mở trước Ch.8.
const NEW_PAGES = ['dang_vien', 'den_tran', 'hon_lua', 'bay_ten', 'lay_no'];
const opened = ch => { const ids = Save.loreList(Save.skipTo(Save.newCampaign(data, { seed: 7 }), ch, data), data).map(x => x.id); return NEW_PAGES.filter(id => ids.includes(id)); };
assert.deepEqual(opened('ch3'), []);
assert.deepEqual(opened('ch4'), ['dang_vien']);
assert.deepEqual(opened('ch5'), ['dang_vien', 'den_tran']);
assert.deepEqual(opened('ch6'), ['dang_vien', 'den_tran', 'hon_lua']);
assert.deepEqual(opened('ch7'), NEW_PAGES);
for (const id of NEW_PAGES) assert.ok(!data.nghi_chan.cards[id].relic, id + ' là trang thường, không phải kỷ vật rơi từ quái');
// Phát nỏ thần: chỉ có ở hiệp 2 Ch.8, đúng 1 lần, của Hùng Nỏ; lên cấp giữa trận không mất.
{
  const C0 = Save.leaveRest(Save.skipTo(Save.newCampaign(data, { seed: 7, skillProgress: true }), 'ch7', data), data);
  const C = C0.C || C0, { S } = Save.startChapter(C, data);
  const hung = S.units.find(u => u.tpl === 'hung_no');
  assert.ok(hung && !hung.skills.includes('ban_no_than') && !(hung.res || {}).lay_no, 'hiệp 1 chưa có Phát nỏ thần');
  const N = Save.nextRound(C, S, data), h2 = N.units.find(u => u.tpl === 'hung_no');
  assert.ok(h2.skills.includes('ban_no_than')); assert.equal(h2.res.lay_no, 1); assert.equal(h2.resMax.lay_no, 1);
  assert.ok(N.units.filter(u => u.tpl !== 'hung_no').every(u => !u.skills.includes('ban_no_than')), 'chỉ Hùng Nỏ');
  Core.gainExp(h2, 2 * (data.classes.expPerLevel || 100), data, Core.rng(1));
  assert.ok(h2.skills.includes('ban_no_than'), 'lên cấp không mất kỹ năng hiệp cấp');
  const Sd = Save.startChapter(C, data).S; Sd.units.find(u => u.tpl === 'hung_no').hp = 0;
  assert.ok(!Save.nextRound(C, Sd, data).units.find(u => u.tpl === 'hung_no' && u.skills.includes('ban_no_than')), 'Hùng Nỏ ngã thì không cấp');
  const k = data.skills.skills.ban_no_than; assert.equal(k.cost, 1); assert.equal(k.owner, 'hung_no');
}
console.log('CT-C2-D3: 5 trang Sổ tay mở đúng thứ tự; Phát nỏ thần chỉ ở hiệp 2 Ch.8, 1 lần.');
console.log('Kỷ vật: mở một lần, tất định, lưu tạm, thắng mới giữ và nhãn vi/en đạt.');
