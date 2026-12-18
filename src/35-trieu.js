// ===== Vân Đăng · Thủy triều theo lượt + Đèn lồng của dân (tuần 10 mục 3a, GDD 8 Ngư tinh, 9 kết, 9.1 map A ngập, 9.2 Ch.8) =====
// Logic thuần, tất định, KHÔNG gọi RNG, không THREE/DOM. Gắn thêm hàm vào Core (cần 34-core; 35-status lúc chạy cho applyStatus).
//
// THỦY TRIỀU — map / chương khai báo `tide`: { cycle: [mức nước theo lượt], mask: [chuỗi mỗi hàng], water?: 'uot', waterTurns?: 2 }
//   - Mức nước lượt t = cycle[(t − 1) mod độ dài] (lượt 1 = phần tử đầu). Mask: '.' = không bao giờ ngập (đất cao, đường đê, cầu, nhà);
//     chữ số d (1–9) = ô ngập khi mức ≥ d: mức = d → NƯỚC NÔNG '~', mức > d → NƯỚC SÂU 'W'; mức < d → trả lại địa hình gốc.
//   - Đổi mức ở ĐẦU lượt ta (Core.tidePhaseStart, gọi trong envPhaseStart sau khi Triều / vách hết hạn). Mức của lượt 1 áp sẵn lúc dựng map (không báo).
//   - Đổi ô = đổi thẳng S.tiles[i].c (mọi luật địa hình tự theo: chi phí đi, cờ nuoc / dan → Sét Ướt lan, Ma da lặn). Địa hình gốc lưu ở
//     S.tide.base. Ô đang có Triều (S.floods) hay vách (S.walls) thì sửa `was` của bản ghi đó (hết hạn trả về đúng mức nước hiện tại).
//     Ô cháy bị nước nhấn → tắt lửa.
//   - LUẬT QUÂN (thứ tự đọc, từng quân một): ô dưới chân vừa NGẬP THÊM (khô → nông, nông → sâu, khô → sâu):
//       · quân bay / nhãn Thủy / loại di chuyển thủy: không sao;
//       · ô giờ quân đó không đứng được (quân bộ / nhẹ trên nước sâu) → BỊ ĐẨY LÊN Ô GẦN NHẤT đứng được: ô trống, không rương, không cháy,
//         không ngập (khô trước; không có ô khô thì ô đứng được bất kỳ) — gần nhất theo số ô (Manhattan), hòa thì ô CAO hơn, rồi thứ tự đọc;
//       · rồi bị `water` (Ướt) `waterTurns` lượt (noStatus chặn như mọi trạng thái).
//     Nước rút: quân thủy (Ma da…) mà ô dưới chân thành cạn không đứng được → cũng bị đẩy về ô nước gần nhất (cùng luật, không Ướt).
//   - BÁO TRƯỚC: suốt lượt trước khi nước lên, Core.tidePlan(S) = các ô sẽ ngập thêm ở đầu lượt ta kế (HUD tô xanh + dòng gợi ý, AI né).
//
// ĐÈN LỒNG CỦA DÂN — chương khai báo `lanterns`: { fx: { <id>: { light?: bán kính, status?: id trạng thái, r?: bán kính } }, at: [[x, y, fx], ...] }
//   - Số đèn = Save.lanterns(chiến dịch) (rương + làng giữ được qua các chương, GDD 9); lấy `at` theo thứ tự, tối đa hết danh sách (Core.lanternInit).
//   - Đèn `light` = nguồn sáng cố định (S.lights kind 'den') → soi tan sương bán kính đó. Đèn `status` = ĐẦU mỗi lượt ta (và lúc dựng trận) quân
//     ta còn sống đứng trong bán kính r nhận trạng thái đó (vd +2 Sức) — cùng luật đếm lượt của 35-status (gắn trong lượt ta: còn hết lượt địch
//     và lượt ta kế). Đèn không chiếm ô, không bị phá; S.lanterns lưu tạm giữ nguyên (dữ liệu thuần).
//
// TRIỀU CƯỜNG — trait `trieu_cuong` (Ngư tinh, tuần 10 mục 3b): { every, add, max }. Core.tideSurgeInit(S) gắn S.tide.surge = { uid, from, every,
//   add, max } (from = lượt bắt đầu trận / hiệp). Lượt t > from có (t − from) chia hết cho every mà chủ triều còn sống → mức nước lượt đó
//   = min(max, mức theo cycle + add) (không thấp hơn cycle). Vì vậy tidePlan / tideNext tự BÁO TRƯỚC suốt lượt trước (ô xanh, AI né).
//   Chủ triều ngã → hết triều cường, nước theo cycle gốc. Core.surgeNext(S) = lượt ta kế có triều cường không (HUD báo).
//
// SẬP CẦU — trait `sap_cau` (Thuồng luồng, tuần 10 mục 3b): { range }. Đầu lượt ta (sau khi nước đổi): quân mang trait còn sống, đứng cách
//   ô cầu 'B' còn nguyên ≤ range → BÁO cầu đó (S.bridgeWarn [{ x, y, uid, turn }]): tidePlan / tideNext coi ô cầu là "sắp ngập sâu" (HUD tô,
//   AI phe ta né). Đầu lượt địch kế: chủ còn sống VÀ vẫn cách ≤ range → cầu SẬP: ô thành nước sâu 'W' (S.bridgesDown, giữ tới hết trận),
//   quân đứng trên cầu bị đẩy lên ô gần nhất đứng được (luật shoreTile như nước lên) + Ướt (`water` của trait, mặc định uot, 2 lượt);
//   quân bay / Thủy không sao. Chủ ngã hoặc bị đẩy ra xa → huỷ báo, cầu còn nguyên. Loại di chuyển 'song' bơi được qua cầu đã sập.
Object.assign(Core, (() => {
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
  const CH = { nong: '~', sau: 'W' };
  const lexLess = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };

  // ----- Thủy triều -----
  const baseAt = (S, turn) => { const c = S.tide.cycle, n = c.length; return c[(((turn - 1) % n) + n) % n] | 0; };
  const alive = (S, uid) => S.units.some(u => u.uid === uid && u.hp > 0 && !u.escaped);
  // Lượt `turn` có triều cường không (chủ triều còn sống ở thời điểm xét).
  const surgeOn = (S, turn) => { const g = S.tide && S.tide.surge; return !!(g && turn > g.from && (turn - g.from) % g.every === 0 && alive(S, g.uid)); };
  const levelAt = (S, turn) => { const L = baseAt(S, turn), g = S.tide.surge; return surgeOn(S, turn) ? Math.max(L, Math.min(g.max, L + g.add)) : L; };
  const depthOf = (S, x, y) => { const ch = S.tide.mask[y][x]; return ch >= '1' && ch <= '9' ? +ch : 0; };
  const stateOf = (d, L) => !d || L < d ? 'kho' : L === d ? 'nong' : 'sau';
  const RANK = { kho: 0, nong: 1, sau: 2 };
  // Trạng thái ô (x,y) ở mức hiện tại: 'kho' | 'nong' | 'sau' (null nếu chương không có thủy triều).
  const tideAt = (S, x, y) => S.tide ? stateOf(depthOf(S, x, y), S.tide.level | 0) : null;
  const tideLevel = (S, turn) => S.tide ? levelAt(S, turn != null ? turn : S.turn) : 0;

  // Các ô đổi trạng thái khi mức nước từ L0 sang L1: [{ x, y, from, to, up }] thứ tự đọc.
  function changes(S, L0, L1) {
    const out = [];
    if (L0 === L1) return out;
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      const d = depthOf(S, x, y); if (!d) continue;
      const a = stateOf(d, L0), b = stateOf(d, L1);
      if (a !== b) out.push({ x, y, from: a, to: b, up: RANK[b] > RANK[a] });
    }
    return out;
  }
  // Báo trước: ô NGẬP THÊM ở đầu lượt ta kế (turn mặc định = S.turn + 1). Không đổi trạng thái.
  function tidePlan(S, turn) {
    if (!S.tide) return [];
    const out = changes(S, S.tide.level | 0, levelAt(S, turn != null ? turn : (S.turn | 0) + 1)).filter(c => c.up);
    for (const b of S.bridgeWarn || []) out.push({ x: b.x, y: b.y, from: 'kho', to: 'sau', up: true, bridge: true });   // cầu sắp sập (Thuồng luồng)
    return out;
  }
  // Ô (x,y) có ngập thêm ở lần đổi kế không; trả về trạng thái sẽ thành ('nong' | 'sau') hay null.
  function tideNext(S, x, y) {
    if (!S.tide) return null;
    if (bridgeWarnAt(S, x, y)) return 'sau';
    const d = depthOf(S, x, y); if (!d) return null;
    const a = stateOf(d, S.tide.level | 0), b = stateOf(d, levelAt(S, (S.turn | 0) + 1));
    return RANK[b] > RANK[a] ? b : null;
  }

  // Đặt địa hình ô theo trạng thái nước (tôn trọng Triều / vách đang phủ ô).
  function setTile(S, x, y, st) {
    const t = Core.tile(S, x, y), c = st === 'kho' ? S.tide.base[y * S.w + x] : CH[st];
    const f = (S.floods || []).find(q => q.x === x && q.y === y), w = (S.walls || []).find(q => q.x === x && q.y === y);
    if (w) { w.was = c; return; }
    if (f) { f.was = c; t.c = c === 'W' ? 'W' : '~'; return; }
    t.c = c;
    if (st !== 'kho' && S.fires) { S.fires = S.fires.filter(q => q.x !== x || q.y !== y); if (!S.fires.length) delete S.fires; }
  }
  const standOk = (S, u, x, y, data) => Core.moveCost(S, x, y, u.moveType, data) !== null;
  const immune = u => u.moveType === 'bay' || u.moveType === 'thuy' || (u.tags || []).includes('Thuy');
  // Ô gần nhất u đứng được (luật ở đầu file). Không có thì null.
  function shoreTile(S, u, data) {
    let best = null;
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
      if ((x === u.x && y === u.y) || Core.unitAt(S, x, y) || Core.chestAt(S, x, y) || Core.fireAt(S, x, y) || !standOk(S, u, x, y, data)) continue;
      // khóa so sánh: (không khô) → khoảng cách → cao hơn trước → thứ tự đọc
      const c = [immune(u) || tideAt(S, x, y) === 'kho' ? 0 : 1, dist(x, y, u.x, u.y), -(Core.tile(S, x, y).h | 0), y, x];
      if (!best || lexLess(c, best.c)) best = { x, y, c };
    }
    return best ? [best.x, best.y] : null;
  }
  // Đổi mức nước sang L. silent: không áp luật quân (dựng map). Trả về sự kiện cho phần vẽ.
  function applyLevel(S, L, data, opts) {
    const L0 = S.tide.level | 0, ch = changes(S, L0, L), ev = [];
    S.tide.level = L;
    for (const c of ch) { setTile(S, c.x, c.y, c.to); ev.push({ kind: c.up ? 'tideUp' : 'tideDown', x: c.x, y: c.y, to: c.to }); }
    if (!ch.length || (opts && opts.silent) || !data) return ev;
    const up = new Set(ch.filter(c => c.up).map(c => c.y * S.w + c.x)), noStatus = !!(S.rules && S.rules.noStatus);
    const hit = S.units.filter(u => u.hp > 0 && !u.escaped && Core.inside(S, u.x, u.y) && (up.has(u.y * S.w + u.x) || !standOk(S, u, u.x, u.y, data)))
      .sort((a, b) => a.y - b.y || a.x - b.x);
    for (const u of hit) {
      const rose = up.has(u.y * S.w + u.x);
      if (rose && immune(u)) continue;
      if (!standOk(S, u, u.x, u.y, data)) {
        const to = shoreTile(S, u, data);
        if (to) { ev.push({ uid: u.uid, id: 'tidePush', kind: 'tidePush', from: [u.x, u.y], to }); u.x = to[0]; u.y = to[1]; }
      }
      if (rose && S.tide.water && data.status) { const v = Core.applyStatus(u, { id: S.tide.water, turns: S.tide.waterTurns }, data, { phase: 'ta', noStatus }); if (v) ev.push(Object.assign(v, { tide: true })); }
    }
    if (Core.dive) ev.push(...Core.dive(S, null, data));   // Ma da / quái nước: lặn lại nếu giờ đứng ô nước
    return ev;
  }
  // Đầu lượt phe side (37-skills envPhaseStart): chỉ đầu lượt ta mới đổi mức nước.
  function tidePhaseStart(S, side, data) {
    if (!S.tide) return [];
    if (side === 'dich') return bridgeCollapse(S, data);
    if (side !== 'ta') return [];
    const L = levelAt(S, S.turn), ev = L === (S.tide.level | 0) ? [] : applyLevel(S, L, data);
    if (surgeOn(S, S.turn)) ev.push({ kind: 'surge', id: 'surge', uid: S.tide.surge.uid, level: L });   // nhãn nổi "Triều cường!" trên Ngư tinh
    ev.push(...bridgeWarnPhase(S));
    return ev;
  }

  // ----- Triều cường (Ngư tinh) -----
  const traitOf = (u, type) => ((u && u.traits) || []).find(t => t.type === type) || null;
  // Gắn triều cường cho chủ triều đầu tiên còn sống (thứ tự S.units). from mặc định = S.turn. Không có chủ → bỏ S.tide.surge.
  function tideSurgeInit(S, from) {
    if (!S.tide) return S;
    const u = S.units.find(o => o.hp > 0 && !o.escaped && traitOf(o, 'trieu_cuong'));
    if (!u) { delete S.tide.surge; return S; }
    const t = traitOf(u, 'trieu_cuong');
    S.tide.surge = { uid: u.uid, from: from != null ? from : S.turn | 0, every: t.every || 3, add: t.add || 1, max: t.max != null ? t.max : 9 };
    return S;
  }
  const surgeNext = S => !!(S.tide && surgeOn(S, (S.turn | 0) + 1));

  // ----- Sập cầu (Thuồng luồng) -----
  const bridgeWarnAt = (S, x, y) => (S.bridgeWarn || []).find(b => b.x === x && b.y === y) || null;
  // Cầu sập được: S.bridges (chương khai báo `bridges` [[x,y],...], vd 2 cầu tre của lạch Ch.8 — không tính bến tàu) còn là 'B'; không khai báo = mọi ô 'B'.
  const bridgesIntact = S => (S.bridges ? S.bridges.map(([x, y]) => Core.tile(S, x, y)).filter(Boolean) : S.tiles).filter(t => t.c === 'B').map(t => ({ x: t.x, y: t.y }));
  const near = (S, uid, b) => { const u = S.units.find(o => o.uid === uid); const t = u && traitOf(u, 'sap_cau'); return !!(u && u.hp > 0 && !u.escaped && t && dist(u.x, u.y, b.x, b.y) <= (t.range || 1)); };
  // Đầu lượt ta: cầu còn nguyên trong tầm một quân sap_cau còn sống → báo (mỗi cầu một lần).
  function bridgeWarnPhase(S) {
    const ev = [];
    for (const u of S.units) {
      const t = traitOf(u, 'sap_cau'); if (!t || u.hp <= 0 || u.escaped) continue;
      for (const b of bridgesIntact(S)) {
        if (dist(u.x, u.y, b.x, b.y) > (t.range || 1) || bridgeWarnAt(S, b.x, b.y)) continue;
        (S.bridgeWarn = S.bridgeWarn || []).push({ x: b.x, y: b.y, uid: u.uid, turn: S.turn | 0 });
        ev.push({ kind: 'bridgeWarn', x: b.x, y: b.y, by: u.uid });
      }
    }
    return ev;
  }
  // Đầu lượt địch: cầu đã báo sập nếu chủ còn sống + còn trong tầm; không thì huỷ báo.
  function bridgeCollapse(S, data) {
    const ev = []; if (!S.bridgeWarn) return ev;
    const list = S.bridgeWarn.slice().sort((a, b) => a.y - b.y || a.x - b.x); delete S.bridgeWarn;
    const noStatus = !!(S.rules && S.rules.noStatus);
    for (const b of list) {
      if (!near(S, b.uid, b) || Core.tile(S, b.x, b.y).c !== 'B') { ev.push({ kind: 'bridgeSafe', x: b.x, y: b.y }); continue; }
      Core.tile(S, b.x, b.y).c = 'W'; (S.bridgesDown = S.bridgesDown || []).push([b.x, b.y]);
      ev.push({ kind: 'bridgeDown', id: 'bridgeDown', uid: b.uid, x: b.x, y: b.y });   // uid = Thuồng luồng → nhãn nổi "Cầu sập!"
      const owner = S.units.find(o => o.uid === b.uid), tr = traitOf(owner, 'sap_cau') || {};
      const u = Core.unitAt(S, b.x, b.y);
      if (!u || u.hp <= 0 || immune(u)) continue;
      if (data && !standOk(S, u, u.x, u.y, data)) { const to = shoreTile(S, u, data); if (to) { ev.push({ uid: u.uid, id: 'tidePush', kind: 'tidePush', from: [u.x, u.y], to, bridge: true }); u.x = to[0]; u.y = to[1]; } }
      if (data && data.status) { const v = Core.applyStatus(u, { id: tr.water || 'uot', turns: tr.waterTurns || 2 }, data, { phase: 'dich', noStatus }); if (v) ev.push(Object.assign(v, { tide: true, bridge: true })); }
    }
    if (data && Core.dive) ev.push(...Core.dive(S, null, data));
    return ev;
  }
  // Dựng map (34-core loadMap): chép cấu hình, lưu địa hình gốc các ô có mask, áp mức nước lượt 1 (không báo).
  function tideInit(S, m) {
    if (!m.tide) return S;
    const T = m.tide;
    S.tide = { cycle: T.cycle.slice(), mask: T.mask.slice(), water: T.water || 'uot', waterTurns: T.waterTurns || 2, level: 0, base: {} };
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (depthOf(S, x, y)) S.tide.base[y * S.w + x] = Core.tile(S, x, y).c;
    applyLevel(S, levelAt(S, 1), null, { silent: true });
    return S;
  }

  // ----- Đèn lồng của dân -----
  // S.lanternCfg (chép từ map / chương). n = số đèn (Save.lanterns); null = mọi đèn (map thử). Trả về S.
  function lanternInit(S, n, data) {
    const cfg = S.lanternCfg; if (!cfg) return S;
    const k = n == null ? cfg.at.length : Math.max(0, Math.min(n | 0, cfg.at.length));
    S.lanterns = cfg.at.slice(0, k).map(([x, y, fx]) => ({ x, y, fx }));
    S.lanternN = n == null ? k : n | 0;
    for (const l of S.lanterns) { const f = cfg.fx[l.fx]; if (f.light) (S.lights = S.lights || []).push({ x: l.x, y: l.y, r: f.light, until: null, kind: 'den' }); }
    if (data) lanternBuff(S, data);
    return S;
  }
  const lanternAt = (S, x, y) => (S.lanterns || []).find(l => l.x === x && l.y === y) || null;
  // Đèn trạng thái soi tới ô (x,y): [{ lantern, fx }].
  function lanternsOver(S, x, y) {
    const cfg = S.lanternCfg; if (!cfg || !S.lanterns) return [];
    return S.lanterns.filter(l => { const f = cfg.fx[l.fx]; return f.status && dist(l.x, l.y, x, y) <= (f.r | 0); }).map(l => ({ lantern: l, fx: cfg.fx[l.fx] }));
  }
  // Đầu lượt ta: quân ta trong bán kính đèn nhận trạng thái của đèn. Trả về sự kiện applyStatus (+ lantern: true).
  function lanternBuff(S, data) {
    const ev = []; if (!S.lanterns || !data || !data.status) return ev;
    for (const u of S.units) {
      if (u.side !== 'ta' || u.hp <= 0 || u.escaped || !Core.inside(S, u.x, u.y)) continue;
      const got = new Set();
      for (const { fx } of lanternsOver(S, u.x, u.y)) {
        if (got.has(fx.status)) continue; got.add(fx.status);
        const v = Core.applyStatus(u, { id: fx.status }, data, { phase: 'ta' }); if (v) ev.push(Object.assign(v, { lantern: true }));
      }
    }
    return ev;
  }
  function lanternPhaseStart(S, side, data) { return side === 'ta' ? lanternBuff(S, data) : []; }

  // ----- Kiểm tra dữ liệu -----
  function validateTide(m, data, where) {
    const errs = [], p = where ? where + ': ' : '', h = m.terrain.length, w = m.terrain[0].length;
    if (m.tide !== undefined) {
      const T = m.tide;
      if (!T || !Array.isArray(T.cycle) || !T.cycle.length || !T.cycle.every(v => Number.isInteger(v) && v >= 0 && v <= 9)) errs.push(p + 'tide.cycle phải là mảng số nguyên 0–9');
      if (!T || !Array.isArray(T.mask) || T.mask.length !== h || T.mask.some(r => typeof r !== 'string' || r.length !== w || /[^.1-9]/.test(r))) errs.push(`${p}tide.mask phải là ${h} chuỗi dài ${w}, chỉ '.' và 1–9`);
      else T.mask.forEach((r, y) => [...r].forEach((c, x) => {
        if (c === '.') return;
        const t = m.terrain[y][x];
        if (!['.', '=', 'F', 'S', '~'].includes(t)) errs.push(`${p}tide.mask (${x},${y}) ngập trên ô '${t}' (chỉ đồng / đường / rừng / đầm / nước nông)`);
        if (m.units && m.units[y] && m.units[y][x] === 'C') errs.push(`${p}tide.mask (${x},${y}) có rương`);
      }));
      if (T && T.water !== undefined && data.status && !data.status.statuses[T.water]) errs.push(`${p}tide.water lạ '${T.water}'`);
    }
    if (m.lanterns !== undefined) {
      const L = m.lanterns, fx = (L && L.fx) || {};
      if (!L || typeof L.fx !== 'object' || !Array.isArray(L.at)) errs.push(p + 'lanterns phải là { fx: {...}, at: [[x, y, fx], ...] }');
      else {
        for (const k in fx) { const f = fx[k]; if (!(f.light >= 1) && !f.status) errs.push(`${p}lanterns.fx.${k}: cần light (bán kính ≥ 1) hoặc status`); if (f.status && data.status && !data.status.statuses[f.status]) errs.push(`${p}lanterns.fx.${k}: status lạ '${f.status}'`); }
        const seen = new Set();
        L.at.forEach((a, i) => {
          if (!Array.isArray(a) || !(a[0] >= 0 && a[0] < w && a[1] >= 0 && a[1] < h)) return errs.push(`${p}lanterns.at[${i}] nằm ngoài map`);
          if (!fx[a[2]]) errs.push(`${p}lanterns.at[${i}] fx lạ '${a[2]}'`);
          const t = m.terrain[a[1]][a[0]]; if (['#', 'W'].includes(t)) errs.push(`${p}lanterns.at[${i}] đặt trên ô '${t}'`);
          if (seen.has(a[1] * w + a[0])) errs.push(`${p}lanterns.at[${i}] trùng ô`); seen.add(a[1] * w + a[0]);
        });
      }
    }
    return errs;
  }

  // ----- Sóng dập lửa + Lặn lùi (Ngư tinh, T13-5) -----
  // dap_lua { radius, amount }: ĐẦU lượt ta (trước towerPhaseStart), chủ còn sống, không đang lặn lùi, cách tháp đang thắp dở (prog > 0) ≤ radius
  //   → tiến độ thắp − amount (không dưới 0; về 0 = mất chuỗi). Không ngẫu nhiên. Báo trước: Core.dousePlan(S) = tháp chưa sáng trong tầm chủ
  //   sẽ còn hoạt động ở lượt ta kế (HUD tô ô quanh tháp + gợi ý; AI phe ta ưu tiên đánh chủ).
  // lan_lui { pct, turns, max }: sau một trận (Core.afterFight) chủ còn sống bị MẤT HP mà HP ≤ pct% tối đa, không đang lặn, số lần < max
  //   → lặn lùi về ô nước sâu GỐC (không phải ô triều, không phải cầu sập) trong tầm đi, xa tháp nhất (hòa: thứ tự đọc); u.retreat = lượt cuối
  //   còn lặn (S.turn + turns), u.retreatN đếm số lần. Trong lúc lặn: không dập lửa, không hành động (38-ai), không đe dọa ô đứng.
