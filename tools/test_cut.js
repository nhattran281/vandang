// Kiểm thử tuần 10 mục 3b-2 (GDD 9, 9.3): cutscene dữ liệu + màn Hết chiến dịch + nhãn nổi không chồng nhau. Không cần trình duyệt: node tools/test_cut.js
// data/cutscenes.json hợp lệ (Save.validateCutscenes: bước theo t, cam / act / who / câu vi + en ≤ 140 ký tự) · chương cuối trỏ tới cutscene có thật ·
// Save.campaignStats (đèn lồng, tổng lượt, quân còn lại / đã mất, bỏ bản ghi công cụ 'thu') · thắng Ch.8 hiệp 2 → hết chiến dịch, số liệu đúng ·
// cutscene không có logic trận (58-cut không ghi vào S / không gọi RNG; logic 34–39 không biết G.cs) · HUD.labelSlot dời nhãn trùng ô.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_cut: quá 120 s, dừng'); process.exit(2); }, 120000).unref();
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Save, I18N } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-moc.js', '35-status.js', '35-suong.js', '35-thap.js', '35-trieu.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Save, I18N })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), cutscenes: rd('data/cutscenes.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('data/cutscenes.json hợp lệ; chương cuối trỏ tới cutscene có thật (ruoc_den)', () => {
  assert.strictEqual(Save.validateCutscenes(DATA).join('\n'), '');
  assert.ok(DATA.cutscenes[DATA.chapters.ending], 'chapters.ending');
  const c = DATA.cutscenes.ruoc_den;
  for (const a of ['procession', 'sparks', 'flare', 'rise']) assert.ok(c.steps.some(s => s.act === a), a);
  assert.ok(c.steps.filter(s => s.line != null).length <= 5, 'tối đa 5 câu');
  assert.ok(c.dur <= 25, 'ngắn (≤ 25 s)');
  for (const w in c.pose) assert.ok(['dang', 'linh', 'cuoi'].includes(w));
});
t('validateCutscenes bắt lỗi: t giảm, act lạ, who lạ, walk thiếu who, thiếu câu, câu quá 140 ký tự, cam ngoài map', () => {
  const bad = JSON.parse(JSON.stringify(DATA.cutscenes.ruoc_den));
  bad.steps = [{ t: 2, cam: [5, 9, 1], act: null }, { t: 1, cam: [20, 9, 1], who: 'khong_co', act: 'bay', line: 9 }, { t: 3, act: 'walk:1,1' }];
  const D = Object.assign({}, DATA, { cutscenes: { x: bad } }), e = Save.validateCutscenes(D).join('\n');
  for (const k of ['t phải tăng dần', 'cam', 'who lạ', 'act lạ', 'walk / face cần who', 'thiếu câu']) assert.ok(e.includes(k), k);
  const D2 = JSON.parse(JSON.stringify({ cutscenes: { ruoc_den: DATA.cutscenes.ruoc_den }, i18n: DATA.i18n })); D2.units = DATA.units; D2.i18n.en['cut.ruoc_den.0'] = 'x'.repeat(141);
  assert.ok(Save.validateCutscenes(D2).join().includes('140'));
});
t('campaignStats: đèn lồng, tổng lượt + số chương, quân còn lại / đã mất, quan tiền; bỏ bản ghi công cụ "thu"', () => {
  const C = Save.newCampaign(DATA, { seed: 1 });
  C.record = [{ chapter: 'thu', turns: 0, kept: 4 }, { chapter: 'ch1', turns: 11, kept: 0 }, { chapter: 'ch4', turns: 6, kept: 3, villages: 0 }];
  C.party = [{ tpl: 'dang' }, { tpl: 'linh' }, { tpl: 'tran', status: 'dead' }, { tpl: 'cuoi' }]; C.money = 1234;
  const s = Save.campaignStats(C);
  assert.strictEqual(JSON.stringify(s), JSON.stringify({ lanterns: 7, turns: 17, chapters: 2, alive: 3, total: 4, lost: ['tran'], money: 1234 }));
});
t('thắng Ch.8 hiệp 2 → hết chiến dịch (done, không more) và số liệu hết chiến dịch khớp bản ghi', () => {
  const CH8 = Save.chapters(DATA).findIndex(c => c.id === 'ch8'), C = Save.newCampaign(DATA, { mode: 'classic', seed: 4 });
  C.chapter = CH8; C.record = [{ chapter: 'ch4', turns: 5, kept: 2 }, { chapter: 'ch7', turns: 7, kept: 3 }];
  let S = Save.startChapter(C, DATA).S; S.turn = 9; const S2 = Save.nextRound(C, S, DATA); S2.turn = 14;
  S2.units.find(u => u.tpl === 'cuoi').dead = true; S2.units.find(u => u.tpl === 'cuoi').hp = 0;
  const N = Save.finishChapter(C, S2, DATA), st = Save.campaignStats(N);
  assert.ok(N.done && !N.more);
  assert.strictEqual(st.turns, 5 + 7 + 14); assert.strictEqual(st.chapters, 3); assert.ok(st.lost.includes('cuoi')); assert.strictEqual(st.alive, st.total - st.lost.length);
  assert.strictEqual(st.lanterns, Save.lanterns(N)); assert.ok(st.money >= 800, 'thưởng 2 hiệp 300 + 500');
});
t('cutscene không có logic trận: 58-cut không ghi vào S / không gọi RNG; logic 34–39 không biết cutscene', () => {
  const c = src('58-cut.js');
  assert.ok(!/\bS\.[a-zA-Z]+\s*=[^=]|\.rng\(|Math\.random/.test(c), '58-cut ghi vào S hoặc gọi RNG');
  assert.ok(/timeline\(\{ paused: true \}\)/.test(c) && /totalTime\(cs\.t\)/.test(c), 'Timeline dừng, tua theo đồng hồ cutscene');
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter(f => /^3[4-9]-/.test(f))) assert.ok(!/G\.cs\b|cutPose|cutStart/.test(src(f)), f);
});
t('HUD.labelSlot: nhãn trùng ô (kể cả của quân khác) dời lên; không trùng thì giữ nguyên', () => {
  const m = src('72-hud.js').match(/  labelSlot\(x, y, w, h\) \{[\s\S]*?\n  \},/)[0].replace(/^  labelSlot/, 'function labelSlot').replace(/\},$/, '}');
  const H = vm.runInNewContext(m + '\n({ labelSlot, _lab: [] })');
  const a = H.labelSlot(100, 200, 80, 17), b = H.labelSlot(130, 205, 80, 17), c = H.labelSlot(400, 200, 50, 17);
  assert.strictEqual(a, 200); assert.ok(b <= 200 - 17 + 5 && b < 190, 'nhãn thứ hai dời lên: ' + b); assert.strictEqual(c, 200);
});
t('T13-1: HUD.labelSlot không đẩy nhãn lên đè thanh mục tiêu / gợi ý (textTop); chạm trần thì dời xuống, vẫn không chồng nhau', () => {
  const m = src('72-hud.js').match(/  labelSlot\(x, y, w, h\) \{[\s\S]*?\n  \},/)[0].replace(/^  labelSlot/, 'function labelSlot').replace(/\},$/, '}');
  const H = vm.runInNewContext(m + '\n({ labelSlot, _lab: [], textTop: 150 })');
  const a = H.labelSlot(100, 120, 80, 17), b = H.labelSlot(110, 120, 80, 17);
  assert.ok(a - 17 / 2 >= 150, 'nhãn dưới mép thanh: ' + a); assert.ok(b - 17 / 2 >= 150 && Math.abs(b - a) >= 17, 'nhãn thứ hai không chồng: ' + b);
  assert.strictEqual(H.labelSlot(400, 300, 50, 17), 300, 'nhãn thấp hơn thanh giữ nguyên');
});
console.log(n + ' bài kiểm thử đạt');
