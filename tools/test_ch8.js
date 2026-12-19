// Kiểm thử tuần 10 mục 3a + 3b (Ch.8 "Đêm Trung Thu" — 2 hiệp, map A dùng lại đêm, ngập) không cần trình duyệt: node tools/test_ch8.js
// Dữ liệu Ch.8 (chapters.json ghi đè địa hình map A: lạch + 2 cầu, đồi giữa làng, thềm Nam; bảng màu đêm Trung Thu; sương nhẹ; i18n) ·
// thủy triều theo lượt (mức theo cycle, ô thấp ngập nông / sâu, báo trước, đẩy lên ô khô gần nhất + Ướt, miễn cho quân bay / Thủy,
// Triều + vách đè lên ô triều, quái nước mắc cạn) · đèn lồng của dân (số đèn = Save.lanterns, soi sương, buff đầu lượt ta) ·
// hiệp 1 thắng = hạ Vô Minh → sang hiệp 2 · lưu tạm · AI né nước lên · tất định theo seed.
// Mục 3b: chương nhiều hiệp (rounds, Save.nextRound giữ nguyên trạng thái, không đổi đồ) · Thuồng luồng (bơi lạch, báo + sập cầu) ·
// Ngư tinh (triều cường) · tháp cuối (đèn lồng rút ngắn, thắp = thắng, hạ Ngư tinh không thắng) · kết chiến dịch · lưu tạm hiệp 2 · AI vs AI 100 trận cả 2 hiệp.
// Giới hạn cứng: mỗi trận ≤ 40 lượt; cả file tự dừng sau 330 s.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_ch8: quá 330 s, dừng'); process.exit(2); }, 330000).unref();
const Sim = require('./sim_lib');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, I18N, Txt } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-moc.js', '35-status.js', '35-suong.js', '35-thap.js', '35-trieu.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save, I18N, Txt })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const trials = process.env.QA_FAST === '1' ? 10 : 100;
let n = 0; const ONLY = process.env.CH8_ONLY; const t = (name, fn) => { if (ONLY && !name.includes(ONLY)) return; fn(); n++; console.log('ok', name); };   // CH8_ONLY=<chuỗi>: chỉ chạy bài có tên chứa chuỗi đó (đo cân bằng)
const CH8 = Save.chapters(DATA).findIndex(c => c.id === 'ch8');
// record: số rương / làng giữ được của các chương trước → số đèn lồng
const ch8 = (opts) => { opts = opts || {}; const C = Save.newCampaign(DATA, { mode: opts.mode || 'casual', seed: opts.seed || 8 }); C.chapter = CH8; C.record = opts.record || [{ kept: 3, villages: 0 }, { kept: 3, villages: 0 }]; const r = Save.startChapter(C, DATA); return { C, S: r.S, seed: r.seed }; };
const byTpl = (S, id) => S.units.find(u => u.tpl === id);
const only = (S, keep) => { S.units = S.units.filter(u => keep.includes(u.tpl)); return S; };
const at = (u, x, y) => { u.x = x; u.y = y; return u; };
const turnTo = (S, turn) => { S.turn = turn; return Core.envPhaseStart(S, 'ta', DATA); };
const c8 = () => Save.chapters(DATA)[CH8];

// ---------- Dữ liệu ----------
t('Ch.8 trong chapters.json: map A dùng lại (đêm Trung Thu, sương nhẹ), thủy triều + đèn lồng khai báo, 2 hiệp (hạ Vô Minh → thắp tháp cuối), hết "còn tiếp"; mọi dữ liệu hợp lệ; i18n đủ', () => {
  eq(Save.validateCampaign(DATA), []); eq(Core.validateAi(DATA), []); eq(Core.validateStatus(DATA), []); eq(Core.validateUnits(DATA), []); eq(Core.validateWeapons(DATA), []);
  const c = c8();
  eq([CH8, c.id, c.map, c.biome, c.rules.fog, c.rounds.map(r => r.id), c.rounds[0].win, c.rounds[1].win, DATA.chapters.more, c.win, c.tide.cycle], [7, 'ch8', 'lang_chai', 'trung_thu', 'nhe', ['r1', 'r2'], { type: 'boss', tpl: 'vo_minh', textKey: 'ch8_vo_minh' }, { type: 'light', textKey: 'ch8_thap' }, undefined, undefined, [0, 1, 2, 3, 2, 1]]);
  for (const k of ['ch.ch8.title', 'goal.custom.ch8_vo_minh', 'goal.custom.ch8_thap', 'unit.ho_dang.name', 'unit.ngu_tinh.name', 'unit.thuong_luong.name', 'class.yeu_ngu', 'class.yeu_luong', 'weapon.song_du', 'weapon.duoi_luong',
    'save.round', 'btn.nextRound', 'hint.surge', 'hint.bridge', 'info.bridgeWarn', 'info.bridgeDown', 'status.bridgeDown', 'status.surge', 'intro.tide', 'intro.tideTxt', 'intro.lanterns', 'intro.lanternsN', 'intro.lanterns0', 'hint.tide', 'hint.tideDeep',
    'info.tideLevel', 'info.tideShallow', 'info.tideDeep', 'info.tideMask', 'info.tideNextNong', 'info.tideNextSau', 'info.lantern', 'info.lanternLight', 'info.lanternBuff', 'status.tidePush', 'lantern.fx.sang', 'lantern.fx.suc', 'lantern.fx.thu'])
    for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][k], L + ' ' + k);
  for (const L of ['vi', 'en']) { c.intro.forEach((_, i) => { const s = DATA.i18n[L][`ch.ch8.intro.${i}`]; assert.ok(s && s.length <= 140, `${L} intro ${i}`); });
    for (const r of c.rounds) r.outro.forEach((_, i) => { const s = DATA.i18n[L][`ch.ch8.${r.id}.outro.${i}`]; assert.ok(s && s.length <= 140, `${L} ${r.id} outro ${i}`); }); }
  assert.ok(!DATA.i18n.vi['more.ch8_2'] && !DATA.i18n.vi['ch.ch8.outro.0'], 'khóa cũ đã bỏ');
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
  eq([S.w, S.h, S.biome, S.rules.fog, Core.tile(S, 9, 6).c, Core.tile(S, 9, 10).c, Core.tile(S, 9, 8).c, Core.tile(S, 5, 9).h, Core.tile(S, 5, 9).c, Core.tile(S, 2, 14).h, S.round, S.towers], [12, 16, 'trung_thu', 'nhe', 'B', 'B', 'W', 2, 'T', 1, 0, undefined]);
  eq(S.units.filter(u => u.side === 'ta').map(u => u.tpl).sort(), ['cuoi', 'dang', 'hung_no', 'lam_thuy', 'linh', 'meo', 'son_nhan', 'su_khong', 'tran']);
  assert.ok(S.units.filter(u => u.side === 'ta').every(u => u.y >= 14 && Core.tile(S, u.x, u.y).h === 1));
  eq(S.units.filter(u => u.side === 'dich').map(u => u.tpl).sort(), ['ho_dang', 'ho_dang', 'vien_cung', 'vien_cung', 'vien_giao', 'vien_kiem', 'vien_phap', 'vien_phap_xa', 'vien_y', 'vo_minh']);
  const v = byTpl(S, 'vo_minh'); eq([v.x, v.y, v.boss, v.lv], [5, 3, true, 18]);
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

