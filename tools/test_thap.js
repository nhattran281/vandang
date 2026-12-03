// Kiểm thử tuần 9 mục 2 (Thắp tháp + Linh thăng Đèn Thiêng) không cần trình duyệt: node tools/test_thap.js
// Dữ liệu (Linh thap, map thu_thap, towers, điều kiện thắng light, i18n) · Thắp đủ lượt (1 và 2 lượt liên tiếp) · bị gián đoạn (mất HP, rời ô,
// ngã, Ngủ, bỏ một lượt; Khiên hút hết thì không) · sương tan theo bán kính / cả map, tháp thắp dở le lói (địch thấy Linh) · thắng light ·
// thăng Đèn Thiêng theo cốt truyện (một lần) + bản lưu chương + lưu tạm · Play (nút Thắp, nhãn, khoảnh khắc P.cut, bỏ qua, thắng) ·
// AI địch ưu tiên đánh Linh đang thắp · AI phe ta đưa Linh tới tháp + hộ tống · AI vs AI 40 trận (tất định).
// Giới hạn cứng: mỗi trận ≤ 30 lượt (hòa); cả file tự dừng sau 240 s.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_thap: quá 240 s, dừng'); process.exit(2); }, 240000).unref();
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, I18N, Txt } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save, I18N, Txt })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {},
  i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const byTpl = (S, id) => S.units.find(u => u.tpl === id);
const map = () => Core.loadMap(DATA.maps.thu_thap, DATA);
// Thu dọn quân để thử riêng một việc.
const only = (S, keep) => { S.units = S.units.filter(u => keep.includes(u.tpl)); return S; };
// Một vòng lượt bằng tay (như Play.startPhase): hết lượt phe side → đầu lượt phe kế. Trả về sự kiện tháp.
function phase(S, from, to) {
  const ev = Core.statusPhaseEnd(S, from);
  if (to === 'ta') S.turn++;
  S.phase = to; for (const u of S.units) if (u.side === to) u.done = false;
  return ev.concat(Core.envPhaseStart(S, to, DATA), Core.statusPhaseStart(S, to));
}
const round = S => phase(S, 'ta', 'dich').concat(phase(S, 'dich', 'ta'));   // hết lượt ta → lượt địch (không ai làm gì) → đầu lượt ta kế
// Chiến dịch có chương thử: map thu_thap, thắng = thắp tháp (light), tháp sáng xua sương cả map (giống phiếu Ch.5).
function campaign(extra) {
  const D = clone(DATA);
  D.chapters.chapters.unshift(Object.assign({ id: 'thu_thap', map: 'thu_thap', join: ['dang', 'linh', 'tran', 'cuoi'], win: { type: 'light' }, rules: { fog: 'nhe', noStatus: false }, towers: { turns: 1, radius: 'map', cutscene: 'linh_thap' } }, extra));
  const C = Save.newCampaign(D, { seed: 5 }); return { D, C };
}

