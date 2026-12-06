// AI phe ta không đứng chờ tới hết trận ở Ch.8 hiệp 1 (đội mẫu, 4 đèn). Các seed dưới đây từng HÒA ở lượt 40:
//  - seed 22: Đăng, Linh bám Sư Không (chỉ biết đi theo) còn Sư Không bám Đăng, Linh → cả ba đứng im từ lượt 16.
//  - seed 3, 14, 29: như trên, hoặc chỉ còn Đăng/Linh, đã khám phá hết mà không thấy địch → đứng yên.
const assert = require('node:assert/strict');
const { loadGame, simulate } = require('./sim_lib');
const game = loadGame();

const first = simulate(game, 'ch8', 22, 'mau', 4);
assert.equal(first.rounds[0].result, 'thắng', 'seed 22 phải qua hiệp 1');
assert.ok(first.rounds[0].turns < 40);
assert.deepStrictEqual(first, simulate(game, 'ch8', 22, 'mau', 4), 'cùng seed → cùng kết quả');

for (const seed of [3, 14, 29]) {
  const match = simulate(game, 'ch8', seed, 'mau', 4);
  assert.notEqual(match.rounds[0].result, 'hòa', 'seed ' + seed + ' không được hòa hiệp 1');
  assert.ok(match.rounds[0].turns < 40, 'seed ' + seed + ' kết thúc hiệp 1 trước lượt 40');
}
console.log('AI phe ta Ch.8 hiệp 1 (4 đèn): seed 22 thắng; seed 3, 14, 29 không còn hòa.');
