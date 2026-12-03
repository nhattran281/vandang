// Kiểm thử tuần 8 mục 5 không cần trình duyệt: node tools/test_dao_tac.js
// Đạo tặc (mở rương → tẩu thoát; bị chặn; hạ thì người hạ nhận đồ; rương bị mang đi không tính đèn lồng) · viện binh (đúng lượt, every/until,
// báo trước, chặn bằng miếu, ô bị chiếm, quân mới đi từ lượt sau, lưu tạm không sinh lại) · thăng class (điều kiện, nhánh, bản lưu, EXP) · tất định.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save } = vm.runInNewContext(['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {} };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
const I18N = { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') };
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const flat = (w, h) => Array.from({ length: h }, () => '.'.repeat(w));
const mk = (w, h, extra) => { const S = Core.loadMap(Object.assign({ id: 'tmp', terrain: flat(w, h), height: flat(w, h).map(r => r.replace(/\./g, '0')) }, extra), DATA); S.rules = {}; return S; };
const put = (S, tpl, side, x, y, extra) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.reduce((m, o) => Math.max(m, o.uid), 0) + 1); Object.assign(u, extra); S.units.push(u); return u; };
// Chạy Play tới khi sang lượt `turn` (lượt ta tự Hết lượt ngay). Trả về danh sách sự kiện nhãn đã thấy [{ turn, phase, kind, uid, item }].
function runTo(P, turn, max) {
  const seen = [];
  for (let i = 0; i < (max || 60000) && P.S.turn < turn && !P.over; i++) {
    if (P.S.phase === 'ta' && !P.banner && P.mode === 'cho' && !P.levelUp) Play.endTurn(P);
    Play.update(P, 1 / 30);
    for (const e of P.sfx) if (!e._seen) { e._seen = 1; seen.push({ turn: P.S.turn, phase: P.S.phase, kind: e.kind, uid: e.uid, item: e.item }); }
  }
  return seen;
}
const thuMap = () => Core.loadMap(clone(DATA.maps.thu_dao_tac), DATA);

// ---------- Dữ liệu ----------
t('dữ liệu: class thăng, map thử, chương, i18n đủ khóa', () => {
  eq(Core.validatePromotion(DATA), []); eq(Core.validateClasses(DATA), []); eq(Save.validateCampaign(DATA), []);
  eq(Core.validateMap(DATA.maps.thu_dao_tac, DATA), []);
  for (const id in DATA.classes.classes) if (DATA.classes.classes[id].tier) for (const l in I18N) assert(I18N[l]['class.' + id], `${l}: class.${id}`);
  for (const id in DATA.classes.promotion.items) for (const l in I18N) assert(I18N[l]['item.' + id], `${l}: item.${id}`);
  for (const k of ['btn.open', 'btn.promote', 'status.open', 'status.escape', 'status.loot', 'status.reinforce', 'status.rblock', 'info.reinf', 'hint.reinf', 'promo.confirm']) for (const l in I18N) assert(I18N[l][k], `${l}: ${k}`);
  // khai báo viện binh sai bị bắt
  const bad = Core.validateReinforce([{ turn: 0, at: [[99, 0]], units: ['khong_co'], every: 0, side: 'ta' }], 12, 16, DATA, 'x');
  eq(bad.length, 5, bad.join('\n'));
  assert(Save.validateCampaign(Object.assign({}, DATA, { chapters: { chapters: [Object.assign(clone(DATA.chapters.chapters[0]), { reinforce: [{ turn: 1, at: [[50, 50]], units: ['vien_kiem'] }] })] } })).some(e => /reinforce/.test(e)));
});

