// Kiểm thử bộ icon HUD (tuần 7 mục 6): node tools/test_icons.js
// - mỗi tài nguyên kỹ năng, mỗi trạng thái (i18n status.* + mọi status dùng trong skills/units/weapons), buff/debuff đang dùng, khiên,
//   mỗi loại vũ khí, 4 nút HUD và rương/làng/đèn lồng đều có icon;
// - mỗi icon có nguồn khai báo; mỗi nguồn có giấy phép + file giấy phép tồn tại; README ghi công nguồn ngoài; file gốc Kenney có trong vendor/;
// - đường vẽ hợp lệ (chỉ lệnh SVG path, nằm trong lưới 24 ± lề), bản build nhúng DATA.icons;
// - Icons.fx ánh xạ đúng; Icons.draw bỏ qua ngữ cảnh đo thử (không fill) và vẽ được trên ngữ cảnh giả; logic (34–39) không đụng Icons.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const IC = J('data/icons.json'), SK = J('data/skills.json'), UN = J('data/units.json'), WP = J('data/weapons.json'), VI = J('data/i18n/vi.json');
const HUD_SRC = ['src/72-hud.js', 'src/75-hud-gon.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');   // HUD nằm ở 2 tệp (B1b)
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const has = k => !!IC.icons[k], need = (keys, what) => { const miss = keys.filter(k => !has(k)); assert.deepStrictEqual(miss, [], 'thiếu icon ' + what + ': ' + miss.join(', ')); };

// Gom mọi hiệu ứng trong dữ liệu
const effects = [];
for (const k of Object.values(SK.skills)) effects.push(...(k.effects || []));
for (const w of Object.values(WP.items)) effects.push(...(w.onHit || []));
const STJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/status.json'), 'utf8')).statuses;   // tuần 8 mục 1: icon ghi ở status.json
const statusIds = new Set(Object.keys(VI).filter(k => /^status\.[a-z_]+$/.test(k) && STJ[k.slice(7)]).map(k => k.slice(7)));
for (const e of effects) if (e.type === 'status') statusIds.add(e.id);
for (const u of Object.values(UN.units || UN.templates || {})) for (const tr of (u.traits || [])) if (tr.status) statusIds.add(tr.status);
JSON.stringify(UN).replace(/"status":\s*"([a-z_]+)"/g, (_, id) => statusIds.add(id));