//   khongChet: true (T13-5) → đòn đủ hạ chỉ còn 1 HP (36-combat đặt u.spared) và LUÔN lặn lùi (bỏ qua max; đang lặn thì giữ chỗ, lặn lại từ đầu).
//   Vì vậy chủ không bao giờ ngã: triều cường + dập lửa chạy tới hết hiệp.
  const retreating = (S, u, turn) => !!(u && u.retreat && (turn != null ? turn : S.turn | 0) <= u.retreat);
  const douseTowers = (S, u, tr) => (S.towers || []).filter(t => !t.lit && dist(u.x, u.y, t.x, t.y) <= (tr.radius | 0));
  // Báo trước: [{ uid, x, y, r }] — tháp sẽ bị dập ở đầu lượt ta kế nếu chủ còn đứng trong tầm (lượt ta: theo vị trí hiện tại).
  function dousePlan(S) {
    const out = [], next = (S.turn | 0) + 1;
    for (const u of S.units) {
      const tr = traitOf(u, 'dap_lua'); if (!tr || u.hp <= 0 || u.escaped || retreating(S, u, next)) continue;
      for (const t of douseTowers(S, u, tr)) out.push({ uid: u.uid, x: t.x, y: t.y, r: tr.radius | 0 });
    }
    return out;
  }
  function dousePhaseStart(S, side) {
    const ev = []; if (side !== 'ta' || !S.towers) return ev;
    for (const u of S.units) {
      const tr = traitOf(u, 'dap_lua'); if (!tr || u.hp <= 0 || u.escaped || retreating(S, u)) continue;
      for (const t of douseTowers(S, u, tr)) {
        if (!(t.prog > 0)) continue;
        t.prog = Math.max(0, t.prog - (tr.amount || 1));
        ev.push({ kind: 'douse', id: 'douse', uid: u.uid, x: t.x, y: t.y, prog: t.prog, need: t.need });   // uid = Ngư tinh → nhãn "Sóng dập lửa!"
        if (!t.prog) {   // mất chuỗi: như dropChannel (35-thap)
          t.by = null; t.last = 0; t.hp = 0;
          if (S.lights) { S.lights = S.lights.filter(l => !(l.kind === 'thapDo' && l.x === t.x && l.y === t.y)); if (!S.lights.length) delete S.lights; }
        }
      }
    }
    return ev;
  }
  // Gọi sau mỗi trận (35-status afterFight). hurt = các quân vừa mất HP. Trả về { uid, from, to, until } hoặc null.
  function retreatCheck(S, hurt, data) {
    for (const u of hurt) {
      const tr = traitOf(u, 'lan_lui'), deep = !!u.spared; delete u.spared;
      if (!tr || u.hp <= 0 || u.escaped) continue;
      if (deep && retreating(S, u)) { u.retreat = (S.turn | 0) + (tr.turns || 2); return { uid: u.uid, from: [u.x, u.y], to: [u.x, u.y], until: u.retreat, n: u.retreatN | 0, deep }; }
      if (!deep && (retreating(S, u) || (u.retreatN | 0) >= (tr.max || 2) || u.hp * 100 > u.stats.hp * (tr.pct || 50))) continue;
      const towers = S.towers || [], far = (x, y) => towers.length ? Math.min(...towers.map(t => dist(x, y, t.x, t.y))) : 0;
      const down = new Set((S.bridgesDown || []).map(([x, y]) => y * S.w + x));
      const R = data ? Core.reachable(S, u, data) : null;
      let best = null;
      for (const i of R ? R.stops : []) {
        const x = i % S.w, y = (i / S.w) | 0;
        if (Core.tile(S, x, y).c !== 'W' || (S.tide && depthOf(S, x, y)) || down.has(i)) continue;
        const k = [-far(x, y), y, x];
        if (!best || lexLess(k, best.k)) best = { x, y, k };
      }
      const from = [u.x, u.y];
      if (best) { u.x = best.x; u.y = best.y; }
      u.retreat = (S.turn | 0) + (tr.turns || 2); if (!deep) u.retreatN = (u.retreatN | 0) + 1;
      return { uid: u.uid, from, to: [u.x, u.y], until: u.retreat, n: u.retreatN | 0, deep };
    }
    return null;
  }

  const tideDepth = (S, x, y) => S.tide ? depthOf(S, x, y) : 0;
  return { retreating, dousePlan, dousePhaseStart, retreatCheck, tideAt, tideDepth, tideLevel, tidePlan, tideNext, tidePhaseStart, tideInit, tideSurgeInit, surgeNext, bridgeWarnAt, bridgesIntact, shoreTile, lanternInit, lanternAt, lanternsOver, lanternBuff, lanternPhaseStart, validateTide };
})());
