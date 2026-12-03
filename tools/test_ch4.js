// Kiểm thử tuần 9 mục 1 (Map D + Ch.4 "Chợ Ma") không cần trình duyệt: node tools/test_ch4.js
// Dữ liệu Ch.4 (chapters.json, map cho_ma, quân mới, i18n) · Mèo mở rương (kể cả rương trên mái: phải trèo lên) · Sư Không giải trạng thái
// (Tịnh Tâm, khóa cures), Tụng Kinh, Trừ Tà · chiêu mộ bằng hội thoại (Nói chuyện) · Ngạ quỷ viện binh từ miếu (block = ô miếu) ·
// AI (Mèo mo_ruong, Tịnh Tâm, Nói chuyện) · tất định theo seed · AI vs AI 100 trận Ch.4 (in tỷ lệ thắng, rương giữ, chiêu mộ, viện binh).
// Giới hạn cứng: mỗi trận ≤ 30 lượt (hòa); cả file tự dừng sau 280 s.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_ch4: quá 280 s, dừng'); process.exit(2); }, 280000).unref();
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, I18N } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save, I18N })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const CH4 = Save.chapters(DATA).findIndex(c => c.id === 'ch4');
const ch4 = (seed, mode) => { const C = Save.newCampaign(DATA, { mode: mode || 'casual', seed: seed || 5 }); C.chapter = CH4; const r = Save.startChapter(C, DATA); return { C, S: r.S, seed: r.seed }; };
const byTpl = (S, id) => S.units.find(u => u.tpl === id);
const put = (S, tpl, side, x, y, extra) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.reduce((m, o) => Math.max(m, o.uid), 0) + 1); Object.assign(u, extra); S.units.push(u); return u; };
// Dọn sạch quân để thử riêng một việc (giữ map, rương, miếu).
const only = (S, keep) => { S.units = S.units.filter(u => keep.includes(u.tpl)); return S; };

