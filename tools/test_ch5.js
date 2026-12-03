// Kiểm thử tuần 9 mục 4 (Map E + Ch.5 "Đầm Hồ Tinh") không cần trình duyệt: node tools/test_ch5.js
// Dữ liệu Ch.5 (chapters.json, map dam_ho, quân mới, i18n) · Lam Thủy: Triều (ô thành nước), Cuốn (kéo), Sương Mát (hồi + Ướt dập Bỏng),
// Sét Ướt (sét lan theo nước / đầm / quân Ướt) · Hồ tinh gây Mê hoặc (nguồn Mê hoặc đầu tiên của địch) · Ch.5 thắng bằng Linh thắp tháp
// (hạ Hồ tinh không thắng), tháp xua sương toàn map, Linh thăng Đèn Thiêng · AI · tất định theo seed · AI vs AI 100 trận Ch.5.
// Giới hạn cứng: mỗi trận ≤ 30 lượt (hòa); cả file tự dừng sau 280 s.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_ch5: quá 280 s, dừng'); process.exit(2); }, 280000).unref();
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, I18N } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save, I18N })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const CH5 = Save.chapters(DATA).findIndex(c => c.id === 'ch5');
const ch5 = (seed, mode) => { const C = Save.newCampaign(DATA, { mode: mode || 'casual', seed: seed || 5 }); C.chapter = CH5; const r = Save.startChapter(C, DATA); return { C, S: r.S, seed: r.seed }; };
const byTpl = (S, id) => S.units.find(u => u.tpl === id);
const only = (S, keep) => { S.units = S.units.filter(u => keep.includes(u.tpl)); return S; };
const at = (u, x, y) => { u.x = x; u.y = y; return u; };
const st = (u, id) => Core.hasStatus(u, id);

