// ===== Vân Đăng · Trạng thái (tuần 8 mục 1, GDD 2.7) =====
// Logic thuần: không THREE, không DOM, chạy được trong Node. Gắn thêm hàm vào Core (cần 34-core.js).
// Dữ liệu: data/status.json. Đơn vị mang u.statuses = [{ id, turns, amount?, fresh?, ...cờ hiệu ứng }] (không có thì không có khóa).
//   Cờ hiệu ứng (noAct, noMove, noPush, noCounter, wakeOnHit, charm, avo, dot, lethal, stat, shield, color?) CHÉP từ status.json lúc gắn,
//   nên Core.forecast / Core.fight không cần data và bản lưu tạm giữ nguyên nghĩa của trạng thái.
// Đếm lượt (chốt tuần 8): trừ 1 ở CUỐI lượt phe quân mang (statusPhaseEnd); gắn trong chính lượt phe đó (fresh) thì lượt ấy không tính.
//   Đầu lượt phe quân mang (statusPhaseStart): Bỏng trừ HP (không hạ gục), Ngủ → đánh dấu đã đi (mất lượt).
// Không gọi RNG ở đây: xác suất (chance) do bên gây hiệu ứng quay (36-combat, 37-skills) theo thứ tự cố định.
Object.assign(Core, (() => {
  const GROUPS = ['status', 'mod'], STACKS = ['refresh', 'strongest', 'add'];
  const FX_KEYS = ['noAct', 'noMove', 'noPush', 'noCounter', 'wakeOnHit', 'charm', 'avo', 'dot', 'lethal', 'stat', 'shield'];
  const list = u => (u && u.statuses) || [];
  const getStatus = (u, id) => list(u).find(s => s.id === id) || null;
  const hasStatus = (u, id) => !!getStatus(u, id);
  function statusDef(id, data) {
    const d = data && data.status && data.status.statuses[id];
    if (!d) throw new Error('không có trạng thái ' + id);
    return d;
  }

  // Tổng hợp hiệu ứng đang có của u: { stats: {chỉ số: cộng}, hit, avo, shield, noAct, noMove, noCounter, charm }.
  function statusFx(u) {
    const f = { stats: {}, hit: 0, avo: 0, shield: 0, noAct: false, noMove: false, noCounter: false, charm: false };
    for (const s of list(u)) {
      if (s.noAct) f.noAct = true; if (s.noMove) f.noMove = true; if (s.noCounter) f.noCounter = true; if (s.charm) f.charm = true;
      if (s.avo) f.avo += s.avo;
      if (s.shield) f.shield += s.amount | 0;
      else if (s.stat === 'hit') f.hit += s.amount | 0;
      else if (s.stat) f.stats[s.stat] = (f.stats[s.stat] | 0) + (s.amount | 0);
    }
    return f;
  }
  // Chỉ số dùng trong trận (GDD 2.2 + chỉ số tạm), kẹp ≥ 0. Không có chỉ số tạm thì trả lại chính u.stats.
  // Tuần 8 mục 3: cộng thêm tiếp sức của quái (u.aura.stats, Core.refreshAuras — vd Hùm tinh +2 Sức/Tốc mỗi trành còn sống).
  function effStats(u) {
    const au = u.aura && u.aura.stats;
    if (!list(u).length && !au) return u.stats;
    const m = Object.assign({}, list(u).length ? statusFx(u).stats : null);
    if (au) for (const k in au) m[k] = (m[k] | 0) + au[k];
    const ks = Object.keys(m); if (!ks.length) return u.stats;
    const o = Object.assign({}, u.stats); for (const k of ks) o[k] = Math.max(0, (o[k] | 0) + m[k]);
    return o;
  }
  const canMove = u => !list(u).some(s => s.noMove);
  const canAct = u => !list(u).some(s => s.noAct);
  const charmed = u => list(u).some(s => s.charm);

  function removeStatus(u, id) {
    const L = list(u), i = L.findIndex(s => s.id === id); if (i < 0) return false;
    L.splice(i, 1); if (!L.length) delete u.statuses;
    return true;
  }
  function clearStatuses(u) { delete u.statuses; }

  // Gắn trạng thái spec = { id, turns?, amount? } lên u. opts: { phase (phe đang tới lượt), noStatus (luật chương) }.
  // Trả về sự kiện cho phần vẽ / nhật ký: { uid, id, kind: 'on' | 'up' | 'blocked', turns?, amount?, cured: [id], why? } hoặc null (u đã ngã).
  function applyStatus(u, spec, data, opts) {
    opts = opts || {};
    if (!u || u.hp <= 0) return null;
    const d = statusDef(spec.id, data), ev = { uid: u.uid, id: spec.id };
    if (opts.noStatus && d.group === 'status') return Object.assign(ev, { kind: 'blocked', why: 'noStatus' });
    const by = (d.blockedBy || []).find(b => hasStatus(u, b));
    if (by) return Object.assign(ev, { kind: 'blocked', why: by });
    const turns = spec.turns != null ? spec.turns : d.turns, amount = spec.amount != null ? spec.amount : d.amount;
    const fresh = opts.phase != null && opts.phase === u.side;
    // Giải Ngủ (Tịnh Tâm của Sư Không, tuần 9) trong lượt phe quân mang: quân mất lượt vì Ngủ TỪ TRƯỚC lượt này (không phải Ngủ vừa dính
    // trong lượt này, s.fresh) thì chưa đi gì → hành động lại được.
    const lostTurn = fresh && u.done && list(u).some(s => s.noAct && !s.fresh && (d.cures || []).includes(s.id));
    const cured = (d.cures || []).filter(c => removeStatus(u, c));
    if (lostTurn) u.done = false;
    const cur = getStatus(u, spec.id);
    if (cur) {
      cur.turns = Math.max(cur.turns, turns); if (fresh) cur.fresh = true;
      if (amount != null) {
        if (d.stack === 'add') { const v = (cur.amount | 0) + amount; cur.amount = d.cap == null ? v : d.cap < 0 ? Math.max(d.cap, v) : Math.min(d.cap, v); }
        else if (d.stack === 'strongest' && Math.abs(amount) > Math.abs(cur.amount | 0)) cur.amount = amount;
      }
      return Object.assign(ev, { kind: 'up', turns: cur.turns, amount: cur.amount, cured });
    }
    const s = { id: spec.id, turns };
    if (amount != null) s.amount = amount;
    if (fresh) s.fresh = true;
    for (const k of FX_KEYS) if (d[k] !== undefined) s[k] = d[k];
    (u.statuses = u.statuses || []).push(s);
    return Object.assign(ev, { kind: 'on', turns, amount: s.amount, cured });
  }

  // Hiệu ứng dạng dữ liệu (skills.json effects, weapons.json onHit, traits gay_trang_thai) → spec trạng thái, hoặc null.
  function effectToStatus(e, data) {
    if (!e) return null;
    if (e.type === 'status' || e.type === 'gay_trang_thai') return { id: e.id || e.status, turns: e.turns };
    const map = (data.status && data.status.fromEffect) || {};
    const id = map[e.type === 'shield' ? 'shield' : e.type + '.' + e.stat];
    return id ? { id, turns: e.turns, amount: e.amount } : null;
  }

  // Khiên hút sát thương: trừ dần các khiên theo thứ tự gắn, khiên cạn thì mất. Trả về số đã hút.
  function absorb(u, dmg) {
    let left = dmg, took = 0;
    for (const s of list(u).filter(s => s.shield)) {
      if (left <= 0) break;
      const k = Math.min(left, s.amount | 0); s.amount -= k; left -= k; took += k;
      if (s.amount <= 0) removeStatus(u, s.id);
    }
    return took;
  }
  // Bị đánh trúng: gỡ trạng thái wakeOnHit (Ngủ). Trả về các id đã gỡ.
  function wake(u) { return list(u).filter(s => s.wakeOnHit).map(s => (removeStatus(u, s.id), s.id)); }

  // Đầu lượt phe side: Bỏng trừ HP (lethal false → còn tối thiểu 1), Ngủ → u.done (mất lượt). Trả về sự kiện cho phần vẽ.
  function statusPhaseStart(S, side) {
    const ev = [];
    for (const u of S.units) {
      if (u.side !== side || u.hp <= 0 || !list(u).length) continue;
      for (const s of list(u)) if (s.dot) {
        const n = Math.max(0, Math.min(s.dot, s.lethal === false ? u.hp - 1 : u.hp));
        u.hp -= n; ev.push({ uid: u.uid, id: s.id, kind: 'dot', amount: n, hp: u.hp });
      }
      if (!canAct(u)) { u.done = true; ev.push({ uid: u.uid, id: list(u).find(s => s.noAct).id, kind: 'skip' }); }
    }
    return ev;
  }
  // Cuối lượt phe side: trừ thời hạn (trạng thái gắn trong chính lượt này thì bỏ qua lần trừ đầu), hết thì gỡ.
  function statusPhaseEnd(S, side) {
    const ev = Core.towerPhaseEnd ? Core.towerPhaseEnd(S, side) : [];   // tháp đèn (tuần 9 mục 2, 35-thap): không Thắp lượt này → mất tiến độ; chốt HP người thắp
    for (const u of S.units) {
      if (u.side !== side || !list(u).length) continue;
      if (u.hp <= 0) { clearStatuses(u); continue; }
      for (const s of list(u).slice()) {
        if (s.fresh) { delete s.fresh; continue; }
        if (--s.turns <= 0) { removeStatus(u, s.id); ev.push({ uid: u.uid, id: s.id, kind: 'off' }); }
      }
    }
    return ev;
  }

  // Kiểm tra status.json và mọi nơi gắn trạng thái (skills.json, weapons.json onHit, units.json traits). Trả về mảng lỗi.
  function validateStatus(data) {
    const errs = [], D = data.status;
    if (!D || !D.statuses) return ['thiếu data/status.json'];   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
    const ST = D.statuses, statKeys = Core.STAT_KEYS.concat(['hit']);
    for (const id in ST) {
      const d = ST[id], p = `trạng thái ${id}`;   // [dev]
      if (!GROUPS.includes(d.group)) errs.push(`${p}: group phải là ${GROUPS.join('/')}`);
      if (!STACKS.includes(d.stack)) errs.push(`${p}: stack phải là ${STACKS.join('/')}`);
      if (!(Number.isInteger(d.turns) && d.turns > 0)) errs.push(`${p}: turns phải là số nguyên > 0`);
      if (d.stat !== undefined && !statKeys.includes(d.stat)) errs.push(`${p}: stat lạ '${d.stat}'`);
      if ((d.stat || d.shield) && !Number.isInteger(d.amount)) errs.push(`${p}: cần amount (số nguyên)`);
      if (d.stack === 'add' && d.cap !== undefined && Math.sign(d.cap) !== Math.sign(d.amount)) errs.push(`${p}: cap phải cùng dấu với amount`);
      if (d.dot !== undefined && !(Number.isInteger(d.dot) && d.dot > 0 && d.lethal === false)) errs.push(`${p}: dot phải là số nguyên > 0 và lethal: false (tuần 8 chưa cho trạng thái hạ gục)`);
      for (const k of (d.cures || []).concat(d.blockedBy || [])) if (!ST[k]) errs.push(`${p}: cures/blockedBy lạ '${k}'`);
      if (data.icons && d.icon && !data.icons.icons[d.icon]) errs.push(`${p}: icon lạ '${d.icon}'`);
    }
    for (const id of Core.STATUS_IDS) if (!ST[id] || ST[id].group !== 'status') errs.push(`Core.STATUS_IDS: '${id}' phải có trong status.json với group status`);
    for (const k in ST) if (ST[k].group === 'status' && !Core.STATUS_IDS.includes(k)) errs.push(`trạng thái ${k}: group status nhưng không có trong Core.STATUS_IDS`);
    for (const k in D.fromEffect || {}) if (!ST[D.fromEffect[k]]) errs.push(`fromEffect.${k}: trạng thái lạ '${D.fromEffect[k]}'`);
    const need = (e, where) => { if (['status', 'buff', 'debuff', 'shield'].includes(e.type)) { const sp = effectToStatus(e, data); if (!sp || !ST[sp.id]) errs.push(`${where}: hiệu ứng ${e.type}${e.stat ? '.' + e.stat : ''} không ứng với trạng thái nào`); } };
    const K = (data.skills && data.skills.skills) || {};
    for (const id in K) for (const e of K[id].effects || []) need(e, `kỹ năng ${id}`);   // [dev]
    const W = (data.weapons && data.weapons.items) || {};
    for (const id in W) for (const e of W[id].onHit || []) need(e, `vũ khí ${id}`);   // [dev]
    const U = (data.units && data.units.templates) || {};
    for (const t in U) for (const tr of U[t].traits || []) if (tr.type === 'gay_trang_thai' && !ST[tr.status]) errs.push(`mẫu ${t}: gay_trang_thai '${tr.status}' lạ`);
    return errs;
  }

  return { getStatus, hasStatus, statusDef, statusFx, effStats, canMove, canAct, charmed, removeStatus, clearStatuses, applyStatus, effectToStatus, absorb, wake, statusPhaseStart, statusPhaseEnd, validateStatus };
})());

