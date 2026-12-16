// ===== Giao diện gọn (B1b): thanh trên + menu ☰. Chỉ vẽ; hành động ở 90-main (hudAction). =====
Object.assign(HUD, {
  // Trái: tên màn · Lượt N, dưới là mục tiêu 1 dòng (chạm mở đủ). Phải: nút ☰ 48 px. Trả về mép dưới thanh.
  topBar(c, P, W, d, sl, st, sr, pad, fs) {
    const S = G.map, sh = this.short, mb = 48 * d, mx = W - sr - pad - mb, y = st + pad, x = sl + pad, wide = W > R.dh, sw = 60 * d;
    const oil = Save.banyanOil(G.campaign, DATA), lamp = !P.over && Save.hasLantern(G.campaign);
    const dx = mx - mb - 8 * d, sx = (lamp ? dx : mx) - 8 * d - sw;
    const right = P.over ? W - sr - pad : wide ? sx : lamp ? dx : mx;
    const w = wide ? Math.min(right - 10 * d - x, Math.max(360 * d, W * .46)) : right - 10 * d - x;
    this.barW = w;
    if (!P.over && wide) this.speedBtn(c, P, sx, y, sw, mb);
    if (lamp) {
      c.globalAlpha = oil && !P.rewindBlocked && !Play.busy(P) ? 1 : .55;
      this.button(c, '', 'den_lui', dx, y, mb, mb, false);
      Icons.draw(c, 'ui.turnLantern', dx + 6 * d, y + 12 * d, 23 * d, '#ffd27a');
      c.fillStyle = '#ffd27a'; c.font = `700 ${14 * d}px system-ui, sans-serif`; c.fillText(oil, dx + 31 * d, y + 16 * d);
      this.btns.at(-1).label = T('rewind.label', { n: oil });
      c.globalAlpha = 1;
    }
    if (!P.over) {
      this.button(c, '', 'menu', mx, y, mb, mb, false);
      this.btns.at(-1).label = T('menu.title');
      c.fillStyle = '#ffd27a'; for (let i = 0; i < 3; i++) c.fillRect(mx + 13 * d, y + ((sh ? 14 : 16) + i * 7) * d, 22 * d, 2.5 * d);
    }
    const g = S.goal && Txt.goal(S.goal);
    let lines = [], h = mb;
    if (g && G.goalOpen) {
      c.font = `400 ${sh ? 12 * d : fs * .85}px system-ui, sans-serif`;
      lines = this.wrap(c, T('hud.goal', { goal: g.win }), w - 16 * d).concat(this.wrap(c, T('hud.lose', { lose: g.lose }), w - 16 * d));
      for (const q of Core.lossProgress(S)) {
        if (q.type === 'reach' || q.type === 'area') {
          const arrived = q.type === 'reach' ? q.arrived.length : q.arrived;
          const total = q.type === 'reach' ? arrived + q.missing.length : q.total;
          lines.push(...this.wrap(c, T('hud.goalArrival', { arrived, total }), w - 8 * d));
        }
      }
      const bets = (Core.legendBoasts?.(S, DATA) || []);
      if (bets.length) {
        lines.push(T('boast.title'));
        for (const b of bets) lines.push(...this.wrap(c, (b.state === 'won' ? '✓ ' : b.state === 'lost' ? '× ' : '○ ') + T('boast.' + b.id), w - 16 * d));
      }
      h = Math.max(mb, (sh ? 21 : 28) * d + lines.length * fs * 1.15 + 6 * d);
    }
    const label = S.trial ? T(S.trial.cfg.towers ? 'trial.phaiTitle' : 'trial.tich') : S.flute ? T('flute.title') : Txt.map(S.id);
    const phase = T('side.' + S.phase), phaseColor = { ta: '#ace0c6', dich: '#ffc5b2', npc: '#e8d5a8' }[S.phase] || '#f3e8ce';
    c.fillStyle = '#131b20f4'; c.fillRect(x, y, w, h);
    c.strokeStyle = '#9b8352'; c.lineWidth = d; c.strokeRect(x + .5, y + .5, w - 1, h - 1);
    c.fillStyle = phaseColor; c.fillRect(x, y, 3 * d, h);
    const inset = 10 * d, inner = w - inset * 2;
    c.font = `700 ${(sh ? 13 : 15) * d}px system-ui, sans-serif`;
    const shortPhase = g ? T('sideShort.' + S.phase) : '', badge = shortPhase ? 14 * d + c.measureText(shortPhase).width : 0;
    c.fillStyle = '#f5e9ca';
    this.fitText(c, label + ' · ' + T('hud.turn', { n: S.turn }), x + inset, y + 5 * d, inner - badge);
    if (badge) {
      c.textAlign = 'right'; c.fillStyle = phaseColor;
      c.font = `700 ${11 * d}px system-ui, sans-serif`; c.fillText(shortPhase, x + w - inset, y + 7 * d);
      c.textAlign = 'left';
    }
    if (g) {
      const gf = sh ? 12 * d : fs * .85, gy = (sh ? 21 : 26) * d;
      c.fillStyle = '#eadcc1'; c.font = `400 ${gf}px system-ui, sans-serif`;
      if (G.goalOpen) lines.forEach((l, i) => c.fillText(l, x + inset, y + gy + i * fs * 1.15));
      else this.fitText(c, g.win, x + inset, y + gy, inner - 13 * d);
      const ax = x + w - inset, ay = y + gy + 6 * d;
      if (!G.goalOpen) {
        c.strokeStyle = '#f3d691'; c.lineWidth = 1.6 * d;
        c.beginPath(); c.moveTo(ax - 8 * d, ay - 2 * d); c.lineTo(ax - 4 * d, ay + 2 * d); c.lineTo(ax, ay - 2 * d); c.stroke();
      }
      if (P.mode !== 'kynang' && P.mode !== 'vatpham') this.btns.push({
        x, y, w, h, act: 'muctieu_xem', label: T(G.goalOpen ? 'hud.objectiveClose' : 'hud.objectiveToggle') + ' · ' + g.win,
        expanded: !!G.goalOpen,
      });
    } else {
      c.font = `600 ${12 * d}px system-ui, sans-serif`; c.fillStyle = phaseColor;
      this.fitText(c, phase, x + inset, y + 25 * d, inner);
    }
    return y + h;
  },
  dangerButton(c, P, x, y, size, d) {
    this.button(c, '', 'vungnguyhiem', x, y, size, size, !!P.danger);
    Object.assign(this.btns.at(-1), { label: T(P.danger ? 'danger.off' : 'danger.on'), pressed: !!P.danger });
    const cx = x + size / 2, cy = y + size / 2;
    c.strokeStyle = c.fillStyle = P.danger ? '#39161d' : '#ff8ba4'; c.lineWidth = 2 * d;
    c.beginPath(); c.moveTo(cx, cy - 10 * d); c.lineTo(cx + 11 * d, cy + 8 * d);
    c.lineTo(cx - 11 * d, cy + 8 * d); c.closePath(); c.stroke();
    c.fillRect(cx - d, cy - 4 * d, 2 * d, 6 * d); c.fillRect(cx - d, cy + 4 * d, 2 * d, 2 * d);
  },
  rewindPanel(c, W, H, d) {
    this.btns = [];
    if (G.rewinding != null) {
      const t = Math.min(1, (G.t - G.rewinding) / .82);
      c.fillStyle = `rgba(5,11,15,${.55 + .4 * t})`; c.fillRect(0, 0, W, H);
      const x = W / 2, y = H / 2;
      Icons.draw(c, 'ui.turnLantern', x - 24 * d, y - 24 * d, 48 * d, '#ffd27a');
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 - t * Math.PI * 2;
        const px = x + Math.cos(a) * 64 * d, py = y + Math.sin(a) * 35 * d;
        c.fillStyle = '#17130e'; c.strokeStyle = '#c9954e'; c.lineWidth = d;
        c.beginPath(); c.arc(px, py - 8 * d, 4 * d, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillRect(px - 5 * d, py - 3 * d, 10 * d, 17 * d);
        c.strokeRect(px - 5 * d, py - 3 * d, 10 * d, 17 * d);
      }
      return;
    }
    const [sl, st, sr, sb] = this.inset(), pad = 16 * d, gap = 8 * d;
    const w = Math.min(420 * d, W - sl - sr - 2 * pad), x = sl + (W - sl - sr - w) / 2;
    const n = Save.banyanOil(G.campaign, DATA);
    c.font = `400 ${16 * d}px system-ui, sans-serif`;
    const lines = this.wrap(c, T('rewind.confirm', { n: n - 1 }), w - 2 * pad);
    const h = (112 + lines.length * 22) * d, y = st + (H - st - sb - h) / 2;
    c.fillStyle = '#03070bac'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#131b20'; c.fillRect(x, y, w, h); this.panel(c, x, y, w, h);
    c.fillStyle = '#f5e9ca'; c.font = `700 ${20 * d}px system-ui, sans-serif`;
    c.fillText(T('rewind.title'), x + pad, y + pad);
    c.font = `400 ${16 * d}px system-ui, sans-serif`;
    lines.forEach((l, i) => c.fillText(l, x + pad, y + (48 + 22 * i) * d));
    const bw = (w - 2 * pad - gap) / 2, by = y + h - pad - 48 * d;
    this.button(c, T('btn.back'), 'den_lui_huy', x + pad, by, bw, 48 * d, false);
    this.button(c, T('rewind.action'), 'den_lui_xacnhan', x + pad + bw + gap, by, bw, 48 * d, true);
  },
  legendMoment(c, W, H, d) {
    const age = G.t - G.legendFlash.t, duration = 3.2;
    if (age >= duration) return;
    const alpha = Math.min(1, age * 5, (duration - age) * 2);
    c.save(); c.globalAlpha = alpha;
    const x = W / 2, y = H * .31;
    Icons.draw(c, 'map.lantern', x - 20 * d, y - 40 * d, 40 * d, '#ffd691');
    c.textAlign = 'center'; c.fillStyle = '#ffe3a0'; c.font = `800 ${24 * d}px system-ui, sans-serif`;
    c.shadowBlur = 14 * d; c.shadowColor = '#3e2106';
    c.fillText(T('legend.solved'), x, y + 5 * d);
    c.font = `600 ${15 * d}px system-ui, sans-serif`;
    this.fitText(c, T('legend.' + G.legendFlash.tpl + '.payoff'), x, y + 38 * d, W - 32 * d);
    c.restore();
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
        this.button(c, '', 'xoay_trai', cx, yy, w3, bh, false); this.btns.at(-1).label = T('hud.rotateLeft'); this.rotIcon(c, cx, yy, w3, bh, -1);
        this.button(c, T('btn.camReset'), 'xoay_goc', cx + w3 + gap, yy, w3, bh, false);
        this.button(c, '', 'xoay_phai', cx + (w3 + gap) * 2, yy, w3, bh, false); this.btns.at(-1).label = T('hud.rotateRight'); this.rotIcon(c, cx + (w3 + gap) * 2, yy, w3, bh, 1);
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
    const wide = R.dw > R.dh;
    if (G.map.goal) out.push({ label: T('menu.goal'), act: 'muctieu_menu' });
    const n = Play.left(P), armed = !!(G.menu && G.menu.armed && idle && n);
    out.push({ label: armed ? T('menu.endTurnConfirm', { n }) : T('btn.endTurn'), act: 'hetluot_menu', off: !idle, main: armed });
    out.push({ rotate: true });
    if (!wide) out.push({ label: this.speedLabel(P), act: 'tua' });
    out.push({ label: T(P.danger ? 'danger.off' : 'danger.on'), act: 'vungnguyhiem', main: !!P.danger });
    out.push({ label: T('menu.help'), act: 'cachchoi' });
    if (P.S.units.some(u => u.side === 'ta' && u.hp > 0 && Core.skillTree(u, DATA).length)) out.push({ label: T('tree.title'), act: 'caykynang' });
    if (G.campaign) {
      out.push({ label: T('nghi.lore.title'), act: 'sotay_tran' });
      out.push({ label: T('menu.saveExit'), act: 'luuve', off: !idle });
    }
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
    const cfg = DATA.dan_gian?.legends[S.chapter];
    if (cfg?.boss === u.tpl) out.push(T(S.legend?.solved ? 'legend.solved' : 'legend.unknown'));
    if (u.yeuKhi) out.push(T('legend.guard', { n: u.yeuKhi }));
    if (S.legend?.openTurn === S.turn && u.tpl === 'ngu_tinh' && !S.legend.solved) out.push(T('legend.mouth'));
    if (Core.legendItem?.(S, u, DATA)) out.push(T(S.legend.hot ? 'legend.ironHot' : 'legend.ironCold'));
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
    const st = this.statusLine(u); if (st) out.push(st);
    const cfg = DATA.dan_gian?.legends[S.chapter];
    if (cfg?.boss === u.tpl) {
      if (u.yeuKhi) out.push(T('legend.guard', { n: u.yeuKhi }));
      out.push(T(S.legend?.solved ? 'legend.solved' : 'legend.unknown'), T('legend.' + u.tpl + '.lore'));
    }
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
