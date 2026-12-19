// Các test cũ giữ thứ tự đội hình của từng kịch bản. Công cụ cân bằng dùng thứ tự bot.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.dirname(__dirname);

function phaseQueue(Core, S, side, lordsLast = false) {
  const queue = S.units.filter(unit => unit.side === side);
  if (lordsLast && side === 'ta') queue.sort((a, b) => Core.isLord(a) - Core.isLord(b) || a.uid - b.uid);
  return queue;
}

function walkPlan(Core, S, u, p) {
  if (p.wake) u.awake = true;
  const walk = Core.walkPath(S, u, p.path);
  if (walk.ambush != null) p.action = null;
  return walk;
}

function act(Core, S, u, action, data, context) {
  return action ? Core.aiAct(S, u, action, data, context) : null;
}

// Test có thể thêm quân vào hàng sau khi chiêu mộ hoặc cho quân đi lại.
function* plannedMoves(Core, S, side, data, lordsLast = false) {
  const queue = phaseQueue(Core, S, side, lordsLast);
  while (queue.length) {
    const u = queue.shift();
    if (u.hp <= 0 || u.done || u.side !== side) continue;
    const p = Core.planTurn(S, u, data);
    const w = walkPlan(Core, S, u, p);
    yield { u, p, w, end: w.path[w.path.length - 1], queue };
  }
}

function loadGame() {
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const sources = fs.readdirSync(path.join(root, 'src')).filter(f => /^(05-i18n|3[4-9]-.+)\.js$/.test(f)).sort();
  const game = vm.runInNewContext(sources.map(f => read('src/' + f)).join('\n') + '\n;({ Core, Save })', {});
  const data = {};
  for (const file of fs.readdirSync(path.join(root, 'data')).filter(f => f.endsWith('.json'))) {
    data[path.basename(file, '.json')] = JSON.parse(read('data/' + file));
  }
  data.maps = {};
  for (const file of fs.readdirSync(path.join(root, 'data/maps')).filter(f => f.endsWith('.json'))) {
    const map = JSON.parse(read('data/maps/' + file));
    data.maps[map.id] = map;
  }
  return { ...game, data };
}

// Mốc cấp giả định cho từng chương (06/12, chốt cân bằng): đo bằng chuỗi bot Ch.1→8, 20 seed mỗi chương,
// cộng EXP thật theo GDD 5.1 rồi làm tròn xuống. Cấp sau thăng tính từ cấp 1 của class mới.
// Trấn đủ cấp 10 trong Ch.4 → thăng Lão Tướng trước Ch.5. Đăng chưa tới cấp 10 tới hết Ch.8 → không thăng.
const standard = {
  ch1: { levels: { dang: 1, linh: 1, tran: 8 } },
  ch2: { levels: { dang: 1, linh: 1, tran: 8, cuoi: 2 } },
  ch3: { levels: { dang: 3, linh: 1, tran: 9, cuoi: 2, hung_no: 4 } },
  ch4: { levels: { dang: 4, linh: 2, tran: 9, cuoi: 3, hung_no: 4, meo: 3, su_khong: 4 } },
  ch5: { levels: { dang: 5, linh: 2, tran: 1, cuoi: 4, hung_no: 5, meo: 3, su_khong: 4, lam_thuy: 5 }, promoted: ['tran'] },
  ch6: { levels: { dang: 5, linh: 1, tran: 1, cuoi: 5, hung_no: 5, meo: 3, su_khong: 4, lam_thuy: 5, son_nhan: 6 }, promoted: ['tran'] },
  ch7: { levels: { dang: 6, linh: 1, tran: 1, cuoi: 5, hung_no: 5, meo: 3, su_khong: 5, lam_thuy: 6, son_nhan: 6 }, promoted: ['tran'] },
  ch8: { levels: { dang: 6, linh: 1, tran: 2, cuoi: 6, hung_no: 6, meo: 3, su_khong: 5, lam_thuy: 6, son_nhan: 6 }, promoted: ['tran'], lanterns: 4 }
};
const branches = { tran: 'lao_tuong', dang: 'dang_tran' };

