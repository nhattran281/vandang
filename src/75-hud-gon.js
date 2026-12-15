// ===== Giao diện gọn (B1b): thanh trên + menu ☰. Chỉ vẽ; hành động ở 90-main (hudAction). =====
Object.assign(HUD, {
  // Trái: tên màn · Lượt N, dưới là mục tiêu 1 dòng (chạm mở đủ). Phải: nút ☰ 48 px. Trả về mép dưới thanh.
  topBar(c, P, W, d, sl, st, sr, pad, fs) {
    const S = G.map, sh = this.short, mb = (sh ? 44 : 48) * d, mx = W - sr - pad - mb, y = st + pad, x = sl + pad, wide = W > R.dh, sw = 60 * d;
    const lamp = !P.over && this.hasLantern(P), lw = (sh ? 58 : 64) * d, lx = (!P.over && wide ? mx - 8 * d - sw : mx) - 8 * d - lw;
    const right = lamp ? lx : !P.over && wide ? mx - 8 * d - sw : mx;   // Vùng nguy hiểm đã xuống góc dưới trái (dangerBtn); Đèn kéo quân cạnh ☰ / Tốc độ
    const w = wide ? Math.min(right - 10 * d - x, Math.max(360 * d, W * .46)) : right - 10 * d - x;
    this.barW = w;
    if (!P.over && wide) this.speedBtn(c, P, mx - 8 * d - sw, y, sw, mb);
    if (lamp) this.lanternBtn(c, lx, y, lw, mb, d);
    if (!P.over) {
      this.button(c, '', 'menu', mx, y, mb, mb, false);
      c.fillStyle = '#ffd27a'; for (let i = 0; i < 3; i++) c.fillRect(mx + 13 * d, y + ((sh ? 14 : 16) + i * 7) * d, 22 * d, 2.5 * d);
    }
    const g = S.goal && Txt.goal(S.goal);
    let lines = [], cols = [], h = mb;
    if (g && G.goalOpen) {
      c.font = `400 ${sh ? 12 * d : fs * .85}px system-ui, sans-serif`;
      lines = this.wrap(c, T('hud.goal', { goal: g.win }), w - 8 * d).concat(this.wrap(c, T('hud.lose', { lose: g.lose }), w - 8 * d));
      cols = lines.map(() => null);
      for (const r of this.phetRows(S)) { const L = this.wrap(c, r.text, w - 8 * d); lines = lines.concat(L); cols = cols.concat(L.map(() => r.color)); }   // Lời phét của Cuội
      h = Math.max(mb, (sh ? 21 : 28) * d + lines.length * fs * 1.15 + 6 * d);
      this.panel(c, x - 6 * d, y - 4 * d, w + 8 * d, h + 8 * d);
    }
    c.font = `600 ${sh ? 14 * d : fs * 1.15}px system-ui, sans-serif`; c.fillStyle = '#e8b04a';
    this.fitText(c, (S.trial ? T(S.trial.cfg.towers ? 'trial.phaiTitle' : 'trial.tich') : S.flute ? T('flute.title') : Txt.map(S.id)) + ' · ' + T('hud.turn', { n: S.turn }), x, y + (sh ? 2 : 3) * d, w);
    if (g) {
      c.fillStyle = 'rgba(255,210,122,.9)';
      const gf = sh ? 12 * d : fs * .85, gy = (sh ? 21 : 28) * d;
      if (G.goalOpen) { c.font = `400 ${gf}px system-ui, sans-serif`; lines.forEach((l, i) => { c.fillStyle = cols[i] || 'rgba(255,210,122,.9)'; c.fillText(l, x, y + gy + i * fs * 1.15); }); }
      else { c.font = `400 ${gf}px system-ui, sans-serif`; this.fitText(c, T('hud.goal', { goal: g.win }), x, y + gy, w); }
      // Đang mở danh sách kỹ năng / vật phẩm: danh sách có thể cao tới thanh trên (màn ngang) → mục tiêu không nhận chạm.
      if (P.mode !== 'kynang' && P.mode !== 'vatpham') this.btns.push({ x, y, w, h, act: 'muctieu_xem' });
    }
    return y + h;
  },
  // Lời phét của Cuội (35-phet): dòng mỗi lời cược trong ☰ > Mục tiêu — dấu + lời + trạng thái (đang giữ / chưa / thành / hỏng).
  phetRows(S) {
    const ch = G.chapter, bets = G.campaign && ch && !S.trial && !S.flute ? ch.bets || [] : [];
    if (!bets.length || !Core.phetStates) return [];
    const COL = { ok: '#9fe0a0', fail: 'rgba(255,143,116,.85)', keep: '#f2e6cc', open: 'rgba(242,230,204,.75)' }, MARK = { ok: '✓', fail: '✗', keep: '•', open: '○' };
    return Core.phetStates(S, bets, false).map((st, i) => ({ st, color: COL[st], text: `${MARK[st]} ${T('phet.title')}: ${T(`phet.${ch.id}.${i}`)} (${T('phet.st.' + st)})` }));
  },
  // Đèn kéo quân (chốt 15/12/2026): có từ hết Ch.1, không có ở màn thử / sáo.
  hasLantern(P) { return !!(G.campaign && G.campaign.lantern && !P.S.trial && !P.S.flute); },
  // Nút đèn: đèn lồng giấy + giọt Dầu Đa Thần + ×số giọt. Hết dầu thì mờ (vẫn chạm được để biết lý do). Đang chờ chạm lần 2: nền vàng.
  lanternBtn(c, x, y, w, h, d) {
    const oil = Save.oilOf(G.campaign), armed = G.lanternArm != null && G.t - G.lanternArm <= 4;
    this.button(c, '', 'denkeoquan', x, y, w, h, armed);
    c.save(); c.globalAlpha = oil ? 1 : .45;
    const lx = x + w * .3, ly = y + h / 2;
    c.fillStyle = '#c9772a'; c.fillRect(lx - 4 * d, ly - 13 * d, 8 * d, 3 * d); c.fillRect(lx - 4 * d, ly + 10 * d, 8 * d, 3 * d);
    c.beginPath(); c.arc(lx, ly, 10 * d, 0, Math.PI * 2); c.fillStyle = armed ? '#8a2a1a' : '#e2553a'; c.fill();
    c.strokeStyle = '#ffd27a'; c.lineWidth = 1.2 * d; c.stroke();
    c.beginPath(); c.moveTo(lx, ly - 9 * d); c.lineTo(lx, ly + 9 * d); c.stroke();
    const dx = x + w * .72, dy = y + h * .36;
    c.beginPath(); c.moveTo(dx, dy - 7 * d); c.lineTo(dx + 4.5 * d, dy + 1 * d); c.arc(dx, dy + 2 * d, 4.6 * d, 0, Math.PI); c.closePath(); c.fillStyle = armed ? '#1d4a1f' : '#7fd07a'; c.fill();
    c.font = `700 ${11 * d}px system-ui, sans-serif`; c.fillStyle = armed ? '#1a1208' : '#ffd27a'; c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillText('×' + oil, dx, y + h * .58); c.textAlign = 'left'; c.restore();
  },
  // Menu ☰: Mục tiêu · Hết lượt · Xoay / Góc gốc · Tốc độ địch · Lưu & về màn chính · Cài đặt · Đóng. Màn ngang thấp: 2 cột.
  menuPanel(c, W, H, d) {
    const P = G.play, idle = Play.canSuspend(P);
    this.btns = [];
    c.fillStyle = 'rgba(2,3,8,.6)'; c.fillRect(0, 0, W, H);
    const items = this.menuItems(P, idle);
    const low = W > H && R.cssH < this.SHORT_H;   // màn ngang rất thấp: 3 cột, nút 40 px (T12-13: nút Đóng ra ngoài vùng an toàn)
    const bh = (low ? 44 : 48) * d, gap = (low ? 6 : 8) * d, top = (low ? 28 : 44) * d;
    const two = !low && top + (items.length + 1) * (bh + gap) + 12 * d > H - 40 * d && W > H, cols = low ? 3 : two ? 2 : 1;
    const bw = cols > 1 ? Math.min((W - (R.safe ? R.safe[0] + R.safe[2] : 0) - 16 * d - 32 * d - gap * (cols - 1)) / cols, 280 * d) : Math.min(W - 48 * d, 300 * d), pw = bw * cols + gap * (cols - 1) + 32 * d;
    const n = Math.ceil(items.length / cols) + 1, ph = top + n * (bh + gap) + 8 * d, x = (W - pw) / 2, [, sT, , sB] = R.safe || [0, 0, 0, 0], y = low ? sT + (H - sT - sB - ph) / 2 : (H - ph) / 2;
    c.fillStyle = '#0b0d14'; c.fillRect(x, y, pw, ph); this.panel(c, x, y, pw, ph);
    c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `700 ${(low ? 17 : 20) * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a';
    c.fillText(T('menu.title'), W / 2, y + (low ? 8 : 12) * d); c.textAlign = 'left';
    let yy = y + top;
    items.forEach((it, i) => {
      const cx = x + 16 * d + (i % cols) * (bw + gap);
      if (it.rotate) {
        const w3 = (bw - gap * 2) / 3;
        this.button(c, '', 'xoay_trai', cx, yy, w3, bh, false); this.rotIcon(c, cx, yy, w3, bh, -1);
        this.button(c, T('btn.camReset'), 'xoay_goc', cx + w3 + gap, yy, w3, bh, false);
        this.button(c, '', 'xoay_phai', cx + (w3 + gap) * 2, yy, w3, bh, false); this.rotIcon(c, cx + (w3 + gap) * 2, yy, w3, bh, 1);
      } else if (it.off) {   // không dùng được lúc này: vẽ mờ, không nhận chạm
        c.globalAlpha = .4; this.button(c, it.label, it.act, cx, yy, bw, bh, false); this.btns.pop(); c.globalAlpha = 1;
      } else this.button(c, it.label, it.act, cx, yy, bw, bh, !!it.main);
      if (i % cols === cols - 1 || i === items.length - 1) yy += bh + gap;
    });
    this.button(c, T('btn.close'), 'dong_menu', x + 16 * d, yy, bw * cols + gap * (cols - 1), bh, true);
  },
  // Hết lượt sớm từ Menu: còn quân chưa đi thì lần chạm đầu chỉ đổi nút thành câu xác nhận.
  menuEndTurn(P) {
    if (Play.canSuspend(P) && Play.left(P) && !G.menu.armed) { G.menu.armed = true; return true; }
    const ok = Play.endTurn(P); if (ok) { G.menu = null; G.sel = null; } return ok;
  },
  menuItems(P, idle) {
    const out = [];
    const wide = R.dw > R.dh;   // ngang: mục tiêu + tốc độ đã có trên màn
    if (G.map.goal && !wide) out.push({ label: T('menu.goal'), act: 'muctieu_menu' });
    const n = Play.left(P), armed = !!(G.menu && G.menu.armed && idle && n);
    out.push({ label: armed ? T('menu.endTurnConfirm', { n }) : T('btn.endTurn'), act: 'hetluot_menu', off: !idle, main: armed });
    out.push({ rotate: true });
    if (!wide) out.push({ label: this.speedLabel(P), act: 'tua' });
    out.push({ label: T(P.danger ? 'danger.off' : 'danger.on'), act: 'vungnguyhiem', main: !!P.danger });
    out.push({ label: T('menu.help'), act: 'cachchoi' });
    if (P.S.units.some(u => u.side === 'ta' && u.hp > 0 && Core.skillTree(u, DATA).length)) out.push({ label: T('tree.title'), act: 'caykynang' });
    if (G.campaign) out.push({ label: T('menu.saveExit'), act: 'luuve', off: !idle });
    out.push({ label: T('btn.settings'), act: 'caidat' });
    return out;
  },

  // ----- Bảng thông tin gọn: tên · lớp · Lv · HP · Công/Trúng/Né/Thủ · vũ khí · trạng thái. Số lấy từ hàm combat, chỉ hiển thị. -----
  unitBrief(S, u, TR, out) {
    out.unshift(...[
      T('info.unit', { name: Txt.unit(u), cls: Txt.cls(u.cls), lv: u.lv }) + (u.side === 'ta' ? '' : ' [' + T('sideShort.' + u.side) + ']') + (u.done ? T('info.done') : ''),
      this.hpLine(u),
      this.combatLine(u, TR),
      this.weaponLine(u, u.weapon),
    ]);
    const st = this.statusLine(u); if (st) out.push(st);
    // Việc cần biết ngay khi nhắm quân này (còn lại nằm ở Chi tiết).
    if (u.side === 'npc' && S.recruit && S.recruit.some(r => r.tpl === u.tpl)) out.push(T(Core.isHeld && Core.isHeld(u) ? 'info.held' : 'info.recruit'));
    if (Core.isHidden(S, u)) out.push({ segs: [['status.uot', T('info.hidden')]] });
    const ch = Core.channelOf && Core.channelOf(S, u); if (ch) out.push({ segs: [['map.lantern', T('info.channel', { a: ch.prog, b: ch.need })]] });
  },
  hpLine(u) { const max = u.stats.hp; return { t: T('info.hp', { a: u.hp, b: max }), bar: u.hp / max, col: u.side === 'ta' ? '#7fd27a' : '#e0705a' }; },
  // Chỉ số khi đứng ô này, chưa tính mục tiêu: forecast với một "bia" toàn số 0.
  combatLine(u, TR) {
    const dummy = { hp: 1, stats: { hp: 1, str: 0, mag: 0, skl: 0, spd: 0, lck: 0, def: 0, res: 0, con: 0 }, statuses: [], tags: [] };
    const a = Core.forecast(u, dummy, { atkTerrain: TR }).attacker, armed = u.weapon && Core.usable(u, u.weapon);
    return T('info.combat', { atk: armed ? a.atk : '—', hit: armed ? Math.max(0, a.hitStat + a.hitMod) : '—', avo: a.avoid, def: Core.effStats(u).def + (TR.def || 0) });
  },
  weaponLine(u, w) {
    if (!w) return T('info.noWeapon');
    const lo = w.minRange != null ? w.minRange : 1, hi = w.maxRange != null ? w.maxRange : lo;
    const t = T('info.weapon', { name: Txt.weapon(w), range: lo === hi ? lo : lo + '–' + hi }) + (w.maxUses ? T('info.uses', { a: w.uses, b: w.maxUses }) : '');
    return { segs: [['wtype.' + w.type, t]] };
  },
  statusLine(u) {
    const sts = Play.statusesOf(u), sg = v => (v > 0 ? '+' : '') + v; if (!sts.length) return null;
    return { segs: sts.map(st => [(DATA.status.statuses[st.id] || {}).icon, st.amount != null ? T('info.statusAmt', { name: Txt.status(st.id), n: (DATA.status.statuses[st.id] || {}).shield ? st.amount : sg(st.amount), t: st.turns }) : T('info.status', { name: Txt.status(st.id), t: st.turns })]) };
  },
  // Bảng gọn + nút "Chi tiết ▸" ở góc trên phải của bảng (hàm vẽ cho HUD.place).
  // Quân địch ở ô sel mà người chơi còn quân đánh tới được (B1d: nút Đánh trên bảng địch).
  foeAttackable(S, sel) {
    const P = G.play, o = Core.unitAt(S, sel.x, sel.y);
    return !!(o && o.side === 'dich' && !P.pick && Play.attackersOf(P, o).length);
  },
  briefPanel(S, sel, lines, x, bw, fs, pad, d, noAtk) {
    const fog = typeof fogSeesTile === 'function' && !fogSeesTile(sel.x, sel.y), u = fog ? null : Core.unitAt(S, sel.x, sel.y);
    return (cc, b, xx = x, ww = bw) => {
      const nw = 96 * d, ah = !noAtk && u && this.foeAttackable(S, sel) ? 56 * d : 0, h = this.info(cc, lines, xx, b - ah, ww, fs, pad, d, u ? nw : 0);
      if (u) this.button(cc, T('btn.detail'), 'chitiet', xx + ww - nw - 3 * d, b - ah - h + 3 * d, nw, 44 * d, false);
      if (ah) { this.panel(cc, xx, b - ah, ww, ah); this.button(cc, T('btn.attack'), 'danh_dich', xx + 4 * d, b - ah + 4 * d, ww - 8 * d, 48 * d, true); }
      return h + ah;
    };
  },
  // ----- Bảng Chi tiết: 8 chỉ số chữ đầy đủ, EXP, hạng vũ khí, cách đi, và các ghi chú của quân. -----
  unitDetail(S, u) {
    const s = Core.effStats(u), tl = Txt.title(u), out = [];
    out.push(T('info.unit', { name: Txt.unit(u) + (tl ? ' · ' + tl : ''), cls: Txt.cls(u.cls), lv: u.lv }) + (u.side === 'ta' ? '' : ' [' + T('sideShort.' + u.side) + ']'));
    out.push(this.hpLine(u));
    if (u.side === 'ta') { const per = DATA.classes.expPerLevel || 100, max = u.lv >= Core.maxLv(DATA); out.push({ t: max ? T('info.expMax') : T('info.exp', { a: u.exp, b: per }), bar: max ? 1 : u.exp / per }); }
    const K = ['str', 'mag', 'skl', 'spd', 'lck', 'def', 'res', 'mov'];
    for (let i = 0; i < K.length; i += 2) out.push({ cols: K.slice(i, i + 2).map(k => T('statFull.' + k) + ' ' + s[k]) });
    for (const w of (u.inventory && u.inventory.length ? u.inventory : [u.weapon].filter(Boolean))) out.push(this.weaponLine(u, w));
    if (u.side === 'ta') {   // hạng vũ khí (điểm tới hạng kế)
      const RE = Core.rankExp(DATA), rk = Object.keys(u.ranks || {}).map(ty => { const r = u.ranks[ty], nx = Core.RANKS[Core.RANKS.indexOf(r) + 1];
        return `${Txt.wtype(ty)} ${r}` + (nx ? ` ${(u.wexp && u.wexp[ty]) | 0}/${RE[nx]}` : ''); });
      if (rk.length) out.push(T('info.ranks', { list: rk.join(' · ') }));
    }
    // Cách đi: chỉ kể địa hình có trên màn này.
    const seen = new Map(); for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const t = Core.terrainOf(S, x, y, DATA); seen.set(t.id, t); }
    const mt = u.moveType || 'bo', slow = [], no = [];
    for (const t of seen.values()) { const c = t.cost[mt]; if (c == null) no.push(Txt.terrain(t.id)); else if (c > 1) slow.push(Txt.terrain(t.id) + ' ' + c); }
    out.push(T('info.moveAs', { type: T('moveType.' + mt) }));
    out.push(slow.length ? T('info.moveSlow', { list: slow.join(' · ') }) : T('info.moveFree'));
    if (no.length) out.push(T('info.moveNo', { list: no.join(' · ') }));
    const rs = Object.keys(u.resMax || {});   // tài nguyên kỹ năng (GDD 2.6)
    if (rs.length) out.push({ segs: rs.map(r => ['res.' + r, T('info.res', { name: Txt.res(r), a: (u.res || {})[r] | 0, b: u.resMax[r] })]) });
    if (u.aura) out.push({ segs: [['buff', T('info.aura', { list: this.auraList(u), n: u.aura.n })]] });
    if (u.items && u.items.length) out.push(u.side === 'ta' ? T('info.items', { list: u.items.map(Txt.item).join(', ') }) : { segs: [['map.chest', T('info.drops', { list: u.items.map(Txt.item).join(', ') })]] });
    if (u.loot && u.loot.length) out.push({ segs: [['map.chest', T('info.loot', { list: u.loot.map(Txt.item).join(', ') })]] });
    const dr = Core.traitOf(u, 'hut_mau'); if (dr) out.push({ segs: [['status.bong', T('info.drain', { p: dr.pct || 50 })]] });
    if (Core.traitOf(u, 'xuyen')) out.push(T('info.xuyen'));
    const rl = Core.traitOf(u, 're_lan'), gx = Core.traitOf(u, 'goi_xac');   // Mộc tinh / Miêu quỷ
    if (rl) out.push({ segs: [['status.troi', T('info.rootsLeft', { n: (S.roots || []).length, m: rl.max || 99, p: rl.per })]] });
    if (gx) out.push(T('info.calls', { n: u.called | 0, m: gx.max || 99 }));
    if (u.rootT === S.turn - (S.phase === 'ta' ? 1 : 0) && !Core.hasStatus(u, 'troi') && S.roots) out.push(T('info.rootFree'));
    // Yêu khí + Phép xưa (35-phepxua): boss chưa giải có +Thủ; bảng thông tin có ô "Phép xưa: ?" và câu người xưa kể (gợi ý tầng 1).
    const yk = Core.traitOf(u, 'yeu_khi'); if (yk) out.push({ segs: [['buff', T(u.phepxua ? 'info.yeuKhiGone' : 'info.yeuKhi', { n: yk.def })]] });
    if ((DATA.units.templates[u.tpl] || {}).phepxua) { out.push(T(u.phepxua || (S.phepxua || {})[u.tpl] ? 'info.phepxuaDone' : 'info.phepxua')); if (!u.phepxua) out.push(T('phepxua.' + u.tpl + '.lore')); }
    const st = this.statusLine(u); if (st) out.push(st);
    return out;
  },
  detailPanel(c, W, H, d) {
    const u = G.detail, S = G.map, [sl, st, sr, sb] = R.safe || [0, 0, 0, 0], pad = 12 * d, fs = 15 * d;
    this.btns = [];
    c.fillStyle = 'rgba(2,3,8,.72)'; c.fillRect(0, 0, W, H);
    const lines = this.unitDetail(S, u), two = W > H, bh = 48 * d, gap = 8 * d;
    // Dòng "cols" = 2 chỉ số cạnh nhau.
    const part = (cc, ls, x, bottom, w) => {
      const flat = ls.map(l => l.cols ? '\u2003' : l), h = this.info(cc, flat, x, bottom, w, fs, pad, d);
      const lh = fs * 1.35; let y = bottom - h + pad * .6;
      for (const l of ls) {
        if (l.cols) { cc.font = `400 ${fs}px system-ui, sans-serif`; cc.fillStyle = '#e6dccb'; const cw = (w - pad * 1.6) / 2; l.cols.forEach((t, i) => this.fitText(cc, t, x + pad * .8 + i * cw, y, cw - 6 * d)); y += lh; }
        else y += this.info(this.dryCtx(), [l], x, bottom, w, fs, pad, d) - pad * 1.2;
      }
      return h;
    };
    const w = two ? Math.min((W - sl - sr - pad * 3) / 2, 360 * d) : Math.min(W - sl - sr - pad * 2, 400 * d);
    const k = two ? Math.min(lines.length, 3 + 4) : lines.length, cols = two ? [lines.slice(0, k), lines.slice(k)] : [lines];
    const hs = cols.map(ls => part(this.dryCtx(), ls, 0, H, w)), h = Math.max(...hs), total = h + gap + bh;
    const top = Math.max(st + 6 * d, st + (H - st - sb - total) / 2), x0 = (W - (w * cols.length + pad * (cols.length - 1))) / 2;
    cols.forEach((ls, i) => { const x = x0 + i * (w + pad); c.fillStyle = '#0b0d14'; c.fillRect(x, top + h - hs[i], w, hs[i]); part(c, ls, x, top + h, w); });
    this.button(c, T('btn.close'), 'dong_chitiet', (W - w) / 2, top + h + gap, w, bh, true);
  },
});
