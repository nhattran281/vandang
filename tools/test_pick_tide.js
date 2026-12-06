// ===== Vân Đăng · Test chạm ô khi thủy triều (tuần 12, sửa bot Ch.8 kẹt) — không cần trình duyệt: node tools/test_pick_tide.js =====
// Lỗi gốc: pickTile (90-main) thử các mặt ô theo danh sách cao độ đệm MỘT lần (S._pickLv, tính ở lượt 1 khi chưa ngập).
// standY đổi theo triều (ô ngập hạ 0,05) → từ lượt triều lên, ô ngập có cao độ không còn trong danh sách → pickTile trả null,
// bot "không chạm được ô", chọn mục tiêu / ô đích hụt → "kẹt sau hành động". Người chơi thật cũng chạm hụt ở ô ngập.
// Kiểm: (1) tái hiện — danh sách cao độ đệm ở lượt 1 THIẾU ô ngập ở lượt triều cao; (2) pickLevels (35-board) tính theo trạng thái hiện tại
// phủ mọi ô ở mọi mức triều; (3) mô phỏng pickTile (tia thẳng xuống từ trên) chạm đúng chính ô đó, kể cả (5,8) / (8,9) của Ch.8.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'), rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const board = src('35-board.js'), board0 = board.slice(0, board.indexOf('function buildGridBoard'));
const X = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-moc.js', '35-status.js', '35-suong.js', '35-thap.js', '35-trieu.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\nconst PI = Math.PI;\n' + board0 + '\n({ Core, Save, I18N, standY, pickLevels, tileWorld, worldTile })', {});
const { Core, Save, I18N, standY, pickLevels, tileWorld, worldTile } = X;
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const CH8 = Save.chapters(DATA).findIndex(c => c.id === 'ch8');
const start = () => { const C = Save.newCampaign(DATA, { mode: 'casual', seed: 8 }); C.chapter = CH8; C.record = [{ kept: 3, villages: 0 }, { kept: 3, villages: 0 }]; return Save.startChapter(C, DATA).S; };
const turnTo = (S, k) => { S.turn = k; Core.envPhaseStart(S, 'ta', DATA); };
// pickTile của 90-main, tia thẳng xuống (đủ để kiểm cao độ): thử từng mức y từ cao xuống thấp, mặt đầu tiên khớp ô thì trúng.
const pick = (S, lv, wx, wz) => { const p = worldTile(S, wx, wz); for (const y of lv) if (Core.inside(S, p.x, p.y) && Math.abs(standY(S, p.x, p.y) - y) < 1e-4) return p; return null; };

t('tái hiện: danh sách cao độ đệm ở lượt 1 (bản cũ) thiếu ô ngập khi triều lên', () => {
  const S = start(), cached = pickLevels(S);   // bản cũ: tính một lần ở đây rồi giữ suốt trận
  turnTo(S, 4);   // đỉnh triều
  const miss = S.tiles.filter(q => !cached.some(y => Math.abs(y - standY(S, q.x, q.y)) < 1e-4)).map(q => [q.x, q.y]);
  assert.ok(miss.length > 0, 'triều cao phải có ô ngập mà bản đệm cũ không chạm được');
  console.log('   ô không chạm được với bản đệm cũ ở lượt 4:', miss.length, JSON.stringify(miss.slice(0, 6)));
});
t('pickLevels theo trạng thái hiện tại: mọi ô có mức cao độ ở mọi lượt (triều lên rồi rút)', () => {
  const S = start();
  for (let k = 1; k <= 9; k++) { turnTo(S, k); const lv = pickLevels(S);
    for (const q of S.tiles) assert.ok(lv.some(y => Math.abs(y - standY(S, q.x, q.y)) < 1e-4), `lượt ${k} ô (${q.x},${q.y}) thiếu mức`);
    assert.strictEqual(JSON.stringify(lv), JSON.stringify([...lv].sort((a, b) => b - a)), 'giảm dần'); }
});
t('chạm đúng từng ô ở mọi lượt (mô phỏng pickTile), gồm (5,9), (5,8), (8,9) của Ch.8', () => {
  const S = start();
  for (let k = 1; k <= 9; k++) { turnTo(S, k); const lv = pickLevels(S);
    for (const q of S.tiles) { const w = tileWorld(S, q.x, q.y), p = pick(S, lv, w.x, w.z);
      assert.ok(p && p.x === q.x && p.y === q.y, `lượt ${k} không chạm được (${q.x},${q.y})`); } }
});
console.log(`\n${n} bài kiểm thử chạm ô khi triều đều qua.`);
