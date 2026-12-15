// Kiểm thử tuần 9 mục 3 (vật phẩm, quan tiền, cửa hàng — GDD 5.5, 2.1, 2.7, 3.3, 5.4) không cần trình duyệt: node tools/test_vat_pham.js
// Dữ liệu items.json + i18n · Thuốc / Nước gừng / Đuốc (mục tiêu, tác dụng, không gọi RNG) · hành động Vật phẩm trong Play (menu → mục tiêu →
// dự báo → Dùng, không Hoàn tác, P.cast dùng lại hiệu ứng kỹ năng) · giới hạn túi 4 món (rương đầy túi → kho đồ) · rương quan tiền + đạo tặc ·
// thưởng chương · Save.buy / sell / give / stash (thiếu tiền, túi đầy, bán ½ giá) · bản lưu cũ thiếu money / items · lưu tạm giữ túi ·
// AI biết dùng Thuốc (và không phí khi đầy máu) · AI vs AI Ch.4 có Thuốc · tất định theo seed. Cả file tự dừng sau 200 s.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
setTimeout(() => { console.error('test_vat_pham: quá 200 s, dừng'); process.exit(2); }, 200000).unref();
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Play, Save, I18N, Txt } = vm.runInNewContext(['05-i18n.js', '34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Play, Save, I18N, Txt })', {});
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {}, i18n: { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') } };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
I18N.load(DATA.i18n); I18N.setLang('vi');
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const clone = o => JSON.parse(JSON.stringify(o));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const put = (S, tpl, side, x, y, extra) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.reduce((m, o) => Math.max(m, o.uid), 0) + 1); Object.assign(u, extra); S.units.push(u); return u; };
// Map thử 'thu' (12×16, không sương) dọn sạch quân + rương: hàng 2–4 cột 5–8 là đồng bằng.
const blank = () => { const S = Core.loadMap(DATA.maps.thu, DATA); S.units = []; S.chests = []; return S; };
const ITEMS = DATA.items.items;

// ---------- Dữ liệu ----------
t('items.json hợp lệ: Thuốc / Nước gừng / Đuốc có giá, tên + mô tả vi/en; túi 4 món; bán ½ giá; cửa hàng; rương + thưởng chương hợp lệ', () => {
  eq(Core.validateItems(DATA), []); eq(Save.validateCampaign(DATA), []); eq(Core.validateAi(DATA), []);
  eq(Object.keys(ITEMS), ['khoi_sat', 'khoi_sat_nung', 'thuoc', 'nuoc_gung', 'duoc']);   // + Khối sắt (Phép xưa Ngư tinh, 15/12/2026) eq([DATA.items.bagMax, DATA.items.sellRate], [4, .5]);
  for (const id in ITEMS) for (const L of ['vi', 'en']) assert.ok(DATA.i18n[L]['item.' + id] && DATA.i18n[L]['item.' + id + '.desc'], L + ' ' + id);
  eq(ITEMS.thuoc.fx, 'tung_kinh'); eq(ITEMS.nuoc_gung.fx, 'tinh_tam'); eq(ITEMS.duoc.fx, 'soi');   // dùng lại hiệu ứng kỹ năng
  for (const ch of Save.chapters(DATA)) assert.ok(ch.rounds ? ch.rounds.every(r => r.reward && r.reward.tien > 0) : ch.reward && ch.reward.tien > 0, ch.id + ' thiếu reward');   // chương nhiều hiệp: thưởng từng hiệp (tuần 10 mục 3b)
  eq(DATA.maps.cho_ma.roster.C.slice(3), [{ tien: 200 }, 'duoc']);
  // validateItems bắt lỗi
  const D = clone(DATA); D.items.items.thuoc.effects.push({ type: 'bay' }); D.items.items.duoc.range = [0, 9]; D.items.shops.x = { items: ['khong_co'] };
  D.units.templates.dang.items = ['thuoc', 'thuoc', 'thuoc', 'thuoc', 'thuoc']; D.maps.thu.roster.C = [{ tien: -1 }]; D.chapters.chapters[0].reward = { tien: 1.5 };
  const e = Core.validateItems(D).join('\n');
  for (const k of ['loại hiệu ứng lạ', 'range', 'khong_co', 'mẫu dang', 'roster.C', 'reward']) assert.ok(e.includes(k), k + '\n' + e);
});

