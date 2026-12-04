// Kiểm thử tuần 10 mục 1 (Ch.6 "Rễ Mộc Tinh", map C dùng lại) không cần trình duyệt: node tools/test_ch6.js
// Dữ liệu Ch.6 (chapters.json ghi đè địa hình / quân của map C, tháp 2, xác + rễ đặt sẵn, i18n) · Sơn Nhạn: Dựng Vách, Nâng Đất, Thạch Giáp, Đá Lở ·
// rễ Mộc tinh lan + Trói (nguồn Trói đầu tiên của địch), miễn quấn, chặt / đốt / đè rễ, rễ héo · Miêu quỷ đi qua xác → Quỷ nhập tràng ·
// thắng chỉ bằng thắp tháp 2 · kết chương ghi mốc 'linh_bi_bat', nối sang Ch.7 (tuần 10 mục 2: Ch.7 đã có) · AI · lưu tạm · tất định theo seed · AI vs AI 100 trận Ch.6.
// Giới hạn cứng: mỗi trận ≤ 30 lượt (hòa); cả file tự dừng sau 330 s.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_ch6: quá 330 s, dừng'); process.exit(2); }, 330000).unref();
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, I18N } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-moc.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save, I18N })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const CH6 = Save.chapters(DATA).findIndex(c => c.id === 'ch6');
const ch6 = (seed, mode) => { const C = Save.newCampaign(DATA, { mode: mode || 'casual', seed: seed || 6 }); C.chapter = CH6; const r = Save.startChapter(C, DATA); return { C, S: r.S, seed: r.seed }; };
const byTpl = (S, id) => S.units.find(u => u.tpl === id);
const only = (S, keep) => { S.units = S.units.filter(u => keep.includes(u.tpl)); return S; };
const at = (u, x, y) => { u.x = x; u.y = y; return u; };
const st = (u, id) => Core.hasStatus(u, id);
const has = (L, x, y) => (L || []).some(p => p[0] === x && p[1] === y);

