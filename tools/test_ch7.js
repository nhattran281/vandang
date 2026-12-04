// Kiểm thử tuần 10 mục 2 (Ch.7 "Đêm Rằm Tháng Bảy", map D dùng lại ban đêm) không cần trình duyệt: node tools/test_ch7.js
// Dữ liệu Ch.7 (chapters.json ghi đè địa hình: 3 miếu = 3 cổng âm, tối hoàn toàn, bảng màu đêm rằm, ánh tím cổng âm, i18n) ·
// viện binh mỗi lượt từ 3 miếu + chặn miếu · Đầu bay (Ma, Bay, hút máu, đi xuyên) · pháp sư Viện tầm xa · Linh bị giữ (NPC held) →
// giải cứu (thắng 'rescue') trong 12 lượt · Đăng ngã vẫn thua · sửa 'rout' chờ hết viện binh · AI phe ta chặn miếu + đuổi đạo tặc ·
// kết chương ghi mốc, còn tiếp Ch.8 · lưu tạm · tất định theo seed · AI vs AI 100 trận Ch.7.
// Giới hạn cứng: mỗi trận ≤ 30 lượt (thua quá 12 lượt trước đó); cả file tự dừng sau 330 s.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_ch7: quá 330 s, dừng'); process.exit(2); }, 330000).unref();
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, I18N, Txt } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-moc.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save, I18N, Txt })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), icons: rd('data/icons.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const CH7 = Save.chapters(DATA).findIndex(c => c.id === 'ch7');
const ch7 = (seed, mode, C0) => { const C = C0 || Save.newCampaign(DATA, { mode: mode || 'casual', seed: seed || 7 }); C.chapter = CH7; const r = Save.startChapter(C, DATA); return { C, S: r.S, seed: r.seed }; };
const byTpl = (S, id) => S.units.find(u => u.tpl === id);
const only = (S, keep) => { S.units = S.units.filter(u => keep.includes(u.tpl)); return S; };
const at = (u, x, y) => { u.x = x; u.y = y; return u; };
const GATES = [[1, 4], [9, 1], [11, 6]];

// ---------- Dữ liệu ----------
t('Ch.7 trong chapters.json: map D dùng lại (3 miếu, tối hoàn toàn, bảng màu đêm rằm, ánh tím cổng âm), thắng = giải cứu Linh, thua quá 12 lượt, còn tiếp Ch.8; mọi chương hợp lệ; i18n đủ', () => {
  eq(Save.validateCampaign(DATA), []); eq(Core.validateAi(DATA), []); eq(Core.validateStatus(DATA), []); eq(Core.validateUnits(DATA), []);
  const c = Save.chapters(DATA)[CH7];
  eq([CH7, c.id, c.map, c.biome, c.rules.fog, c.rules.deadZone, c.win, c.lose, c.story, DATA.chapters.more], [6, 'ch7', 'cho_ma', 'ram_thang_bay', 'toi', false, { type: 'rescue', tpl: 'linh', textKey: 'ch7_cuu' }, { type: 'turns', turns: 12 }, ['linh_duoc_cuu'], undefined]);
  eq(c.recruit, [{ tpl: 'linh', rescue: true, lines: ['_by', 'linh', '_by', 'linh'] }]);
  eq(c.lights.map(l => [l.x, l.y, l.kind]), GATES.map(g => [g[0], g[1], 'am']));
  for (const k of ['ch.ch7.title', 'goal.custom.ch7_cuu', 'goal.win.rescue', 'outcome.win.rescue', 'btn.rescue', 'status.rescue', 'info.held', 'info.drain', 'info.xuyen', 'class.dau_bay', 'weapon.rang_ma', 'weapon.lua_xa', 'unit.dau_bay.name', 'unit.vien_phap_xa.name'])
    for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L][k], L + ' ' + k);
  for (const L of ['vi', 'en']) { for (const k of ['intro', 'outro']) c[k].forEach((_, i) => { const s = DATA.i18n[L][`ch.ch7.${k}.${i}`]; assert.ok(s && s.length <= 140, `${L} ${k} ${i}`); }); for (let i = 0; i < 4; i++) assert.ok(DATA.i18n[L]['talk.linh.' + i].length <= 140); }
  // nối từ kết Ch.6: Vô Minh bắt Linh, Sơn Nhạn chỉ đường tới chợ ma đêm rằm
  assert.ok(Save.chapters(DATA)[5].story.includes('linh_bi_bat')); eq(c.intro[1].who, 'son_nhan');
  // map D gốc không đổi (Ch.4 vẫn như cũ): chỉ 1 miếu, sương thường
  eq([DATA.maps.cho_ma.terrain.join('').split('P').length - 1, DATA.maps.cho_ma.rules.fog, DATA.maps.cho_ma.biome], [1, true, 'cho_ma']);
  I18N.setLang('en'); eq(Txt.goal(Core.normalizeGoal({ type: 'rescue' })).win, 'Rescue Ember'); I18N.setLang('vi');
});
t('map Ch.7: 3 miếu = 3 cổng âm, Linh bị giữ (NPC) ở quảng trường Bắc có 2 lính canh, 8 quân ta (không có Linh), 2 đạo tặc, 4 rương, tối hoàn toàn', () => {
  const { S } = ch7();
  eq([S.w, S.h, S.biome, S.rules.fog, GATES.map(([x, y]) => Core.tile(S, x, y).c).join('')], [12, 16, 'ram_thang_bay', 'toi', 'PPP']);
  const l = byTpl(S, 'linh'); eq([l.side, l.held, l.x, l.y, Core.isHeld(l)], ['npc', true, 6, 1, true]);
  eq(S.units.filter(u => u.side === 'ta').map(u => u.tpl).sort(), ['cuoi', 'dang', 'hung_no', 'lam_thuy', 'meo', 'son_nhan', 'su_khong', 'tran']);
  eq(S.units.filter(u => u.side === 'dich').map(u => u.tpl).sort(), ['dau_bay', 'dau_bay', 'nga_quy', 'nga_quy', 'nga_quy', 'vien_giao', 'vien_kiem', 'vien_phap_xa', 'vien_phap_xa', 'vien_tac', 'vien_tac']);
  const guards = S.units.filter(u => u.side === 'dich' && Math.abs(u.x - 6) + Math.abs(u.y - 1) === 1); eq(guards.map(u => u.tpl).sort(), ['vien_giao', 'vien_kiem']);
  eq(S.chests.map(c => c.item || c.money), ['an_den', 'phach_tre', 300, 'duoc']);
  eq(S.lights.map(q => [q.x, q.y, q.kind]), GATES.map(g => [g[0], g[1], 'am']));
  // tối hoàn toàn: tầm nhìn 1 ô; Đăng mang đèn lồng soi 2 ô
  eq(Core.fogCfg(S, DATA).vision, 1); const d = byTpl(S, 'dang'); assert.ok(Core.litAt(S, d.x, d.y - 2));
  // đường lên quảng trường: Đăng tới ô kề Linh được (phố chợ chính)
  const E = clone(S); only(E, ['dang']); const R = Core.reachable(E, at(byTpl(E, 'dang'), 5, 13), DATA, { mov: 99 });
  for (const [x, y] of [[7, 1], [6, 0], [6, 2], [5, 1]]) assert.ok(R.cost.get(y * 12 + x) <= 18, `địa hình: tới (${x},${y}) trong 3 lượt`);
  for (const [x, y] of GATES) assert.ok(R.cost.get(y * 12 + x) <= 16, `tới cổng (${x},${y})`);
});
t('Linh vào chương với bản ghi đội hình (đã thăng Đèn Thiêng ở Ch.5): cấp, class, túi đồ của chiến dịch', () => {
  const C = Save.newCampaign(DATA, { seed: 7 }); const l0 = Save.startChapter(C, DATA).S; void l0;
  const m = { tpl: 'linh', lv: 4, exp: 10, stats: { hp: 22, str: 1, mag: 9, skl: 7, spd: 8, lck: 9, def: 3, res: 8, con: 4, mov: 6 }, ranks: { lua_den: 'D' }, wexp: { lua_den: 31 }, inventory: [{ id: 'lua_den' }], slot: 0, status: 'ok', items: [], cls: 'den_thieng', tier: 2 };
  C.party.push(m);
  const { S } = ch7(7, 'casual', C), l = byTpl(S, 'linh');
  eq([l.side, l.held, l.lv, l.cls, l.tier, l.stats.mag, l.hp], ['npc', true, 4, 'den_thieng', 2, 9, 22]);
});
t('quân mới: Đầu bay (Ma + Bay, hút máu 50%, đi xuyên, nhanh, giòn), pháp sư Viện tầm xa (lửa tầm 2–3, không đuốc, +2 tầm nhìn trong bóng tối)', () => {
  const U = DATA.units.templates;
  eq([U.dau_bay.tags, U.dau_bay.moveType, U.dau_bay.traits, U.dau_bay.look.form], [['Ma', 'Bay'], 'bay', [{ type: 'hut_mau', pct: 50 }, { type: 'xuyen' }], 'dau']);
  eq([U.vien_phap_xa.weapons, DATA.weapons.items.lua_xa.range, U.vien_phap_xa.vision, !!U.vien_phap_xa.look.torch, DATA.weapons.items.lua_xa.price], [['lua_xa'], [2, 3], 2, false, undefined]);
  const { S } = ch7(), b = byTpl(S, 'dau_bay');
  assert.ok(b.stats.spd >= 8 && b.stats.mov >= 6 && b.stats.def <= 2, 'Đầu bay nhanh, giòn');
  // khắc chế: nỏ (Bay) và Trừ tà (Ma)
  const hn = byTpl(S, 'hung_no'), fc = Core.forecast(hn, b, { distance: 2 }); assert.ok(fc.attacker.effective || fc.attacker.dmg > Core.forecast(hn, byTpl(S, 'vien_tac'), { distance: 2 }).attacker.dmg);
});

