// ===== Vân Đăng · Test camera nhìn xuyên vật che (tuần 7 mục 4) =====
// Kiểm tĩnh (không cần trình duyệt): camElevNeed (35-board) chọn góc ngẩng đủ để mọi ô Ch.1–3 chạm được ở màn dọc và ngang;
// góc chỉ tăng khi cần (Ch.1–2 giữ 38°/50°), tăng ít (≤ 10°); shader thế giới có đục lỗ nhìn xuyên; logic không biết camera.
// Ảnh so sánh tắt/bật: tools/shot_camera.js · chạm mọi ô trong trình duyệt: tools/qa_mobile.js.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const board = src('35-board.js'), board0 = board.slice(0, board.indexOf('function buildGridBoard'));
const X = vm.runInNewContext(['05-i18n.js', '34-core.js'].map(src).join('\n') + '\nconst PI = Math.PI;\n' + board0 + '\n({ Core, camElevNeed, standY, tileWorld, worldTile })', {});
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), maps: {} };
const deg = r => Math.round(r * 1800 / Math.PI) / 10, R = d => d * Math.PI / 180;
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const maps = { ch1: 'lang_chai', ch2: 'ben_do', ch3: 'rung_co_thu' }, S = {};
for (const k in maps) S[k] = X.Core.loadMap(rd('data/maps/' + maps[k] + '.json'), DATA);
// Mô phỏng pickTile (90-main) với tia song song của camera trực giao: ô (x, y) có tự chạm trúng chính nó không.
const hidden = (M, yaw, e) => { const out = [], lv = [...new Set(M.tiles.map(q => X.standY(M, q.x, q.y)))].sort((a, b) => b - a);
  const dx = Math.cos(e) * Math.sin(yaw), dz = Math.cos(e) * Math.cos(yaw), dy = Math.sin(e);
  for (const q of M.tiles) { const w = X.tileWorld(M, q.x, q.y), y0 = X.standY(M, q.x, q.y);
    for (const y of lv) { const k = (y - y0) / dy, p = X.worldTile(M, w.x + dx * k, w.z + dz * k);
      if (X.Core.inside(M, p.x, p.y) && Math.abs(X.standY(M, p.x, p.y) - y) < 1e-4) { if (p.x !== q.x || p.y !== q.y) out.push([q.x, q.y]); break; } } }
  return out; };
const VIEWS = { doc: [.22, 50], ngang: [Math.PI / 4, 38] };
t('góc cũ: Ch.3 màn ngang có ô bị sườn che (bài toán của tuần 6), Ch.1–2 không', () => {
  const h3 = hidden(S.ch3, Math.PI / 4, R(38)); assert.ok(h3.length >= 6, 'Ch.3 phải có ô bị che ở 38°: ' + h3.length);
  assert.ok(h3.every(([x]) => x === 8), 'ô bị che đều ở cột 8: ' + JSON.stringify(h3));
  for (const k of ['ch1', 'ch2']) for (const v in VIEWS) assert.strictEqual(hidden(S[k], VIEWS[v][0], R(VIEWS[v][1])).length, 0, k + ' ' + v);
});
t('camElevNeed: mọi ô Ch.1–3 chạm được ở cả màn dọc và ngang', () => {
  for (const k in S) for (const v in VIEWS) { const [yaw, e0] = VIEWS[v], e = X.camElevNeed(S[k], yaw, R(e0));
    assert.deepStrictEqual(hidden(S[k], yaw, e), [], `${k} ${v} ở ${deg(e)}°`); console.log(`   ${k} ${v}: ${deg(e)}°`); }
});
t('chỉ ngẩng khi cần và ngẩng ít: Ch.1–2 giữ nguyên, Ch.3 ngang ≤ 48°', () => {
  for (const k of ['ch1', 'ch2']) for (const v in VIEWS) assert.strictEqual(deg(X.camElevNeed(S[k], VIEWS[v][0], R(VIEWS[v][1]))), VIEWS[v][1], k + ' ' + v);
  const e = deg(X.camElevNeed(S.ch3, Math.PI / 4, R(38))); assert.ok(e > 38 && e <= 48, 'Ch.3 ngang ' + e);
});
t('shader thế giới đục lỗ nhìn xuyên (world + deco), cập nhật mỗi khung, tắt ở màn chính / màn chương', () => {
  const g = src('10-gfx.js'), m = src('90-main.js');
  assert.ok(/uSee: \{ value: \[/.test(g) && g.includes('float cwSee(') && g.includes('discard'), 'thiếu cwSee trong 10-gfx');
  assert.ok(/if \(world\) \{ sh\.uniforms\.uSee/.test(g), 'uniform nhìn xuyên chỉ cho vật liệu thế giới');
  assert.ok(/applyCamera\(\); updateSee\(\); renderFrame\(\)/.test(m), 'updateSee phải chạy sau applyCamera, trước renderFrame');
  assert.ok(/G\.title \|\| G\.intro \|\| G\.seeOff \? \[\]/.test(m), 'tắt ở màn chính / màn chương');
});
t('logic (34–39) không biết camera / nhìn xuyên', () => {
  for (const f of ['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'])
    assert.ok(!/camElev|uSee|seeTargets|CAM\./.test(src(f)), f);
});
console.log(`${n} bài kiểm thử đạt`);