function buildCampaign({ Core, Save, data }, chapter, seed, team, lanterns) {
  let campaign = Save.newCampaign(data, { seed, mode: 'casual' });
  const chapters = Save.chapters(data);
  campaign.chapter = chapters.findIndex(c => c.id === chapter);
  if (campaign.chapter < 0) throw new Error('Không có chương ' + chapter);
  const preset = team === 'chuan' ? standard[chapter] : null;
  const kept = lanterns ?? preset?.lanterns ?? 0;
  if (preset || kept) {
    // Rương giữ được giả định phân đều qua các chương đã qua.
    campaign.record = chapters.slice(0, campaign.chapter).map((c, i) => ({
      chapter: c.id, kept: Math.floor(kept / campaign.chapter) + Number(i < kept % campaign.chapter), villages: 0
    }));
  }
  if (!preset) return campaign;

  const growth = Core.rng(seed), exp = data.classes.expPerLevel || 100;
  const levelTo = (unit, level) => Core.gainExp(unit, Math.max(0, (level - unit.lv) * exp - unit.exp), data, growth);
  const change = result => {
    if (!result.ok) throw new Error(result.error);
    campaign = result.C;
  };
  const { S } = Save.startChapter(campaign, data);
  for (const recruit of S.units.filter(u => u.side === 'ta' || u.held)) {
    // Linh bị giữ ở Ch.7 là NPC trên bản đồ, nhưng vẫn thuộc đội chiến dịch.
    const unit = recruit.held ? Core.makeUnit(recruit.tpl, data, 'ta', recruit.x, recruit.y, recruit.uid) : recruit;
    const level = preset.levels[unit.tpl];
    const branch = (preset.promoted || []).includes(unit.tpl) ? branches[unit.tpl] : null;
    const story = unit.tpl === 'linh' && campaign.chapter >= 5;
    if (story) {
      // Mô phỏng mốc thắp tháp Ch.5 bằng cùng hàm thăng của cốt truyện.
      levelTo(unit, standard.ch5.levels.linh);
      const result = Core.promote(unit, Core.promoPath(unit, data).to[0], data);
      if (!result.ok) throw new Error(result.error);
      campaign.story = ['ch5:promote:linh:' + result.to];
    }
    levelTo(unit, branch ? data.classes.promotion.lv : level);
    campaign.party.push(Save.memberOf(unit));
    if (branch) {
      const path = Save.promotable(campaign, data).find(p => p.tpl === unit.tpl);
      if (path.item) campaign.convoy.push(path.item);
      change(Save.promote(campaign, unit.tpl, branch, data));
      const member = campaign.party.find(m => m.tpl === unit.tpl);
      Save.applyMember(unit, member, data);
      levelTo(unit, level);
      Object.assign(member, Save.memberOf(unit));
    }
    if (campaign.chapter >= 4 && ['dang', 'linh', 'meo'].includes(unit.tpl)) {
      const item = unit.tpl === 'meo' ? 'nuoc_gung' : 'thuoc';
      campaign.convoy.push(item);
      change(Save.give(campaign, unit.tpl, item, data));
    }
  }
  return campaign;
}

