// ===== Vân Đăng · Phép xưa + Yêu khí (TN1, chốt 15/12/2026; đợt 1: Hồ tinh Ch.5) =====
// Logic thuần, tất định, không gọi RNG, không THREE/DOM. Gắn thêm hàm vào Core (cần 34-core + 35-status).
// Phép xưa: hạ boss theo đúng truyền thuyết. Khai báo ở mẫu boss (units.json → templates.<boss>.phepxua):
//   { skill: id kỹ năng, need?: trạng thái mục tiêu phải đang có TRƯỚC khi dùng kỹ năng, status: trạng thái gắn khi giải, turns }
//   Kỹ năng trúng (đòn chính) boss còn sống, đủ điều kiện → giải: u.phepxua = true (Yêu khí tan tới hết trận), S.phepxua[tpl] = true,
//   gắn status (vd giam: không đi, không bị đẩy, tắt trait gay_trang_thai). Mỗi trận giải một lần.
//   Hồ tinh (Ch.5): Lam Thủy dùng Triều / Cuốn làm Hồ tinh Ướt, rồi Sét Ướt trúng → giam 2 lượt (Lạc Long Quân dùng gió, sấm giam Hồ tinh).
//   Kiểu vật phẩm { item, after: 'attack', damage }: ném vật phẩm item vào boss ở lượt ta NGAY SAU lượt địch mà boss vừa đánh
//   (S.pxWindow[tpl] = lượt đó, ghi trong afterFight) → giải: sát thương damage (không hạ, còn ít nhất 1 HP), hết triều cường.
//   Ngư tinh (Ch.8, đợt 1 phần 2): Khối sắt nung (Lạc Long Quân ném khối sắt nung đỏ vào miệng cá tinh). Sắt nung khi người mang đứng kề ô
//   đang cháy đầu lượt ta, hoặc kề quân vừa dùng kỹ năng có ignite (Hỏa / Trấn hỏa của Đăng). Ném hụt (sắt nguội, sai lúc, sai đích):
//   sát thương nhỏ, sắt không mất mà nguội lại (items.json coolTo). Rương sắt ở bến Ch.8 hiệp 1 (giữ qua hiệp 2).
// Yêu khí (trait yeu_khi { def, classic? }): boss chưa bị giải Phép xưa được cộng def Thủ (Core.effStats); chơi Classic thì cộng classic (u.yk, yeuKhiInit). Ngư tinh không có (Ch.8 đã khó nhất).
// Thưởng: giải lần đầu trong chiến dịch = +1 giọt Dầu Đa Thần (39-save finishChapter). Lời phét phepxua (35-phet) đọc S.phepxua.
// Gợi ý (tầng 3): Core.phepxuaHint — lượt 3 (nửa chừng) và lượt 6 (nói thẳng), Cuội nói nếu còn sống trong đội; màn thua hiện công thức.
// Chữ: data/i18n phepxua.<tpl>.lore · .hint1 · .hint2 · .recipe; phepxua.label, info.yeuKhi, info.phepxua*.
Object.assign(Core, (() => {
  const spec = (tpl, data) => (data && data.units && data.units.templates[tpl] || {}).phepxua || null;
  // Thủ cộng thêm do Yêu khí (0 nếu không có hoặc đã bị giải Phép xưa).
  function yeuKhi(u) { if (u.phepxua) return 0; const t = (u.traits || []).find(x => x.type === 'yeu_khi'); return t ? (u.yk != null ? u.yk : t.def) | 0 : 0; }
  // Mức Yêu khí theo chế độ chơi (anh Nhật chốt 15/12/2026): Casual = def, Classic = classic (nếu có). Gọi khi dựng trận / sang hiệp (39-save).
  function yeuKhiInit(S) {
    for (const u of S.units) { const t = (u.traits || []).find(x => x.type === 'yeu_khi'); if (t) u.yk = S.mode === 'classic' && t.classic ? t.classic : t.def; }
    return S;
  }
  // Đang có trạng thái tắt cơ chế gây trạng thái (giam) → trait gay_trang_thai không chạy (36-combat).
  const traitsOff = u => (u.statuses || []).some(s => s.noTrait);

  // Gọi sau đòn chính của kỹ năng (37-skills useSkill). had = các trạng thái mục tiêu có trước khi dùng kỹ năng.
  function phepxuaTry(S, tg, skillId, hit, had, data, opts) {
    const p = tg && spec(tg.tpl, data);
    if (!p || !p.skill || !hit || tg.hp <= 0 || tg.phepxua || p.skill !== skillId || (p.need && !(had || []).includes(p.need))) return null;
    tg.phepxua = true; (S.phepxua = S.phepxua || {})[tg.tpl] = true;
    const st = p.status && data.status ? Core.applyStatus(tg, { id: p.status, turns: p.turns }, data, opts || {}) : null;
    return { type: 'phepxua', target: tg.uid, tpl: tg.tpl, x: tg.x, y: tg.y, applied: true, statuses: [st].filter(Boolean) };
  }

  // Boss kiểu vật phẩm vừa đánh trong lượt địch → mở cửa ném ở lượt ta kế (gọi từ 35-status afterFight).
  function phepxuaMark(S, att, log, data) {
    const p = att && S && S.phase === 'dich' && spec(att.tpl, data);
    if (!p || p.after !== 'attack' || att.phepxua || !(log || []).some(s => s.from === att.uid)) return;
    (S.pxWindow = S.pxWindow || {})[att.tpl] = S.turn | 0;
  }
  const itemOf = (id, data) => (data && data.items && data.items.items || {})[id] || null;
  // Ném được Phép xưa không: đúng vật phẩm, boss chưa giải, đang lượt ta ngay sau lượt địch boss vừa đánh.
  function riteOpen(S, id, tg, data) {
    const p = tg && spec(tg.tpl, data);
    return !!(p && p.item === id && tg.hp > 0 && !tg.phepxua && S.phase === 'ta' && S.pxWindow && S.pxWindow[tg.tpl] === (S.turn | 0) - 1);
  }
  // Dự báo ném (bảng dự báo vật phẩm): { dmg, rite } — dmg đã kẹp để mục tiêu còn ≥ 1 HP.
  function throwPreview(S, id, tg, e, data) {
    const rite = riteOpen(S, id, tg, data), raw = rite ? spec(tg.tpl, data).damage | 0 : e.damage | 0;
    return { dmg: tg ? Math.max(0, Math.min(raw, tg.hp - 1)) : 0, rite };
  }
  // Ném (37-items useItem, effect throw). Trả về { effects, keep: id vật phẩm trả lại túi hoặc null }.
  function throwItem(S, u, id, tg, e, data) {
    const f = throwPreview(S, id, tg, e, data), effects = [];
    tg.hp -= f.dmg;
    effects.push({ type: 'hurl', target: tg.uid, x: tg.x, y: tg.y, applied: f.dmg > 0, amount: f.dmg, hp: tg.hp });
    if (!f.rite) return { effects, keep: (itemOf(id, data) || {}).coolTo || id };
    tg.phepxua = true; (S.phepxua = S.phepxua || {})[tg.tpl] = true; delete S.pxWindow[tg.tpl];
    const surge = !!(S.tide && S.tide.surge && S.tide.surge.uid === tg.uid); if (surge) delete S.tide.surge;   // hết triều cường tới cuối trận
    effects.push({ type: 'phepxua', target: tg.uid, tpl: tg.tpl, x: tg.x, y: tg.y, applied: true, surgeEnd: surge, statuses: [] });
    return { effects, keep: null };
  }
  // Nung sắt (items.json heatTo): quân ta mang vật phẩm có heatTo, đứng kề (≤1) ô đang cháy, hoặc là / kề quân `by` vừa dùng lửa.
  // Trả về sự kiện nhãn nổi { uid, id:'heat', kind:'heat' }.
  function heatIron(S, data, by) {
    const ev = [], fires = S.fires || [], near = (u, x, y) => Math.abs(u.x - x) + Math.abs(u.y - y) <= 1;
    for (const u of S.units) {
      if (u.side !== 'ta' || u.hp <= 0 || u.escaped || !(u.items || []).length) continue;
      if (!(fires.some(f => near(u, f.x, f.y)) || (by && by.side === 'ta' && near(u, by.x, by.y)))) continue;
      let hot = false;
      u.items = u.items.map(id => { const to = (itemOf(id, data) || {}).heatTo; if (to) { hot = true; return to; } return id; });
      if (hot) ev.push({ uid: u.uid, id: 'heat', kind: 'heat' });
    }
    return ev;
  }

  // Gợi ý tầng 3: { tpl, level: 1 | 2 } ở đầu lượt ta 3 / 6 khi boss có Phép xưa còn sống, chưa giải, Cuội còn trong trận; không thì null.
  function phepxuaHint(S, data) {
    if (!S || S.phase !== 'ta' || S.trial || S.flute) return null;
    const lv = S.turn === 3 ? 1 : S.turn === 6 ? 2 : 0; if (!lv) return null;
    if (!S.units.some(u => u.side === 'ta' && u.tpl === 'cuoi' && u.hp > 0)) return null;
    const b = S.units.find(u => u.side === 'dich' && u.hp > 0 && !u.phepxua && spec(u.tpl, data));
    return b ? { tpl: b.tpl, level: lv } : null;
  }
  // Boss có Phép xưa chưa giải trong trận (màn thua hiện công thức).
  const phepxuaOpen = (S, data) => [...new Set(S.units.filter(u => u.side === 'dich' && spec(u.tpl, data) && !u.phepxua && !(S.phepxua || {})[u.tpl]).map(u => u.tpl))];

  function validatePhepxua(data) {
    const errs = [], U = data.units.templates;
    for (const id in U) {
      const p = U[id].phepxua, q = `mẫu ${id}: phepxua`;   // [dev]
      if (!p) continue;
      if (p.item !== undefined) {
        if (!itemOf(p.item, data) || p.skill !== undefined) errs.push(`${q}: item lạ '${p.item}' (hoặc có cả skill)`);
        if (p.after !== 'attack' || !(Number.isInteger(p.damage) && p.damage > 0)) errs.push(`${q}: kiểu vật phẩm cần after 'attack', damage > 0`);
        continue;
      }
      if (!data.skills || !data.skills.skills[p.skill]) errs.push(`${q}: kỹ năng lạ '${p.skill}'`);
      if (p.need && !(data.status && data.status.statuses[p.need])) errs.push(`${q}: need lạ '${p.need}'`);
      if (p.status && !(data.status && data.status.statuses[p.status])) errs.push(`${q}: status lạ '${p.status}'`);
      if (p.status && !(Number.isInteger(p.turns) && p.turns > 0)) errs.push(`${q}: turns phải là số nguyên > 0`);
    }
    for (const id in U) for (const t of U[id].traits || []) if (t.type === 'yeu_khi' && !(Number.isInteger(t.def) && t.def > 0 && (t.classic === undefined || (Number.isInteger(t.classic) && t.classic >= t.def)))) errs.push(`mẫu ${id}: yeu_khi cần def > 0, classic ≥ def`);   // [dev]
    return errs;
  }

  return { yeuKhi, yeuKhiInit, traitsOff, phepxuaTry, phepxuaMark, riteOpen, throwPreview, throwItem, heatIron, phepxuaHint, phepxuaOpen, validatePhepxua };
})());
