// Kiểm thử thời lượng Timeline kỹ năng (tuần 7 mục 2, GDD 1.1 luật "sống") không cần trình duyệt: node tools/test_skillfx.js
// - Mỗi kỹ năng không trận: Timeline (Anim.buildCast) paused, dài đúng Play.castBeats(id).dur = P.cast.dur; mốc tác động đúng CAST_IMPACT.
// - Hỏa (có trận): rãnh kỹ năng chồng lên Timeline trận mà không kéo dài trận (vẫn = P.battle.dur); luồng lửa tới đích đúng lúc trúng.
// - Dùng kỹ năng qua Play: logic chốt ngay (tài nguyên, nhật ký), P.cast chỉ là thời gian hiển thị, không gọi RNG; xong mới hết lượt.
// - Quân máy dùng kỹ năng không trận: x1/x2/x4 có hiệu ứng, số khung rút ngắn theo tốc độ; Bỏ qua thì không có khung nào; kết quả + RNG như nhau.
// - Tất định: cùng chuỗi dt → cùng giá trị từng khung.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const rd = p => JSON.parse(src(p));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), chapters: rd('data/chapters.json'), maps: {} };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
const ctx = { requestAnimationFrame: () => 0, cancelAnimationFrame: () => {}, setTimeout: () => 0, clearTimeout: () => {}, console, performance: { now: () => 0 }, Date };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(src('vendor/gsap.min.js'), ctx);
const game = ['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js', '54-anim.js'].map(f => src('src/' + f)).join('\n');
const { Core, Play, Anim } = vm.runInContext(game + '\n({ Core, Play, Anim })', ctx);

const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const near = (a, b, e = 1e-6, m) => assert.ok(Math.abs(a - b) <= e, (m || '') + ` ${a} ≠ ${b}`);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const place = (x, y) => ({ x: x * 2, y: 0, z: y * 2 });
const mk = terrain => { const S = Core.loadMap({ id: 'tmp', terrain, height: terrain.map(r => '0'.repeat(r.length)) }, DATA); S.rules = {}; return S; };
const put = (S, tpl, side, x, y) => { const u = Core.makeUnit(tpl, DATA, side, x, y, S.units.length + 1); S.units.push(u); return u; };
const mkP = (S, seed = 7) => { const P = Play.create(S, DATA, seed); Play.update(P, 5); return P; };
const toMenu = (P, x, y) => { Play.tap(P, x, y); Play.tap(P, x, y); Play.tap(P, x, y); Play.update(P, 1); assert.strictEqual(P.mode, 'menu'); };
const SK = DATA.skills.skills, TM = Play.TIMING;
const noDamage = Object.keys(SK).filter(id => !SK[id].effects.some(e => e.type === 'damage'));
// Một bàn nhỏ: Đăng (0,1), Linh (0,0), Cuội (1,0), lính kiếm (1,1) kề Đăng, Ma da trên nước (3,1).
function board() {
  const S = mk(['....~~', '....~~', '......']);
  const d = put(S, 'dang', 'ta', 0, 1), l = put(S, 'linh', 'ta', 0, 0), c = put(S, 'cuoi', 'ta', 1, 0), e = put(S, 'vien_kiem', 'dich', 1, 1), m = put(S, 'ma_da', 'dich', 4, 1);
  for (const u of [d, l, c]) u.stats.mov = 0;
  return { S, d, l, c, e, m };
}

t('mọi kỹ năng có nhịp: castBeats(id) = { ti: CAST_IMPACT, dur: CAST[id] } (thiếu thì CAST._); tác động trước khi hết', () => {
  for (const id of Object.keys(SK)) {
    const B = Play.castBeats(id); assert.strictEqual(B.ti, TM.CAST_IMPACT); assert.strictEqual(B.dur, TM.CAST[id] || TM.CAST._);
    assert.ok(B.ti + .3 < B.dur, id + ': cần chỗ cho tác động + tắt dần');
  }
  for (const id of ['soi', 'tran', 'ho', 'hat_xam', 'noi_phet', 've_khich']) assert.ok(TM.CAST[id], 'thiếu nhịp riêng cho ' + id);
});

