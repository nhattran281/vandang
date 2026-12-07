// Cùng seed phải dựng cùng đội và cho cùng kết quả trên Ch.5.
const assert = require('node:assert/strict');
const { loadGame, buildCampaign, simulate } = require('./sim_lib');
const game = loadGame();

for (const seed of [1, 7, 42]) {
  const first = buildCampaign(game, 'ch5', seed, 'chuan');
  assert.deepStrictEqual(first, buildCampaign(game, 'ch5', seed, 'chuan'));
  assert.equal(first.party.find(unit => unit.tpl === 'dang').lv, 5);
  assert.equal(first.party.find(unit => unit.tpl === 'tran').cls, 'lao_tuong');
  assert.deepStrictEqual(simulate(game, 'ch5', seed, 'chuan'), simulate(game, 'ch5', seed, 'chuan'));
}
const held = buildCampaign(game, 'ch7', 7, 'chuan').party.find(unit => unit.tpl === 'linh');
assert.equal(held.cls, 'den_thieng');
assert.equal(held.lv, 1);
// Đăng chưa đủ cấp 10 tới Ch.8 nên đội chuẩn không thăng Đăng.
assert.equal(buildCampaign(game, 'ch8', 7, 'chuan').party.find(unit => unit.tpl === 'dang').tier | 0, 0);
for (const n of [0, 4, 8]) {
  const campaign = buildCampaign(game, 'ch8', 7, 'chuan', n);
  assert.equal(game.Save.lanterns(campaign), n);
}
console.log('Đội chuẩn Ch.5 tất định qua 3 seed. Cấp Linh Ch.7 và đèn Ch.8 đạt.');