// ---------- Đạo tặc ----------
t('đạo tặc: tới rương → mở → chạy về ô thoát → tẩu thoát; rương bị mang đi không tính đèn lồng', () => {
  const S = thuMap(), P = Play.create(S, DATA, 7), ev = runTo(P, 4);
  const th = S.units.filter(u => u.tpl === 'vien_tac');
  assert(th.every(u => u.escaped && u.hp === 0), 'cả 2 đạo tặc thoát');
  eq(ev.filter(e => e.kind === 'open').map(e => e.item).sort(), ['an_den', 'kiem_thep']);
  eq(ev.filter(e => e.kind === 'escape').length, 2);
  assert(th.every(u => Core.isExit(S, u.x, u.y)));
  // kết thúc chương: 2 rương bị mang đi → giữ 0, đèn lồng 0; đồ không vào kho của ta
  const C = Save.newCampaign(DATA), N = Save.finishChapter(C, S, DATA);
  eq([N.record[0].chests, N.record[0].kept, Save.lanterns(N), N.convoy], [2, 0, 0, []]);
});
t('đạo tặc bị chặn: không tới được ô thoát thì không thoát (rương vẫn chưa tính là mất cho tới khi thoát)', () => {
  const S = mk(5, 5, { exits: [[0, 0]] });
  const th = put(S, 'vien_tac', 'dich', 2, 2); th.loot = ['kiem_thep']; S.chests.push({ x: 4, y: 4, item: 'kiem_thep', open: true, takenBy: { uid: th.uid, side: 'dich' } });
  put(S, 'tran', 'ta', 0, 0); put(S, 'tran', 'ta', 1, 0); put(S, 'tran', 'ta', 0, 1);   // đứng chặn ô thoát và 2 ô kề
  const plan = Core.planTurn(S, th, DATA);
  assert(!plan.action || plan.action.type !== 'escape', 'không thoát được');
  const C = Save.newCampaign(DATA); eq(Save.finishChapter(C, S, DATA).record[0].kept, 1, 'chưa thoát → vẫn tính giữ được');
});
t('hạ đạo tặc đang mang đồ: người hạ nhận đồ, rương tính là giữ được, đồ vào kho chiến dịch', () => {
  for (let seed = 1; seed < 300; seed++) {
    const S = mk(6, 3, { exits: [[5, 0]] });
    const th = put(S, 'vien_tac', 'dich', 2, 1); th.hp = 1; th.loot = ['an_den'];
    S.chests.push({ x: 0, y: 2, item: 'an_den', open: true, takenBy: { uid: th.uid, side: 'dich' } });
    const d = put(S, 'tran', 'ta', 1, 1);
    const res = Core.fight(d, th, { distance: 1, atkTerrain: Core.terrainOf(S, 1, 1, DATA), defTerrain: Core.terrainOf(S, 2, 1, DATA), seed, data: DATA, S, phase: 'ta' });
    if (th.hp > 0) continue;
    eq(res.loot, { uid: d.uid, from: th.uid, items: ['an_den'] });
    eq([d.loot, th.loot, S.chests[0].takenBy.side, S.chests[0].takenBy.uid], [['an_den'], [], 'ta', d.uid]);
    const C = Save.newCampaign(DATA), N = Save.finishChapter(C, S, DATA);
    eq([N.record[0].kept, Save.lanterns(N), N.convoy], [1, 1, ['an_den']]);
    return;
  }
  throw new Error('không seed nào hạ được');
});
t('hạ đạo tặc bằng kỹ năng (Hỏa): người dùng nhận đồ; Play có nhãn "Thu hồi"', () => {
  for (let seed = 1; seed < 300; seed++) {
    const S = mk(6, 3); S.rules = {};
    const th = put(S, 'vien_tac', 'dich', 3, 1); th.hp = 1; th.loot = ['kiem_thep'];
    const u = put(S, 'dang', 'ta', 1, 1);
    const P = Play.create(S, DATA, seed); P.banner = null;
    Play.select(P, u); Play.tap(P, 1, 1); Play.tap(P, 1, 1); for (let i = 0; i < 120 && P.anim; i++) Play.update(P, 1 / 30);
    if (P.mode !== 'menu' || !Play.skillMenu(P) || !Play.pickSkill(P, 'hoa')) throw new Error('không mở được Hỏa: ' + P.mode);
    Play.aimSkill(P, 3, 1); Play.confirmSkill(P);
    for (let i = 0; i < 400 && (P.battle || P.cast); i++) Play.update(P, 1 / 30);
    if (th.hp > 0) continue;
    eq(u.loot, ['kiem_thep']);
    assert(P.sfx.some(e => e.kind === 'loot' && e.uid === u.uid && e.item === 'kiem_thep') || P.lastFight && P.lastFight.loot);
    return;
  }
  throw new Error('không seed nào hạ được bằng Hỏa');
});
t('mở rương phía ta (móc nối cho Mèo): chỉ quân moRuong, đứng kề, hiện nút; mở xong hết lượt quân đó, kho nhận đồ, rương vẫn tính giữ được', () => {
  const S = mk(5, 5); S.chests.push({ x: 2, y: 0, item: 'an_den', open: false });
  const a = put(S, 'dang', 'ta', 2, 3), b = put(S, 'tran', 'ta', 4, 4); put(S, 'vien_kiem', 'dich', 0, 4);
  const P = Play.create(S, DATA, 1); P.banner = null;
  Play.select(P, a); Play.tap(P, 2, 1); Play.tap(P, 2, 1); for (let i = 0; i < 120 && P.anim; i++) Play.update(P, 1 / 30);
  eq([P.mode, Play.chestsOf(P).length], ['menu', 0], 'Đăng không có moRuong');
  Play.undo(P); Play.cancel(P); a.moRuong = true;
  Play.select(P, a); Play.tap(P, 2, 1); Play.tap(P, 2, 1); for (let i = 0; i < 120 && P.anim; i++) Play.update(P, 1 / 30);
  eq(Play.chestsOf(P).length, 1);
  assert(Play.openChest(P));
  eq([a.done, a.loot, S.chests[0].open, P.sfx.some(e => e.kind === 'open' && e.item === 'an_den')], [true, ['an_den'], true, true]);
  eq(Save.finishChapter(Save.newCampaign(DATA), S, DATA).convoy, ['an_den']);
});