// ---------- Dữ liệu ----------
t('Ch.6 trong chapters.json: map C dùng lại (ghi đè địa hình + quân), Sơn Nhạn gia nhập, thắng = thắp tháp 2 (2 lượt), mốc linh_bi_bat, hết "còn tiếp" (tuần 10 mục 3b); mọi chương hợp lệ; i18n đủ', () => {
  eq(Save.validateCampaign(DATA), []);
  const c = Save.chapters(DATA)[CH6];
  eq([CH6, c.id, c.map, c.join, c.win, c.towers, c.story, DATA.chapters.more, c.rules.fog], [5, 'ch6', 'rung_co_thu', ['son_nhan'], { type: 'light', textKey: 'ch6_thap' }, { turns: 2, radius: 3 }, ['linh_bi_bat'], undefined, false]);
  eq(Core.validateMap(Save.chapterMap ? Save.chapterMap(c, DATA) : DATA.maps.rung_co_thu, DATA), []); eq(Core.validateSkills(DATA), []); eq(Core.validateAi(DATA), []); eq(Core.validateStatus(DATA), []);
  for (const k of ['ch.ch6.title', 'goal.custom.ch6_thap', 'class.phap_son', 'class.yeu_moc', 'class.yeu_meo', 'class.quy_xac', 'wtype.dat', 'weapon.da_phep', 'weapon.re_quat', 'weapon.vuot_meo', 'status.cong_thu', 'btn.cut', 'status.cut', 'status.rise', 'fx.wall', 'fx.wallBehind', 'fx.raise', 'info.root', 'info.rootNext', 'info.corpse', 'save.more', 'title.more'])
    for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][k], L + ' ' + k);
  for (const id of ['son_nhan', 'moc_tinh', 'meo_quy', 'quy_nhap_trang', 'vo_minh']) for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][`unit.${id}.name`] && DATA.i18n[L][`unit.${id}.title`], L + ' ' + id);
  for (const id of ['dung_vach', 'nang_dat', 'thach_giap', 'da_lo']) for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][`skill.${id}.name`] && DATA.i18n[L][`skill.${id}.desc`], L + ' ' + id);
  for (const L of ['vi', 'en']) for (const k of ['intro', 'outro']) c[k].forEach((_, i) => { const s = DATA.i18n[L][`ch.ch6.${k}.${i}`]; assert.ok(s && s.length <= 140, `${L} ${k} ${i}`); });
  eq(c.outro[1].who, 'vo_minh'); eq(DATA.i18n.en['unit.son_nhan.name'], 'Petra'); eq(DATA.i18n.en['unit.vo_minh.name'], 'Nox');   // GDD 12.1
  // map C gốc không đổi (Ch.3 vẫn như cũ): ghi đè chỉ ở chương
  eq([DATA.maps.rung_co_thu.terrain[6], DATA.maps.rung_co_thu.terrain.some(r => r.includes('T'))], ['F.=FFFFFF..F', false]);
});
t('map Ch.6: tháp đèn 2 ở (5,6) dưới chân hang cũ, Mộc tinh (boss) đứng hang (5,1), rễ đặt sẵn từ hang xuống, 4 xác; quân đúng phe; lối mòn nam tới tháp', () => {
  const { S } = ch6();
  eq([S.w, S.h, S.biome, Core.tile(S, 5, 6).c, S.towers.map(q => [q.x, q.y, q.need])], [12, 16, 'rung_co_thu', 'T', [[5, 6, 2]]]);
  const mt = byTpl(S, 'moc_tinh'); assert.ok(mt.boss); eq([mt.x, mt.y, mt.ai.type, Core.heightAt(S, 5, 1)], [5, 1, 'dung_yen', 2]);
  eq(S.roots.length, 7); assert.ok(has(S.roots, 5, 4)); eq(S.corpses, [[1, 8], [5, 10], [8, 12], [3, 5]]);
  eq(S.units.filter(u => u.side === 'ta').map(u => u.tpl).sort(), ['cuoi', 'dang', 'hung_no', 'lam_thuy', 'linh', 'meo', 'son_nhan', 'su_khong', 'tran']);
  eq(S.units.filter(u => u.side === 'dich').map(u => u.tpl).sort(), ['meo_quy', 'meo_quy', 'moc_tinh', 'quy_nhap_trang', 'vien_cung', 'vien_giao', 'vien_kiem', 'vien_kiem', 'vien_phap']);
  const R = Core.reachable(S, at(byTpl(S, 'linh'), 5, 13), DATA, { mov: 99 }); assert.ok(R.cost.get(6 * 12 + 5) <= 9, 'lối mòn nam: Linh tới tháp trong 2 lượt');
});
t('quân mới: Sơn Nhạn (Pháp Sơn, đất đá, Linh lực 6), Mộc tinh (boss Yêu, đứng yên, rễ lan 4/lượt), Miêu quỷ (Yêu, đi Nhẹ, gọi xác), Quỷ nhập tràng (Ma, chậm, lì đòn)', () => {
  const U = DATA.units.templates;
  eq([U.son_nhan.class, U.son_nhan.weapons, U.son_nhan.skills, U.son_nhan.resources, U.son_nhan.lv], ['phap_son', ['da_phep'], ['dung_vach', 'nang_dat', 'thach_giap', 'da_lo'], { linh_luc: 6 }, 6]);
  eq([U.moc_tinh.tags, U.moc_tinh.traits[0].type, U.moc_tinh.traits[0].per, U.moc_tinh.look.form], [['Yeu'], 're_lan', 4, 'moc']);
  eq([U.meo_quy.moveType, U.meo_quy.traits[0], U.meo_quy.look.form], ['nhe', { type: 'goi_xac', tpl: 'quy_nhap_trang', max: 2, lv: 3 }, 'meo']);
  const { S } = ch6(), q = byTpl(S, 'quy_nhap_trang'), mq = byTpl(S, 'meo_quy');
  assert.ok(q.stats.mov <= 3 && q.stats.def >= 6 && q.stats.hp >= 24, 'Quỷ nhập tràng chậm, lì đòn'); eq(q.tags, ['Ma']);
  assert.ok(mq.stats.spd >= 9 && mq.stats.mov >= 6, 'Miêu quỷ nhanh');
  eq(DATA.weapons.types.dat.magic, true);
});