// ---------- Dữ liệu ----------
t('dữ liệu: Linh thap, trọng số ngatThap, map thu_thap (2 tháp, 1 lượt, bán kính 4), validate bắt lỗi towers / light; i18n đủ', () => {
  assert.ok(DATA.units.templates.linh.thap === true && !DATA.units.templates.dang.thap); eq(DATA.ai.weights.ngatThap, 10);
  eq(Core.validateMap(DATA.maps.thu_thap, DATA), []); eq(Core.validateUnits(DATA), []); eq(Core.validateAi(DATA), []); eq(Save.validateCampaign(DATA), []);
  const S = map(); eq(S.towers.map(t => [t.x, t.y, t.need, t.r, t.lit]), [[6, 2, 1, 4, false], [6, 8, 1, 4, false]]); eq(S.rules, { fog: 'nhe' });
  assert.ok(byTpl(S, 'linh').thap && !byTpl(S, 'dang').thap);
  const m = DATA.maps.thu_thap, bad = f => { const x = clone(m); f(x); return Core.validateMap(x, DATA).length; };
  assert.ok(bad(x => { x.towers.turns = 0; }) && bad(x => { x.towers.radius = -1; }) && bad(x => { x.towers.radius = 'het'; }) && bad(x => { x.towers.at = [[0, 0]]; }) && bad(x => { x.towers.at = [[99, 2]]; }) && bad(x => { x.towers.cutscene = 3; }));
  assert.ok(bad(x => { x.terrain = x.terrain.map(r => r.replace(/T/g, '.')); }), 'không có ô T');
  eq(bad(x => { x.towers.at = [[6, 8]]; x.towers.radius = 'map'; }), 0);
  // tháp đã thắp sẵn (lights kind thap) không tính là tháp cần thắp
  const pre = clone(m); pre.lights.push({ x: 6, y: 2, r: 3, kind: 'thap' }); eq(Core.loadMap(pre, DATA).towers.map(t => [t.x, t.y]), [[6, 8]]);
  // điều kiện thắng light
  eq(Core.validateGoal({ type: 'light' }, null, m, DATA, 'x'), []); eq(Core.validateGoal({ type: 'light', count: 2 }, null, m, DATA, 'x'), []);
  eq(Core.validateGoal({ type: 'light', count: 3 }, null, m, DATA, 'x').length, 1); eq(Core.validateGoal({ type: 'light' }, null, DATA.maps.thu, DATA, 'x').length, 1);
  assert.ok(Core.WIN_TYPES.includes('light'));
  for (const L of ['vi', 'en']) for (const k of ['btn.light', 'map.thu_thap', 'goal.win.light', 'goal.win.lightN', 'outcome.win.light', 'status.thap', 'status.thapBreak', 'status.thapLit', 'status.promoteStory', 'info.tower', 'info.towerProg', 'info.towerLit', 'info.towerLitAll', 'info.channel', 'hint.light', 'cut.thap', 'cut.promote', 'cut.skip']) assert.ok(DATA.i18n[L][k], L + ' ' + k);
  eq(Txt.goal(Core.normalizeGoal({ type: 'light', count: 2 })).win, 'Thắp sáng 2 tháp đèn'); eq(Txt.outcome({ win: true, type: 'light' }), 'Tháp đèn đã sáng');
});