// ---------- Thuốc ----------
t('Thuốc: hồi 10 HP (kẹp HP tối đa) cho mình / đồng minh kề; đầy máu hoặc địch thì không nhắm; dùng hết món thì túi trống; không gọi RNG', () => {
  const S = blank(), a = put(S, 'tran', 'ta', 5, 3, { items: ['thuoc', 'thuoc'] }), b = put(S, 'linh', 'ta', 6, 3), e = put(S, 'vien_kiem', 'dich', 5, 4);
  eq(Core.itemTargets(S, a, 'thuoc', DATA), []);   // ai cũng đầy máu
  a.hp -= 4; b.hp = 3; e.hp -= 5;
  eq(Core.itemTargets(S, a, 'thuoc', DATA).map(t => t.unit.tpl), ['tran', 'linh']);
  eq(Core.itemForecast(S, a, 'thuoc', 5, 3, DATA).heal, 4); eq(Core.itemForecast(S, a, 'thuoc', 6, 3, DATA).heal, Math.min(10, b.stats.hp - 3));
  assert.ok(!Core.useItem(S, a, 'thuoc', 5, 4, DATA).ok, 'không cho địch uống');
  const hp = b.hp, r = Core.useItem(S, a, 'thuoc', 6, 3, DATA);
  assert.ok(r.ok); eq([b.hp, r.effects[0].amount, a.items], [Math.min(b.stats.hp, hp + 10), b.hp - hp, ['thuoc']]);
  const r2 = Core.useItem(S, a, 'thuoc', 5, 3, DATA); assert.ok(r2.ok); eq([a.hp, a.stats.hp, a.items, r2.left], [a.stats.hp, a.stats.hp, undefined, 0]);
  eq(Core.useItem(S, a, 'thuoc', 5, 3, DATA).code, 'notOwned');
  assert.ok(!/rng/.test(Core.useItem.toString()), 'useItem không gọi RNG');
});

// ---------- Nước gừng ----------
t('Nước gừng: giải 1 trạng thái theo thứ tự (Mê hoặc trước Ngủ); chỉ số tạm (−Thủ) không giải; không có trạng thái thì không nhắm', () => {
  const S = blank(), a = put(S, 'cuoi', 'ta', 5, 3, { items: ['nuoc_gung', 'nuoc_gung'] }), b = put(S, 'dang', 'ta', 5, 2);
  eq(Core.itemTargets(S, a, 'nuoc_gung', DATA), []);
  Core.applyStatus(b, { id: 'tru_thu' }, DATA, { phase: 'dich' }); eq(Core.itemTargets(S, a, 'nuoc_gung', DATA), [], '−Thủ không phải trạng thái');
  Core.applyStatus(b, { id: 'ngu' }, DATA, { phase: 'dich' }); Core.applyStatus(b, { id: 'me_hoac' }, DATA, { phase: 'dich' });
  eq(Core.itemForecast(S, a, 'nuoc_gung', 5, 2, DATA).cure, ['me_hoac']);
  const r = Core.useItem(S, a, 'nuoc_gung', 5, 2, DATA);
  eq([r.ok, r.effects[0].cured, Core.hasStatus(b, 'me_hoac'), Core.hasStatus(b, 'ngu'), Core.hasStatus(b, 'tru_thu')], [true, ['me_hoac'], false, true, true]);
  eq(r.effects[0].statuses, [{ uid: b.uid, id: 'me_hoac', kind: 'off' }]);
  assert.ok(Core.useItem(S, a, 'nuoc_gung', 5, 2, DATA).ok); assert.ok(!Core.hasStatus(b, 'ngu') && Core.canAct(b));
});

// ---------- Đuốc ----------
t('Đuốc: cắm xuống ô kề (đi được, không rương, chưa có đuốc) → nguồn sáng kind duoc bán kính 2, xua sương; tắt đúng lượt', () => {
  const S = blank(); S.rules = { fog: true }; const a = put(S, 'meo', 'ta', 5, 3, { items: ['duoc', 'duoc'] }), e = put(S, 'vien_kiem', 'dich', 5, 7);
  S.chests.push({ x: 6, y: 3, item: 'thuoc', open: false });
  const T0 = Core.itemTargets(S, a, 'duoc', DATA).map(t => t.x + ',' + t.y);
  assert.ok(T0.includes('5,3') && T0.includes('5,4') && !T0.includes('6,3'), T0);
  const seen = () => { const hp = a.hp; a.hp = 0; const g = Core.visionGrid(S, 'ta', DATA); a.hp = hp; return g[6 * S.w + 5]; }, before = seen();   // chỉ tính nguồn sáng
  const r = Core.useItem(S, a, 'duoc', 5, 4, DATA);
  eq([r.ok, r.effects[0].radius, r.effects[0].until], [true, 2, S.turn + 4]);
  eq(S.lights.filter(l => l.kind === 'duoc').length, 1); assert.ok(Core.litAt(S, 5, 6) && !Core.litAt(S, 5, 7));
  assert.ok(!before && seen(), 'ô (5,6) lộ ra nhờ đuốc');
  assert.ok(!Core.itemTargets(S, a, 'duoc', DATA).some(t => t.x === 5 && t.y === 4), 'ô đã có đuốc');
  for (let k = 1; k < 4; k++) { S.turn++; Core.envPhaseStart(S, 'ta', DATA); assert.ok(Core.litAt(S, 5, 6), 'còn sáng lượt ' + S.turn); }
  S.turn++; const ev = Core.envPhaseStart(S, 'ta', DATA); assert.ok(!Core.litAt(S, 5, 6) && ev.some(x => x.kind === 'lightOut'));
});

