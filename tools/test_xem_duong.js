// Đi hai chạm dùng cùng đường và kết quả với đi một chạm, kể cả trong sương.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.dirname(__dirname);
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const files = fs.readdirSync(path.join(root, 'src')).filter(f => /^3[4-9]-.*\.js$/.test(f)).sort();
const { Core, Play } = vm.runInNewContext(files.map(f => read('src/' + f)).join('\n') + '\n({ Core, Play })');
const data = Object.fromEntries(['terrain', 'units', 'classes', 'weapons', 'skills', 'status', 'items'].map(k => [k, JSON.parse(read('data/' + k + '.json'))]));
const make = (preview, fog) => {
  const S = Core.loadMap({ id: 'thu', terrain: ['..........'], height: ['0000000000'] }, data);
  S.rules = fog ? { fog } : {};
  const u = Core.makeUnit('tran', data, 'ta', 0, 0, 1);
  u.stats.mov = 8;
  S.units.push(u, Core.makeUnit('vien_kiem', data, 'dich', 6, 0, 2));
  const P = Play.create(S, data, 42);
  Play.update(P, 4);
  P.previewMove = preview;
  assert.equal(Play.tap(P, 0, 0), 'chon');
  return { P, S, u };
};
for (const fog of [false, true]) {
  const { P, S, u } = make(true, fog);
  const before = JSON.stringify(S), rng = P.rng.state();
  assert.equal(Play.tap(P, 2, 0), 'dich');
  assert.equal(Play.tap(P, 3, 0), 'dich');
  assert.equal(P.target.x, 3);
  assert.equal(P.path.length, 4);
  assert.equal(JSON.stringify(S), before);
  assert.equal(P.rng.state(), rng);
  Play.cancel(P);
  assert.equal(P.target, null);
  assert.equal(P.path, null);
  assert.equal(Play.tap(P, 0, 0), 'chon');
  const x = fog ? 7 : 3;
  assert.equal(Play.tap(P, x, 0), 'dich');
  assert.equal(P.path.at(-1)[0], x);
  assert.equal(Play.tap(P, x, 0), 'di');
  const direct = make(false, fog);
  assert.equal(Play.tap(direct.P, x, 0), 'di');
  assert.equal(u.x, direct.u.x);
  assert.equal(JSON.stringify(S), JSON.stringify(direct.S));
  assert.equal(JSON.stringify(P.anim.path), JSON.stringify(direct.P.anim.path));
  assert.equal(P.rng.state(), direct.P.rng.state());
  if (fog) assert.ok(u.x < x, 'vẫn bị địch khuất chặn khi đi thật');
}
console.log('OK: đổi / hủy đường xem trước, đi thật như một chạm, không lộ địch trong sương');
