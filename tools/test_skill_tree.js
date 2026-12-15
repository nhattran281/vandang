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

// Chuẩn bị lấy bản ghi thật để giữ trạng thái khi nạp lại.
const prep = Save.startChapter(campaign, DATA).S;
const lead = unit(prep, 'dang');
const weapon = Save.prepareWeapon(campaign, lead, 1);
assert.equal(lead.weapon.id, 'kiem_sat');
assert.equal(campaign.party.length, 0);
assert.equal(unit(Save.startChapter(weapon.C, DATA).S, 'dang').weapon.id, 'lua_den');
assert.equal(Save.prepareWeapon(campaign, lead, -1), null);
const stocked = { ...Save.prepareMember(campaign, lead), convoy: ['thuoc'] };
const taken = Save.give(stocked, 'dang', 'thuoc', DATA);
assert.ok(taken.ok && taken.C.party[0].items.includes('thuoc'));
const stashed = Save.stash(taken.C, 'dang', 'thuoc', DATA);
assert.ok(stashed.ok && stashed.C.convoy.includes('thuoc'));
assert.equal(Save.chooseDangPath(campaign, lead, 'ho_ve', DATA), null);
Core.gainExp(lead, DATA.classes.expPerLevel * 3, DATA, Core.rng(17));
const guard = Save.chooseDangPath(campaign, lead, 'ho_ve', DATA);
const striker = Save.chooseDangPath(campaign, lead, 'tran_ap', DATA);
assert.equal(Save.chooseDangPath(guard, lead, 'tran_ap', DATA), null);
assert.equal(Save.chooseDangPath(old, lead, 'ho_ve', DATA), null);
assert.equal(Save.chooseDangPath(campaign, lead, 'invalid', DATA), null);
for (const [C, own, other] of [[guard, 'den_dan', 'tran_hoa'], [striker, 'tran_hoa', 'den_dan']]) {
  const restored = Save.begin(Save.envChapter(C), DATA);
  const u = unit(restored.S, 'dang');
  assert.ok(restored.ok && u.skills.includes(own) && !u.skills.includes(other));
  assert.ok(u.skills.includes('hoa') && u.skills.includes('ho'));
}
const [x, y] = Core.goalTiles(prep, prep.goal.win[0])[0];
Object.assign(unit(prep, 'linh'), { x, y });
assert.deepEqual(local(Core.lossProgress(prep)), [{ type:'reach', arrived:['linh'], missing:['dang'] }]);
const sample = { ...prep, goal: Core.normalizeGoal({ type:'light', count:2 }, []), towers:[
  { lit:true, need:2, prog:2 }, { lit:false, need:3, prog:2 }, { lit:false, need:3, prog:0 },
]};
assert.deepEqual(local(Core.lossProgress(sample)), [{ type:'light', lit:1, target:2, next:1 }]);
sample.towers[1].prog = sample.towers[1].need;
assert.equal(Core.lossProgress(sample)[0].next, 0);
console.log('Chuẩn bị, đổi trang bị, lưu hướng phát triển và tiến độ trận thất bại đều đạt.');
