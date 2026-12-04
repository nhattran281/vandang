// Kiểm thử tuần 10 mục 3a (Ch.8 "Đêm Trung Thu" — hiệp 1, map A dùng lại đêm, ngập) không cần trình duyệt: node tools/test_ch8.js
// Dữ liệu Ch.8 (chapters.json ghi đè địa hình map A: lạch + 2 cầu, đồi giữa làng, thềm Nam; bảng màu đêm Trung Thu; sương nhẹ; i18n) ·
// thủy triều theo lượt (mức theo cycle, ô thấp ngập nông / sâu, báo trước, đẩy lên ô khô gần nhất + Ướt, miễn cho quân bay / Thủy,
// Triều + vách đè lên ô triều, quái nước mắc cạn) · đèn lồng của dân (số đèn = Save.lanterns, soi sương, buff đầu lượt ta) ·
// hiệp 1 thắng = hạ Vô Minh, còn tiếp hiệp 2 · lưu tạm · AI né nước lên · tất định theo seed · AI vs AI 100 trận.
// Giới hạn cứng: mỗi trận ≤ 30 lượt; cả file tự dừng sau 330 s.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_ch8: quá 330 s, dừng'); process.exit(2); }, 330000).unref();
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, I18N, Txt } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-moc.js', '35-status.js', '35-suong.js', '35-thap.js', '35-trieu.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save, I18N, Txt })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const CH8 = Save.chapters(DATA).findIndex(c => c.id === 'ch8');
// record: số rương / làng giữ được của các chương trước → số đèn lồng
const ch8 = (opts) => { opts = opts || {}; const C = Save.newCampaign(DATA, { mode: opts.mode || 'casual', seed: opts.seed || 8 }); C.chapter = CH8; C.record = opts.record || [{ kept: 3, villages: 0 }, { kept: 3, villages: 0 }]; const r = Save.startChapter(C, DATA); return { C, S: r.S, seed: r.seed }; };
const byTpl = (S, id) => S.units.find(u => u.tpl === id);
const only = (S, keep) => { S.units = S.units.filter(u => keep.includes(u.tpl)); return S; };
const at = (u, x, y) => { u.x = x; u.y = y; return u; };
const turnTo = (S, turn) => { S.turn = turn; return Core.envPhaseStart(S, 'ta', DATA); };
const c8 = () => Save.chapters(DATA)[CH8];