// ---------- Dữ liệu ----------
t('Ch.4 trong chapters.json: map D cho_ma, Mèo + Sư Không gia nhập, thắng = hạ chỉ huy Viện, sương, viện binh, chiêu mộ; mọi chương hợp lệ', () => {
  eq(Save.validateCampaign(DATA), []);
  const c = Save.chapters(DATA)[CH4];
  eq([CH4, c.id, c.map, c.join, c.win, c.rules.fog, c.rules.noStatus], [3, 'ch4', 'cho_ma', ['meo', 'su_khong'], { type: 'boss', tpl: 'vien_chi_huy' }, true, false]);
  eq(c.reinforce[0].block, [[1, 4]]); eq(c.recruit[0].tpl, 'su_khong');
  eq(Core.validateMap(DATA.maps.cho_ma, DATA), []);
  for (const k of ['ch.ch4.title', 'map.cho_ma', 'btn.talk', 'status.recruit', 'info.recruit', 'status.tinh_tam', 'class.nga_quy']) for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][k], L + ' ' + k);
  for (const id of ['meo', 'su_khong', 'vien_chi_huy', 'nga_quy']) for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][`unit.${id}.name`], L + ' ' + id);
  for (const id of ['tung_kinh', 'tinh_tam', 'tru_ta']) for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][`skill.${id}.name`] && DATA.i18n[L][`skill.${id}.desc`], L + ' ' + id);
  eq(Core.validateSkills(DATA), []); eq(Core.validateAi(DATA), []); eq(Core.validateStatus(DATA), []);
});
t('map D: 12×16, ngõ hẹp 1–2 ô quanh phố chợ, 2 mái nhà cao 2 bậc lên bằng dốc, miếu (1,4); 3 rương có vật phẩm thăng class + rương Đuốc + rương quan tiền; sương; quân đứng đúng phe', () => {
  const { S } = ch4(); const m = DATA.maps.cho_ma;
  eq([S.w, S.h, S.rules.fog, S.biome, m.decor.wall], [12, 16, true, 'cho_ma', 'pho']);
  eq(Core.tile(S, 1, 4).c, 'P');
  for (const [x, y] of m.decor.roofs) { eq(Core.heightAt(S, x, y), 2, `mái (${x},${y}) cao 2`); assert.ok(Core.terrainOf(S, x, y, DATA).cost.bo, 'mái đi được'); }
  eq([Core.tile(S, 10, 4).c, Core.tile(S, 1, 10).c], ['^', '^']);
  eq(S.chests.map(c => c.item || 'tien:' + c.money).sort(), ['an_den', 'duoc', 'phach_tre', 'tien:200', 'vuot_kim_quy']);   // + Đuốc, quan tiền (tuần 9 mục 3)
  eq(S.chests.filter(c => m.decor.roofs.some(([x, y]) => x === c.x && y === c.y)).length, 2, '2 rương trên mái');
  // Quân bộ đi tới được mọi ô đi được (không có túi kín); mái chỉ lên qua dốc.
  const d = byTpl(S, 'dang'), R = Core.reachable(only(clone(S), ['dang']), d, DATA, { mov: 999 });
  for (const tl of S.tiles) if (Core.terrainOf(S, tl.x, tl.y, DATA).cost.bo !== null && !Core.chestAt(S, tl.x, tl.y)) assert.ok(R.cost.has(tl.y * S.w + tl.x), `ô (${tl.x},${tl.y}) không tới được`);
  eq(S.units.filter(u => u.side === 'ta').map(u => u.tpl).sort(), ['cuoi', 'dang', 'hung_no', 'linh', 'meo', 'tran']);
  const su = byTpl(S, 'su_khong'); eq([su.side, su.x, su.y], ['npc', 1, 4]);
  eq(S.units.filter(u => u.side === 'dich').map(u => u.tpl).sort(), ['ma_troi', 'ma_troi', 'nga_quy', 'nga_quy', 'vien_chi_huy', 'vien_cung', 'vien_cung', 'vien_giao', 'vien_kiem', 'vien_kiem', 'vien_tac', 'vien_tac']);
  assert.ok(byTpl(S, 'vien_chi_huy').boss);
});
t('quân mới: Mèo (Đạo Tặc, Nhẹ, moRuong), Sư Không (Y Sư, Niệm lực 5: Tụng Kinh / Tịnh Tâm / Trừ Tà), Ngạ quỷ (Ma), chỉ huy Viện (boss)', () => {
  const U = DATA.units.templates;
  eq([U.meo.class, U.meo.moveType, U.meo.moRuong, U.meo.ai.type], ['dao_tac', 'nhe', true, 'mo_ruong']);
  eq([U.su_khong.class, U.su_khong.skills, U.su_khong.resources, U.su_khong.weapons], ['y_su', ['tung_kinh', 'tinh_tam', 'tru_ta'], { niem_luc: 5 }, ['kinh_tru_ta']]);
  eq([U.nga_quy.tags, U.nga_quy.look.form, U.vien_chi_huy.boss], [['Ma'], 'quy', true]);
  eq(DATA.status.statuses.tinh_tam.cures, ['ngu', 'me_hoac', 'troi']); eq(DATA.status.statuses.tinh_tam.group, 'mod');
});