// ---------- Viện binh ----------
t('viện binh: báo trước suốt lượt đến hạn, xuất hiện cuối lượt địch (không phải đầu), đúng every/until, quân mới chỉ đi từ lượt sau', () => {
  const S = thuMap(); S.units = S.units.filter(u => u.side === 'ta');   // bỏ đạo tặc / cung cho gọn
  const P = Play.create(S, DATA, 3);
  eq(Core.reinforceDue(S, 1).length, 0); eq(Core.reinforceDue(S, 2).length, 1); eq(Core.reinforceDue(S, 3).length, 0); eq(Core.reinforceDue(S, 7).length, 0);
  runTo(P, 2);
  eq([S.phase, Core.reinforceDue(S).length], ['ta', 1], 'lượt 2 phe ta: có báo trước');
  eq(Core.reinforceDue(S)[0].tiles, [[5, 4, 'vien_kiem'], [4, 4, 'vien_giao'], [6, 4, 'vien_kiem']]);
  const n0 = S.units.length;
  const ev = runTo(P, 3);
  eq(S.units.length, n0 + 3);
  const nu = S.units.slice(n0);
  eq(nu.map(u => [u.tpl, u.x, u.y, u.side, u.reinf]), [['vien_kiem', 5, 4, 'dich', 2], ['vien_giao', 4, 4, 'dich', 2], ['vien_kiem', 6, 4, 'dich', 2]]);
  eq(nu[1].lv, 2, 'lv từ khai báo');
  eq(ev.filter(e => e.kind === 'reinforce').length, 3);
  eq(Core.reinforceDue(S).length, 0, 'đã tới thì hết báo');
  // lượt 3 không có; lượt 4 có lại; vị trí xuất phát của quân mới = home (giữ vị trí dùng)
  eq(nu.map(u => u.home), [[5, 4], [4, 4], [6, 4]]);
  // quân mới không đi trong lượt địch nó vừa tới (done), lượt 3 địch mới đi
  eq(S.reinforce[0].fired, [2]);
});
t('viện binh bị chặn: quân ta đứng trên miếu (block) → cả đợt không tới, nhãn "Chặn viện binh"; ô bị chiếm (không block) → bỏ ô đó', () => {
  const S = thuMap(); S.units = S.units.filter(u => u.side === 'ta');
  const tr = S.units.find(u => u.tpl === 'tran'); tr.x = 5; tr.y = 4;   // đứng lên miếu
  const P = Play.create(S, DATA, 3), n0 = S.units.length;
  runTo(P, 2); eq(Core.reinforceDue(S)[0].blocked, [tr.uid]);
  const ev = runTo(P, 3);
  eq([S.units.length, ev.some(e => e.kind === 'rblock' && e.uid === tr.uid), S.reinforce[0].fired], [n0, true, [2]]);
  // không có block: từng ô bị chiếm thì bỏ ô đó
  const S2 = mk(6, 4, { reinforce: [{ turn: 1, at: [[0, 0], [1, 0], [2, 0]], units: ['vien_kiem'] }] });
  put(S2, 'tran', 'ta', 1, 0); put(S2, 'vien_kiem', 'dich', 5, 3);
  const ev2 = Core.reinforce(S2, 'dich', DATA);
  eq([ev2.filter(e => e.kind === 'reinforce').length, ev2.filter(e => e.kind === 'rskip').map(e => [e.x, e.y])], [2, [[1, 0]]]);
  eq(Core.reinforce(S2, 'dich', DATA), [], 'không tới hai lần trong một lượt');
});
t('viện binh từ chapters.json: chapterMap / startChapter chép reinforce; Ch.1–3 không có viện binh', () => {
  const ch = Object.assign(clone(DATA.chapters.chapters[0]), { reinforce: [{ turn: 3, at: [[5, 5]], units: ['vien_kiem'] }] });
  const D2 = Object.assign({}, DATA, { chapters: { chapters: [ch] } });
  eq(Save.validateCampaign(D2).filter(e => !/i18n/.test(e)), []);
  const st = Save.startChapter(Save.newCampaign(D2), D2);
  eq(st.S.reinforce, [{ turn: 3, at: [[5, 5]], units: ['vien_kiem'] }]);
  for (const c of DATA.chapters.chapters.slice(0, 3)) eq(Save.startChapter(Object.assign(Save.newCampaign(DATA), { chapter: DATA.chapters.chapters.indexOf(c) }), DATA).S.reinforce, undefined);   // Ch.4 (tuần 9) có viện binh Ngạ quỷ: test_ch4.js
});
t('lưu tạm giữ viện binh đã tới (không sinh lại) và đạo tặc đang mang đồ', () => {
  const S = thuMap(), P = Play.create(S, DATA, 7);
  runTo(P, 3);
  const pk = Save.unpackBattle(JSON.parse(JSON.stringify(Save.packBattle(S))));
  eq([pk.reinforce[0].fired, pk.units.length, pk.units.filter(u => u.loot && u.loot.length).length], [S.reinforce[0].fired, S.units.length, S.units.filter(u => u.loot && u.loot.length).length]);
  const Q = Play.create(pk, DATA, 9); runTo(Q, 4);
  eq(pk.units.filter(u => u.reinf === 2).length, 3, 'đợt lượt 2 không sinh lại');
});