t('Timeline kỹ năng không trận: paused, dài đúng P.cast.dur cho từng kỹ năng; tác động (imp) bật đúng mốc ti; cuối Timeline mọi dấu hiệu tắt (fade = 0)', () => {
  for (const id of noDamage) {
    const B = Play.castBeats(id), effects = SK[id].effects.map(e => Object.assign({}, e, { applied: false }));
    const { tl, V } = Anim.buildCast({ skill: id, u: {}, tg: {}, x: 0, y: 0, ux: 0, uy: 0, effects, t: 0, dur: B.dur, ti: B.ti });
    assert.ok(tl.paused(), id); near(tl.duration(), B.dur, 1e-9, id + ' độ dài');
    tl.render(0, false, true); assert.strictEqual(V.imp, 0, id); near(V.k, 0, 1e-9);
    tl.totalTime(B.ti - 1e-3); assert.strictEqual(V.imp, 0, id + ' trước mốc');
    tl.totalTime(B.ti + 1e-3); assert.strictEqual(V.imp, 1, id + ' sau mốc');
    tl.totalTime(B.dur); near(V.k, 1, 1e-6, id); near(V.fade, 0, 1e-6, id + ' fade'); assert.strictEqual(V.cast, -1, id + ' hết vung');
    tl.kill();
  }
});

t('rãnh riêng từng kỹ năng chạy đúng chỗ: Soi quầng + vòng; Trấn sóng + đẩy rồi về ô, choáng chỉ khi gặp Ma; Hộ khiên; Hát Xẩm nốt; Nói Phét chữ; Vè Khích vòng + mũi tên', () => {
  const at = (id, tt, effects) => { const B = Play.castBeats(id), C = Anim.buildCast({ skill: id, effects: effects || SK[id].effects.map(e => Object.assign({}, e)), dur: B.dur, ti: B.ti }); C.tl.render(tt, false, true); const v = Object.assign({}, C.V); C.tl.kill(); return v; };
  const ti = TM.CAST_IMPACT;
  let v = at('soi', ti + .2); assert.ok(v.glow > .9 && v.ring > 0 && v.ring < 1);
  // Trấn (tuần 8 mục 2): bị chặn → nảy ra rồi về ô (push); đẩy được → trượt sang ô mới (slide 0 → 1, giữ 1); Trói → nảy nhỏ.
  const blocked = [{ type: 'push', dist: 1, moved: false, why: 'unit', bump: 2, applied: true }, { type: 'status', id: 'choang', applied: true }];
  v = at('tran', ti + .1, blocked); assert.ok(v.wave > .5 && v.push > .6 && v.stun > 0 && v.slide === -1);
  v = at('tran', TM.CAST.tran, blocked); near(v.push, 0, 1e-6, 'Trấn bị chặn: về ô');
  const moved = [{ type: 'push', dist: 1, moved: true, from: [1, 1], to: [1, 2], applied: true }, { type: 'status', id: 'choang', skipped: true }];
  v = at('tran', ti - .01, moved); assert.ok(v.slide <= 0); v = at('tran', ti + .13, moved); assert.ok(v.slide > .5 && v.slide < 1 && v.push === 0);
  v = at('tran', TM.CAST.tran, moved); near(v.slide, 1, 1e-6, 'đã sang ô mới'); assert.strictEqual(v.stun, 0, 'không phải Ma: không choáng');
  v = at('tran', ti + .1, [{ type: 'push', dist: 1, moved: false, why: 'rooted', bump: 0, applied: false }]); assert.ok(v.push > 0 && v.push <= .25, 'Trói: nảy nhỏ');
  v = at('tran', ti + .3, [{ type: 'push', dist: 1, moved: false, why: 'unit', bump: 2 }, { type: 'status', id: 'choang', applied: false, blocked: 'noStatus' }]); assert.strictEqual(v.stun, 0, 'noStatus: không vẽ choáng');
  v = at('ho', ti + .3); assert.ok(v.shield > .9 && v.pulse > 0);
  v = at('hat_xam', ti); assert.ok(v.notes > 0 && v.notes < 1); v = at('hat_xam', ti + .5); assert.ok(v.lift > .9);
  v = at('noi_phet', ti + .1); near(v.words, 1, 1e-6); v = at('noi_phet', ti + .4); assert.ok(v.daze > .9);
  v = at('ve_khich', ti + .7); assert.ok(v.up > .9 && v.ring > .9);
});