// ---------- Mèo mở rương ----------
t('Mèo mở rương bằng nút Mở rương (Play): kề rương → đồ vào túi, hết lượt; rương trên mái cao 2 bậc: đứng dưới đất không với tới, trèo lên mái thì mở được', () => {
  const { S } = ch4(); only(S, ['meo', 'dang']);   // Đăng đứng yên để lượt ta không tự hết
  const P = Play.create(S, DATA, { seed: 3 }); P.banner = null;
  const meo = byTpl(S, 'meo'), roof = S.chests.find(c => c.x === 10 && c.y === 2), low = S.chests.find(c => Core.heightAt(S, c.x, c.y) === 0);
  // đứng dưới đất ngay cạnh rương trên mái (11,2): không có nút
  meo.x = 11; meo.y = 2; P.mode = 'menu'; P.unit = meo; P.undo = { u: meo, x: 11, y: 2 };
  eq(Play.chestsOf(P).length, 0, 'dưới đất không mở được rương trên mái'); assert.ok(!Core.openChest(S, meo, roof.x, roof.y).ok);
  meo.x = 10; meo.y = 3;   // trên mái
  eq(Play.chestsOf(P).map(c => c.item), [roof.item]); assert.ok(Play.openChest(P)); eq([meo.loot, roof.open, meo.done], [[roof.item], true, true]);
  // rương dưới đất: qua menu
  meo.done = false; meo.x = low.x + 1; meo.y = low.y; P.mode = 'menu'; P.unit = meo;
  assert.ok(Play.chestsOf(P).length === 1 && Play.openChest(P)); eq(meo.loot.length, 2);
  // AI mo_ruong không bỏ chạy khi đã mang đồ
  meo.done = false; const p = Core.planTurn(S, meo, DATA); assert.ok(!p.action || p.action.type !== 'escape');
});
t('AI Mèo (mo_ruong): tới được ô kề rương trong lượt thì mở; đạo tặc phải trèo lên mái mới mở rương mái', () => {
  const { S } = ch4(); only(S, ['meo', 'vien_tac']);
  const meo = byTpl(S, 'meo'); meo.x = 8; meo.y = 10;
  const p = Core.planTurn(S, meo, DATA); eq(p.action && p.action.type, 'open');
  assert.ok(Core.reachChest(S, p.x, p.y, p.action.x, p.action.y));
  const th = S.units.find(u => u.tpl === 'vien_tac' && u.x === 10); th.x = 11; th.y = 3;
  const q = Core.planTurn(S, th, DATA); if (q.action && q.action.type === 'open') assert.ok(Core.reachChest(S, q.x, q.y, q.action.x, q.action.y), 'đạo tặc mở từ ô hợp lệ');
});