// ---------- Play: hành động Vật phẩm ----------
const playOf = S => { const P = Play.create(S, DATA, 3); P.banner = null; return P; };
const goMenu = (P, u) => { Play.tap(P, u.x, u.y); Play.tap(P, u.x, u.y); Play.tap(P, u.x, u.y); let g = 0; while (P.anim && g++ < 200) Play.update(P, .05); assert.strictEqual(P.mode, 'menu'); };
const pump = P => { let g = 0; while (Play.busy(P) && !P.over && g++ < 1e4) { if (P.levelUp) Play.dismissLevel(P); Play.update(P, .05); if (P.S.phase === 'ta' && P.mode === 'cho' && !Play.busy(P)) break; } };
t('Play: menu → Vật phẩm → chọn món → mục tiêu → dự báo → Dùng; thay Đánh (hết lượt quân đó), không Hoàn tác; P.cast phát hiệu ứng kỹ năng; Quay lại không tốn gì', () => {
  const S = blank(), a = put(S, 'tran', 'ta', 5, 3, { items: ['thuoc', 'duoc'] }); put(S, 'linh', 'ta', 9, 9); put(S, 'vien_kiem', 'dich', 0, 15);
  const P = playOf(S);
  goMenu(P, a); eq(Play.canItem(P), true);
  assert.ok(Play.itemMenu(P)); eq(P.mode, 'vatpham'); eq(P.bag.map(b => [b.id, b.count, b.ok]), [['thuoc', 1, false], ['duoc', 1, true]]);   // đầy máu: Thuốc xám
  assert.ok(!Play.pickItem(P, 'thuoc')); assert.ok(Play.back(P)); eq(P.mode, 'menu'); eq(a.items, ['thuoc', 'duoc']);
  a.hp -= 6; Play.itemMenu(P); assert.ok(Play.pickItem(P, 'thuoc')); eq(P.mode, 'muctieu_vp');
  eq([P.iTargets.length, P.iAim, P.ifc.heal], [1, { x: 5, y: 3 }, 6]);   // một mục tiêu → dự báo ngay
  eq(Play.tap(P, 5, 3), 'dungvp');
  eq([a.hp, a.items, a.done, P.undo, P.cast && P.cast.skill, P.cast && P.cast.item], [a.stats.hp, ['duoc'], true, null, 'tung_kinh', 'thuoc']);
  assert.ok(P.sfx.some(e => e.kind === 'item' && e.item === 'thuoc'));
  let g = 0; while (P.cast && g++ < 200) Play.update(P, .05);
  assert.ok(!P.cast && P.sfx.some(e => e.kind === 'heal' && e.amount === 6), 'nhãn +6 HP');
  eq(Play.undo(P), false);
});
t('Play: Đuốc qua menu dùng hiệu ứng Soi; quân không mang vật phẩm không có nút', () => {
  const S = blank(), a = put(S, 'meo', 'ta', 5, 3, { items: ['duoc'] }), b = put(S, 'linh', 'ta', 9, 9); put(S, 'vien_kiem', 'dich', 0, 15);
  const P = playOf(S); goMenu(P, b); eq(Play.canItem(P), false); assert.ok(!Play.itemMenu(P)); Play.wait(P);
  goMenu(P, a); Play.itemMenu(P); Play.pickItem(P, 'duoc'); assert.ok(P.iTargets.length >= 4 && !P.iAim);
  eq(Play.tap(P, 5, 2), 'dubaovp'); eq(P.ifc.light, { radius: 2, turns: 4 }); eq(Play.tap(P, 5, 2), 'dungvp');
  eq([P.cast.skill, a.items, S.lights.some(l => l.kind === 'duoc' && l.x === 5 && l.y === 2)], ['soi', undefined, true]);
});

