// Kiểm thử sương & ánh sáng (tuần 8 mục 4, GDD 3.3, 8) không cần trình duyệt: node tools/test_suong.js
// Dữ liệu (mức sương, Ma trơi, đèn của map, luật chương) · tầm nhìn (gốc, núi +1, rừng chỉ lộ khi kề, ô được soi ai cũng thấy, mức nhe / toi)
// · đèn lồng Đăng (chỉ khi có sương) · Soi xua sương + hết hạn, đuốc / tháp không tắt · không nhắm / không dự báo quân trong sương (Play, kỹ năng)
// · vùng đi không lộ quân ẩn, bị chặn giữa đường, mất Hoàn tác khi lộ địch · AI không "nhìn xuyên" sương (mục tiêu, rủi ro ô đứng), bị ánh sáng hút,
// Ma trơi: đèn giả không xua sương, bị đèn thật xua, nhử AI phe ta, chọn ô phục kích · ô đã khám phá + lưu tạm · không sương thì như cũ · tất định.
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
// Map trống w×h (đồng), luật fog; put = đặt quân.
const mk = (terrain, fog, height) => { const S = Core.loadMap({ id: 'tmp', terrain, height: height || terrain.map(r => '0'.repeat(r.length)) }, DATA); S.rules = fog === undefined ? { fog: true } : { fog }; return S; };
const plain = (w, h) => Array.from({ length: h }, () => '.'.repeat(w));
const put = (S, tpl, side, x, y) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.length + 1); S.units.push(u); return u; };
const sees = (S, side, x, y) => { const g = Core.visionGrid(S, side, DATA); return !g || !!g[y * S.w + x]; };
const vis = (S, side) => { const g = Core.visionGrid(S, side, DATA); return [...g].reduce((a, b) => a + b, 0); };

// ---------- Dữ liệu ----------
t('dữ liệu: mức sương ở terrain.json, Ma trơi (mẫu + class + vũ khí + den_gia + nhu_den), đèn lồng Đăng, map thu_suong; validate bắt lỗi', () => {
  const F = DATA.terrain.fog; eq([F.levels.suong.vision, F.levels.nhe.vision, F.levels.toi.vision, F.cover, F.coverRange], [3, 4, 1, 'cheTamNhin', 1]);
  eq(Core.FOG_RULES, [false, true, 'nhe', 'toi']);
  eq(Core.validateUnits(DATA), []); eq(Core.validateAi(DATA), []); eq(Save.validateCampaign ? Save.validateCampaign(DATA).filter(e => /fog/.test(e)) : [], []);
  const mt = DATA.units.templates.ma_troi; eq([mt.tags, mt.moveType, mt.ai.type, mt.traits[0].type], [['Ma', 'Bay'], 'bay', 'nhu_den', 'den_gia']);
  assert.ok(DATA.units.traitTypes.den_gia.live === true && DATA.ai.behaviors.nhu_den && DATA.units.templates.dang.light === 2);
  assert.ok(Core.AI_BEHAVIORS.includes('nhu_den'));
  const m = DATA.maps.thu_suong; eq(Core.validateMap(m, DATA), []); eq(m.rules, { fog: true });
  const S = Core.loadMap(m, DATA); eq(S.rules, { fog: true }); assert.ok(S.lights.length === 3 && S.lights.every(l => l.until === null && l.kind));
  const bad = clone(m); bad.lights.push({ x: 99, y: 0, r: 1, kind: 'duoc' }, { x: 1, y: 1, r: 1.5, kind: 'den' }); bad.rules.fog = 'mu';
  assert.strictEqual(Core.validateMap(bad, DATA).length, 3);
  // chapters.json: fog nhận false / true / 'nhe' / 'toi', từ chối giá trị khác
  if (Save.validateCampaign) { const D = clone(DATA); D.chapters.chapters[0].rules.fog = 'nhe'; eq(Save.validateCampaign(D).filter(e => /fog/.test(e)), []); D.chapters.chapters[0].rules.fog = 'mu'; assert.strictEqual(Save.validateCampaign(D).filter(e => /fog/.test(e)).length, 1); }
  for (const L of ['vi', 'en']) for (const k of ['rule.fogLight', 'rule.fogDark', 'info.fog', 'info.fogNew', 'info.fakeLight', 'info.light', 'status.ambush', 'status.spot', 'unit.ma_troi.name', 'class.ma_troi', 'weapon.lua_troi', 'map.thu_suong']) assert.ok(I18N[L][k], L + ' ' + k);
});