// ---------- Thắp ----------
t('Thắp 1 lượt: chỉ Linh, chỉ trên ô tháp chưa thắp; sáng ở ĐẦU lượt ta kế (sau khi trụ qua lượt địch); 1 lần mỗi lượt; tháp sáng thì hết Thắp', () => {
  const S = map(); only(S, ['linh', 'dang']); const l = byTpl(S, 'linh'), d = byTpl(S, 'dang');
  eq(Core.canLight(S, l), null, 'chưa đứng trên tháp'); d.x = 6; d.y = 2; eq(Core.canLight(S, d), null, 'Đăng không thắp được');
  assert.ok(!Core.lightTower(S, d).ok);
  d.x = 5; d.y = 13; l.x = 6; l.y = 2;
  const r = Core.lightTower(S, l); eq([r.ok, r.prog, r.need, r.ready], [true, 1, 1, true]);
  eq(Core.canLight(S, l), null, 'không Thắp 2 lần một lượt'); assert.ok(Core.channelOf(S, l));
  assert.ok(!S.towers[0].lit, 'chưa sáng ngay'); assert.ok(S.lights.some(q => q.kind === 'thapDo' && q.uid === l.uid && q.r === 1), 'tháp le lói');
  const e1 = phase(S, 'ta', 'dich'); eq(e1.filter(e => /thap/.test(e.kind)), []); assert.ok(!S.towers[0].lit, 'lượt địch chưa sáng');
  const e2 = phase(S, 'dich', 'ta'), lit = e2.find(e => e.kind === 'thapLit');
  assert.ok(lit && S.towers[0].lit); eq([lit.uid, lit.x, lit.y, lit.n], [l.uid, 6, 2, 1]);
  assert.ok(S.lights.some(q => q.kind === 'thap' && q.x === 6 && q.y === 2 && q.r === 4 && q.until === null)); assert.ok(!S.lights.some(q => q.kind === 'thapDo'));
  eq(Core.towersLit(S), 1); eq(Core.canLight(S, l), null, 'tháp đã sáng');
  // tháp sáng không tắt theo thời gian
  for (let i = 0; i < 4; i++) round(S); assert.ok(S.lights.some(q => q.kind === 'thap' && q.x === 6));
});
t('Thắp 2 lượt: phải liên tiếp; đủ 2 thì sáng đầu lượt thứ 3; bỏ một lượt (không Thắp) → mất tiến độ, bắt đầu lại', () => {
  const S = map(); only(S, ['linh']); S.towers[0].need = 2; const l = byTpl(S, 'linh'); l.x = 6; l.y = 2;
  eq(Core.lightTower(S, l).prog, 1); round(S); assert.ok(!S.towers[0].lit);
  const r = Core.lightTower(S, l); eq([r.prog, r.ready], [2, true]); const e = round(S); assert.ok(S.towers[0].lit && e.some(x => x.kind === 'thapLit'));
  const S2 = map(); only(S2, ['linh']); S2.towers[0].need = 2; const l2 = byTpl(S2, 'linh'); l2.x = 6; l2.y = 2;
  Core.lightTower(S2, l2); round(S2);   // lượt 2 không Thắp
  const br = phase(S2, 'ta', 'dich').find(x => x.kind === 'thapBreak'); eq([br && br.why, S2.towers[0].prog], ['left', 0]);
  phase(S2, 'dich', 'ta'); eq(Core.lightTower(S2, l2).prog, 1, 'bắt đầu lại từ 1');
});
t('gián đoạn: mất HP trong lượt địch · bị đẩy / kéo khỏi ô · ngã · Ngủ → tiến độ về 0, có nhãn; Khiên hút hết (không mất HP) thì KHÔNG gián đoạn; hồi máu không che được đòn', () => {
  const setup = () => { const S = map(); only(S, ['linh', 'vien_kiem']); const l = byTpl(S, 'linh'); l.x = 6; l.y = 2; Core.lightTower(S, l); phase(S, 'ta', 'dich'); return { S, l }; };
  const why = (S) => { const e = phase(S, 'dich', 'ta').find(x => x.kind === 'thapBreak'); return e && [e.why, S.towers[0].prog, S.towers[0].lit, !!(S.lights || []).find(q => q.kind === 'thapDo')]; };
  let { S, l } = setup(); l.hp -= 3; eq(why(S), ['hit', 0, false, false]);
  ({ S, l } = setup()); l.x = 7; eq(why(S), ['moved', 0, false, false]);
  ({ S, l } = setup()); l.hp = 0; eq(why(S), ['fell', 0, false, false]);
  ({ S, l } = setup()); Core.applyStatus(l, { id: 'ngu' }, DATA, { phase: 'dich' }); eq(why(S), ['status', 0, false, false]);
  // Khiên 5 hút trọn đòn 4 sát thương → HP không đổi → vẫn sáng
  ({ S, l } = setup()); const e = phase(S, 'dich', 'ta'); assert.ok(e.some(x => x.kind === 'thapLit'), 'không mất HP → sáng');
  ({ S, l } = setup()); Core.applyStatus(l, { id: 'khien', amount: 5 }, DATA, { phase: 'ta' });
  const k = S.units.find(u => u.tpl === 'vien_kiem'); k.x = 6; k.y = 3; k.hp = k.stats.hp;
  let hit = false;
  for (let s = 1; s <= 30 && !hit; s++) { const S2 = clone(S), l2 = S2.units.find(u => u.tpl === 'linh'), k2 = S2.units.find(u => u.tpl === 'vien_kiem'); l2.stats.hp = 40; l2.hp = 40; S2.towers[0].hp = 40;
    l2.statuses = [{ id: 'khien', amount: 30, turns: 1, shield: true }]; S2.phase = 'dich';
    const res = Core.fight(k2, l2, { distance: 1, atkTerrain: Core.terrainOf(S2, k2.x, k2.y, DATA), defTerrain: Core.terrainOf(S2, 6, 2, DATA), seed: s, phase: 'dich', data: DATA, S: S2 });
    if (res.strikes.some(x => x.from === k2.uid && x.hit)) { hit = true; eq(l2.hp, 40, 'Khiên hút hết'); assert.ok(phase(S2, 'dich', 'ta').some(x => x.kind === 'thapLit'), 'Khiên hút hết → không gián đoạn'); } }
  assert.ok(hit, 'có seed đánh trúng');
  // chốt HP ở cuối lượt ta: hồi máu trong lượt ta (sau khi Thắp) rồi bị đánh mất ít hơn phần hồi → vẫn gián đoạn (so với HP lúc hết lượt ta)
  const S3 = map(); only(S3, ['linh']); const l3 = byTpl(S3, 'linh'); l3.x = 6; l3.y = 2; l3.hp = l3.stats.hp - 4; Core.lightTower(S3, l3); l3.hp += 3;
  phase(S3, 'ta', 'dich'); eq(S3.towers[0].hp, l3.hp); l3.hp -= 1; eq(why(S3).slice(0, 2), ['hit', 0]);
});
t('sương: tháp sáng xua sương bán kính 4 (ô ngoài vẫn sương) · radius "map" xua cả map · thắp dở le lói bán kính 1: địch thấy Linh trong sương, bị hút tới', () => {
  const S = map(); only(S, ['linh', 'vien_kiem']); const l = byTpl(S, 'linh'), k = byTpl(S, 'vien_kiem'); l.x = 6; l.y = 2; k.x = 6; k.y = 9;
  assert.ok(!Core.knownBy(S, 'dich', l, DATA), 'trước khi thắp: địch không thấy Linh');
  Core.lightTower(S, l); assert.ok(Core.knownBy(S, 'dich', l, DATA), 'thắp dở: le lói → địch thấy'); eq(Core.attractors(S, 'dich'), [[6, 2], [6, 2]].slice(0, Core.attractors(S, 'dich').length));
  assert.ok(Core.attractors(S, 'dich').some(([x, y]) => x === 6 && y === 2));
  round(S); assert.ok(S.towers[0].lit);
  const g = Core.visionGrid(S, 'dich', DATA); assert.ok(g[2 * S.w + 6] && g[6 * S.w + 6] && g[2 * S.w + 10], 'trong bán kính 4: mọi phe thấy');
  l.x = 6; l.y = 15; assert.ok(!Core.litAt(S, 6, 15) && !Core.litAt(S, 0, 10), 'ngoài bán kính: còn sương');
  const { D, C } = campaign(); const R = Save.startChapter(C, D), S2 = R.S; eq(S2.towers.map(t => t.r), [28, 28]); eq(S2.towerCut, 'linh_thap');
  S2.towers[0].lit = true; S2.lights = (S2.lights || []).concat([{ x: 6, y: 2, r: 28, until: null, kind: 'thap' }]);
  for (let y = 0; y < S2.h; y++) for (let x = 0; x < S2.w; x++) assert.ok(Core.litAt(S2, x, y), 'cả map được soi ' + x + ',' + y);
});
t('thắng light: chương thắng khi tháp sáng (mặc định mọi tháp; count = số tháp cần); outcome xét Đăng/Linh ngã trước', () => {
  const S = map(); only(S, ['linh', 'dang', 'vien_kiem']); S.goal = Core.normalizeGoal({ type: 'light', count: 1 }, null);
  eq(Core.outcome(S), null); const l = byTpl(S, 'linh'); l.x = 6; l.y = 2; Core.lightTower(S, l); eq(Core.outcome(S), null, 'thắp dở chưa thắng');
  round(S); eq(Core.outcome(S), { win: true, type: 'light' });
  S.goal = Core.normalizeGoal({ type: 'light' }, null); eq(Core.outcome(S), null, 'mặc định: cả 2 tháp');
  l.x = 6; l.y = 8; Core.lightTower(S, l); round(S); eq(Core.outcome(S), { win: true, type: 'light' });
  byTpl(S, 'dang').hp = 0; eq(Core.outcome(S).type, 'lord');
});

