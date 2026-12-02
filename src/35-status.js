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
    const fresh = opts.phase != null && opts.phase === u.side, cured = (d.cures || []).filter(c => removeStatus(u, c));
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
    const ev = [];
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