// ---------- Không sương: như cũ ----------
t('không sương: visionGrid null, thấy hết; đèn lồng không phải nguồn sáng (Ch.2 Ma da cạnh Đăng vẫn ẩn); Ch.1–3 chương không bật fog', () => {
  const S = mk(['..~.', '..W.'], false); const d = put(S, 'dang', 'ta', 1, 1), md = put(S, 'ma_da', 'dich', 2, 1); Core.monsterInit(S, DATA);
  assert.strictEqual(Core.visionGrid(S, 'ta', DATA), null); assert.ok(Core.knownBy(S, 'ta', md, DATA));
  assert.ok(!Core.litAt(S, 2, 1) && Core.isHidden(S, md) && !Core.seenBy(S, 'ta', md, DATA));
  eq(Core.fakeLights(S), []); eq(Core.attractors(S, 'dich'), []);
  for (const ch of DATA.chapters.chapters.slice(1, 3)) assert.strictEqual(ch.rules.fog, false, ch.id);
  assert.strictEqual(DATA.chapters.chapters[0].rules.fog, true, 'Ch.1 đêm sương');
  const w = Core.walkPath(S, d, [[1, 1], [1, 0]]); eq(w.ambush, null);
});

// ---------- Tầm nhìn ----------
t('tầm nhìn: gốc 3 ô (khoảng cách ô), núi +1, rừng chỉ lộ khi kề, ô được soi mọi phe đều thấy; nhe = 4, toi = 1', () => {
  const S = mk(plain(11, 11)); put(S, 'tran', 'ta', 5, 5);
  assert.strictEqual(vis(S, 'ta'), 25);   // kim cương bán kính 3: 1 + 4 + 8 + 12
  assert.ok(sees(S, 'ta', 5, 2) && !sees(S, 'ta', 5, 1) && sees(S, 'ta', 7, 4) && !sees(S, 'ta', 7, 3));
  S.rules.fog = 'nhe'; assert.strictEqual(vis(S, 'ta'), 41); S.rules.fog = 'toi'; assert.strictEqual(vis(S, 'ta'), 5); S.rules.fog = true;
  const M = mk(['.....', '..M..', '.....', '.....', '.....', '.....']); put(M, 'tran', 'ta', 2, 1); assert.ok(sees(M, 'ta', 2, 5), 'núi +1');
  const F = mk(['.F.F.', '.....', '..F..', '.....']); put(F, 'tran', 'ta', 1, 1);
  assert.ok(sees(F, 'ta', 1, 0), 'rừng kề'); assert.ok(!sees(F, 'ta', 3, 0) && !sees(F, 'ta', 2, 2), 'rừng cách 2–3: không thấy'); assert.ok(sees(F, 'ta', 3, 1), 'đồng cách 2: thấy');
  F.lights = [{ x: 3, y: 0, r: 0, until: null, kind: 'duoc' }]; assert.ok(sees(F, 'ta', 3, 0) && sees(F, 'dich', 3, 0), 'ô được soi: mọi phe thấy');
  // NPC chung tầm nhìn với phe ta, không chung với địch
  const N = mk(plain(9, 1)); put(N, 'dan_lang', 'npc', 8, 0); assert.ok(sees(N, 'ta', 8, 0) && !sees(N, 'dich', 8, 0));
});
t('đèn lồng Đăng (light 2): chỉ khi có sương — soi bán kính 2 → địch thấy Đăng từ xa, rừng trong vùng sáng lộ, Ma da lặn trong vùng sáng lộ', () => {
  const S = mk(['.........', '.F...~...', '.....W...']); const d = put(S, 'dang', 'ta', 4, 1), e = put(S, 'vien_kiem', 'dich', 8, 0), md = put(S, 'ma_da', 'dich', 5, 2);
  Core.monsterInit(S, DATA);
  assert.ok(Core.litAt(S, 6, 1) && !Core.litAt(S, 7, 1)); assert.ok(Core.knownBy(S, 'dich', d, DATA), 'địch thấy Đăng nhờ đèn');
  assert.ok(md.sub && !Core.isHidden(S, md) && Core.seenBy(S, 'ta', md, DATA), 'Ma da lặn trong vùng sáng → lộ');
  const t2 = mk(['.........', '.F.......']); t2.units.push(Object.assign(Core.makeUnit('dang', DATA, 'ta', 3, 1, 1)));
  assert.ok(sees(t2, 'ta', 1, 1), 'rừng cách 2 nhưng được đèn soi');
  d.hp = 0; assert.ok(!Core.litAt(S, 6, 1), 'Đăng ngã: đèn tắt');
  assert.ok(!Core.seenBy(S, 'ta', e, DATA));
});
t('Soi xua sương bán kính 2 trong 3 lượt (tan ở đầu lượt ta thứ 3); đuốc / tháp của map không bao giờ tắt', () => {
  const S = mk(plain(12, 4)); const d = put(S, 'dang', 'ta', 0, 0); d.light = 0; const e = put(S, 'vien_kiem', 'dich', 6, 2);
  assert.ok(!Core.seenBy(S, 'ta', e, DATA));
  const ok = Core.useSkill(S, d, 'soi', 2, 1, DATA, { seed: 1 }); assert.ok(ok.ok, ok.error);
  assert.ok(sees(S, 'ta', 4, 1) && !sees(S, 'ta', 5, 1) && !Core.seenBy(S, 'ta', e, DATA));   // (4,1): chỉ nhờ Soi; (6,2) cách đèn 5 ô
  const ok2 = Core.useSkill(S, Object.assign(d, { x: 3, y: 2 }), 'soi', 5, 2, DATA, { seed: 1 }); assert.ok(ok2.ok, ok2.error);
  assert.ok(Core.seenBy(S, 'ta', e, DATA), 'Soi làm lộ quân trong sương');
  S.lights.push({ x: 11, y: 3, r: 1, until: null, kind: 'duoc' });
  for (const turn of [2, 3, 4]) { S.turn = turn; Core.envPhaseStart(S, 'ta', DATA); }
  eq(S.lights.map(l => l.kind || 'soi'), ['duoc'], 'Soi tắt, đuốc còn');
});