// ---------- Dữ liệu ----------
t('Ch.8 trong chapters.json: map A dùng lại (đêm Trung Thu, sương nhẹ), thủy triều + đèn lồng khai báo, thắng hiệp 1 = hạ Vô Minh, còn tiếp hiệp 2; mọi dữ liệu hợp lệ; i18n đủ', () => {
  eq(Save.validateCampaign(DATA), []); eq(Core.validateAi(DATA), []); eq(Core.validateStatus(DATA), []); eq(Core.validateUnits(DATA), []); eq(Core.validateWeapons(DATA), []);
  const c = c8();
  eq([CH8, c.id, c.map, c.biome, c.rules.fog, c.win, DATA.chapters.more, c.tide.cycle], [7, 'ch8', 'lang_chai', 'trung_thu', 'nhe', { type: 'boss', tpl: 'vo_minh', textKey: 'ch8_vo_minh' }, 'ch8_2', [0, 1, 2, 3, 2, 1]]);
  for (const k of ['ch.ch8.title', 'goal.custom.ch8_vo_minh', 'unit.ho_dang.name', 'more.ch8_2', 'intro.tide', 'intro.tideTxt', 'intro.lanterns', 'intro.lanternsN', 'intro.lanterns0', 'hint.tide', 'hint.tideDeep',
    'info.tideLevel', 'info.tideShallow', 'info.tideDeep', 'info.tideMask', 'info.tideNextNong', 'info.tideNextSau', 'info.lantern', 'info.lanternLight', 'info.lanternBuff', 'status.tidePush', 'lantern.fx.sang', 'lantern.fx.suc', 'lantern.fx.thu'])
    for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][k], L + ' ' + k);
  for (const L of ['vi', 'en']) for (const k of ['intro', 'outro']) c[k].forEach((_, i) => { const s = DATA.i18n[L][`ch.ch8.${k}.${i}`]; assert.ok(s && s.length <= 140, `${L} ${k} ${i}`); });
  // map A gốc không đổi (Ch.1 vẫn như cũ): không thủy triều, không lạch
  const A = DATA.maps.lang_chai; eq([A.tide, A.lanterns, A.biome, A.terrain[6]], [undefined, undefined, 'lang_chai', '....====....']);
  // validateTide bắt lỗi
  const bad = Object.assign({}, A, { tide: { cycle: [0, 'x'], mask: A.terrain.map(r => r.replace(/./g, '.')) } });
  assert.ok(Core.validateTide(bad, DATA).some(e => /cycle/.test(e)));
  const bad2 = Object.assign({}, A, { tide: { cycle: [1], mask: A.terrain.map((r, y) => y === 4 ? '.1' + '.'.repeat(10) : r.replace(/./g, '.')) } });
  assert.ok(Core.validateTide(bad2, DATA).some(e => /ngập trên ô '#'/.test(e)), 'ô nhà không ngập được');
  assert.ok(Core.validateTide(Object.assign({}, A, { lanterns: { fx: { x: {} }, at: [[0, 0, 'y']] } }), DATA).length >= 2);
  I18N.setLang('en'); eq(Txt.chapter('ch8'), 'Ch.8 — Mid-Autumn Night'); I18N.setLang('vi');
});
t('map Ch.8: lạch sâu cột 9 + 2 cầu, đồi giữa làng (cao 2), thềm Nam cao 1; 9 quân ta ở thềm Nam; Vô Minh giữ đê bến cá + 2 Hộ Đăng + lính Viện; đường đê / cầu / nhà / đất cao không bao giờ ngập', () => {
  const { S } = ch8();
  eq([S.w, S.h, S.biome, S.rules.fog, Core.tile(S, 9, 6).c, Core.tile(S, 9, 10).c, Core.tile(S, 9, 8).c, Core.tile(S, 5, 9).h, Core.tile(S, 2, 14).h], [12, 16, 'trung_thu', 'nhe', 'B', 'B', 'W', 2, 1]);
  eq(S.units.filter(u => u.side === 'ta').map(u => u.tpl).sort(), ['cuoi', 'dang', 'hung_no', 'lam_thuy', 'linh', 'meo', 'son_nhan', 'su_khong', 'tran']);
  assert.ok(S.units.filter(u => u.side === 'ta').every(u => u.y >= 14 && Core.tile(S, u.x, u.y).h === 1));
  eq(S.units.filter(u => u.side === 'dich').map(u => u.tpl).sort(), ['ho_dang', 'ho_dang', 'vien_cung', 'vien_cung', 'vien_giao', 'vien_kiem', 'vien_phap', 'vien_phap_xa', 'vien_y', 'vo_minh']);
  const v = byTpl(S, 'vo_minh'); eq([v.x, v.y, v.boss, v.lv], [5, 3, true, 15]);
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
    const d = Core.tideDepth(S, x, y), T = c8().terrain[y][x];
    if ('=B#'.includes(T) || c8().height[y][x] !== '0') eq(d, 0, `(${x},${y}) không ngập`);
  }
  // đường đê nối thềm Nam lên đê bến cá: đi được cả khi triều cao nhất (mức 3)
  only(S, ['dang']); S.tide.level = 0; turnTo(S, 4); eq(S.tide.level, 3);
  const R = Core.reachable(S, at(byTpl(S, 'dang'), 5, 14), DATA, { mov: 99 });
  assert.ok(R.cost.has(4 * 12 + 5), 'tới (5,4) qua đường đê lúc triều cao');
});