// ---------- Thăng Đèn Thiêng theo cốt truyện ----------
t('Linh thăng Đèn Thiêng khi thắp tháp ĐẦU TIÊN (không cần vật phẩm / cấp): class, tier 2, cấp 1, +bonus, HP đầy; tháp thứ hai không thăng lại; S.story', () => {
  const S = map(); only(S, ['linh']); const l = byTpl(S, 'linh'), st0 = clone(l.stats); eq([l.cls, l.lv], ['hon_lua', 1]);
  l.x = 6; l.y = 2; Core.lightTower(S, l); const e = round(S).find(x => x.kind === 'thapLit');
  eq([e.promote.to, l.cls, l.tier, l.lv, l.exp], ['den_thieng', 'den_thieng', 2, 1, 0]);
  const B = DATA.classes.classes.den_thieng.bonus; for (const k in B) eq(l.stats[k], st0[k] + B[k], k);
  eq(l.hp, l.stats.hp); eq([l.ranks.lua_den, l.ranks.tru_ta], ['C', 'E']);
  eq(S.story, ['promote:linh:den_thieng', 'thap:6,2']);
  l.x = 6; l.y = 8; Core.lightTower(S, l); const e2 = round(S).find(x => x.kind === 'thapLit'); eq([!!e2, e2.promote, e2.n], [true, undefined, 2]); eq(l.cls, 'den_thieng');
  eq(S.story, ['promote:linh:den_thieng', 'thap:6,2', 'thap:6,8']);
  // quân không có đường thăng theo cốt truyện thì không thăng (giả lập: Đăng được phép thắp)
  const S2 = map(); only(S2, ['dang']); const d = byTpl(S2, 'dang'); d.thap = true; d.x = 6; d.y = 2; Core.lightTower(S2, d); const e3 = round(S2).find(x => x.kind === 'thapLit'); eq([!!e3, e3.promote, d.cls], [true, undefined, 'dang_su']);
});
t('bản lưu: hết chương → đội ghi Linh den_thieng tier 2 + story; nạp lại (parse/begin) đúng class; Save.promotable không còn Linh; lưu tạm giữ tiến độ tháp', () => {
  const { D, C } = campaign(); const { S } = Save.startChapter(C, D); const l = byTpl(S, 'linh'); l.x = 6; l.y = 2;
  Core.lightTower(S, l); round(S); eq(Core.towersLit(S), 1); eq(Core.outcome(S), null, 'mặc định cần cả 2 tháp');
  const N = Save.finishChapter(C, S, D), m = N.party.find(p => p.tpl === 'linh');
  eq([m.cls, m.tier, m.lv], ['den_thieng', 2, 1]); eq(N.story, ['thu_thap:promote:linh:den_thieng', 'thu_thap:thap:6,2']);
  const env = JSON.stringify(Save.envChapter(N, 1)), p = Save.parse(env, 'chapter', D); assert.ok(p.ok, p.error);
  const b = Save.begin(p.data, D); assert.ok(b.ok, b.error); const l2 = byTpl(b.S, 'linh'); eq([l2.cls, l2.tier, l2.thap], ['den_thieng', 2, true]);
  eq(Save.promotable(N, D).filter(e => e.tpl === 'linh'), []);
  const bad = clone(N); bad.story = [3]; assert.ok(!Save.parse(JSON.stringify(Save.envChapter(bad, 1)), 'chapter', D).ok);
  // lưu tạm giữa chừng: tiến độ + tháp le lói + Linh giữ nguyên sau khi nạp
  const { S: S3 } = Save.startChapter(C, D); const l3 = byTpl(S3, 'linh'); l3.x = 6; l3.y = 8; Core.lightTower(S3, l3);
  const P = { S: S3, rng: Core.rng(9) }, E = JSON.parse(JSON.stringify(Save.envSuspend(C, P, 1))), U = Save.unpackBattle(E.battle);
  eq(U.towers, S3.towers); assert.ok(U.lights.some(q => q.kind === 'thapDo')); round(U); assert.ok(U.towers[1].lit && byTpl(U, 'linh').cls === 'den_thieng');
});