// ---------- Túi 4 món, rương ----------
t('Túi tối đa 4 món: rương vật phẩm vào túi khi còn chỗ (dùng được ngay), túi đầy → u.loot → kho đồ cuối chương; vũ khí luôn vào u.loot', () => {
  const S = blank(), m = put(S, 'meo', 'ta', 5, 3, { items: ['thuoc', 'thuoc', 'thuoc'] });
  S.chests.push({ x: 6, y: 3, item: 'duoc', open: false }, { x: 4, y: 3, item: 'nuoc_gung', open: false }, { x: 5, y: 2, item: 'kiem_thep', open: false });
  eq(Core.openChest(S, m, 6, 3, DATA).to, 'bag'); eq(m.items.length, 4);
  eq(Core.openChest(S, m, 4, 3, DATA).to, 'loot'); eq(Core.openChest(S, m, 5, 2, DATA).to, 'loot'); eq(m.loot, ['nuoc_gung', 'kiem_thep']);
  assert.ok(!Core.stowItem(m, 'thuoc', DATA)); eq(m.items.length, 4);
  const th = put(S, 'vien_tac', 'dich', 9, 9); S.chests.push({ x: 9, y: 8, item: 'thuoc', open: false });
  eq(Core.openChest(S, th, 9, 8, DATA).to, 'loot', 'đạo tặc không cất vào túi');
  // Save: túi giữ qua chương, đồ thừa vào kho đồ
  const C = Save.finishChapter(Object.assign(Save.newCampaign(DATA), { chapter: 0 }), S, DATA);
  eq(C.party.find(p => p.tpl === 'meo').items, ['thuoc', 'thuoc', 'thuoc', 'duoc']); eq(C.convoy, ['nuoc_gung', 'kiem_thep']);
});
t('Rương quan tiền { tien: N }: mở → u.loot { tien }; đạo tặc mang thoát thì mất, hạ đạo tặc thì thu hồi; cuối chương + thưởng chương → C.money, record.money', () => {
  const S = Core.loadMap(Object.assign(clone(DATA.maps.thu), { roster: Object.assign(clone(DATA.maps.thu.roster), { C: [{ tien: 150 }] }) }), DATA);
  const ch = S.chests[0]; eq([ch.item, ch.money], [null, 150]);
  const th = put(S, 'vien_tac', 'dich', ch.x - 1, ch.y); assert.ok(Core.openChest(S, th, ch.x, ch.y, DATA).ok); eq(th.loot, [{ tien: 150 }]);
  eq(Txt.item(th.loot[0]), '150 quan');
  const k = S.units.find(u => u.tpl === 'tran'); Core.takeLoot(S, k, th); eq(k.loot, [{ tien: 150 }]);
  const D = clone(DATA); D.chapters = { chapters: [{ id: 'thu', map: 'thu', win: 'rout', reward: { tien: 80, items: ['thuoc'] } }, { id: 'hanhvi', map: 'hanhvi', win: 'rout' }] };
  const C0 = Object.assign(Save.newCampaign(D), { money: 30 }), C = Save.finishChapter(C0, S, D);
  eq([C.money, C.record[0].money, C.convoy, C0.money], [30 + 150 + 80, 230, ['thuoc'], 30]);
});

// ---------- Cửa hàng ----------
t('Save.buy / sell / give / stash: mua trừ tiền vào kho hoặc túi; thiếu tiền / túi đầy / cửa hàng không bán → lỗi, không đổi gì; bán ½ giá làm tròn xuống; vật phẩm thăng class không bán', () => {
  let C = Object.assign(Save.newCampaign(DATA), { money: 200 }); C.party.push(Object.assign(Save.memberOf(Core.makeUnit('dang', DATA, 'ta', 0, 0, 1)), { items: ['thuoc', 'thuoc', 'thuoc'] }));
  eq(Save.shopList(C, 'cho_ven_song', DATA).slice(0, 2).map(e => [e.id, e.kind, e.price, e.sell, e.afford]), [['thuoc', 'item', 60, 30, true], ['nuoc_gung', 'item', 90, 45, true]]);
  eq(Save.buy(C, 'cho_ven_song', 'duoc', DATA).code, 'notSold'); eq(Save.buy(C, 'cho_ven_song', 'kiem_bac', DATA).code, 'notSold'); eq(Save.buy(C, 'khong_co', 'thuoc', DATA).code, 'shop');
  let r = Save.buy(C, 'cho_ven_song', 'thuoc', DATA, 'dang'); assert.ok(r.ok); eq([r.C.money, r.C.party[0].items.length, C.money], [140, 4, 200]); C = r.C;
  eq(Save.buy(C, 'cho_ven_song', 'thuoc', DATA, 'dang').code, 'full');
  r = Save.buy(C, 'cho_ven_song', 'nuoc_gung', DATA); assert.ok(r.ok); C = r.C; eq([C.money, C.convoy], [50, ['nuoc_gung']]);
  const fail = Save.buy(C, 'cho_ven_song', 'nuoc_gung', DATA); eq([fail.ok, fail.code], [false, 'money']);
  eq(Save.give(C, 'dang', 'nuoc_gung', DATA).code, 'full');
  r = Save.sell(C, 'thuoc', DATA, 'dang'); assert.ok(r.ok); C = r.C; eq([C.money, r.gain, C.party[0].items.length], [80, 30, 3]);
  r = Save.give(C, 'dang', 'nuoc_gung', DATA); assert.ok(r.ok); C = r.C; eq([C.convoy, C.party[0].items], [[], ['thuoc', 'thuoc', 'thuoc', 'nuoc_gung']]);
  r = Save.stash(C, 'dang', 'thuoc', DATA); assert.ok(r.ok); C = r.C; eq([C.convoy, C.party[0].items.length], [['thuoc'], 3]);
  C.convoy.push('an_den', 'nanh_hum'); eq(Save.sell(C, 'an_den', DATA).code, 'notForSale'); eq(Save.sell(C, 'nanh_hum', DATA).code, 'notForSale'); eq(Save.sell(C, 'duoc', DATA).code, 'none');
  eq(Save.give(C, 'dang', 'an_den', DATA).code, 'notItem');
  const D2 = clone(DATA); D2.items.items.thuoc.price = 7; eq(Save.sellPrice('thuoc', D2), 3);
});