// ---------- Đầu bay ----------
t('Đầu bay đi xuyên: quân ta chặn ngõ hẹp không cản được (vẫn không dừng ở ô có quân); quân bay thường thì bị chặn', () => {
  const { S } = ch7(); only(S, ['dau_bay', 'tran', 'dang']); const b = S.units.find(u => u.tpl === 'dau_bay');
  // ngõ phía Tây (cột 3) giữa hai dãy nhà hàng 7: chặn ở (3,7)
  at(b, 3, 9); at(byTpl(S, 'tran'), 3, 7); at(byTpl(S, 'dang'), 0, 15);
  const R = Core.reachable(S, b, DATA, { mov: 3 }); assert.ok(R.cost.has(6 * 12 + 3) && R.stops.includes(6 * 12 + 3), 'bay qua ô Trấn tới (3,6)'); assert.ok(!R.stops.includes(7 * 12 + 3), 'không dừng ở ô Trấn');
  const plain = Object.assign({}, b, { traits: [] }); const R2 = Core.reachable(S, plain, DATA, { mov: 3 }); assert.ok(!R2.cost.has(6 * 12 + 3), 'không có xuyen: bị chặn');
  assert.ok(!Core.tile(S, 4, 8) || Core.moveCost(S, 4, 8, 'bay', DATA) === null, 'không qua vách');
});
t('Đầu bay hút máu: trúng thì hồi 50% sát thương (làm tròn xuống, không quá HP tối đa); nhật ký đòn ghi drain / srcHp; phát lại thanh HP đúng', () => {
  const { S } = ch7(); only(S, ['dau_bay', 'cuoi', 'dang']); const b = S.units.find(u => u.tpl === 'dau_bay');
  at(b, 5, 5); at(byTpl(S, 'cuoi'), 5, 6); b.hp = 5;
  let res = null;
  for (let seed = 1; seed < 80 && !res; seed++) {
    const U = Save.unpackBattle(Save.packBattle(S)), b2 = U.units.find(u => u.tpl === 'dau_bay'), c2 = byTpl(U, 'cuoi');
    const r = Core.fight(b2, c2, { seed, data: DATA, S: U, distance: 1, phase: 'dich' });
    if (r.strikes.some(q => q.from === b2.uid && q.hit && q.damage > 0)) res = { r, b2, c2 };
  }
  assert.ok(res, 'có đòn trúng');
  const q = res.r.strikes.find(x => x.from === res.b2.uid && x.hit && x.damage > 0);
  eq([q.drain, q.srcHp], [Math.min(res.b2.stats.hp - 5, Math.floor(q.damage / 2)), 5 + Math.min(res.b2.stats.hp - 5, Math.floor(q.damage / 2))]);
  assert.ok(res.b2.hp <= res.b2.stats.hp);
  // phát lại: HP của Đầu bay sau đòn = srcHp
  const P = Play.create(S, DATA, { seed: 3 }); P.battle = { a: res.b2, d: res.c2, res: res.r, hp0: { [res.b2.uid]: 5, [res.c2.uid]: res.c2.stats.hp }, t: 99, dur: 100 };
  const v = Play.battleView(P), last = res.r.strikes.filter(x => x.to === res.b2.uid || (x.from === res.b2.uid && x.drain)).pop();
  eq(v.hp[res.b2.uid], last.to === res.b2.uid ? last.targetHp : last.srcHp);
  // đầy máu thì không hút
  for (let seed = 1; seed < 30; seed++) { const U = Save.unpackBattle(Save.packBattle(S)), b3 = U.units.find(u => u.tpl === 'dau_bay'); b3.hp = b3.stats.hp;
    const r = Core.fight(b3, byTpl(U, 'cuoi'), { seed, data: DATA, S: U, distance: 1 }); assert.ok(!r.strikes.some(x => x.from === b3.uid && x.drain && b3.hp > b3.stats.hp), 'không vượt HP tối đa');
    const first = r.strikes[0]; if (first && first.from === b3.uid) assert.ok(!first.drain, 'đòn đầu khi đầy máu không hút'); }
});
// ---------- Viện binh 3 miếu + chặn miếu ----------
t('viện binh: cuối lượt địch 1 mỗi miếu ra 1 Ngạ quỷ; quân ta đứng trên miếu chặn đúng cổng đó; cổng Bắc thêm Đầu bay mỗi 4 lượt; báo trước ô tím', () => {
  const { S } = ch7(); only(S, ['dang', 'tran', 'linh']); at(byTpl(S, 'dang'), 5, 13);
  eq(Core.reinforceDue(S).map(d => d.tiles.map(t => t.slice(0, 2))), [[[1, 5]], [[8, 1]], [[11, 7]]]);
  at(byTpl(S, 'tran'), 9, 1);   // chặn cổng Bắc
  const ev = Core.reinforce(S, 'dich', DATA);
  eq(S.units.filter(u => u.tpl === 'nga_quy').map(u => [u.x, u.y]), [[1, 5], [11, 7]]); assert.ok(ev.some(e => e.kind === 'rblock' && e.uid === byTpl(S, 'tran').uid));
  S.turn = 4; at(byTpl(S, 'tran'), 0, 15);
  Core.reinforce(S, 'dich', DATA); eq(S.units.filter(u => u.tpl === 'dau_bay').map(u => [u.x, u.y]), [[9, 0]]);
  // ô ra quân đang có quân → bỏ quân ở ô đó
  S.turn = 5; const before = S.units.filter(u => u.tpl === 'nga_quy').length; Core.reinforce(S, 'dich', DATA); eq([S.units.filter(u => u.tpl === 'nga_quy').length, Core.reinforceDue(S, 5).length], [before, 0], 'cả 3 ô ra quân còn Ngạ quỷ cũ → không ra thêm');
});
t('sửa rout: hạ hết địch nhưng còn viện binh sắp tới thì CHƯA thắng; viện binh không until = không bao giờ hết; hết đợt cuối thì thắng; Core.reinforcePending', () => {
  const S = { turn: 3, units: [{ uid: 1, tpl: 'dang', side: 'ta', hp: 10 }], goal: Core.normalizeGoal('rout'), reinforce: [{ turn: 2, every: 2, until: 6, at: [[0, 0]], units: ['nga_quy'] }] };
  eq([Core.reinforcePending(S, 'dich'), Core.outcome(S)], [true, null]);
  S.turn = 6; eq(Core.reinforcePending(S, 'dich'), true); S.reinforce[0].fired = [6]; eq([Core.reinforcePending(S, 'dich'), Core.outcome(S)], [false, { win: true, type: 'rout' }]);
  S.turn = 7; S.reinforce[0].fired = []; eq(Core.reinforcePending(S, 'dich'), false, 'quá until');
  S.reinforce = [{ turn: 1, every: 1, at: [[0, 0]], units: ['nga_quy'], block: [[1, 1]] }]; S.turn = 99; eq([Core.reinforcePending(S, 'dich'), Core.outcome(S)], [true, null]);
  S.reinforce = [{ turn: 3, at: [[0, 0]], units: ['nga_quy'] }]; S.turn = 3; eq(Core.reinforcePending(S, 'dich'), true); S.reinforce[0].fired = [3]; eq(Core.reinforcePending(S, 'dich'), false);
  S.reinforce = [{ turn: 3, at: [[0, 0]], units: ['nga_quy'], side: 'npc' }]; S.turn = 1; eq(Core.reinforcePending(S, 'dich'), false, 'viện binh NPC không tính');
});
t('AI phe ta chặn miếu: tới được ô miếu của cổng mở thì tới đứng; đang là người duy nhất chặn thì giữ ô (chỉ đánh từ ô đó); có người khác chặn thì không giữ', () => {
  const { S } = ch7(); only(S, ['dang', 'tran', 'hung_no', 'linh']); const tr = byTpl(S, 'tran'), hn = byTpl(S, 'hung_no');
  at(byTpl(S, 'dang'), 5, 14); at(tr, 11, 9); tr.ai = { type: 'toi_dich' }; at(hn, 0, 13); hn.ai = { type: 'toi_dich' };
  let p = Core.planTurn(S, tr, DATA); eq([p.x, p.y], [11, 6], 'Trấn tới cổng Đông');
  at(tr, 11, 6); p = Core.planTurn(S, tr, DATA); eq([p.x, p.y], [11, 6], 'giữ cổng Đông');
  // Ngạ quỷ vừa ra kề miếu: đánh từ ô miếu, không rời ô
  const g = Core.makeUnit('nga_quy', DATA, 'dich', 11, 7, 99); S.units.push(g);
  p = Core.planTurn(S, tr, DATA); eq([p.x, p.y, p.action && p.action.type, p.action && p.action.target], [11, 6, 'attack', 99]);
  // quân gần cổng mở nhất tiến về cổng (không tới được trong lượt)
  p = Core.planTurn(S, hn, DATA); assert.ok(p.y < 13 && Math.abs(p.x - 1) + Math.abs(p.y - 4) < Math.abs(0 - 1) + Math.abs(13 - 4), 'Hùng Nỏ tiến về cổng Tây');
  // Cuội đứng cổng Tây (một mình) → giữ; giải cứu được thì giải cứu trước (ưu tiên hơn chặn miếu)
  const k = Core.makeUnit('cuoi', DATA, 'ta', 1, 4, 98); k.ai = { type: 'toi_dich' }; S.units.push(k);
  const pk = Core.planTurn(S, k, DATA); eq([pk.x, pk.y], [1, 4], 'Cuội giữ cổng Tây');
  const k3 = Core.makeUnit('cuoi', DATA, 'ta', 9, 1, 96); k3.ai = { type: 'toi_dich' }; S.units.push(k3); eq(Core.planTurn(S, k3, DATA).action.type, 'talk', 'tới được Linh thì giải cứu trước');
  S.units = S.units.filter(u => u !== k3);
  // Đăng không chặn miếu
  const d = byTpl(S, 'dang'); at(d, 11, 8); S.units = S.units.filter(u => u !== tr); assert.ok(!(Core.planTurn(S, d, DATA).x === 11 && Core.planTurn(S, d, DATA).y === 6), 'Đăng không lên miếu');
});
t('AI phe ta đuổi đạo tặc: cùng đánh được thì ưu tiên đạo tặc (nhất là khi đang mang đồ); không đánh được mà đạo tặc ở gần thì tiến về nó', () => {
  const { S } = ch7(); only(S, ['dang', 'tran', 'linh']); const tr = byTpl(S, 'tran'); tr.ai = { type: 'toi_dich' }; at(byTpl(S, 'dang'), 5, 14);
  const g = Core.makeUnit('nga_quy', DATA, 'dich', 3, 12, 90), th = Core.makeUnit('vien_tac', DATA, 'dich', 5, 12, 91); S.units.push(g, th);
  at(tr, 4, 12); th.loot = ['an_den'];
  const p = Core.planTurn(S, tr, DATA); eq(p.action && p.action.target, 91, 'đánh đạo tặc mang đồ');
  // đuổi: đạo tặc ngoài tầm đánh nhưng trong 2 × Di chuyển
  S.units = S.units.filter(u => u !== g); at(th, 4, 2); th.loot = []; at(tr, 3, 11);
  const q = Core.planTurn(S, tr, DATA); assert.ok(Math.abs(q.x - 4) + Math.abs(q.y - 2) < Math.abs(3 - 4) + Math.abs(11 - 2), 'tiến về đạo tặc');
});

