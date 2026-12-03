// ===== Vân Đăng · Test bảng màu chương + cây cối Việt (tuần 7 mục 3, GDD 9.1, 12) =====
// Kiểm tĩnh (không cần trình duyệt): map Ch.1–3 dùng bảng màu riêng; decor chỉ gồm loại cây đã dựng; logic không biết gì
// về bảng màu / cây; hàm kiểm che decoHides đúng. Ảnh + số draw call/tam giác + kiểm "cây không che quân": tools/shot_biome.js.
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const map = id => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/maps', id + '.json'), 'utf8'));
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const biome = src('29-biome.js'), cay = src('30-cay.js');
const KEYS = new Set([...biome.matchAll(/key: '(\w+)'/g)].map(m => m[1]));
const KINDS = new Set([...cay.slice(cay.indexOf('const CAY = {')).matchAll(/^  (\w+): \{ h: /gm)].map(m => m[1]));

t('Ch.1–3 có bảng màu riêng (không còn dunes / fen / ashen tạm)', () => {
  const want = { lang_chai: 'lang_chai', ben_do: 'ben_do', rung_co_thu: 'rung_co_thu' };
  for (const id in want) { assert.strictEqual(map(id).biome, want[id], id); assert.ok(KEYS.has(want[id]), 'thiếu biome ' + want[id]); }
});
t('bảng màu ban ngày: không có quầng lửa cam giữa map (beacon 0), Ch.1 không tông cát (không có hạt cát bay)', () => {
  for (const k of ['lang_chai', 'ben_do', 'rung_co_thu']) {
    const block = biome.slice(biome.indexOf(`key: '${k}'`)); const end = block.indexOf('\n  },');
    assert.ok(/beacon: 0\b/.test(block.slice(0, end)), k + ' beacon');
  }
  assert.ok(src('35-board.js').includes('B.bio.beacon ?? 1'), 'beacon 0 phải được tôn trọng (không dùng ||)');
  const c1 = biome.slice(biome.indexOf("key: 'lang_chai'")); assert.ok(/velB: \[0, 0, 0\]/.test(c1.slice(0, c1.indexOf('\n  },'))), 'Ch.1 không có gió cát');
});
t('decor theo map: chỉ loại cây đã dựng; Ch.1 dừa/chuối, Ch.2 tre/chuối/mía + bèo, Ch.3 cổ thụ', () => {
  const want = { lang_chai: ['dua', 'chuoi'], ben_do: ['tre', 'chuoi', 'mia', 'beo'], rung_co_thu: ['co_thu'] };
  for (const id in want) {
    const d = map(id).decor || {}, all = Object.keys(Object.assign({}, d.forest, d.water));
    for (const k of all) assert.ok(KINDS.has(k), `${id}: loại ${k} chưa dựng`);
    for (const k of want[id]) assert.ok(all.includes(k), `${id}: thiếu ${k}`);
  }
  assert.ok(map('ben_do').decor.water.beo > 0 && map('ben_do').decor.water.beo <= 1);
});
t('cây dùng instancing (InstancedMesh + MAT.deco), không nhập vào lưới đất', () => {
  assert.ok(/new THREE\.InstancedMesh\(.*MAT\.deco/.test(cay));
  assert.ok(src('11-shared.js').includes("MAT.deco = litMaterial('deco')"));
  assert.ok(src('10-gfx.js').includes("deco ? 'instanceMatrix * '"), 'vWpos phải nhân instanceMatrix');
  assert.ok(src('35-board.js').includes('buildDeco('));
});
t('logic (34–39) không đụng bảng màu / cây cối', () => {
  for (const f of ['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'])
    assert.ok(!/decor\.(forest|water)|CAY\b|updateDeco|BIOMES/.test(src(f)), f);
});
t('decoHides: che khi điểm nằm trong hộp màn hình và cây ở gần camera hơn', () => {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(cay.match(/function decoHides[^\n]*\n/)[0], ctx);
  const box = { x0: -.1, x1: .1, y0: 0, y1: .3, z: .5 };
  assert.ok(ctx.decoHides(box, { x: 0, y: .1, z: .6 }));          // sau cây, trong hộp → che
  assert.ok(!ctx.decoHides(box, { x: 0, y: .1, z: .4 }));         // trước cây → không che
  assert.ok(!ctx.decoHides(box, { x: .2, y: .1, z: .6 }));        // ngoài hộp → không che
  assert.ok(!ctx.decoHides(box, { x: 0, y: .1, z: .5 }));         // cùng độ sâu → không che
});
t('cây hạ thấp khi che: điểm cần thấy = chân + thân mọi quân sống và ô đang chọn (90-main)', () => {
  const m = src('90-main.js'); assert.ok(/updateDeco\(G\.B\.deco, dt, pts\)/.test(m) && /G\.sel/.test(m.slice(m.indexOf('updateDeco') - 400, m.indexOf('updateDeco'))));
  const D = cay.match(/const DECO = \{ SQ_Y: ([\d.]+), SQ_XZ: ([\d.]+)/); assert.ok(+D[1] <= .35 && +D[2] < 1);
});
t('vị trí cây tất định (rng của bàn cờ, không dùng rr / Math.random)', () => {
  const spots = cay.slice(cay.indexOf('function decoSpots'), cay.indexOf('function buildDeco'));
  assert.ok(!/\brr\(|Math\.random/.test(spots));
});
console.log(`test_cay: ${n} nhóm ok`);