// ---------- Dữ liệu ----------
t('Ch.5 trong chapters.json: map E dam_ho, Lam Thủy gia nhập, thắng = thắp tháp (light), sương nhẹ, tháp 1 lượt xua sương cả map; mọi chương hợp lệ; i18n đủ', () => {
  eq(Save.validateCampaign(DATA), []);
  const c = Save.chapters(DATA)[CH5];
  eq([CH5, c.id, c.map, c.join, c.win, c.rules.fog, c.rules.noStatus, c.towers], [4, 'ch5', 'dam_ho', ['lam_thuy'], { type: 'light', textKey: 'ch5_thap' }, 'nhe', false, { turns: 1, radius: 'map' }]);
  eq(Core.validateMap(DATA.maps.dam_ho, DATA), []); eq(Core.validateSkills(DATA), []); eq(Core.validateAi(DATA), []); eq(Core.validateStatus(DATA), []);
  for (const k of ['ch.ch5.title', 'map.dam_ho', 'goal.custom.ch5_thap', 'class.phap_thuy', 'class.phap_su', 'class.yeu_ho', 'weapon.giot_set', 'weapon.mi_ho', 'fx.flood', 'fx.chain', 'fx.chainN', 'fx.pull1', 'status.chain', 'status.chainMiss'])
    for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][k], L + ' ' + k);
  for (const id of ['lam_thuy', 'ho_tinh', 'vien_phap']) for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][`unit.${id}.name`] && DATA.i18n[L][`unit.${id}.title`], L + ' ' + id);
  for (const id of ['trieu', 'cuon', 'suong_mat', 'set_uot']) for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][`skill.${id}.name`] && DATA.i18n[L][`skill.${id}.desc`], L + ' ' + id);
  for (const L of ['vi', 'en']) for (const k of ['intro', 'outro']) c[k].forEach((_, i) => { const s = DATA.i18n[L][`ch.ch5.${k}.${i}`]; assert.ok(s && s.length <= 140, `${L} ${k} ${i}`); });
});
t('map E: 12×16, đầm lầy (chi phí 3 quân bộ / 2 Nhẹ / 1 Thủy, dẫn sét), 2 lối đất nổi cao 1 bậc từ bờ nam tới đảo tháp (6,7), lối bắc lên gò Hồ tinh; quân đứng đúng phe', () => {
  const { S } = ch5(), m = DATA.maps.dam_ho, sw = DATA.terrain.tiles.S;
  eq([S.w, S.h, S.rules.fog, S.biome, Core.tile(S, 6, 7).c, Core.heightAt(S, 6, 7)], [12, 16, 'nhe', 'dam_ho', 'T', 1]);
  eq([sw.cost.bo, sw.cost.nhe, sw.cost.thuy, sw.flags], [3, 2, 1, ['dan']]);
  assert.ok(S.tiles.filter(tl => tl.c === 'S').length >= 70, 'phần lớn là đầm lầy');
  // Hai lối nổi: chỉ đi trên ô cao ≥ 1 (không lội đầm) vẫn tới được tháp từ bờ nam, qua cả lối tây lẫn lối đông.
  const dry = (x, y) => Core.heightAt(S, x, y) >= 1 && Core.terrainOf(S, x, y, DATA).cost.bo !== null;
  const reach = (sx, sy, block) => { const seen = new Set([sy * 12 + sx]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const a = x + dx, b = y + dy; if (!Core.inside(S, a, b) || seen.has(b * 12 + a) || !dry(a, b) || (block && block(a, b))) continue; seen.add(b * 12 + a); q.push([a, b]); } } return seen; };
  assert.ok(reach(2, 14).has(7 * 12 + 6), 'bờ nam → tháp');
  assert.ok(reach(2, 14, (x, y) => x >= 6 && y >= 8).has(7 * 12 + 6), 'lối tây');
  assert.ok(reach(9, 14, (x, y) => x <= 5 && y >= 8).has(7 * 12 + 6), 'lối đông');
  assert.ok(reach(6, 7).has(2 * 12 + 6), 'đảo tháp → gò Hồ tinh (lối bắc)');
  // Ô nước kề lối đi (Ma da kéo được): mỗi lối có ít nhất 1 ô
  const wet = (x, y) => (Core.terrainOf(S, x, y, DATA).flags || []).includes('nuoc');
  const edge = list => list.some(([x, y]) => [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => Core.inside(S, x + dx, y + dy) && wet(x + dx, y + dy)));
  assert.ok(edge([[2, 10], [3, 9], [2, 11]]) && edge([[8, 10], [9, 11], [8, 9]]) && edge([[5, 7], [7, 6]]));
  eq(S.units.filter(u => u.side === 'ta').map(u => u.tpl).sort(), ['cuoi', 'dang', 'hung_no', 'lam_thuy', 'linh', 'meo', 'su_khong', 'tran']);
  eq(S.units.filter(u => u.side === 'dich').map(u => u.tpl).sort(), ['ho_tinh', 'ma_da', 'ma_da', 'ma_da', 'vien_cung', 'vien_giao', 'vien_kiem', 'vien_kiem', 'vien_phap', 'vien_phap']);
  const ho = byTpl(S, 'ho_tinh'); assert.ok(ho.boss); eq([ho.x, ho.y, ho.items], [6, 2, ['nuoc_gung']]);
  eq(S.chests.map(c => [c.x, c.y, c.item]), [[4, 1, 'an_den']]);
  eq(Object.keys(m.decor).sort(), ['forest', 'swamp', 'water']);
});
t('quân mới: Lam Thủy (Pháp Thủy, sét, Linh lực 6: Triều / Cuốn / Sương Mát / Sét Ướt), Hồ tinh (boss Yêu, đi Nhẹ, Mị hồ, gây Mê hoặc 50%), pháp sư Viện (lửa đèn)', () => {
  const U = DATA.units.templates;
  eq([U.lam_thuy.class, U.lam_thuy.weapons, U.lam_thuy.skills, U.lam_thuy.resources], ['phap_thuy', ['giot_set'], ['trieu', 'cuon', 'suong_mat', 'set_uot'], { linh_luc: 6 }]);
  eq([U.ho_tinh.class, U.ho_tinh.tags, U.ho_tinh.moveType, U.ho_tinh.traits[0], U.ho_tinh.look.form], ['yeu_ho', ['Yeu'], 'nhe', { type: 'gay_trang_thai', status: 'me_hoac', turns: 1, chance: 50 }, 'ho']);
  eq([U.vien_phap.class, U.vien_phap.weapons, DATA.classes.classes.phap_su.weaponTypes], ['phap_su', ['lua_den'], ['lua_den', 'set']]);
  eq(DATA.weapons.items.giot_set.type, 'set'); assert.ok(DATA.weapons.types.set.effective.includes('set_nuoc'));
});