// ===== Cơ chế quái (tuần 8 mục 3, GDD 8) =====
// Logic thuần, tất định, không gọi RNG. Khai báo ở data/units.json → traits (loại ở traitTypes).
//   tiep_suc (Ma trành): mỗi quân mang trait còn sống cộng `stats` cho mọi quân CÙNG PHE dựng từ mẫu `to` (Hùm tinh).
//     Lưu thành u.aura = { n, stats } trên quân nhận (Core.refreshAuras); Core.effStats cộng vào chỉ số trong trận.
//     Tính lại sau mỗi trận / kỹ năng (fight, useSkill có S), đầu mỗi lượt (envPhaseStart), lúc dựng map. Số liệu một trận vẫn chốt ở đầu trận.
//   keo_nuoc (Ma da): cuối một trận mà quân mang trait còn sống và đã đánh TRÚNG (đánh hoặc phản đòn) một quân còn sống đứng trên ô cạn
//     kề ô nước → kéo quân đó xuống ô nước kề (Core.pullPreview): ô quân đó đứng được (quân bộ: nước nông), trống, không rương, không cháy,
//     không cao hơn, qua được luật độ cao; nhiều ô thì ô gần quân kéo nhất, hòa theo thứ tự hướng cố định. Quân bay / bị Trói (noPush) không bị kéo.
//     Xuống nước → trạng thái `water` (Ướt) `waterTurns` lượt (trừ nhãn Thủy; noStatus chặn như mọi trạng thái). Mỗi trận tối đa 1 lần kéo.
//   an_nuoc (Ma da): u.sub = đang lặn. Lặn lúc dựng map và ĐẦU lượt phe nó nếu đứng ô nước; nổi lên khi tấn công (đánh / dùng kỹ năng).
//     Ẩn (Core.isHidden) = đang lặn và ô không được nguồn sáng soi (Soi) → không bị chọn làm mục tiêu đánh / kỹ năng (người chơi lẫn AI);
//     vẫn chiếm ô (thấy gợn nước), vẫn đe dọa ô đứng.
Object.assign(Core, (() => {
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const traitOf = (u, type) => ((u && u.traits) || []).find(t => t.type === type) || null;
  const isWater = (S, x, y, data) => { const T = Core.terrainOf(S, x, y, data); return !!(T && (T.flags || []).includes('nuoc')); };

  // Tiếp sức: dựng lại u.aura cho mọi quân. Trả về S.
  function refreshAuras(S) {
    for (const u of S.units) if (u.aura) delete u.aura;
    for (const s of S.units) {
      if (s.hp <= 0) continue;
      for (const tr of s.traits || []) {
        if (tr.type !== 'tiep_suc') continue;
        for (const o of S.units) {
          if (o.hp <= 0 || o === s || o.side !== s.side || o.tpl !== tr.to) continue;
          const a = o.aura || (o.aura = { n: 0, stats: {} }); a.n++;
          for (const k in tr.stats) a.stats[k] = (a.stats[k] | 0) + tr.stats[k];
        }
      }
    }
    return S;
  }

  // Xem trước cú kéo của src (mang keo_nuoc) lên tg. from = ô đứng (thử) của src, mặc định ô hiện tại; null = ô bất kỳ (AI đo rủi ro mép nước).
  // Trả về { from:[x,y], to:[x,y], wet } hoặc null (không kéo được).
  function pullPreview(S, src, tg, data, from) {
    if (!tg || tg.hp <= 0 || (src && !traitOf(src, 'keo_nuoc'))) return null;
    if (tg.moveType === 'bay' || (tg.statuses || []).some(s => s.noPush)) return null;
    if (isWater(S, tg.x, tg.y, data)) return null;   // đã ở dưới nước
    const at = from === undefined ? (src ? [src.x, src.y] : null) : from;
    let best = null;
    for (const [dx, dy] of DIRS) {
      const x = tg.x + dx, y = tg.y + dy;
      if (!Core.inside(S, x, y) || !isWater(S, x, y, data) || Core.chestAt(S, x, y)) continue;
      if (at && x === at[0] && y === at[1]) continue;   // ô quân kéo đứng
      const o = Core.unitAt(S, x, y); if (o && o !== tg && o !== src) continue;   // src đứng thử ô khác thì ô cũ coi như trống
      if (Core.heightAt(S, x, y) > Core.heightAt(S, tg.x, tg.y) || Core.stepCost(S, tg.x, tg.y, x, y, tg.moveType, data) === null) continue;
      const d = at ? Math.abs(x - at[0]) + Math.abs(y - at[1]) : 0;
      if (!best || d < best.d) best = { x, y, d };
    }
    return best ? { from: [tg.x, tg.y], to: [best.x, best.y], wet: !(tg.tags || []).includes('Thuy') } : null;
  }

  // Sau một trận (36-combat fight, khi ctx có S + data): bên tấn công nổi lên (an_nuoc), kéo nước, tính lại tiếp sức.
  // log = nhật ký đòn. Trả về { pull?, surfaced? } để ghi vào kết quả trận.
  function afterFight(S, att, def, log, data, ctx) {
    const out = {};
    if (att.sub) { delete att.sub; out.surfaced = att.uid; }
    for (const [src, tg] of [[att, def], [def, att]]) {
      const tr = traitOf(src, 'keo_nuoc');
      if (!tr || src.hp <= 0 || tg.hp <= 0 || !log.some(s => s.from === src.uid && s.hit)) continue;
      const pv = pullPreview(S, src, tg, data); if (!pv) continue;
      tg.x = pv.to[0]; tg.y = pv.to[1];
      const p = { uid: tg.uid, by: src.uid, from: pv.from, to: pv.to };
      if (pv.wet && tr.water && data.status) p.statuses = [Core.applyStatus(tg, { id: tr.water, turns: tr.waterTurns }, data, { phase: ctx.phase, noStatus: ctx.noStatus })].filter(Boolean);
      out.pull = p; break;
    }
    // Đạo tặc (tuần 8 mục 5): bên ngã đang mang đồ (chưa thoát) → bên hạ nhận luôn (kiểu FE). Không gọi RNG.
    for (const [k, v] of [[att, def], [def, att]]) if (v.hp <= 0 && k.hp > 0 && v.loot && v.loot.length && !v.escaped) out.loot = Core.takeLoot(S, k, v);
    // Rơi đồ (tuần 9 mục 3, 37-items): quân ta hạ quân phe khác đang mang vật phẩm → nhận vật phẩm còn lại (vào túi nếu còn chỗ).
    for (const [k, v] of [[att, def], [def, att]]) if (v.hp <= 0 && k.hp > 0 && Core.dropItems && (v.items || []).length) { const dr = Core.dropItems(S, k, v, data); if (dr) out.drop = dr; }
    // Lặn lùi (Ngư tinh, T13-5, 35-trieu): bên vừa mất HP mà xuống ≤ pct% (hoặc spared: đòn chí tử bị chặn, kể cả khi đã 1 HP) → lặn về nước sâu gốc xa tháp. Không gọi RNG.
    if (Core.retreatCheck) { const hurt = [att, def].filter(v => v.spared || log.some(s => s.to === v.uid && s.hit && s.damage > 0)); const r = hurt.length && Core.retreatCheck(S, hurt, data); if (r) out.retreat = r; }
    refreshAuras(S);
    return out;
  }

  // Ẩn nước: đang lặn và ô không được soi.
  const isHidden = (S, u) => !!(u && u.sub && u.hp > 0 && !Core.litAt(S, u.x, u.y));
  // Lặn: quân phe side (side = null: mọi phe) mang an_nuoc đứng ô nước thì u.sub = true. Trả về sự kiện { uid, kind: 'dive' } cho phần vẽ.
  function dive(S, side, data) {
    const ev = [];
    for (const u of S.units) {
      if (u.hp <= 0 || (side && u.side !== side) || !traitOf(u, 'an_nuoc')) continue;
      if (isWater(S, u.x, u.y, data)) { if (!u.sub) ev.push({ uid: u.uid, id: 'an_nuoc', kind: 'dive' }); u.sub = true; }
      else if (u.sub) delete u.sub;
    }
    return ev;
  }
  // Dựng map xong (34-core loadMap) / bắt đầu chương: tiếp sức + lặn.
  function monsterInit(S, data) { refreshAuras(S); dive(S, null, data); return S; }

  return { traitOf, refreshAuras, pullPreview, afterFight, isHidden, dive, monsterInit };
})());