t('Hỏa: rãnh kỹ năng nằm trong Timeline trận, độ dài vẫn = P.battle.dur; luồng lửa tới đích đúng lúc trúng; Bỏng chỉ khi trúng', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const { S, d, e } = board(), P = mkP(S, seed); toMenu(P, 0, 1); Play.skillMenu(P); Play.pickSkill(P, 'hoa'); Play.tap(P, 1, 1); Play.tap(P, 1, 1);
    const b = P.battle; assert.ok(b && b.skill === 'hoa' && b.effects, 'Hỏa phát như trận, mang effects');
    assert.strictEqual(b.dur, Play.beats(b.res).dur, 'độ dài trận không đổi');
    Anim.sync(P, place); const tl = Anim.timelines().battle; near(tl.duration(), b.dur, 1e-9, 'Timeline trận');
    const B = Play.beats(b.res), s0 = B.strikes[0];
    b.t = s0.ti - .05; Anim.sync(P, place); let k = Anim.battleSkill(P); assert.ok(k.stream > .5 && k.stream < 1);
    b.t = s0.ti + s0.stop + .4; Anim.sync(P, place); k = Anim.battleSkill(P); near(k.stream, 1, 1e-6); assert.strictEqual(k.burn > .9, b.res.strikes[0].hit && b.d.hp > 0, 'Bỏng ⇔ trúng mà còn sống');
    assert.strictEqual(k.fire, 0, 'ô đồng không cháy');
    b.t = b.dur; Anim.sync(P, place); k = Anim.battleSkill(P); near(k.burn, 0, 1e-6); near(k.fire, 0, 1e-6);
    Anim.reset();
  }
});

t('qua Play: logic chốt ngay, P.cast = thời gian hiển thị (dur = castBeats), không gọi RNG; bận trong lúc phát; xong mới hết lượt', () => {
  for (const [id, who, tx, ty] of [['soi', 'dang', 1, 2], ['tran', 'dang', 1, 1], ['ho', 'dang', 0, 0], ['noi_phet', 'cuoi', 1, 1], ['ve_khich', 'cuoi', 1, 0], ['hat_xam', 'cuoi', 0, 0]]) {
    const { S, d, l, c } = board(); const u = who === 'dang' ? d : c; for (const o of [d, l, c]) if (o !== u) o.done = true;
    if (id === 'hat_xam') { l.done = true; }
    const P = mkP(S); toMenu(P, u.x, u.y); assert.ok(Play.skillMenu(P), id); assert.ok(Play.pickSkill(P, id), id + ' chọn được'); Play.tap(P, tx, ty); Play.tap(P, tx, ty);
    const res = JSON.stringify(u.res), rng = P.rng.state ? P.rng.state() : null;
    assert.ok(P.cast && P.cast.skill === id && !P.battle, id + ': có P.cast, không trận'); assert.strictEqual(P.cast.dur, Play.castBeats(id).dur);
    assert.ok(Play.busy(P) && u.done && P.S.phase === 'ta');
    assert.strictEqual(Play.tap(P, 0, 2), 'ban', 'đang phát thì không nhận chạm');
    let frames = 0; Anim.sync(P, place); near(Anim.timelines().cast.duration(), P.cast.dur, 1e-9, id + ' Timeline = P.cast.dur');
    while (P.cast && frames < 400) { Play.update(P, 1 / 60); Anim.sync(P, place); frames++; }
    assert.strictEqual(frames, Math.ceil(Play.castBeats(id).dur * 60 - 1e-9), id + ' số khung = dur × 60');
    assert.strictEqual(JSON.stringify(u.res), res, 'phát hiệu ứng không đổi tài nguyên');
    if (rng !== null) eq(P.rng.state(), rng, 'không gọi RNG');
    if (id === 'hat_xam') { assert.strictEqual(P.S.phase, 'ta', 'Hát Xẩm: người được hát còn đi được → chưa hết lượt'); assert.ok(Play.ready(P, l)); }   // tuần 8 mục 2
    else assert.strictEqual(P.S.phase, 'dich', id + ': hết quân ta → sang lượt địch sau khi phát');
    Anim.reset();
  }
});

