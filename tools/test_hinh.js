// ===== Vân Đăng · Test tạo hình theo nhóm (tuần 7 mục 1, GDD 7 "Nguyên tắc tạo hình") =====
// Kiểm tĩnh (không cần trình duyệt): look trong data/units.json khớp với module vẽ 55-hinh-*.js; quân Ch.1–3 phân biệt được;
// ma bán trong suốt + lướt (không dùng rig đi bộ); yêu thú to hẳn; logic 34–39 không biết gì về tạo hình.
// Ảnh thật: tools/shot_units.js + tools/sheet_units.py.
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const U = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/units.json'), 'utf8')).templates;
const CH = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/chapters.json'), 'utf8'));
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const units = src('55-units.js'), nguoi = src('55-hinh-nguoi.js'), ma = src('55-hinh-ma.js'), yeu = src('55-hinh-yeu.js'), rig = src('50-rig.js');
const GROUP = JSON.parse(units.match(/RIG_GROUP = (\{[^}]*\})/)[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"'));
const defined = (code, tab) => new Set([...code.matchAll(new RegExp(tab.replace('.', '\\.') + '\\.(\\w+) = ', 'g'))].map(m => m[1]));

// quân xuất hiện ở Ch.1–3 (roster của map + ghi đè của chương)
const MAPS = path.join(ROOT, 'data/maps'), tplsCh = new Set();
for (const id of ['ch1', 'ch2', 'ch3']) {
  const ch = (CH.chapters || CH)[id] || (CH.chapters || []).find && (CH.chapters || []).find(c => c.id === id);
  const m = JSON.parse(fs.readFileSync(path.join(MAPS, (ch && ch.map || '') + '.json'), 'utf8'));
  const roster = (ch && ch.roster) || m.roster || {};
  for (const k in roster) for (const r of roster[k]) tplsCh.add(typeof r === 'string' ? r : r.tpl);
}

t('Ch.1–3 có đủ quân cần dựng hình (GDD 7)', () => {
  for (const id of ['dang', 'linh', 'tran', 'cuoi', 'hung_no', 'vien_kiem', 'vien_giao', 'vien_cung', 'ma_da', 'ma_tranh', 'ma_de', 'hum_tinh']) assert.ok(tplsCh.has(id), id);
});
t('mọi look.rig thuộc một nhóm; Ma da / Ma trành / Ma đè thuộc nhóm ma, Hùm tinh thuộc nhóm yêu thú, người thuộc nhóm người', () => {
  for (const id in U) assert.ok(GROUP[(U[id].look || {}).rig || 'foot'], id);
  for (const id of ['ma_da', 'ma_tranh', 'ma_de']) assert.strictEqual(GROUP[U[id].look.rig], 'ma', id);
  assert.strictEqual(GROUP[U.hum_tinh.look.rig], 'yeu');
  for (const id of ['dang', 'linh', 'tran', 'cuoi', 'hung_no', 'vien_kiem', 'vien_giao', 'vien_cung']) assert.strictEqual(GROUP[U[id].look.rig || 'foot'], 'nguoi', id);
});
t('look.form / khe phụ kiện đều có hình dựng sẵn trong 55-hinh-*.js', () => {
  const HM = defined(ma, 'HM'), HY = defined(yeu, 'HY'), W = new Set([...defined(rig, 'E'), ...defined(nguoi, 'I'), 'staff']);
  const slots = { hat: defined(nguoi, 'HN.hat'), coat: defined(nguoi, 'HN.coat'), back: defined(nguoi, 'HN.back'), wrist: defined(nguoi, 'HN.wrist') };
  for (const id in U) {
    const L = U[id].look || {}, g = GROUP[L.rig || 'foot'];
    if (L.form) assert.ok((g === 'ma' ? HM : HY).has(L.form), `${id}: form ${L.form}`);
    for (const k in slots) if (L[k]) assert.ok(slots[k].has(L[k]), `${id}: ${k} ${L[k]}`);
    if (L.weapon) assert.ok(W.has(L.weapon), `${id}: weapon ${L.weapon}`);
  }
  for (const id of ['ma_da', 'ma_tranh', 'ma_de', 'hum_tinh']) assert.ok(U[id].look.form, id + ' cần dạng riêng');
});
t('phụ kiện nhận diện theo GDD 7 / brief tuần 7', () => {
  const L = id => U[id].look;
  assert.ok(L('dang').back === 'den_long' && L('dang').lantern === 'blue' && L('dang').weapon === 'dai_dao');
  assert.ok(L('linh').coat === 'tu_than' && L('linh').wrist === 'chi_do');
  assert.ok(L('tran').coat === 'giap_nang');
  assert.ok(L('cuoi').hat === 'non_me' && L('cuoi').coat === 'ao_the' && L('cuoi').flute);
  assert.ok(L('hung_no').xbow);
  assert.deepStrictEqual(['vien_kiem', 'vien_giao', 'vien_cung'].map(id => L(id).weapon || (L(id).bow ? 'bow' : '')), ['sword', 'giao', 'bow']);
});
t('quân Ch.1–3 không trùng "chữ ký" hình (dáng + màu + phụ kiện) — phân biệt được khi thu nhỏ', () => {
  const sig = id => { const L = U[id].look; return JSON.stringify([L.rig, L.form, L.tint, L.hat, L.coat, L.back, L.weapon, !!L.bow, !!L.xbow, !!L.flute, L.scale || 1]); };
  const seen = {};
  for (const id of tplsCh) { const s = sig(id); assert.ok(!seen[s], `${id} trùng hình với ${seen[s]}`); seen[s] = id; }
  // ta khác hẳn địch về màu áo chủ đạo: lính Viện đỏ gạch, phe ta không đỏ
  for (const id of ['dang', 'linh', 'tran', 'cuoi', 'hung_no']) { const c = U[id].look.tint; assert.ok(!(c[0] > .5 && c[1] < .25), id + ' đỏ như lính Viện'); }
});
t('yêu thú to hẳn quân thường (Hùm tinh ≥ 1,35 × quân người to nhất)', () => {
  const human = Math.max(...['dang', 'linh', 'tran', 'cuoi', 'hung_no', 'vien_kiem'].map(id => U[id].look.scale || 1));
  assert.ok((U.hum_tinh.look.scale || 1) >= 1.35 * human, U.hum_tinh.look.scale + ' vs ' + human);
});
t('ma: vật liệu bán trong suốt, không bóng, lướt nổi (không gọi rig đi bộ)', () => {
  assert.ok(/m\.transparent = true/.test(ma) && /m\.opacity = \.[3-8]\d?/.test(ma), 'MAT.ma phải trong suốt');
  assert.ok(/mat: m, shadow: false/.test(ma), 'bộ phận ma không đổ bóng');
  const ve = ma.slice(ma.indexOf('function veMa'));
  assert.ok(!/rigHuman|uLeg|lLeg/.test(ve), 'ma không có chân');
  assert.ok(/hover/.test(ve) && /Math\.sin\(t \*/.test(ve), 'ma bập bềnh theo thời gian');
});
t('tầng vẽ tách khỏi logic: 34–39 không biết đến tạo hình; 55-hinh-* không sửa trạng thái trận', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter(f => /^3[4-9]-/.test(f))) assert.ok(!/veNguoi|veMa|veYeu|HN\.|HM\.|HY\.|look\.form|RIG_GROUP/.test(src(f)), f);
  for (const code of [nguoi, ma, yeu]) assert.ok(!/Core\.|Play\.|\.hp\s*=|\.x\s*=[^=]|P\.battle\s*=/.test(code.replace(/\/\/.*$/gm, '')), 'module vẽ đụng logic');
  assert.ok(/initHinh\(\)/.test(rig), 'initKits phải gọi initHinh');
});
t('hoạt ảnh trận vẫn áp lên rig mới: mỗi nhóm đọc atk / flinch / flash / mv', () => {
  const vm = ma.slice(ma.indexOf('function veMa')), vy = yeu.slice(yeu.indexOf('function veYeu'));
  for (const [name, code] of [['ma', vm], ['yeu', vy]]) for (const k of ['e.atk', 'e.flinch', 'e.flash', 'e.mv']) assert.ok(code.includes(k), `${name} thiếu ${k}`);
  assert.ok(/rigHuman\(KIT\[k\], SPEC\[k\], e\)/.test(nguoi), 'người dùng rigHuman (dáng vung/né như cũ)');
});
console.log(n + ' bài kiểm thử đạt');