t('Chợ bán vũ khí để nâng cấp: mua vào túi vũ khí (đúng loại của class, tối đa weaponMax 5) hoặc kho đồ; bán ½ giá × độ bền còn lại; không bán / cất vũ khí cuối cùng; vũ khí mòn không cất vào kho', () => {
  eq(Core.validateItems(DATA), []);
  for (const sh in DATA.items.shops) for (const id of DATA.items.shops[sh].items) assert.ok((ITEMS[id] || DATA.weapons.items[id]).price > 0, id);
  let C = Object.assign(Save.newCampaign(DATA), { money: 1000 });
  C.party.push(Save.memberOf(Core.makeUnit('dang', DATA, 'ta', 0, 0, 1)), Save.memberOf(Core.makeUnit('linh', DATA, 'ta', 0, 0, 2)));
  const dang = () => C.party.find(p => p.tpl === 'dang'), linh = () => C.party.find(p => p.tpl === 'linh');
  let r = Save.buy(C, 'cho_ven_song', 'kiem_thep', DATA, 'dang'); assert.ok(r.ok, r.error); C = r.C;
  eq([C.money, dang().inventory.map(w => w.id)], [1000 - DATA.weapons.items.kiem_thep.price, ['kiem_sat', 'lua_den', 'kiem_thep']]);
  eq(Save.buy(C, 'cho_ven_song', 'giao_sat', DATA, 'linh').code, 'type', 'Linh chỉ dùng lửa đèn');
  r = Save.buy(C, 'cho_ven_song', 'kiem_sat', DATA, 'dang'); C = r.C; r = Save.buy(C, 'cho_ven_song', 'kiem_sat', DATA, 'dang'); C = r.C;
  eq(dang().inventory.length, 5); eq(Save.buy(C, 'cho_ven_song', 'kiem_sat', DATA, 'dang').code, 'full');
  r = Save.sell(C, 'kiem_thep', DATA, 'dang'); assert.ok(r.ok); eq(r.gain, Math.floor(DATA.weapons.items.kiem_thep.price / 2)); C = r.C;
  eq(Save.sell(C, 'lua_den', DATA, 'linh').code, 'last'); eq(Save.stash(C, 'linh', 'lua_den', DATA).code, 'last');
  // vũ khí có độ bền: giá bán theo độ bền còn lại; mòn thì không cất vào kho
  dang().inventory.push({ id: 'kiem_bac', uses: 10 }); eq(Save.sellPrice('kiem_bac', DATA, 10), Math.floor(500 * .5 * 10 / 20)); eq(Save.sellPrice('kiem_bac', DATA), 250);
  eq(Save.stash(C, 'dang', 'kiem_bac', DATA).code, 'worn');
  r = Save.sell(C, 'kiem_bac', DATA, 'dang'); eq(r.gain, 125); C = r.C;
  r = Save.stash(C, 'dang', 'kiem_sat', DATA); assert.ok(r.ok); C = r.C; eq(C.convoy, ['kiem_sat']);
  r = Save.give(C, 'dang', 'kiem_sat', DATA); assert.ok(r.ok); C = r.C; eq(C.convoy, []);
  r = Save.buy(C, 'cho_ven_song', 'cung_go', DATA); C = r.C; eq(Save.give(C, 'linh', 'cung_go', DATA).code, 'type');
  // slot giữ đúng vũ khí đang cầm khi bán món đứng trước
  const m = dang(); m.slot = 1; const keep = m.inventory[1].id; r = Save.sell(C, m.inventory[0].id, DATA, 'dang'); eq(r.C.party.find(p => p.tpl === 'dang').inventory[r.C.party.find(p => p.tpl === 'dang').slot].id, keep);
});
t('Rơi đồ: Ch.1–3 có địch mang Thuốc / Nước gừng (icon + bảng thông tin); quân ta hạ (đánh, phản đòn, kỹ năng) → vào túi, túi đầy → kho đồ; địch hạ quân ta thì không rơi; địch uống mất thì không còn', () => {
  const carry = id => Core.loadMap(DATA.maps[id], DATA).units.filter(u => u.side === 'dich' && u.items).map(u => u.tpl + ':' + u.items.join('+'));
  eq(carry('lang_chai'), ['vien_kiem:thuoc', 'vien_kiem:thuoc']); eq(carry('ben_do'), ['vien_cung:nuoc_gung', 'vien_giao:thuoc']); eq(carry('rung_co_thu'), ['ma_tranh:nuoc_gung', 'ma_tranh:thuoc']);
  const S = blank(), a = put(S, 'tran', 'ta', 5, 3), e = put(S, 'vien_kiem', 'dich', 5, 4, { items: ['thuoc'] }); e.hp = 1;
  let res;
  for (let k = 0; k < 30 && e.hp > 0; k++) { e.hp = 1; res = Core.fight(a, e, { rng: Core.rng(k + 1), S, data: DATA, phase: 'ta', distance: 1 }); }
  assert.ok(e.hp <= 0 && res.drop, 'hạ được và rơi'); eq([res.drop.uid, res.drop.items, res.drop.bag, a.items, e.items], [a.uid, ['thuoc'], ['thuoc'], ['thuoc'], undefined]);
  // túi đầy → loot
  const b = put(S, 'dang', 'ta', 8, 8, { items: ['thuoc', 'thuoc', 'thuoc', 'thuoc'] }), f = put(S, 'vien_kiem', 'dich', 8, 9, { items: ['nuoc_gung'] });
  for (let k = 0; k < 30 && f.hp > 0; k++) { f.hp = 1; res = Core.fight(b, f, { rng: Core.rng(k + 7), S, data: DATA, phase: 'ta', distance: 1 }); }
  eq([res.drop.loot, b.loot, b.items.length], [['nuoc_gung'], ['nuoc_gung'], 4]);
  // địch hạ quân ta: không rơi đồ của quân ta
  const g = put(S, 'linh', 'ta', 2, 8, { items: ['thuoc'] }), h = put(S, 'vien_kiem', 'dich', 2, 9);
  for (let k = 0; k < 40 && g.hp > 0; k++) { g.hp = 1; res = Core.fight(h, g, { rng: Core.rng(k + 3), S, data: DATA, phase: 'dich', distance: 1 }); }
  assert.ok(g.hp <= 0 && !res.drop); eq(g.items, ['thuoc']);
  // kỹ năng (Hỏa của Đăng) hạ → cũng rơi
  const S2 = blank(), d = put(S2, 'dang', 'ta', 5, 3), x = put(S2, 'vien_kiem', 'dich', 5, 5, { items: ['thuoc'] }); let rr = null;
  for (let k = 0; k < 40 && x.hp > 0; k++) { x.hp = 1; d.res = Object.assign({}, d.resMax); rr = Core.useSkill(S2, d, 'hoa', 5, 5, DATA, { rng: Core.rng(k + 1), phase: 'ta' }); }
  assert.ok(x.hp <= 0, 'Hỏa hạ được'); eq(d.items, ['thuoc']);
  // Play: nhãn "Nhặt: Thuốc"
  const S3 = blank(), t3 = put(S3, 'tran', 'ta', 5, 3), y = put(S3, 'vien_kiem', 'dich', 5, 4, { items: ['thuoc'] }); put(S3, 'linh', 'ta', 9, 9);
  y.hp = 1; y.stats.def = 0; y.stats.spd = 0; y.stats.lck = 0; const P = Play.create(S3, DATA, 2); P.banner = null;
  goMenu(P, t3); assert.ok(Play.attack(P)); Play.tap(P, y.x, y.y); Play.tap(P, y.x, y.y);
  let gg = 0; while (P.battle && gg++ < 400) Play.update(P, .05);
  assert.ok(y.hp <= 0, 'hạ được'); assert.ok(P.sfx.some(e => e.kind === 'drop' && e.item === 'thuoc' && e.uid === t3.uid), JSON.stringify(P.sfx)); eq(t3.items, ['thuoc']);
});