// ---------- Thăng class ----------
const party = (C, tpl, patch) => { const u = Core.makeUnit(tpl, DATA, 'ta', 0, 0, 1); const m = Object.assign({ tpl, lv: u.lv, exp: 0, stats: u.stats, ranks: u.ranks, wexp: u.wexp, inventory: u.inventory.map(w => ({ id: w.id })), slot: 0, status: 'ok' }, patch); C.party.push(m); return m; };
t('thăng class: điều kiện (cấp, vật phẩm, chương đã qua, cốt truyện) + lý do', () => {
  const C = Save.newCampaign(DATA);
  party(C, 'dang', { lv: 9 }); party(C, 'tran', { lv: 12 }); party(C, 'cuoi', { lv: 10 }); party(C, 'linh', { lv: 15 }); party(C, 'hung_no', { lv: 10, status: 'dead' });
  const why = () => Save.promotable(C, DATA).map(e => [e.tpl, e.why]);
  eq(why(), [['dang', 'lv'], ['tran', 'after'], ['cuoi', 'item'], ['linh', 'story']]);
  C.party[0].lv = 10; C.convoy.push('an_den', 'phach_tre'); C.record.push({ chapter: 'ch3', turns: 9, chests: 0, kept: 0, villages: 0 });
  eq(why(), [['dang', null], ['tran', null], ['cuoi', null], ['linh', 'story']]);
  eq(Save.promote(C, 'linh', 'den_thieng', DATA).ok, false, 'Linh: chỉ theo cốt truyện');
  eq(Save.promote(C, 'dang', 'lao_tuong', DATA).ok, false, 'nhánh lạ');
});
t('thăng class: cộng chỉ số, cấp 1, tier 2, growth class mới, hạng vũ khí, dùng vật phẩm; không sửa chiến dịch cũ; không thăng lần 2', () => {
  const C = Save.newCampaign(DATA), m = party(C, 'dang', { lv: 12, exp: 40 }); C.convoy.push('an_den', 'kiem_thep');
  const before = clone(C), s0 = clone(m.stats);
  const r = Save.promote(C, 'dang', 'dang_tran', DATA);
  assert(r.ok, r.error); eq(C, before, 'C cũ giữ nguyên');
  const p = r.C.party[0], K = DATA.classes.classes.dang_tran;
  eq([p.cls, p.tier, p.lv, p.exp], ['dang_tran', 2, 1, 0]);
  for (const k in s0) eq(p.stats[k], s0[k] + (K.bonus[k] | 0), 'chỉ số ' + k);
  eq([p.ranks.dao, p.ranks.giao, p.ranks.kiem], ['C', 'E', 'C']);
  eq(r.C.convoy, ['kiem_thep']);
  eq(r.log.gains, K.bonus);
  eq(Save.promotable(r.C, DATA).some(e => e.tpl === 'dang'), false, 'đã thăng thì không hiện nữa');
  // bản lưu: phong bì chương đọc lại được, vào chương thì đơn vị mang class mới + growth mới
  const env = JSON.stringify(Save.envChapter(Object.assign(r.C, { chapter: 0 })));
  const pr = Save.parse(env, 'chapter', DATA); assert(pr.ok, pr.error);
  const st = Save.startChapter(pr.data.campaign, DATA), u = st.S.units.find(o => o.tpl === 'dang');
  const tpl = DATA.units.templates.dang, G = Core.growthOf(Object.assign({}, tpl, { class: 'dang_tran' }), DATA);
  eq([u.cls, u.tier, u.lv, u.stats.mov, u.hp, u.growth], ['dang_tran', 2, 1, s0.mov + 1, p.stats.hp, G]);
  assert(Core.canWield(u, Core.makeWeapon('giao_sat', DATA)), 'mở thêm giáo');
  // bản lưu với class thăng lạ → hỏng
  const badEnv = JSON.parse(env); badEnv.campaign.party[0].cls = 'khong_co';
  eq(Save.parse(JSON.stringify(badEnv), 'chapter', DATA).code, 'corrupt');
  // nhánh hai: Hỏa Đăng
  const r2 = Save.promote(C, 'dang', 'dang_hoa', DATA); assert(r2.ok); eq([r2.C.party[0].cls, r2.C.party[0].ranks.lua_den], ['dang_hoa', 'C']);
});
t('thăng class: EXP tính cấp + 20 cho quân đã thăng; Trấn thăng sau Ch.3 không cần vật phẩm', () => {
  const S = mk(4, 2), a = put(S, 'dang', 'ta', 0, 0), foe = put(S, 'vien_kiem', 'dich', 1, 0);
  a.lv = 10; const e0 = Core.hitExp(a, foe);
  a.cls = 'dang_su'; Core.promote(a, 'dang_tran', DATA);
  eq(a.lv, 1); eq(Core.effLevel(a), 21); assert(Core.hitExp(a, foe) < e0, 'ít EXP hơn khi đã thăng');
  eq(Core.promote(a, 'dang_hoa', DATA).ok, false, 'không thăng 2 lần');
  const C = Save.newCampaign(DATA); party(C, 'tran', { lv: 10 }); C.record.push({ chapter: 'ch3', turns: 9, chests: 0, kept: 0, villages: 0 });
  const r = Save.promote(C, 'tran', 'lao_tuong', DATA); assert(r.ok, r.error); eq([r.C.party[0].cls, r.C.convoy], ['lao_tuong', []]);
});