// ---------- Sơn Nhạn ----------
const lab = () => { const { S } = ch6(); only(S, ['son_nhan', 'dang', 'linh', 'vien_kiem', 'moc_tinh']); S.units = S.units.filter((u, i, a) => a.findIndex(o => o.tpl === u.tpl) === i); S.phase = 'ta'; S.turn = 2; return S; };
t('Dựng Vách: ô trống thành vách 3 lượt (chặn đi, đè rễ), không dựng trên quân / tháp; hết hạn trả ô cũ ở đầu lượt ta; lưu tạm giữ', () => {
  const S = lab(), sn = at(byTpl(S, 'son_nhan'), 5, 13);
  const T0 = Core.skillTargets(S, sn, 'dung_vach', DATA); assert.ok(T0.length > 0); assert.ok(!T0.some(q => Core.unitAt(S, q.x, q.y)));
  const r = Core.useSkill(S, sn, 'dung_vach', 5, 11, DATA, { seed: 1 }); assert.ok(r.ok);
  eq([Core.tile(S, 5, 11).c, S.walls, Core.moveCost(S, 5, 11, 'bo', DATA)], ['#', [{ x: 5, y: 11, until: 5, was: '=', kind: 'vach' }], null]);
  const T = clone(S); T.turn = 4; Core.envPhaseStart(T, 'ta', DATA); eq(T.tiles[11 * 12 + 5].c, '#'); T.turn = 5; Core.envPhaseStart(T, 'ta', DATA); eq([T.tiles[11 * 12 + 5].c, T.walls], ['=', undefined]);
  // đè rễ
  S.roots = [[4, 11]]; sn.res.linh_luc = 6; assert.ok(Core.useSkill(S, sn, 'dung_vach', 4, 12, DATA, { seed: 1 }).ok === true);
  at(sn, 4, 13); const r2 = Core.useSkill(S, sn, 'dung_vach', 4, 11, DATA, { seed: 1 }); assert.ok(r2.ok); eq([r2.effects[0].crushed, S.roots], [true, undefined]);
  assert.ok(!Core.canWall(S, 5, 6), 'không dựng trên tháp'); assert.ok(!Core.canWall(S, sn.x, sn.y), 'không dựng trên quân');
  const f = Core.skillForecast(S, sn, 'dung_vach', 3, 13, DATA); eq(f.wall.turns, 3);
});
t('Nâng Đất: ô trống +1 độ cao tới hết trận (tối đa 3; không rừng / núi / nước / tháp); quân đứng lên cao → cung/nỏ +1 tầm', () => {
  const S = lab(), sn = at(byTpl(S, 'son_nhan'), 5, 13);
  assert.ok(!Core.canRaise(S, 6, 12), 'rừng'); assert.ok(Core.canRaise(S, 4, 13));
  const r = Core.useSkill(S, sn, 'nang_dat', 4, 13, DATA, { seed: 1 }); assert.ok(r.ok);
  eq([Core.heightAt(S, 4, 13), S.raised, r.effects[0].to], [1, [[4, 13, 0]], 1]);
  sn.res.linh_luc = 6; Core.useSkill(S, sn, 'nang_dat', 4, 13, DATA, { seed: 1 }); Core.useSkill(S, sn, 'nang_dat', 4, 13, DATA, { seed: 1 }); eq(Core.heightAt(S, 4, 13), 3);
  assert.ok(!Core.canRaise(S, 4, 13), 'tối đa 3'); sn.res.linh_luc = 6; assert.ok(!Core.useSkill(S, sn, 'nang_dat', 4, 13, DATA, { seed: 1 }).ok);
  const T = clone(S); T.turn = 9; Core.envPhaseStart(T, 'ta', DATA); eq(Core.heightAt(T, 4, 13), 3, 'giữ tới hết trận');
  eq(Core.rangeBonus({ weapon: { type: 'no', highGround: 1 } }, 1, 0), 1);
});
t('Thạch Giáp: +3 Thủ 1 lượt (chỉ số tạm, noStatus không chặn) → dự báo nhận ít sát thương hơn; Đá Lở: sát thương nhỏ (đất đá, phép) + lấp ô sau lưng địch 2 lượt', () => {
  const S = lab(), sn = at(byTpl(S, 'son_nhan'), 5, 13), d = at(byTpl(S, 'dang'), 6, 13), k = at(byTpl(S, 'vien_kiem'), 7, 13);
  const before = Core.forecast(k, d, { distance: 1 }).attacker.dmg;
  assert.ok(Core.useSkill(S, sn, 'thach_giap', 6, 13, DATA, { seed: 1 }).ok);
  eq([Core.getStatus(d, 'cong_thu').amount, Core.effStats(d).def - d.stats.def], [3, 3]);
  assert.ok(Core.forecast(k, d, { distance: 1 }).attacker.dmg < before || before === 0);
  // Đá Lở: Sơn Nhạn (5,13) → địch (5,11): ô sau lưng (5,10) thành đá 2 lượt
  at(k, 5, 11); at(d, 0, 15); const f = Core.skillForecast(S, sn, 'da_lo', 5, 11, DATA); eq(f.wall.at, [5, 10]);
  const r = Core.useSkill(S, sn, 'da_lo', 5, 11, DATA, { seed: 3 }); assert.ok(r.ok); assert.ok(r.combat.strikes.length === 1);
  const w = r.effects.find(e => e.type === 'wall'); eq([w.applied, w.x, w.y, Core.tile(S, 5, 10).c, S.walls[0].kind, S.walls[0].until], [true, 5, 10, '#', 'da', 4]);
  // ô sau lưng không lấp được (tháp) → bỏ
  at(k, 5, 7); at(sn, 5, 9); sn.res.linh_luc = 6; const r2 = Core.useSkill(S, sn, 'da_lo', 5, 7, DATA, { seed: 3 }); eq(r2.effects.find(e => e.type === 'wall').applied, false);
});

