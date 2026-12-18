// T13-20b · GDD 1.1 và 2.1 · Chạy bằng Node, ghi lệnh vẽ HUD trên canvas giả.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, test } = require('node:test');
const vm = require('node:vm');

const root = path.dirname(__dirname);
const seed = 42;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const data = { maps: {}, i18n: { vi: json('data/i18n/vi.json'), en: json('data/i18n/en.json') } };
for (const key of ['terrain', 'units', 'classes', 'weapons', 'skills', 'status', 'ai', 'items', 'chapters', 'nghi_chan']) {
  data[key] = json('data/' + key + '.json');
}
for (const file of fs.readdirSync(path.join(root, 'data/maps')).filter(f => f.endsWith('.json'))) {
  const map = json('data/maps/' + file);
  data.maps[map.id] = map;
}
const source = [
  '05-i18n', '34-core', '35-status', '35-suong', '35-thap', '35-trieu',
  '36-combat', '36-play', '37-skills', '37-items', '38-ai', '39-level',
  '39-save', '72-hud', '73-hud-nghi', '75-hud-gon', '76-hud-ngang',
].map(file => read('src/' + file + '.js')).join('\n');
const load = new vm.Script(source + '\n({ HUD, I18N, Core, Play, Save, T })');

function setup(lang) {
  const G = {};
  const texts = [], rects = [], shapes = [], baseActions = [], prefs = new Map();
  let pathOps = [];
  const sandbox = {
    R: { dpr: 1, dw: 390, dh: 844, cssH: 844, safe: [0, 47, 0, 34] },
    G, DATA: data, HASH: {}, PI: Math.PI, TAU: Math.PI * 2,
    Anim: { battle: () => null, cast: () => null, battleSkill: () => null },
    Icons: { has: () => false, draw: () => false, segs: () => 0, segsWidth: () => 0, fx: () => null },
    cutLine: () => null,
    localStorage: { getItem: key => prefs.get(key) ?? null, setItem: (key, value) => prefs.set(key, value) },
    hudAction(act) {
      baseActions.push(act);
      return true;
    },
  };
  const { HUD, I18N, Core, Play, Save, T } = load.runInNewContext(sandbox);
  I18N.load(data.i18n);
  I18N.setLang(lang);
  const campaign = Save.newCampaign(data, { seed });
  const { S, seed: chapterSeed } = Save.startChapter(campaign, data);
  const P = Play.create(S, data, chapterSeed);
  P.banner = null;
  Object.assign(G, { play: P, map: S, campaign, chapter: Save.chapterOf(campaign, data) });

  const canvas = {
    clearRect() { texts.length = 0; rects.length = 0; shapes.length = 0; },
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: this.fillStyle }); },
    measureText: text => ({ width: String(text).length * 7 }),
    fillText: (text, x) => texts.push({ text: String(text), x }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    beginPath() { pathOps = []; },
    moveTo() { pathOps.push('điểm đầu'); },
    lineTo() { pathOps.push('đoạn'); },
    arc() { pathOps.push('cung'); },
    fill() { shapes.push({ color: this.fillStyle, ops: pathOps.slice() }); },
    closePath() {}, rect() {}, clip() {}, stroke() {}, strokeRect() {}, strokeText() {},
    save() {}, restore() {}, translate() {}, rotate() {}, quadraticCurveTo() {}, bezierCurveTo() {},
  };
  HUD.ctx = canvas;
  HUD.focusOf = () => [];
  HUD.headOf = HUD.footOf = () => [0, 0];
  return { HUD, Core, T, G, P, S, canvas, texts, rects, shapes, baseActions, prefs, sandbox };
}

function combatant(uid, tpl, side, { hp = 20, spd = 5, hit = 110, armed = true } = {}) {
  return {
    uid, tpl, side, hp,
    stats: { hp, spd, str: 5, skl: 0, lck: 0, def: 2, con: 5, mov: 0 },
    weapon: armed ? { mt: 5, hit, minRange: 1, maxRange: 1 } : null,
  };
}

const scenarios = [
  { name: 'hạ gục chắc', foe: { hp: 8 }, toHit: [100, 100], order: ['A'], tagColumn: 1 },
  { name: 'có thể ngã', ally: { hp: 8 }, foe: { hit: 90 }, toHit: [100, 80], order: ['A', 'D'], tagColumn: 0 },
  { name: 'né hết', ally: { hit: 10 }, foe: { armed: false }, toHit: [0, 0], order: ['A'], dodged: true },
  { name: 'đánh đôi', ally: { spd: 9 }, foe: { armed: false }, toHit: [100, 0], order: ['A', 'A'], doubles: true },
  { name: 'bên ta bị phản công', foe: { hp: 22 }, toHit: [100, 100], order: ['A', 'D'] },
];

