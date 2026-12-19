// Kiểm thử đa ngôn ngữ (GDD 12.1, tuần 6 mục 2) không cần trình duyệt: node tools/test_i18n.js
// - vi.json và en.json có cùng bộ khóa, không chuỗi rỗng, cùng tham số {…}.
// - Mọi id trong dữ liệu (quân, class, vũ khí, loại, khắc chế, kỹ năng, tài nguyên, địa hình, map, trạng thái, chương + hội thoại + gợi ý) có chữ ở cả 2 ngôn ngữ.
// - Không còn chữ cứng: mã nguồn (src/*.js, shell.html) không có chuỗi chữ có dấu ngoài thông báo lỗi cho người làm game; dữ liệu JSON không còn trường chữ.
// - Mọi khóa T('...') viết thẳng trong mã đều có trong từ điển; tên tiếng Anh đúng bảng 12.1; câu hội thoại ≤ 140 ký tự ở mọi ngôn ngữ.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const rd = p => JSON.parse(read(p));
const { I18N, T, Txt, Core, Save } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(f => read('src/' + f)).join('\n') + '\n({ I18N, T, Txt, Core, Save })', {});
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {} };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
const LANGS = fs.readdirSync(path.join(ROOT, 'data/i18n')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();
const DICT = {}; for (const l of LANGS) DICT[l] = rd(`data/i18n/${l}.json`);
DATA.i18n = DICT; I18N.load(DICT);
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const keysOf = l => Object.keys(DICT[l]).filter(k => k[0] !== '_');
const params = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();

t('có tiếng Việt + tiếng Anh; I18N.LANGS khớp file trong data/i18n', () => {
  eq(LANGS, ['en', 'vi']); eq(I18N.LANGS.slice().sort(), LANGS);
});
t('mọi khóa có đủ ở cả 2 ngôn ngữ, không rỗng, cùng tham số', () => {
  const vi = keysOf('vi'), en = keysOf('en');
  eq(vi.filter(k => !en.includes(k)), [], 'thiếu ở en'); eq(en.filter(k => !vi.includes(k)), [], 'thiếu ở vi');
  for (const l of LANGS) for (const k of keysOf(l)) assert.ok(typeof DICT[l][k] === 'string' && DICT[l][k].trim(), `${l} ${k} rỗng`);
  for (const k of vi) eq(params(DICT.en[k]), params(DICT.vi[k]), 'tham số lệch ở ' + k);
});

// ---------- Mọi id trong dữ liệu có chữ ----------
function dataKeys() {
  const K = [], U = DATA.units.templates, W = DATA.weapons, S = DATA.skills;
  for (const id in U) K.push(`unit.${id}.name`, `unit.${id}.title`);
  for (const id in DATA.classes.classes) K.push(`class.${id}`);
  for (const id in W.items) K.push(`weapon.${id}`);
  for (const id in W.types) K.push(`wtype.${id}`);
  for (const id in W.effectiveness) if (id[0] !== '_') K.push(`eff.${id}`);
  for (const id in S.skills) K.push(`skill.${id}.name`, `skill.${id}.desc`);
  for (const id in S.resources) K.push(`res.${id}`);
  for (const c in DATA.terrain.tiles) K.push(`terrain.${DATA.terrain.tiles[c].id}`);
  for (const id in DATA.maps) K.push(`map.${id}`);
  for (const id of Core.STATUS_IDS) K.push(`status.${id}`);
  for (const k of [...Core.STAT_KEYS, 'hit', 'avo', 'crit']) K.push(`stat.${k}`);
  for (const ty of Core.WIN_TYPES) K.push(`outcome.win.${ty}`);
  for (const sd of ['ta', 'dich', 'npc']) K.push(`side.${sd}`, `sideShort.${sd}`);
  for (const ch of Save.chapters(DATA)) {
    K.push(`ch.${ch.id}.title`);
    for (const kind of ['intro', 'outro']) (ch[kind] || []).forEach((l, i) => K.push(`ch.${ch.id}.${kind}.${i}`));
    for (const h of (ch.tutorial && ch.tutorial.hints) || []) K.push(`ch.${ch.id}.hint.${h}`);
    const G = Core.normalizeGoal(ch.win, ch.lose);
    for (const c of G.win.concat(G.lose)) if (c.textKey) K.push(`goal.custom.${c.textKey}`);
  }
  for (const m of Object.values(DATA.maps)) for (const e of (m.roster || {}).C || []) { if (e && typeof e === 'object' && e.tien) { K.push('money.n'); continue; } const id = Core.rosterTpl(e); K.push(DATA.weapons.items[id] ? `weapon.${id}` : `item.${id}`); }   // đồ trong rương ({ tien } = quan tiền, tuần 9 mục 3)
  return K;
}
t('mọi id trong dữ liệu có chữ ở cả 2 ngôn ngữ (quân, class, vũ khí, kỹ năng, địa hình, map, trạng thái, chương…)', () => {
  const K = dataKeys(); assert.ok(K.length > 150, K.length);
  for (const l of LANGS) { const miss = K.filter(k => !I18N.has(k, l)); eq(miss, [], l + ' thiếu'); }
});
t('chương: chapters.json hợp lệ cả phần chữ (validateCampaign kiểm khóa i18n + độ dài ≤ 140)', () => {
  eq(Save.validateCampaign(DATA), []);
  const D = JSON.parse(JSON.stringify(DATA)); D.i18n.en['ch.ch2.intro.1'] = 'x'.repeat(141); delete D.i18n.vi['ch.ch3.outro.0'];
  const errs = Save.validateCampaign(D); assert.strictEqual(errs.length, 2, errs.join('\n'));
  for (const l of LANGS) for (const k of keysOf(l)) if (/^ch\.\w+\.(intro|outro|hint)\./.test(k)) assert.ok(DICT[l][k].length <= 140, `${l} ${k} dài ${DICT[l][k].length}`);
});
t('gợi ý hint.* ngắn, mỗi câu một chỉ dẫn (T13-22): ≤ 60 ký tự ở mọi ngôn ngữ, không ghép " · " (trừ hậu tố tốc độ)', () => {
  const SUFFIX = ['hint.ffX', 'hint.ffSkip'], hk = keysOf('vi').filter(k => /^hint\./.test(k)); assert.ok(hk.length >= 40, hk.length);
  for (const l of LANGS) for (const k of hk) {
    const s = DICT[l][k], n = Array.from(s).length;
    assert.ok(n <= 60, `${l} ${k} dài ${n} > 60: ${s}`);
    if (!SUFFIX.includes(k)) assert.ok(!s.includes(' · '), `${l} ${k} còn ghép 2 chỉ dẫn bằng " · ": ${s}`);
  }
});

// ---------- Không còn chữ cứng ----------
// Tách chuỗi ('…' "…" `…`) khỏi mã JS, bỏ chú thích. Trả về [{ s, line }]. (Đủ dùng cho mã của dự án: regex trong mã không chứa dấu nháy.)
function strings(code) {
  const out = []; let i = 0, line = 1;
  const nl = c => { if (c === '\n') line++; };
  while (i < code.length) {
    const c = code[i], d = code[i + 1];
    if (c === '/' && d === '/') { while (i < code.length && code[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i += 2; while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) nl(code[i++]); i += 2; continue; }
    if (c === "'" || c === '"' || c === '`') {
      const q = c, l0 = line; let s = ''; i++;
      while (i < code.length && code[i] !== q) {
        if (code[i] === '\\') { s += code[i] + code[i + 1]; i += 2; continue; }
        if (q === '`' && code[i] === '$' && code[i + 1] === '{') { let depth = 1; i += 2; s += '${…}'; while (i < code.length && depth) { if (code[i] === '{') depth++; else if (code[i] === '}') depth--; nl(code[i]); i++; } continue; }
        nl(code[i]); s += code[i++];
      }
      i++; out.push({ s, line: l0 }); continue;
    }
    nl(c); i++;
  }
  return out;
}
const LETTER = /[^\x00-\x7F]/u, isWord = s => [...s].some(ch => LETTER.test(ch) && /\p{L}/u.test(ch));   // chữ cái ngoài ASCII (có dấu…); ký hiệu ◀ ▶ · × – ✗ ⚠ thì được
// Dòng dành cho người làm game (kiểm tra dữ liệu, lỗi nội bộ), không hiện cho người chơi: được viết tiếng Việt.
const DEV = /errs\.push|fail\(errs|throw new Error|error:|errors\.push|\[dev\]/;
t('mã nguồn không còn chữ cứng cho người chơi (chỉ còn thông báo lỗi cho người làm game)', () => {
  const bad = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter(f => f.endsWith('.js'))) {
    const code = read('src/' + f), lines = code.split('\n');
    for (const { s, line } of strings(code)) if (isWord(s) && !DEV.test(lines[line - 1])) bad.push(`${f}:${line}: ${s.slice(0, 60)}`);
  }
  eq(bad, []);
});
t('shell.html: tiêu đề, mô tả, màn tải lấy từ data/i18n (không chữ cứng)', () => {
  const sh = read('src/shell.html').replace(/<!--[\s\S]*?-->/g, '');
  const text = sh.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<script>[\s\S]*?<\/script>/g, '');
  assert.ok(!isWord(text), 'còn chữ có dấu trong shell.html');
  for (const k of ['game.title', 'boot.loading', 'boot.description', 'boot.fail']) for (const l of LANGS) assert.ok(I18N.has(k, l), k);
});
t('dữ liệu JSON không còn trường chữ (name/title/desc/text) hay chuỗi có dấu ngoài ghi chú _…', () => {
  const bad = [];
  const walk = (o, where) => {
    if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${where}[${i}]`));
    if (o && typeof o === 'object') for (const k in o) { if (k[0] === '_') continue; if (['name', 'title', 'desc', 'text'].includes(k)) bad.push(`${where}.${k}`); walk(o[k], `${where}.${k}`); }
    else if (typeof o === 'string' && isWord(o)) bad.push(`${where} = ${o}`);
  };
  for (const f of ['terrain', 'units', 'classes', 'weapons', 'skills', 'ai', 'chapters']) walk(DATA[f], f);
  for (const id in DATA.maps) walk(DATA.maps[id], 'map ' + id);
  eq(bad, []);
});
t('mọi khóa T(\'…\') / T("…") viết thẳng trong mã đều có trong từ điển', () => {
  const miss = new Set();
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter(f => f.endsWith('.js'))) {
    const code = read('src/' + f);
    for (const m of code.matchAll(/\bT\(\s*'([\w.]+)'/g)) if (!/\.$/.test(m[1]) && !I18N.has(m[1], 'vi')) miss.add(f + ': ' + m[1]);   // 'unit.' + id: tiền tố động, kiểm ở bài trên
    for (const m of code.matchAll(/'((?:btn|hint|fc|fx|rule|settings|save\.err|battle|skill|banner|result|intro|title|info|level)\.[\w.]+)'/g)) if (!/\.$/.test(m[1]) && !I18N.has(m[1], 'vi')) miss.add(f + ': ' + m[1]);
  }
  eq([...miss], []);
});

// ---------- Tra chữ ----------
t('I18N: tham số, thiếu khóa thì lấy tiếng Việt rồi tới khóa; chọn ngôn ngữ mặc định', () => {
  I18N.setLang('en'); assert.strictEqual(T('banner.turn', { n: 3 }), 'Turn 3 · Allies');
  I18N.setLang('vi'); assert.strictEqual(T('banner.turn', { n: 3 }), 'Lượt 3 · Phe ta');
  const D = JSON.parse(JSON.stringify(DICT)); delete D.en['btn.wait']; I18N.load(D); I18N.setLang('en');
  assert.strictEqual(T('btn.wait'), 'Chờ'); assert.strictEqual(T('khong.co'), 'khong.co');
  I18N.load(DICT); assert.ok(!I18N.setLang('zh')); I18N.setLang('vi');
  eq([I18N.pick('en', 'vi-VN'), I18N.pick(null, 'vi-VN'), I18N.pick(null, 'en-US'), I18N.pick('xx', 'fr'), I18N.pick(null, '')], ['en', 'vi', 'en', 'en', 'vi']);
});
t('tên tiếng Anh theo bảng GDD 12.1 (tên thuần, không phải tên Việt bỏ dấu)', () => {
  I18N.setLang('en'); eq([T('game.title'), T('game.short')], ['Mist & Lantern Chronicle', 'Mist & Lantern']);   // chốt tạm 29/11
  eq(['dang', 'linh', 'tran', 'cuoi', 'hung_no'].map(id => Txt.unit(id)), ['Lucian', 'Ember', 'Garrick', 'Jack', 'Tell']);
  eq([Txt.title('dang'), Txt.title('linh'), Txt.title('cuoi')], ['the Lamp Warden', 'the Living Lamp', 'the Teller of Tall Tales']);
  eq(['ma_da', 'ma_tranh', 'hum_tinh', 'ma_de'].map(id => Txt.unit(id)), ['Riverwraith', 'Tiger Thrall', 'Tiger Spirit', 'Mara']);
  // không có tên Việt bỏ dấu trong chữ tiếng Anh
  const viet = /\b(Dang|Linh|Tran|Cuoi|Hung No|Meo|Su Khong|Lam Thuy|Son Nhan|Vo Minh|Dang Vien|Ma da|Hum tinh)\b/;
  for (const k of keysOf('en')) if (!/^game\./.test(k) && !/^boot\./.test(k)) assert.ok(!viet.test(DICT.en[k]), `en ${k}: ${DICT.en[k]}`);
  I18N.setLang('vi');
});
t('Txt: mục tiêu, lý do thắng/thua, tên vũ khí/kỹ năng đổi theo ngôn ngữ', () => {
  const C = Save.newCampaign(DATA, { seed: 3 }), S = Save.startChapter(C, DATA).S;
  I18N.setLang('vi'); eq(Txt.goal(S.goal), { win: 'Đưa Đăng và Linh lên thuyền', lose: 'Đăng hoặc Linh ngã' });
  I18N.setLang('en'); eq(Txt.goal(S.goal), { win: 'Get Lucian and Ember onto the boat', lose: 'Lucian or Ember falls' });
  const linh = S.units.find(u => u.tpl === 'linh');
  assert.strictEqual(Txt.outcome({ win: false, type: 'lord', uid: linh.uid }, S), 'Ember has fallen');
  assert.strictEqual(Txt.outcome({ win: false, type: 'turns', limit: 12 }, S), 'Over 12 turns');
  assert.strictEqual(Txt.outcome({ win: true, type: 'area' }, S), 'The whole party made it');
  const dang = S.units.find(u => u.tpl === 'dang');
  eq([Txt.weapon(dang.weapon), Txt.weapon({ skill: 'hoa' }), Txt.skill('hat_xam'), Txt.res('nhip_dan'), Txt.chapter('ch2')], ['Iron Sword', 'Flame', 'Street Ballad', 'Tempo', 'Ch.2 — The Misty Ferry']);
  I18N.setLang('vi'); eq([Txt.weapon(dang.weapon), Txt.skill('hat_xam'), Txt.chapter('ch2')], ['Kiếm sắt', 'Hát Xẩm', 'Ch.2 — Bến Đò Sương']);
});
t('dịch tiếng Anh Ch.1–5 đủ hội thoại mở/kết và gợi ý, không còn chữ tiếng Việt', () => {
  let lines = 0;
  for (const ch of Save.chapters(DATA)) for (const kind of ['intro', 'outro']) (ch[kind] || []).forEach((l, i) => { const s = DICT.en[`ch.${ch.id}.${kind}.${i}`]; assert.ok(s && !isWord(s.replace(/[…—’]/g, '')), s); lines++; });
  for (const ch of Save.chapters(DATA)) for (const r of ch.rounds || []) for (const kind of ['intro', 'outro']) (r[kind] || []).forEach((l, i) => { const s = DICT.en[`ch.${ch.id}.${r.id}.${kind}.${i}`]; assert.ok(s && !isWord(s.replace(/[…—’]/g, '')), s); lines++; });   // câu riêng của hiệp (tuần 10 mục 3b)
  assert.strictEqual(lines, 106);   // CT-C2-D3: Ch.8 kết hiệp 1 +1, kết hiệp 2 +2 (lẫy nỏ) · CT-B1: Ch.4 kết +4 (Vô Minh) · Ch.1–3: 24 câu (Ch.1 đêm còn 3 mở + 3 kết) · Ch.4 (tuần 9): +10 · Ch.5 (tuần 9 mục 4): +11 · Ch.6 (tuần 10 mục 1): +15 · Ch.7 (tuần 10 mục 2): +12 · Ch.8 hiệp 1 (tuần 10 mục 3a): +10 · Ch.8 hiệp 2 kết game (mục 3b): +6 · T13-6/7/8: +6 (Ch.4 Mèo chặn lời Cuội +1, Ch.7 cảnh Linh – Đăng +2, Ch.8 Vô Minh / Đăng +2, Ngư tinh +1) · CT-D4: +5 (bài ru của mẹ Linh +3, Vô Minh thả đèn +2)
  for (const k of keysOf('en')) if (!/^game\./.test(k) && !/^boot\./.test(k)) assert.ok(!isWord(DICT.en[k].replace(/[…—’×→▶◀▲·⚠–−]/g, '')), `en ${k} còn chữ có dấu: ${DICT.en[k]}`);
});
t('logic không ghép chữ: đơn vị/vũ khí không có name; outcome không có reason', () => {
  const C = Save.newCampaign(DATA, { seed: 3 }), S = Save.startChapter(C, DATA).S;
  for (const u of S.units) { assert.ok(!('name' in u) && !('title' in u), u.tpl); for (const w of u.inventory) assert.ok(!('name' in w), w.id); }
  assert.ok(!('name' in S) && !('chapterName' in S));
  S.units.find(u => u.tpl === 'linh').hp = 0; const o = Core.outcome(S); eq(Object.keys(o).sort(), ['type', 'uid', 'win']);
});

t('audit: hai bản phát hành đủ khóa và khớp tham số', () => {
  const { audit } = require('./i18n_audit');
  const { missingEn, missingVi, parameterMismatches } = audit(DICT.vi, DICT.en);
  assert.deepStrictEqual({ missingEn, missingVi, parameterMismatches },
    { missingEn: [], missingVi: [], parameterMismatches: [] });
});

console.log(n + ' bài kiểm thử đạt');