// ---------- Play ----------
t('Play: nút Thắp chỉ khi Linh đứng trên tháp; Thắp → hết lượt Linh, không Hoàn tác, nhãn "Thắp 1/1"; đầu lượt sau: P.cut (khoảnh khắc, chạm bỏ qua), nhãn Thăng; thắng light', () => {
  const { D, C } = campaign({ win: { type: 'light', count: 1 } }); const { S } = Save.startChapter(C, D); only(S, ['linh', 'dang', 'tran', 'vien_kiem']);
  const k = byTpl(S, 'vien_kiem'); k.x = 0; k.y = 15;
  const P = Play.create(S, D, 7); P.banner = null; const l = byTpl(S, 'linh');
  l.x = 6; l.y = 3; P.mode = 'menu'; P.unit = l; eq(Play.towerOf(P), null);
  // đi lên tháp bằng thao tác chạm thật
  P.mode = 'cho'; P.unit = null; eq(Play.tap(P, 6, 3), 'chon'); eq(Play.tap(P, 6, 2), 'dich'); eq(Play.tap(P, 6, 2), 'di');
  for (let i = 0; i < 60 && P.anim; i++) Play.update(P, 1 / 30);
  eq(P.mode, 'menu'); assert.ok(Play.towerOf(P)); assert.ok(Play.light(P));
  eq([l.done, P.mode, P.undo], [true, 'cho', null]); const sx = P.sfx.find(e => e.kind === 'thap'); eq([sx.amount, sx.need], [1, 1]);
  eq(I18N.t('status.thap', { n: 1, m: 1 }), 'Thắp 1/1');
  for (const u of S.units) if (u.side === 'ta') u.done = true;
  Play.endTurn(P);
  for (let i = 0; i < 3000 && S.phase !== 'ta'; i++) Play.update(P, 1 / 30);
  eq(S.phase, 'ta'); assert.ok(P.cut, 'khoảnh khắc tháp sáng'); eq([P.cut.id, P.cut.x, P.cut.y, P.cut.promote], ['linh_thap', 6, 2, 'den_thieng']);
  assert.ok(P.sfx.some(e => e.kind === 'promote' && e.uid === l.uid) && P.sfx.some(e => e.kind === 'thapLit')); eq(P.over, null, 'chưa kết thúc khi đang phát khoảnh khắc');
  eq(Play.tap(P, 0, 0), 'cut'); eq(P.cut, null);
  Play.update(P, 1 / 30); eq([P.over && P.over.win, P.over && P.over.type], [true, 'light']);
  // tự hết khoảnh khắc sau CUT_TIME (không chạm)
  const { S: S2 } = Save.startChapter(C, D); only(S2, ['linh', 'dang']); const P2 = Play.create(S2, D, 7); P2.banner = null; const l2 = byTpl(S2, 'linh'); l2.x = 6; l2.y = 8;
  P2.mode = 'menu'; P2.unit = l2; assert.ok(Play.light(P2)); for (const u of S2.units) u.done = true;
  for (let i = 0; i < 400 && !P2.cut; i++) Play.update(P2, 1 / 30); assert.ok(P2.cut); Play.update(P2, Play.CUT_TIME + .01); eq(P2.cut, null);
});

