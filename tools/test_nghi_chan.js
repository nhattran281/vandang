// Kiểm thử tuần 10 mục 4 (GDD 9.3, 5.5, 5.3): Nghỉ chân + cutscene dữ liệu. Không cần trình duyệt: node tools/test_nghi_chan.js
// data/nghi_chan.json hợp lệ (7 lần nghỉ sau Ch.1–7) · luồng Kết quả → Nghỉ chân → Màn chương (finishChapter hẹn rest, leaveRest) ·
// talks / lore lưu vào chiến dịch + bản lưu cũ · mua / bán / sắp túi ở Nghỉ chân · thăng class ở Nghỉ chân · cảnh tạm ·
// cảnh 3D (tuần 11 mục 2: set / props / flies / biome, ô phẳng, chỗ ngồi không rơi xuống ruộng / sông) ·
// cutscene tất định theo đồng hồ game (tua một lần = nhiều bước nhỏ) + Bỏ qua · khoảnh khắc tháp sáng chạy theo P.cut.t.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_nghi_chan: quá 120 s, dừng'); process.exit(2); }, 120000).unref();
const ROOT = path.dirname(__dirname), src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const rd = p => JSON.parse(src(p));
const DATA = {}; for (const k of ['terrain', 'units', 'classes', 'weapons', 'skills', 'status', 'ai', 'items', 'chapters', 'cutscenes', 'nghi_chan']) DATA[k] = rd(`data/${k}.json`);
DATA.maps = {}; for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
DATA.i18n = { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') };

// Ngữ cảnh: logic + 58-cut + GSAP (ticker không tự chạy); các hàm vẽ của cảnh được giả tối thiểu.
const ctx = { requestAnimationFrame: () => 0, cancelAnimationFrame: () => {}, setTimeout: () => 0, clearTimeout: () => {}, console, performance: { now: () => 0 }, Date };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(src('vendor/gsap.min.js'), ctx);
ctx.DATA = DATA;
const stub = 'const PI = Math.PI, TAU = PI * 2, TS = 2, G = {}, CAM = { x: 1, z: 2, zoom: 1 };\n' +
  'const tileWorld = (S, c, r) => ({ x: c * 2, z: r * 2 }), worldTile = (S, x, z) => ({ x: Math.round(x / 2), y: Math.round(z / 2) }), standY = () => 0, camReset = () => {};\n';
const files = ['05-i18n.js', '34-core.js', '35-moc.js', '35-status.js', '35-suong.js', '35-thap.js', '35-trieu.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js', '58-cut.js', '59-nghi.js'];
const E = vm.runInContext(stub + files.map(f => src('src/' + f)).join('\n') + '\n({ Core, Play, Save, I18N, G, CAM, cutStart, cutStep, cutSkip, cutSync, cutLine, cutPose, restSet, restGroundH, NGHI3 })', ctx);
const { Core, Play, Save, I18N, G } = E;
I18N.load(DATA.i18n); I18N.setLang('vi');
const clone = o => JSON.parse(JSON.stringify(o)), eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const at = (ch, o) => Save.skipTo(Save.newCampaign(DATA, Object.assign({ seed: 7 }, o)), ch, DATA);

t('data/nghi_chan.json + kịch bản hợp lệ; sau mỗi Ch.1–7 có một lần nghỉ, Ch.8 không; chợ / làng có shop', () => {
  assert.strictEqual(Save.validateRests(DATA).join('\n'), '');
  assert.strictEqual(Save.validateCutscenes(DATA).join('\n'), '');
  eq(DATA.nghi_chan.rests.map(r => r.after), ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']);
  eq(DATA.nghi_chan.rests.map(r => r.kind), ['lua_trai', 'cho', 'lua_trai', 'cho', 'lua_trai', 'lua_trai', 'lang']);
  for (const r of DATA.nghi_chan.rests) { assert.ok(DATA.cutscenes[r.cutscene].dur <= 12, r.id + ' cảnh mở ngắn'); assert.ok(r.talks.length >= 1, r.id); }
  for (const id of ['thap', 'thap_cuoi']) assert.ok(DATA.cutscenes[id].rel, id);
});
t('validateRests bắt lỗi: kind lạ, chợ thiếu shop, câu quá 140 ký tự, quá 6 câu, thiếu chữ en, thẻ lạ, chỗ ngồi không đứng được', () => {
  const D = Object.assign({}, DATA, { nghi_chan: clone(DATA.nghi_chan), i18n: clone(DATA.i18n) }), R = D.nghi_chan.rests;
  R[0].kind = 'quan_tro'; R[1].shop = null; R[2].lore = ['khong_co']; R[3].talks[0].lines = Array(7).fill({ who: 'dang' });
  D.i18n.vi['nghi.nghi_ch5.talk.dang_linh.0'] = 'x'.repeat(141); delete D.i18n.en['nghi.nghi_ch6.title']; D.nghi_chan.scenes.bai_rung.sit.dang = [12, 0];
  const e = Save.validateRests(D).join('\n');
  for (const k of ['kind lạ', 'cần shop', 'thẻ lạ', 'lines 1–6', 'dài quá 140', "en thiếu 'nghi.nghi_ch6.title'", 'không đứng được']) assert.ok(e.includes(k), k + '\n' + e);
});
t('luồng: thắng Ch.1 → C.rest = nghi_ch1, chương kế = ch2 → leaveRest → Màn chương; thua / chương cuối không nghỉ', () => {
  const C0 = Save.newCampaign(DATA, { seed: 3 }); eq([C0.talks, C0.lore, C0.rest], [[], [], undefined]);
  const r = Save.startChapter(C0, DATA), C1 = Save.finishChapter(C0, r.S, DATA);
  assert.strictEqual(C1.rest, 'nghi_ch1'); assert.strictEqual(Save.chapterOf(C1, DATA).id, 'ch2'); assert.strictEqual(C0.rest, undefined, 'không sửa C cũ');
  const L = Save.leaveRest(C1); assert.strictEqual(L.rest, undefined); assert.strictEqual(Save.restOf(L, DATA), null); assert.strictEqual(Save.startChapter(L, DATA).S.chapter, 'ch2');
  const all = at('ch7'); assert.strictEqual(all.rest, 'nghi_ch7'); const last = Save.leaveRest(all);
  const done = Save.skipTo(last, 'ch8', DATA); assert.ok(done.done && !done.rest);
});
t('lưu: rest + talks + lore giữ qua localStorage (đóng game giữa chừng vẫn ở Nghỉ chân); bản lưu cũ thiếu talks / lore mặc định rỗng; dữ liệu sai bị từ chối', () => {
  const B = Save.memory(), st = Save.store(B, DATA, () => 1);
  let C = at('ch1'); C = Save.hearTalk(C, 'dang_tran', DATA).C; C = Save.readLore(C, 'den_long', DATA).C; st.saveChapter(C);
  const r = st.resume(); assert.ok(r.ok); eq([r.C.rest, r.C.talks, r.C.lore], ['nghi_ch1', ['nghi_ch1/dang_tran'], ['den_long']]);
  const old = clone(C); delete old.talks; delete old.lore; delete old.rest; st.saveChapter(old); const o = st.resume(); assert.ok(o.ok); eq([o.C.talks, o.C.lore, Save.restOf(o.C, DATA)], [[], [], null]);
  for (const bad of [{ talks: 'x' }, { lore: [1] }, { rest: 5 }]) { st.saveChapter(Object.assign(clone(C), bad)); assert.ok(!st.resume().ok, JSON.stringify(bad)); }
  assert.strictEqual(Save.restOf(Object.assign(clone(C), { rest: 'nghi_khong_co' }), DATA), null, 'id lạ → bỏ qua');
});
t('trò chuyện: nghe tối đa talkMax cuộc (nghe lại được), chuyện Cuội riêng; người mất (Classic) / vắng (Linh sau Ch.6) thì không có', () => {
  const D = Object.assign({}, DATA, { nghi_chan: clone(DATA.nghi_chan) }); D.nghi_chan.rests[2].talks.push({ id: 'ba', who: ['dang', 'tran'], lines: [{ who: 'dang' }] });
  let C = at('ch3'); eq(Save.talkList(C, D).map(x => x.id), ['dang_hung', 'linh_tran', 'ba', 'tale']);
  C = Save.hearTalk(C, 'dang_hung', D).C; C = Save.hearTalk(C, 'linh_tran', D).C;
  assert.strictEqual(Save.hearTalk(C, 'ba', D).code, 'limit'); assert.ok(Save.hearTalk(C, 'dang_hung', D).ok, 'nghe lại'); assert.ok(Save.hearTalk(C, 'tale', D).ok, 'chuyện Cuội');
  const M = clone(at('ch3', { mode: 'classic' })); M.party.find(p => p.tpl === 'tran').status = 'dead'; M.party.find(p => p.tpl === 'cuoi').status = 'dead';
  eq(Save.talkList(M, DATA).filter(x => x.ok).map(x => x.id), ['dang_hung']); assert.strictEqual(Save.hearTalk(M, 'tale', DATA).code, 'who');
  const six = at('ch6'), r = Save.restOf(six, DATA); eq(r.away, ['linh']); assert.ok(!Save.restScene(six, DATA).units.some(u => u.tpl === 'linh'), 'chỗ Linh trống'); assert.ok(!r.shop);
  assert.strictEqual(Save.hearTalk(six, 'khong_co', DATA).code, 'none');
});
t('chuyện phét (Classic): mọi người có câu trong tale phải còn mặt — Hùng Nỏ mất thì nghi_ch3 tale khóa', () => {
  const C = clone(at('ch3', { mode: 'classic' })), r = Save.restOf(C, DATA); assert.strictEqual(r.id, 'nghi_ch3');
  const tale = X => Save.talkList(X, DATA).find(x => x.id === 'tale');
  assert.ok(tale(C).ok, 'Hùng Nỏ còn sống → mở'); assert.strictEqual(tale(C).why, null);
  const M = clone(C); M.party.find(p => p.tpl === 'hung_no').status = 'dead';
  assert.ok(!tale(M).ok); assert.strictEqual(tale(M).why, 'who'); assert.strictEqual(Save.hearTalk(M, 'tale', DATA).code, 'who');
});
t('Sổ tay dân gian: thẻ mở theo các lần nghỉ đã qua (cộng dồn), đọc thì đánh dấu; thẻ chưa gặp không đọc được', () => {
  const C = at('ch3'); eq(Save.loreList(C, DATA).map(x => x.id), ['den_long', 'lac_long_quan', 'lua_nuoc', 'ma_da', 'chu_cuoi', 'hat_xam', 'cho_phien', 'ma_tranh', 'hum_tinh', 'ma_de', 'no_than']);
  assert.ok(!Save.readLore(C, 'trung_thu', DATA).ok);
  const R = Save.readLore(C, 'ma_da', DATA); assert.ok(R.ok && Save.loreList(R.C, DATA).find(x => x.id === 'ma_da').seen); eq(C.lore, []);
});
t('chợ: mua / bán / chuyển đồ ở Nghỉ chân (quan tiền, kho, túi), C.rest giữ nguyên', () => {
  let C = at('ch2'); const r = Save.restOf(C, DATA); assert.strictEqual(r.shop, 'cho_ven_song'); assert.ok(C.money > 0, 'có thưởng chương');
  const price = Save.shopList(C, r.shop, DATA).find(x => x.id === 'thuoc').price, m0 = C.money;
  const b = Save.buy(C, r.shop, 'thuoc', DATA, 'convoy'); assert.ok(b.ok); assert.strictEqual(b.C.money, m0 - price); assert.strictEqual(b.C.rest, 'nghi_ch2'); C = b.C;
  const g = Save.give(C, 'dang', 'thuoc', DATA); assert.ok(g.ok); assert.ok(g.C.party.find(p => p.tpl === 'dang').items.includes('thuoc'));
  const s = Save.stash(g.C, 'dang', 'thuoc', DATA); assert.ok(s.ok); const v = Save.sell(s.C, 'thuoc', DATA, 'convoy'); assert.ok(v.ok); assert.strictEqual(v.C.money, m0 - price + v.gain);
  assert.strictEqual(Save.buy(Object.assign(clone(C), { money: 0 }), r.shop, 'thuoc', DATA, 'convoy').code, 'money');
  assert.ok(Save.restScene(v.C, DATA).units.some(u => u.tpl === 'dan_lang' && u.side === 'npc'), 'có dân làng ở chợ');
});
t('thăng class ở Nghỉ chân: cùng Save.promote như Màn chương; bản lưu giữ class mới và vẫn đang nghỉ; trận sau dùng class mới', () => {
  const C = clone(at('ch4')), P = Core.promoData(DATA);
  const m = C.party.find(p => { const pa = P.paths[DATA.units.templates[p.tpl].class]; return pa && !pa.story && !pa.after; }); assert.ok(m, 'có quân thăng được'); m.lv = P.lv;
  const path_ = P.paths[DATA.units.templates[m.tpl].class]; if (path_.item) C.convoy.push(path_.item);
  const e = Save.promotable(C, DATA).find(x => x.tpl === m.tpl); assert.ok(e.ok, e.why);
  const R = Save.promote(C, m.tpl, e.to[0], DATA); assert.ok(R.ok); assert.strictEqual(R.C.rest, 'nghi_ch4');
  assert.strictEqual(Save.restScene(R.C, DATA).units.find(u => u.tpl === m.tpl).cls, e.to[0]);
  const st = Save.store(Save.memory(), DATA); st.saveChapter(R.C); assert.strictEqual(Save.startChapter(Save.leaveRest(st.resume().C), DATA).S.units.find(u => u.tpl === m.tpl).cls, e.to[0]);
});
t('cảnh tạm: đội ngồi đúng chỗ, không địch / rương / luật; dựng hai lần giống nhau (không RNG)', () => {
  for (const r of DATA.nghi_chan.rests) {
    const C = at(r.after), S = Save.restScene(C, DATA);
    assert.ok(S.units.length >= 3, r.id); assert.ok(S.units.every(u => u.side === 'ta' || u.tpl === 'dan_lang')); eq([S.chests.length, S.towers], [0, undefined]);
    eq(S, Save.restScene(C, DATA));
  }
});
t('cảnh 3D (tuần 11 mục 2): mỗi cảnh có set + props hợp lệ + flies; restScene phẳng, không đồ vật của map, đúng bảng màu; lửa / chỗ ngồi / dân làng ở đất khô', () => {
  const BIO = new Set([...src('src/29-biome.js').matchAll(/key: '([a-z_]+)'/g)].map(m => m[1]));
  const want = { nghi_ch1: ['dong_lua', 'dem_que'], nghi_ch2: ['ben_cho', 'lang_chai'], nghi_ch3: ['bai_mia', 'dem_que'], nghi_ch4: ['san_chua', 'lang_chai'], nghi_ch5: ['bo_dam', 'dem_que'], nghi_ch6: ['bai_rung', 'dem_que'], nghi_ch7: ['san_chua', 'trung_thu'] };
  for (const k in DATA.nghi_chan.scenes) {
    const sc = DATA.nghi_chan.scenes[k]; assert.ok(typeof sc.set === 'string' && sc.props.length, k);
    for (const p of sc.props) {
      assert.ok(E.NGHI3.KINDS.includes(p[0]), k + ': props lạ ' + p[0]);
      if (['ruong', 'mia', 'nuoc', 'san'].includes(p[0]) || p[0] === 'rung') { const o = p[0] === 'rung' ? 2 : 1; assert.ok(p[o] < p[o + 2] && p[o + 1] < p[o + 3], k + ' khung ' + JSON.stringify(p)); }
      if (p[0] === 'cay' || p[0] === 'rung') for (const kind of p[0] === 'cay' ? [p[1]] : Object.keys(p[1])) assert.ok(src('src/30-cay.js').includes('  ' + kind + ': { h:'), k + ': cây lạ ' + kind);
    }
    for (const f of sc.flies || []) assert.ok(f.length === 4 && f[3] > 0 && f[3] <= 12, k + ' flies');
    assert.ok((sc.flies || []).reduce((s, f) => s + f[3], 0) <= 60, k + ': tối đa 60 đom đóm');
  }
  for (const r of DATA.nghi_chan.rests) {
    const S = Save.restScene(at(r.after), DATA), sc = DATA.nghi_chan.scenes[r.scene];
    eq([r.scene, S.biome], want[r.id], r.id); assert.ok(BIO.has(S.biome), r.id + ' bảng màu có trong 29-biome');
    assert.ok(S.tiles.every(t => t.c === '.' && t.h === 0) && !S.decor && !S.lights && S.set === sc.set, r.id + ' phẳng');
    const set = E.restSet(S, sc), dry = a => { const w = { x: a[0] * 2, z: a[1] * 2 }; return E.restGroundH(set, w.x, w.z) === 0; };
    assert.ok(dry(sc.fire || sc.center), r.id + ' lửa');
    for (const a of Object.values(sc.sit).concat(sc.villagers || [])) assert.ok(dry(a), r.id + ' chỗ ngồi ' + a + ' ở đất khô');
  }
  const S1 = Save.restScene(at('ch1'), DATA), s1 = E.restSet(S1, DATA.nghi_chan.scenes.dong_lua), q = s1.pits[0];
  assert.ok(s1.pits.length >= 10 && E.restGroundH(s1, (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2) < -.1, 'có thửa ruộng lõm');
  eq(E.restSet(S1, DATA.nghi_chan.scenes.dong_lua), s1, 'tất định');
});
// ---------- Cutscene ----------
const sceneSetup = ch => { const C = at(ch); G.map = Save.restScene(C, DATA); G.campaign = C; G.cs = null; G.csDone = false; G.ending = null; return Save.restOf(C, DATA); };
const snap = () => JSON.stringify([G.cs.t, G.cs.st, E.cutLine()], (k, v) => (k === '_gsap' ? undefined : v));
t('cảnh mở Nghỉ chân tất định theo đồng hồ game: cùng dt → cùng khung; nhiều bước nhỏ = một bước lớn; hết cảnh gọi onEnd (không ra màn Hết chiến dịch)', () => {
  for (const rr of DATA.nghi_chan.rests) {
    const r = sceneSetup(rr.after); let ended = 0;
    const run = steps => { E.cutStart(r.cutscene, { onEnd: () => ended++ }); for (const d of steps) E.cutStep(d); return snap(); };
    const a = run(Array(100).fill(1 / 30)), b = run(Array(100).fill(1 / 30)); assert.strictEqual(a, b, r.id);
    const c = JSON.parse(run([100 / 30])), x = JSON.parse(a); near(c[1].cx, x[1].cx); near(c[1].cz, x[1].cz); near(c[1].zoom, x[1].zoom);
    E.cutStep(99); assert.strictEqual(G.cs, null); assert.strictEqual(ended, 1, r.id); assert.ok(!G.ending && !G.csDone);
  }
});
function near(a, b) { assert.ok(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b); }
t('Bỏ qua cảnh mở; câu của người đã mất / vắng bị bỏ; nhân vật ngồi giữ nguyên chỗ (không ẩn dân làng)', () => {
  const r = sceneSetup('ch2'); let ended = 0; E.cutStart(r.cutscene, { onEnd: () => ended++, mute: new Set(['cuoi']) });
  E.cutStep(3.3); assert.strictEqual(E.cutLine(), null, 'câu của Cuội bị bỏ');
  assert.strictEqual(E.cutPose(G.map.units.find(u => u.tpl === 'dan_lang')), null);
  assert.ok(E.cutSkip()); assert.strictEqual(G.cs, null); assert.strictEqual(ended, 1); assert.ok(!E.cutSkip());
});
t('khoảnh khắc tháp sáng: P.cut dài bằng kịch bản; cutscene chạy theo P.cut.t, lia quanh ô tháp; Bỏ qua = Play.skipCut; tự hết khi P.cut hết', () => {
  const mk = () => { const S = Core.loadMap(DATA.maps.thu_thap, DATA), P = Play.create(S, DATA, 5); P.banner = null;
    S.units = S.units.filter(u => u.tpl === 'linh' || u.tpl === 'dang'); const u = S.units.find(o => o.tpl === 'linh'), tw = S.towers[S.towers.length - 1]; u.x = tw.x; u.y = tw.y;
    P.mode = 'menu'; P.unit = u; assert.ok(Play.light(P)); for (const o of S.units) o.done = true; for (let i = 0; i < 600 && !P.cut; i++) Play.update(P, 1 / 30); return P; };
  const P = mk(); assert.ok(P.cut, 'có khoảnh khắc tháp sáng'); const def = DATA.cutscenes[P.cut.id] || DATA.cutscenes.thap;
  assert.strictEqual(P.cut.dur, def.dur);
  G.map = P.S; G.play = P; G.cs = null; const before = JSON.stringify(Save.packBattle(P.S));
  E.cutSync(P); assert.ok(G.cs && G.cs.moment === P.cut); assert.strictEqual(E.cutPose(P.S.units[0]), null);
  for (let i = 0; i < 90; i++) { Play.update(P, 1 / 30); E.cutSync(P); E.cutStep(1 / 30); }
  near(G.cs.t, P.cut.t); const a = snap(); assert.ok(Math.abs(G.cs.st.cx - P.cut.x * 2) < 1e-6, 'camera ở ô tháp'); assert.ok(E.cutLine(), 'có câu thoại');
  assert.strictEqual(JSON.stringify(Save.packBattle(P.S)), before, 'cutscene không đổi trận');
  const P2 = mk(); G.map = P2.S; G.play = P2; G.cs = null; E.cutSync(P2); for (let i = 0; i < 90; i++) { Play.update(P2, 1 / 30); E.cutSync(P2); } assert.strictEqual(snap(), a, 'tất định');
  assert.ok(E.cutSkip()); assert.ok(!P2.cut && !G.cs && !G.ending && !G.csDone);
  const P3 = mk(); G.map = P3.S; G.play = P3; E.cutSync(P3); for (let i = 0; i < 400 && P3.cut; i++) { Play.update(P3, 1 / 30); E.cutSync(P3); } assert.ok(!P3.cut && !G.cs && !G.ending);
});
console.log(n + ' bài kiểm thử đạt');