t('tất định: cùng chuỗi dt → cùng giá trị Timeline kỹ năng từng khung; tua một lần = tua nhiều bước nhỏ', () => {
  const run = (step) => {
    const { S, d, l, c } = board(); l.done = true; c.done = true; const P = mkP(S); toMenu(P, 0, 1); Play.skillMenu(P); Play.pickSkill(P, 'tran'); Play.tap(P, 1, 1); Play.tap(P, 1, 1);
    const out = []; while (P.cast) { Play.update(P, step); Anim.sync(P, place); const v = Anim.cast(P); if (v) out.push([+v.t.toFixed(6), +v.wave.toFixed(6), +v.push.toFixed(6), +v.fade.toFixed(6)]); }
    Anim.reset(); return out;
  };
  eq(run(1 / 60), run(1 / 60));
  const { S, d, l, c } = board(); l.done = true; c.done = true; const P = mkP(S); toMenu(P, 0, 1); Play.skillMenu(P); Play.pickSkill(P, 'ho'); Play.tap(P, 0, 0); Play.tap(P, 0, 0);
  P.cast.t = .5; Anim.sync(P, place); const a = Object.assign({}, Anim.cast(P));
  Anim.reset(); P.cast.t = 0; Anim.sync(P, place); for (let i = 1; i <= 50; i++) { P.cast.t = i * .01; Anim.sync(P, place); }
  const b = Anim.cast(P); for (const k of ['shield', 'pulse', 'flare', 'fade', 'cast']) near(a[k], b[k], 1e-6, k); Anim.reset();
});

// Quân máy: y sư Viện hồi máu cho lính bị thương (kỹ năng không trận) ở lượt địch.
function aiHeal(ff) {
  const S = mk(['........', '........', '........']);
  const d = put(S, 'dang', 'ta', 7, 2); put(S, 'linh', 'ta', 7, 1);
  const k = put(S, 'vien_kiem', 'dich', 1, 1), y = put(S, 'vien_y', 'dich', 0, 1); k.hp = Math.max(1, k.hp - 8);
  const P = mkP(S, 11); Play.setSpeed(P, ff); Play.endTurn(P);
  let castFrames = 0, events = 0, seen = null;
  for (let i = 0; i < 4000 && P.S.phase !== 'ta'; i++) { Play.advance(P, 1 / 60); Anim.sync(P, place); if (Anim.cast(P)) { castFrames++; seen = Anim.cast(P).skill; } events += Anim.skillEvents(P).length; }
  const r = { castFrames, events, seen, hp: S.units.map(u => [u.uid, u.hp, u.x, u.y]), res: y.res, rng: P.rng.state ? P.rng.state() : null, phase: P.S.phase, lastAct: P.lastAct && P.lastAct.ok };
  Anim.reset(); return r;
}
t('quân máy dùng kỹ năng không trận (hồi máu): x1/x2/x4 có hiệu ứng, ngắn lại theo tốc độ; Bỏ qua không có khung, không mốc; kết quả + RNG như nhau', () => {
  const R = { 1: aiHeal(1), 2: aiHeal(2), 4: aiHeal(4), 0: aiHeal(0) };
  assert.strictEqual(R[1].seen, 'chua', 'y sư dùng Chữa (kỹ năng không trận) → có P.cast');
  const full = Math.ceil(Play.castBeats('chua').dur * 60 - 1e-9);
  assert.ok(Math.abs(R[1].castFrames - full) <= 1, `x1: ${R[1].castFrames} ≈ ${full}`);
  assert.ok(Math.abs(R[2].castFrames - Math.ceil(full / 2)) <= 1, `x2: ${R[2].castFrames}`);
  assert.ok(Math.abs(R[4].castFrames - Math.ceil(full / 4)) <= 1, `x4: ${R[4].castFrames}`);
  assert.strictEqual(R[0].castFrames, 0, 'Bỏ qua: không vẽ'); assert.strictEqual(R[0].events, 0, 'Bỏ qua: không âm thanh / hạt');
  assert.ok(R[1].events >= 2 && R[2].events === R[1].events && R[4].events === R[1].events);
  for (const f of [2, 4, 0]) { eq(R[f].hp, R[1].hp, 'HP/vị trí x' + f); eq(R[f].res, R[1].res); eq(R[f].rng, R[1].rng, 'RNG x' + f); assert.strictEqual(R[f].phase, 'ta'); }
});

