// ===== Vân Đăng · Phép xưa + Yêu khí (TN1, chốt 15/12/2026; đợt 1: Hồ tinh Ch.5) =====
// Logic thuần, tất định, không gọi RNG, không THREE/DOM. Gắn thêm hàm vào Core (cần 34-core + 35-status).
// Phép xưa: hạ boss theo đúng truyền thuyết. Khai báo ở mẫu boss (units.json → templates.<boss>.phepxua):
//   { skill: id kỹ năng, need?: trạng thái mục tiêu phải đang có TRƯỚC khi dùng kỹ năng, status: trạng thái gắn khi giải, turns }
//   Kỹ năng trúng (đòn chính) boss còn sống, đủ điều kiện → giải: u.phepxua = true (Yêu khí tan tới hết trận), S.phepxua[tpl] = true,
//   gắn status (vd giam: không đi, không bị đẩy, tắt trait gay_trang_thai). Mỗi trận giải một lần.
//   Hồ tinh (Ch.5): Lam Thủy dùng Triều / Cuốn làm Hồ tinh Ướt, rồi Sét Ướt trúng → giam 2 lượt (Lạc Long Quân dùng gió, sấm giam Hồ tinh).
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
    if (!p || !hit || tg.hp <= 0 || tg.phepxua || p.skill !== skillId || (p.need && !(had || []).includes(p.need))) return null;
    tg.phepxua = true; (S.phepxua = S.phepxua || {})[tg.tpl] = true;
    const st = p.status && data.status ? Core.applyStatus(tg, { id: p.status, turns: p.turns }, data, opts || {}) : null;
    return { type: 'phepxua', target: tg.uid, tpl: tg.tpl, x: tg.x, y: tg.y, applied: true, statuses: [st].filter(Boolean) };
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
      if (!data.skills || !data.skills.skills[p.skill]) errs.push(`${q}: kỹ năng lạ '${p.skill}'`);
      if (p.need && !(data.status && data.status.statuses[p.need])) errs.push(`${q}: need lạ '${p.need}'`);
      if (p.status && !(data.status && data.status.statuses[p.status])) errs.push(`${q}: status lạ '${p.status}'`);
      if (p.status && !(Number.isInteger(p.turns) && p.turns > 0)) errs.push(`${q}: turns phải là số nguyên > 0`);
    }
    for (const id in U) for (const t of U[id].traits || []) if (t.type === 'yeu_khi' && !(Number.isInteger(t.def) && t.def > 0 && (t.classic === undefined || (Number.isInteger(t.classic) && t.classic >= t.def)))) errs.push(`mẫu ${id}: yeu_khi cần def > 0, classic ≥ def`);   // [dev]
    return errs;
  }

  return { yeuKhi, yeuKhiInit, traitsOff, phepxuaTry, phepxuaHint, phepxuaOpen, validatePhepxua };
})());