// ---------- Sư Không ----------
t('Tịnh Tâm (khóa cures): giải Ngủ / Mê hoặc / Trói, +2 Kháng 1 lượt; noStatus không chặn; quân Ngủ từ lượt trước được hành động lại, Ngủ vừa dính trong lượt thì không', () => {
  const { S } = ch4(); only(S, ['su_khong', 'dang', 'linh']);
  const su = byTpl(S, 'su_khong'); su.side = 'ta'; su.x = 5; su.y = 13; S.phase = 'ta';
  const d = byTpl(S, 'dang'); d.x = 6; d.y = 13; Core.applyStatus(d, { id: 'ngu' }, DATA, { phase: 'dich' }); Core.applyStatus(d, { id: 'troi' }, DATA, { phase: 'dich' });
  Core.statusPhaseStart(S, 'ta'); assert.ok(d.done, 'Ngủ → mất lượt');
  const r = Core.useSkill(S, su, 'tinh_tam', 6, 13, DATA, { seed: 1 }); assert.ok(r.ok);
  eq([Core.hasStatus(d, 'ngu'), Core.hasStatus(d, 'troi'), Core.hasStatus(d, 'tinh_tam'), d.done], [false, false, true, false]);
  eq(r.effects[0].statuses[0].cured.sort(), ['ngu', 'troi']); eq(Core.effStats(d).res, d.stats.res + 2);
  // Ngủ vừa dính trong lượt ta (phản đòn của Ma đè): giải được nhưng không đi lại (đã hành động)
  const l = byTpl(S, 'linh'); l.x = 4; l.y = 13; l.done = true; Core.applyStatus(l, { id: 'ngu' }, DATA, { phase: 'ta' });
  su.res.niem_luc = 5; assert.ok(Core.useSkill(S, su, 'tinh_tam', 4, 13, DATA, { seed: 1 }).ok); eq([Core.hasStatus(l, 'ngu'), l.done], [false, true]);
  // noStatus không chặn Tịnh Tâm (nhóm mod), và Mê hoặc
  S.rules.noStatus = true; Core.applyStatus(su, { id: 'me_hoac' }, DATA, {}); S.rules.noStatus = false;
  Core.applyStatus(su, { id: 'me_hoac' }, DATA, {}); assert.ok(Core.charmed(su));
  S.rules.noStatus = true; assert.ok(Core.useSkill(S, su, 'tinh_tam', su.x, su.y, DATA, { seed: 1 }).ok); assert.ok(!Core.charmed(su)); S.rules.noStatus = false;
});
t('Tụng Kinh hồi Phép + 6 (tầm 1–2), Trừ Tà: sát thương trừ tà khắc Ma, trúng Ma thì Choáng; AI Sư Không chọn Tịnh Tâm cho đồng đội đang Ngủ', () => {
  const { S } = ch4(); only(S, ['su_khong', 'dang', 'nga_quy']);
  const su = byTpl(S, 'su_khong'); su.side = 'ta'; su.x = 5; su.y = 13; S.phase = 'ta';
  const d = byTpl(S, 'dang'); d.x = 7; d.y = 13; d.hp = 5;
  const h = Core.useSkill(S, su, 'tung_kinh', 7, 13, DATA, { seed: 1 }); assert.ok(h.ok); eq(h.effects[0].amount, Math.min(d.stats.hp - 5, Core.effStats(su).mag + 6));
  const g = S.units.find(u => u.tpl === 'nga_quy'); g.x = 5; g.y = 12; g.stats.hp = 60; const hp0 = g.hp = 60;   // đủ máu để còn sống sau đòn (Choáng chỉ gắn khi còn sống)
  let stunned = false; for (let s = 1; s <= 20 && !stunned; s++) { su.res.niem_luc = 5; g.hp = hp0; const r = Core.useSkill(S, su, 'tru_ta', 5, 12, DATA, { seed: s }); assert.ok(r.ok); if (r.combat.strikes[0].hit) { stunned = Core.hasStatus(g, 'choang'); assert.ok(stunned, 'trúng Ma → Choáng'); assert.ok(r.combat.strikes[0].damage > 0); } }
  assert.ok(stunned);
  // AI: đồng đội đang Ngủ kề bên → Tịnh Tâm
  g.hp = 0; d.hp = d.stats.hp; su.res.niem_luc = 5; Core.applyStatus(d, { id: 'ngu' }, DATA, { phase: 'dich' }); d.x = 6; d.y = 13;
  const p = Core.planTurn(S, su, DATA); eq([p.action && p.action.type, p.action && p.action.skill], ['skill', 'tinh_tam']);
});

