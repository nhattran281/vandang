// Tạm dừng khi cầm dọc không đổi kết quả trận (B1c): cùng seed, xen xoay dọc / ngang nhiều lần vẫn ra y hệt. node tools/test_ngang.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname), rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { maps: {} };
for (const k of ['terrain', 'units', 'classes', 'weapons', 'skills', 'status', 'ai', 'items', 'chapters']) DATA[k] = rd(`data/${k}.json`);
// Ch.1 đêm chỉ thắng khi lên thuyền, AI của game không tự đi tới được → thêm giới hạn lượt (chỉ trong test) để trận chắc chắn kết thúc.
DATA.chapters.chapters[0].lose = { type: 'turns', turns: 15 };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
const files = ['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'];
const src = files.map(f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')).join('\n') + '\n' + /const Huong = \{[\s\S]*?\n\};/.exec(fs.readFileSync(path.join(ROOT, 'src/76-hud-ngang.js'), 'utf8'))[0];
const V = vm.runInNewContext(src + '\n({ Core, Play, Save, Huong })', {});

// Đánh trọn Ch.1 seed 42: phe ta theo Core.planTurn, thao tác qua Play như người chơi. flip = đổi hướng máy mỗi flip khung (0 = không).
function run(flip) {
  const C = V.Save.newCampaign(DATA, { seed: 42 }), st = V.Save.startChapter(C, DATA), P = V.Play.create(st.S, DATA, st.seed), S = P.S;
  const G = { play: P, orient: 'ngang' }, R = { touch: true, dw: 844, dh: 390 };
  let frame = 0, pauses = 0, todo = null;
  for (; !P.over && frame < 200000; frame++) {
    if (flip && frame % flip === flip - 1) [R.dw, R.dh] = [R.dh, R.dw];
    if (V.Huong.paused(G, R)) { pauses++; V.Huong.advance(G, V.Play, R, 1 / 30); continue; }   // đang chờ xoay: không thao tác
    V.Huong.advance(G, V.Play, R, 1 / 30);
    if (P.levelUp) { V.Play.dismissLevel(P); continue; }
    if (S.phase !== 'ta' || V.Play.busy(P)) continue;
    if (P.mode === 'cho') {
      const u = S.units.find(o => o.side === 'ta' && o.hp > 0 && !o.done); if (!u) continue;
      todo = V.Core.planTurn(S, u, DATA); V.Play.tap(P, u.x, u.y); V.Play.tap(P, todo.x, todo.y); if (todo.x !== u.x || todo.y !== u.y) V.Play.tap(P, todo.x, todo.y);
    } else if (P.mode === 'menu') {
      const a = todo && todo.action, tg = a && a.type === 'attack' && S.units.find(o => o.uid === a.target);
      if (tg && V.Play.attack(P)) { V.Play.tap(P, tg.x, tg.y); if (!V.Play.confirm(P)) { V.Play.back(P); V.Play.wait(P); } } else V.Play.wait(P);
      todo = null;
    }
  }
  return { over: P.over, pauses, frame, state: JSON.stringify([S.turn, S.units.map(u => [u.tpl, u.side, u.x, u.y, u.hp, u.exp, u.lv]), P.rng]) };
}
const a = run(0);
assert.ok(a.over, 'trận kết thúc'); assert.strictEqual(a.pauses, 0);
for (const flip of [7, 45, 301]) {
  const b = run(flip);
  assert.ok(b.pauses > 0, 'có tạm dừng');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(b.over)), JSON.parse(JSON.stringify(a.over)));
  assert.strictEqual(b.state, a.state, 'trạng thái + RNG y hệt khi xoay mỗi ' + flip + ' khung');
  console.log(`ok xoay mỗi ${flip} khung: ${b.pauses} khung tạm dừng, kết quả giống hệt (${b.over.win ? 'thắng' : 'thua'} lượt ${b.over.turns})`);
}
console.log('3 bài kiểm thử đạt');
