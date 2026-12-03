// ===== Vân Đăng · Test ánh sáng & hiệu ứng môi trường (tuần 7 mục 5, GDD 1.1, 7, 9.1) =====
// Chạy không cần trình duyệt: bản đồ độ sâu nước (waterDepthData) đúng theo lớp địa hình + cột cầu + thuyền; độ chập chờn đèn lồng
// tất định theo đồng hồ game; lửa đèn lồng dùng shader riêng, quân đã đi thì dịu; đom đóm của Linh là Points vàng ấm, luôn bay quanh,
// khác màu đốm ma trơi; nước theo độ sâu chỉ bật ở Ch.1, Ch.2; sprite trên đất không bị cull; logic 34–39 không đụng phần này.
// Ảnh + draw call + kiểm tất định khung hình: tools/shot_anhsang.js.
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), maps: {} };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const AS = src('58-anhsang.js'), FXS = src('40-fx.js'), SK = src('57-skillfx.js'), UN = src('55-units.js'), BIO = src('29-biome.js'), GFX = src('10-gfx.js');
// 58-anhsang chỉ dùng THREE / SH / R bên trong hàm → nạp được trong Node cùng Core + 00-util.
const ctx = vm.runInNewContext(src('00-util.js') + '\n' + src('34-core.js') + '\n' + AS + '\n({ Core, waterDepthData, denFlick, DEN, DOMDOM, WD })', { THREE: { Color: class { set() { return this; } } } });   // 00-util chỉ cần THREE.Color
const { Core, waterDepthData, denFlick, DEN, DOMDOM, WD } = ctx;

const at = (d, S, x, y, fx = .5, fy = .5) => { const K = WD.per, i = Math.floor((x + fx) * K), j = Math.floor((y + fy) * K), p = (j * d.W + i) * 4; return [d.data[p], d.data[p + 1]]; };
const loadMap = id => Core.loadMap(DATA.maps[id], DATA);