// ---------- Lam Thủy ----------
const lab = () => { const { S } = ch5(); only(S, ['lam_thuy', 'dang', 'linh', 'ma_da', 'vien_kiem', 'vien_phap']); S.phase = 'ta'; return S; };
t('Triều: ô đồng / đường / đầm → nước nông 3 lượt (chi phí, cờ nuoc / dan theo nước), quân trên ô bị Ướt; không nhắm tháp / rương / ô cháy / ô nước; hết hạn ở đầu lượt ta thứ 3 thì trả địa hình cũ', () => {
  const S = lab(), lt = at(byTpl(S, 'lam_thuy'), 3, 13), k = S.units.find(u => u.tpl === 'vien_kiem' && u.x === 4); at(k, 3, 12);
  const T = Core.skillTargets(S, lt, 'trieu', DATA).map(q => q.x + ',' + q.y);
  assert.ok(T.includes('3,12') && T.includes('4,13') && T.includes('2,11') && !T.includes('3,10') && !T.includes('3,13'), 'ô bờ / đầm / lối được; ô nước / ô mình không');
  S.turn = 1; const was = Core.tile(S, 3, 12).c, r = Core.useSkill(S, lt, 'trieu', 3, 12, DATA, { seed: 1 }); assert.ok(r.ok);
  eq([Core.tile(S, 3, 12).c, st(k, 'uot'), S.floods, Core.floodAt(S, 3, 12)], ['~', true, [{ x: 3, y: 12, until: 4, was }], true]);
  eq(Core.terrainOf(S, 3, 12, DATA).id, 'nuocNong'); assert.ok(!Core.canFlood(S, 3, 12), 'không ngập lại'); eq(r.effects[0].wet, true);
  eq(Core.moveCost(S, 3, 12, 'thuy', DATA), 1);
  // Không nhắm: tháp, rương, ô đang cháy
  S.fires = [{ x: 4, y: 13, until: 9 }]; eq([Core.canFlood(S, 6, 7), Core.canFlood(S, 4, 1), Core.canFlood(S, 4, 13)], [false, false, false]); delete S.fires;
  // Lưu tạm giữ ô ngập; hết hạn: đầu lượt ta 4 (lượt 1 + 3)
  for (S.turn = 2; S.turn <= 3; S.turn++) Core.envPhaseStart(S, 'ta', DATA); eq(Core.tile(S, 3, 12).c, '~');
  S.turn = 4; const ev = Core.envPhaseStart(S, 'ta', DATA); eq([Core.tile(S, 3, 12).c, S.floods, ev.some(e => e.kind === 'floodOut' && e.x === 3 && e.y === 12)], [was, undefined, true]);
  // Ma da lặn được trên ô vừa ngập (ô có cờ nuoc)
  const md = S.units.find(u => u.tpl === 'ma_da'); S.turn = 5; Core.useSkill(S, Object.assign(lt, { res: { linh_luc: 6 } }), 'trieu', 4, 13, DATA, { seed: 1 }); at(md, 4, 13); delete md.sub; Core.dive(S, 'dich', DATA); assert.ok(md.sub, 'Ma da lặn');
});
t('Cuốn: kéo địch (tầm 2–3) lại gần 1 ô; kéo xuống nước → Ướt; ô trước mặt có quân / là ô người dùng thì không kéo, không mất máu; dự báo khớp', () => {
  const S = lab(), lt = at(byTpl(S, 'lam_thuy'), 2, 12), k = S.units.find(u => u.tpl === 'vien_kiem' && u.x === 4);
  at(k, 2, 10); eq(Core.skillTargets(S, lt, 'cuon', DATA).map(q => q.x + ',' + q.y), ['2,10']);
  const f = Core.skillForecast(S, lt, 'cuon', 2, 10, DATA); eq([f.push.to, f.push.moved, f.push.bump], [[2, 11], true, 0]);
  assert.ok(Core.useSkill(S, lt, 'cuon', 2, 10, DATA, { seed: 1 }).ok); eq([k.x, k.y, k.hp, k.stats.hp], [2, 11, k.stats.hp, k.hp]);
  // kéo xuống nước: Lam Thủy (5,10) bờ phải ao, lính ở (3,10)? — ao (3,10) là nước: kéo lính đứng (2,10) về (3,10)
  lt.res.linh_luc = 6; at(lt, 4, 10); at(k, 2, 10); const md = S.units.find(u => u.tpl === 'ma_da' && u.x === 3); at(md, 0, 0);
  const r = Core.useSkill(S, lt, 'cuon', 2, 10, DATA, { seed: 1 }); assert.ok(r.ok); eq([k.x, k.y, st(k, 'uot'), r.effects[0].wet], [3, 10, true, true]);
  // ô trước mặt có quân: đứng yên
  lt.res.linh_luc = 6; at(k, 2, 10); const d = at(byTpl(S, 'dang'), 3, 10); const r2 = Core.useSkill(S, lt, 'cuon', 2, 10, DATA, { seed: 1 }); eq([k.x, k.y, r2.effects[0].moved, r2.effects[0].why, r2.effects[0].bump], [2, 10, false, 'unit', 0]); at(d, 0, 15);
  // tầm 1 không nhắm được (range min 2)
  at(k, 5, 10); assert.ok(!Core.skillTargets(S, lt, 'cuon', DATA).some(q => q.x === 5 && q.y === 10));
});
t('Sương Mát: hồi Phép + 1 (tầm 0–2) + Ướt 1 lượt → dập Bỏng, chặn Bỏng mới; hồi chính mình được', () => {
  const S = lab(), lt = at(byTpl(S, 'lam_thuy'), 5, 13), d = at(byTpl(S, 'dang'), 6, 14);
  d.hp = 5; Core.applyStatus(d, { id: 'bong' }, DATA, { phase: 'dich' }); assert.ok(st(d, 'bong'));
  const r = Core.useSkill(S, lt, 'suong_mat', 6, 14, DATA, { seed: 1 }); assert.ok(r.ok);
  eq([d.hp, st(d, 'bong'), st(d, 'uot')], [5 + Core.effStats(lt).mag + 1, false, true]);
  const v = Core.applyStatus(d, { id: 'bong' }, DATA, { phase: 'dich' }); eq([v.kind, st(d, 'bong')], ['blocked', false]);
  assert.ok(Core.skillTargets(S, lt, 'suong_mat', DATA).some(q => q.x === 5 && q.y === 13), 'tự dùng');
  // AI: đồng minh đang Bỏng (đủ máu) vẫn được Sương Mát
  d.hp = d.stats.hp; Core.removeStatus ? Core.removeStatus(d, 'uot') : (d.statuses = d.statuses.filter(s => s.id !== 'uot')); Core.applyStatus(d, { id: 'bong' }, DATA, { phase: 'dich' });
  lt.res.linh_luc = 6; lt.ai = { type: 'chua_tri' }; for (const u of S.units) if (u.side === 'dich') u.hp = 0;
  const p = Core.planTurn(S, lt, DATA); eq([p.action && p.action.skill, p.action && p.action.target], ['suong_mat', d.uid]);
});
t('Sét Ướt: sét khắc Thủy / Ướt; trúng thì lan qua ô dẫn (nước, đầm) và quân Ướt trong bán kính 2 — trúng cả Ma da đang lặn; mục tiêu đứng ô khô, không Ướt thì không lan; đòn chính trượt thì không lan', () => {
  const S = lab(), lt = at(byTpl(S, 'lam_thuy'), 2, 9);
  const md = S.units.filter(u => u.tpl === 'ma_da'), ks = S.units.filter(u => u.tpl === 'vien_kiem');
  at(md[0], 3, 10); at(md[1], 5, 10); at(md[2], 11, 0); at(ks[0], 4, 11); at(ks[1], 0, 0);   // (3,10) ~ · (5,10) ~ · (4,11) đầm
  md[0].sub = md[1].sub = true; for (const o of md) o.stats.hp = o.hp = 60; for (const o of ks) o.stats.hp = o.hp = 60;
  // chuỗi lan nhìn trước: (3,10) → (4,10) đầm → (5,10), (4,11); (11,0) xa
  const lit = { x: 3, y: 10, r: 1, until: 99 }; S.lights = [lit];   // Soi để nhắm được Ma da đang lặn ở (3,10)
  eq(Core.chainTargets(S, lt, md[0], DATA.skills.skills.set_uot.effects[1], DATA).map(o => o.x + ',' + o.y), ['5,10', '4,11']);
  let ok = 0;
  for (let s = 1; s <= 12; s++) {
    lt.res.linh_luc = 6; for (const o of [...md, ...ks]) o.hp = 60; md[1].sub = true;
    const r = Core.useSkill(S, lt, 'set_uot', 3, 10, DATA, { seed: s }); assert.ok(r.ok);
    const ch = r.effects.find(e => e.type === 'chain');
    if (r.combat.strikes[0].hit) {
      ok++; eq(ch.hits.map(h => h.target), [md[1].uid, ks[0].uid]); assert.ok(ch.hits.every(h => h.hit ? h.damage > 0 : h.damage === 0));
      assert.ok(r.combat.forecast.attacker.effective.length >= 1, 'sét khắc Thủy (Ma da)');
    } else eq([ch.skipped, ch.hits], [true, undefined]);
  }
  assert.ok(ok >= 6);
  // không lan: mục tiêu ô khô, không Ướt (lính kiếm đứng lối đi (2,10)); Ướt thì lan
  at(ks[1], 2, 10); assert.ok(!(Core.terrainOf(S, 2, 10, DATA).flags || []).includes('dan'));
  eq(Core.chainTargets(S, lt, ks[1], DATA.skills.skills.set_uot.effects[1], DATA).length, 0);
  Core.applyStatus(ks[1], { id: 'uot' }, DATA, { phase: 'ta' });
  assert.ok(Core.chainTargets(S, lt, ks[1], DATA.skills.skills.set_uot.effects[1], DATA).some(o => o === md[0]), 'Ướt → lan sang ao kề');
  // dự báo: số quân lan + đòn kỳ vọng
  const f = Core.skillForecast(S, lt, 'set_uot', 3, 10, DATA); eq(f.chain.map(c => c.uid), [ks[1].uid, md[1].uid, ks[0].uid], 'lính Ướt ở (2,10) cũng dẫn sét'); assert.ok(f.chain.every(c => c.fc.attacker.canAttack));
  // quân ta không dính sét lan
  const d = at(byTpl(S, 'dang'), 4, 10); assert.ok(!Core.chainTargets(S, lt, md[0], DATA.skills.skills.set_uot.effects[1], DATA).includes(d));
});
t('Sét Ướt lan hạ gục: quân ngã rút lui / outcome; cùng seed → cùng kết quả', () => {
  const run = seed => { const S = lab(), lt = at(byTpl(S, 'lam_thuy'), 3, 12); const md = S.units.filter(u => u.tpl === 'ma_da'); at(md[0], 5, 11); at(md[1], 6, 11); at(md[2], 5, 12); for (const o of md) { delete o.sub; o.hp = 3; }
    const r = Core.useSkill(S, lt, 'set_uot', 5, 11, DATA, { seed }); return [r.combat.strikes.map(s => [s.hit, s.damage]), (r.effects.find(e => e.type === 'chain').hits || []).map(h => [h.target, h.hit, h.damage, h.fell]), md.map(o => [o.hp, !!o.retreated])]; };
  let fell = 0; for (let s = 1; s <= 10; s++) { const a = run(s); eq(a, run(s)); fell += a[1].filter(h => h[3]).length; for (const [hp, re] of a[2]) assert.ok(hp > 0 || re); }
  assert.ok(fell > 0, 'có quân ngã vì sét lan');
});