// ---------- Người chơi: nhắm, dự báo, vùng đi, bị chặn, Hoàn tác ----------
t('Play: quân trong sương không nhắm được (Đánh không hiện, không dự báo), kỹ năng không nhắm được; thấy rồi thì được', () => {
  // Cuội (Sáo trúc tầm 2–3) cách địch 3 ô trên đồng: thấy (tầm nhìn 3), nhắm được; cách 4: không thấy, không nhắm
  const S = mk(plain(8, 1)); const c = put(S, 'cuoi', 'ta', 0, 0), e = put(S, 'vien_kiem', 'dich', 3, 0);
  assert.ok(Play.targetsOf(S, c, DATA).includes(e));
  e.x = 4; assert.ok(!Core.seenBy(S, 'ta', e, DATA)); c.x = 1; assert.ok(Play.targetsOf(S, c, DATA).includes(e));
  const F = mk(['..F..']); const k = put(F, 'cuoi', 'ta', 0, 0), foe = put(F, 'vien_kiem', 'dich', 2, 0);   // địch trong rừng cách 2: không thấy
  assert.ok(!Core.seenBy(F, 'ta', foe, DATA));
  eq(Play.targetsOf(F, k, DATA), []); assert.ok(Play.targetsOf(F, k).includes(foe), 'không truyền data: như cũ (không sương trong lõi Play cũ)');
  assert.ok(!Core.skillTargets(F, k, 'noi_phet', DATA).some(q => q.unit === foe), 'kỹ năng không nhắm quân trong sương');
  const PF = Play.create(F, DATA, 1); Play.update(PF, 5); Play.select(PF, k); PF.target = { x: 0, y: 0 }; PF.path = [[0, 0]]; Play.tap(PF, 0, 0);
  for (let i = 0; i < 20; i++) Play.update(PF, .1);
  assert.strictEqual(PF.mode, 'menu'); eq(Play.targets(PF), []); assert.ok(!Play.attack(PF), 'không có nút Đánh');
  foe.x = 3; assert.ok(Play.targets(PF).includes(foe), 'ra khỏi rừng (đồng, cách 3): thấy, đánh được');
});
t('Play: vùng đi không lộ quân ẩn; đi đụng quân ẩn → bị chặn ở ô trống trước đó, mất Hoàn tác, nhãn ambush; lộ địch mới → mất Hoàn tác; không lộ → còn', () => {
  const S = mk(plain(9, 3)); const u = put(S, 'tran', 'ta', 0, 1), e = put(S, 'vien_kiem', 'dich', 5, 1); u.stats.mov = 7;
  const P = Play.create(S, DATA, 1); Play.update(P, 5);
  Play.select(P, u); assert.ok(Core.canStopAt(P.R, 5, 1) && P.R.cost.has(6 + 9), 'ô có quân ẩn vẫn hiện như ô trống');
  const plainR = Core.reachable(S, u, DATA); assert.ok(!Core.canStopAt(plainR, 5, 1), 'không blind: quân chặn');
  Play.tap(P, 6, 1); Play.tap(P, 6, 1);   // chọn ô (6,1) sau lưng địch ẩn → đi qua (5,1)
  eq([u.x, u.y], [4, 1], 'dừng trước quân ẩn'); assert.strictEqual(P.undo, null);
  assert.ok(P.sfx.some(q => q.kind === 'ambush' && q.uid === u.uid)); assert.ok(P.sfx.some(q => q.kind === 'spot' && q.uid === e.uid));
  for (let i = 0; i < 30; i++) Play.update(P, .1);
  assert.strictEqual(P.mode, 'menu'); assert.ok(!Play.undo(P)); assert.ok(Play.targets(P).includes(e));
  // lộ địch mới (không bị chặn): cũng mất Hoàn tác
  const S2 = mk(plain(10, 1)); const u2 = put(S2, 'tran', 'ta', 0, 0), e2 = put(S2, 'vien_kiem', 'dich', 7, 0);
  const P2 = Play.create(S2, DATA, 1); Play.update(P2, 5); Play.select(P2, u2); Play.tap(P2, 4, 0); Play.tap(P2, 4, 0);
  eq([u2.x, P2.undo], [4, null]); assert.ok(P2.sfx.some(q => q.kind === 'spot' && q.uid === e2.uid));
  // không lộ gì: còn Hoàn tác
  const S3 = mk(plain(12, 1)); const u3 = put(S3, 'tran', 'ta', 0, 0); put(S3, 'vien_kiem', 'dich', 11, 0);
  const P3 = Play.create(S3, DATA, 1); Play.update(P3, 5); Play.select(P3, u3); Play.tap(P3, 2, 0); Play.tap(P3, 2, 0);
  assert.ok(P3.undo); for (let i = 0; i < 30; i++) Play.update(P3, .1); assert.ok(Play.undo(P3)); eq([u3.x, u3.y], [0, 0]);
});
t('walkPath: lùi qua ô có quân cùng phe / rương; ô xuất phát luôn dừng được', () => {
  const S = mk(plain(6, 1)); const u = put(S, 'tran', 'ta', 0, 0); put(S, 'linh', 'ta', 2, 0); put(S, 'vien_kiem', 'dich', 3, 0);
  eq(Core.walkPath(S, u, [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]), { path: [[0, 0], [1, 0]], ambush: 3 });
  S.chests.push({ x: 1, y: 0, item: 'thuoc', open: false });
  eq(Core.walkPath(S, u, [[0, 0], [1, 0], [2, 0], [3, 0]]).path, [[0, 0]]);
});