// ===== Đạo tặc & viện binh (tuần 8 mục 5, GDD 4, 5.4, 8, 9) =====
// Logic thuần, không gọi RNG → tất định theo seed.
// Đạo tặc (AI 'dao_tac', 38-ai): tới ô kề rương chưa mở → mở (Core.openChest, đồ vào u.loot, chest.takenBy) → chạy tới ô thoát → Core.escape
//   (u.escaped, hp 0). Rương bị mang thoát không tính vào Save.lanterns (39-save finishChapter). Hạ đạo tặc đang mang đồ → Core.takeLoot:
//   đồ sang túi bên hạ (u.loot), chest.takenBy đổi sang bên hạ → phe ta hạ thì rương tính là giữ được.
// Viện binh: S.reinforce = [{ turn, every?, until?, side?, at:[[x,y]...], units:[tpl | { tpl, lv?, ai? }], block?:[[x,y]...], fired:[lượt] }]
//   (chép từ chapters.json → reinforce, hoặc map thử → reinforce). Xuất hiện ở CUỐI lượt phe side (mặc định 'dich') của các lượt
//   turn, turn+every, … ≤ until (không có every: chỉ lượt turn) → lượt sau mới đi. Báo trước: suốt lượt đó (lượt ta + lượt địch tới lúc
//   xuất hiện) ô 'at' được tô và có nhãn (Core.reinforceDue). Chặn: có block → quân ta còn sống đứng trên BẤT KỲ ô block nào (vd miếu)
//   thì cả đợt không tới; không có block → từng ô 'at' có quân (phe nào cũng vậy) thì quân ở ô đó không tới. units[i] ra ở at[i] (thiếu thì
//   lặp lại danh sách units).
Object.assign(Core, (() => {
  function takeLoot(S, k, v) {
    const items = v.loot.splice(0);
    (k.loot = k.loot || []).push(...items);
    for (const c of S.chests) if (c.takenBy && c.takenBy.uid === v.uid) c.takenBy = { uid: k.uid, side: k.side, from: v.uid };
    return { uid: k.uid, from: v.uid, items };
  }
  const waveSide = w => w.side || 'dich';
  const onTurn = (w, t) => t >= w.turn && t <= (w.until != null ? w.until : w.every ? Infinity : w.turn) && (t - w.turn) % (w.every || 1) === 0;
  const spec = (w, i) => { const e = w.units[i % w.units.length]; return typeof e === 'string' ? { tpl: e } : e; };
  const blockers = (S, w) => (w.block || []).map(([x, y]) => Core.unitAt(S, x, y)).filter(o => o && o.side === 'ta');
  // Các đợt sẽ tới ở lượt `turn` (mặc định lượt hiện tại), chưa tới. Trả về [{ i, side, tiles:[[x,y,tpl]], blocked:[uid] }].
  function reinforceDue(S, turn) {
    const t = turn != null ? turn : S.turn, out = [];
    (S.reinforce || []).forEach((w, i) => {
      if (!onTurn(w, t) || (w.fired || []).includes(t)) return;
      out.push({ i, side: waveSide(w), tiles: w.at.map((p, j) => [p[0], p[1], spec(w, j).tpl]), blocked: blockers(S, w).map(o => o.uid) });
    });
    return out;
  }
  // Cuối lượt phe `side`: chạy các đợt đến hạn. Trả về sự kiện cho phần vẽ: { uid, kind:'reinforce' } (quân mới) ·
  // { uid, kind:'rblock' } (quân ta đứng chặn) · { x, y, kind:'rskip' } (ô bị chiếm).
  function reinforce(S, side, data) {
    const ev = []; let uid = S.units.reduce((m, u) => Math.max(m, u.uid), 0) + 1;
    for (const d of reinforceDue(S)) {
      const w = S.reinforce[d.i]; if (waveSide(w) !== side) continue;
      (w.fired = w.fired || []).push(S.turn);
      if (d.blocked.length) { for (const id of d.blocked) ev.push({ uid: id, id: 'rblock', kind: 'rblock' }); continue; }
      w.at.forEach(([x, y], j) => {
        if (Core.unitAt(S, x, y) || Core.chestAt(S, x, y)) { ev.push({ x, y, kind: 'rskip' }); return; }
        const e = spec(w, j), u = Core.makeUnit(e.tpl, data, side, x, y, uid++, { lv: e.lv });
        if (e.ai) Object.assign(u.ai, e.ai);
        u.done = true; u.reinf = S.turn; S.units.push(u);
        ev.push({ uid: u.uid, id: 'reinforce', kind: 'reinforce' });
      });
    }
    if (ev.some(e => e.kind === 'reinforce')) { Core.refreshAuras(S); Core.dive(S, side, data); }
    return ev;
  }
  // Còn đợt viện binh phe `side` sắp tới không (lượt hiện tại chưa chạy, hoặc lượt sau) — tuần 10 mục 2, cho điều kiện thắng rout.
  //   Đợt không có until mà có every = không bao giờ hết. Đợt bị chặn vẫn tính là còn (lượt sau lại tới).
  function reinforcePending(S, side) {
    return (S.reinforce || []).some(w => {
      if (waveSide(w) !== (side || 'dich')) return false;
      const ev = w.every || 0, end = w.until != null ? w.until : ev ? Infinity : w.turn;
      let t = Math.max(S.turn, w.turn);
      if (ev) t += (ev - (t - w.turn) % ev) % ev; else if (t !== w.turn) return false;
      if (t === S.turn && (w.fired || []).includes(t)) t += ev || Infinity;
      return t <= end;
    });
  }
  // Kiểm tra khai báo viện binh (chapters.json / map). Trả về mảng lỗi.
  function validateReinforce(list, w, h, data, where) {
    const errs = [], inside = p => Array.isArray(p) && p[0] >= 0 && p[0] < w && p[1] >= 0 && p[1] < h;
    if (!Array.isArray(list)) return [`${where}: reinforce phải là mảng`];   // [dev]
    list.forEach((r, i) => {
      const p = `${where}: reinforce[${i}]`;
      if (!(Number.isInteger(r.turn) && r.turn >= 1)) errs.push(`${p}: turn phải là số nguyên ≥ 1`);
      if (r.every != null && !(Number.isInteger(r.every) && r.every >= 1)) errs.push(`${p}: every phải là số nguyên ≥ 1`);
      if (r.until != null && !(Number.isInteger(r.until) && r.until >= r.turn)) errs.push(`${p}: until phải ≥ turn`);
      if (r.side != null && !['dich', 'npc'].includes(r.side)) errs.push(`${p}: side chỉ 'dich' | 'npc'`);
      if (!Array.isArray(r.at) || !r.at.length || !r.at.every(inside)) errs.push(`${p}: at phải là [[x,y],...] trong map`);
      if (r.block != null && (!Array.isArray(r.block) || !r.block.every(inside))) errs.push(`${p}: block phải là [[x,y],...] trong map`);
      if (!Array.isArray(r.units) || !r.units.length) errs.push(`${p}: thiếu units`);
      else r.units.forEach(e => { const t = typeof e === 'string' ? e : e && e.tpl; if (!data.units.templates[t]) errs.push(`${p}: mẫu lạ '${t}'`); });
    });
    return errs;
  }

  // ----- Nói chuyện / chiêu mộ (tuần 9 mục 1, Ch.4 — Sư Không giải cứu bằng hội thoại; GDD 7, 9.2) -----
  // S.recruit = [{ tpl, by?: [id mẫu], lines: ['_by' | id mẫu, ...] }] (chapters.json → recruit, map thử → recruit).
  // Quân NPC dựng từ tpl; quân ta (thuộc by nếu có) đứng kề → hành động Nói chuyện thay Đánh: NPC sang phe ta (giữ HP, trạng thái, tài nguyên),
  // hành vi AI về của mẫu; người nói hết hành động. Người được chiêu mộ chưa đi lượt này (lượt ta) thì hành động được ngay. Không gọi RNG.
  // Câu thoại: data/i18n talk.<tpl>.<i>; '_by' = người nói (ai nói cũng hợp câu).
  // Tuần 10 mục 2 (Ch.7): rescue: true = GIẢI CỨU quân bị giữ (roster N { tpl, held: true }) — nút "Giải cứu" thay "Nói chuyện", điều kiện thắng
  //   rescue (34-core). Quân bị giữ không bị nhắm / không hành động (Core.isHeld) tới khi được cứu.
  function talkTargets(S, u) {
    if (!S.recruit || !u || u.side !== 'ta' || u.hp <= 0) return [];
    return S.units.filter(o => o.hp > 0 && o.side === 'npc' && Math.abs(o.x - u.x) + Math.abs(o.y - u.y) === 1
      && S.recruit.some(r => r.tpl === o.tpl && (!r.by || r.by.includes(u.tpl))));
  }
  function talk(S, u, x, y, data) {
    const o = talkTargets(S, u).find(o => o.x === x && o.y === y);
    if (!o) return { ok: false, error: `không nói chuyện được với ô (${x},${y})` };
    const r = S.recruit.find(r => r.tpl === o.tpl);
    o.side = 'ta'; o.recruited = S.turn; o.done = S.phase !== 'ta'; delete o.held;   // giải cứu quân bị giữ (Ch.7, tuần 10 mục 2)
    o.ai = Object.assign({}, ((data && data.units.templates[o.tpl]) || {}).ai || {});
    (S.recruited = S.recruited || []).push(o.tpl);
    if (Core.refreshAuras) Core.refreshAuras(S);
    return { ok: true, unit: o.uid, tpl: o.tpl, by: u.tpl, rescue: !!r.rescue, lines: (r.lines || []).map(w => w === '_by' ? u.tpl : w) };
  }
  // Kiểm tra recruit: mẫu có trong roster N của map, by là mẫu có thật, lines là '_by' / id mẫu. Trả về mảng lỗi.
  function validateRecruit(list, m, data, where) {
    if (!Array.isArray(list)) return [`${where}: recruit phải là mảng`];   // [dev]
    const errs = [], N = ((m.roster || {}).N || []).map(Core.rosterTpl);
    list.forEach((r, i) => {
      const p = `${where}: recruit[${i}]`;
      if (!r || !data.units.templates[r.tpl]) return errs.push(`${p}: mẫu lạ '${r && r.tpl}'`);
      if (!N.includes(r.tpl)) errs.push(`${p}: '${r.tpl}' không có trong roster N của map`);
      if (r.rescue != null && typeof r.rescue !== 'boolean') errs.push(`${p}: rescue phải là true/false`);
      if (r.by != null && (!Array.isArray(r.by) || !r.by.every(t => data.units.templates[t]))) errs.push(`${p}: by phải là mảng id mẫu`);
      if (!Array.isArray(r.lines) || !r.lines.length || !r.lines.every(w => w === '_by' || data.units.templates[w])) errs.push(`${p}: lines phải là ['_by' | id mẫu, ...]`);
      else r.lines.forEach((w, j) => { for (const l in data.i18n || {}) if (!data.i18n[l][`talk.${r.tpl}.${j}`]) errs.push(`${p}: i18n ${l} thiếu 'talk.${r.tpl}.${j}'`); });
    });
    return errs;
  }
  // Quân bị giữ (u.held, tuần 10 mục 2): không bị nhắm (đánh / kỹ năng / vật phẩm), không đe dọa, không hành động tới khi được giải cứu (Core.talk).
  const isHeld = u => !!(u && u.held && u.hp > 0);
  return { takeLoot, reinforceDue, reinforce, reinforcePending, validateReinforce, talkTargets, talk, validateRecruit, isHeld };
})());