t('mỗi chiêu có một hình riêng', () => {
  const keys = Object.keys(SK.skills).map(id => 'skill.' + id);
  need(keys, 'chiêu');
  assert.strictEqual(new Set(keys.map(key => JSON.stringify(IC.icons[key].p))).size, keys.length);
});
t('mỗi tài nguyên kỹ năng có icon', () => need(Object.keys(SK.resources).map(r => 'res.' + r), 'tài nguyên'));
t('mỗi trạng thái có icon (GDD 2.7 + dữ liệu)', () => {
  for (const s of ['ngu', 'choang', 'me_hoac', 'bong', 'uot', 'troi']) assert.ok(statusIds.has(s), 'GDD 2.7: ' + s);
  need([...statusIds].map(s => STJ[s] ? STJ[s].icon : 'status.' + s), 'trạng thái');
  for (const s of statusIds) assert.ok(STJ[s], 'status.json thiếu ' + s);
});
t('buff/debuff/khiên đang dùng có icon riêng (−Thủ, −Trúng, +Sức, Khiên) + mũi tên chung', () => {
  need(['debuff.def', 'debuff.hit', 'buff.str', 'shield', 'buff', 'debuff'], 'hiệu ứng');
  for (const e of effects) if (e.type === 'buff' || e.type === 'debuff') need([e.type + '.' + e.stat], 'hiệu ứng ' + e.type + ' ' + e.stat);
});
t('mỗi loại vũ khí có icon', () => need(Object.keys(WP.types).map(w => 'wtype.' + w), 'loại vũ khí'));
t('nút HUD và rương/làng/đèn lồng có icon', () => {
  need(['nut.het_luot', 'nut.luu_tam', 'nut.tua', 'nut.cai_dat', 'map.chest', 'map.village', 'map.lantern'], 'HUD/bàn cờ');
  const m = HUD_SRC.match(/BTN_ICON:\s*\{([^}]*)\}/); assert.ok(m, 'HUD.BTN_ICON');
  for (const [, act, k] of m[1].matchAll(/(\w+):\s*'([^']+)'/g)) { assert.ok(has(k), act + ' → ' + k); assert.ok(HUD_SRC.includes(`'${act}'`), 'nút ' + act + ' có trong HUD'); }
});
t('không icon nào thiếu nguồn / giấy phép', () => {
  for (const [k, v] of Object.entries(IC.icons)) assert.ok(IC.sources[v.src], k + ': nguồn ' + v.src);
  for (const [id, s] of Object.entries(IC.sources)) {
    assert.ok(s.name && s.license && s.file, id + ': thiếu name/license/file');
    assert.ok(fs.existsSync(path.join(ROOT, s.file)), id + ': không có ' + s.file);
    if (id !== 'tu_ve') {
      const txt = fs.readFileSync(path.join(ROOT, s.file), 'utf8'); assert.ok(/CC0|Creative Commons/i.test(txt), id + ': file giấy phép không có nội dung giấy phép');
      assert.ok(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').includes(s.file), id + ': README không ghi công / trỏ ' + s.file);
    }
  }
  for (const [k, v] of Object.entries(IC.icons)) if (v.src === 'kenney') assert.ok(fs.readdirSync(path.join(ROOT, IC.sources.kenney.raw)).length >= 4, 'thiếu glyph gốc Kenney');
});
t('đường vẽ hợp lệ, trong lưới 24', () => {
  for (const [k, v] of Object.entries(IC.icons)) {
    assert.ok(Array.isArray(v.p) && v.p.length, k);
    for (const [m, d, w] of v.p) {
      assert.ok(m === 'f' || m === 's', k + ' chế độ ' + m); assert.ok(/^[MLHVCSQTAZmlhvcsqtaz0-9 .,\-e]+$/.test(d), k + ' ký tự lạ');
      if (w != null) assert.ok(w > 0 && w < 5, k + ' bề dày');
      if (/^[MLZ0-9 .\-]+$/.test(d)) for (const x of d.split(/[MLZ ]+/).filter(Boolean).map(Number)) assert.ok(x >= -1.5 && x <= 25.5, k + ' toạ độ ' + x);
    }
  }
});
t('bản build nhúng DATA.icons và Icons, giữ nhẹ', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('"icons":{"_doc"'), 'DATA.icons'); assert.ok(html.includes('const Icons = {'), 'src/71-icons.js');
  const size = JSON.stringify(IC).length; assert.ok(size < 30000, 'icons.json ' + size + ' byte (giới hạn 30 KB)');
});
t('Icons.fx / draw / segs', () => {
  const ctx = { DATA: { icons: IC }, Path2D: function (d) { this.d = d; } };
  const Icons = vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/71-icons.js'), 'utf8') + '\nIcons', ctx);
  assert.strictEqual(Icons.fx({ type: 'status', id: 'bong' }), 'status.bong');
  assert.strictEqual(Icons.fx({ type: 'debuff', stat: 'def', amount: -2 }), 'debuff.def');
  assert.strictEqual(Icons.fx({ type: 'debuff', stat: 'spd', amount: -2 }), 'debuff');
  assert.strictEqual(Icons.fx({ type: 'shield', amount: 5 }), 'shield');
  assert.strictEqual(Icons.fx({ type: 'push' }), null);
  assert.strictEqual(Icons.draw({ font: '', measureText: () => ({ width: 1 }) }, 'status.bong', 0, 0, 24), false, 'bỏ qua ngữ cảnh đo thử');
  const calls = []; const c = { save() {}, restore() {}, translate() {}, scale: (a) => calls.push(['scale', a]), fill: (p, r) => calls.push(['fill', r]), stroke: () => calls.push(['stroke']), measureText: s => ({ width: s.length * 7 }), fillText() {} };
  for (const k of Object.keys(IC.icons)) assert.ok(Icons.draw(c, k, 0, 0, 24), 'vẽ ' + k);
  assert.ok(calls.some(e => e[0] === 'fill' && e[1] === 'evenodd'));
  const w = Icons.segs(c, [['res.dau_den', 'Dầu đèn 6/6'], [null, 'x']], 0, 0, 15, '#fff');
  assert.strictEqual(w, Icons.segsWidth(c, [['res.dau_den', 'Dầu đèn 6/6'], [null, 'x']], 15));
  assert.strictEqual(Icons.draw(c, 'khong_co', 0, 0, 24), false);
});
t('logic (34–39) không dùng Icons; Icons không đụng THREE/GSAP', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter(f => /^3[4-9]-/.test(f))) assert.ok(!/\bIcons\./.test(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')), f);
  const src = fs.readFileSync(path.join(ROOT, 'src/71-icons.js'), 'utf8'); assert.ok(!/THREE|gsap/.test(src));
});
console.log(n + ' bài kiểm thử đạt');