// ---------- Hồ tinh ----------
t('Hồ tinh đánh trúng (cả phản đòn) mà mục tiêu còn sống → 50% Mê hoặc 1 lượt; quân ta bị mê thì máy đánh đồng đội gần nhất; Linh đang thắp bị mê → gián đoạn', () => {
  const { S } = ch5(); only(S, ['ho_tinh', 'tran', 'dang', 'linh']); const ho = byTpl(S, 'ho_tinh'), tr = byTpl(S, 'tran'), d = byTpl(S, 'dang');
  at(ho, 6, 5); at(tr, 6, 6); at(d, 7, 6); tr.stats.hp = tr.hp = 99; S.phase = 'dich';
  let charm = 0, hits = 0;
  for (let s = 1; s <= 40; s++) {
    tr.hp = 99; tr.statuses = []; const r = Core.fight(ho, tr, { seed: s, data: DATA, S, distance: 1, phase: 'dich' });
    if (r.strikes.some(x => x.from === ho.uid && x.hit && tr.hp > 0)) hits++;
    if (st(tr, 'me_hoac')) charm++;
  }
  assert.ok(hits > 10 && charm > 5 && charm < hits, `trúng ${hits}, mê ${charm}`);
  // quân ta bị mê: lượt ta máy cho đánh đồng đội gần nhất (Đăng kề)
  tr.statuses = []; Core.applyStatus(tr, { id: 'me_hoac', turns: 1 }, DATA, { phase: 'dich' }); S.phase = 'ta'; assert.ok(Core.charmed(tr));
  const p = Core.planTurn(S, tr, DATA); eq([p.action && p.action.type, p.action && p.action.target], ['attack', d.uid]);
  // Linh đang thắp bị Mê hoặc → đầu lượt sau tháp không sáng (gián đoạn 'status')
  const l = at(byTpl(S, 'linh'), 6, 7); S.phase = 'ta'; S.turn = 2; assert.ok(Core.lightTower(S, l).ok); Core.towerPhaseEnd(S, 'ta');
  Core.applyStatus(l, { id: 'me_hoac', turns: 1 }, DATA, { phase: 'dich' }); S.turn = 3; const ev = Core.towerPhaseStart(S, 'ta', DATA);
  eq([ev[0].kind, ev[0].why, S.towers[0].lit], ['thapBreak', 'status', false]);
});
t('AI Hồ tinh: giữ gò bán kính 3 quanh (6,2) — với tới Linh đang thắp trên tháp (6,7); điểm Mê hoặc cộng vào nước đánh', () => {
  const { S } = ch5(); only(S, ['ho_tinh', 'linh', 'tran']); const ho = byTpl(S, 'ho_tinh'), l = at(byTpl(S, 'linh'), 6, 7); at(byTpl(S, 'tran'), 0, 15);
  S.phase = 'ta'; S.turn = 1; assert.ok(Core.lightTower(S, l).ok, 'Linh thắp dở: le lói → Hồ tinh thấy Linh trong sương');
  S.phase = 'dich'; const p = Core.planTurn(S, ho, DATA); eq([p.action && p.action.type, p.action && p.action.target], ['attack', l.uid]); assert.ok(Math.abs(p.x - 6) + Math.abs(p.y - 2) <= 3);
  const q = Core.planTurn(S, ho, Object.assign({}, DATA, { ai: Object.assign({}, DATA.ai, { weights: Object.assign({}, DATA.ai.weights, { sleep: 0 }) }) }));
  assert.ok(p.score > q.score, 'trọng số Mê hoặc (sleep) làm nước đánh có giá trị hơn');
  void l;
});