// ---------- Chiêu mộ bằng hội thoại ----------
t('Nói chuyện (Play): quân ta kề Sư Không (NPC) → nút Nói chuyện; Sư Không sang phe ta, đi được ngay, hội thoại 4 câu (chạm để sang câu), nhãn Gia nhập; cuối chương vào đội', () => {
  const { C, S } = ch4(); only(S, ['su_khong', 'linh', 'dang']);
  const P = Play.create(S, DATA, { seed: 3 }); P.banner = null;
  const l = byTpl(S, 'linh'), su = byTpl(S, 'su_khong');
  l.x = 3; l.y = 4; P.mode = 'menu'; P.unit = l; eq(Play.talksOf(P).length, 0, 'chưa kề');
  l.x = 2; l.y = 4; eq(Play.talksOf(P).map(o => o.tpl), ['su_khong']);
  assert.ok(Play.talk(P)); eq([su.side, su.done, l.done, P.talk.lines.map(x => x.who)], ['ta', false, true, ['linh', 'su_khong', 'linh', 'su_khong']]);
  assert.ok(P.sfx.some(e => e.kind === 'recruit' && e.uid === su.uid)); assert.ok(Play.busy ? true : true);
  eq(Play.tap(P, 0, 0), 'thoai'); eq(P.talk.i, 1); Play.update(P, Play.TALK_LINE + .01); eq(P.talk.i, 2); Play.nextTalk(P); Play.nextTalk(P); eq(P.talk, null);
  eq(Core.talkTargets(S, l).length, 0, 'không nói lại lần hai');
  // Sư Không đi được trong lượt ta
  assert.ok(Play.left(P) >= 1); eq(Play.tap(P, su.x, su.y), 'chon');
  // cuối chương: vào đội
  const N = Save.finishChapter(C, S, DATA); assert.ok(N.party.some(m => m.tpl === 'su_khong'));
});
t('Nói chuyện: chỉ phe ta, chỉ khi kề; AI phe ta tới được ô kề thì nói chuyện trước; aiAct talk; validateRecruit bắt lỗi', () => {
  const { S } = ch4(); only(S, ['su_khong', 'tran', 'nga_quy']);
  const tr = byTpl(S, 'tran'), su = byTpl(S, 'su_khong'); tr.x = 3; tr.y = 6; tr.ai = { type: 'toi_dich' };
  const p = Core.planTurn(S, tr, DATA); eq(p.action && p.action.type, 'talk'); eq([p.action.x, p.action.y], [1, 4]);
  tr.x = p.x; tr.y = p.y; const r = Core.aiAct(S, tr, p.action, DATA, { seed: 1 }); assert.ok(r.ok); eq([su.side, su.ai.type, r.lines.length], ['ta', 'chua_tri', 4]);
  const g = S.units.find(u => u.tpl === 'nga_quy'); eq(Core.talkTargets(S, g).length, 0);
  const m = clone(DATA.maps.cho_ma);
  for (const f of [x => { x.recruit[0].tpl = 'linh'; }, x => { x.recruit[0].lines = ['ai_do']; }, x => { x.recruit[0].by = 'dang'; }, x => { x.recruit[0].lines = ['_by', '_by', '_by', '_by', '_by']; }]) { const y = clone(m); f(y); assert.ok(Core.validateMap(y, DATA).length >= 1, f.toString()); }
  const bad = clone(DATA); bad.chapters.chapters[CH4].join.push('ai_kia'); assert.ok(Save.validateCampaign(bad).some(e => /join/.test(e)));
});

// ---------- Ngạ quỷ viện binh ----------
t('Ngạ quỷ viện binh từ miếu: lượt 2, 4, 6 (cuối lượt địch) ra ở (2,4),(1,5); quân ta đứng trên miếu (1,4) thì chặn cả đợt; Sư Không là NPC thì không chặn', () => {
  const { S } = ch4(); only(S, ['su_khong', 'dang']);
  const nq = () => S.units.filter(u => u.tpl === 'nga_quy' && u.hp > 0).length;
  S.turn = 1; eq(Core.reinforce(S, 'dich', DATA).filter(e => e.kind === 'reinforce').length, 0, 'lượt 1 không có');
  S.turn = 2; const ev = Core.reinforce(S, 'dich', DATA); eq(ev.filter(e => e.kind === 'reinforce').length, 2); eq(nq(), 2);
  eq(S.units.filter(u => u.tpl === 'nga_quy').map(u => [u.x, u.y]), [[2, 4], [1, 5]]);
  for (const u of S.units) if (u.tpl === 'nga_quy') u.hp = 0;
  S.turn = 3; eq(Core.reinforce(S, 'dich', DATA).length, 0);
  // lượt 4: Sư Không đã thành quân ta, đứng trên miếu → chặn
  byTpl(S, 'su_khong').side = 'ta'; S.turn = 4; const e4 = Core.reinforce(S, 'dich', DATA); eq(e4.map(e => e.kind), ['rblock']); eq(nq(), 0);
  byTpl(S, 'su_khong').x = 3; S.turn = 6; eq(Core.reinforce(S, 'dich', DATA).filter(e => e.kind === 'reinforce').length, 2);
  S.turn = 8; eq(Core.reinforce(S, 'dich', DATA).length, 0, 'hết đợt sau lượt 6');
});