// ---------- AI ----------
t('AI địch: Linh đang thắp → ưu tiên đánh Linh (ngatThap) dù đánh Trấn được nhiều sát thương hơn; Linh không thắp thì đánh Trấn; ngatThap = 0 thì như cũ', () => {
  const S = map(); only(S, ['linh', 'tran', 'vien_kiem']); const l = byTpl(S, 'linh'), tr = byTpl(S, 'tran'), k = byTpl(S, 'vien_kiem');
  S.rules = {}; l.x = 6; l.y = 2; tr.x = 4; tr.y = 2; k.x = 5; k.y = 4;
  for (const u of [l, tr]) { u.stats.hp = 40; u.hp = 40; u.inventory = []; u.weapon = null; }   // không ai bị hạ, không ai phản đòn
  tr.stats.def = 0;   // đánh Trấn được nhiều sát thương hơn
  S.phase = 'dich'; const D = clone(DATA); D.ai.weights.guard = 0;
  const p0 = Core.planTurn(S, k, D); eq(p0.action && p0.action.target, tr.uid, 'không ai thắp → Trấn');
  S.phase = 'ta'; Core.lightTower(S, l); S.phase = 'dich'; assert.ok(Core.channelOf(S, l));
  const p1 = Core.planTurn(S, k, D); eq(p1.action && p1.action.target, l.uid, 'Linh đang thắp → Linh'); assert.ok(p1.action.parts.monster > 0);
  D.ai.weights.ngatThap = 0; eq(Core.planTurn(S, k, D).action.target, tr.uid, 'ngatThap = 0 → như cũ');
});
t('AI phe ta: Linh tới được tháp → đứng lên và Thắp; đang thắp dở → Thắp tiếp tại chỗ; tháp sáng hết → không Thắp nữa; aiAct light; Tới đích: đồng đội hộ tống quanh tháp', () => {
  const { D, C } = campaign(); const { S } = Save.startChapter(C, D); only(S, ['linh', 'dang', 'tran']); const l = byTpl(S, 'linh');
  l.x = 6; l.y = 5; l.ai = { type: 'toi_dich' };
  const p = Core.planTurn(S, l, D); eq([p.x, p.y, p.action && p.action.type], [6, 2, 'light']);
  l.x = p.x; l.y = p.y; const r = Core.aiAct(S, l, p.action, D, { seed: 1 }); assert.ok(r.ok && r.prog === 1);
  S.towers[0].need = 2; round(S); const p2 = Core.planTurn(S, l, D); eq([p2.x, p2.y, p2.action && p2.action.type], [6, 2, 'light'], 'thắp tiếp');
  // xa tháp (không tới được lượt này): Tới đích tiến về tháp
  const { S: S2 } = Save.startChapter(C, D); only(S2, ['linh', 'tran']); const l2 = byTpl(S2, 'linh'), t2 = byTpl(S2, 'tran'); l2.ai = { type: 'toi_dich' }; t2.ai = { type: 'toi_dich' };
  l2.x = 6; l2.y = 15; const q = Core.planTurn(S2, l2, D); assert.ok(q.y < 15 && !q.action, 'Linh tiến về tháp');
  t2.x = 6; t2.y = 6; const q2 = Core.planTurn(S2, t2, D); assert.ok(Math.min(...S2.towers.map(tw => Math.abs(tw.x - q2.x) + Math.abs(tw.y - q2.y))) <= 2, 'Trấn hộ tống quanh tháp');
  for (const tw of S2.towers) tw.lit = true; l2.x = 6; l2.y = 2; const q3 = Core.planTurn(S2, l2, D); assert.ok(!q3.action || q3.action.type !== 'light');
});