t('đèn mạnh hơn ở hiệp 1: đèn +Thủ bán kính 2; đèn soi vừa soi sương vừa +Thủ bán kính 2; cùng +Thủ không cộng dồn', () => {
  const { S } = ch8({ record: [{ kept: 3 }] });   // sang (5,14), suc (4,10), thu (7,10)
  const over = (x, y) => Core.lanternsOver(S, x, y).map(o => o.fx.status);
  eq([over(5, 12), over(5, 11), over(7, 8), over(7, 7), over(4, 8)], [['cong_thu'], [], ['cong_thu'], [], []]);
  only(S, ['dang']); const d = at(byTpl(S, 'dang'), 6, 12); S.lanterns.push({ x: 6, y: 11, fx: 'thu' }); turnTo(S, 2);
  eq(Core.effStats(d).def, d.stats.def + 3); assert.ok(Core.litAt(S, 5, 12));
});

// ---------- Hiệp 1: thắng / kết ----------
t('hiệp 1: hạ Vô Minh thì thắng hiệp (boss); Linh / Đăng ngã thì thua; thắng hiệp 1 → có hiệp sau (Save.nextRound), hội thoại kết của hiệp 1', () => {
  const { C, S } = ch8(); eq(Core.outcome(S), null);
  byTpl(S, 'linh').hp = 0; eq(Core.outcome(S).win, false); byTpl(S, 'linh').hp = 5;
  byTpl(S, 'vo_minh').hp = 0; eq(Core.outcome(S), { win: true, type: 'boss' });
  eq(Txt.goal(S.goal).win, 'Hiệp 1: hạ Vô Minh (nước lên theo lượt, giữ đất cao)');
  const N = Save.nextRound(C, S, DATA); assert.ok(N && N.round === 1);
  const o = Save.outroOf(c8(), 0); eq([o.kind, o.lines.length, Txt.line('ch8', o.kind, 5).slice(0, 12)], ['r1.outro', 7, 'Mặt biển sôi']);   // T13-6: + Đăng hỏi / Vô Minh "không biết" · CT-C2-D3: + câu Hùng Nỏ nhặt lẫy nỏ (câu 4)
  eq(Save.nextRound(C, N, DATA), null, 'hết hiệp');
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

// ---------- Mục 3b: chương nhiều hiệp ----------
// Hiệp 2 dựng từ hiệp 1 (bỏ qua chơi hiệp 1): ch8() rồi Save.nextRound.
const r2 = (opts) => { const o = ch8(opts); const S = Save.nextRound(o.C, o.S, DATA); return Object.assign(o, { S1: o.S, S }); };
t('chuyển hiệp (Save.nextRound): giữ nguyên HP, túi đồ, tài nguyên, trạng thái, quân ngã, vị trí, mức nước + địa hình, đèn lồng, rương; quân địch hiệp 1 rời bàn cờ, quân hiệp 2 vào; lượt + 1; không đổi chiến dịch (không đổi đồ / cửa hàng)', () => {
  const { C, S } = ch8(); turnTo(S, 2); turnTo(S, 3);   // nước đang lên (mức 2)
  const tr = byTpl(S, 'tran'), lt = byTpl(S, 'lam_thuy'), cu = byTpl(S, 'cuoi');
  tr.hp = 7; tr.items = ['thuoc']; tr.inventory[0].uses = 5; lt.res.linh_luc = 1; Core.applyStatus(tr, { id: 'uot', turns: 2 }, DATA, { phase: 'ta' });
  cu.hp = 0; cu.retreated = true; at(tr, 4, 12); byTpl(S, 'vo_minh').hp = 0; S.chests.push({ x: 0, y: 15, item: 'thuoc', open: true, takenBy: { uid: tr.uid, side: 'ta' } });
  const C0 = JSON.stringify(C), S0 = JSON.stringify(S);
  const N = Save.nextRound(C, S, DATA);
  eq([JSON.stringify(C), JSON.stringify(S)], [C0, S0], 'không sửa chiến dịch / trận cũ');
  const T = byTpl(N, 'tran'), L = byTpl(N, 'lam_thuy'), K = byTpl(N, 'cuoi');
  eq([N.round, N.turn, N.phase, T.hp, T.items, T.inventory[0].uses, L.res.linh_luc, Core.hasStatus(T, 'uot'), K.hp, K.retreated, [T.x, T.y]], [1, 4, 'ta', 7, ['thuoc'], 5, 1, true, 0, true, [4, 12]]);
  eq(N.units.filter(u => u.side === 'ta').map(u => u.uid), S.units.filter(u => u.side === 'ta').map(u => u.uid), 'cùng quân ta, cùng uid');
  eq(N.units.filter(u => u.side !== 'ta').map(u => [u.tpl, u.x, u.y]), [['ma_da', 10, 3], ['thuong_luong', 9, 4], ['ngu_tinh', 9, 8], ['ma_da', 9, 12]]);
  assert.ok(N.units.every(u => u.done === false)); eq(new Set(N.units.map(u => u.uid)).size, N.units.length, 'uid không trùng');
  eq([N.tide.level, N.tide.level === Core.tideLevel(N, 4)], [3, true], 'nước theo lượt tiếp tục (lượt 4 = mức 3)');
  eq(N.lanterns, S.lanterns); eq(N.chests, S.chests); eq(N.explored, S.explored);
  eq([JSON.stringify(N.goal), N.towers.length, N.towers[0].x, N.towers[0].y, N.roundStart], [JSON.stringify({ win: [{ type: 'light', textKey: 'ch8_thap' }], lose: [] }), 1, 5, 9, 4]);
  // quân hiệp mới không đứng ô không đứng được / chồng ô
  for (const u of N.units) if (u.hp > 0) assert.ok(Core.moveCost(N, u.x, u.y, u.moveType, DATA) !== null, `${u.tpl} (${u.x},${u.y})`);
  // lưu chương không có gì đổi: chiến dịch vẫn ở Ch.8, tiền chưa cộng
  eq([C.chapter, C.money | 0], [CH8, 0]);
});
t('Thuồng luồng: chỉ bơi nước sâu GỐC (lạch cột 9, biển) — không vào ô nước triều dù ngập sâu, không qua cầu còn nguyên; cầu sập thì bơi qua', () => {
  const { S } = r2(); S.units = S.units.filter(u => u.tpl !== 'ngu_tinh'); const L = byTpl(S, 'thuong_luong'); eq([L.moveType, L.tags, L.x, L.y], ['song', ['Yeu', 'Thuy'], 9, 4]); at(L, 9, 8);
  S.tide.level = 3; for (const k of Object.keys(S.tide.base)) { const x = k % S.w, y = (k / S.w) | 0; Core.tile(S, x, y).c = Core.tideAt(S, x, y) === 'sau' ? 'W' : Core.tideAt(S, x, y) === 'nong' ? '~' : S.tide.base[k]; }
  const R = Core.reachable(S, L, DATA, { mov: 99 }), cells = [...R.cost.keys()].map(i => [i % S.w, (i / S.w) | 0]);
  eq(cells.map(([x, y]) => x + ',' + y).sort(), ['9,7', '9,8', '9,9'], 'lạch giữa bị 2 cầu chặn');
  assert.ok(Core.moveCost(S, 2, 4, 'song', DATA) === null && Core.tile(S, 2, 4).c === 'W', 'ô triều ngập sâu không bơi');
  Core.tile(S, 9, 6).c = 'W'; S.bridgesDown = [[9, 6]];
  const R2 = Core.reachable(S, L, DATA, { mov: 99 });
  assert.ok(R2.cost.has(3 * S.w + 9) && R2.cost.has(0 * S.w + 3), 'cầu (9,6) sập → ra lạch Bắc + biển');
});
t('sập cầu: đầu lượt ta Thuồng luồng kề cầu → báo (tidePlan / tideNext coi ô cầu sắp ngập sâu); đầu lượt địch kế → cầu thành nước sâu, quân trên cầu bị đẩy lên ô gần nhất + Ướt; chủ ngã / bị đẩy xa → huỷ báo', () => {
  const { S } = r2(); const L = at(byTpl(S, 'thuong_luong'), 9, 7), tr = at(byTpl(S, 'tran'), 9, 6), md = at(byTpl(S, 'dang'), 8, 6);
  S.phase = 'ta'; let ev = Core.envPhaseStart(S, 'ta', DATA);
  assert.ok(ev.some(e => e.kind === 'bridgeWarn' && e.x === 9 && e.y === 6)); eq(S.bridgeWarn.map(b => [b.x, b.y]), [[9, 6]]);
  eq([Core.tideNext(S, 9, 6), Core.tidePlan(S).some(c => c.bridge && c.x === 9 && c.y === 6), Core.bridgeWarnAt(S, 9, 10)], ['sau', true, null]);
  // lượt ta không đổi gì; đầu lượt địch → sập
  S.phase = 'dich'; ev = Core.envPhaseStart(S, 'dich', DATA);
  eq([Core.tile(S, 9, 6).c, S.bridgesDown, S.bridgeWarn], ['W', [[9, 6]], undefined]);
  const push = ev.find(e => e.kind === 'tidePush' && e.uid === tr.uid); assert.ok(push && push.bridge, 'Trấn bị hất khỏi cầu');
  assert.ok(Core.moveCost(S, tr.x, tr.y, 'bo', DATA) !== null && Core.hasStatus(tr, 'uot')); assert.ok(ev.some(e => e.kind === 'bridgeDown' && e.uid === L.uid));
  eq(Core.bridgesIntact(S).map(b => [b.x, b.y]), [[9, 10]]); void md;
  // huỷ báo: Thuồng luồng bị đẩy ra xa trước lượt địch
  const { S: B } = r2(); const L2 = at(byTpl(B, 'thuong_luong'), 9, 9); Core.envPhaseStart(B, 'ta', DATA); eq(B.bridgeWarn.map(b => [b.x, b.y]), [[9, 10]]);
  at(L2, 9, 7); B.phase = 'dich'; ev = Core.envPhaseStart(B, 'dich', DATA);
  eq([Core.tile(B, 9, 10).c, ev.some(e => e.kind === 'bridgeSafe')], ['B', true]);
  // huỷ báo: chủ ngã
  const { S: D } = r2(); at(byTpl(D, 'thuong_luong'), 9, 7); Core.envPhaseStart(D, 'ta', DATA); assert.ok(D.bridgeWarn && D.bridgeWarn.length);
  byTpl(D, 'thuong_luong').hp = 0; D.phase = 'dich'; Core.envPhaseStart(D, 'dich', DATA); eq([Core.tile(D, 9, 6).c, Core.tile(D, 9, 10).c], ['B', 'B']);
  // quân bay / Thủy trên cầu: không bị đẩy, không Ướt
  const { S: F } = r2(); at(byTpl(F, 'thuong_luong'), 9, 7); const lam = at(byTpl(F, 'lam_thuy'), 9, 6); lam.tags = ['Thuy'];
  Core.envPhaseStart(F, 'ta', DATA); F.phase = 'dich'; Core.envPhaseStart(F, 'dich', DATA); eq([lam.x, lam.y, Core.hasStatus(lam, 'uot')], [9, 6, false]);
});
t('AI Thuồng luồng (pha_cau): tiến về ô kề cầu còn nguyên, ở đó thì không bỏ đi đánh chỗ khác; hết cầu thì như Lao vào; AI phe ta né cầu sắp sập', () => {
  const { S } = r2(); only(S, ['dang', 'linh', 'thuong_luong']); at(byTpl(S, 'dang'), 0, 15); at(byTpl(S, 'linh'), 1, 15);
  const L = at(byTpl(S, 'thuong_luong'), 9, 8); S.phase = 'dich';
  let p = Core.planTurn(S, L, DATA); assert.ok(Math.abs(p.y - 6) === 1 || Math.abs(p.y - 10) === 1, `đứng (${p.x},${p.y})`);
  // đứng kề cầu, có quân ta trong tầm từ ô khác → vẫn ở ô kề cầu
  at(L, 9, 7); const k = at(byTpl(S, 'dang'), 10, 9); void k; p = Core.planTurn(S, L, DATA); assert.ok(p.y === 7 || p.y === 9, `giữ ô kề cầu (${p.x},${p.y})`);
  // phe ta né cầu sắp sập
  const { S: A } = r2(); only(A, ['dang', 'linh', 'tran', 'thuong_luong']); at(byTpl(A, 'thuong_luong'), 9, 7); at(byTpl(A, 'dang'), 0, 15); at(byTpl(A, 'linh'), 1, 15);
  const tr = at(byTpl(A, 'tran'), 9, 6); tr.ai = { type: 'toi_dich' }; Core.envPhaseStart(A, 'ta', DATA); assert.ok(A.bridgeWarn);
  p = Core.planTurn(A, tr, DATA); assert.ok(!(p.x === 9 && p.y === 6), 'Trấn rời cầu sắp sập');
});
t('Ngư tinh (triều cường): còn sống thì cứ 3 lượt (tính từ đầu hiệp) mức nước = min(3, cycle + 1), báo trước suốt lượt trước (tidePlan, surgeNext); Ngư tinh ngã → nước theo cycle gốc', () => {
  const { S } = r2(); const F = byTpl(S, 'ngu_tinh'); eq([F.moveType, F.tags, F.boss, S.turn, S.tide.surge.from, S.tide.surge.every], ['thuy', ['Yeu', 'Thuy'], true, 2, 2, 3]);
  const lv = []; for (let k = 2; k <= 14; k++) lv.push(Core.tideLevel(S, k));
  // cycle lượt 2..14: 1 2 3 2 1 0 1 2 3 2 1 0 1; triều cường ở lượt 5, 8, 11, 14 (+1, tối đa 3)
  eq(lv, [1, 2, 3, 3, 1, 0, 2, 2, 3, 3, 1, 0, 2]);
  S.turn = 4; S.tide.level = Core.tideLevel(S, 4); eq([Core.surgeNext(S), Core.surgeNext(Object.assign({}, S, { turn: 5 }))], [true, false], 'lượt 4 báo triều cường lượt 5');
  S.turn = 7; S.tide.level = Core.tideLevel(S, 7); eq([Core.surgeNext(S), Core.tidePlan(S).filter(c => !c.bridge).length > 0], [true, true], 'lượt 7: nước lên lượt 8 nhờ triều cường (cycle 0 → 1 mà lên 2)');
  // đầu lượt 8 có sự kiện surge (nhãn nổi trên Ngư tinh), nước lên mức 2
  S.turn = 8; const ev = Core.envPhaseStart(S, 'ta', DATA); assert.ok(ev.some(e => e.kind === 'surge' && e.uid === F.uid)); eq(S.tide.level, 2);
  F.hp = 0; eq([Core.tideLevel(S, 8), Core.tideLevel(S, 11), Core.surgeNext(S)], [1, 2, false], 'Ngư tinh ngã: hết triều cường');
  // hiệp 1 không có triều cường
  const { S: S1 } = ch8(); eq(S1.tide.surge, undefined);
});
t('tháp cuối: thời gian thắp = 4 lượt, cứ 3 đèn lồng bớt 1 (tối thiểu 1); chỉ thắp tháp mới thắng — hạ Ngư tinh / hạ hết địch không thắng; Linh thắp đủ → tháp sáng đầu lượt sau → thắng', () => {
  const need = n => r2({ record: [{ kept: n }] }).S.towers[0].need;
  eq([0, 2, 3, 5, 6, 8, 9, 10, 20].map(need), [4, 4, 3, 3, 2, 2, 1, 1, 1]);
  const { S } = r2({ record: [{ kept: 6 }] }); eq(S.towers[0].need, 2);
  byTpl(S, 'ngu_tinh').hp = 0; eq(Core.outcome(S), null, 'hạ Ngư tinh không thắng');
  for (const u of S.units) if (u.side === 'dich') u.hp = 0; eq(Core.outcome(S), null, 'hạ hết địch không thắng');
  const L = at(byTpl(S, 'linh'), 5, 9), t0 = S.turn;
  let r = Core.lightTower(S, L); eq([r.ok, r.prog, r.need, r.ready], [true, 1, 2, false]);
  Core.statusPhaseEnd(S, 'ta'); S.turn = t0 + 1; Core.envPhaseStart(S, 'ta', DATA); L.done = false;
  r = Core.lightTower(S, L); eq([r.prog, r.ready], [2, true]); Core.statusPhaseEnd(S, 'ta');
  S.turn = t0 + 2; const ev = Core.envPhaseStart(S, 'ta', DATA);
  assert.ok(ev.some(e => e.kind === 'thapLit' && e.cutscene === 'thap_cuoi')); eq(Core.outcome(S), { win: true, type: 'light' });
  assert.ok(Core.litAt(S, 0, 0) && Core.litAt(S, 11, 15), 'tháp cuối xua sương cả map');
});
t('Sóng dập lửa (T13-5): Ngư tinh còn sống, không lặn, cách tháp đang thắp ≤ radius (4) → đầu lượt ta tiến độ −1 (về 0 = mất chuỗi), trước khi xét tháp sáng; báo trước (dousePlan); xa hơn / tháp chưa thắp / đã sáng thì không', () => {
  const { S } = r2({ record: [] }); only(S, ['dang', 'linh', 'ngu_tinh']); eq(S.towers[0].need, 4);
  const L = at(byTpl(S, 'linh'), 5, 9), F = at(byTpl(S, 'ngu_tinh'), 9, 10), T = S.towers[0];
  eq(Core.traitOf(F, 'dap_lua'), { type: 'dap_lua', radius: 4, amount: 1 });   // T13-5 chốt 17/12
  const step = () => { Core.statusPhaseEnd(S, 'ta'); S.turn++; L.done = false; return Core.envPhaseStart(S, 'ta', DATA); };
  eq(Core.dousePlan(S), [], 'cách 5: không báo');
  Core.lightTower(S, L); let ev = step(); assert.ok(!ev.some(e => e.kind === 'douse')); Core.lightTower(S, L); eq(T.prog, 2, 'cách 5: không dập');
  at(F, 9, 9); eq(Core.dousePlan(S), [{ uid: F.uid, x: 5, y: 9, r: 4 }], 'cách 4 (lạch): báo trước');
  ev = step(); eq(ev.filter(e => e.kind === 'douse').map(e => [e.uid, e.x, e.y, e.prog, e.need]), [[F.uid, 5, 9, 1, 4]]); eq([T.prog, T.by], [1, L.uid]);
  Core.lightTower(S, L); eq(T.prog, 2, 'vẫn giữ chuỗi khi còn tiến độ');
  T.prog = 1; ev = step(); eq([T.prog, T.by, (S.lights || []).some(l => l.kind === 'thapDo')], [0, null, false], 'về 0: mất chuỗi, tắt le lói');
  eq(Core.lightTower(S, L).prog, 1, 'thắp lại từ 1');
  // dập trước khi xét sáng: đủ tiến độ mà Ngư tinh trong tầm → chưa sáng, phải thắp thêm
  T.prog = 4; T.last = S.turn; T.hp = L.hp; ev = step(); assert.ok(!ev.some(e => e.kind === 'thapLit')); eq(T.prog, 3); eq(Core.outcome(S), null);
  Core.lightTower(S, L); at(F, 9, 10); ev = step(); assert.ok(ev.some(e => e.kind === 'thapLit')); eq(Core.dousePlan(S), [], 'tháp đã sáng: hết dập');
  // Ngư tinh ngã: không dập; hiệp 1 không có
  const { S: B } = r2({ record: [] }); only(B, ['linh', 'ngu_tinh']); at(byTpl(B, 'linh'), 5, 9); at(byTpl(B, 'ngu_tinh'), 8, 9); Core.lightTower(B, byTpl(B, 'linh')); byTpl(B, 'ngu_tinh').hp = 0;
  eq(Core.dousePlan(B), []); Core.statusPhaseEnd(B, 'ta'); B.turn++; assert.ok(!Core.envPhaseStart(B, 'ta', DATA).some(e => e.kind === 'douse'));
});
t('Lặn lùi (T13-5): bị đánh mất HP xuống ≤ 50% → về ô nước sâu gốc xa tháp nhất trong tầm đi, turns (2) lượt không dập lửa / không hành động; tối đa max lần (1); trên 50% / đang lặn thì không', () => {
  const { S } = r2(); only(S, ['dang', 'linh', 'ngu_tinh']); turnTo(S, 3);
  const L = at(byTpl(S, 'linh'), 5, 9), D = at(byTpl(S, 'dang'), 7, 9), F = at(byTpl(S, 'ngu_tinh'), 8, 9), half = Math.floor(F.stats.hp / 2);
  const hit = (dmg) => Core.afterFight(S, D, F, [{ from: D.uid, to: F.uid, hit: true, damage: dmg }], DATA, { phase: S.phase });
  F.hp = half; eq(hit(0).retreat, undefined, 'không mất HP');
  F.hp = half + 2; eq(hit(1).retreat, undefined, 'còn trên 50%');
  F.hp = half; const r = hit(1).retreat; assert.ok(r, 'lặn lùi');
  const TN = Core.traitOf(F, 'lan_lui').turns; eq(TN, 2);
  eq([r.uid, r.from, r.until, r.n, r.deep, F.retreat, F.retreatN], [F.uid, [8, 9], S.turn + TN, 1, false, S.turn + TN, 1]);
  const R = Core.reachable(Object.assign({}, S, { units: S.units.map(u => u === F ? Object.assign({}, F, { x: 8, y: 9 }) : u) }), Object.assign({}, F, { x: 8, y: 9 }), DATA);
  const dT = (x, y) => Math.abs(x - 5) + Math.abs(y - 9), cand = R.stops.map(i => [i % S.w, (i / S.w) | 0]).filter(([x, y]) => Core.tile(S, x, y).c === 'W' && !Core.tideDepth(S, x, y));
  eq(Core.tile(S, F.x, F.y).c, 'W'); eq(Core.tideDepth(S, F.x, F.y), 0, 'nước sâu gốc'); eq(dT(F.x, F.y), Math.max(...cand.map(([x, y]) => dT(x, y))), 'xa tháp nhất');
  eq([Core.retreating(S, F), Core.retreating(S, F, S.turn + TN), Core.retreating(S, F, S.turn + TN + 1)], [true, true, false]);
  const p = Core.planTurn(S, F, DATA); eq([p.behavior, p.action, p.x, p.y], ['lan_lui', null, F.x, F.y], 'đang lặn: đứng yên, không đánh');
  // đang lặn: không dập dù đứng sát tháp; bị đánh tiếp không lặn thêm
  at(F, 8, 9); Core.lightTower(S, L); eq(Core.dousePlan(S), [], 'lặn tới hết lượt sau: không báo');
  F.hp = half - 1; eq(hit(1).retreat, undefined); eq(F.retreatN, 1);
  Core.statusPhaseEnd(S, 'ta'); S.turn++; assert.ok(!Core.envPhaseStart(S, 'ta', DATA).some(e => e.kind === 'douse'), 'lượt +1: không dập');
  S.turn = F.retreat + 1; at(F, 8, 9); eq(Core.retreating(S, F), false, 'hết lặn');
  const MX = Core.traitOf(F, 'lan_lui').max; eq(MX, 1);
  for (let k = 2; k <= MX; k++) { F.hp = half - 2 * k; assert.ok(hit(1).retreat, 'lần ' + k); eq(F.retreatN, k); S.turn = F.retreat + 1; at(F, 8, 9); }
  F.hp = half - 9; eq(hit(1).retreat, undefined, `tối đa ${MX} lần`); eq(F.retreatN, MX); eq(Core.dousePlan(S).length, 1, 'hết lặn: lại dập');
  // trận thật (Core.fight có S): kết quả mang retreat
  let got = null;
  for (let sd = 1; sd <= 40 && !got; sd++) { const { S: X } = r2(); only(X, ['dang', 'ngu_tinh']); turnTo(X, 3); const d = at(byTpl(X, 'dang'), 7, 9), f = at(byTpl(X, 'ngu_tinh'), 8, 9); f.hp = Math.floor(f.stats.hp / 2) + 2;
    const res = Core.fight(d, f, { phase: 'ta', data: DATA, S: X, rng: Core.rng(sd), distance: 1, atkTerrain: Core.terrainOf(X, 7, 9, DATA), defTerrain: Core.terrainOf(X, 8, 9, DATA), atkH: Core.heightAt(X, 7, 9), defH: Core.heightAt(X, 8, 9) });
    if (f.hp > 0 && f.hp <= Math.floor(f.stats.hp / 2)) { got = res; eq([res.retreat && res.retreat.uid, f.retreatN], [f.uid, 1]); } }
  assert.ok(got, 'có seed đánh trúng mà Ngư tinh còn sống');
});
t('Không chết (T13-5, lan_lui.khongChet): đòn đủ hạ Ngư tinh chỉ còn 1 HP rồi luôn lặn lùi (bỏ qua max, không tính lần); triều cường còn mãi; AI không tính hạ gục nó', () => {
  const { S } = r2(); only(S, ['dang', 'linh', 'ngu_tinh']); turnTo(S, 3);
  const D = at(byTpl(S, 'dang'), 7, 9), F = at(byTpl(S, 'ngu_tinh'), 8, 9); eq(Core.traitOf(F, 'lan_lui').khongChet, true);
  F.retreatN = 1; let got = null;
  for (let sd = 1; sd <= 60 && !got; sd++) { F.hp = 1; delete F.retreat; at(F, 8, 9); const ctx = { phase: 'ta', data: DATA, S, rng: Core.rng(sd), distance: 1, atkTerrain: Core.terrainOf(S, 7, 9, DATA), defTerrain: Core.terrainOf(S, 8, 9, DATA), atkH: Core.heightAt(S, 7, 9), defH: Core.heightAt(S, 8, 9) };
    const res = Core.fight(D, F, ctx); if (res.strikes.some(q => q.to === F.uid && q.hit)) got = res; }
  assert.ok(got, 'có seed đánh trúng'); eq([F.hp, got.outcome, F.spared, got.retreat.deep, F.retreatN], [1, null, undefined, true, 1], 'còn 1 HP, lặn, không tính lần');
  assert.ok(Core.retreating(S, F) && !(F.x === 8 && F.y === 9));
  // đang lặn mà bị đòn chí tử: giữ chỗ, lặn lại từ đầu
  F.retreat = S.turn - 1 + 1; F.spared = true; const r = Core.retreatCheck(S, [F], DATA); eq([r.deep, r.until, r.to], [true, S.turn + Core.traitOf(F, 'lan_lui').turns, [F.x, F.y]]);
  eq(Core.surgeNext(Object.assign({}, S, { turn: S.tide.surge.from + 2 })), true, 'còn sống → triều cường còn');
  // AI phe ta: forecast đủ hạ nhưng kỳ vọng hạ = 0 (không bị thưởng hạ gục); vẫn đánh được để đẩy nó đi
  at(F, 8, 9); delete F.retreat; F.hp = 1; S.phase = 'ta'; const p = Core.planTurn(S, D, DATA);
  assert.ok(!p.parts || !(p.parts.kill > 0), 'không tính hạ gục Ngư tinh');
});
t('AI Ngư tinh (T13-5): Lao vào nhưng ưu tiên ô cách tháp ≤ radius (lạch / nước lên thì bơi sát đồi); phe ta đang lặn của nó không bị coi là đe dọa', () => {
  const { S } = r2(); only(S, ['dang', 'linh', 'ngu_tinh']); turnTo(S, 3); eq(S.tide.level, 2);
  at(byTpl(S, 'linh'), 5, 9); at(byTpl(S, 'dang'), 4, 13); const F = at(byTpl(S, 'ngu_tinh'), 9, 7); S.phase = 'dich';   // cách tháp 6, giữa 2 cầu
  const p = Core.planTurn(S, F, DATA); assert.ok(Math.abs(p.x - 5) + Math.abs(p.y - 9) <= Core.traitOf(F, 'dap_lua').radius, `Ngư tinh đứng (${p.x},${p.y})`);
  F.retreat = S.turn; const q = Core.planTurn(S, F, DATA); eq([q.behavior, q.action], ['lan_lui', null]);
});
t('lưu tạm (T13-5): giữ lặn lùi (u.retreat, retreatN) + tiến độ đã bị dập; nạp lại chạy tiếp cùng kết quả', () => {
  const { C, S } = r2(); const L = at(byTpl(S, 'linh'), 5, 9), F = at(byTpl(S, 'ngu_tinh'), 8, 9); Core.lightTower(S, L);
  F.retreat = S.turn; F.retreatN = 1;   // lặn tới hết lượt này → đầu lượt ta kế dập
  const env = JSON.parse(JSON.stringify(Save.envSuspend(C, { S, rng: Core.rng(5) }, 1)));
  const b = Save.begin(Save.parse(JSON.stringify(env), 'suspend', DATA).data, DATA); const G = byTpl(b.S, 'ngu_tinh');
  eq([G.retreat, G.retreatN, b.S.towers], [F.retreat, 1, S.towers]);
  const go = X => { const out = []; for (let k = 0; k < 4; k++) { Core.statusPhaseEnd(X, 'ta'); X.turn++; X.phase = 'ta'; out.push(...Core.envPhaseStart(X, 'ta', DATA).map(e => e.kind + (e.prog != null ? e.prog : ''))); } return [out, X.towers]; };
  const a = go(b.S), c = go(S); eq(a, c); assert.ok(c[0].includes('douse0'), 'hết lặn thì dập');
});
// ---------- Play (T13-5 chat 2): nhãn Sóng dập lửa / Lặn lùi, trượt quân như kéo ----------
// Chạy Play từ lượt ta → hết lượt địch → đầu lượt ta kế; gom mọi kind trong P.sfx (nhãn nổi) theo uid.
const playRound = (S, seed) => {
  S.phase = 'ta'; const P = Play.create(S, DATA, seed || 1); P.banner = null; Play.update(P, 5);
  if (S.phase === 'ta') assert.ok(Play.endTurn(P), 'hết lượt');   // mọi quân ta đã xong thì Play tự sang lượt địch
  const seen = [];
  for (let i = 0; i < 6000 && !(S.phase === 'ta' && !Play.busy(P)); i++) { if (P.levelUp) Play.dismissLevel(P); if (P.cut) Play.skipCut(P); if (P.talk) Play.nextTalk(P); Play.update(P, 1 / 30); for (const e of P.sfx) if (!seen.some(q => q.e === e)) seen.push({ e }); }
  return { P, ev: seen.map(q => q.e) };
};
t('Play (T13-5): Play.beats — lặn lùi đổi ô thì trượt như kéo (tPull = hết đòn, + PULL_TIME); lặn sâu tại chỗ (from = to) thì không trượt; Play.slideOf chọn pull trước', () => {
  const st = [{ from: 1, to: 2, hit: true, damage: 3, crit: false, targetHp: 5 }], T0 = Play.TIMING;
  const base = Play.beats({ strikes: st }), mv = Play.beats({ strikes: st, retreat: { uid: 2, from: [8, 9], to: [11, 6], deep: false } }), stay = Play.beats({ strikes: st, retreat: { uid: 2, from: [8, 9], to: [8, 9], deep: true } });
  eq([base.tPull, stay.tPull, stay.dur], [null, null, base.dur]); eq(mv.tPull, base.tKO); assert.ok(Math.abs(mv.dur - (base.dur + T0.PULL_TIME)) < 1e-9);
  const pl = { uid: 3, by: 4, from: [1, 1], to: [1, 2] }; eq(Play.slideOf({ strikes: st, pull: pl }), pl); eq(Play.slideOf({ strikes: st, retreat: { uid: 2, from: [1, 1], to: [1, 1] } }), null);
});
t('Play (T13-5): đầu lượt ta Ngư tinh trong tầm tháp đang thắp → nhãn nổi "Sóng dập lửa!" (kind douse, uid Ngư tinh, ô tháp, prog mới) + tiến độ tháp giảm; chữ vi + en ≤ 140 ký tự', () => {
  const { S } = r2(); only(S, ['linh', 'ngu_tinh']); turnTo(S, 3);
  const L = at(byTpl(S, 'linh'), 5, 9), F = at(byTpl(S, 'ngu_tinh'), 8, 9); L.hp = L.stats.hp = 99; Core.lightTower(S, L); L.done = true;
  F.retreat = S.turn;   // lặn tới hết lượt này (không đánh, không đi) → đầu lượt ta kế hết lặn → dập
  eq(Core.dousePlan(S).map(p => [p.uid, p.x, p.y]), [[F.uid, 5, 9]], 'báo trước suốt lượt địch');
  const { ev } = playRound(S, 4), d = ev.filter(e => e.kind === 'douse');
  eq(d.map(e => [e.uid, e.x, e.y, e.prog, e.need]), [[F.uid, 5, 9, 0, S.towers[0].need]]); eq(S.towers[0].prog, 0);
  for (const L2 of ['vi', 'en']) for (const k of ['status.douse', 'status.retreat', 'status.retreatDeep', 'hint.douse', 'info.retreat', 'info.retreatLast']) { const v = DATA.i18n[L2][k]; assert.ok(typeof v === 'string' && v.length && v.length <= 140, L2 + ' ' + k); }
});
t('Play (T13-5): Đăng đánh Ngư tinh qua Play (engage → confirm) xuống ≤ 50% → kết quả trận có retreat, nhãn "Lặn lùi!" (kind retreat), quân trượt from → to (beats.tPull), sau trận đứng ô nước sâu gốc; đòn chí tử → "Ngư tinh lặn sâu!" (retreatDeep)', () => {
  const got = { retreat: 0, retreatDeep: 0 };
  for (let seed = 1; seed <= 60 && !(got.retreat && got.retreatDeep); seed++) for (const deep of [false, true]) {
    const { S } = r2(); only(S, ['dang', 'ngu_tinh']); turnTo(S, 3); S.phase = 'ta';
    const D = at(byTpl(S, 'dang'), 6, 9), F = at(byTpl(S, 'ngu_tinh'), 7, 9); D.hp = D.stats.hp = 99; F.hp = deep ? 1 : Math.floor(F.stats.hp / 2) + 1;
    const P = Play.create(S, DATA, seed); P.banner = null; Play.update(P, 5);
    assert.ok(Play.engage(P, F), 'đánh được');
    for (let i = 0; i < 600 && P.mode !== 'muctieu'; i++) Play.update(P, 1 / 30);
    if (P.foe !== F) Play.aim(P, F);
    assert.ok(Play.confirm(P), 'xác nhận đánh');
    const B = Play.beats(P.battle.res), res = P.battle.res, ev = [];
    for (let i = 0; i < 900 && P.battle; i++) { Play.update(P, 1 / 30); for (const e of P.sfx) if (!ev.includes(e)) ev.push(e); }
    if (P.levelUp) Play.dismissLevel(P);
    if (!res.retreat) continue;
    const k = ev.filter(e => e.uid === F.uid && /^retreat/.test(e.kind)).map(e => e.kind);
    eq(k, [deep ? 'retreatDeep' : 'retreat'], 'nhãn lặn lùi seed ' + seed); eq(res.retreat.deep, deep);
    const moved = res.retreat.from.join() !== res.retreat.to.join();
    eq(B.tPull != null, moved, 'trượt khi đổi ô'); eq([F.x, F.y], res.retreat.to); eq(res.retreat.from, [7, 9]);
    if (moved) { eq(Core.tile(S, F.x, F.y).c, 'W'); eq(Core.tideDepth(S, F.x, F.y), 0); }
    assert.ok(F.hp >= 1 && Core.retreating(S, F)); got[k[0]]++;
    P.threat = F.uid; eq(Play.threatTiles(P), [], 'đang lặn: không tô tầm đánh'); P.danger = true; assert.ok(!Play.dangerCounts(P).size, 'vùng nguy hiểm không tính Ngư tinh đang lặn'); P.danger = false; P.threat = null;
  }
  assert.ok(got.retreat && got.retreatDeep, 'có seed cho cả lặn lùi và lặn sâu ' + JSON.stringify(got));
});
t('kết chiến dịch: thắng hiệp 2 = thắng Ch.8 → done, không còn "còn tiếp", thưởng 300 (hiệp 1) + 500 (hiệp 2), ghi lượt tổng; outro hiệp 2 (Cuội: chuyện phét hóa thật) vi + en', () => {
  const { C, S } = r2(); S.towers[0].lit = true; eq(Core.outcome(S).win, true);
  const N = Save.finishChapter(C, S, DATA);
  eq([N.chapter, N.done, N.more, N.money, N.record[N.record.length - 1].turns], [8, true, undefined, 800, S.turn]);
  assert.ok(Save.parse(JSON.stringify(Save.envChapter(N, 1)), 'chapter', DATA).ok);
  const o = Save.outroOf(c8(), 1); eq([o.kind, o.lines.map(l => l.who)], ['r2.outro', [null, 'linh', 'dang', 'linh', 'linh', 'dang', 'hung_no', 'dang', null, 'ngu_tinh', 'cuoi', 'tran', null, 'vo_minh']]);   // T13-6: + Ngư tinh; CT-D4: + bài ru của mẹ, Vô Minh thả đèn; CT-C2-D3: + 2 câu lẫy nỏ sau bài ru
  assert.ok(/chuyện phét/.test(Txt.line('ch8', o.kind, 10))); I18N.setLang('en'); assert.ok(/tall tale/.test(Txt.line('ch8', o.kind, 10))); I18N.setLang('vi');
  // màn chính sau khi xong: Tiếp tục báo đã xong (begin → done)
  const b = Save.begin(Save.envChapter(N, 1), DATA); eq([b.ok, b.done], [true, true]);
});
t('lưu tạm giữa hiệp 2: phong bì suspend giữ hiệp (S.round), tháp đang thắp, cầu đã báo / đã sập, triều cường; nạp lại (Save.begin) chạy tiếp ra cùng kết quả', () => {
  const { C, S } = r2(); at(byTpl(S, 'thuong_luong'), 9, 7); at(byTpl(S, 'linh'), 5, 9); Core.lightTower(S, byTpl(S, 'linh'));
  S.phase = 'dich'; Core.envPhaseStart(S, 'dich', DATA); S.phase = 'ta'; Core.envPhaseStart(S, 'ta', DATA);
  const env = JSON.parse(JSON.stringify(Save.envSuspend(C, { S, rng: Core.rng(5) }, 1)));
  const p = Save.parse(JSON.stringify(env), 'suspend', DATA); assert.ok(p.ok);
  const b = Save.begin(p.data, DATA); eq([b.ok, b.resumed, b.S.round, b.chapter.id, b.S.tide.surge, b.S.towers, b.S.bridgeWarn, b.S.roundStart], [true, true, 1, 'ch8', S.tide.surge, S.towers, S.bridgeWarn, S.roundStart]);
  const go = X => { const out = []; for (let k = 0; k < 4; k++) { X.phase = 'dich'; out.push(...Core.envPhaseStart(X, 'dich', DATA).map(e => e.kind)); X.turn++; X.phase = 'ta'; out.push(...Core.envPhaseStart(X, 'ta', DATA).map(e => e.kind)); } return [out, X.tiles.map(q => q.c).join(''), X.units.map(u => [u.x, u.y, u.hp])]; };
  eq(go(b.S), go(S));
});
t('Play: hết lượt ở hiệp 2 → đầu lượt địch cầu sập (nhãn "Cầu sập!" trên Thuồng luồng); đầu lượt ta triều cường (nhãn "Triều cường!")', () => {
  const { S } = r2(); only(S, ['dang', 'linh', 'tran', 'thuong_luong', 'ngu_tinh']); at(byTpl(S, 'thuong_luong'), 9, 7); at(byTpl(S, 'dang'), 0, 15); at(byTpl(S, 'linh'), 1, 15); at(byTpl(S, 'tran'), 2, 15);
  byTpl(S, 'thuong_luong').ai = { type: 'dung_yen' }; byTpl(S, 'ngu_tinh').ai = { type: 'dung_yen' };
  Core.envPhaseStart(S, 'ta', DATA); S.tide.surge.from = S.turn - 2;   // lượt sau có triều cường
  const P = Play.create(S, DATA, 3); P.banner = null; for (const u of P.S.units) if (u.side === 'ta') u.done = true;
  Play.endTurn(P); assert.ok(P.sfx.some(e => e.kind === 'bridgeDown'), 'nhãn cầu sập');
  for (let i = 0; i < 600 && P.S.phase !== 'ta'; i++) Play.update(P, .1);
  assert.ok(P.sfx.some(e => e.kind === 'surge'), 'nhãn triều cường'); eq(Core.tile(P.S, 9, 6).c, 'W');
});

// ---------- AI vs AI ----------
// Cả Ch.8: hiệp 1 → (thắng) Save.nextRound → hiệp 2, tới khi thắng hiệp 2 / thua / quá MAX lượt (tính cả 2 hiệp).
const MAX = 40;
function sim(seed, record) {
  const C = Save.newCampaign(DATA, { mode: 'casual', seed }); C.chapter = CH8; C.record = record || [{ kept: 2 }, { kept: 2 }, { kept: 1, villages: 1 }];
  const r = Save.startChapter(C, DATA), rng = Core.rng(r.seed), log = [];
  let S = r.S;
  const s = { push: 0, wet: 0, buff: 0, skill: {}, r1: null, surge: 0, warn: 0, down: 0, bridgePush: 0, lit: 0, brk: 0, nguDown: false, luongDown: false };
  for (const u of S.units) if (u.side === 'ta' && !DATA.units.templates[u.tpl].ai) u.ai = { type: 'toi_dich' };
  let out = null, side = 'ta', fresh = true;
  main: while (S.turn <= MAX) {
    if (fresh) {
      S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
      for (const e of Core.envPhaseStart(S, side, DATA)) {
        if (e.kind === 'tidePush') { s.push++; if (e.bridge) s.bridgePush++; } if (e.tide && e.id === 'uot') s.wet++; if (e.lantern) s.buff++;
        if (e.kind === 'surge') s.surge++; if (e.kind === 'bridgeWarn') s.warn++; if (e.kind === 'bridgeDown') s.down++; if (e.kind === 'thapLit') s.lit++; if (e.kind === 'thapBreak') s.brk++;
      }
      Core.statusPhaseStart(S, side); Core.fogExplore(S, DATA);
    }
    fresh = true;
    let ended = (out = Core.outcome(S));
    if (!ended) {
      for (const { u, p, end, queue } of Sim.plannedMoves(Core, S, side, DATA)) {
        u.x = end[0]; u.y = end[1]; u.done = true;
        const a = p.action, res = Sim.act(Core, S, u, a, DATA, { rng, mode: S.mode });
        if (a) assert.ok(res.ok, `seed ${seed}: ${a.type} lỗi ${res.error}`);
        if (a && a.type === 'skill') s.skill[a.skill] = (s.skill[a.skill] || 0) + 1;
        const again = res && (res.effects || []).find(e => e.type === 'refresh' && e.applied);
        if (again) queue.unshift(S.units.find(o => o.uid === again.target));
        log.push([S.round, S.turn, u.uid, p.x, p.y, a ? a.type : '-', res && res.combat ? res.combat.strikes.map(q => q.damage) : []]);
        const pos = S.units.filter(o => o.hp > 0 && Core.inside(S, o.x, o.y) && !o.escaped).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, `seed ${seed}: chồng ô`);
        for (const o of S.units) if (o.hp > 0 && Core.inside(S, o.x, o.y)) assert.ok(Core.moveCost(S, o.x, o.y, o.moveType, DATA) !== null || (Core.unitAt(S, o.x, o.y) === o && o.x === u.x && o.y === u.y && false) || Core.terrainOf(S, o.x, o.y, DATA).cost[o.moveType] != null, `seed ${seed}: ${o.tpl} đứng ô không đứng được (${o.x},${o.y}) ${Core.tile(S, o.x, o.y).c}`);
        if ((ended = (out = Core.outcome(S)))) break;
      }
    }
    if (ended) {
      if (out.win && S.round === 0) {   // thắng hiệp 1 → hiệp 2 (đã ở đầu lượt ta mới)
        s.r1 = S.turn; S = Save.nextRound(C, S, DATA); out = null; side = 'ta'; fresh = false; continue main;
      }
      break;
    }
    Core.statusPhaseEnd(S, side);
    Core.reinforce(S, side, DATA); Core.hazardPhaseEnd(S, side, DATA);
    side = { ta: 'dich', dich: 'npc', npc: 'ta' }[side]; if (side === 'ta') S.turn++;
  }
  const nt = byTpl(S, 'ngu_tinh'), tl = byTpl(S, 'thuong_luong');
  if (S.round === 1) { s.nguDown = nt.hp <= 0; s.luongDown = tl.hp <= 0; }
  return { result: out ? (out.win ? 'ta' : 'dich') : 'hoa', type: out && out.type, round: S.round, turns: Math.min(S.turn, MAX), r2turns: s.r1 ? Math.min(S.turn, MAX) - s.r1 : 0, s, log, S,
    fallen: S.units.filter(u => u.hp <= 0 && !u.escaped).map(u => u.tpl + ':' + u.side) };
}
t('AI vs AI Ch.8 (2 hiệp): tất định theo seed (cùng seed → cùng nhật ký); ít đèn / nhiều đèn đều chạy', () => { eq(sim(7).log, sim(7).log); eq(sim(11).s, sim(11).s); sim(3, []); sim(3, [{ kept: 20 }]); });
t(`AI vs AI ${trials} trận cả Ch.8 (hiệp 1 + hiệp 2): không lỗi, không ai đứng ô không đứng được; in tỷ lệ thắng từng hiệp, lượt, quân ngã, triều / cầu / tháp`, () => {
  const T = { ta: 0, dich: 0, hoa: 0 }, types = {}, fall = {}, turns = [], r1 = [], r2t = [], sk = {}, lost = { r1: 0, r2: 0 }, draw = { r1: 0, r2: 0 };
  let push = 0, wet = 0, buff = 0, surge = 0, warn = 0, down = 0, bpush = 0, lit = 0, brk = 0, ngu = 0, luong = 0, reached = 0;
  for (let q = 1; q <= trials; q++) {
    const r = sim(q); T[r.result]++; types[r.type] = (types[r.type] || 0) + 1;
    if (r.s.r1) { reached++; r1.push(r.s.r1); } if (r.result === 'ta') { turns.push(r.turns); r2t.push(r.r2turns); }
    if (r.result === 'dich') lost[r.round ? 'r2' : 'r1']++; if (r.result === 'hoa') draw[r.round ? 'r2' : 'r1']++;
    push += r.s.push; wet += r.s.wet; buff += r.s.buff; surge += r.s.surge; warn += r.s.warn; down += r.s.down; bpush += r.s.bridgePush; lit += r.s.lit; brk += r.s.brk; ngu += r.s.nguDown ? 1 : 0; luong += r.s.luongDown ? 1 : 0;
    for (const k in r.s.skill) sk[k] = (sk[k] || 0) + r.s.skill[k];
    for (const f of r.fallen) fall[f] = (fall[f] || 0) + 1;
  }
  const avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : '-', rg = a => a.length ? `(${Math.min(...a)}–${Math.max(...a)})` : '';
  const side = sd => Object.fromEntries(Object.entries(fall).filter(([k]) => k.endsWith(':' + sd)).map(([k, v]) => [k.split(':')[0], v]));
  console.log(`   Ch.8 cả 2 hiệp · ${trials} trận:`, JSON.stringify(T), '· kiểu kết thúc:', JSON.stringify(types), '· thua hiệp 1/2:', lost.r1 + '/' + lost.r2, '· hòa (quá ' + MAX + ' lượt) hiệp 1/2:', draw.r1 + '/' + draw.r2);
  console.log('   qua hiệp 1:', reached, '· lượt hạ Vô Minh TB', avg(r1), rg(r1), '· thắng chương: tổng lượt TB', avg(turns), rg(turns), '· lượt hiệp 2 TB', avg(r2t), rg(r2t));
  console.log('   quân ta ngã (số trận, cả 2 hiệp):', JSON.stringify(side('ta')), '· địch ngã:', JSON.stringify(side('dich')));
  console.log('   nước cuốn (đẩy):', push, '· Ướt do triều / sập cầu:', wet, '· buff đèn:', buff, '· triều cường:', surge, '· báo sập cầu:', warn, '· cầu sập:', down, '· hất khỏi cầu:', bpush);
  console.log('   tháp cuối sáng:', lit, '· thắp gián đoạn:', brk, '· Ngư tinh bị hạ:', ngu, '· Thuồng luồng bị hạ:', luong);
  console.log('   kỹ năng:', JSON.stringify(sk));
  assert.ok(T.ta + T.dich + T.hoa === trials); assert.ok(reached > 0 && T.ta > 0, 'có trận qua hiệp 1 và thắng chương'); assert.ok(push > 0 && wet > 0 && buff > 0, 'triều + đèn có chạy');
  assert.ok(surge > 0 && down > 0 && lit > 0, 'triều cường, sập cầu, tháp cuối có chạy');
});

console.log(`\n${n} bài kiểm thử Ch.8 (2 hiệp + kết game) đều qua.`);