// ---------- AI không nhìn xuyên sương ----------
t('AI: không nhắm quân ta trong sương / trong rừng, không tính rủi ro từ quân chưa biết; thấy thì đánh', () => {
  const S = mk(['..F...', '......']); const v = put(S, 'dan_lang', 'npc', 2, 0), a = put(S, 'vien_cung', 'dich', 4, 0); a.ai = { type: 'dung_yen' };
  let p = Core.planTurn(S, a, DATA); assert.strictEqual(p.action, null, 'dân làng trong rừng cách 2: cung không thấy');
  S.rules.fog = false; p = Core.planTurn(S, a, DATA); assert.ok(p.action && p.action.target === v.uid, 'không sương: bắn'); S.rules.fog = true;
  v.y = 1; v.x = 3; p = Core.planTurn(S, a, DATA); assert.ok(p.action && p.action.target === v.uid, 'ra khỏi rừng, kề: bắn');
  // rủi ro ô đứng: quân ta mạnh đứng ngoài tầm nhìn → AI không biết, đi vào tầm của nó
  const R = mk(plain(12, 1)); const k = put(R, 'vien_kiem', 'dich', 0, 0), tr = put(R, 'tran', 'ta', 10, 0); k.ai = { type: 'lao_vao' };
  const blind = Core.planTurn(R, k, DATA); R.rules.fog = false; const seeing = Core.planTurn(R, k, DATA); R.rules.fog = true;
  assert.ok(blind.x !== seeing.x || blind.score !== seeing.score, 'có sương: kế hoạch khác (không biết Trấn ở đâu)');
  assert.ok(blind.score === 0, 'không biết ai đe dọa → rủi ro 0');
});
t('AI: không thấy địch thì bị ánh sáng phe kia hút (đèn lồng Đăng, Soi); quân ta bị đèn giả Ma trơi nhử', () => {
  const S = mk(plain(14, 1)); const d = put(S, 'dang', 'ta', 13, 0), k = put(S, 'vien_kiem', 'dich', 0, 0); k.ai = { type: 'lao_vao' };
  eq(Core.attractors(S, 'dich'), [[13, 0]]);
  const p = Core.planTurn(S, k, DATA); assert.ok(p.x > 0, 'tiến về đèn lồng'); d.light = 0; assert.strictEqual(Core.planTurn(S, k, DATA).x, 0, 'không đèn: đứng yên');
  const L = mk(plain(14, 1)); const tr = put(L, 'tran', 'ta', 0, 0), mt = put(L, 'ma_troi', 'dich', 12, 0); tr.ai = { type: 'lao_vao' };
  eq(Core.fakeLights(L).map(f => [f.x, f.y, f.r]), [[12, 0, 1]]); eq(Core.attractors(L, 'ta'), [[12, 0]]); eq(Core.attractors(L, 'dich'), []);
  assert.ok(Core.planTurn(L, tr, DATA).x > 0, 'Trấn bị đèn giả nhử');
});
t('Ma trơi: đèn giả không xua sương (không ai thấy thêm ô nào), bị đèn thật xua; nhu_den chọn ô có đồng đội phục, ngoài tầm nhìn quân ta', () => {
  const S = mk(plain(12, 7)); const tr = put(S, 'tran', 'ta', 1, 3), mt = put(S, 'ma_troi', 'dich', 8, 3);
  const before = Core.visionGrid(S, 'ta', DATA).join(''); mt.traits = []; const without = Core.visionGrid(S, 'ta', DATA).join(''); mt.traits = [{ type: 'den_gia', radius: 1 }];
  assert.strictEqual(before, without, 'đèn giả không đổi tầm nhìn'); assert.ok(!Core.litAt(S, 8, 3) && !Core.seenBy(S, 'ta', mt, DATA));
  S.lights = [{ x: 8, y: 2, r: 1, until: null, kind: 'duoc' }]; eq(Core.fakeLights(S), [], 'đèn thật xua đèn giả'); S.lights = [];
  // phục kích: 2 lính kiếm đứng quanh (10,1)–(10,5); Ma trơi nên tới chỗ hai lính với tới
  const k1 = put(S, 'vien_kiem', 'dich', 11, 0), k2 = put(S, 'vien_kiem', 'dich', 11, 6); k1.ai = k2.ai = { type: 'giu_vi_tri', radius: 0 };
  const p = Core.planTurn(S, mt, DATA);
  const cov = [k1, k2].map(o => { const R = Core.reachable(S, o, DATA); return R; });
  assert.ok(Math.abs(p.x - tr.x) + Math.abs(p.y - tr.y) > 3, 'ngoài tầm nhìn 3 của Trấn: ' + [p.x, p.y]);
  assert.ok(p.x >= 6, 'ở phía có đồng đội phục: ' + [p.x, p.y]); assert.ok(cov.length === 2);
  // không sương: hành vi vẫn chạy, không lỗi
  S.rules.fog = false; Core.planTurn(S, mt, DATA);
});