t('bản đồ độ sâu đúng kích thước (4 texel mỗi cạnh ô)', () => {
  for (const id of ['lang_chai', 'ben_do']) { const S = loadMap(id), d = waterDepthData(S); assert.strictEqual(d.W, S.w * 4); assert.strictEqual(d.H, S.h * 4); assert.strictEqual(d.data.length, d.W * d.H * 4); }
});
t('Ch.1: biển sâu (W) sâu hơn bãi nông (~), đất = 0; bờ = 1 trên đất, giữa biển xa bờ ~0', () => {
  const S = loadMap('lang_chai'), d = waterDepthData(S);
  const deep = at(d, S, 1, 0), shal = at(d, S, 3, 2), land = at(d, S, 5, 6);
  assert.ok(deep[0] > 200, 'W sâu ' + deep[0]); assert.ok(shal[0] > 40 && shal[0] < deep[0] - 60, 'nông ' + shal[0]); assert.strictEqual(land[0], 0);
  assert.strictEqual(land[1], 255, 'đất là bờ'); assert.ok(at(d, S, 1, 0)[1] < 20, 'giữa biển không có bọt');
  assert.ok(at(d, S, 2, 2, .5, .96)[1] > 40, 'mép nước sát bờ có dải bọt');
});
t('Ch.1: thân thuyền là vật cản (có bọt quanh thuyền)', () => {
  const S = loadMap('lang_chai'), d = waterDepthData(S);
  for (const [bx, by] of S.decor.boats) assert.ok(at(d, S, bx, by)[1] > 200, 'thuyền ' + bx + ',' + by);
});
t('Ch.2: lòng sông sâu, bãi nông nông hơn; cột cầu có bọt, giữa nhịp cầu xa cột thì không', () => {
  const S = loadMap('ben_do'), d = waterDepthData(S);
  assert.ok(at(d, S, 1, 7)[0] > 200); assert.ok(at(d, S, 9, 8)[0] < at(d, S, 1, 7)[0]);
  const bridge = S.tiles.filter(o => o.c === 'B'); assert.ok(bridge.length >= 3);
  for (const b of bridge) { assert.ok(at(d, S, b.x, b.y, .1, .1)[1] > 150, 'cột cầu ' + b.x + ',' + b.y); }
  assert.ok(at(d, S, 2, 7)[1] < 30, 'giữa sông xa bờ/cột không có bọt');
});
t('map không có nước: không dựng bản đồ độ sâu; chỉ Ch.1, Ch.2 bật nước theo độ sâu', () => {
  assert.ok(/if \(!S\.tiles\.some\(t => '~WB'\.includes\(t\.c\)\)\) return null;/.test(AS));
  const block = k => { const b = BIO.slice(BIO.indexOf(`key: '${k}'`)); return b.slice(0, b.indexOf('\n  },')); };
  for (const k of ['lang_chai', 'ben_do']) assert.ok(/depth: \{ shal: \[/.test(block(k)), k);
  for (const k of ['rung_co_thu', 'ashen', 'frost', 'fen', 'ember', 'dunes']) assert.ok(!/depth:/.test(block(k)), k);
  assert.ok(GFX.includes('if (uWD.x > 0.5)'), 'shader nước chỉ đổi khi bật');
});
t('đèn lồng: độ chập chờn tất định theo đồng hồ game, trong khoảng 0,75–1,12; quân đã đi thì dịu', () => {
  for (let k = 0; k < 400; k++) { const tt = k * .037, a = denFlick(tt, 3.4); assert.strictEqual(a, denFlick(tt, 3.4)); assert.ok(a > .75 && a < 1.12, a); }
  assert.notStrictEqual(denFlick(1, 3.4), denFlick(1.5, 3.4));
  assert.ok(DEN.done < 1 && DEN.doneFlame < 1);
  assert.ok(/denFlick\(t, v\.seed\)/.test(SK) && /done \? DEN\.done : 1/.test(SK) && /done \? DEN\.doneFlame : 1/.test(SK));
  assert.ok(!/Math\.random|rnd\(\)/.test(AS.slice(0, AS.indexOf('// ----- 3)'))), 'không dùng số ngẫu nhiên cho đèn / đom đóm');
});
t('lửa đèn lồng vẽ bằng shader riêng (loại 8) trong lô sprite sẵn có, theo uTime', () => {
  assert.ok(/look\.lantern\) \{[\s\S]{0,300}type: 8/.test(UN), 'đèn lồng dùng type 8');
  assert.ok(/else if \(type == 8\) \{[\s\S]{0,400}uTime/.test(FXS), 'shader loại 8 theo uTime');
  assert.ok(/f\.type === 8/.test(FXS));
});
t('đom đóm của Linh: Points vàng ấm, luôn bay quanh (không phụ thuộc chọn quân / kỹ năng), khác màu ma trơi', () => {
  assert.ok(DATA.units.templates.linh.look.fireflies >= 3);
  assert.ok(/new THREE\.Points\(/.test(AS) && /uTime: SH\.uTime/.test(AS), 'Points theo đồng hồ game');
  const [r, g, b] = DOMDOM.col; assert.ok(r > g && g > b, 'vàng ấm');
  const ma = UN.match(/HM\[look\.form\]\) \{[\s\S]*?addFlame\(\{[^}]*r: ([\d.]+), g: ([\d.]+), b: ([\d.]+)/); assert.ok(ma && +ma[2] > +ma[1], 'ma trơi xanh lục');
  assert.ok(/if \(look\.fireflies\) \{/.test(SK), 'đom đóm chỉ phụ thuộc look.fireflies');
  assert.ok(!/fireflies[^\n]*(picked|P\.unit|casting)/.test(SK));
});
t('sprite nằm trên đất (ground) không bị cull: lô sprite DoubleSide', () => { assert.ok(/side: THREE\.DoubleSide/.test(FXS.slice(FXS.indexOf('class SpriteBatch')))); });
t('logic (34–39) không đụng ánh sáng / nước / đom đóm', () => {
  for (const f of ['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'])
    for (const w of ['denFlick', 'DOMDOM', 'waterDepth', 'uWD', 'domDom']) assert.ok(!src(f).includes(w), f + ' ' + w);
});
console.log(n + ' bài kiểm thử đạt');
