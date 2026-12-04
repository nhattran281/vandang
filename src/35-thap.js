// ===== Vân Đăng · Thắp tháp đèn (tuần 9 mục 2, GDD 2.1, 3.3, 5.3, 7, 9.2) =====
// Logic thuần, tất định, KHÔNG gọi RNG, không THREE/DOM. Gắn thêm hàm vào Core (cần 34-core + 35-status; 39-level cho thăng class).
//
// Khai báo (map thử hoặc chương — chapters.json ghi đè map): towers = { turns, radius, at?, cutscene? }
//   turns    số lượt liên tiếp phải Thắp (≥ 1) · radius = bán kính xua sương khi tháp sáng (số nguyên ≥ 0) hoặc "map" (cả map)
//   at       ô tháp [[x,y],...] (phải là ô T); không ghi = mọi ô T chưa có đèn kind 'thap' trong lights của map
//   cutscene id hoạt cảnh khi tháp sáng (móc nối cho khung cutscene tuần 10, GDD 9.3); không ghi = 'thap'
//   lanternStep (tuần 10 mục 3b, Ch.8 tháp cuối): mỗi lanternStep đèn lồng của dân đang có (S.lanterns, 35-trieu) bớt 1 lượt thắp,
//            tối thiểu `min` (mặc định 1): need = max(min, turns − floor(số đèn / lanternStep)). Đèn phải dựng trước tháp (Save.nextRound).
// Trạng thái trận: S.towers = [{ x, y, lit, prog, by, last, hp, need, r }] (dữ liệu thuần → lưu tạm giữ nguyên).
//
// Luật (chốt tuần 9 mục 2):
//   - Thắp = hành động thay Đánh, chỉ quân có `thap` (Linh, units.json), đứng TRÊN ô tháp chưa thắp; xong là hết lượt quân đó, không Hoàn tác.
//   - Mỗi lần Thắp cộng 1 tiến độ nếu lượt trước người đó cũng Thắp tháp này (liên tiếp), không thì bắt đầu lại từ 1.
//   - Đủ `turns` lần → tháp SÁNG ở ĐẦU LƯỢT KẾ của phe người thắp (phải trụ qua lượt địch): turns 1 = Thắp lượt t, sáng đầu lượt t + 1.
//   - Gián đoạn (tiến độ về 0) khi tới đầu lượt kế mà người thắp: ngã · rời ô tháp (bị đẩy / kéo) · MẤT HP so với lúc hết lượt phe mình
//     (Khiên hút hết thì không mất HP → không gián đoạn) · đang Ngủ / Mê hoặc. Hết lượt phe mình mà lượt đó không Thắp → cũng mất tiến độ.
//   - Đang thắp dở: tháp le lói = nguồn sáng bán kính 1 có chủ (S.lights kind 'thapDo', uid người thắp) → địch thấy Linh trong sương và bị hút tới.
//   - Tháp sáng: nguồn sáng cố định S.lights { kind:'thap', until:null } bán kính radius ("map" = w + h → xua sương toàn map).
//   - Tháp đầu tiên do quân có đường thăng theo cốt truyện (classes.json promotion.paths[cls].story, vd Linh → Đèn Thiêng) thắp → thăng ngay
//     (Core.promote: không cần vật phẩm / cấp), ghi S.story để Save.finishChapter ghi vào chiến dịch.
// Gọi từ: Core.envPhaseStart (37-skills, đầu lượt) → towerPhaseStart · Core.statusPhaseEnd (35-status, cuối lượt) → towerPhaseEnd.
Object.assign(Core, (() => {
  const RADIUS_MAP = 'map';
  const towerAt = (S, x, y) => (S.towers || []).find(t => t.x === x && t.y === y) || null;
  const towersOpen = S => (S.towers || []).filter(t => !t.lit);
  const towersLit = S => (S.towers || []).filter(t => t.lit).length;
  // Tháp quân u đang thắp dở (tiến độ > 0, chưa sáng) hoặc null.
  const channelOf = (S, u) => (S.towers || []).find(t => !t.lit && t.prog > 0 && t.by === u.uid) || null;
  const canLighter = u => !!(u && u.thap && u.hp > 0);
  // u Thắp được tháp dưới chân không (đứng trên ô tháp chưa thắp, chưa Thắp lượt này). Trả về tháp hoặc null.
  function canLight(S, u) {
    if (!canLighter(u)) return null;
    const t = towerAt(S, u.x, u.y);
    if (!t || t.lit || (t.by === u.uid && t.last === S.turn)) return null;
    return t;
  }
  function dropChannel(S, t) {
    t.prog = 0; t.by = null; t.last = 0; t.hp = 0;
    if (S.lights) { S.lights = S.lights.filter(l => !(l.kind === 'thapDo' && l.x === t.x && l.y === t.y)); if (!S.lights.length) delete S.lights; }
  }
  // Hành động Thắp. Trả về { ok, x, y, prog, need, ready } | { ok:false, error }.
  function lightTower(S, u) {
    const t = canLight(S, u);
    if (!t) return { ok: false, error: 'không đứng trên tháp đèn chưa thắp (hoặc không thắp được)' };
    const chain = t.by === u.uid && t.last === S.turn - 1 && t.prog > 0;
    if (!chain && t.by != null) dropChannel(S, t);
    t.prog = chain ? t.prog + 1 : 1; t.by = u.uid; t.last = S.turn; t.hp = u.hp; t.side = u.side;
    if (!(S.lights || []).some(l => l.kind === 'thapDo' && l.x === t.x && l.y === t.y)) (S.lights = S.lights || []).push({ x: t.x, y: t.y, r: 1, until: null, kind: 'thapDo', uid: u.uid });
    return { ok: true, x: t.x, y: t.y, prog: t.prog, need: t.need, ready: t.prog >= t.need };
  }
  // Cuối lượt phe side: người thắp không Thắp trong lượt này → mất tiến độ; còn thì chốt HP để đầu lượt sau so (bị đánh trúng mất HP = gián đoạn).
  function towerPhaseEnd(S, side) {
    const ev = [];
    for (const t of S.towers || []) {
      if (t.lit || !t.prog || t.side !== side) continue;
      const u = S.units.find(o => o.uid === t.by);
      if (!u || u.hp <= 0 || t.last !== S.turn) { ev.push({ uid: u ? u.uid : null, kind: 'thapBreak', why: 'left', x: t.x, y: t.y }); dropChannel(S, t); continue; }
      t.hp = u.hp;
    }
    return ev;
  }
  // Đầu lượt phe side (trước Bỏng / hồi máu): xét tháp đang thắp của phe đó — gián đoạn hoặc sáng. data cần cho thăng class theo cốt truyện.
  function towerPhaseStart(S, side, data) {
    const ev = [];
    for (const t of S.towers || []) {
      if (t.lit || !t.prog || t.side !== side) continue;
      const u = S.units.find(o => o.uid === t.by);
      const why = !u || u.hp <= 0 ? 'fell' : u.x !== t.x || u.y !== t.y ? 'moved' : u.hp < t.hp ? 'hit' : !Core.canAct(u) || (Core.charmed && Core.charmed(u)) ? 'status' : null;
      if (why) { ev.push({ uid: u && u.hp > 0 ? u.uid : null, kind: 'thapBreak', why, x: t.x, y: t.y }); dropChannel(S, t); continue; }
      if (t.prog < t.need) continue;   // thắp nhiều lượt: chưa đủ, lượt này phải Thắp tiếp
      const by = t.by; dropChannel(S, t); t.lit = true; t.by = by;
      (S.lights = S.lights || []).push({ x: t.x, y: t.y, r: t.r, until: null, kind: 'thap' });
      const e = { uid: u.uid, kind: 'thapLit', x: t.x, y: t.y, cutscene: S.towerCut || 'thap', n: towersLit(S) };
      // Thăng class theo cốt truyện (GDD 5.3): Linh → Đèn Thiêng khi thắp tháp đầu tiên; không cần vật phẩm / cấp.
      const path = data && Core.promoPath && Core.promoPath(u, data);
      if (path && path.story && (u.tier | 0) < 2) {
        const r = Core.promote(u, path.to[0], data);
        if (r.ok) { e.promote = r; (S.story = S.story || []).push('promote:' + u.tpl + ':' + r.to); }
      }
      (S.story = S.story || []).includes('thap:' + t.x + ',' + t.y) || S.story.push('thap:' + t.x + ',' + t.y);
      ev.push(e);
    }
    return ev;
  }
  // Dựng S.towers từ khai báo (map hoặc chương). Gọi trong loadMap; chương ghi đè qua chapterMap (39-save).
  function initTowers(S, m) {
    const T = m.towers; if (!T) return S;
    const pre = (m.lights || []).filter(l => l.kind === 'thap');
    const at = T.at || (() => { const o = []; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (Core.tile(S, x, y).c === 'T' && !pre.some(l => l.x === x && l.y === y)) o.push([x, y]); return o; })();
    const r = T.radius === RADIUS_MAP ? S.w + S.h : T.radius | 0;
    const need = T.lanternStep ? Math.max(T.min || 1, T.turns - Math.floor((S.lanterns || []).length / T.lanternStep)) : T.turns;   // đèn lồng của dân rút ngắn (tuần 10 mục 3b)
    S.towers = at.map(([x, y]) => ({ x, y, lit: false, prog: 0, by: null, last: 0, hp: 0, need, r, side: null }));
    if (T.cutscene) S.towerCut = T.cutscene;
    return S;
  }
  // Kiểm tra khai báo towers của map m. Trả về mảng lỗi.
  function validateTowers(T, m, data, where) {
    const errs = [], h = m.terrain.length, w = m.terrain[0].length, p = where ? where + ': ' : '';
    if (!T || typeof T !== 'object') return [p + 'towers phải là { turns, radius, at?, cutscene? }'];   // [dev]
    if (!(Number.isInteger(T.turns) && T.turns >= 1)) errs.push(p + 'towers.turns phải là số nguyên ≥ 1');
    if (!(T.radius === RADIUS_MAP || (Number.isInteger(T.radius) && T.radius >= 0))) errs.push(p + `towers.radius phải là số nguyên ≥ 0 hoặc "${RADIUS_MAP}"`);
    if (T.cutscene !== undefined && !(typeof T.cutscene === 'string' && T.cutscene)) errs.push(p + 'towers.cutscene phải là id (chuỗi)');
    if (T.lanternStep !== undefined && !(Number.isInteger(T.lanternStep) && T.lanternStep >= 1)) errs.push(p + 'towers.lanternStep phải là số nguyên ≥ 1');
    if (T.min !== undefined && !(Number.isInteger(T.min) && T.min >= 1 && T.min <= T.turns)) errs.push(p + 'towers.min phải là số nguyên 1–turns');
    const pre = (m.lights || []).filter(l => l.kind === 'thap');
    let list = T.at;
    if (list !== undefined) {
      if (!Array.isArray(list) || !list.length) errs.push(p + 'towers.at phải là mảng [[x,y],...] khác rỗng');
      else list.forEach((q, i) => { if (!Array.isArray(q) || !(q[0] >= 0 && q[0] < w && q[1] >= 0 && q[1] < h)) errs.push(p + `towers.at[${i}] nằm ngoài map`); else if (m.terrain[q[1]][q[0]] !== 'T') errs.push(p + `towers.at[${i}] (${q}) không phải ô tháp đèn T`); });
    } else {
      list = []; m.terrain.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'T' && !pre.some(l => l.x === x && l.y === y)) list.push([x, y]); }));
      if (!list.length) errs.push(p + 'towers: map không có ô tháp đèn T nào chưa thắp');
    }
    if (data && !Object.values(data.units.templates).some(t => t.thap)) errs.push(p + 'towers: không có mẫu đơn vị nào thắp được tháp (thap: true)');
    return errs;
  }
  const towerCount = m => m.towers ? (m.towers.at ? m.towers.at.length : m.terrain.reduce((a, row, y) => a + [...row].filter((c, x) => c === 'T' && !(m.lights || []).some(l => l.kind === 'thap' && l.x === x && l.y === y)).length, 0)) : 0;

  return { RADIUS_MAP, towerAt, towersOpen, towersLit, channelOf, canLight, lightTower, towerPhaseEnd, towerPhaseStart, initTowers, validateTowers, towerCount };
})());