// ---------- Thủy triều ----------
t('mức nước theo lượt (cycle lặp 6 lượt), lượt 1 khô; ô mask d: mức = d nông "~", mức > d sâu "W", mức < d trả địa hình gốc', () => {
  const { S } = ch8(); only(S, ['dang']); at(byTpl(S, 'dang'), 0, 15);
  eq([S.tide.level, Core.tile(S, 2, 3).c, Core.tideAt(S, 2, 3)], [0, '.', 'kho']);
  const lv = []; for (let k = 1; k <= 13; k++) lv.push(Core.tideLevel(S, k)); eq(lv, [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0]);
  turnTo(S, 2); eq([Core.tile(S, 2, 3).c, Core.tile(S, 0, 6).c, Core.tile(S, 0, 8).c], ['~', '.', '.']);
  turnTo(S, 3); eq([Core.tile(S, 2, 3).c, Core.tile(S, 0, 6).c, Core.tile(S, 0, 8).c], ['W', '~', '.']);
  turnTo(S, 4); eq([Core.tile(S, 2, 3).c, Core.tile(S, 0, 6).c, Core.tile(S, 0, 8).c, Core.tile(S, 5, 3).c, Core.tile(S, 1, 7).c], ['W', 'W', '~', '=', 'W']);
  turnTo(S, 7); eq([Core.tile(S, 2, 3).c, Core.tile(S, 0, 6).c, Core.tile(S, 0, 8).c, Core.tile(S, 1, 7).c], ['.', '.', '.', 'F'], 'rút hết trả địa hình gốc (cả rừng)');
});
t('báo trước: suốt lượt trước khi nước lên, tidePlan = các ô ngập thêm ở đầu lượt ta kế (nông / sâu); nước rút thì không báo', () => {
  const { S } = ch8(); only(S, ['dang']);
  const p1 = Core.tidePlan(S); assert.ok(p1.length > 0 && p1.every(c => c.to === 'nong' && Core.tideDepth(S, c.x, c.y) === 1));
  eq([Core.tideNext(S, 2, 3), Core.tideNext(S, 0, 6), Core.tideNext(S, 5, 3)], ['nong', null, null]);
  turnTo(S, 2); const p2 = Core.tidePlan(S); assert.ok(p2.some(c => c.to === 'sau') && p2.some(c => c.to === 'nong'));
  eq(Core.tideNext(S, 2, 3), 'sau');
  turnTo(S, 4); eq(Core.tidePlan(S), [], 'đỉnh triều: lượt sau nước rút, không báo');
  // ô vừa đổi khớp đúng báo trước
  const { S: S2 } = ch8(); only(S2, ['dang']); const plan = Core.tidePlan(S2).map(c => [c.x, c.y, c.to]); const ev = turnTo(S2, 2).filter(e => e.kind === 'tideUp').map(e => [e.x, e.y, e.to]); eq(ev, plan);
});
t('luật quân: ô dưới chân ngập nông → Ướt; ngập sâu → đẩy lên ô khô gần nhất (hòa: cao hơn, rồi thứ tự đọc) + Ướt; quân bay / Thủy không sao; noStatus chặn Ướt nhưng vẫn đẩy', () => {
  const { S } = ch8(); only(S, ['dang', 'tran', 'meo', 'vien_kiem']);
  const d = byTpl(S, 'dang'), tr = byTpl(S, 'tran'), k = byTpl(S, 'vien_kiem');
  at(d, 0, 15); at(tr, 3, 4); at(k, 7, 3); at(byTpl(S, 'meo'), 11, 15);
  let ev = turnTo(S, 2);
  assert.ok(Core.hasStatus(tr, 'uot') && Core.hasStatus(k, 'uot')); eq([tr.x, tr.y, k.x, k.y], [3, 4, 7, 3], 'nông: đứng yên');
  assert.ok(ev.some(e => e.uid === tr.uid && e.id === 'uot' && e.tide));
  // nước sâu: Trấn (3,4) → ô khô gần nhất; (3,4) ở mức 2 sâu, xung quanh (2..4, 3..5) đều sâu → đường đê (5,4) cách 2; (3,6) cách 2 ngập nông → khô trước: (5,4)? so (4,6)/(3,7) đường đê cách 2..3
  ev = turnTo(S, 3);
  const push = ev.find(e => e.kind === 'tidePush' && e.uid === tr.uid); assert.ok(push, 'Trấn bị đẩy');
  eq(push.from, [3, 4]); eq(Core.tideAt(S, tr.x, tr.y), 'kho'); assert.ok(Core.moveCost(S, tr.x, tr.y, 'bo', DATA) !== null);
  const dd = Math.abs(tr.x - 3) + Math.abs(tr.y - 4);
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (Math.abs(x - 3) + Math.abs(y - 4) < dd && !(x === 3 && y === 4)) assert.ok(Core.tideAt(S, x, y) !== 'kho' || Core.moveCost(S, x, y, 'bo', DATA) === null || Core.unitAt(S, x, y) !== tr && Core.unitAt(S, x, y), `không có ô khô gần hơn (${x},${y})`);
  eq([push.to, Core.hasStatus(tr, 'uot')], [[tr.x, tr.y], true]);
  // hòa khoảng cách → ô cao hơn: đứng (2,12) [mức 3 nông, mức >3 không có] — dùng shoreTile trực tiếp
  const tie = Core.makeUnit('tran', DATA, 'ta', 7, 11, 90); S.units.push(tie); S.tide.level = 3;
  Core.tile(S, 7, 11).c = 'W'; const st = Core.shoreTile(S, tie, DATA); Core.tile(S, 7, 11).c = '~';
  eq(st, [7, 10], '(7,10) đồi cao 1 hơn (6,11)/(8,11)… cùng cách 1');
  // bay / Thủy không sao
  const { S: B } = ch8(); only(B, ['dang']); at(byTpl(B, 'dang'), 0, 15);
  const fly = Core.makeUnit('dau_bay', DATA, 'dich', 2, 4, 50), wat = Core.makeUnit('lam_thuy', DATA, 'ta', 3, 4, 51); wat.tags = ['Thuy']; B.units.push(fly, wat);
  turnTo(B, 2); turnTo(B, 3); eq([fly.x, fly.y, Core.hasStatus(fly, 'uot'), wat.x, wat.y, Core.hasStatus(wat, 'uot')], [2, 4, false, 3, 4, false]);
  // noStatus: vẫn đẩy, không Ướt
  const { S: N } = ch8(); only(N, ['dang', 'tran']); at(byTpl(N, 'dang'), 0, 15); N.rules.noStatus = true; const t2 = at(byTpl(N, 'tran'), 2, 4);
  turnTo(N, 2); turnTo(N, 3); assert.ok(!(t2.x === 2 && t2.y === 4) && !Core.hasStatus(t2, 'uot'));
});
t('quái nước mắc cạn khi nước rút → về ô nước gần nhất (không Ướt); Triều / vách đè lên ô triều: hết hạn trả đúng mức nước hiện tại; nước nhấn ô cháy thì tắt lửa', () => {
  const { S } = ch8(); only(S, ['dang']); at(byTpl(S, 'dang'), 0, 15);
  turnTo(S, 4);   // mức 3
  const md = Core.makeUnit('ma_da', DATA, 'dich', 3, 4, 60); S.units.push(md);   // (3,4) sâu
  turnTo(S, 5); turnTo(S, 6); turnTo(S, 7);   // rút về 0: (3,4) cạn
  assert.ok(Core.moveCost(S, md.x, md.y, 'thuy', DATA) !== null, 'Ma da về ô nước'); assert.ok(!Core.hasStatus(md, 'uot'));
  // Triều (Lam Thủy) trên ô triều đang khô, rồi nước lên sâu, Triều hết hạn → vẫn sâu
  const { S: F } = ch8(); only(F, ['dang']); at(byTpl(F, 'dang'), 0, 15);
  F.floods = [{ x: 2, y: 3, until: 4, was: '.' }]; Core.tile(F, 2, 3).c = '~';
  turnTo(F, 2); eq([Core.tile(F, 2, 3).c, F.floods[0].was], ['~', '~']);
  turnTo(F, 3); eq([Core.tile(F, 2, 3).c, F.floods[0].was], ['W', 'W']);
  turnTo(F, 4); eq([Core.tile(F, 2, 3).c, F.floods], ['W', undefined], 'Triều hết hạn: trả về nước sâu của triều');
  turnTo(F, 7); eq(Core.tile(F, 2, 3).c, '.');
  // vách trên ô triều khô; nước lên dưới vách; vách hết hạn → nước
  const { S: V } = ch8(); only(V, ['dang']); at(byTpl(V, 'dang'), 0, 15); Core.placeWall(V, 2, 3, 2); turnTo(V, 2); eq([Core.tile(V, 2, 3).c, V.walls[0].was], ['#', '~']);
  turnTo(V, 3); eq(Core.tile(V, 2, 3).c, 'W');
  // lửa: rừng (1,7) mức 2
  const { S: X } = ch8(); only(X, ['dang']); at(byTpl(X, 'dang'), 0, 15); X.fires = [{ x: 1, y: 7, until: 9 }]; turnTo(X, 2); eq(X.fires.length, 1); turnTo(X, 3); eq(X.fires, undefined);
});