// ---------- Bản lưu ----------
t('Bản lưu: chiến dịch mới money 0; bản lưu cũ thiếu money / items vẫn nạp (money = 0, túi rỗng); túi giữ qua chương và lưu tạm; vật phẩm lạ / money âm → báo hỏng', () => {
  eq(Save.newCampaign(DATA).money, 0);
  const st = Save.store(Save.memory(), DATA), C = Save.newCampaign(DATA, { seed: 9 });
  const old = clone(C); delete old.money; st.saveChapter(old);
  let r = st.resume(); assert.ok(r.ok, r.errors); eq(r.C.money, 0);
  // đội có túi → vào trận có túi
  const S = Save.startChapter(C, DATA).S, d = S.units.find(u => u.tpl === 'dang'); d.items = ['thuoc', 'duoc'];
  const C2 = Save.finishChapter(C, S, DATA); eq(C2.party.find(p => p.tpl === 'dang').items, ['thuoc', 'duoc']);
  const oldM = clone(C2); delete oldM.party.find(p => p.tpl === 'dang').items;   // bản ghi đội hình cũ (trước tuần 9)
  eq(Save.startChapter(oldM, DATA).S.units.find(u => u.tpl === 'dang').items, undefined);
  const S2 = Save.startChapter(C2, DATA).S; eq(S2.units.find(u => u.tpl === 'dang').items, ['thuoc', 'duoc']);
  // lưu tạm giữ túi
  const P = Play.create(S2, DATA, 4); P.banner = null; st.saveSuspend(C2, P); r = st.resume(); assert.ok(r.ok && r.kind === 'suspend'); eq(r.S.units.find(u => u.tpl === 'dang').items, ['thuoc', 'duoc']);
  // hỏng
  const bad = clone(C2); bad.money = -5; st.clear('suspend'); st.saveChapter(bad); r = st.resume(); assert.ok(!r.ok && /money/.test(r.errors[0]), r.errors);
  const bad2 = clone(C2); bad2.party[0].items = ['khong_co']; st.saveChapter(bad2); r = st.resume(); assert.ok(!r.ok && /vật phẩm/.test(r.errors[0]), r.errors);
});

