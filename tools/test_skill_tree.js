// Cây kỹ năng: mốc cấp, thăng class, lưu giữa trận và tương thích chiến dịch cũ.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
const DATA = Object.fromEntries(['terrain', 'units', 'classes', 'weapons', 'skills', 'status', 'ai', 'items', 'chapters'].map(id => [id, read(id + '.json')]));
DATA.maps = Object.fromEntries(fs.readdirSync(path.join(root, 'data/maps')).filter(f => f.endsWith('.json')).map(f => {
  const map = read('maps/' + f);
  return [map.id, map];
}));
const files = fs.readdirSync(path.join(root, 'src')).filter(f => /^(34|35|36|37|38|39)-.*\.js$/.test(f)).sort();
const { Core, Save, Play } = vm.runInNewContext(files.map(f => fs.readFileSync(path.join(root, 'src', f), 'utf8')).join('\n') + '\n({ Core, Save, Play })');
const local = value => JSON.parse(JSON.stringify(value));
const unit = (S, tpl) => S.units.find(u => u.tpl === tpl);
const old = Save.newCampaign(DATA, { seed: 42 });
assert.deepEqual(local(unit(Save.startChapter(old, DATA).S, 'dang').skills), ['soi', 'tran', 'hoa', 'ho']);
assert.deepEqual(local(unit(Save.startChapter(old, DATA).S, 'linh').res), {});
const campaign = Save.newCampaign(DATA, { seed: 42, skillProgress: true });
assert.equal(Save.begin(Save.envChapter(campaign), DATA).C.skillProgress, true);
const { S, seed } = Save.startChapter(campaign, DATA);
const dang = unit(S, 'dang');
assert.deepEqual(local(dang.skills), ['soi', 'tran']);
assert.equal(Core.canAfford(dang, 'hoa', DATA), false);
const P = Play.create(S, DATA, seed);
const growth = Core.gainExp(dang, 3 * DATA.classes.expPerLevel, DATA, P.rng);
assert.deepEqual(local(growth.levels.map(level => level.learned || [])), [[], ['ho'], ['hoa']]);
assert.equal(Core.canAfford(dang, 'hoa', DATA), true);
const suspended = Save.begin(Save.envSuspend(campaign, P), DATA);
assert.equal(suspended.ok, true);
assert.deepEqual(local(unit(suspended.S, 'dang').skills), ['soi', 'tran', 'ho', 'hoa']);
const recorded = Save.finishChapter(campaign, P.S, DATA);
assert.deepEqual(local(unit(Save.startChapter(recorded, DATA).S, 'dang').skills), ['soi', 'tran', 'ho', 'hoa']);
const linh = unit(S, 'linh');
assert.deepEqual(local(linh.res), {});
for (const [tpl, skill] of [['tran', 'che_chan'], ['hung_no', 'yem_ho'], ['meo', 'nghi_binh']]) {
  const u = Core.makeUnit(tpl, DATA, 'ta', 0, 0, 99);
  u.skillProgress = true;
  assert.deepEqual(local(Core.syncSkillTree(u, DATA)), []);
  const result = Core.gainExp(u, DATA.classes.expPerLevel, DATA, P.rng);
  assert.deepEqual(local(result.levels[0].learned), [skill]);
  assert.equal(u.res.the_luc, 2);
  assert.equal(Core.canAfford(u, skill, DATA), true);
  u.res.the_luc = 1;
  assert.deepEqual(local(Core.syncSkillTree(u, DATA)), []);
  assert.equal(u.res.the_luc, 1);
}
const promotion = Core.promote(linh, 'den_thieng', DATA);
assert.deepEqual(local(promotion.learned), ['den_ho_menh']);
assert.equal(linh.res.dau_den, 2);
assert.equal(Core.canAfford(linh, 'den_ho_menh', DATA), true);
for (const lang of ['vi', 'en']) {
  const strings = read('i18n/' + lang + '.json');
  for (const tree of Object.values(DATA.units.templates).map(tpl => tpl.skillTree || [])) {
    for (const node of tree) {
      assert.ok(strings['skill.' + node.id + '.name']);
      assert.ok(strings['skill.' + node.id + '.desc']);
    }
  }
}
assert.deepEqual(local(Core.validateSkills(DATA)), []);
assert.deepEqual(local(Core.validateStatus(DATA)), []);
console.log('Cây kỹ năng: cấp, chiêu, thăng class, bản lưu cũ/lưu trận/lưu chương và Việt/Anh đều đạt.');
