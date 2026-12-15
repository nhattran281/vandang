// Kiểm thử Lời phét của Cuội (TN2, chốt 15/12/2026) không cần trình duyệt: node tools/test_phet.js
// Các loại lời cược (35-phet), ghi chép trong trận đánh, thưởng Dầu Đa Thần khi hết chương, dữ liệu chapters.json + chữ vi/en.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const { Core, Save } = vm.runInNewContext(['34-core.js', '35-status.js', '35-suong.js', '35-thap.js', '35-phet.js', '36-combat.js', '36-play.js', '37-skills.js', '37-items.js', '38-ai.js', '39-level.js', '39-save.js'].map(src).join('\n') + '\n({ Core, Save })', {});
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATA = { terrain: rd('data/terrain.json'), units: rd('data/units.json'), classes: rd('data/classes.json'), weapons: rd('data/weapons.json'), skills: rd('data/skills.json'), status: rd('data/status.json'), ai: rd('data/ai.json'), items: rd('data/items.json'), maps: {} };
for (const f of fs.readdirSync(path.join(ROOT, 'data/maps'))) if (f.endsWith('.json')) { const m = rd('data/maps/' + f); DATA.maps[m.id] = m; }
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const clone = o => JSON.parse(JSON.stringify(o));
const S0 = () => Core.loadMap(DATA.maps.thu, DATA);
const ta = S => S.units.find(u => u.side === 'ta'), foe = S => S.units.find(u => u.side === 'dich');
const st = (S, b, end) => Core.phetState(S, b, end);

t('dữ liệu: Ch.2–8 mỗi chương 2 lời, hợp lệ, đủ chữ vi + en ≤ 140 ký tự', () => {
  const CH = rd('data/chapters.json'), I = { vi: rd('data/i18n/vi.json'), en: rd('data/i18n/en.json') };
  let total = 0;
  for (const ch of CH.chapters) {
    eq(Core.validateBets(ch, []), [], ch.id);
    const k = (ch.bets || []).length; total += k;
    assert.strictEqual(k, ch.id === 'ch1' ? 0 : 2, ch.id + ' số lời cược');
    for (let i = 0; i < k; i++) for (const l in I) for (const key of [`phet.${ch.id}.${i}`, `phet.${ch.id}.${i}.miss`]) {
      assert.ok(typeof I[l][key] === 'string' && I[l][key].length > 0 && I[l][key].length <= 140, `${l} ${key}`);
    }
  }
  assert.strictEqual(total, 14);
  for (const l in I) for (const k of ['phet.title', 'phet.optional', 'phet.stamp', 'phet.oil', 'phet.count', 'phet.st.ok', 'phet.st.fail', 'phet.st.keep', 'phet.st.open']) assert.ok(I[l][k], `${l} ${k}`);
  const bad = { id: 'x', bets: [{ type: 'la' }, { type: 'pulls' }, { type: 'alive', tpl: 'a' }] };
  assert.strictEqual(Core.validateBets(bad, []).length, 3, 'bắt được lời cược sai');
});

t('loại giữ: pulls, noHit, noFall, noEscape, turns', () => {
  const S = S0(), u = ta(S), e = foe(S);
  for (const b of [{ type: 'pulls', max: 0 }, { type: 'noHit', tpl: u.tpl }, { type: 'noFall' }, { type: 'noEscape' }, { type: 'turns', max: 3 }]) {
    eq([st(S, b), st(S, b, true)], ['keep', 'ok'], b.type + ' chưa hỏng');
  }
  Core.phetNote(S, [{ hit: true, from: e.uid, to: u.uid, targetHp: 5 }], { pull: { uid: u.uid } });
  eq([st(S, { type: 'pulls', max: 0 }), st(S, { type: 'pulls', max: 1 }), st(S, { type: 'noHit', tpl: u.tpl }, true)], ['fail', 'keep', 'fail']);
  Core.phetNote(S, [{ hit: false, from: e.uid, to: u.uid, targetHp: 5 }]);
  assert.strictEqual(S.phet.hit[u.tpl], 1, 'đòn trượt không tính');
  u.retreated = true; eq([st(S, { type: 'noFall' }, true), st(S, { type: 'noFall', tpl: 'khong_co' }, true)], ['fail', 'ok']);
  e.escaped = true; assert.strictEqual(st(S, { type: 'noEscape' }), 'fail');
  S.turn = 4; eq([st(S, { type: 'turns', max: 3 }, true), st(S, { type: 'turns', max: 4 }, true)], ['fail', 'ok']);
});