// ---------- AI ----------
t('AI dùng Thuốc khi máu thấp và không có nước đánh tốt hơn; đầy máu / vết xước nhỏ thì không phí; bị Mê hoặc thì không dùng', () => {
  const S = blank(), e = put(S, 'vien_kiem', 'dich', 5, 3, { items: ['thuoc'] }); put(S, 'tran', 'ta', 5, 12);
  e.hp = 6; let p = Core.planTurn(S, e, DATA);
  eq([p.action && p.action.type, p.action && p.action.item, p.action && p.action.target], ['item', 'thuoc', e.uid]);
  e.x = p.x; e.y = p.y; const r = Core.aiAct(S, e, p.action, DATA, { rng: Core.rng(1) });
  assert.ok(r.ok); eq([e.hp, e.items], [16, undefined]);
  const f = put(S, 'vien_kiem', 'dich', 2, 3, { items: ['thuoc'] }); f.hp = f.stats.hp - 1; p = Core.planTurn(S, f, DATA);
  assert.ok(!p.action || p.action.type !== 'item', 'mất 1 HP: không phí Thuốc');
  f.hp = 5; Core.applyStatus(f, { id: 'me_hoac' }, DATA, { phase: 'ta' }); p = Core.planTurn(S, f, DATA); assert.ok(!p.action || p.action.type !== 'item', 'bị Mê hoặc');
});
t('AI phe ta: đồng đội Đăng thấp máu → quân ta kề bên đưa Thuốc (Đăng ×lordTile); AI dùng Nước gừng giải Ngủ cho đồng minh', () => {
  const S = blank(), d = put(S, 'dang', 'ta', 5, 3), tr = put(S, 'tran', 'ta', 7, 3, { items: ['thuoc'] }); put(S, 'vien_kiem', 'dich', 5, 14);
  d.hp = 8; let p = Core.planTurn(S, tr, DATA); eq([p.action && p.action.type, p.action && p.action.target], ['item', d.uid]);
  const S2 = blank(), a = put(S2, 'linh', 'ta', 5, 3), c = put(S2, 'cuoi', 'ta', 6, 4, { items: ['nuoc_gung'] }); put(S2, 'vien_kiem', 'dich', 5, 14);
  Core.applyStatus(a, { id: 'ngu' }, DATA, { phase: 'dich' }); p = Core.planTurn(S2, c, DATA);
  eq([p.action && p.action.type, p.action && p.action.item, p.action && p.action.target], ['item', 'nuoc_gung', a.uid]);
});
t('Play: quân máy dùng Thuốc → P.cast (hiệu ứng Tụng Kinh) rồi đi tiếp; tất định (cùng seed → cùng kết quả)', () => {
  const run = () => {
    const S = blank(); put(S, 'dang', 'ta', 5, 12); put(S, 'linh', 'ta', 6, 12); const e = put(S, 'vien_kiem', 'dich', 5, 3, { items: ['thuoc'] }); e.hp = 5;
    const P = Play.create(S, DATA, 21); P.banner = null; let seen = null;
    Play.endTurn(P); let g = 0; while (Play.busy(P) && g++ < 4000) { if (P.cast && !seen) seen = [P.cast.skill, P.cast.item]; Play.update(P, .05); if (P.S.phase === 'ta' && P.mode === 'cho' && !Play.busy(P)) break; }
    return { seen, hp: e.hp, items: e.items, last: P.lastAct && P.lastAct.ok, rng: P.rng.state() };
  };
  const a = run(), b = run();
  eq(a.seen, ['tung_kinh', 'thuoc']); eq([a.hp, a.items], [15, undefined]); eq(a, b);
});