// ---------- Linh bị giữ, giải cứu ----------
t('Linh bị giữ: địch không nhắm (đánh / kỹ năng), không đe dọa, Linh không hành động; kỹ năng / vật phẩm phe ta cũng không dùng lên được', () => {
  const { S } = ch7(); const l = byTpl(S, 'linh'), gi = S.units.find(u => u.tpl === 'vien_giao');
  only(S, ['linh', 'vien_giao', 'dang', 'su_khong']); at(byTpl(S, 'dang'), 0, 15);
  const p = Core.planTurn(S, gi, DATA); assert.ok(!p.action || p.action.target !== l.uid, 'lính canh không đánh Linh');
  eq(Core.planTurn(S, l, DATA), { uid: l.uid, path: [[6, 1]], x: 6, y: 1, action: null, behavior: 'held', score: 0 });
  const sk = byTpl(S, 'su_khong'); at(sk, 6, 2); l.hp = 5;
  assert.ok(!Core.skillTargets(S, sk, 'tung_kinh', DATA).some(t => t.unit === l), 'không hồi máu được cho Linh đang bị giữ');
  const P = Play.create(S, DATA, { seed: 3 }); P.banner = null; P.unit = gi; eq(Play.targets(P).map(o => o.uid).includes(l.uid), false);
  // Đăng ngã vẫn thua dù Linh đang bị giữ; Linh bị giữ không tính là Linh trong đội
  eq(Core.outcome(S), null); byTpl(S, 'dang').hp = 0; eq(Core.outcome(S), { win: false, type: 'lord', uid: byTpl(S, 'dang').uid });
});
t('giải cứu: đứng kề → nút Giải cứu (Play) → Linh sang phe ta, hết bị giữ, hội thoại 4 câu, nhãn "Đã cứu!" → thắng rescue; AI phe ta tới được ô kề thì giải cứu', () => {
  const { S } = ch7(); only(S, ['dang', 'meo', 'linh']); const m = byTpl(S, 'meo'), l = byTpl(S, 'linh');
  at(byTpl(S, 'dang'), 5, 13);
  const P = Play.create(S, DATA, { seed: 3 }); P.banner = null; at(m, 7, 2); P.mode = 'menu'; P.unit = m; eq(Play.talksOf(P).length, 0, 'chưa kề');
  at(m, 7, 1); eq(Play.talksOf(P).map(o => o.tpl), ['linh']);
  assert.ok(Play.talk(P)); eq([l.side, l.held, l.recruited, P.talk.lines.map(x => x.key)], ['ta', undefined, 1, ['talk.linh.0', 'talk.linh.1', 'talk.linh.2', 'talk.linh.3']]);
  assert.ok(P.sfx.some(e => e.kind === 'rescue' && e.uid === l.uid));
  eq(Core.outcome(S), { win: true, type: 'rescue' });
  for (let i = 0; i < 4; i++) Play.nextTalk(P); Play.update(P, .1); assert.ok(P.over && P.over.win && P.over.type === 'rescue');
  // AI
  const r = ch7(); only(r.S, ['dang', 'tran', 'linh']); const tr = byTpl(r.S, 'tran'); at(tr, 6, 6); at(byTpl(r.S, 'dang'), 5, 14); tr.ai = { type: 'toi_dich' };
  const p = Core.planTurn(r.S, tr, DATA); eq(p.action && p.action.type, 'talk'); at(tr, p.x, p.y); assert.ok(Core.aiAct(r.S, tr, p.action, DATA, { seed: 1 }).ok); eq(Core.outcome(r.S).type, 'rescue');
});
t('12 lượt: sang lượt 13 chưa cứu được Linh thì thua (quá 12 lượt)', () => {
  const { S } = ch7(); S.turn = 12; eq(Core.outcome(S), null); S.turn = 13; eq(Core.outcome(S), { win: false, type: 'turns', limit: 12 });
  eq(Txt.outcome(Core.outcome(S), S), 'Quá 12 lượt');
});
t('kết chương: Linh về đội (bản ghi mới), rương giữ được, mốc linh_duoc_cuu, "còn tiếp" Ch.8; bản lưu chương hợp lệ', () => {
  const { C, S } = ch7(); const l = byTpl(S, 'linh'), m = byTpl(S, 'meo'); at(m, 7, 1);
  assert.ok(Core.talk(S, m, 6, 1, DATA).ok); eq(Core.outcome(S).type, 'rescue');
  const N = Save.finishChapter(C, S, DATA);
  assert.ok(N.story.includes('ch7:linh_duoc_cuu')); eq([N.chapter, N.done, N.more], [7, false, undefined]);   // tuần 10 mục 3a: Ch.8 đã có → Ch.7 không còn là chương cuối
  const lm = N.party.find(p => p.tpl === 'linh'); eq([lm.lv, lm.status], [l.lv, 'ok']);
  eq(N.record[N.record.length - 1].kept, 4); eq(N.money, (C.money | 0) + 400);
  assert.ok(Save.parse(JSON.stringify(Save.envChapter(N, 1)), 'chapter', DATA).ok);
});
t('lưu tạm giữ Linh bị giữ, viện binh đã chạy; nạp lại chạy tiếp ra cùng kết quả', () => {
  const { C, S } = ch7(); Core.reinforce(S, 'dich', DATA);
  const E = JSON.parse(JSON.stringify(Save.envSuspend(C, { S, rng: Core.rng(9) }, 1))), U = Save.unpackBattle(E.battle);
  eq([byTpl(U, 'linh').held, U.reinforce.map(w => w.fired), U.lights], [true, S.reinforce.map(w => w.fired), S.lights]);
  U.turn = S.turn = 2; eq(Core.reinforce(U, 'dich', DATA).length, Core.reinforce(S, 'dich', DATA).length);
});