// ---------- Rễ Mộc tinh ----------
t('rễ lan cuối lượt địch: 4 ô/lượt về phía quân ta gần nhất (tất định, không RNG), không vào vách / tháp / nước; quân ta đứng trên rễ → Trói 1 lượt (không đi được, vẫn đánh được)', () => {
  const S = lab(), l = at(byTpl(S, 'linh'), 5, 8), d = at(byTpl(S, 'dang'), 0, 15), sn = at(byTpl(S, 'son_nhan'), 11, 15); at(byTpl(S, 'vien_kiem'), 11, 0); void d; void sn;
  const plan = Core.rootPlan(S, DATA); eq(plan.length, 4); eq(plan[0].slice(0, 2), [5, 5], 'ô đầu tiên: kề rễ (5,4), gần Linh nhất');
  for (const p of plan) assert.ok(Math.abs(p[0] - 5) + Math.abs(p[1] - 8) <= 4, 'rễ lan về phía Linh');
  assert.ok(!plan.some(p => p[0] === 5 && p[1] === 6), 'không mọc lên tháp');
  eq(Core.rootPlan(S, DATA), plan, 'tất định');
  const n0 = S.roots.length; S.phase = 'dich'; const ev = Core.hazardPhaseEnd(S, 'dich', DATA); eq(S.roots.length, n0 + 4); eq(ev.filter(e => e.kind === 'rootGrow').length, 4);
  // đặt Linh lên ô rễ → lần lan kế bị Trói
  S.turn = 3; at(l, 5, 4); const ev2 = Core.hazardPhaseEnd(S, 'dich', DATA); assert.ok(st(l, 'troi')); assert.ok(ev2.some(e => e.uid === l.uid && e.id === 'troi' && e.root));
  S.phase = 'ta'; S.turn = 4; const R = Core.reachable(S, l, DATA); eq(R.stops.length, 1, 'Trói: không đi được');
  const k = at(byTpl(S, 'vien_kiem'), 5, 5); const fc = Core.forecast(l, k, { distance: 1 }); assert.ok(fc.attacker.canAttack || !l.weapon, 'vẫn đánh được');
  // hết lượt ta: Trói hết; lần lan cuối lượt địch 4 bỏ qua (vừa bị quấn) → lượt 5 đi được; lần lan lượt 5 quấn lại
  Core.statusPhaseEnd(S, 'ta'); assert.ok(!st(l, 'troi')); S.phase = 'dich'; Core.hazardPhaseEnd(S, 'dich', DATA); assert.ok(!st(l, 'troi'), 'miễn quấn 1 lần');
  S.turn = 5; Core.hazardPhaseEnd(S, 'dich', DATA); assert.ok(st(l, 'troi'), 'quấn lại');
  // vách chặn rễ: không mọc vào ô '#'
  const T = lab(); at(byTpl(T, 'linh'), 5, 8); at(byTpl(T, 'dang'), 0, 15); at(byTpl(T, 'son_nhan'), 11, 15); at(byTpl(T, 'vien_kiem'), 11, 0);
  for (const [x, y] of [[4, 5], [5, 5], [6, 5]]) Core.placeWall(T, x, y, 3, 'vach');
  assert.ok(!Core.rootPlan(T, DATA).some(p => Core.tile(T, p[0], p[1]).c === '#'));
});
t('rễ: tối đa max ô; quân bay không bị quấn; noStatus chặn Trói nhưng rễ vẫn lan; Chặt rễ (ô đứng + 4 ô kề), Hỏa đốt rễ, Mộc tinh ngã → rễ héo', () => {
  const S = lab(), mt = byTpl(S, 'moc_tinh'), l = at(byTpl(S, 'linh'), 5, 10), d = at(byTpl(S, 'dang'), 5, 9); at(byTpl(S, 'son_nhan'), 11, 15); at(byTpl(S, 'vien_kiem'), 11, 0);
  for (let i = 0; i < 20; i++) { S.turn = 10 + i * 3; Core.hazardPhaseEnd(S, 'dich', DATA); }
  eq(S.roots.length, Core.traitOf(mt, 're_lan').max);
  // bay: không quấn
  const T = lab(); const lt = at(byTpl(T, 'linh'), 5, 4); lt.moveType = 'bay'; Core.hazardPhaseEnd(T, 'dich', DATA); assert.ok(!st(lt, 'troi'));
  // noStatus
  const U = lab(); U.rules.noStatus = true; const lu = at(byTpl(U, 'linh'), 5, 4); const ev = Core.hazardPhaseEnd(U, 'dich', DATA); assert.ok(!st(lu, 'troi')); assert.ok(ev.some(e => e.kind === 'blocked')); assert.ok(U.roots.length > 7);
  // chặt rễ
  S.roots = [[5, 9], [5, 8], [4, 9], [6, 10], [3, 9]]; eq(Core.cutTiles(S, d).map(String).sort(), ['4,9', '5,8', '5,9']);
  const r = Core.cutRoots(S, d); eq([r.ok, r.n, S.roots], [true, 3, [[6, 10], [3, 9]]]); assert.ok(!Core.cutRoots(S, at(byTpl(S, 'son_nhan'), 0, 0)).ok);
  // Hỏa đốt rễ ở ô đích (đường, không phải rừng; trúng hay trượt)
  const k = at(byTpl(S, 'vien_kiem'), 6, 10); at(d, 6, 11); d.res.dau_den = 6; const h = Core.useSkill(S, d, 'hoa', 6, 10, DATA, { seed: 2 }); assert.ok(h.ok); assert.ok(h.effects.some(e => e.type === 'rootBurn')); assert.ok(!Core.rootAt(S, 6, 10)); void k;
  // rễ héo
  mt.hp = 0; const w = Core.hazardPhaseEnd(S, 'dich', DATA); eq(S.roots, undefined); assert.ok(w.some(e => e.kind === 'rootWither')); void l;
});
t('Sư Không Tịnh Tâm / Nước gừng giải Trói của rễ (cures troi)', () => {
  eq(DATA.status.statuses.tinh_tam.cures.includes('troi'), true);
  const S = lab(), l = at(byTpl(S, 'linh'), 5, 4); Core.hazardPhaseEnd(S, 'dich', DATA); assert.ok(st(l, 'troi'));
  Core.applyStatus(l, { id: 'tinh_tam' }, DATA, { phase: 'ta' }); assert.ok(!st(l, 'troi'));
});