// ---------- Ch.4 ----------
t('Ch.4: rương Đuốc cạnh chỗ xuất phát — Mèo mở lượt 1 → Đuốc vào túi, cắm được ngay trong sương; rương 200 quan; thưởng 250', () => {
  const C = Object.assign(Save.newCampaign(DATA, { seed: 5 }), { chapter: 3 }), { S } = Save.startChapter(C, DATA), m = S.units.find(u => u.tpl === 'meo');
  const ch = S.chests.find(c => c.item === 'duoc'), money = S.chests.find(c => c.money);
  eq([ch.x, ch.y, money.x, money.y, money.money], [2, 13, 0, 11, 200]);
  const R = Core.reachable(S, m, DATA), adj = R.stops.map(i => [i % S.w, (i / S.w) | 0]).filter(([x, y]) => Core.reachChest(S, x, y, ch.x, ch.y));
  assert.ok(adj.length, 'Mèo tới được ô kề rương Đuốc ngay lượt 1');
  m.x = adj[0][0]; m.y = adj[0][1]; eq(Core.openChest(S, m, ch.x, ch.y, DATA).to, 'bag'); eq(m.items, ['duoc']);
  assert.ok(Core.itemTargets(S, m, 'duoc', DATA).length > 0);
  const k = Save.chapters(DATA)[3]; eq(k.reward, { tien: 250 });
});
// AI vs AI Ch.4 (rút gọn từ test_ch4 sim): Đăng, Trấn mang Thuốc → ghi số lần dùng; tất định.
function sim(seed) {
  const C = Object.assign(Save.newCampaign(DATA, { seed }), { chapter: 3 }), r = Save.startChapter(C, DATA), S = r.S, rng = Core.rng(r.seed);
  for (const u of S.units) { if (u.side === 'ta') u.ai = { type: u.tpl === 'meo' ? 'mo_ruong' : 'toi_dich' }; if (u.tpl === 'dang' || u.tpl === 'tran') u.items = ['thuoc', 'thuoc']; }
  S.units.find(u => u.tpl === 'vien_chi_huy').items = ['thuoc'];
  const st = { item: 0, heal: 0, enemyItem: 0 }; let out = null;
  loop: for (let turn = 0; turn < 20; turn++) for (const side of ['ta', 'dich', 'npc']) {
    S.phase = side; if (side === 'ta' && turn) S.turn++;
    for (const u of S.units) if (u.side === side) u.done = false;
    Core.envPhaseStart(S, side, DATA); Core.statusPhaseStart(S, side);
    for (const u of S.units.filter(o => o.side === side && o.hp > 0)) {
      if (u.hp <= 0 || u.done) continue; u.done = true;
      const p = Core.planTurn(S, u, DATA); u.x = p.x; u.y = p.y;
      const res = p.action ? Core.aiAct(S, u, p.action, DATA, { rng, mode: S.mode }) : null;
      if (p.action && p.action.type === 'talk' && res && res.ok) { const g = S.units.find(o => o.uid === res.unit); g.done = true; }
      if (p.action && p.action.type === 'item' && res && res.ok) { st.item++; if (side !== 'ta') st.enemyItem++; for (const e of res.effects) if (e.type === 'heal') st.heal += e.amount; }
      if ((out = Core.outcome(S))) break loop;
    }
    Core.statusPhaseEnd(S, side); Core.reinforce(S, side, DATA);
  }
  return { out: out ? out.type + ':' + out.win : 'hoa', st, rng: rng.state() };
}
t('AI vs AI Ch.4 có Thuốc (20 trận, ≤ 20 lượt): không lỗi; AI có dùng Thuốc; tất định theo seed', () => {
  eq(sim(3), sim(3));
  let used = 0, heal = 0, enemy = 0; const res = {};
  for (let s = 1; s <= 20; s++) { const r = sim(s); used += r.st.item; heal += r.st.heal; enemy += r.st.enemyItem; res[r.out] = (res[r.out] || 0) + 1; }
  console.log('   20 trận Ch.4:', JSON.stringify(res), '· Thuốc đã dùng:', used, '(địch', enemy + ') · HP hồi:', heal);
  assert.ok(used > 0, 'AI chưa dùng Thuốc lần nào');
});

console.log(n + ' bài kiểm thử đạt');