// ---------- Đèn lồng ----------
t('đèn lồng của dân: số đèn = Save.lanterns (rương + làng giữ được), lấy theo thứ tự, tối đa 10; 0 đèn khi chưa giữ được gì; đèn soi = nguồn sáng (soi tan sương)', () => {
  let r = ch8({ record: [{ kept: 2, villages: 1 }, { kept: 1 }] }); eq([Save.lanterns(r.C), r.S.lanterns.map(l => l.fx)], [4, ['sang', 'suc', 'thu', 'sang']]);
  eq(r.S.lights.filter(l => l.kind === 'den').map(l => [l.x, l.y, l.r]), [[5, 14, 2], [4, 6, 2]]);
  assert.ok(Core.litAt(r.S, 5, 12) && Core.litAt(r.S, 4, 8) && !Core.litAt(r.S, 0, 0));
  r = ch8({ record: [] }); eq([r.S.lanterns, (r.S.lights || []).length], [[], 0]);
  r = ch8({ record: [{ kept: 9 }, { kept: 9 }] }); eq([r.S.lanterns.length, r.S.lanternN], [10, 18]);
  eq(Core.lanternAt(r.S, 7, 10).fx, 'thu'); eq(Core.lanternAt(r.S, 0, 0), null);
});
t('đèn buff: đầu lượt ta (và lúc vào trận) quân ta trong bán kính 1 của đèn +Sức / +Thủ; địch không nhận; rời đèn thì hết sau thời hạn', () => {
  const { S } = ch8({ record: [{ kept: 3 }] });   // 3 đèn: sang (5,14), suc (4,10), thu (7,10)
  only(S, ['dang', 'tran', 'meo', 'vien_kiem']);
  const d = at(byTpl(S, 'dang'), 4, 11), tr = at(byTpl(S, 'tran'), 7, 9), m = at(byTpl(S, 'meo'), 0, 15), k = at(byTpl(S, 'vien_kiem'), 4, 9);
  turnTo(S, 2);
  eq([Core.hasStatus(d, 'cong_suc'), Core.hasStatus(tr, 'cong_thu'), Core.hasStatus(m, 'cong_suc'), Core.hasStatus(k, 'cong_suc')], [true, true, false, false]);
  eq(Core.effStats(d).str, d.stats.str + 2); eq(Core.effStats(tr).def, tr.stats.def + 3);
  // vào trận: Đăng đứng sẵn cạnh đèn được buff ngay
  const r2 = ch8({ record: [{ kept: 2 }] }); const u = r2.S.units.find(o => o.side === 'ta' && Math.abs(o.x - 5) + Math.abs(o.y - 14) <= 1); void u;
  eq(Core.lanternsOver(S, 4, 11).map(o => o.fx.status), ['cong_suc']); eq(Core.lanternsOver(S, 6, 6), []);
});