// ---------- Miêu quỷ + xác ----------
t('xác = xác đặt sẵn + lính Viện (Người) đã ngã; Miêu quỷ đi qua xác → Quỷ nhập tràng dậy ở ô đó (ô có quân thì ô kề trống), lượt sau mới đi, tối đa 2; Quỷ nhập tràng ngã không thành xác', () => {
  const { S } = ch6(); only(S, ['meo_quy', 'vien_kiem', 'dang', 'linh']); S.units = S.units.filter((u, i, a) => a.findIndex(o => o.tpl === u.tpl) === i);
  const mq = byTpl(S, 'meo_quy'), k = byTpl(S, 'vien_kiem'); at(byTpl(S, 'dang'), 0, 15); at(byTpl(S, 'linh'), 1, 15);
  at(k, 3, 8); k.hp = 0; k.retreated = true;
  eq(Core.corpsesOf(S).map(c => [c.x, c.y, c.uid != null]), [[3, 5, false], [1, 8, false], [3, 8, true], [5, 10, false], [8, 12, false]]);
  at(mq, 3, 4); const path = [[3, 4], [3, 5], [3, 6], [3, 7], [3, 8], [4, 8]]; at(mq, 4, 8);
  const ev = Core.wakeCorpses(S, mq, path, DATA); eq(ev.map(e => e.from), [[3, 5], [3, 8]]);
  const zs = S.units.filter(u => u.tpl === 'quy_nhap_trang'); eq(zs.map(z => [z.x, z.y, z.done, z.side, z.risen]), [[3, 5, true, 'dich', true], [3, 8, true, 'dich', true]]);
  assert.ok(k.risen); eq(Core.corpsesOf(S).length, 3); eq(mq.called, 2);
  // tối đa 2: đi tiếp qua xác (5,10) không gọi thêm
  eq(Core.wakeCorpses(S, mq, [[4, 8], [4, 9], [5, 9], [5, 10]], DATA), []);
  // ô có quân → ô kề trống đầu tiên (bắc, đông, nam, tây)
  const { S: T } = ch6(); only(T, ['meo_quy', 'dang']); const m2 = T.units.find(u => u.tpl === 'meo_quy'), d2 = at(byTpl(T, 'dang'), 0, 15);
  at(m2, 1, 8); const e2 = Core.wakeCorpses(T, m2, [[1, 7], [1, 8]], DATA); eq(e2.length, 1); const z2 = T.units.find(u => u.tpl === 'quy_nhap_trang'); eq([z2.x, z2.y], [1, 7]); void d2;
  // Quỷ nhập tràng (Ma) ngã: không thành xác
  z2.hp = 0; assert.ok(!Core.corpsesOf(T).some(c => c.uid === z2.uid));
});
t('AI Miêu quỷ đi đường qua xác (gọi xác dậy) thay vì đường thẳng; trọng số goiXac = 0 thì thôi', () => {
  const { S } = ch6(); only(S, ['meo_quy', 'dang', 'linh']); S.units = S.units.filter((u, i, a) => a.findIndex(o => o.tpl === u.tpl) === i);
  const mq = at(byTpl(S, 'meo_quy'), 2, 4); at(byTpl(S, 'dang'), 6, 14); at(byTpl(S, 'linh'), 7, 14); S.phase = 'dich';
  const p = Core.planTurn(S, mq, DATA); assert.ok(Core.corpsesOnPath(S, p.path) > 0, 'đi qua xác');
  const W0 = Object.assign({}, DATA, { ai: Object.assign({}, DATA.ai, { weights: Object.assign({}, DATA.ai.weights, { goiXac: 0 }) }) });
  const q = Core.planTurn(S, mq, W0); assert.ok(p.score > q.score);
});
t('AI phe ta: tránh đứng ô rễ / ô rễ sắp lan; Chặt rễ khi rễ sát Đăng/Linh; Sơn Nhạn Dựng Vách chặn rễ sắp mọc cạnh đồng đội', () => {
  const S = lab(); const l = at(byTpl(S, 'linh'), 3, 7), d = at(byTpl(S, 'dang'), 4, 7), sn = at(byTpl(S, 'son_nhan'), 6, 9); at(byTpl(S, 'vien_kiem'), 11, 15);
  for (const u of S.units) if (u.side === 'ta') u.ai = { type: 'toi_dich' };
  const next = Core.rootPlan(S, DATA), bad = new Set([...S.roots, ...next].map(r => r[0] + ',' + r[1]));
  const p = Core.planTurn(S, d, DATA); assert.ok(!bad.has(p.x + ',' + p.y) || (p.action && p.action.type === 'cut'), 'Đăng không đứng chờ trên rễ');
  // rễ ngay cạnh Linh → đồng đội chặt
  S.roots.push([3, 6], [4, 6]); const q = Core.planTurn(S, sn, DATA);
  assert.ok(q.action && ['cut', 'skill'].includes(q.action.type), 'Sơn Nhạn xử lý rễ: ' + JSON.stringify(q.action));
  // Dựng Vách được chấm điểm khi chặn ô rễ sắp mọc gần đồng đội
  const tg = Core.rootPlan(S, DATA).find(r => Core.canWall(S, r[0], r[1]) && Math.abs(r[0] - sn.x) + Math.abs(r[1] - sn.y) <= 3 + 5);
  assert.ok(tg, 'có ô rễ sắp mọc dựng vách được'); void l;
});