// Mẫu dùng đội của map. Mạnh thêm hai cấp. Chuẩn dùng bản ghi chiến dịch ở trên.
function simulate(game, chapter, seed, team, lanterns) {
  const { Core, Save, data } = game;
  const campaign = buildCampaign(game, chapter, seed, team, lanterns);
  const start = Save.startChapter(campaign, data);
  let S = start.S;
  const rng = Core.rng(start.seed), growth = Core.rng(seed);
  const units = {}, skills = {}, rounds = [], boosted = new Set(), waits = [], events = {};
  const count = (t, k) => { t[k] = (t[k] || 0) + 1; };
  const trace = chapter === 'ch8' && team === 'mau' && Save.lanterns(campaign) === 4;
  const unitKey = u => [u.side, u.tpl, u.uid].join('/');
  function observe() {
    for (const u of S.units) {
      const key = unitKey(u);
      const row = units[key] ||= { fallen: false, boss: false, dealt: 0, received: 0, hits: 0 };
      row.fallen ||= u.hp <= 0 && !u.escaped;
      row.boss ||= !!u.boss;
      if (u.side === 'ta' && team === 'manh' && !boosted.has(u.tpl)) {
        boosted.add(u.tpl);
        Core.gainExp(u, 2 * (data.classes.expPerLevel || 100), data, growth);
      }
    }
  }
  function recordCombat(combat) {
    for (const hit of combat?.strikes || []) {
      const from = S.units.find(u => u.uid === hit.from), to = S.units.find(u => u.uid === hit.to);
      units[unitKey(from)].dealt += hit.damage;
      units[unitKey(to)].received += hit.damage;
      if (hit.hit && hit.damage > 0) units[unitKey(to)].hits++;
    }
    if (combat?.retreat) count(events, 'retreat');
  }
  const sides = ['ta', 'dich', 'npc'];
  let phase = 0, fresh = true, firstTurn = S.turn, outcome;
  const maxTurns = 40;
  while (S.turn <= maxTurns) {
    const side = sides[phase];
    observe();
    if (fresh) {
      S.phase = side;
      for (const u of S.units) if (u.side === side) u.done = false;
      for (const e of Core.envPhaseStart(S, side, data)) if (e.kind === 'douse') count(events, 'douse');
      Core.statusPhaseStart(S, side);
      Core.fogExplore(S, data);
    }
    fresh = true;
    const queue = phaseQueue(Core, S, side, true);
    while (!(outcome = Core.outcome(S)) && queue.length) {
      const u = queue.shift();
      if (u.hp <= 0 || u.done || u.escaped || u.side !== side) continue;
      const goal = [].concat(S.goal.win || []);
      if (side === 'ta' && !data.units.templates[u.tpl].ai && (S.rules?.fog || goal.some(g => ['area', 'light'].includes(g.type)))) u.ai = { type: 'toi_dich' };
      const p = Core.planTurn(S, u, data);
      const walk = walkPlan(Core, S, u, p);
      if (trace && S.round === 0 && side === 'ta' && !p.action && walk.path.length === 1) {
        waits.push({ turn: S.turn, unit: u.tpl, x: u.x, y: u.y });
      }
      [u.x, u.y] = walk.path[walk.path.length - 1];
      u.done = true;
      Core.wakeCorpses(S, u, walk.path, data);
      const a = p.action, res = act(Core, S, u, a, data, { rng, mode: S.mode });
      if (!a) continue;
      if (!res.ok) throw new Error([chapter, seed, S.turn, u.tpl, a.type, res.error].join(' '));
      observe();
      recordCombat(res.combat);
      if (a.type === 'skill') skills[a.skill] = (skills[a.skill] || 0) + 1;
      for (const e of res.effects || []) {
        for (const hit of e.hits || []) recordCombat(hit.combat);
        if (e.type === 'refresh' && e.applied) queue.unshift(S.units.find(o => o.uid === e.target));
      }
      if (a.type === 'talk' && res.unit) {
        const ally = S.units.find(o => o.uid === res.unit);
        if (ally && !ally.done) queue.unshift(ally);
      }
    }
    observe();
    if (outcome) {
      rounds.push({ result: outcome.win ? 'thắng' : 'thua', turns: S.turn - firstTurn + 1 });
      if (outcome.win && S.round + 1 < Save.roundCount(start.chapter)) {
        S = Save.nextRound(campaign, S, data);
        phase = 0; fresh = false; firstTurn = S.turn;
        continue;
      }
      break;
    }
    Core.statusPhaseEnd(S, side);
    Core.reinforce(S, side, data);
    Core.hazardPhaseEnd(S, side, data);
    observe();
    phase = (phase + 1) % sides.length;
    if (!phase) S.turn++;
  }
  if (!outcome) rounds.push({ result: 'hòa', turns: maxTurns - firstTurn + 1 });
  return { result: outcome ? (outcome.win ? 'thắng' : 'thua') : 'hòa', turns: Math.min(S.turn, maxTurns),
    cause: outcome && !outcome.win ? S.units.find(u => u.uid === outcome.uid)?.tpl || outcome.type : null, units, rounds, skills,
    events, lanterns: Save.lanterns(campaign), waits: rounds[0].result === 'hòa' ? waits : [],
    levels: Object.fromEntries(S.units.filter(u => u.side === 'ta').map(u => [u.tpl, u.lv])) };   // cấp cuối trận của phe ta (T13-4)
}
module.exports = { phaseQueue, plannedMoves, act, loadGame, buildCampaign, simulate };