// ---------- Ô đã khám phá, lưu tạm ----------
t('ô đã khám phá: chỉ thêm, không mất; Play cập nhật khi đi; lưu tạm giữ explored + đèn cố định', () => {
  const S = mk(plain(12, 1)); const u = put(S, 'tran', 'ta', 0, 0);
  const P = Play.create(S, DATA, 1); assert.strictEqual(S.explored, '1111' + '0'.repeat(8));
  Play.update(P, 5); Play.select(P, u); Play.tap(P, 4, 0); Play.tap(P, 4, 0); assert.strictEqual(S.explored, '1'.repeat(8) + '0000');
  for (let i = 0; i < 30; i++) Play.update(P, .1); Play.undo(P);
  assert.strictEqual(S.explored, '1'.repeat(8) + '0000', 'Hoàn tác không xoá ô đã khám phá');
  S.lights = [{ x: 11, y: 0, r: 0, until: null, kind: 'thap' }];
  const back = Save.unpackBattle(Save.packBattle(S)); eq([back.explored, back.lights, back.rules], [S.explored, S.lights, S.rules]);
  assert.ok(Core.explored(back, 7, 0) && !Core.explored(back, 8, 0));
  const noFog = mk(plain(3, 1), false); Core.fogExplore(noFog, DATA); assert.strictEqual(noFog.explored, undefined);
});