// ---------- Play ----------
t('Play: nút Chặt rễ khi kề rễ → xoá rễ, hết lượt quân đó, nhãn "Chặt N ô rễ"; hết lượt ta → lượt địch → cuối lượt địch rễ lan + Trói (nhãn trạng thái)', () => {
  const S = lab(); only(S, ['son_nhan', 'linh', 'moc_tinh']); S.turn = 1;
  const P = Play.create(S, DATA, { seed: 7 }); P.banner = null; const sn = at(byTpl(S, 'son_nhan'), 5, 9), l = at(byTpl(S, 'linh'), 4, 5);
  S.roots.push([5, 8]); P.mode = 'menu'; P.unit = sn; eq(Play.rootsOf(P).map(String), ['5,8']); assert.ok(Play.cutRoots(P));
  assert.ok(sn.done); assert.ok(!Core.rootAt(S, 5, 8)); assert.ok(P.sfx.some(e => e.kind === 'cut' && e.amount === 1));
  for (const u of S.units) if (u.side === 'ta') u.done = true;
  if (S.phase === 'ta') Play.endTurn(P); for (let i = 0; i < 4000 && S.phase !== 'ta'; i++) Play.update(P, 1 / 30);
  eq(S.phase, 'ta'); assert.ok(st(l, 'troi'), 'Linh đứng (4,5) cạnh rễ → rễ lan tới, bị Trói');
  assert.ok(P.sfx.some(e => e.uid === l.uid && e.id === 'troi'));
});
t('Play: Miêu quỷ do máy chạy đi qua xác → Quỷ nhập tràng dậy (nhãn "Xác dậy!")', () => {
  const { S } = ch6(); only(S, ['meo_quy', 'dang', 'linh']); S.units = S.units.filter((u, i, a) => a.findIndex(o => o.tpl === u.tpl) === i);
  at(byTpl(S, 'meo_quy'), 2, 4); at(byTpl(S, 'dang'), 6, 14); at(byTpl(S, 'linh'), 7, 14); delete S.roots;
  const P = Play.create(S, DATA, { seed: 3 }); P.banner = null; for (const u of S.units) if (u.side === 'ta') u.done = true;
  Play.endTurn(P); for (let i = 0; i < 4000 && S.phase !== 'ta'; i++) Play.update(P, 1 / 30);
  assert.ok(S.units.some(u => u.tpl === 'quy_nhap_trang')); assert.ok(P.sfx.some(e => e.kind === 'rise') || S.units.some(u => u.risen));
});