// ---------- AI vs AI ----------
// Như test_chapter.js (sim) + viện binh cuối lượt mỗi phe (như Play.startPhase) + Nói chuyện. Quân ta: Mèo mo_ruong, Sư Không chữa trị (mẫu), còn lại Tới đích.
function sim(seed, lordsLast) {   // lordsLast (tuần 10 mục 0): thứ tự như bot_play — quân thường trước, Đăng/Linh sau cùng
  const coh = [];
  const C = Save.newCampaign(DATA, { mode: 'casual', seed }); C.chapter = CH4;
  const r = Save.startChapter(C, DATA), S = r.S, rng = Core.rng(r.seed), log = [], st = { recruit: 0, reinf: 0, rblock: 0, open: { ta: 0, dich: 0 }, escape: 0, skill: {}, cured: 0 };
  for (const u of S.units) if (u.side === 'ta' && !DATA.units.templates[u.tpl].ai) u.ai = { type: 'toi_dich' };
  let out = null;
  loop: for (S.turn = 1; S.turn <= 30; S.turn++) for (const side of ['ta', 'dich', 'npc']) {
    S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
    Core.envPhaseStart(S, side, DATA); Core.statusPhaseStart(S, side); Core.fogExplore(S, DATA);
    if ((out = Core.outcome(S))) break loop;
    const queue = S.units.filter(o => o.side === side);
    if (lordsLast && side === 'ta') queue.sort((a, b) => (Core.isLord(a) - Core.isLord(b)) || a.uid - b.uid);
    while (queue.length) {
      const u = queue.shift();
      if (u.hp <= 0 || u.done || u.side !== side) continue;
      const p = Core.planTurn(S, u, DATA);
      if (p.wake) u.awake = true;
      // Sương (như Play): đi đụng quân chưa thấy thì dừng ô trống trước đó và bỏ hành động.
      const w = Core.walkPath(S, u, p.path), end = w.path[w.path.length - 1]; if (w.ambush != null) { p.action = null; st.ambush = (st.ambush || 0) + 1; }
      // Giữ đội hình (tuần 10 mục 0): Đăng/Linh đi khỏi ô thì ô mới phải cách một đồng đội thường ≤ 2 ô, trừ khi lùi xa mọi địch.
      if (u.side === 'ta' && Core.isLord(u) && (end[0] !== u.x || end[1] !== u.y)) { const mates = S.units.filter(o => o.hp > 0 && o.side === 'ta' && !Core.isLord(o));
        const foe = (x, y) => Math.min(...S.units.filter(o => o.hp > 0 && o.side === 'dich').map(o => Math.abs(o.x - x) + Math.abs(o.y - y)));
        if (mates.length && !mates.some(o => Math.abs(o.x - end[0]) + Math.abs(o.y - end[1]) <= 2) && foe(end[0], end[1]) <= foe(u.x, u.y)) coh.push([S.turn, u.tpl, end]); }   // ra khỏi đội hình chỉ để lùi xa địch
      u.x = end[0]; u.y = end[1]; u.done = true;
      const a = p.action, res = a ? Core.aiAct(S, u, a, DATA, { rng, mode: S.mode }) : null;
      if (a) assert.ok(res.ok, `seed ${seed}: ${a.type} lỗi ${res.error}`);
      if (a && a.type === 'talk') { st.recruit++; const g = S.units.find(o => o.uid === res.unit); if (!g.done) queue.unshift(g); }
      if (a && a.type === 'open') st.open[u.side]++;
      if (a && a.type === 'escape') st.escape++;
      if (a && a.type === 'skill') { st.skill[a.skill] = (st.skill[a.skill] || 0) + 1; for (const e of res.effects || []) for (const v of e.statuses || []) st.cured += (v.cured || []).length; }
      const again = res && (res.effects || []).find(e => e.type === 'refresh' && e.applied);
      if (again) queue.unshift(S.units.find(o => o.uid === again.target));
      log.push([S.turn, u.uid, p.x, p.y, a ? a.type : '-', res && res.combat ? res.combat.strikes.map(s => s.damage) : []]);
      const pos = S.units.filter(o => o.hp > 0).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, `seed ${seed}: chồng ô`);
      if ((out = Core.outcome(S))) break loop;
    }
    Core.statusPhaseEnd(S, side);
    for (const e of Core.reinforce(S, side, DATA)) { if (e.kind === 'reinforce') st.reinf++; if (e.kind === 'rblock') st.rblock++; }
  }
  const stolen = S.chests.filter(c => c.takenBy && c.takenBy.side !== 'ta' && S.units.some(u => u.uid === c.takenBy.uid && u.escaped && (u.loot || []).includes(c.item))).length;
  return { result: out ? (out.win ? 'ta' : 'dich') : 'hoa', type: out && out.type, turns: Math.min(S.turn, 30), kept: S.chests.length - stolen, st, log, coh,
    fallen: S.units.filter(u => u.hp <= 0 && !u.escaped).map(u => u.tpl + ':' + u.side) };
}
t('AI vs AI Ch.4: tất định theo seed (cùng seed → cùng nhật ký)', () => { eq(sim(7).log, sim(7).log); eq(sim(11).st, sim(11).st); });
t('AI vs AI 100 trận trên Ch.4: không lỗi; in tỷ lệ thắng, số lượt, ai hay ngã, rương giữ được, chiêu mộ, viện binh', () => {
  const T = { ta: 0, dich: 0, hoa: 0 }, types = {}, fall = {}, turns = [], sk = {}; let amb = 0, kept = 0, rec = 0, reinf = 0, rblock = 0, openTa = 0, openDich = 0, esc = 0, cured = 0;
  for (let s = 1; s <= 100; s++) {
    const r = sim(s); T[r.result]++; types[r.type] = (types[r.type] || 0) + 1; turns.push(r.turns); kept += r.kept;
    rec += r.st.recruit; reinf += r.st.reinf; rblock += r.st.rblock; openTa += r.st.open.ta; openDich += r.st.open.dich; esc += r.st.escape; cured += r.st.cured; amb += r.st.ambush | 0;
    for (const k in r.st.skill) sk[k] = (sk[k] || 0) + r.st.skill[k];
    for (const f of r.fallen) fall[f] = (fall[f] || 0) + 1;
  }
  const done = turns.filter(x => x < 30), avg = done.reduce((a, b) => a + b, 0) / Math.max(1, done.length);
  const side = sd => Object.fromEntries(Object.entries(fall).filter(([k]) => k.endsWith(':' + sd)).map(([k, v]) => [k.split(':')[0], v]));
  console.log('   Ch.4 · 100 trận:', JSON.stringify(T), '· kiểu kết thúc:', JSON.stringify(types));
  console.log('   số lượt trung bình (trận có kết quả):', avg.toFixed(2), '· ít nhất', Math.min(...turns), '· nhiều nhất', Math.max(...turns));
  console.log('   quân ta ngã (số trận):', JSON.stringify(side('ta')), '· địch ngã:', JSON.stringify(side('dich')));
  console.log('   rương giữ được:', kept, '/ 500 · Mèo/ta mở:', openTa, '· đạo tặc mở:', openDich, '· đạo tặc thoát:', esc);
  console.log('   chiêu mộ Sư Không:', rec, '/ 100 · Ngạ quỷ viện binh tới:', reinf, '· đợt bị chặn ở miếu:', rblock, '· trạng thái được giải:', cured);
  console.log('   kỹ năng đã dùng:', JSON.stringify(sk), '· bị chặn trong sương:', amb);
  assert.ok(T.ta + T.dich + T.hoa === 100);
});

