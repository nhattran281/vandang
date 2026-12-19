// Kiểm thử tuần 10 mục 3b-2 (GDD 9, 9.3): cutscene dữ liệu + màn Hết chiến dịch + nhãn nổi không chồng nhau. Không cần trình duyệt: node tools/test_cut.js
// data/cutscenes.json hợp lệ (Save.validateCutscenes: bước theo t, cam / act / who / câu vi + en ≤ 140 ký tự) · chương cuối trỏ tới cutscene có thật ·
// Save.campaignStats (đèn lồng, tổng lượt, quân còn lại / đã mất, bỏ bản ghi công cụ 'thu') · thắng Ch.8 hiệp 2 → hết chiến dịch, số liệu đúng ·
// cutscene không có logic trận (58-cut không ghi vào S / không gọi RNG; logic 34–39 không biết G.cs) · HUD.labelSlot dời nhãn trùng ô.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_cut: quá 120 s, dừng'); process.exit(2); }, 120000).unref();
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Save, I18N } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-moc.js', '35-status.js', '35-suong.js', '35-thap.js', '35-trieu.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Save, I18N })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { portraits: rd('data/portraits.json'), terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), cutscenes: rd('data/cutscenes.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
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
t('CC-4 (D1): câu khép rước đèn có 3 bản theo số đèn (0 / 1–4 / 5+), đủ vi + en ≤ 140 ký tự; validate bắt thiếu bản', () => {
  const def = DATA.cutscenes.ruoc_den, line = def.byLanterns.line;
  assert.deepStrictEqual(def.byLanterns.at, [1, 5]);
  assert.ok(def.steps.some(s => s.line === line), 'có bước nói câu khép');
  const k = n => Save.cutLineKey(def, 'ruoc_den', line, n);
  assert.strictEqual(k(0), 'cut.ruoc_den.3_0'); assert.strictEqual(k(1), 'cut.ruoc_den.3_1'); assert.strictEqual(k(4), 'cut.ruoc_den.3_1');
  assert.strictEqual(k(5), 'cut.ruoc_den.3'); assert.strictEqual(k(12), 'cut.ruoc_den.3');
  assert.strictEqual(Save.cutLineKey(def, 'ruoc_den', 0, 0), 'cut.ruoc_den.0', 'câu khác không đổi');
  assert.strictEqual(Save.cutLineKey(DATA.cutscenes.nghi_ch4 || {}, 'nghi_ch4', 1, 0), 'cut.nghi_ch4.1', 'cảnh không có byLanterns giữ khóa gốc');
  const keys = ['cut.ruoc_den.3_0', 'cut.ruoc_den.3_1', 'cut.ruoc_den.3'];
  for (const L of ['vi', 'en']) { const v = keys.map(q => DATA.i18n[L][q]); assert.strictEqual(new Set(v).size, 3, L + ': 3 câu khác nhau'); for (const x of v) assert.ok(x && x.length <= 140, L); }
  const D = JSON.parse(JSON.stringify({ cutscenes: { ruoc_den: def }, i18n: DATA.i18n })); D.units = DATA.units; delete D.i18n.en['cut.ruoc_den.3_1'];
  assert.ok(Save.validateCutscenes(D).join().includes('cut.ruoc_den.3_1'));
});
t('CC-4 (D2): 9 thẻ "sau đêm ấy…" theo chapters.epilogue; chỉ người có trong đội; người đã ngã → câu tưởng niệm', () => {
  const ep = DATA.chapters.epilogue;
  assert.strictEqual(ep.length, 9); assert.strictEqual(new Set(ep).size, 9);
  const joined = Save.chapters(DATA).flatMap(c => c.join || []);
  for (const tpl of ep) { assert.ok(joined.includes(tpl), tpl + ' có gia nhập'); for (const L of ['vi', 'en']) { const v = DATA.i18n[L]['end.card.' + tpl]; assert.ok(v && v.length <= 140, L + ' end.card.' + tpl); } }
  for (const tpl of joined) assert.ok(ep.includes(tpl), 'thiếu thẻ cho ' + tpl);
  for (const L of ['vi', 'en']) { const m = DATA.i18n[L]['end.mem']; assert.ok(m.includes('{name}') && m.replace(/\{name\}/g, 'Lam Thủy').length <= 140, L + ' end.mem'); }
  const C = Save.newCampaign(DATA, { mode: 'classic', seed: 1 });
  C.party = [{ tpl: 'meo' }, { tpl: 'dang' }, { tpl: 'tran', status: 'dead' }, { tpl: 'linh' }];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(Save.endCards(C, DATA))), [{ tpl: 'dang', dead: false }, { tpl: 'linh', dead: false }, { tpl: 'tran', dead: true }, { tpl: 'meo', dead: false }]);
  assert.strictEqual(Save.endCards({ party: [] }, DATA).length, 0);
  I18N.setLang('vi'); assert.ok(I18N.t('end.mem', { name: 'Trấn' }).startsWith('Trấn ')); I18N.setLang('vi');
});
t('CC-4: màn Hết chiến dịch vẽ một thẻ, ◀ ▶ khi có hơn 1 thẻ, bỏ thẻ khi không đủ chỗ; 58-cut gắn thẻ + câu khép theo đèn; 90-main đổi thẻ vòng tròn', () => {
  const m = src('72-hud.js').match(/  endCard\(c, E, x, top, w, bottom, d, pad\) \{[\s\S]*?\n  \},/)[0].replace(/^  endCard/, 'function endCard').replace(/\},$/, '}');
  const H = vm.runInNewContext(m + '\n({ endCard, btns: [], panels: [], texts: [], wrap(c, s, w) { const o = []; for (let i = 0; i < s.length; i += 40) o.push(s.slice(i, i + 40)); return o; }, panel(c, x, y, w, h) { this.panels.push([y, h]); }, fitText(c, s) { this.texts.push(s); }, button(c, l, a) { this.btns.push({ act: a }); } })',
    { Txt: { unit: t => t.toUpperCase() }, T: (k, o) => k + (o ? JSON.stringify(o) : ''), Math });
  const c = {}, E = { cards: [{ tpl: 'dang', dead: false }, { tpl: 'tran', dead: true }], card: 1 };
  H.endCard(c, E, 0, 100, 1000, 2400, 3, 30);
  assert.strictEqual(H.panels.length, 1); assert.strictEqual(H.btns.map(b => b.act).join(), 'ket_truoc,ket_sau');
  assert.ok(H.texts.some(s => s.startsWith('end.mem')), 'người đã ngã dùng câu tưởng niệm'); assert.ok(H.panels[0][0] + H.panels[0][1] <= 2400);
  H.btns.length = 0; H.panels.length = 0; H.endCard(c, E, 0, 100, 1000, 150, 3, 30);
  assert.strictEqual(H.panels.length + H.btns.length, 0, 'không đủ chỗ thì bỏ');
  H.endCard(c, { cards: [{ tpl: 'dang', dead: false }], card: 0 }, 0, 100, 1000, 2400, 3, 30);
  assert.strictEqual(H.btns.length, 0, '1 thẻ: không có ◀ ▶'); assert.ok(H.texts.includes('end.card.dang'));
  const cut = src('58-cut.js'), main = src('90-main.js');
  assert.ok(/Save\.endCards\(G\.campaign, DATA\)/.test(cut) && /Save\.cutLineKey\(cs\.def/.test(cut));
  assert.ok(/act === 'ket_truoc' \|\| act === 'ket_sau'/.test(main) && /% n/.test(main));
});
t('CC-7: hộp thoại có chân dung người nói (ảnh dựng từ mô hình 3D), lời kể / mẫu lạ / không dựng được ảnh thì như cũ', () => {
  const body = src('72-hud.js'), grab = re => body.match(re)[0].replace(/\},$/, '}');
  const code = ['talkPicSize\\(who, w, d\\) \\{[\\s\\S]*?\\n  \\},', 'talkPic\\(who\\) \\{[\\s\\S]*?\\n  \\},', 'talkH\\(c, line, W, d, sl, sr, pad\\) \\{[\\s\\S]*?\\n  \\},', 'talk\\(c, line, bottom, W, d, sl, sr, pad\\) \\{[\\s\\S]*?\\n  \\},']
    .map(r => grab(new RegExp('  ' + r)).replace(/^  /, '')).join(',\n');
  const mk = pp => {
    const ops = [];
    const c = { font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, fillRect: (x, y, w, h) => ops.push(['rect', x, y, w, h]), strokeRect: (x, y, w, h) => ops.push(['frame', x, y, w, h]), drawImage: (i, ...a) => ops.push(a.length === 8 ? ['img', a[4], a[5], a[6], a[7], a[2] === a[3] && a[2] < 128] : ['img', a[0], a[1], a[2], a[3]]), fillText: (s, x, y) => ops.push(['text', s, x, y]) };
    class Image { set src(v) { this.complete = true; this.naturalWidth = 128; } }
    const H = vm.runInNewContext('({' + code + ', speaker(w) { return w ? w.toUpperCase() : null; }, wrap(c, s, w) { const o = []; for (let i = 0; i < s.length; i += Math.max(1, Math.floor(w / 9))) o.push(s.slice(i, i + Math.floor(w / 9))); return o; }, panel(c, x, y, w, h) { this.box = [x, y, w, h]; } })',
      Object.assign({ DATA, Image, Math }, pp === undefined ? {} : { prepPortrait: pp }));
    return { H, c, ops };
  };
  const noArt = Object.keys(DATA.units.templates).find(k => !DATA.portraits.img[k]);   // một mẫu chưa có ảnh vẽ (dân, lính…)
  const d = 3, pad = 30, W = 390 * d, text = 'Lẫy của nhà tôi. Viện giữ ba đời, về tay tôi được một đêm.';
  let { H, c, ops } = mk(tpl => 'data:' + tpl);
  const ps = H.talkPicSize('hung_no', 460 * d, d); assert.ok(ps >= 48 * d, 'ô chân dung ≥ 48 px');
  const y = H.talk(c, { who: 'hung_no', text }, 2000, W, d, 0, 0, pad);
  assert.ok(ops.some(o => o[0] === 'img' && o[3] === ps && o[4] === ps && o[5] === undefined), 'Hùng Nỏ: ảnh vẽ vuông, vẽ nguyên ô');
  const tx = ops.filter(o => o[0] === 'text').map(o => o[2]); assert.ok(tx.every(x => x >= H.box[0] + pad + ps), 'chữ nằm bên phải chân dung');
  assert.ok(H.box[3] >= pad * 2 + ps && Math.abs(H.box[3] - H.talkH(c, { who: 'hung_no', text }, W, d, 0, 0, pad)) < 1e-6 && y === 2000 - H.box[3], 'talkH khớp talk');
  ops.length = 0; H.talk(c, { who: null, text }, 2000, W, d, 0, 0, pad);
  assert.ok(!ops.some(o => o[0] === 'img' || o[0] === 'frame'), 'lời kể: không chân dung');
  ops.length = 0; H.talk(c, { who: 'khong_co_mau', text }, 2000, W, d, 0, 0, pad); assert.ok(!ops.some(o => o[0] === 'img'), 'mẫu lạ: không chân dung');
  ({ H, c, ops } = mk(undefined)); H.talk(c, { who: noArt, text }, 2000, W, d, 0, 0, pad); assert.ok(!ops.some(o => o[0] === 'img' || o[0] === 'frame'), 'không có prepPortrait, chưa có ảnh vẽ: như cũ');
  ({ H, c, ops } = mk(() => { throw new Error('no webgl'); })); H.talk(c, { who: noArt, text }, 2000, W, d, 0, 0, pad);
  assert.ok(!ops.some(o => o[0] === 'img') && ops.some(o => o[0] === 'frame'), 'dựng ảnh lỗi: chỉ khung, không vỡ');
  ({ H, c, ops } = mk(tpl => 'x')); assert.strictEqual(H.talkPicSize('dang', 200 * d, d), 0, 'hộp hẹp: bỏ chân dung');
  // ảnh Codex vẽ (data/portraits.json) được ưu tiên, vẽ nguyên ô (không cắt); nhân vật chưa có ảnh vẫn dùng ảnh 3D
  assert.ok(DATA.portraits && DATA.portraits.img.dang && DATA.portraits.img.linh, 'có ảnh Đăng, Linh');
  let calls = []; ({ H, c, ops } = mk(tpl => { calls.push(tpl); return 'data:' + tpl; }));
  H.talk(c, { who: 'dang', text }, 2000, W, d, 0, 0, pad);
  assert.ok(ops.some(o => o[0] === 'img' && o[5] === undefined) && !calls.includes('dang'), 'Đăng: ảnh vẽ, không cắt, không dựng 3D');
  ops.length = 0; H.talk(c, { who: noArt, text }, 2000, W, d, 0, 0, pad);
  assert.ok(calls.includes(noArt) && ops.some(o => o[0] === 'img' && o[5] === true), noArt + ': chưa có ảnh vẽ → ảnh 3D cắt nửa trên');
  ({ H, c, ops } = mk(undefined)); H.talk(c, { who: 'linh', text }, 2000, W, d, 0, 0, pad); assert.ok(ops.some(o => o[0] === 'img'), 'không có WebGL vẫn có ảnh vẽ');
});
t('CC-7: data/portraits.json — mỗi ảnh là WebP nhúng của một mẫu có thật, vuông, nhẹ (≤ 12 KB mỗi ảnh, tổng ≤ 120 KB)', () => {
  const P = rd('data/portraits.json').img; let tot = 0;
  for (const k in P) {
    assert.ok(DATA.units.templates[k], 'mẫu lạ ' + k); assert.ok(/^data:image\/webp;base64,/.test(P[k]), k);
    const b = Buffer.from(P[k].split(',')[1], 'base64'); tot += b.length; assert.ok(b.length <= 12 * 1024, k + ' nặng ' + b.length);
    assert.strictEqual(b.slice(0, 4).toString(), 'RIFF'); assert.strictEqual(b.slice(8, 12).toString(), 'WEBP');
  }
  assert.ok(tot <= 120 * 1024, 'tổng ' + tot);
  for (const k of [...DATA.chapters.epilogue, 'vo_minh']) assert.ok(P[k], 'thiếu chân dung vẽ cho ' + k);   // 9 người trong đội + Vô Minh (PR #116)
});
console.log(n + ' bài kiểm thử đạt');