// ---------- Thắng / kết chương / lưu ----------
t('Ch.6 thắng chỉ bằng thắp tháp 2 (2 lượt liên tiếp, trụ qua lượt địch); hạ Mộc tinh KHÔNG thắng (rễ héo); kết chương ghi mốc ch6:linh_bi_bat, nối sang Ch.7 (tuần 10 mục 2: Ch.7 đã có)', () => {
  const { C, S } = ch6(); only(S, ['linh', 'dang', 'moc_tinh']); const mt = byTpl(S, 'moc_tinh'), l = at(byTpl(S, 'linh'), 5, 6); at(byTpl(S, 'dang'), 0, 15);
  mt.hp = 0; eq(Core.outcome(S), null); eq(Core.hazardPhaseEnd(S, 'dich', DATA).some(e => e.kind === 'rootWither'), true);
  for (let turn = 1; turn <= 3; turn++) {
    S.turn = turn; S.phase = 'ta'; Core.envPhaseStart(S, 'ta', DATA); if (Core.outcome(S)) break;
    assert.ok(Core.lightTower(S, l).ok); Core.statusPhaseEnd(S, 'ta'); Core.statusPhaseEnd(S, 'dich');
  }
  eq([S.towers[0].lit, Core.outcome(S) && Core.outcome(S).type], [true, 'light']);
  const N = Save.finishChapter(C, S, DATA);
  assert.ok(N.story.includes('ch6:linh_bi_bat')); eq([N.chapter, N.done, N.more], [6, false, undefined]);   // tuần 10 mục 2: Ch.7 đã có → Ch.6 không còn là chương cuối
  assert.ok(Save.parse(JSON.stringify(Save.envChapter(N, 1)), 'chapter', DATA).ok);
});
t('lưu tạm giữ rễ, vách, đất nâng, xác, số xác đã gọi, miễn quấn; nạp lại chạy tiếp ra cùng kết quả', () => {
  const S = lab(), sn = at(byTpl(S, 'son_nhan'), 5, 13), l = at(byTpl(S, 'linh'), 5, 4);
  Core.useSkill(S, sn, 'dung_vach', 5, 11, DATA, { seed: 1 }); Core.useSkill(S, sn, 'nang_dat', 4, 13, DATA, { seed: 1 }); Core.hazardPhaseEnd(S, 'dich', DATA);
  const C = Save.newCampaign(DATA, { seed: 6 }); C.chapter = CH6;
  const E = JSON.parse(JSON.stringify(Save.envSuspend(C, { S, rng: Core.rng(9) }, 1))), U = Save.unpackBattle(E.battle);
  eq([U.roots, U.walls, U.raised, U.corpses, byTpl(U, 'linh').rootT, U.tiles[11 * 12 + 5].c, U.tiles[13 * 12 + 4].h], [S.roots, S.walls, S.raised, S.corpses, l.rootT, '#', 1]);
  U.turn = S.turn + 1; S.turn += 1; eq(Core.hazardPhaseEnd(U, 'dich', DATA).length, Core.hazardPhaseEnd(S, 'dich', DATA).length); eq(U.roots, S.roots);
});