// ---------- Ch.5: thắng bằng thắp tháp ----------
t('Ch.5 thắng khi Linh thắp tháp (đứng 1 lượt, trụ qua lượt địch): đầu lượt ta kế tháp sáng → xua sương cả map → thắng light; Linh thăng Đèn Thiêng, ghi vào đội; hạ Hồ tinh KHÔNG thắng', () => {
  const { C, S } = ch5(); only(S, ['linh', 'dang', 'ho_tinh', 'vien_kiem']);
  for (const u of S.units) if (u.side === 'dich') at(u, u.tpl === 'ho_tinh' ? 0 : 11, u.tpl === 'ho_tinh' ? 0 : 0);
  S.units = S.units.filter((u, i, a) => u.side !== 'dich' || a.findIndex(o => o.tpl === u.tpl) === i);
  const ho = byTpl(S, 'ho_tinh'); at(S.units.find(u => u.tpl === 'vien_kiem'), 11, 1);
  // hạ Hồ tinh: chưa thắng
  ho.hp = 0; eq(Core.outcome(S), null); ho.hp = 1; at(ho, 0, 0);
  const P = Play.create(S, DATA, { seed: 7 }); P.banner = null; const l = at(byTpl(S, 'linh'), 6, 8);
  eq(Core.fogOn(S), true); const g0 = Core.visionGrid(S, 'ta', DATA); assert.ok(!g0[0], 'góc map còn sương');
  eq(Play.tap(P, 6, 8), 'chon'); eq(Play.tap(P, 6, 7), 'dich'); eq(Play.tap(P, 6, 7), 'di'); for (let i = 0; i < 60 && P.anim; i++) Play.update(P, 1 / 30);
  assert.ok(Play.towerOf(P)); assert.ok(Play.light(P));
  for (const u of S.units) if (u.side === 'dich') { u.inventory = []; u.weapon = null; }
  for (const u of S.units) if (u.side === 'ta') u.done = true;
  Play.endTurn(P); for (let i = 0; i < 4000 && S.phase !== 'ta'; i++) Play.update(P, 1 / 30);
  eq(S.phase, 'ta'); assert.ok(S.towers[0].lit); assert.ok(P.cut);
  const g = Core.visionGrid(S, 'ta', DATA); assert.ok([...g].every(Boolean), 'tháp xua sương toàn map');
  Play.tap(P, 0, 0); Play.update(P, 1 / 30); eq([P.over && P.over.win, P.over && P.over.type], [true, 'light']);
  eq([l.cls, l.tier], ['den_thieng', 2]);
  const N = Save.finishChapter(C, S, DATA), m = N.party.find(x => x.tpl === 'linh'); eq([m.cls, m.tier], ['den_thieng', 2]);
  eq(N.chapter, 5); eq(N.done, false, 'Ch.6 nối tiếp Ch.5 (tuần 10 mục 1)');
});
t('lưu tạm giữ ô ngập (Triều) + tiến độ tháp; nạp lại rồi hết hạn đúng lượt', () => {
  const { S } = ch5(), lt = at(byTpl(S, 'lam_thuy'), 3, 13); S.phase = 'ta'; S.turn = 2;
  assert.ok(Core.useSkill(S, lt, 'trieu', 4, 13, DATA, { seed: 1 }).ok);
  const box = JSON.parse(JSON.stringify(S)), T = clone(box);   // packBattle = clone (S thuần dữ liệu)
  eq([T.tiles[13 * 12 + 4].c, T.floods], ['~', [{ x: 4, y: 13, until: 5, was: 'S' }]]);
  T.turn = 5; Core.envPhaseStart(T, 'ta', DATA); eq(T.tiles[13 * 12 + 4].c, 'S');
});