const tags = { vi: ['Có thể ngã', 'Hạ gục'], en: ['May fall', 'Takedown'] };

for (const lang of ['vi', 'en']) describe(lang, () => {
  test('thanh máu vẽ cho từng quân đang hiện, ẩn ở cutscene, Nghỉ chân và màn chính', () => {
    const { HUD, Core, G, S, rects, shapes, sandbox } = setup(lang);
    // Thêm NPC để cảnh có đủ ba phe, giữ quân địch khác trên bàn nhưng khuất sương.
    const [, hidden] = S.units.filter(u => u.side === 'dich');
    assert.ok(hidden, 'cần ít nhất hai địch để một quân vẫn hiện');
    const npc = Core.makeUnit(hidden.tpl, data, 'npc', 0, 0, 900);
    S.units.push(npc);
    const headY = new Map(S.units.map((u, i) => [u.uid, 130 + i * 24]));
    HUD.headOf = u => [190, headY.get(u.uid)];
    sandbox.fogShow = u => u !== hidden;
    const visible = S.units.filter(u => u !== hidden);
    const expectedY = Array.from(visible, u => headY.get(u.uid));
    const sidePaths = {
      ta: ['điểm đầu', 'đoạn', 'đoạn', 'đoạn'], // ◆
      dich: ['điểm đầu', 'đoạn', 'đoạn'], // ▲
      npc: ['cung'], // ●
    };
    const bars = () => rects.filter(r => r.color === 'rgba(60,60,64,.9)');

    HUD.draw();
    assert.deepEqual(bars().map(r => Math.floor(r.y + r.h / 2)), expectedY);
    for (const [side, ops] of Object.entries(sidePaths)) {
      const drawn = shapes.filter(shape => shape.color === HUD.HP_COL[side]).map(shape => shape.ops);
      const count = visible.filter(u => u.side === side).length;
      assert.ok(count > 0, 'fixture có quân phe ' + side);
      assert.deepEqual(drawn, Array.from({ length: count }, () => ops), 'dấu hình phe ' + side);
    }

    for (const [state, value, button] of [
      ['cs', { t: 1, dur: 4 }, 'bo_cs'],
      ['rest', { id: data.nghi_chan.rests[0].id, view: 'main' }, 'nghi_di'],
      ['title', { hasSave: false, C: G.campaign }, 'moi_casual'],
    ]) {
      G[state] = value;
      HUD.draw();
      assert.ok(HUD.btns.some(b => b.act === button), 'đã vẽ màn ' + state);
      assert.equal(bars().length, 0, state);
      delete G[state];
    }
    HUD.draw();
    assert.equal(bars().length, expectedY.length, 'về trận thì thanh máu hiện lại');
  });

  for (const scenario of scenarios) {
    test('máu TRƯỚC → SAU · ' + scenario.name, () => {
      const { HUD, Core, T, S, canvas, texts } = setup(lang);
      const a = combatant(1, 'dang', 'ta', scenario.ally);
      const b = combatant(2, S.units.find(u => u.side === 'dich').tpl, 'dich', scenario.foe);
      const opts = { distance: 1, seed };
      const fc = Core.forecast(a, b, opts);
      assert.deepEqual([fc.attacker.hit, fc.defender.hit], scenario.toHit);
      assert.ok(fc.attacker.canAttack && fc.attacker.dmg > 0);
      assert.equal(fc.attacker.strikes, scenario.doubles ? 2 : 1);
      assert.equal(fc.defender.canCounter, !!b.weapon);

      const before = [a.hp, b.hp];
      const aFight = structuredClone(a), bFight = structuredClone(b);
      const result = Core.fight(aFight, bFight, opts);
      assert.deepEqual(Array.from(result.strikes, strike => strike.who), scenario.order);
      assert.ok(result.strikes.every(strike => strike.hit === !scenario.dodged && !strike.crit));
      // HUD báo ca trúng hết kể cả khi 0%: trận thật né hết, HUD vẫn dùng ST của forecast.
      const after = scenario.dodged
        ? [a.hp, Math.max(0, b.hp - fc.attacker.dmg)]
        : [aFight.hp, bFight.hp];
      if (scenario.dodged) assert.deepEqual([aFight.hp, bFight.hp], before);

      HUD.forecast(canvas, a, b, fc, 12, 760, 366, 1, false);
      const hpRow = texts.filter(o => /^\d+ → \d+$/.test(o.text)).sort((a, b) => a.x - b.x);
      assert.deepEqual(hpRow.map(o => o.text), before.map((hp, i) => hp + ' → ' + after[i]));
      assert.ok(texts.some(o => o.text === T('fc.hpAll')), 'có chú thích giả định trúng hết');
      const shown = texts.filter(o => tags[lang].includes(o.text));
      const col = scenario.tagColumn;
      assert.deepEqual(shown, col === undefined ? [] : [{ text: tags[lang][col], x: hpRow[col].x }]);
      assert.deepEqual([a.hp, b.hp], before, 'dự báo chỉ đọc HP');
    });
  }

  for (const [tpl, strikes] of [['dang', 1], ['linh', 2]]) {
    test(`Hết lượt · ${tpl} có thể ngã sau ${strikes} đòn, tắt được trong Cài đặt`, () => {
      const { HUD, Core, T, G, S, texts, baseActions, prefs, sandbox } = setup(lang);
      const name = T('unit.' + tpl + '.name');
      const lord = S.units.find(u => u.tpl === tpl && u.side === 'ta');
      const foe = S.units.find(u => u.side === 'dich');
      const adjacent = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => [lord.x + dx, lord.y + dy])
        .find(([x, y]) => Core.inside(S, x, y));
      [foe.x, foe.y] = adjacent;
      Object.assign(foe, {
        stats: { ...foe.stats, str: lord.stats.def + 2, spd: lord.stats.spd + (strikes - 1) * 8, mov: 0 },
        statuses: [],
        weapon: { mt: 3, hit: 110 },
      });
      S.units = [lord, foe];
      const tile = lord.y * S.w + lord.x;
      assert.ok(Core.threatTiles(S, foe, data).includes(tile), 'địch với tới ô quân chủ lực');
      const h = Core.heightAt(S, lord.x, lord.y);
      const hit = Core.forecast(foe, lord, {
        distance: 1, noCounter: true, defTerrain: Core.terrainOf(S, lord.x, lord.y, data), atkH: h, defH: h,
      }).attacker;
      assert.equal(hit.strikes, strikes);
      const lethal = hit.dmg * strikes;
      assert.ok(hit.canAttack && hit.hit > 0 && lethal > 0 && lethal < lord.stats.hp);
      const act = action => sandbox.hudAction(action);
      const assertNoWarning = () => {
        const n = baseActions.length;
        assert.equal(act('hetluot'), true);
        assert.equal(G.endWarn ?? null, null);
        assert.deepEqual(baseActions.slice(n), ['hetluot']);
      };

      lord.hp = lethal;
      if (strikes === 2) assert.ok(hit.dmg < lord.hp, 'cần đủ hai đòn mới hạ được');
      assert.equal(act('hetluot'), true);
      assert.deepEqual(Array.from(G.endWarn?.uids ?? []), [lord.uid], name + ' vừa đủ sát thương để ngã');
      assert.equal(G.endWarn.names, name);
      assert.deepEqual(baseActions, [], 'chưa chuyển lượt khi hộp đang mở');
      HUD.draw();
      assert.ok(texts.some(o => o.text === T('warn.endTitle')));
      assert.ok(texts.some(o => o.text.includes(name)), 'hộp hiển thị tên quân gặp nguy');
      assert.ok(HUD.btns.some(b => b.act === 'hetluot_van'));
      assert.ok(HUD.btns.some(b => b.act === 'hetluot_quay'));
      assert.equal(act('hetluot_quay'), true);
      assert.equal(G.endWarn, null);
      assert.deepEqual(baseActions, []);

      lord.hp = lethal + 1;
      assertNoWarning();
      lord.hp = lethal;
      sandbox.fogShow = u => u !== foe;
      assertNoWarning();
      delete sandbox.fogShow;
      foe.x = lord.x < S.w / 2 ? S.w - 1 : 0;
      assert.ok(!Core.threatTiles(S, foe, data).includes(tile), 'địch đã ở ngoài tầm');
      assertNoWarning();
      [foe.x, foe.y] = adjacent;

      G.settings = true;
      HUD.draw();
      const toggle = () => HUD.btns.find(b => b.act === 'canhbao');
      const label = value => T('settings.warnEnd', { v: T(value) });
      assert.equal(toggle()?.label, label('ui.on'));
      assert.equal(act(toggle().act), true);
      HUD.draw();
      // #98 thay chữ Bật/Tắt bằng nút gạt, giữ trạng thái trong nhãn truy cập.
      assert.equal(toggle()?.label, label('ui.off'));
      assert.equal(prefs.get('vandang.warnEnd'), '0');
      G.settings = false;
      assertNoWarning();

      G.settings = true;
      HUD.draw();
      assert.equal(act(toggle().act), true);
      assert.equal(prefs.get('vandang.warnEnd'), '1');
      G.settings = false;
      assert.equal(act('hetluot'), true);
      assert.deepEqual(Array.from(G.endWarn?.uids ?? []), [lord.uid], 'bật lại thì cảnh báo trở lại');
    });
  }
});