// ---------- AI vs AI ----------
function sim(seed, D, C) {
  const r = Save.startChapter(C, D), S = r.S, rng = Core.rng(r.seed ^ seed), log = [], st = { light: 0, brk: {}, lit: 0, promote: 0, hitLinh: 0, hitLinhCh: 0 };
  for (const u of S.units) if (u.side === 'ta' && !D.units.templates[u.tpl].ai) u.ai = { type: 'toi_dich' };
  let out = null;
  const evs = list => { for (const e of list) { if (e.kind === 'thapBreak') st.brk[e.why] = (st.brk[e.why] || 0) + 1; if (e.kind === 'thapLit') { st.lit++; if (e.promote) st.promote++; } } };
  loop: for (S.turn = 1; S.turn <= 30; S.turn++) for (const side of ['ta', 'dich', 'npc']) {
    S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
    evs(Core.envPhaseStart(S, side, D)); Core.statusPhaseStart(S, side); Core.fogExplore(S, D);
    if ((out = Core.outcome(S))) break loop;
    const queue = S.units.filter(o => o.side === side);
    while (queue.length) {
      const u = queue.shift();
      if (u.hp <= 0 || u.done || u.side !== side) continue;
      const p = Core.planTurn(S, u, D);
      if (p.wake) u.awake = true;
      const w = Core.walkPath(S, u, p.path), end = w.path[w.path.length - 1]; if (w.ambush != null) p.action = null;
      u.x = end[0]; u.y = end[1]; u.done = true;
      const a = p.action, res = a ? Core.aiAct(S, u, a, D, { rng, mode: S.mode }) : null;
      if (a) assert.ok(res.ok, `seed ${seed}: ${a.type} lỗi ${res.error}`);
      if (a && a.type === 'light') st.light++;
      if (a && a.type === 'attack' && side === 'dich') { const tg = S.units.find(o => o.uid === a.target); if (tg.tpl === 'linh') { st.hitLinh++; if (Core.channelOf(S, tg)) st.hitLinhCh++; } }
      const again = res && (res.effects || []).find(e => e.type === 'refresh' && e.applied);
      if (again) queue.unshift(S.units.find(o => o.uid === again.target));
      log.push([S.turn, u.uid, p.x, p.y, a ? a.type : '-', res && res.combat ? res.combat.strikes.map(s => s.damage) : []]);
      const pos = S.units.filter(o => o.hp > 0).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, `seed ${seed}: chồng ô`);
      if ((out = Core.outcome(S))) break loop;
    }
    evs(Core.statusPhaseEnd(S, side));
  }
  const l = byTpl(S, 'linh');
  return { result: out ? (out.win ? 'ta' : 'dich') : 'hoa', type: out && out.type, turns: Math.min(S.turn, 30), st, log, cls: l && l.cls, fallen: S.units.filter(u => u.hp <= 0).map(u => u.tpl + ':' + u.side) };
}
t('AI vs AI (map thu_thap, thắng = thắp tháp): tất định; 40 trận không lỗi, có thắng bằng light, Linh thăng khi thắp; in thống kê', () => {
  const { D, C } = campaign({ towers: { turns: 1, radius: 'map' }, win: { type: 'light', count: 1 } });
  eq(sim(3, D, C).log, sim(3, D, C).log);
  const T = { ta: 0, dich: 0, hoa: 0 }, types = {}, fall = {}, turns = [], brk = {}; let light = 0, lit = 0, promo = 0, hit = 0, hitCh = 0;
  for (let s = 1; s <= 40; s++) {
    const r = sim(s, D, C); T[r.result]++; types[r.type] = (types[r.type] || 0) + 1; turns.push(r.turns); light += r.st.light; lit += r.st.lit; promo += r.st.promote; hit += r.st.hitLinh; hitCh += r.st.hitLinhCh;
    for (const k in r.st.brk) brk[k] = (brk[k] || 0) + r.st.brk[k];
    for (const f of r.fallen) fall[f] = (fall[f] || 0) + 1;
    if (r.st.lit) eq(r.cls, 'den_thieng', 'thắp xong là Đèn Thiêng');
  }
  const done = turns.filter(x => x < 30), avg = done.reduce((a, b) => a + b, 0) / Math.max(1, done.length);
  console.log('   thu_thap · 40 trận:', JSON.stringify(T), '· kiểu kết thúc:', JSON.stringify(types), '· số lượt TB', avg.toFixed(2));
  console.log('   lần Thắp:', light, '· tháp sáng:', lit, '· thăng Đèn Thiêng:', promo, '· gián đoạn:', JSON.stringify(brk));
  console.log('   địch đánh Linh:', hit, 'lần, trong đó lúc đang thắp:', hitCh, '· ngã:', JSON.stringify(fall));
  assert.ok(T.ta + T.dich + T.hoa === 40); assert.ok((types.light || 0) > 0, 'có trận thắng bằng thắp tháp'); eq(promo, lit, 'mỗi trận thăng đúng 1 lần (tháp đầu tiên)');
});
t('AI vs AI thắp 2 lượt + cả 2 tháp (áp lực lên Linh lâu hơn): 20 trận không lỗi; in số lần gián đoạn và số đòn địch nhắm Linh đang thắp', () => {
  const { D, C } = campaign({ towers: { turns: 2, radius: 4 }, win: { type: 'light' } });
  const T = { ta: 0, dich: 0, hoa: 0 }, brk = {}; let lit = 0, hit = 0, hitCh = 0, promo = 0;
  for (let s = 1; s <= 20; s++) { const r = sim(s, D, C); T[r.result]++; lit += r.st.lit; hit += r.st.hitLinh; hitCh += r.st.hitLinhCh; promo += r.st.promote; for (const k in r.st.brk) brk[k] = (brk[k] || 0) + r.st.brk[k]; }
  console.log('   thắp 2 lượt · 20 trận:', JSON.stringify(T), '· tháp sáng:', lit, '· thăng:', promo, '· gián đoạn:', JSON.stringify(brk), '· địch đánh Linh:', hit, '(đang thắp:', hitCh + ')');
  assert.ok(T.ta + T.dich + T.hoa === 20); assert.ok(promo <= 20);
});

console.log(n + ' bài kiểm thử đạt');