t('tầng logic không biết tới phần vẽ kỹ năng: 34–39 không nhắc Anim / skillFX / SKFX; 57-skillfx không ghi vào logic', () => {
  for (const f of ['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-thap.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'])
    assert.ok(!/\bAnim\.|skillFX|SKFX|THREE\./.test(src('src/' + f).replace(/\/\/.*$/gm, '')), f);
  const fx = src('src/57-skillfx.js').replace(/\/\/.*$/gm, '');
  assert.ok(!/\.(hp|x|y|done|res|statuses)\s*=[^=]/.test(fx.replace(/\b(v|L|SKFX\.light|f|vu|vt)\.(x|y|z|lI|lx|ly|lz|lCol|alive|prio|size)\s*=/g, '')), 'không gán trạng thái đơn vị');
  assert.ok(!/P\.rng|Core\.rng|Core\.useSkill|Core\.fight/.test(fx), 'không gọi RNG / logic');
});

t('T13-10a: cả bảy chiêu có hình riêng, xác định theo nhịp, chế độ nhẹ không tăng số nét', () => {
  const fixture = vm.runInContext(src('src/57-skillfx.js') + `
  ({
    draw(id, lite) {
      R.lite = lite;
      const calls = [];
      const batch = key => ({ push: (...args) => calls.push([key, ...args]) });
      FX.alpha = batch('alpha');
      const A = batch('add'), SG = batch('line');
      const u = { x: 0, y: 0, side: 'ta' }, d = { x: 1, y: 0, side: 'dich' };
      const v = { u, x: 0, y: 0, z: 0, look: { scale: 1 } };
      const target = { u: d, x: 2, y: 0, z: 0, look: { scale: 1 } };
      const S = { units: [u, d] }, w = { x: 2, z: 0 };
      UNITS.views = [v, target];
      if (CHIEU_CAST[id]) {
        const action = { ti: .3, effects: [{ type: 'light', applied: true }, { type: 'buff', applied: true }] };
        const c = { t: .42, dur: .8, imp: 1, fade: .8, k: .6, pushFx: { moved: false, bump: 2 } };
        CHIEU_CAST[id](S, action, c, .42, A, SG, v, target, w, 0);
      } else {
        const action = { t: .42, res: { strikes: [{ hit: true }] },
          effects: [{ type: 'status', id: 'choang', applied: true }, { type: 'wall', x: 2, y: 0, applied: true }] };
        veChieuSatThuong(S, { battle: action }, .42, { skill: id, d }, A, SG);
      }
      return calls;
    },
  })`, vm.createContext({
    R: { lite: false }, FX: {}, UNITS: {}, TS: 2, PI: Math.PI, TAU: 2 * Math.PI,
    clamp: (x, min, max) => Math.max(min, Math.min(max, x)),
    lerp: (a, b, t) => a + (b - a) * t, denFlick: () => 1,
    tileWorld: (s, x, y) => ({ x: x * 2, z: y * 2 }), standY: () => 0, fogShow: () => true,
    Play: { beats: () => ({ strikes: [{ t0: 0, ti: .3, stop: 0 }] }) },
  }));
  const ids = ['tru_ta', 'da_lo', 'den_dan', 'tran_hoa', 'den_ho_menh', 'che_chan', 'yem_ho'];
  const signatures = new Set();
  for (const id of ids) {
    const full = fixture.draw(id, false), lite = fixture.draw(id, true);
    assert.ok(full.length > 0 && lite.length > 0 && lite.length <= full.length, id);
    assert.ok(full.every(row => row.slice(1).every(Number.isFinite)), id + ': tọa độ hữu hạn');
    eq(full, fixture.draw(id, false), id + ': tất định');
    signatures.add(JSON.stringify(full));
  }
  assert.strictEqual(signatures.size, ids.length);
});

console.log(n + ' bài kiểm thử đạt');