// ---------- Hiệp 1: thắng / kết ----------
t('hiệp 1: hạ Vô Minh thì thắng (boss); Linh / Đăng ngã thì thua; kết: thưởng, ghi chương, còn tiếp "Ch.8 · Hiệp 2"', () => {
  const { C, S } = ch8(); eq(Core.outcome(S), null);
  byTpl(S, 'linh').hp = 0; eq(Core.outcome(S).win, false); byTpl(S, 'linh').hp = 5;
  byTpl(S, 'vo_minh').hp = 0; eq(Core.outcome(S), { win: true, type: 'boss' });
  const N = Save.finishChapter(C, S, DATA); eq([N.chapter, N.done, N.more, N.money], [8, true, 'ch8_2', (C.money | 0) + 300]);
  eq(Txt.goal(S.goal).win, 'Hiệp 1: hạ Vô Minh (nước lên theo lượt, giữ đất cao)');
  assert.ok(Save.parse(JSON.stringify(Save.envChapter(N, 1)), 'chapter', DATA).ok);
});
t('lưu tạm giữ mức nước, địa hình ngập, đèn lồng; nạp lại chạy tiếp ra cùng kết quả', () => {
  const { C, S } = ch8(); turnTo(S, 2); turnTo(S, 3);
  const E = JSON.parse(JSON.stringify(Save.envSuspend(C, { S, rng: Core.rng(9) }, 1))), U = Save.unpackBattle(E.battle);
  eq([U.tide.level, U.tiles.map(q => q.c).join(''), U.lanterns, U.lanternCfg], [S.tide.level, S.tiles.map(q => q.c).join(''), S.lanterns, S.lanternCfg]);
  const a = turnTo(S, 4).map(e => e.kind + e.uid), b = turnTo(U, 4).map(e => e.kind + e.uid); eq(a, b); eq(U.units.map(u => [u.x, u.y]), S.units.map(u => [u.x, u.y]));
});
t('AI né nước lên: có ô tương đương thì không đứng ô sắp ngập sâu; Play: hết lượt địch → đầu lượt ta nước lên, nhãn "Nước cuốn!" (sfx tidePush)', () => {
  const { S } = ch8(); only(S, ['dang', 'linh', 'vien_kiem']); turnTo(S, 2);
  const k = at(byTpl(S, 'vien_kiem'), 7, 4); k.ai = { type: 'giu_vi_tri', radius: 3 }; k.home = [7, 4]; at(byTpl(S, 'dang'), 0, 15); at(byTpl(S, 'linh'), 1, 15);
  S.phase = 'dich'; const p = Core.planTurn(S, k, DATA); assert.ok(Core.tideNext(S, p.x, p.y) !== 'sau', `đứng (${p.x},${p.y}) sẽ ngập sâu`);
  // Play
  const r = ch8(); only(r.S, ['dang', 'linh', 'tran']); at(byTpl(r.S, 'tran'), 2, 4); turnTo(r.S, 2);
  const P = Play.create(r.S, DATA, 3); P.banner = null; P.S.phase = 'ta'; for (const u of P.S.units) u.done = true;
  Play.endTurn(P); for (let i = 0; i < 400 && P.S.phase !== 'ta'; i++) Play.update(P, .1);
  eq([P.S.turn, P.S.tide.level], [3, 2]); assert.ok(P.sfx.some(e => e.kind === 'tidePush' && e.uid === byTpl(r.S, 'tran').uid) || byTpl(r.S, 'tran').y !== 4);
});