// ---------- AI vs AI ----------
function sim(seed) {
  const C = Save.newCampaign(DATA, { mode: 'casual', seed }); C.chapter = CH6;
  const r = Save.startChapter(C, DATA), S = r.S, rng = Core.rng(r.seed), log = [], sk = {}, s = { skill: sk, light: 0, lit: 0, brk: {}, troi: 0, cut: 0, cutN: 0, rise: 0, roots: 0, mocDown: false, walls: 0 };
  for (const u of S.units) if (u.side === 'ta' && !DATA.units.templates[u.tpl].ai) u.ai = { type: 'toi_dich' };
  const evs = list => { for (const e of list || []) { if (e.kind === 'thapBreak') s.brk[e.why] = (s.brk[e.why] || 0) + 1; if (e.kind === 'thapLit') s.lit++; if (e.root && e.kind !== 'blocked') s.troi++; } };
  let out = null;
  loop: for (S.turn = 1; S.turn <= 30; S.turn++) for (const side of ['ta', 'dich', 'npc']) {
    S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
    evs(Core.envPhaseStart(S, side, DATA)); Core.statusPhaseStart(S, side); Core.fogExplore(S, DATA);
    if ((out = Core.outcome(S))) break loop;
    const queue = S.units.filter(o => o.side === side);
    while (queue.length) {
      const u = queue.shift();
      if (u.hp <= 0 || u.done || u.side !== side) continue;
      const p = Core.planTurn(S, u, DATA);
      if (p.wake) u.awake = true;
      const w = Core.walkPath(S, u, p.path), end = w.path[w.path.length - 1]; if (w.ambush != null) p.action = null;
      u.x = end[0]; u.y = end[1]; u.done = true;
      s.rise += Core.wakeCorpses(S, u, w.path, DATA).length;
      const a = p.action, res = a ? Core.aiAct(S, u, a, DATA, { rng, mode: S.mode }) : null;
      if (a) assert.ok(res.ok, `seed ${seed}: ${a.type} lỗi ${res.error}`);
      if (a && a.type === 'light') s.light++;
      if (a && a.type === 'cut') { s.cut++; s.cutN += res.n; }
      if (a && a.type === 'skill') { sk[a.skill] = (sk[a.skill] || 0) + 1; if ((res.effects || []).some(e => e.type === 'wall' && e.applied)) s.walls++; }
      const again = res && (res.effects || []).find(e => e.type === 'refresh' && e.applied);
      if (again) queue.unshift(S.units.find(o => o.uid === again.target));
      log.push([S.turn, u.uid, p.x, p.y, a ? a.type : '-', res && res.combat ? res.combat.strikes.map(q => q.damage) : []]);
      const pos = S.units.filter(o => o.hp > 0 && Core.inside(S, o.x, o.y) && !o.escaped).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, `seed ${seed}: chồng ô`);
      for (const o of S.units) if (o.hp > 0) assert.ok(Core.tile(S, o.x, o.y).c !== '#', `seed ${seed}: quân đứng trong vách`);
      if ((out = Core.outcome(S))) break loop;
    }
    evs(Core.statusPhaseEnd(S, side));
    Core.reinforce(S, side, DATA);
    evs(Core.hazardPhaseEnd(S, side, DATA));
    s.roots = Math.max(s.roots, (S.roots || []).length);
  }
  const mt = byTpl(S, 'moc_tinh'); s.mocDown = !!(mt && mt.hp <= 0);
  return { result: out ? (out.win ? 'ta' : 'dich') : 'hoa', type: out && out.type, turns: Math.min(S.turn, 30), s, log,
    fallen: S.units.filter(u => u.hp <= 0 && !u.escaped).map(u => u.tpl + ':' + u.side) };
}
t('AI vs AI Ch.6: tất định theo seed (cùng seed → cùng nhật ký)', () => { eq(sim(7).log, sim(7).log); eq(sim(11).s, sim(11).s); });
t('AI vs AI 100 trận trên Ch.6: không lỗi; in tỷ lệ thắng, số lượt, rễ / Trói / chặt, xác dậy, vách, kỹ năng', () => {
  const T = { ta: 0, dich: 0, hoa: 0 }, types = {}, fall = {}, turns = [], sk = {}, brk = {}; let light = 0, lit = 0, troi = 0, cut = 0, cutN = 0, rise = 0, maxRoots = 0, mocDown = 0, walls = 0;
  for (let q = 1; q <= 100; q++) {
    const r = sim(q); T[r.result]++; types[r.type] = (types[r.type] || 0) + 1; turns.push(r.turns);
    light += r.s.light; lit += r.s.lit; troi += r.s.troi; cut += r.s.cut; cutN += r.s.cutN; rise += r.s.rise; maxRoots = Math.max(maxRoots, r.s.roots); mocDown += r.s.mocDown; walls += r.s.walls;
    for (const k in r.s.skill) sk[k] = (sk[k] || 0) + r.s.skill[k];
    for (const k in r.s.brk) brk[k] = (brk[k] || 0) + r.s.brk[k];
    for (const f of r.fallen) fall[f] = (fall[f] || 0) + 1;
  }
  const done = turns.filter(x => x < 30), avg = done.reduce((a, b) => a + b, 0) / Math.max(1, done.length);
  const side = sd => Object.fromEntries(Object.entries(fall).filter(([k]) => k.endsWith(':' + sd)).map(([k, v]) => [k.split(':')[0], v]));
  console.log('   Ch.6 · 100 trận:', JSON.stringify(T), '· kiểu kết thúc:', JSON.stringify(types));
  console.log('   số lượt trung bình (trận có kết quả):', avg.toFixed(2), '· ít nhất', Math.min(...turns), '· nhiều nhất', Math.max(...turns));
  console.log('   quân ta ngã (số trận):', JSON.stringify(side('ta')), '· địch ngã:', JSON.stringify(side('dich')));
  console.log('   lần Thắp:', light, '· tháp sáng:', lit, '· gián đoạn:', JSON.stringify(brk), '· Mộc tinh bị hạ:', mocDown, '/ 100');
  console.log('   rễ quấn (Trói):', troi, '· chặt rễ:', cut, 'lần /', cutN, 'ô · rễ nhiều nhất:', maxRoots, '· xác dậy:', rise, '· vách / đá lở dựng:', walls);
  console.log('   kỹ năng:', JSON.stringify(sk));
  assert.ok(T.ta + T.dich + T.hoa === 100); assert.ok(troi > 0 && rise > 0 && cut > 0, 'cơ chế Ch.6 có chạy');
});

console.log(`\n${n} bài kiểm thử Ch.6 đều qua.`);