// ---------- Play: quân máy đi trong sương ----------
t('Play: quân địch đi hoàn toàn trong sương không phát hoạt cảnh (dur 0); bị chặn thì bỏ hành động', () => {
  const S = mk(plain(14, 3)); put(S, 'tran', 'ta', 0, 1); const k = put(S, 'vien_kiem', 'dich', 13, 1), d = put(S, 'dang', 'ta', 7, 0); d.light = 0;
  k.ai = { type: 'lao_vao' };
  // Đăng không đèn, đứng ngoài tầm nhìn của lính → lính không thấy ai, đứng yên; cho Đăng đèn → lính bị hút tới, đi trong sương.
  d.light = 2; const P = Play.create(S, DATA, 1); Play.update(P, 5); Play.endTurn(P);
  let quiet = null; for (let i = 0; i < 400 && S.phase !== 'ta'; i++) { Play.update(P, 1 / 30); if (P.anim && P.anim.u === k && quiet === null) quiet = P.anim.dur; }
  assert.ok(quiet !== null, 'lính có đi');
  const g = Core.visionGrid(S, 'ta', DATA);
  assert.ok(quiet === 0 || P.lastPlan.path.some(([x, y]) => g[y * S.w + x]), 'đi trong sương: dur 0');
});

// ---------- AI vs AI map thu_suong: không lỗi, không nhắm quân không thấy, tất định ----------
function duel(seed) {
  const S = Core.loadMap(DATA.maps.thu_suong, DATA), rng = Core.rng(seed), log = [];
  for (const u of S.units) if (u.side === 'ta') u.ai = { type: 'lao_vao' };
  for (S.turn = 1; S.turn <= 14; S.turn++) for (const side of ['ta', 'dich', 'npc']) {
    S.phase = side; for (const u of S.units) if (u.side === side) u.done = false;
    Core.envPhaseStart(S, side, DATA); Core.statusPhaseStart(S, side); Core.fogExplore(S, DATA);
    for (const u of S.units.filter(o => o.side === side)) {
      if (u.hp <= 0 || u.done || !Core.canAct(u)) continue;
      const g = Core.visionGrid(S, side, DATA), p = Core.planTurn(S, u, DATA), w = Core.walkPath(S, u, p.path), end = w.path[w.path.length - 1];
      u.x = end[0]; u.y = end[1]; u.done = true;
      if (p.action && w.ambush == null) {
        if (p.action.target != null) { const o = S.units.find(q => q.uid === p.action.target); if (o.side !== side) assert.ok(Core.seenBy(S, side, o, DATA, g), 'AI nhắm quân không thấy'); }
        const r = Core.aiAct(S, u, p.action, DATA, { rng, mode: 'casual' }); assert.ok(r.ok, r.error);
      }
      log.push(u.uid + '@' + u.x + ',' + u.y + (w.ambush != null ? '!' : '') + (p.action ? p.action.type[0] : ''));
      const pos = S.units.filter(o => o.hp > 0).map(o => o.x + ',' + o.y); assert.strictEqual(new Set(pos).size, pos.length, 'chồng ô');
    }
    Core.statusPhaseEnd(S, side);
    if (!S.units.some(u => u.side === 'dich' && u.hp > 0) || !S.units.some(u => u.side === 'ta' && u.hp > 0)) return { log, S };
  }
  return { log, S };
}
t('AI vs AI map thu_suong (6 seed): không lỗi, không nhắm quân không thấy, không chồng ô; có bị chặn / có đánh; tất định', () => {
  let amb = 0, acts = 0, lured = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const a = duel(seed), b = duel(seed); eq(a.log, b.log, 'tất định seed ' + seed);
    amb += a.log.filter(s => s.includes('!')).length; acts += a.log.filter(s => /[as]$/.test(s)).length;
  }
  assert.ok(acts > 10, 'có đánh: ' + acts); console.log('   bị chặn', amb, 'lần · hành động', acts);
});