// ---------- AI vs AI ----------
// Như test_ch4.js (sim) + tháp. Quân ta: Sư Không chữa trị (mẫu), Mèo mở rương (mẫu), còn lại Tới đích (Linh tới tháp, đồng đội hộ tống).
function sim(seed) {
  const C = Save.newCampaign(DATA, { mode: 'casual', seed }); C.chapter = CH5;
  const r = Save.startChapter(C, DATA), S = r.S, rng = Core.rng(r.seed), log = [], sk = {}, s = { skill: sk, light: 0, lit: 0, brk: {}, charm: 0, chain: 0, chainKill: 0, flood: 0, promo: 0, opened: 0, hoDown: false };
  for (const u of S.units) if (u.side === 'ta' && !DATA.units.templates[u.tpl].ai) u.ai = { type: 'toi_dich' };
  const evs = list => { for (const e of list || []) { if (e.kind === 'thapBreak') s.brk[e.why] = (s.brk[e.why] || 0) + 1; if (e.kind === 'thapLit') { s.lit++; if (e.promote) s.promo++; } } };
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
      const a = p.action, before = S.units.map(o => [o.uid, (o.statuses || []).some(q => q.id === 'me_hoac')]), res = a ? Core.aiAct(S, u, a, DATA, { rng, mode: S.mode }) : null;
      if (a) assert.ok(res.ok, `seed ${seed}: ${a.type} lỗi ${res.error}`);
      if (a && a.type === 'light') s.light++;
      if (a && a.type === 'open') s.opened++;
      if (a && a.type === 'skill') { sk[a.skill] = (sk[a.skill] || 0) + 1; for (const e of res.effects || []) { if (e.type === 'chain') { s.chain += (e.hits || []).filter(h => h.hit).length; s.chainKill += (e.hits || []).filter(h => h.fell).length; } if (e.type === 'flood' && e.applied) s.flood++; } }
      if (u.tpl === 'ho_tinh') for (const [id, was] of before) { const o = S.units.find(v => v.uid === id); if (!was && o && (o.statuses || []).some(q => q.id === 'me_hoac')) s.charm++; }
      const again = res && (res.effects || []).find(e => e.type === 'refresh' && e.applied);
      if (again) queue.unshift(S.units.find(o => o.uid === again.target));
      log.push([S.turn, u.uid, p.x, p.y, a ? a.type : '-', res && res.combat ? res.combat.strikes.map(q => q.damage) : []]);
      const pos = S.units.filter(o => o.hp > 0 && Core.inside(S, o.x, o.y) && !o.escaped).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, `seed ${seed}: chồng ô`);
      if ((out = Core.outcome(S))) break loop;
    }
    evs(Core.statusPhaseEnd(S, side));
    Core.reinforce(S, side, DATA);
  }
  const ho = byTpl(S, 'ho_tinh'); s.hoDown = !!(ho && ho.hp <= 0);
  return { result: out ? (out.win ? 'ta' : 'dich') : 'hoa', type: out && out.type, turns: Math.min(S.turn, 30), s, log, linh: (byTpl(S, 'linh') || {}).cls,
    fallen: S.units.filter(u => u.hp <= 0 && !u.escaped).map(u => u.tpl + ':' + u.side) };
}
t('AI vs AI Ch.5: tất định theo seed (cùng seed → cùng nhật ký)', () => { eq(sim(7).log, sim(7).log); eq(sim(11).s, sim(11).s); });
t('AI vs AI 100 trận trên Ch.5: không lỗi; in tỷ lệ thắng, kiểu kết thúc, số lượt, gián đoạn thắp, Mê hoặc, sét lan, kỹ năng', () => {
  const T = { ta: 0, dich: 0, hoa: 0 }, types = {}, fall = {}, turns = [], sk = {}, brk = {}; let light = 0, lit = 0, promo = 0, charm = 0, chain = 0, chainKill = 0, flood = 0, hoDown = 0, opened = 0;
  for (let q = 1; q <= 100; q++) {
    const r = sim(q); T[r.result]++; types[r.type] = (types[r.type] || 0) + 1; turns.push(r.turns);
    light += r.s.light; lit += r.s.lit; promo += r.s.promo; charm += r.s.charm; chain += r.s.chain; chainKill += r.s.chainKill; flood += r.s.flood; hoDown += r.s.hoDown; opened += r.s.opened;
    for (const k in r.s.skill) sk[k] = (sk[k] || 0) + r.s.skill[k];
    for (const k in r.s.brk) brk[k] = (brk[k] || 0) + r.s.brk[k];
    for (const f of r.fallen) fall[f] = (fall[f] || 0) + 1;
    if (r.s.lit) eq(r.linh, 'den_thieng');
  }
  const done = turns.filter(x => x < 30), avg = done.reduce((a, b) => a + b, 0) / Math.max(1, done.length);
  const side = sd => Object.fromEntries(Object.entries(fall).filter(([k]) => k.endsWith(':' + sd)).map(([k, v]) => [k.split(':')[0], v]));
  console.log('   Ch.5 · 100 trận:', JSON.stringify(T), '· kiểu kết thúc:', JSON.stringify(types));
  console.log('   số lượt trung bình (trận có kết quả):', avg.toFixed(2), '· ít nhất', Math.min(...turns), '· nhiều nhất', Math.max(...turns));
  console.log('   quân ta ngã (số trận):', JSON.stringify(side('ta')), '· địch ngã:', JSON.stringify(side('dich')));
  console.log('   lần Thắp:', light, '· tháp sáng:', lit, '· Linh thăng Đèn Thiêng:', promo, '· gián đoạn:', JSON.stringify(brk), '· Hồ tinh bị hạ:', hoDown, '/ 100 · rương mở:', opened);
  console.log('   Hồ tinh gây Mê hoặc:', charm, '· sét lan trúng:', chain, '(hạ', chainKill + ') · Triều làm ngập:', flood, '· kỹ năng:', JSON.stringify(sk));
  assert.ok(T.ta + T.dich + T.hoa === 100); eq(promo, lit);
});

console.log(n + ' bài kiểm thử đạt');