// ---------- AI vs AI ----------
// Như test_ch6 (sim) + viện binh cuối lượt mỗi phe + Giải cứu. Quân ta: Mèo mo_ruong, Sư Không chữa trị (mẫu), còn lại Tới đích (= ô kề Linh).
function sim(seed) {
  const C = Save.newCampaign(DATA, { mode: 'casual', seed }); C.chapter = CH7;
  const r = Save.startChapter(C, DATA), S = r.S, rng = Core.rng(r.seed), log = [];
  const s = { spawn: 0, rblock: 0, drain: 0, xuyen: 0, rescueTurn: null, escaped: 0, thiefDown: 0, gateTurns: 0, skill: {} };
  for (const u of S.units) if (u.side === 'ta' && !DATA.units.templates[u.tpl].ai) u.ai = { type: 'toi_dich' };
  let out = null;
  loop: for (S.turn = 1; S.turn <= 30; S.turn++) for (const side of ['ta', 'dich', 'npc']) {
    S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
    Core.envPhaseStart(S, side, DATA); Core.statusPhaseStart(S, side); Core.fogExplore(S, DATA);
    if ((out = Core.outcome(S))) break loop;
    const queue = S.units.filter(o => o.side === side);
    while (queue.length) {
      const u = queue.shift();
      if (u.hp <= 0 || u.done || u.side !== side) continue;
      const p = Core.planTurn(S, u, DATA);
      if (p.wake) u.awake = true;
      const w = Core.walkPath(S, u, p.path), end = w.path[w.path.length - 1]; if (w.ambush != null) p.action = null;
      if (Core.traitOf(u, 'xuyen') && w.path.slice(1, -1).some(([x, y]) => S.units.some(o => o !== u && o.hp > 0 && o.x === x && o.y === y))) s.xuyen++;
      u.x = end[0]; u.y = end[1]; u.done = true;
      const a = p.action, res = a ? Core.aiAct(S, u, a, DATA, { rng, mode: S.mode }) : null;
      if (a) assert.ok(res.ok, `seed ${seed}: ${a.type} lỗi ${res.error}`);
      if (a && a.type === 'talk' && res.rescue) s.rescueTurn = S.turn;
      if (a && a.type === 'skill') s.skill[a.skill] = (s.skill[a.skill] || 0) + 1;
      if (res && res.combat) for (const q of res.combat.strikes) s.drain += q.drain | 0;
      const again = res && (res.effects || []).find(e => e.type === 'refresh' && e.applied);
      if (again) queue.unshift(S.units.find(o => o.uid === again.target));
      log.push([S.turn, u.uid, p.x, p.y, a ? a.type : '-', res && res.combat ? res.combat.strikes.map(q => q.damage) : []]);
      const pos = S.units.filter(o => o.hp > 0 && Core.inside(S, o.x, o.y) && !o.escaped).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, `seed ${seed}: chồng ô`);
      if ((out = Core.outcome(S))) break loop;
    }
    Core.statusPhaseEnd(S, side);
    if (side === 'dich') s.gateTurns += GATES.filter(([x, y]) => S.units.some(o => o.hp > 0 && o.side === 'ta' && o.x === x && o.y === y)).length;
    for (const e of Core.reinforce(S, side, DATA)) { if (e.kind === 'reinforce') s.spawn++; if (e.kind === 'rblock') s.rblock++; }
    Core.hazardPhaseEnd(S, side, DATA);
  }
  s.escaped = S.units.filter(u => u.escaped).length; s.thiefDown = S.units.filter(u => u.tpl === 'vien_tac' && u.hp <= 0 && !u.escaped).length;
  const stolen = S.chests.filter(c => c.takenBy && c.takenBy.side !== 'ta' && S.units.some(u => u.escaped && u.uid === c.takenBy.uid)).length;
  return { result: out ? (out.win ? 'ta' : 'dich') : 'hoa', type: out && out.type, turns: Math.min(S.turn, 30), s, log, kept: S.chests.length - stolen,
    fallen: S.units.filter(u => u.hp <= 0 && !u.escaped).map(u => u.tpl + ':' + u.side) };
}
t('AI vs AI Ch.7: tất định theo seed (cùng seed → cùng nhật ký)', () => { eq(sim(7).log, sim(7).log); eq(sim(11).s, sim(11).s); });
t('AI vs AI 100 trận trên Ch.7: không lỗi; in tỷ lệ thắng, lượt giải cứu, viện binh ra / bị chặn, giữ cổng, Đầu bay hút máu / đi xuyên, đạo tặc, rương', () => {
  const T = { ta: 0, dich: 0, hoa: 0 }, types = {}, fall = {}, turns = [], resc = [], sk = {};
  let spawn = 0, rblock = 0, drain = 0, xuyen = 0, esc = 0, td = 0, kept = 0, gate = 0;
  for (let q = 1; q <= 100; q++) {
    const r = sim(q); T[r.result]++; types[r.type] = (types[r.type] || 0) + 1; turns.push(r.turns); if (r.s.rescueTurn) resc.push(r.s.rescueTurn);
    spawn += r.s.spawn; rblock += r.s.rblock; drain += r.s.drain; xuyen += r.s.xuyen; esc += r.s.escaped; td += r.s.thiefDown; kept += r.kept; gate += r.s.gateTurns;
    for (const k in r.s.skill) sk[k] = (sk[k] || 0) + r.s.skill[k];
    for (const f of r.fallen) fall[f] = (fall[f] || 0) + 1;
  }
  const avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : '-';
  const side = sd => Object.fromEntries(Object.entries(fall).filter(([k]) => k.endsWith(':' + sd)).map(([k, v]) => [k.split(':')[0], v]));
  console.log('   Ch.7 · 100 trận:', JSON.stringify(T), '· kiểu kết thúc:', JSON.stringify(types));
  console.log('   lượt giải cứu trung bình:', avg(resc), '· sớm nhất', Math.min(...resc), '· muộn nhất', Math.max(...resc));
  console.log('   quân ta ngã (số trận):', JSON.stringify(side('ta')), '· địch ngã:', JSON.stringify(side('dich')));
  console.log('   viện binh ra:', spawn, '· đợt bị chặn ở miếu:', rblock, '· lượt-cổng có quân ta giữ:', gate, '· Đầu bay hút máu:', drain, 'HP · đi xuyên:', xuyen, 'lần');
  console.log('   đạo tặc thoát:', esc, '· đạo tặc bị hạ:', td, '· rương giữ được:', kept, '/ 400');
  console.log('   kỹ năng:', JSON.stringify(sk));
  assert.ok(T.ta + T.dich + T.hoa === 100); assert.ok(spawn > 0 && rblock > 0, 'viện binh + chặn miếu có chạy'); assert.ok(T.ta > 0, 'có trận giải cứu được');
});

console.log(`\n${n} bài kiểm thử Ch.7 đều qua.`);