// ---------- Tất định ----------
t('tất định: cùng seed → cùng diễn biến (đạo tặc + viện binh + AI hai phe trên map thử, 6 lượt)', () => {
  const run = seed => {
    const S = thuMap(); for (const u of S.units) if (u.side === 'ta') u.ai = { type: 'lao_vao' };
    const P = Play.create(S, DATA, seed);
    // AI phe ta: máy chơi cả phe ta (như AI vs AI) bằng planTurn + aiAct
    for (let i = 0; i < 90000 && S.turn < 7 && !P.over; i++) {
      if (S.phase === 'ta' && !Play.busy(P) && P.mode === 'cho') {
        const u = S.units.find(o => o.side === 'ta' && o.hp > 0 && !o.done);
        if (!u) { Play.endTurn(P); continue; }
        u.done = true; const plan = Core.planTurn(S, u, DATA); const [x, y] = plan.path[plan.path.length - 1]; u.x = x; u.y = y;
        if (plan.action) Core.aiAct(S, u, plan.action, DATA, { rng: P.rng, mode: 'casual' });
        continue;
      }
      if (P.levelUp) Play.dismissLevel(P);
      Play.update(P, 1 / 30);
    }
    return JSON.stringify(S.units.map(u => [u.uid, u.tpl, u.x, u.y, u.hp, u.loot || [], !!u.escaped])) + JSON.stringify(S.chests) + JSON.stringify(S.reinforce);
  };
  eq(run(5), run(5));
});

console.log(n + ' bài kiểm thử đạt');