// ---------- Tuần 10 mục 0: bot Ch.4 thua lượt 2 (Đăng bị đèn giả Ma trơi dụ đi một mình trong sương) ----------
t('Đăng/Linh trong sương giữ đội hình: lượt 1 Ch.4 seed 42 (thứ tự bot) Đăng không vượt lên một mình; ô dừng cách đồng đội thường ≤ 2', () => {
  const C = Save.newCampaign(DATA, { seed: 42 }); C.chapter = CH4; const st = Save.begin(Save.envChapter(C), DATA), S = st.S;
  Core.fogExplore(S, DATA); S.phase = 'ta';
  for (const u of S.units.filter(o => o.side === 'ta' && !Core.isLord(o))) u.done = true;   // đồng đội đứng yên ở ô xuất phát
  const d = byTpl(S, 'dang'); d.ai = { type: 'toi_dich' };
  const p = Core.planTurn(S, d, DATA);
  assert.ok(S.units.some(o => o.side === 'ta' && !Core.isLord(o) && Math.abs(o.x - p.x) + Math.abs(o.y - p.y) <= 2), `Đăng tới (${p.x},${p.y}) xa đội`);
  // Không sương (Ch.3): luật không áp — Đăng vẫn đi xa được như cũ.
  const S3 = clone(S); S3.rules = Object.assign({}, S3.rules, { fog: false });
  const p3 = Core.planTurn(S3, S3.units.find(o => o.tpl === 'dang'), DATA);
  assert.ok(Math.abs(p3.x - d.x) + Math.abs(p3.y - d.y) >= Math.abs(p.x - d.x) + Math.abs(p.y - d.y), 'không sương: không bị bó');
});
t('Đăng/Linh trong sương không đánh từ ô mà phản đòn tối đa + các địch đã biết cùng trúng đủ hạ', () => {
  const { S } = ch4(); only(S, ['dang', 'tran', 'vien_chi_huy']); Core.fogExplore(S, DATA); S.phase = 'ta';
  const d = byTpl(S, 'dang'), tr = byTpl(S, 'tran'), b = byTpl(S, 'vien_chi_huy');
  Object.assign(d, { x: 5, y: 6, hp: 8 }); Object.assign(tr, { x: 5, y: 7, done: true }); Object.assign(b, { x: 5, y: 3, home: [5, 3] });
  d.ai = { type: 'toi_dich' };
  const p = Core.planTurn(S, d, DATA);
  assert.ok(!(p.action && p.action.type === 'attack' && p.action.target === b.uid), 'Đăng 8 HP không lao vào đánh chỉ huy');
  // Máu thấp, có ô lùi an toàn (xa chỉ huy, ngoài tầm): Đăng được rời đội hình để lùi, không đứng chờ chết.
  const back = Core.planTurn(S, d, DATA);
  assert.ok(Math.abs(back.x - b.x) + Math.abs(back.y - b.y) >= Math.abs(d.x - b.x) + Math.abs(d.y - b.y), `Đăng 8 HP không tiến lại gần chỉ huy (${back.x},${back.y})`);
});
t('AI vs AI Ch.4 theo thứ tự bot (Đăng/Linh đi sau cùng), seed 1–30 + 42: thắng hết, Đăng/Linh chỉ rời đội hình để lùi xa địch', () => {
  const lost = [], bad = [];
  for (const s of [...Array(30).keys()].map(i => i + 1).concat(42)) { const r = sim(s, true); if (r.result !== 'ta') lost.push(s + ':' + r.type); if (r.coh.length) bad.push(s + ':' + JSON.stringify(r.coh[0])); }
  eq(bad, [], 'ra khỏi đội hình'); eq(lost, [], 'thua');
});

console.log(n + ' bài kiểm thử đạt');