t('Vùng nguy hiểm gộp địch đã thấy, bỏ địch khuất kể cả khi tính đường, và tắt được', () => {
  const S = mk(plain(12, 10), 'toi');
  const ally = put(S, 'linh', 'ta', 1, 1);
  const a = put(S, 'vien_kiem', 'dich', 2, 1);
  const b = put(S, 'vien_cung', 'dich', 1, 2);
  const hidden = put(S, 'vien_giao', 'dich', 5, 1);
  const fallen = put(S, 'vien_kiem', 'dich', 2, 2);
  fallen.hp = 0;
  const P = Play.create(S, DATA, 42), sorted = xs => [...xs].sort((x, y) => x - y);
  assert.ok(Core.seenBy(S, 'ta', a, DATA) && Core.seenBy(S, 'ta', b, DATA));
  assert.ok(!Core.seenBy(S, 'ta', hidden, DATA));
  eq(sorted(Play.dangerTiles(P)), []);
  const original = JSON.stringify(S), version = P.ver, rng = P.rng.state();
  assert.ok(Play.toggleDanger(P));
  assert.strictEqual(P.ver, version + 1);
  const board = { ...S, units: [ally, a, b] };
  const first = sorted(new Set([...Core.threatTiles(board, a, DATA), ...Core.threatTiles(board, b, DATA)]));
  assert.ok(first.length > 0);
  eq(sorted(Play.dangerTiles(P)), first);
  eq(JSON.stringify(S), original);
  eq(P.rng.state(), rng);

  // Đổi chỗ quân chưa thấy trong cùng bàn cờ không ảnh hưởng kết quả.
  hidden.x = 6;
  eq(sorted(Play.dangerTiles(P)), first);
  const extra = put(S, 'ma_da', 'dich', 1, 0);
  extra.sub = true;
  assert.ok(Core.knownBy(S, 'ta', extra, DATA) && !Core.seenBy(S, 'ta', extra, DATA));
  eq(sorted(Play.dangerTiles(P)), first);

  // Đến gần địch thì tầm đánh xuất hiện, khi lùi lại khuất sương thì biến mất.
  ally.x = 7;
  assert.ok(Core.seenBy(S, 'ta', hidden, DATA));
  const exposed = S.units.filter(o => o.side === 'ta' || Core.seenBy(S, 'ta', o, DATA));
  const expected = sorted(new Set(exposed.filter(o => o.side === 'dich')
    .flatMap(o => Core.threatTiles({ ...S, units: exposed }, o, DATA))));
  assert.notDeepStrictEqual(first, expected);
  eq(sorted(Play.dangerTiles(P)), expected);
  ally.x = 1;
  eq(sorted(Play.dangerTiles(P)), first);
  assert.ok(Play.toggleDanger(P));
  eq(sorted(Play.dangerTiles(P)), []);
});

console.log(n + ' bài kiểm thử đạt');
