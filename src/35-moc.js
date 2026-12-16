// ===== Vân Đăng · Rễ Mộc tinh · Xác & Quỷ nhập tràng · Địa hình của Sơn Nhạn (tuần 10 mục 1, GDD 2.7, 2.8, 7, 8, 9.2 Ch.6) =====
// Logic thuần, tất định, KHÔNG gọi RNG, không THREE/DOM. Gắn thêm hàm vào Core (cần 34-core; 35-status lúc chạy cho applyStatus).
//
// Rễ (trait re_lan của Mộc tinh, units.json): S.roots = [[x,y],...] (dữ liệu thuần → lưu tạm giữ nguyên).
//   - Cuối lượt phe chủ rễ (Core.hazardPhaseEnd, gọi sau viện binh): mỗi chủ rễ còn sống lan `per` ô, tổng không quá `max`.
//     Mỗi ô mới kề (4 hướng) chủ rễ hoặc một ô rễ; chọn ô gần quân thù địch gần nhất (khoảng cách ô), hòa thì gần chủ rễ hơn, rồi thứ tự đọc.
//     Rễ không mọc lên: vách '#', nước '~' 'W', tháp 'T', miếu 'P', ô có rương, ô đang cháy (rootPlan, xem trước được → AI, HUD).
//   - Sau khi lan: quân thù địch (không bay) đứng trên BẤT KỲ ô rễ nào → `status` (Trói) `turns` lượt — trừ quân vừa bị rễ quấn ở lần lan
//     trước (u.rootT = lượt bị quấn): bị quấn lượt t thì lượt t + 1 không đi được, lần lan cuối lượt t + 1 bỏ qua → lượt t + 2 đi được.
//   - Phá rễ: Chặt rễ (hành động thay Đánh của quân thù địch với rễ: xoá rễ ở ô đứng + 4 ô kề, Core.cutRoots) · Hỏa / đốt (ô bị đốt mất rễ,
//     ô cháy rễ không mọc vào — 37-skills) · Dựng Vách / Đá Lở đè lên ô rễ. Chủ rễ ngã → mọi rễ héo ngay (rootWither).
// Xác (trait goi_xac của Miêu quỷ): xác = S.corpses [[x,y]] (chương / map khai báo `corpses`) + quân Người phe địch / NPC đã ngã (còn trên map,
//   chưa dậy). Miêu quỷ đi QUA hoặc DỪNG trên ô có xác (Core.wakeCorpses sau mỗi lần đi) → xác dậy thành `tpl` (Quỷ nhập tràng) cùng phe,
//   ở chính ô đó nếu trống, không thì ô kề trống đầu tiên (B, Đ, N, T); quân mới đã đi (lượt sau mới đi). Mỗi Miêu quỷ gọi tối đa `max` xác.
// Vách (Dựng Vách, Đá Lở): ô '.', '=', 'F' trống (không quân / rương / lửa / ngập / tháp) → '#' trong `turns` lượt (S.walls, như Triều:
//   đổi thẳng S.tiles[i].c, trả lại ở đầu lượt ta có S.turn ≥ until). Nâng Đất: ô trống +1 độ cao (tối đa 3), giữ tới hết trận (S.raised).
Object.assign(Core, (() => {
  const FOES = { ta: ['dich'], dich: ['ta', 'npc'], npc: ['dich'] };
  const hostile = (a, b) => (FOES[a.side] || []).includes(b.side);
  const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const trait = (u, type) => (u && u.traits || []).find(t => t.type === type) || null;
  const byRead = (a, b) => a[1] - b[1] || a[0] - b[0];

  // ----- Rễ -----
  const NO_ROOT = ['#', '~', 'W', 'T', 'P'];
  const rootAt = (S, x, y) => !!(S.roots && S.roots.some(r => r[0] === x && r[1] === y));
  function canRoot(S, x, y) {
    const t = Core.tile(S, x, y);
    return !!t && !NO_ROOT.includes(t.c) && !Core.chestAt(S, x, y) && !Core.fireAt(S, x, y) && !rootAt(S, x, y);
  }
  const rootOwners = (S, side) => S.units.filter(u => u.hp > 0 && (!side || u.side === side) && trait(u, 're_lan') && Core.inside(S, u.x, u.y));
  function clearRoot(S, x, y) {
    if (!rootAt(S, x, y)) return false;
    S.roots = S.roots.filter(r => r[0] !== x || r[1] !== y); if (!S.roots.length) delete S.roots;
    return true;
  }
  // Ô rễ sẽ mọc ở lần lan kế của phe side (mặc định mọi chủ rễ). Không đổi trạng thái. Trả về [[x,y,uidChủ],...] theo thứ tự mọc.
  function rootPlan(S, data, side) {
    const out = [], taken = new Set((S.roots || []).map(r => r[1] * S.w + r[0]));
    for (const o of rootOwners(S, side)) {
      if (o.rootsSealed) continue;
      const tr = trait(o, 're_lan'), foes = S.units.filter(v => v.hp > 0 && hostile(o, v) && Core.inside(S, v.x, v.y) && !v.escaped);
      if (!foes.length) continue;
      const near = (x, y) => Math.min(...foes.map(v => dist(x, y, v.x, v.y)));
      for (let k = 0; k < (tr.per | 0) && taken.size < (tr.max || 99); k++) {
        let best = null;
        const seeds = [[o.x, o.y], ...[...taken].map(i => [i % S.w, (i / S.w) | 0])];
        for (const [sx, sy] of seeds) for (const [dx, dy] of DIRS) {
          const x = sx + dx, y = sy + dy, i = y * S.w + x;
          if (!Core.inside(S, x, y) || taken.has(i) || (x === o.x && y === o.y) || !canRoot(S, x, y)) continue;
          const c = [x, y, near(x, y), dist(x, y, o.x, o.y)];
          if (!best || c[2] < best[2] || (c[2] === best[2] && (c[3] < best[3] || (c[3] === best[3] && byRead(c, best) < 0)))) best = c;
        }
        if (!best) break;
        taken.add(best[1] * S.w + best[0]); out.push([best[0], best[1], o.uid]);
      }
    }
    return out;
  }
  // Rễ héo khi không còn chủ rễ nào sống. Trả về sự kiện.
  function rootWither(S) {
    if (!S.roots || rootOwners(S).length) return [];
    const ev = S.roots.map(([x, y]) => ({ kind: 'rootWither', x, y })); delete S.roots; return ev;
  }
  // Quân u có bị rễ của ai quấn không (thù địch với một chủ rễ, kể cả chủ đã ngã — rễ héo thì không còn ô nào).
  const rootFoe = (S, u) => S.units.some(o => trait(o, 're_lan') && hostile(o, u));
  // Chặt rễ: quân thù địch với rễ, còn sống, có ô rễ ở ô đứng hoặc 4 ô kề. Trả về các ô sẽ chặt.
  function cutTiles(S, u) {
    if (!u || u.hp <= 0 || !S.roots || !rootFoe(S, u)) return [];
    return [[u.x, u.y], ...DIRS.map(([dx, dy]) => [u.x + dx, u.y + dy])].filter(([x, y]) => rootAt(S, x, y));
  }
  function cutRoots(S, u, data) {
    const tiles = cutTiles(S, u);
    if (!tiles.length) return { ok: false, error: 'không có rễ ở ô đứng hay ô kề' };
    for (const [x, y] of tiles) clearRoot(S, x, y);
    if (u.side === 'ta') Core.legendRoots?.(S, tiles, data);
    return { ok: true, tiles, n: tiles.length };
  }

  // ----- Xác + Quỷ nhập tràng -----
  const fallenCorpse = (S, u) => u.hp <= 0 && !u.escaped && !u.risen && u.side !== 'ta' && (u.tags || []).includes('Nguoi') && Core.inside(S, u.x, u.y);
  // [{ x, y, uid? }]: xác khai báo sẵn + quân Người địch / NPC đã ngã (uid). Thứ tự đọc.
  function corpsesOf(S) {
    const out = (S.corpses || []).map(([x, y]) => ({ x, y }));
    for (const u of S.units) if (fallenCorpse(S, u) && !out.some(c => c.x === u.x && c.y === u.y)) out.push({ x: u.x, y: u.y, uid: u.uid });
    return out.sort((a, b) => a.y - b.y || a.x - b.x);
  }
  const corpseAt = (S, x, y) => corpsesOf(S).find(c => c.x === x && c.y === y) || null;
  // Số xác trên đường đi (không tính ô xuất phát). Dùng cho AI Miêu quỷ.
  function corpsesOnPath(S, path) {
    if (!path || path.length < 2) return 0;
    const C = corpsesOf(S); let n = 0;
    for (let i = 1; i < path.length; i++) if (C.some(c => c.x === path[i][0] && c.y === path[i][1])) n++;
    return n;
  }
  // Ô dậy của xác ở (x,y): chính ô nếu trống, không thì ô kề trống đầu tiên (đi được với quân bộ, không rương / lửa / vách).
  function riseTile(S, x, y, data) {
    const free = (a, b) => Core.inside(S, a, b) && !Core.unitAt(S, a, b) && !Core.chestAt(S, a, b) && Core.moveCost(S, a, b, 'bo', data) !== null;
    if (free(x, y)) return [x, y];
    for (const [dx, dy] of DIRS) if (free(x + dx, y + dy)) return [x + dx, y + dy];
    return null;
  }
  // Sau khi u (Miêu quỷ) đi theo path (đã đặt u ở ô cuối): xác trên đường dậy. Trả về sự kiện { uid, id:'rise', kind:'rise', from:[x,y] }.
  function wakeCorpses(S, u, path, data) {
    const tr = trait(u, 'goi_xac'); if (!tr || u.hp <= 0 || !path || path.length < 2) return [];
    const ev = []; let uid = S.units.reduce((m, o) => Math.max(m, o.uid), 0) + 1;
    for (let i = 1; i < path.length; i++) {
      if ((u.called | 0) >= (tr.max || 99)) break;
      const [px, py] = path[i], c = corpseAt(S, px, py); if (!c) continue;
      const at = riseTile(S, px, py, data); if (!at) continue;
      if (c.uid != null) S.units.find(o => o.uid === c.uid).risen = true;
      else { S.corpses = S.corpses.filter(q => q[0] !== px || q[1] !== py); if (!S.corpses.length) delete S.corpses; }
      const z = Core.makeUnit(tr.tpl, data, u.side, at[0], at[1], uid++, { lv: tr.lv });
      z.done = true; z.risen = true; z.home = [at[0], at[1]]; S.units.push(z); u.called = (u.called | 0) + 1;
      ev.push({ uid: z.uid, id: 'rise', kind: 'rise', from: [px, py], by: u.uid });
    }
    if (ev.length && Core.refreshAuras) Core.refreshAuras(S);
    return ev;
  }

  // ----- Vách / Đá lở / Nâng đất -----
  const WALLABLE = ['.', '=', 'F'];
  const wallAt = (S, x, y) => (S.walls || []).find(w => w.x === x && w.y === y) || null;
  function canWall(S, x, y) {
    const t = Core.tile(S, x, y);
    return !!t && WALLABLE.includes(t.c) && !Core.unitAt(S, x, y) && !Core.chestAt(S, x, y) && !Core.fireAt(S, x, y)
      && !(Core.floodAt && Core.floodAt(S, x, y)) && !(Core.towerAt && Core.towerAt(S, x, y)) && !wallAt(S, x, y);
  }
  function placeWall(S, x, y, turns, kind) {
    const t = Core.tile(S, x, y), until = (S.turn | 0) + (turns | 0), crushed = clearRoot(S, x, y);
    (S.walls = S.walls || []).push({ x, y, until, was: t.c, kind: kind || 'vach' }); t.c = '#';
    return { until, crushed };
  }
  // Đầu lượt ta (37-skills envPhaseStart): vách hết hạn trả lại địa hình cũ.
  function wallExpire(S) {
    if (!S.walls) return [];
    const ev = [];
    for (const w of S.walls.filter(w => S.turn >= w.until)) { const t = Core.tile(S, w.x, w.y); if (t) t.c = w.was; ev.push({ kind: 'wallOut', x: w.x, y: w.y }); }
    S.walls = S.walls.filter(w => S.turn < w.until); if (!S.walls.length) delete S.walls;
    return ev;
  }
  // Ô phía sau mục tiêu tg (nhìn từ ô (fx,fy) của người dùng) — Đá Lở lấp ô này. null nếu không lấp được.
  function behindTile(S, fx, fy, tg) {
    let dx = Math.sign(tg.x - fx), dy = Math.sign(tg.y - fy);
    if (dx && dy) { if (Math.abs(tg.x - fx) >= Math.abs(tg.y - fy)) dy = 0; else dx = 0; }
    if (!dx && !dy) return null;
    const x = tg.x + dx, y = tg.y + dy;
    return canWall(S, x, y) ? [x, y] : null;
  }
  const RAISE_NO = ['#', '~', 'W', 'T', 'S', 'B', 'F', 'M', 'P'];   // rừng / núi: cây cối vẽ cố định không nâng theo được
  function canRaise(S, x, y) {
    const t = Core.tile(S, x, y);
    return !!t && !RAISE_NO.includes(t.c) && (t.h | 0) < 3 && !Core.unitAt(S, x, y) && !Core.chestAt(S, x, y) && !Core.fireAt(S, x, y) && !wallAt(S, x, y) && !(Core.floodAt && Core.floodAt(S, x, y));
  }
  function raiseTile(S, x, y, amount) {
    const t = Core.tile(S, x, y), was = t.h | 0; t.h = Math.min(3, was + (amount || 1));
    (S.raised = S.raised || []).push([x, y, was]);
    return { from: was, to: t.h };
  }

  // ----- Vòng lượt -----
  // Cuối lượt phe side (36-play startPhase sau viện binh; tools/test_ch6 sim): rễ lan + quấn; rễ héo khi chủ rễ ngã.
  function hazardPhaseEnd(S, side, data) {
    const ev = rootWither(S); if (!data) return ev;
    const grow = rootPlan(S, data, side);
    if (grow.length) { S.roots = S.roots || []; for (const [x, y] of grow) { S.roots.push([x, y]); ev.push({ kind: 'rootGrow', x, y }); } }
    const owners = rootOwners(S, side); if (!owners.length || !S.roots || !data.status) return ev;
    const noStatus = !!(S.rules && S.rules.noStatus);
    for (const o of owners) {
      const tr = trait(o, 're_lan');
      for (const u of S.units) {
        if (u.hp <= 0 || !hostile(o, u) || u.moveType === 'bay' || !rootAt(S, u.x, u.y) || u.rootT === S.turn || u.rootT === S.turn - 1) continue;
        const v = Core.applyStatus(u, { id: tr.status || 'troi', turns: tr.turns || 1 }, data, { phase: side, noStatus });
        if (v && v.kind !== 'blocked') u.rootT = S.turn;
        if (v) ev.push(Object.assign(v, { root: true }));
      }
    }
    return ev;
  }
  // Dựng map: xác / rễ khai báo sẵn (chương ghi đè qua chapterMap, 39-save).
  function mocInit(S, m) {
    if (m.corpses && m.corpses.length) S.corpses = m.corpses.map(p => [p[0], p[1]]);
    if (m.roots && m.roots.length) S.roots = m.roots.map(p => [p[0], p[1]]);
    return S;
  }
  function validateMoc(m, data, where) {
    const errs = [], h = m.terrain.length, w = m.terrain[0].length, p = where ? where + ': ' : '';
    const list = (k, ok) => { if (m[k] === undefined) return; if (!Array.isArray(m[k])) return errs.push(p + k + ' phải là [[x,y],...]'); m[k].forEach((q, i) => { if (!Array.isArray(q) || !(q[0] >= 0 && q[0] < w && q[1] >= 0 && q[1] < h)) errs.push(`${p}${k}[${i}] nằm ngoài map`); else if (!ok(m.terrain[q[1]][q[0]])) errs.push(`${p}${k}[${i}] (${q}) đặt trên ô không hợp lệ '${m.terrain[q[1]][q[0]]}'`); }); };
    list('corpses', c => (data.terrain.tiles[c] || {}).cost && data.terrain.tiles[c].cost.bo !== null);
    list('roots', c => !NO_ROOT.includes(c));
    for (const t in data.units.templates) for (const tr of data.units.templates[t].traits || []) {
      if (tr.type === 'goi_xac' && !data.units.templates[tr.tpl]) errs.push(`mẫu ${t}: goi_xac tpl lạ '${tr.tpl}'`);   // [dev]
      if (tr.type === 're_lan' && (!(tr.per >= 1) || (data.status && !data.status.statuses[tr.status || 'troi']))) errs.push(`mẫu ${t}: re_lan cần per ≥ 1 và status là trạng thái`);   // [dev]
    }
    return errs;
  }

  return { rootAt, canRoot, clearRoot, rootPlan, rootWither, rootOwners, cutTiles, cutRoots, corpsesOf, corpseAt, corpsesOnPath, wakeCorpses,
    WALLABLE, wallAt, canWall, placeWall, wallExpire, behindTile, canRaise, raiseTile, hazardPhaseEnd, mocInit, validateMoc };
})());
