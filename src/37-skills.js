// ===== Vân Đăng · Khung kỹ năng =====
// Logic thuần (GDD 2.6): không THREE, không DOM. Gắn thêm hàm vào Core (cần 34-core.js + 36-combat.js).
// Dữ liệu: data/skills.json. Đơn vị (makeUnit) có u.skills [id], u.res {tàiNguyên: còn}, u.resMax {tàiNguyên: tối đa}.
// Kỹ năng thay cho hành động Đánh: phần chơi gọi Core.useSkill rồi đặt u.done = true như khi đánh.
// Hiệu ứng: 'damage' và 'heal' (tuần 4) chạy thật (dùng Core.fight: công thức + khắc chế 36-combat, 1 đòn, không phản đòn).
// Tuần 8 mục 1: status / buff / debuff / shield gắn trạng thái thật (35-status, data/status.json); luật chương noStatus chặn 6 trạng thái GDD 2.7.
// Tuần 8 mục 2 (GDD 2.6, 2.8, 7): mọi hiệu ứng chạy thật —
//   push (Trấn): đẩy mục tiêu ra xa người dùng dist ô (pushPreview); ô sau lưng không vào được (mép map, quân, rương, ô cháy, địa hình
//     mục tiêu không đi được, cao hơn) → đứng yên, mất `bump` HP do va (không hạ gục); quân có cờ noPush (Trói) không nhúc nhích, không mất máu;
//     đẩy vào ô nước (cờ địa hình 'nuoc') → trạng thái `water` (Ướt), trừ quân bay / nhãn Thủy. Đẩy trước, các hiệu ứng sau áp ở ô mới.
//   ignite (Hỏa): ô đích có cờ dotDuoc cháy `turns` lượt (S.fires, không lan, chặn đường — 34-core moveCost); quân đứng trên ô cháy
//     đầu lượt phe nó bị `burn` (Bỏng). Cháy cả khi đòn trượt.
//   light (Soi): nguồn sáng S.lights bán kính `radius` trong `turns` lượt (Core.litAt — móc nối cho sương, tuần 8 mục 4).
//   refresh (Hát Xẩm): đồng đội kề đã đi xong được hành động thêm (u.done = false, u.refreshed); không cho người có kỹ năng refresh
//     (không dây chuyền), không cho quân Ngủ / Mê hoặc, mỗi quân tối đa 1 lần mỗi lượt (u.refreshed xoá ở đầu lượt phe nó).
// Tuần 9 mục 4 (Lam Thủy, GDD 2.8, 7):
//   flood (Triều): ô đích (FLOODABLE: đồng / đường / đầm lầy; không rương / lửa / tháp / ô đã ngập) thành nước nông '~' trong `turns` lượt —
//     đổi thẳng S.tiles[i].c (mọi luật địa hình tự theo: chi phí đi, cờ nuoc / dan, Ma da lặn / kéo), lưu ô cũ ở S.floods [{ x, y, until, was }],
//     hết hạn ở đầu lượt ta thì trả lại. Quân đứng trên ô bị `water` (Ướt), trừ quân bay / nhãn Thủy.
//   push + pull (Cuốn): kéo mục tiêu VỀ PHÍA người dùng dist ô (cùng luật chặn như đẩy; không kéo vào ô người dùng).
//   chain (Sét Ướt): sau đòn chính trúng, sét lan qua ô dẫn (cờ địa hình dan: nước, đầm lầy) hoặc ô có quân đang Ướt, trong bán kính radius quanh
//     mục tiêu; mỗi quân thù địch trên vùng lan nhận 1 đòn (chainTargets, cùng RNG, thứ tự đọc) — không phản đòn / đánh đôi / EXP.
// Thời hạn ô cháy / nguồn sáng: until = S.turn + turns, tắt ở ĐẦU lượt ta có S.turn ≥ until (envPhaseStart) → "2 lượt" = lượt đang dùng + 1 lượt ta nữa.
Object.assign(Core, (() => {
  const FOES = { ta: ['dich'], dich: ['ta', 'npc'], npc: ['dich'] };   // giống 36-play.js
  const TARGETS = ['enemy', 'ally', 'tile'];
  const hostile = (a, b) => (FOES[a.side] || []).includes(b.side);
  const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
  const getSkill = (id, data) => { const k = data.skills && data.skills.skills[id]; if (!k) throw new Error('không có kỹ năng ' + id); return k; };

  const isRefresh = (k) => k.effects.some(e => e.type === 'refresh');
  // Đồng đội o nhận được Hát Xẩm không: đã đi xong, còn sống, hành động được, không bị Mê hoặc, chưa được hát lượt này, không có kỹ năng refresh.
  function canRefresh(o, data) {
    if (!o || o.hp <= 0 || !o.done || o.refreshed) return false;
    if (Core.canAct && (!Core.canAct(o) || Core.charmed(o))) return false;
    return !(o.skills || []).some(id => data.skills.skills[id] && isRefresh(data.skills.skills[id]));
  }

  // Xem trước một cú đẩy (hiệu ứng push e) của u lên tg — dùng chung cho useSkill, dự báo, AI (opts.from = ô đứng thử của u).
  // Trả về { from:[x,y], to:[x,y], moved, bump, wet, why } — why: null | 'rooted' | 'edge' | 'unit' | 'chest' | 'fire' | 'up' | 'terrain'.
  function pushPreview(S, u, tg, e, data, opts) {
    const [ux, uy] = (opts && opts.from) || [u.x, u.y], from = [tg.x, tg.y];
    const out = { from, to: from.slice(), moved: false, bump: 0, wet: false, why: null };
    if ((tg.statuses || []).some(s => s.noPush)) { out.why = 'rooted'; return out; }
    let dx = Math.sign(tg.x - ux), dy = Math.sign(tg.y - uy);
    if (dx && dy) { if (Math.abs(tg.x - ux) >= Math.abs(tg.y - uy)) dy = 0; else dx = 0; }
    if (e.pull) { dx = -dx; dy = -dy; }   // Cuốn (tuần 9 mục 4): kéo về phía người dùng — ô người dùng tính là có quân (occupied) nên không kéo chồng lên
    if (!dx && !dy) { out.why = 'edge'; return out; }
    // Ô có quân chặn: u coi như đứng ở ô (ux,uy) (AI thử ô khác), tg không tự chặn mình.
    const occupied = (x, y) => { if (x === ux && y === uy) return true; const o = Core.unitAt(S, x, y); return !!o && o !== tg && o !== u; };
    let [cx, cy] = from;
    for (let k = 0; k < (e.dist || 1); k++) {
      const nx = cx + dx, ny = cy + dy;
      const why = !Core.inside(S, nx, ny) ? 'edge' : occupied(nx, ny) ? 'unit' : Core.chestAt(S, nx, ny) ? 'chest' : Core.fireAt(S, nx, ny) ? 'fire'
        : Core.heightAt(S, nx, ny) > Core.heightAt(S, cx, cy) ? 'up' : Core.stepCost(S, cx, cy, nx, ny, tg.moveType, data) === null ? 'terrain' : null;
      if (why) { out.why = why; break; }
      cx = nx; cy = ny;
    }
    out.to = [cx, cy]; out.moved = cx !== from[0] || cy !== from[1];
    if (out.why && out.why !== 'rooted') out.bump = Math.max(0, Math.min(e.bump | 0, tg.hp - 1));   // va: không hạ gục (như Bỏng)
    const T = Core.terrainOf(S, cx, cy, data);
    out.wet = !!(out.moved && e.water && T && (T.flags || []).includes('nuoc') && tg.moveType !== 'bay' && !(tg.tags || []).includes('Thuy'));
    return out;
  }

  // Đầu lượt phe side (36-play startPhase, sau khi tăng S.turn, trước Core.statusPhaseStart):
  //   xoá cờ u.refreshed của phe đó; đầu lượt ta: tắt ô cháy / nguồn sáng hết hạn; quân phe side đứng trên ô cháy bị Bỏng (fresh → statusPhaseStart trừ HP luôn).
  // opts: { noStatus }. Trả về sự kiện cho phần vẽ: { kind: 'fireOut' | 'lightOut', x, y } và sự kiện applyStatus.
  function envPhaseStart(S, side, data, opts) {
    const ev = Core.towerPhaseStart ? Core.towerPhaseStart(S, side, data) : [], noStatus = !!((opts && opts.noStatus) || (S.rules && S.rules.noStatus));   // tháp đèn (tuần 9 mục 2): gián đoạn / sáng — trước Bỏng
    for (const u of S.units) if (u.side === side && u.refreshed) delete u.refreshed;
    if (side === 'ta' && S.floods) {   // Triều hết hạn (tuần 9 mục 4): trả lại địa hình cũ
      for (const f of S.floods.filter(f => S.turn >= f.until)) { const t = Core.tile(S, f.x, f.y); if (t) t.c = f.was; ev.push({ kind: 'floodOut', x: f.x, y: f.y }); }
      S.floods = S.floods.filter(f => S.turn < f.until); if (!S.floods.length) delete S.floods;
    }
    if (side === 'ta' && S.walls && Core.wallExpire) ev.push(...Core.wallExpire(S));   // vách / đá lở hết hạn (tuần 10 mục 1, 35-moc)
    if (S.tide && Core.tidePhaseStart) ev.push(...Core.tidePhaseStart(S, side, data));   // thủy triều đổi mức đầu lượt ta: ngập / đẩy lên ô cao / Ướt (tuần 10 mục 3a, 35-trieu)
    if (S.lanterns && Core.lanternPhaseStart) ev.push(...Core.lanternPhaseStart(S, side, data));   // đèn lồng của dân: buff quân ta trong bán kính (sau khi nước đẩy)
    if (side === 'ta') for (const k of ['fires', 'lights']) {
      if (!S[k]) continue;
      const out = f => f.until != null && S.turn >= f.until;   // until null: nguồn sáng cố định của map (đuốc, tháp đã thắp — tuần 8 mục 4)
      for (const f of S[k].filter(out)) ev.push({ kind: k === 'fires' ? 'fireOut' : 'lightOut', x: f.x, y: f.y });
      S[k] = S[k].filter(f => !out(f)); if (!S[k].length) delete S[k];
    }
    if (side === 'ta' && Core.heatIron) ev.push(...Core.heatIron(S, data));   // nung Khối sắt kề ô cháy (35-phepxua)
    // Cơ chế quái (tuần 8 mục 3): Ma da phe side lặn lại nếu đứng ô nước; tính lại tiếp sức.
    ev.push(...Core.dive(S, side, data)); Core.refreshAuras(S);
    for (const f of S.fires || []) {
      const u = Core.unitAt(S, f.x, f.y);
      if (u && u.side === side && f.burn && data.status) { const v = Core.applyStatus(u, { id: f.burn }, data, { phase: side, noStatus }); if (v && v.kind !== 'up') ev.push(v); }   // đang Bỏng thì chỉ làm mới thời hạn, không báo lại
    }
    return ev;
  }

  // ----- Triều + Sét Ướt (tuần 9 mục 4) -----
  const FLOODABLE = ['.', '=', 'S'];
  const floodAt = (S, x, y) => !!(S.floods && S.floods.some(f => f.x === x && f.y === y));
  // Ô (x,y) biến thành nước được không: đồng / đường / đầm lầy, không rương, không cháy, chưa ngập.
  function canFlood(S, x, y) { const t = Core.tile(S, x, y); return !!t && FLOODABLE.includes(t.c) && !Core.chestAt(S, x, y) && !Core.fireAt(S, x, y) && !floodAt(S, x, y); }
  const isFlood = k => k.effects.some(e => e.type === 'flood');
  // Ô (x,y) có làm mục tiêu được cho kỹ năng nhắm ô k không (Triều: canFlood · Dựng Vách: canWall · Nâng Đất: canRaise — tuần 10 mục 1, 35-moc).
  function tileOk(S, k, x, y) {
    for (const e of k.effects) {
      if (e.type === 'flood' && !canFlood(S, x, y)) return false;
      if (e.type === 'wall' && !e.at && !(Core.canWall && Core.canWall(S, x, y))) return false;
      if (e.type === 'raise' && !(Core.canRaise && Core.canRaise(S, x, y))) return false;
    }
    return true;
  }
  const wetOf = o => !!(o && (o.statuses || []).some(s => s.id === 'uot'));
  // Vùng lan của Sét Ướt từ mục tiêu tg (hiệu ứng chain e): BFS qua ô dẫn (cờ dan) / ô có quân Ướt, bán kính e.radius quanh tg.
  // wet0: tg có đang Ướt (tính trước đòn chính). Trả về quân thù địch của u trên vùng lan (trừ tg), thứ tự đọc.
  function chainTargets(S, u, tg, e, data, wet0) {
    if (!tg) return [];
    const R = e.radius | 0, conduct = (x, y) => { const T = Core.terrainOf(S, x, y, data); if (T && (T.flags || []).includes('dan')) return true; const o = Core.unitAt(S, x, y); return !!(o && o.hp > 0 && wetOf(o)); };
    const wet = wet0 != null ? wet0 : wetOf(tg);
    if (!conduct(tg.x, tg.y) && !wet) return [];
    const seen = new Set([tg.y * S.w + tg.x]), q = [[tg.x, tg.y]];
    while (q.length) {
      const [cx, cy] = q.shift();
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const x = cx + dx, y = cy + dy, i = y * S.w + x;
        if (!Core.inside(S, x, y) || seen.has(i) || dist(x, y, tg.x, tg.y) > R || !conduct(x, y)) continue;
        seen.add(i); q.push([x, y]);
      }
    }
    return S.units.filter(o => o !== tg && o.hp > 0 && hostile(u, o) && Core.inside(S, o.x, o.y) && seen.has(o.y * S.w + o.x)).sort((a, b) => a.y - b.y || a.x - b.x);
  }

  // Hồi đầy tài nguyên cho mọi đơn vị (đầu trận; loadMap đã tạo đơn vị đầy sẵn, gọi lại khi mang đội sang trận mới).
  function refillResources(S) { for (const u of S.units) u.res = Object.assign({}, u.resMax); }

  // Đủ tài nguyên dùng kỹ năng chưa (không xét mục tiêu).
  function canAfford(u, id, data) {
    const k = getSkill(id, data);
    return (u.skills || []).includes(id) && u.hp > 0 && ((u.res && u.res[k.resource]) | 0) >= k.cost;
  }

  // Ô/đơn vị hợp lệ cho kỹ năng id khi u đứng ở opts.from = [x,y] (mặc định ô hiện tại — AI thử ô khác được).
  // Trả về [{ x, y, unit? }], sắp theo thứ tự đọc (trên→dưới, trái→phải) để tất định.
  // Không xét tài nguyên (menu vẫn liệt kê kỹ năng xám); dùng canAfford để biết có bấm được không.
  function skillTargets(S, u, id, data, opts) {
    const k = getSkill(id, data), [fx, fy] = (opts && opts.from) || [u.x, u.y];
    const [lo, hi] = k.range, out = [];
    // Sương (tuần 8 mục 4): quân địch đứng ô phe u chưa thấy không nhắm được. opts.grid = lưới đã tính (AI: tầm nhìn lúc lập kế hoạch).
    const g = opts && opts.grid !== undefined ? opts.grid : Core.fogOn && Core.fogOn(S) ? Core.visionGrid(S, u.side, data) : null;
    for (let y = Math.max(0, fy - hi); y <= Math.min(S.h - 1, fy + hi); y++)
      for (let x = Math.max(0, fx - hi); x <= Math.min(S.w - 1, fx + hi); x++) {
        const d = dist(fx, fy, x, y); if (d < lo || d > hi) continue;
        if (k.target === 'tile') { if (tileOk(S, k, x, y)) out.push({ x, y }); continue; }   // Triều / Dựng Vách / Nâng Đất: chỉ ô đổi được
        // Đơn vị chính mình được tính ở ô xuất phát (trường hợp AI thử ô khác).
        const o = (x === fx && y === fy) ? u : Core.unitAt(S, x, y);
        if (!o || o.hp <= 0 || (o === u && (x !== fx || y !== fy))) continue;
        if (Core.isHeld && Core.isHeld(o)) continue;   // quân bị giữ (Linh ở Ch.7, tuần 10 mục 2): không nhắm được, kể cả kỹ năng hỗ trợ
        if (k.target === 'enemy' ? !hostile(u, o) : (o !== u && hostile(u, o))) continue;
        if (hostile(u, o) && (Core.isHidden(S, o) || (g && !g[o.y * S.w + o.x]))) continue;   // Ma da đang lặn (tuần 8 mục 3) / trong sương (mục 4): không nhắm được
        if (isRefresh(k) && (o === u || !canRefresh(o, data))) continue;   // Hát Xẩm: chỉ đồng đội đã đi xong (tuần 8 mục 2)
        out.push({ x, y, unit: o });
      }
    return out;
  }

  // Điều kiện của một hiệu ứng (khóa "if" trong skills.json).
  function passes(cond, tg, tileT, hit) {
    if (!cond) return true;
    if (cond.onHit && !hit) return false;
    if (cond.vs || cond.vsStatus) {
      if (!tg) return false;
      const tags = tg.tags || [], st = (tg.statuses || []).map(s => typeof s === 'string' ? s : s.id);
      if (!(cond.vs || []).some(t => tags.includes(t)) && !(cond.vsStatus || []).some(s => st.includes(s))) return false;
    }
    if (cond.tileFlag && !(tileT && (tileT.flags || []).includes(cond.tileFlag))) return false;
    return true;
  }

  // Vũ khí tạm dựng từ hiệu ứng damage: loại = dmgType trong weapons.json (lấy magic + khắc chế), tầm = tầm kỹ năng.
  function skillWeapon(k, e, data, id, range) {
    const W = data.weapons, ty = W.types[e.dmgType];
    if (!ty) throw new Error(`kỹ năng: dmgType lạ '${e.dmgType}'`);
    return { id: 'skill', skill: id, type: e.dmgType, rank: 'E', magic: !!ty.magic, mt: e.mt | 0, hit: e.hit | 0, crit: e.crit | 0, wt: 0,
      minRange: (range || k.range)[0], maxRange: (range || k.range)[1], effective: (ty.effective || []).map(x => Object.assign({ id: x }, W.effectiveness[x])) };
  }
  function withWeapon(u, w, fn) { const o = u.weapon; u.weapon = w; try { return fn(); } finally { u.weapon = o; } }
  // Ngữ cảnh trận cho đòn kỹ năng: 1 đòn, không phản đòn.
  function ctxOf(S, u, tg, data, ctx) {
    return Object.assign({ mode: S.mode || 'casual', phase: S.phase, noStatus: !!(S.rules && S.rules.noStatus), data, S }, ctx, { distance: dist(u.x, u.y, tg.x, tg.y), atkTerrain: Core.terrainOf(S, u.x, u.y, data), defTerrain: Core.terrainOf(S, tg.x, tg.y, data), noCounter: true, noDouble: true });
  }

  // Hồi máu (chốt tuần 4, bản tối thiểu): lượng hồi = Phép + mt, không trượt, kẹp HP tối đa. Trả về số HP hồi thực.
  function healAmount(u, id, tg, data) {
    const e = getSkill(id, data).effects.find(f => f.type === 'heal');
    return e && tg && tg.hp > 0 ? Math.max(0, Math.min(tg.stats.hp - tg.hp, ((u.stats.mag | 0) + (e.mt | 0)))) : 0;
  }

  // Dự báo kỹ năng (không đổi trạng thái, cho bảng dự báo/AI). damage: forecast của 36-combat; null nếu kỹ năng không gây sát thương.
  // heal: số HP hồi thực nếu kỹ năng có hồi máu, ngược lại null.
  function skillForecast(S, u, id, x, y, data, ctx) {
    const k = getSkill(id, data), e = k.effects.find(f => f.type === 'damage'), tg = Core.unitAt(S, x, y);
    const out = { skill: id, cost: k.cost, resource: k.resource, damage: e && tg ? withWeapon(u, skillWeapon(k, e, data, id), () => Core.forecast(u, tg, ctxOf(S, u, tg, data, ctx))) : null,
      heal: k.effects.some(f => f.type === 'heal') ? healAmount(u, id, tg, data) : null };
    // Tuần 8 mục 2: hiệu ứng tất định xem trước được (khớp useSkill): đẩy, đốt ô, soi, hành động thêm.
    const tileT = Core.terrainOf(S, x, y, data);
    for (const f of k.effects) {
      if (f.type === 'push' && tg) out.push = pushPreview(S, u, tg, f, data);
      if (f.type === 'ignite') out.ignite = passes(f.if, tg, tileT, true) ? { turns: f.turns } : null;
      if (f.type === 'ignite' && Core.rootAt && Core.rootAt(S, x, y)) out.burnRoot = true;   // lửa đốt rễ (tuần 10 mục 1)
      if (f.type === 'light') out.light = { radius: f.radius, turns: f.turns };
      if (f.type === 'refresh') out.refresh = !!(tg && canRefresh(tg, data));
      if (f.type === 'wall') out.wall = { turns: f.turns, at: f.at && tg ? (Core.behindTile ? Core.behindTile(S, u.x, u.y, tg) : null) : [x, y], crush: !!(Core.rootAt && Core.rootAt(S, x, y) && !f.at) };   // Dựng Vách / Đá Lở (tuần 10 mục 1)
      if (f.type === 'raise') out.raise = { amount: f.amount || 1 };
      if (f.type === 'flood') out.flood = { turns: f.turns, wet: !!(tg && tg.moveType !== 'bay' && !(tg.tags || []).includes('Thuy')) };
      if (f.type === 'chain' && tg) {   // Sét Ướt: ai bị sét lan (nếu đòn chính trúng) + dự báo từng đòn lan (AI chấm điểm)
        const w = skillWeapon(k, f, data, id, [0, 99]);
        out.chain = chainTargets(S, u, tg, f, data).map(o => ({ uid: o.uid, x: o.x, y: o.y, fc: withWeapon(u, w, () => Core.forecast(u, o, ctxOf(S, u, o, data, ctx))) }));
      }
    }
    return out;
  }

  // Dùng kỹ năng id của u lên ô (x,y). ctx: { rng | seed, mode } như Core.fight.
  // Trả về { ok:false, error } nếu không hợp lệ (không trừ tài nguyên),
  // hoặc { ok:true, skill, cost, resource, left, x, y, target, combat, effects:[...] }.
  //   combat: kết quả Core.fight (nhật ký đòn, outcome) nếu có sát thương.
  //   effects: mỗi hiệu ứng { type, ...tham số, target uid, x, y, applied, skipped? } — skipped = điều kiện không khớp.
  function useSkill(S, u, id, x, y, data, ctx) {
    const k = getSkill(id, data);
    if (S.rules && S.rules.noSkills) return { ok: false, code: 'noSkills', error: 'chương này không dùng kỹ năng' };   // luật chương (data/chapters.json)
    if (!(u.skills || []).includes(id)) return { ok: false, code: 'notOwned', error: `${u.tpl} không có kỹ năng ${id}` };
    if (!canAfford(u, id, data)) return { ok: false, code: 'noRes', error: `không đủ tài nguyên ${k.resource}` };
    if (!skillTargets(S, u, id, data).some(t => t.x === x && t.y === y)) return { ok: false, code: 'badTarget', error: `ô (${x},${y}) không phải mục tiêu hợp lệ của ${id}` };
    u.res[k.resource] -= k.cost;
    if (u.sub) delete u.sub;   // dùng kỹ năng = lộ mình (ẩn nước, tuần 8 mục 3)
    // Một RNG cho cả lần dùng: đòn sát thương (Core.fight) rồi xác suất trạng thái (1RN) theo thứ tự hiệu ứng → tất định theo seed.
    ctx = Object.assign({}, ctx); if (!ctx.rng) ctx.rng = Core.rng(ctx.seed != null ? ctx.seed : 1);
    const tg = Core.unitAt(S, x, y), tileT = Core.terrainOf(S, x, y, data), sOpts = { phase: S.phase, noStatus: !!(S.rules && S.rules.noStatus) }, wet0 = wetOf(tg), had0 = tg ? (tg.statuses || []).map(s => s.id) : [];
    let combat = null, hit = true;
    const effects = [];
    for (const e of k.effects) {
      const live = !!(data.skills.effects[e.type] || {}).live;
      if (e.type === 'damage') {
        if (!tg) continue;
        combat = withWeapon(u, skillWeapon(k, e, data, id), () => Core.fight(u, tg, ctxOf(S, u, tg, data, ctx)));
        hit = combat.strikes.some(s => s.hit);
        effects.push({ type: 'damage', target: tg.uid, x, y, applied: true, hit, damage: combat.strikes.reduce((a, s) => a + s.damage, 0) });
        const px = Core.phepxuaTry && Core.phepxuaTry(S, tg, id, hit, had0, data, sOpts); if (px) effects.push(px);   // Phép xưa (35-phepxua)
        continue;
      }
      if (e.type === 'heal') {
        if (!tg || !passes(e.if, tg, tileT, hit)) continue;
        const amount = healAmount(u, id, tg, data); tg.hp += amount;
        effects.push({ type: 'heal', target: tg.uid, x, y, applied: true, amount, hp: tg.hp });
        continue;
      }
      const rec = Object.assign({}, e, { target: tg ? tg.uid : null, x, y, applied: live }); delete rec.if;
      if (!passes(e.if, tg, tileT, hit) || (tg && tg.hp <= 0 && e.type !== 'ignite' && e.type !== 'light' && e.type !== 'chain' && e.type !== 'wall')) { rec.skipped = true; rec.applied = false; effects.push(rec); continue; }
      if (e.type === 'flood') {   // Triều (tuần 9 mục 4): ô thành nước nông `turns` lượt; quân trên ô bị Ướt
        const t = Core.tile(S, x, y), until = (S.turn | 0) + (e.turns | 0);
        (S.floods = S.floods || []).push({ x, y, until, was: t.c }); t.c = '~';
        rec.until = until; rec.applied = true;
        if (tg && tg.hp > 0 && e.water && data.status && tg.moveType !== 'bay' && !(tg.tags || []).includes('Thuy')) { rec.wet = true; rec.statuses = [Core.applyStatus(tg, { id: e.water, turns: e.waterTurns }, data, sOpts)].filter(Boolean); }
        effects.push(rec); continue;
      }
      if (e.type === 'wall') {   // Dựng Vách (ô đích) / Đá Lở (at:'behind' — ô sau lưng mục tiêu, kể cả khi trượt) — tuần 10 mục 1, 35-moc
        const at = e.at ? (tg ? Core.behindTile(S, u.x, u.y, tg) : null) : [x, y];
        if (!at) { rec.applied = false; rec.why = 'blocked'; effects.push(rec); continue; }
        const w = Core.placeWall(S, at[0], at[1], e.turns, e.kind);
        Object.assign(rec, { x: at[0], y: at[1], until: w.until, crushed: w.crushed, applied: true }); effects.push(rec); continue;
      }
      if (e.type === 'raise') {   // Nâng Đất: +1 độ cao ô trống, giữ tới hết trận
        const r = Core.raiseTile(S, x, y, e.amount || 1);
        Object.assign(rec, { from: r.from, to: r.to, applied: true }); effects.push(rec); continue;
      }
      if (e.type === 'chain') {   // Sét Ướt (tuần 9 mục 4): đòn lan — cùng RNG, thứ tự đọc, không phản đòn / đánh đôi
        const w = skillWeapon(k, e, data, id, [0, 99]);
        rec.hits = chainTargets(S, u, tg, e, data, wet0).map(o => {
          const c = withWeapon(u, w, () => Core.fight(u, o, ctxOf(S, u, o, data, ctx)));
          return { target: o.uid, x: o.x, y: o.y, hit: c.strikes.some(s => s.hit), damage: c.strikes.reduce((a, s) => a + s.damage, 0), hp: o.hp, fell: !!c.outcome, outcome: c.outcome, combat: c };
        });
        rec.applied = rec.hits.length > 0; effects.push(rec); continue;
      }
      if (e.type === 'push') {   // đẩy (tuần 8 mục 2): logic chốt ngay, phần vẽ trượt quân từ rec.from tới rec.to
        const pv = pushPreview(S, u, tg, e, data);
        tg.x = pv.to[0]; tg.y = pv.to[1]; tg.hp -= pv.bump;
        Object.assign(rec, { from: pv.from, to: pv.to, moved: pv.moved, bump: pv.bump, why: pv.why, applied: pv.moved || pv.bump > 0 });
        if (pv.wet && data.status) { rec.wet = true; rec.statuses = [Core.applyStatus(tg, { id: e.water, turns: e.waterTurns }, data, sOpts)].filter(Boolean); }
        effects.push(rec); continue;
      }
      if (e.type === 'ignite') {   // đốt ô: chặn đường, quân đứng trên bị Bỏng ở đầu lượt phe nó (envPhaseStart); làm mới nếu đang cháy
        const f = (S.fires = S.fires || []).find(f => f.x === x && f.y === y), until = (S.turn | 0) + (e.turns | 0);
        if (f) f.until = Math.max(f.until, until); else S.fires.push({ x, y, until, burn: e.burn || null });
        rec.until = until; rec.applied = true; effects.push(rec); continue;
      }
      if (e.type === 'light') {   // nguồn sáng (Soi): móc nối cho sương (Core.litAt)
        const until = (S.turn | 0) + (e.turns | 0);
        (S.lights = S.lights || []).push({ x, y, r: e.radius | 0, until, uid: u.uid });
        rec.until = until; rec.applied = true; effects.push(rec); continue;
      }
      if (e.type === 'refresh') {   // Hát Xẩm: hành động thêm (skillTargets đã lọc canRefresh)
        rec.applied = !!(tg && canRefresh(tg, data));
        if (rec.applied) { tg.done = false; tg.refreshed = true; }
        effects.push(rec); continue;
      }
      const spec = data.status && Core.effectToStatus(e, data);
      if (spec) {   // trạng thái / chỉ số tạm (tuần 8): buff có radius → mọi đồng minh còn sống của u trong bán kính quanh ô đích
        const who = e.radius ? S.units.filter(o => o.hp > 0 && !hostile(u, o) && dist(o.x, o.y, x, y) <= e.radius) : tg ? [tg] : [];
        if (e.chance != null && !(Math.floor(ctx.rng() * 100) < e.chance)) { rec.applied = false; rec.roll = 'miss'; effects.push(rec); continue; }
        rec.statuses = who.map(o => Core.applyStatus(o, spec, data, sOpts)).filter(Boolean);
        rec.applied = rec.statuses.some(v => v.kind !== 'blocked');
        if (!rec.applied && rec.statuses.length) rec.blocked = rec.statuses[0].why;
      } else if (['status', 'buff', 'debuff', 'shield'].includes(e.type)) rec.applied = false;   // thiếu data/status.json (test cũ): chỉ ghi nhận
      effects.push(rec);
    }
    // Lửa đốt rễ (tuần 10 mục 1, 35-moc): kỹ năng có hiệu ứng ignite (Hỏa) đốt mất rễ ở ô đích, trúng hay trượt, rừng hay không.
    if (k.effects.some(e => e.type === 'ignite') && Core.rootAt && Core.clearRoot(S, x, y)) effects.push({ type: 'rootBurn', x, y, applied: true });
    if (k.effects.some(e => e.type === 'ignite') && Core.heatIron) for (const h of Core.heatIron(S, data, u)) effects.push({ type: 'heat', target: h.uid, applied: true });   // Hỏa nung Khối sắt của mình / quân kề (35-phepxua)
    Core.refreshAuras(S);   // tiếp sức (tuần 8 mục 3)
    return { ok: true, skill: id, cost: k.cost, resource: k.resource, left: u.res[k.resource], x, y, target: tg ? tg.uid : null, combat, effects };
  }

  // Kiểm tra skills.json + kỹ năng/tài nguyên của các mẫu đơn vị. Trả về mảng lỗi.
  function validateSkills(data) {
    const errs = [], K = data.skills;
    if (!K) return ['thiếu data/skills.json'];   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
    const cap = K.rangeCap || 4;
    for (const id in K.skills) {
      const k = K.skills[id], p = `kỹ năng ${id}`;   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
      if (!K.resources[k.resource]) errs.push(`${p}: tài nguyên lạ '${k.resource}'`);
      if (!(Number.isInteger(k.cost) && k.cost > 0)) errs.push(`${p}: cost phải là số nguyên > 0`);
      if (!TARGETS.includes(k.target)) errs.push(`${p}: target phải là ${TARGETS.join('/')}`);
      if (!Array.isArray(k.range) || k.range[0] < 0 || k.range[1] < k.range[0]) errs.push(`${p}: range phải là [min, max] với 0 ≤ min ≤ max`);
      else if (k.range[1] > cap) errs.push(`${p}: tầm ${k.range[1]} vượt giới hạn ${cap} (≈ 1/3 cạnh map)`);
      if (k.target === 'enemy' && k.range && k.range[0] < 1) errs.push(`${p}: kỹ năng nhắm địch cần range min ≥ 1`);
      if (!Array.isArray(k.effects) || !k.effects.length) errs.push(`${p}: thiếu effects`);
      for (const e of k.effects || []) {
        if (!K.effects[e.type]) errs.push(`${p}: loại hiệu ứng lạ '${e.type}'`);
        if (e.type === 'heal' && k.target !== 'ally') errs.push(`${p}: heal cần target ally`);
        if (e.type === 'damage' && (k.target !== 'enemy' || !data.weapons || !data.weapons.types[e.dmgType])) errs.push(`${p}: damage cần target enemy và dmgType là loại vũ khí`);
        if (e.type === 'status' && !Core.STATUS_IDS.includes(e.id) && !(data.status && data.status.statuses[e.id])) errs.push(`${p}: trạng thái lạ '${e.id}'`);   // + chỉ số tạm có cures (Tịnh Tâm, tuần 9)
        if (e.chance !== undefined && !(e.chance >= 0 && e.chance <= 100)) errs.push(`${p}: chance phải là 0–100`);
        if (e.type === 'push' && (k.target !== 'enemy' || !(e.dist >= 1) || (e.water && data.status && !data.status.statuses[e.water]))) errs.push(`${p}: push cần target enemy, dist ≥ 1, water là trạng thái`);
        if (e.type === 'ignite' && (!(e.turns >= 1) || (e.burn && data.status && !data.status.statuses[e.burn]))) errs.push(`${p}: ignite cần turns ≥ 1, burn là trạng thái`);
        if (e.type === 'light' && !(e.radius >= 0 && e.turns >= 1)) errs.push(`${p}: light cần radius ≥ 0, turns ≥ 1`);
        if (e.type === 'refresh' && (k.target !== 'ally' || k.range[0] < 1)) errs.push(`${p}: refresh cần target ally, range min ≥ 1 (không tự dùng)`);
        if (e.type === 'flood' && (k.target !== 'tile' || !(e.turns >= 1) || (e.water && data.status && !data.status.statuses[e.water]))) errs.push(`${p}: flood cần target tile, turns ≥ 1, water là trạng thái`);
        if (e.type === 'chain' && (k.target !== 'enemy' || !(e.radius >= 1) || !data.weapons || !data.weapons.types[e.dmgType] || !k.effects.some(f => f.type === 'damage'))) errs.push(`${p}: chain cần target enemy, radius ≥ 1, dmgType là loại vũ khí, và một hiệu ứng damage trước`);
        if (e.type === 'wall' && (!(e.turns >= 1) || (e.at ? !(e.at === 'behind' && k.target === 'enemy') : k.target !== 'tile'))) errs.push(`${p}: wall cần turns ≥ 1; nhắm ô (target tile) hoặc at 'behind' với target enemy`);
        if (e.type === 'raise' && (k.target !== 'tile' || !(e.amount == null || (Number.isInteger(e.amount) && e.amount >= 1)))) errs.push(`${p}: raise cần target tile, amount số nguyên ≥ 1`);
        if (e.type === 'push' && e.pull && k.range[0] < 2) errs.push(`${p}: push kéo (pull) cần range min ≥ 2`);
        if ((e.type === 'buff' || e.type === 'debuff') && !(['hit', 'avo', 'crit'].includes(e.stat) || Core.STAT_KEYS.includes(e.stat))) errs.push(`${p}: ${e.type} cần stat là chỉ số hoặc hit/avo/crit`);
      }
    }
    for (const t in data.units.templates) {
      const tpl = data.units.templates[t];
      const resources = { ...tpl.resources, ...tpl.skillResources };
      for (const r in resources) if (!K.resources[r]) errs.push(`mẫu ${t}: tài nguyên lạ '${r}'`);
      const nodes = tpl.skillTree || [], seen = new Set();
      for (const node of nodes) {
        if (seen.has(node.id) || (node.after && !seen.has(node.after))
          || (!node.lv && !node.class) || (node.lv != null && !(Number.isInteger(node.lv) && node.lv > 0 && node.lv <= Core.maxLv(data)))
          || (node.class && !data.classes?.classes[node.class])
          || (node.path && !(tpl.skillPaths || []).includes(node.path))) errs.push(`mẫu ${t}: nút kỹ năng không hợp lệ '${node.id}'`);
        seen.add(node.id);
      }
      if (nodes.length && (tpl.skills || []).some(id => !seen.has(id))) errs.push(`mẫu ${t}: thiếu kỹ năng gốc trong cây`);
      for (const id of new Set([...(tpl.skills || []), ...seen])) {
        const k = K.skills[id];
        if (!k) { errs.push(`mẫu ${t}: không có kỹ năng '${id}'`); continue; }
        if (!(resources[k.resource] >= k.cost)) errs.push(`mẫu ${t}: thiếu tài nguyên '${k.resource}' đủ dùng ${id}`);
      }
    }
    return errs;
  }

  return { FLOODABLE, canFlood, floodAt, tileOk, chainTargets, refillResources, canAfford, canRefresh, pushPreview, envPhaseStart, skillTargets, healAmount, skillForecast, useSkill, validateSkills };
})());