t('loại làm được: alive, kill, phepxua', () => {
  const S = S0(), u = ta(S), es = S.units.filter(o => o.side === 'dich'), tp = es[0].tpl, same = es.filter(o => o.tpl === tp).length;
  eq([st(S, { type: 'alive', tpl: tp, min: same }), st(S, { type: 'alive', tpl: tp, min: same }, true)], ['open', 'ok']);
  eq(st(S, { type: 'alive', tpl: tp, min: same + 1 }, true), 'fail');
  const k = { type: 'kill', tpl: es[0].tpl, by: u.tpl };
  eq([st(S, k), st(S, k, true)], ['open', 'fail'], 'chưa hạ = hỏng khi hết trận');
  Core.phetNote(S, [{ hit: true, from: u.uid, to: es[0].uid, targetHp: 0 }]);
  eq([st(S, k), st(S, Object.assign({}, k, { by: 'nguoi_khac' }))], ['ok', 'fail']);
  Core.phetNote(S, [{ hit: true, from: es[0].uid, to: es[0].uid, targetHp: 0 }]);
  assert.strictEqual(S.phet.kill[es[0].tpl], u.tpl, 'chỉ ghi lần hạ đầu');
  const p = { type: 'phepxua', tpl: 'ho_tinh' };
  eq([st(S, p), st(S, p, true)], ['open', 'fail']);
  S.phepxua = { ho_tinh: true }; eq(st(S, p, true), 'ok');
  eq(Core.phetEnd(S, [k, p, { type: 'turns', max: 0 }]), [1, 1, 0]);
});

t('trận đánh thật ghi đòn trúng vào S.phet, lưu tạm giữ S.phet', () => {
  const S = S0(), u = ta(S), e = foe(S);
  u.x = e.x - 1; u.y = e.y;
  for (let seed = 1; seed < 40 && !(S.phet && Object.keys(S.phet.hit).length); seed++) {
    const a = clone(u); Core.fight(e, u, { seed, S, data: DATA, distance: 1 }); Object.assign(u, a, { hp: a.hp });
  }
  assert.ok(S.phet && Object.values(S.phet.hit).some(v => v > 0), 'có đòn trúng quân ta');
  const keep = clone(S.phet), P = Save.unpackBattle(Save.packBattle(S));
  eq(P.phet, keep, 'S.phet đi theo lưu tạm');
});

t('hết chương: lời thành lần đầu +1 giọt (trần 3), không cộng lại lần hai, đếm x/14', () => {
  const D = Object.assign({}, DATA, { chapters: { chapters: [{ id: 'thu', map: 'thu', win: 'rout', bets: [{ type: 'noEscape' }, { type: 'turns', max: 0 }] }, { id: 'hanhvi', map: 'hanhvi', win: 'rout' }] } });
  const C = Object.assign(Save.newCampaign(D, { seed: 5 }), { lantern: true, oil: 1 }), r = Save.startChapter(C, D);
  const N = Save.finishChapter(C, r.S, D);
  eq([N.phet, N.record[N.record.length - 1].phet, Save.oilOf(N)], [{ thu: [1, 0] }, [1, 0], 2]);
  eq(Save.phetCount(N, D), { n: 1, all: 2 });
  const N2 = Save.finishChapter(Object.assign(clone(N), { chapter: 0 }), r.S, D);
  eq([N2.phet.thu, Save.oilOf(N2)], [[1, 0], 2], 'thắng lại chương: không cộng lời đã thành');
  const N3 = Save.finishChapter(Object.assign(clone(C), { oil: 3 }), r.S, D); assert.strictEqual(Save.oilOf(N3), 3, 'trần 3');
  const N4 = Save.finishChapter(Object.assign(clone(C), { lantern: false, oil: 0 }), r.S, D); eq([N4.phet.thu, N4.oil | 0], [[1, 0], 0], 'chưa có đèn: ghi lời nhưng không có dầu');
});

console.log(`${n} test đạt`);
