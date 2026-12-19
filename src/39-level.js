// ===== Vân Đăng · Lên cấp, EXP, hạng vũ khí =====
// Logic thuần (GDD 5.1, 2.5; chốt tuần 5): không THREE, không DOM. Gắn thêm hàm vào Core (cần 34-core.js; dùng kết quả của 36-combat / 37-skills).
// Chỉ phe ta nhận EXP và điểm vũ khí; địch không lên cấp giữa trận. Đơn vị đã ngã (hp 0) không nhận gì.
// Mọi lần quay growth dùng RNG có seed của trận (ctx.rng) → phát lại được.
//
// Kết quả trao thưởng (growth log), phần vẽ đọc để hiện thanh EXP + bảng "Lên cấp":
//   { exp:    [{ uid, name, gained, from, exp, lv }],                       // EXP nhận được (from = EXP trước khi cộng)
//     levels: [{ uid, name, from, to, gains:{hp:1,...}, stats:{...} }],    // mỗi lần lên cấp; gains chỉ ghi chỉ số tăng
//     ranks:  [{ uid, name, type, from, to, wexp }] }                      // tăng hạng vũ khí
Object.assign(Core, (() => {
  const PER_LV = data => (data.classes && data.classes.expPerLevel) || 100;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const empty = () => ({ exp: [], levels: [], ranks: [] });
  const any = g => !!(g && (g.exp.length || g.levels.length || g.ranks.length));
  const learner = u => !!u && u.side === 'ta' && u.hp > 0;

  // Thứ tự nút trong dữ liệu: nút cha luôn đứng trước nút con.
  const skillTree = (u, data) => data.units.templates[u.tpl]?.skillTree || [];
  function syncSkillTree(u, data) {
    if (!u.skillProgress) return [];
    const tree = skillTree(u, data);
    if (!tree.length) return [];
    const available = new Set();
    for (const node of tree) {
      if (node.path && node.path !== u.skillPath) continue;
      if (node.lv && node.lv > elv(u)) continue;
      if (node.class && node.class !== u.cls) continue;
      if (node.after && !available.has(node.after)) continue;
      available.add(node.id);
    }
    const learned = [...available].filter(id => !u.skills.includes(id));
    u.skills = [...available, ...(u.granted || []).filter(id => !available.has(id))];   // kỹ năng hiệp cấp riêng (Save.nextRound grant) không mất khi lên cấp
    const resources = data.units.templates[u.tpl].skillResources || {};
    for (const id of available) {
      const resource = data.skills.skills[id].resource;
      if (resources[resource] && !(resource in u.resMax)) {
        u.resMax[resource] = resources[resource];
        u.res[resource] = resources[resource];
      }
    }
    return learned;
  }

  // ----- Công thức EXP (GDD 5.1) -----
  // Đánh trúng: max(1, (31 + cấp địch − cấp ta) / 3), chia làm tròn xuống.
  // Cấp dùng để tính EXP (tuần 8 mục 5): quân đã thăng class (tier 2) tính cấp + 20 → thăng xong (về cấp 1) không nhận EXP quá nhiều.
  const elv = u => u.lv + ((u.tier | 0) > 1 ? 20 * ((u.tier | 0) - 1) : 0);
  const hitExp = (u, foe) => Math.max(1, Math.floor((31 + elv(foe) - elv(u)) / 3));
  // Hạ gục: EXP đánh trúng + (cấp địch − cấp ta)×3 + 20 (+40 nếu boss), kẹp 1–100.
  const killExp = (u, foe) => clamp(hitExp(u, foe) + (elv(foe) - elv(u)) * 3 + 20 + (foe.boss ? 40 : 0), 1, 100);
  // Hệ số EXP theo mẫu quân (T13-4): units.json → templates[tpl].expRate, mặc định 1. Chỉ áp cho EXP kiếm trong trận
  // (awardCombat / awardSkill), không áp cho gainExp trực tiếp. Làm tròn xuống, tối thiểu 1 khi có EXP.
  const expRate = (u, data) => { const r = ((data.units || {}).templates || {})[u.tpl]; return r && r.expRate != null ? r.expRate : 1; };
  const earnedExp = (u, amount, data) => amount > 0 ? Math.max(1, Math.floor(amount * expRate(u, data))) : amount;

  // Quay growth cho một lần lên cấp: mỗi chỉ số +floor(g/100) chắc chắn, phần dư quay 1 số 0–99 (chỉ quay khi phần dư > 0).
  function rollGains(u, rng) {
    const gains = {};
    for (const k of Core.STAT_KEYS) {
      const g = (u.growth && u.growth[k]) | 0; if (g <= 0) continue;
      const n = Math.floor(g / 100) + (g % 100 && Math.floor(rng() * 100) < g % 100 ? 1 : 0);
      if (n) gains[k] = n;
    }
    return gains;
  }

  // Cộng EXP cho u (phe ta, còn sống). 100 EXP = lên cấp; tới cấp tối đa thì EXP về 0 và không nhận thêm.
  function gainExp(u, amount, data, rng, out) {
    out = out || empty();
    const ML = Core.maxLv(data), per = PER_LV(data);
    if (!learner(u) || amount <= 0 || u.lv >= ML) return out;
    const from = u.exp | 0; u.exp = from + amount;
    out.exp.push({ uid: u.uid, tpl: u.tpl, gained: amount, from, exp: u.exp, lv: u.lv });
    while (u.exp >= per && u.lv < ML) {
      u.exp -= per; const gains = rollGains(u, rng), lv0 = u.lv; u.lv++;
      for (const k in gains) u.stats[k] += gains[k];
      if (gains.hp) u.hp += gains.hp;                    // HP hiện tại tăng theo HP tối đa
      const learned = syncSkillTree(u, data);
      out.levels.push({ uid: u.uid, tpl: u.tpl, from: lv0, to: u.lv, gains, stats: Object.assign({}, u.stats), ...(learned.length ? { learned } : {}) });
    }
    if (u.lv >= ML) u.exp = 0;
    const last = out.exp[out.exp.length - 1]; last.exp = u.exp; last.lv = u.lv;
    return out;
  }

  // Cộng điểm kinh nghiệm vũ khí loại `type` (GDD 2.5). Vượt mốc → tăng hạng (u.ranks đổi → Core.canWield cầm được vũ khí xịn hơn).
  function gainWexp(u, type, amount, data, out) {
    out = out || empty();
    if (!learner(u) || !type || amount <= 0) return out;
    const RE = Core.rankExp(data), top = RE[Core.RANKS[Core.RANKS.length - 1]];
    u.wexp = u.wexp || {};
    const cur = u.ranks[type] || 'E', pts = Math.min(top, (u.wexp[type] | 0) + amount);
    u.wexp[type] = pts;
    let best = cur;
    for (const r of Core.RANKS) if (pts >= RE[r] && Core.RANKS.indexOf(r) > Core.RANKS.indexOf(best)) best = r;
    if (best !== cur) { u.ranks[type] = best; out.ranks.push({ uid: u.uid, tpl: u.tpl, type, from: cur, to: best, wexp: pts }); }
    return out;
  }
  // Điểm vũ khí một trận của món id (weapons.json → items[id].wexp, mặc định weaponExp.perBattle).
  function wexpOf(wid, data) {
    const W = data.weapons || {}, it = (W.items || {})[wid];
    return it && it.wexp != null ? it.wexp : ((W.weaponExp || {}).perBattle != null ? W.weaponExp.perBattle : 2);
  }

  // Trao thưởng sau một trận Core.fight giữa att và def (res = kết quả fight). Áp cho cả bên đánh lẫn bên phản đòn nếu là phe ta.
  // EXP: có ≥ 1 đòn trúng → EXP đánh trúng; hạ được đối thủ → EXP hạ gục. Không trúng đòn nào → 0.
  // Điểm vũ khí: một lần mỗi trận nếu có ≥ 1 đòn trúng bằng vũ khí thật (đòn kỹ năng wid = 'skill' không tính).
  function awardCombat(att, def, res, data, rng, out) {
    out = out || empty();
    if (!res || !res.strikes) return out;
    if (att.side === def.side) return out;   // quân bị Mê hoặc đánh đồng đội (tuần 8): không ai nhận EXP
    for (const [u, foe] of [[att, def], [def, att]]) {
      if (!learner(u)) continue;
      const hits = res.strikes.filter(s => s.from === u.uid && s.hit);
      if (!hits.length) continue;
      const killed = res.outcome && res.outcome.uid === foe.uid;
      // Điểm vũ khí trước EXP (thứ tự cố định; EXP mới quay RNG).
      const real = hits.find(s => s.wid && s.wid !== 'skill');
      if (real) gainWexp(u, real.wtype, wexpOf(real.wid, data), data, out);
      gainExp(u, earnedExp(u, killed ? killExp(u, foe) : hitExp(u, foe), data), data, rng, out);
    }
    return out;
  }

  // EXP kỹ năng không gây sát thương (hỗ trợ / chữa): skills.json → exp của kỹ năng, mặc định supportExp.heal / .other (GDD 5.1: 10–15).
  function supportExp(id, data) {
    const K = data.skills || {}, k = (K.skills || {})[id] || {}, d = Object.assign({ heal: 15, other: 10 }, K.supportExp);
    if (k.exp != null) return k.exp;
    return (k.effects || []).some(e => e.type === 'heal') ? d.heal : d.other;
  }

  // Trao thưởng sau Core.useSkill (r = kết quả useSkill, ok). Kỹ năng sát thương → như trận đánh; còn lại → EXP hỗ trợ.
  function awardSkill(S, u, r, data, rng, out) {
    out = out || empty();
    if (!r || !r.ok) return out;
    if (r.combat) { const tg = S.units.find(o => o.uid === r.target); return tg ? awardCombat(u, tg, r.combat, data, rng, out) : out; }
    return gainExp(u, earnedExp(u, supportExp(r.skill, data), data), data, rng, out);
  }

  // ----- Thăng class (GDD 5.3, tuần 8 mục 5; dữ liệu classes.json → promotion) -----
  const promoData = data => (data.classes && data.classes.promotion) || { lv: 10, items: {}, paths: {} };
  // Đường thăng của u (theo class hiện tại) hoặc null. Không kiểm cấp / vật phẩm / chương (xem Save.promotable).
  const promoPath = (u, data) => promoData(data).paths[u.cls] || null;
  // Thăng u sang class `to` (thuộc promoPath(u).to): cộng bonus, cấp 1, EXP 0, tier 2, growth mới, hạng vũ khí tối thiểu, HP đầy.
  // Không gọi RNG. Trả về { ok, uid, tpl, from, to, gains, ranks:[{type, from, to}] } hoặc { ok:false, error }.
  function promote(u, to, data) {
    const path = promoPath(u, data), K = data.classes.classes[to];
    if (!path || !path.to.includes(to) || !K) return { ok: false, error: `${u.tpl}: không thăng được sang '${to}'` };
    if ((u.tier | 0) > 1) return { ok: false, error: `${u.tpl}: đã thăng class` };
    const from = u.cls, gains = Object.assign({}, K.bonus || {}), ranks = [], RE = Core.rankExp(data), ORD = Core.RANKS;
    for (const k in gains) u.stats[k] = (u.stats[k] | 0) + gains[k];
    for (const ty in K.ranks || {}) {
      const want = K.ranks[ty], have = u.ranks[ty];
      if (have && ORD.indexOf(have) >= ORD.indexOf(want)) continue;
      u.ranks[ty] = want; u.wexp[ty] = Math.max(u.wexp[ty] | 0, RE[want] | 0); ranks.push({ type: ty, from: have || null, to: want });
    }
    const tpl = data.units.templates[u.tpl] || {};
    u.cls = to; u.tier = 2; u.lv = 1; u.exp = 0; u.hp = u.stats.hp;
    u.growth = Core.growthOf(Object.assign({}, tpl, { class: to }), data);
    Core.equipFirst(u);
    const learned = syncSkillTree(u, data);
    return { ok: true, uid: u.uid, tpl: u.tpl, from, to, gains, ranks, ...(learned.length ? { learned } : {}) };
  }
  // Kiểm tra promotion trong classes.json. Trả về mảng lỗi.
  function validatePromotion(data) {
    const errs = [], P = data.classes.promotion, C = data.classes.classes, chs = ((data.chapters || {}).chapters || []).map(c => c.id);
    if (!P) return errs;
    if (!(Number.isInteger(P.lv) && P.lv >= 1 && P.lv <= Core.maxLv(data))) errs.push('promotion.lv phải là 1–maxLv');
    for (const id in C) {
      const K = C[id]; if (!K.tier) continue;
      if (K.tier !== 2 || !C[K.from]) errs.push(`class ${id}: tier 2 cần from là class gốc`);
      else if (!((P.paths[K.from] || {}).to || []).includes(id)) errs.push(`class ${id}: không nằm trong promotion.paths.${K.from}.to`);
      for (const k in K.bonus || {}) if (!Core.STAT_KEYS.includes(k) || !Number.isInteger(K.bonus[k])) errs.push(`class ${id}: bonus.${k} lạ`);
      for (const ty in K.ranks || {}) if (!(K.weaponTypes || []).includes(ty) || !Core.RANKS.includes(K.ranks[ty])) errs.push(`class ${id}: ranks.${ty} lạ`);
      if (C[K.from] && !(C[K.from].weaponTypes || []).every(t => (K.weaponTypes || []).includes(t))) errs.push(`class ${id}: phải cầm được mọi loại vũ khí của ${K.from}`);
    }
    for (const f in P.paths) {
      const p = P.paths[f];
      if (!C[f] || C[f].tier) errs.push(`promotion.paths.${f}: class gốc lạ`);
      if (!Array.isArray(p.to) || p.to.length < 1 || p.to.length > 2) errs.push(`promotion.paths.${f}: to phải có 1–2 class`);
      else for (const t of p.to) if (!C[t] || C[t].from !== f) errs.push(`promotion.paths.${f}: '${t}' không phải class thăng từ ${f}`);
      if (p.item != null && !(P.items || {})[p.item]) errs.push(`promotion.paths.${f}: vật phẩm lạ '${p.item}'`);
      if (p.after != null && chs.length && !chs.includes(p.after)) errs.push(`promotion.paths.${f}: chương lạ '${p.after}'`);
      if (p.item == null && p.after == null && p.story == null) errs.push(`promotion.paths.${f}: cần item, after hoặc story`);
    }
    return errs;
  }

  const rngOf = ctx => (ctx && ctx.rng) || Core.rng(((ctx && ctx.seed != null ? ctx.seed : 1) ^ 0x5bd1e995) >>> 0);

  return { skillTree, syncSkillTree, promoData, promoPath, promote, validatePromotion, effLevel: elv, hitExp, killExp, expRate, earnedExp, rollGains, gainExp, gainWexp, awardCombat, awardSkill, supportExp, growthAny: any, growthRng: rngOf, emptyGrowth: empty };
})());
