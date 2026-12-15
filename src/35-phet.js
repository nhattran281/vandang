// ===== Vân Đăng · Lời phét của Cuội (TN2, Sheet "VĐ – Tính năng đặc trưng") =====
// Logic thuần, tất định, không gọi RNG, không THREE/DOM. Gắn thêm hàm vào Core (cần 34-core; 36-combat gọi phetNote nếu có).
// Từ Ch.2, đầu chương Cuội cược 2 điều (data/chapters.json → bets). Không bắt buộc, không đổi luật, không đổi RNG.
// Mỗi lời thành thật (lần đầu ở chương đó) = +1 giọt Dầu Đa Thần (39-save finishChapter, trần OIL_MAX).
// Loại lời cược (bets[i].type):
//   giữ (hỏng là hỏng luôn, hết trận còn giữ = thành):
//     pulls { max }          quân ta bị Ma da kéo xuống nước ≤ max lần
//     noHit { tpl }          quân mẫu tpl không dính đòn trúng nào (đòn đánh thường, kể cả phản đòn)
//     noFall { tpl? }        không quân ta nào ngã (rút lui / chết); có tpl thì chỉ quân đó
//     noEscape               không quân địch nào thoát khỏi map (đạo tặc)
//     turns { max }          thắng khi lượt ≤ max
//   làm được (chưa xong = chưa thành):
//     alive { tpl, min }     lúc thắng còn ≥ min quân địch mẫu tpl
//     kill { tpl, by }       quân mẫu by hạ quân địch mẫu tpl (đòn cuối)
//     phepxua { tpl }        giải Phép xưa của boss tpl (S.phepxua[tpl], đặt ở PR Phép xưa)
// Ghi chép trong trận: S.phet = { pull, hit: { tpl: n }, kill: { tpl: tpl người hạ } } (đi theo lưu tạm, bản chụp đầu lượt, hiệp sau).
// Chữ: data/i18n phet.<chương>.<i> (lời cược) · phet.<chương>.<i>.miss (câu chữa thẹn).
Object.assign(Core, (() => {
  const KEEP = ['pulls', 'noHit', 'noFall', 'noEscape', 'turns'], DO = ['alive', 'kill', 'phepxua'], TYPES = KEEP.concat(DO);
  const tplOf = (S, uid) => { const u = S.units.find(v => v.uid === uid); return u ? u.tpl : null; };
  const rec = S => S.phet || (S.phet = { pull: 0, hit: {}, kill: {} });

  // Sau một trận đánh (36-combat fight, khi có S): đếm đòn trúng vào quân ta, ai hạ ai, Ma da kéo quân ta.
  function phetNote(S, log, res) {
    if (!S || !S.units) return;
    const R = rec(S);
    for (const st of log || []) {
      if (!st.hit) continue;
      const tg = S.units.find(u => u.uid === st.to);
      if (tg && tg.side === 'ta') R.hit[tg.tpl] = (R.hit[tg.tpl] | 0) + 1;
      if (st.targetHp <= 0 && tg && !R.kill[tg.tpl]) R.kill[tg.tpl] = tplOf(S, st.from) || '?';
    }
    const p = res && res.pull, pu = p && S.units.find(u => u.uid === p.uid);
    if (pu && pu.side === 'ta') R.pull++;
  }

  // Trạng thái một lời cược: 'ok' thành · 'fail' hỏng · 'keep' đang giữ (hết trận thắng = thành) · 'open' chưa làm.
  // end = trận đã thắng (giữ → thành, chưa làm → hỏng).
  function phetState(S, b, end) {
    const R = S.phet || { pull: 0, hit: {}, kill: {} }, ta = S.units.filter(u => u.side === 'ta');
    let st;
    switch (b.type) {
      case 'pulls': st = (R.pull | 0) > (b.max | 0) ? 'fail' : 'keep'; break;
      case 'noHit': st = (R.hit[b.tpl] | 0) > 0 ? 'fail' : 'keep'; break;
      case 'noFall': st = ta.some(u => (!b.tpl || u.tpl === b.tpl) && (u.dead || u.retreated)) ? 'fail' : 'keep'; break;
      case 'noEscape': st = S.units.some(u => u.side === 'dich' && u.escaped) ? 'fail' : 'keep'; break;
      case 'turns': st = (S.turn | 0) > b.max ? 'fail' : 'keep'; break;
      case 'alive': {
        const n = S.units.filter(u => u.side === 'dich' && u.tpl === b.tpl && u.hp > 0).length;
        st = end ? (n >= (b.min | 0) ? 'ok' : 'fail') : (n >= (b.min | 0) ? 'open' : 'fail'); break;
      }
      case 'kill': { const k = R.kill[b.tpl]; st = !k ? 'open' : k === b.by ? 'ok' : 'fail'; break; }
      case 'phepxua': st = S.phepxua && S.phepxua[b.tpl] ? 'ok' : 'open'; break;
      default: st = 'open';
    }
    if (end) st = st === 'keep' || st === 'ok' ? 'ok' : 'fail';
    return st;
  }
  const phetStates = (S, bets, end) => (bets || []).map(b => phetState(S, b, end));
  // Kết quả khi thắng: mảng 0/1 theo thứ tự lời cược.
  const phetEnd = (S, bets) => phetStates(S, bets, true).map(s => (s === 'ok' ? 1 : 0));

  function validateBets(ch, errs) {
    const q = `chương ${ch.id}: bets`;   // [dev]
    if (ch.bets === undefined) return errs;
    if (!Array.isArray(ch.bets) || ch.bets.length > 3) { errs.push(`${q} phải là mảng ≤ 3`); return errs; }
    ch.bets.forEach((b, i) => {
      if (!b || !TYPES.includes(b.type)) return errs.push(`${q}[${i}]: type lạ`);
      if ((b.type === 'pulls' || b.type === 'turns') && !(Number.isInteger(b.max) && b.max >= 0)) errs.push(`${q}[${i}]: cần max`);
      if (['noHit', 'alive', 'kill', 'phepxua'].includes(b.type) && typeof b.tpl !== 'string') errs.push(`${q}[${i}]: cần tpl`);
      if (b.type === 'kill' && typeof b.by !== 'string') errs.push(`${q}[${i}]: cần by`);
      if (b.type === 'alive' && !(Number.isInteger(b.min) && b.min > 0)) errs.push(`${q}[${i}]: cần min`);
    });
    return errs;
  }

  return { PHET_TYPES: TYPES, phetNote, phetState, phetStates, phetEnd, validateBets };
})());