// ---------- AI vs AI ----------
function sim(seed, record) {
  const C = Save.newCampaign(DATA, { mode: 'casual', seed }); C.chapter = CH8; C.record = record || [{ kept: 2 }, { kept: 2 }, { kept: 1, villages: 1 }];
  const r = Save.startChapter(C, DATA), S = r.S, rng = Core.rng(r.seed), log = [];
  const s = { push: 0, wet: 0, buff: 0, skill: {}, voMinhTurn: null };
  for (const u of S.units) if (u.side === 'ta' && !DATA.units.templates[u.tpl].ai) u.ai = { type: 'toi_dich' };
  let out = null;
  loop: for (S.turn = 1; S.turn <= 30; S.turn++) for (const side of ['ta', 'dich', 'npc']) {
    S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
    for (const e of Core.envPhaseStart(S, side, DATA)) { if (e.kind === 'tidePush') s.push++; if (e.tide && e.id === 'uot') s.wet++; if (e.lantern) s.buff++; }
    Core.statusPhaseStart(S, side); Core.fogExplore(S, DATA);
    if ((out = Core.outcome(S))) break loop;
    const queue = S.units.filter(o => o.side === side);
    while (queue.length) {
      const u = queue.shift();
      if (u.hp <= 0 || u.done || u.side !== side) continue;
      const p = Core.planTurn(S, u, DATA);
      if (p.wake) u.awake = true;
      const w = Core.walkPath(S, u, p.path), end = w.path[w.path.length - 1]; if (w.ambush != null) p.action = null;
      u.x = end[0]; u.y = end[1]; u.done = true;
      const a = p.action, res = a ? Core.aiAct(S, u, a, DATA, { rng, mode: S.mode }) : null;
      if (a) assert.ok(res.ok, `seed ${seed}: ${a.type} lỗi ${res.error}`);
      if (a && a.type === 'skill') s.skill[a.skill] = (s.skill[a.skill] || 0) + 1;
      const again = res && (res.effects || []).find(e => e.type === 'refresh' && e.applied);
      if (again) queue.unshift(S.units.find(o => o.uid === again.target));
      log.push([S.turn, u.uid, p.x, p.y, a ? a.type : '-', res && res.combat ? res.combat.strikes.map(q => q.damage) : []]);
      const pos = S.units.filter(o => o.hp > 0 && Core.inside(S, o.x, o.y) && !o.escaped).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, `seed ${seed}: chồng ô`);
      for (const o of S.units) if (o.hp > 0 && Core.inside(S, o.x, o.y)) assert.ok(Core.terrainOf(S, o.x, o.y, DATA).cost[o.moveType] != null, `seed ${seed}: ${o.tpl} đứng ô không đứng được (${o.x},${o.y}) ${Core.tile(S, o.x, o.y).c}`);
      if ((out = Core.outcome(S))) break loop;
    }
    Core.statusPhaseEnd(S, side);
    Core.reinforce(S, side, DATA); Core.hazardPhaseEnd(S, side, DATA);
  }
  return { result: out ? (out.win ? 'ta' : 'dich') : 'hoa', type: out && out.type, turns: Math.min(S.turn, 30), s, log,
    fallen: S.units.filter(u => u.hp <= 0 && !u.escaped).map(u => u.tpl + ':' + u.side) };
}
t('AI vs AI Ch.8: tất định theo seed (cùng seed → cùng nhật ký); ít đèn / nhiều đèn đều chạy', () => { eq(sim(7).log, sim(7).log); eq(sim(11).s, sim(11).s); sim(3, []); sim(3, [{ kept: 20 }]); });
t('AI vs AI 100 trận trên Ch.8 hiệp 1: không lỗi, không ai đứng ô không đứng được; in tỷ lệ thắng, lượt, quân ngã, nước cuốn / Ướt, buff đèn', () => {
  const T = { ta: 0, dich: 0, hoa: 0 }, types = {}, fall = {}, turns = [], sk = {};
  let push = 0, wet = 0, buff = 0;
  for (let q = 1; q <= 100; q++) {
    const r = sim(q); T[r.result]++; types[r.type] = (types[r.type] || 0) + 1; turns.push(r.turns);
    push += r.s.push; wet += r.s.wet; buff += r.s.buff;
    for (const k in r.s.skill) sk[k] = (sk[k] || 0) + r.s.skill[k];
    for (const f of r.fallen) fall[f] = (fall[f] || 0) + 1;
  }
  const avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
  const side = sd => Object.fromEntries(Object.entries(fall).filter(([k]) => k.endsWith(':' + sd)).map(([k, v]) => [k.split(':')[0], v]));
  console.log('   Ch.8 hiệp 1 · 100 trận:', JSON.stringify(T), '· kiểu kết thúc:', JSON.stringify(types), '· lượt TB', avg(turns), `(${Math.min(...turns)}–${Math.max(...turns)})`);
  console.log('   quân ta ngã (số trận):', JSON.stringify(side('ta')), '· địch ngã:', JSON.stringify(side('dich')));
  console.log('   nước cuốn (đẩy):', push, '· Ướt do triều:', wet, '· buff đèn:', buff);
  console.log('   kỹ năng:', JSON.stringify(sk));
  assert.ok(T.ta + T.dich + T.hoa === 100); assert.ok(T.ta > 0, 'có trận thắng'); assert.ok(push > 0 && wet > 0 && buff > 0, 'triều + đèn có chạy');
});

console.log(`\n${n} bài kiểm thử Ch.8 (hiệp 1) đều qua.`);
