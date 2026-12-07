// AI phe ta không đứng chờ tới hết trận ở Ch.8 hiệp 1 (4 đèn).
// Từ khi cân bằng theo đội chuẩn (PR #14, địch Ch.8 +4 cấp), đội mẫu gần như luôn thua Ch.8 nên đo bằng đội chuẩn:
//  - seed 24 (chuan, 4 đèn): trước khi sửa HÒA ở lượt 40 — quân chỉ bám theo (Sư Không) làm neo đội hình,
//    Đăng / Linh bám nó, cả nhóm đứng im. Sau khi sửa: qua hiệp 1 ở lượt 12 rồi thắng hiệp 2.
const assert = require('node:assert/strict');
const { loadGame, simulate } = require('./sim_lib');
const game = loadGame();

const first = simulate(game, 'ch8', 24, 'chuan', 4);
assert.equal(first.rounds[0].result, 'thắng', 'seed 24 (chuan, 4 đèn) phải qua hiệp 1');
assert.ok(first.rounds[0].turns < 40, 'seed 24 kết thúc hiệp 1 trước lượt 40');
assert.deepStrictEqual(first, simulate(game, 'ch8', 24, 'chuan', 4), 'cùng seed → cùng kết quả');
console.log('AI phe ta Ch.8 hiệp 1 (chuan, 4 đèn): seed 24 qua hiệp 1 ở lượt ' + first.rounds[0].turns + ', không còn hòa.');
