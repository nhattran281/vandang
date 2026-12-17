// B1c: tạm dừng = không gọi Play.advance (RNG đứng yên), chỉ ở lượt ta
const fnt = (w, px) => `${w} ${px}px system-ui, sans-serif`;
const Huong = {
  paused(G, v) {
    const P = G.play;
    return !!(v.touch && v.dh > v.dw && G.orient !== 'may' && !G.portraitOk && P && !P.over && P.S.phase === 'ta' && !G.title && !G.intro && !G.rest && !G.cs && !G.ending && !G.help);
  },
  advance(G, Play, v, dt) { if (!G.title && !G.intro && !G.rest && !G.settings && !G.menu && !G.detail && !G.help && !this.paused(G, v)) Play.advance(G.play, dt); },
};

Object.assign(HUD, {
  RING: 60,
  inset: () => R.safe || [0, 0, 0, 0],
  // Màn thấp (C1, 09/12): cao < 340 CSS px (iPhone ngang trong Safari ~280 pt) → HUD gọn: chữ nhỏ, nút vòng 54 px, khung quân một dòng, gợi ý chỉ hiện vài giây.
  SHORT_H: 340,
  // Gợi ý (và gợi ý hướng dẫn) ở màn thấp: hiện `secs` giây từ lúc đổi câu rồi mờ 0,5 s và ẩn; câu cần chạm tiếp / kết trận thì giữ. Đồng hồ = G.t (chỉ phần vẽ).
  hintAlpha(text, secs) {
    if (!this.short) return 1;
    const P = G.play; if (P && (P.over || P.levelUp || P.talk)) return 1;
    if (!this._hint || this._hint.text !== text) this._hint = { text, t0: G.t };
    const age = G.t - this._hint.t0; return age < secs ? 1 : Math.max(0, 1 - (age - secs) / .5);
  },
  ringD() { return this.short ? 54 : this.RING; },
  rotateScreen() {
    const c = this.ctx, W = R.dw, H = R.dh, d = R.dpr, [sl, , sr] = this.inset();
    this.btns = [];
    c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(2,3,8,.9)'; c.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * .36;
    c.strokeStyle = '#e8b04a'; c.lineWidth = 3 * d; c.strokeRect(cx - 46 * d, cy - 24 * d, 92 * d, 48 * d);
    this.rotIcon(c, cx + 30 * d, cy - 62 * d, 40 * d, 40 * d, 1);
    c.textAlign = 'center'; c.textBaseline = 'top'; c.font = fnt(700, 22 * d); c.fillStyle = '#ffd27a';
    const mw = W - sl - sr - 40 * d; let y = cy + 70 * d;
    for (const l of this.wrap(c, T('rotate.title'), mw)) { c.fillText(l, cx, y); y += 30 * d; }
    c.font = fnt(400, 14 * d); c.fillStyle = 'rgba(230,220,200,.8)';
    for (const l of this.wrap(c, T('rotate.sub'), mw)) { c.fillText(l, cx, y + 4 * d); y += 20 * d; }
    c.textAlign = 'left';
    // Nút khóa hướng chỉ hiện ở trình duyệt hỗ trợ (iPhone không có).
    const khoa = typeof screen !== 'undefined' && !!(screen.orientation && screen.orientation.lock);
    if (khoa) this.button(c, T('rotate.go'), 'xoayngang', cx - 90 * d, y + 28 * d, 180 * d, 46 * d, false);
    this.button(c, T('rotate.stay'), 'vandoc', cx - 90 * d, y + (khoa ? 84 : 28) * d, 180 * d, 46 * d, false);
  },

  speedBtn(c, P, x, y, w, h) {
    const d = R.dpr, n = P.ff === 4 ? 3 : P.ff || 2, tw = 9 * d, x0 = x + w / 2 - (n * tw + (P.ff ? 0 : 4 * d)) / 2, ty = y + 9 * d;
    this.button(c, '', 'tua', x, y, w, h, false); this.btns.at(-1).label = this.speedLabel(P);
    c.fillStyle = '#ffd27a';
    for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(x0 + i * tw, ty); c.lineTo(x0 + (i + 1) * tw, ty + 7 * d); c.lineTo(x0 + i * tw, ty + 14 * d); c.closePath(); c.fill(); }
    if (!P.ff) c.fillRect(x0 + n * tw + d, ty, 3 * d, 14 * d);
    c.font = fnt(600, 12 * d); c.textAlign = 'center'; c.textBaseline = 'top';
    this.fitText(c, P.ff ? 'x' + P.ff : T('btn.skip'), x + w / 2, y + h - 17 * d, w - 4 * d); c.textAlign = 'left';
  },

  roundBtn(c, label, act, cx, cy, main) {
    const d = R.dpr, r = this.ringD() * d / 2;
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fillStyle = main ? 'rgba(232,176,74,.94)' : 'rgba(8,10,16,.82)'; c.fill();
    c.strokeStyle = 'rgba(232,176,74,.9)'; c.lineWidth = 1.5 * d; c.stroke();
    c.font = fnt(600, this.short ? 12 * d : 13 * d); c.fillStyle = main ? '#1a1208' : '#ffd27a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const icon = this.BTN_ICON[act], L = this.wrap(c, label, r * 2 - 10 * d).slice(0, 2);
    const iconUp = Icons.has(icon) && L.length === 1;
    if (iconUp) Icons.draw(c, icon, cx - 9 * d, cy - 17 * d, 18 * d, c.fillStyle, { flat: main });
    L.forEach((l, i) => this.fitText(c, l, cx,
      cy + (iconUp ? 11 * d : (i - (L.length - 1) / 2) * (this.short ? 13 : 15) * d), r * 2 - 8 * d));
    c.textAlign = 'left'; c.textBaseline = 'top';
    this.btns.push({ x: cx - r, y: cy - r, w: r * 2, h: r * 2, act, label, round: true });
  },
  ring(c, acts, center) {
    const d = R.dpr, [, , sr, sb] = this.inset(), r = this.ringD() * d / 2, m = (this.short ? 8 : 12) * d, k = this.short ? .92 : 1, cx = R.dw - sr - m - r, cy = R.dh - sb - m - r;
    const SLOT = [[88, 225], [88, 180], [88, 270], [170, 202.5], [170, 247.5], [170, 180], [170, 270], [170, 225]];
    const wait = acts.find(a => a[1] === 'cho'), list = acts.filter(a => a !== wait).reverse();
    if (wait) list.splice(Math.min(1, list.length), 0, wait);
    list.slice(0, SLOT.length).forEach(([label, act], i) => { const [q, a] = SLOT[i]; this.roundBtn(c, label, act, cx + Math.cos(a * Math.PI / 180) * q * k * d, cy + Math.sin(a * Math.PI / 180) * q * k * d, !i); });
    if (center) this.roundBtn(c, center[0], center[1], cx, cy, center[1] === 'hetluot');
  },

  unitCard(S, sel, u, d, fs, pad) {
    const key = sel.x + ',' + sel.y, plain = Txt.terrain(Core.terrainOf(S, sel.x, sel.y, DATA).id);
    let lines = this.describe(S, sel.x, sel.y);
    const sh = this.short;   // màn thấp: ô trống chỉ 2 dòng, quân một dòng (tên · Lv · HP + thanh máu)
    if (!u) return { w: 260 * d, draw: (c, b, x, w) => this.info(c, sh ? lines.slice(0, 2) : lines, x, b, w, 13 * d, pad, d) };
    const basic = [], at = Core.unitAt(S, sel.x, sel.y) === u;
    this.unitBrief(S, u, Core.terrainOf(S, u.x, u.y, DATA), basic);
    const skip = new Set(basic.slice(0, 4).map(l => JSON.stringify(l))), st = this.statusLine(u);
    if (st) skip.add(JSON.stringify(st));
    if (!at) lines = lines.filter(l => l !== plain);
    const extra = lines.filter(l => !skip.has(JSON.stringify(l))).slice(0, 2), open = at && G.brief === key;
    if (sh) return {
      w: 236 * d,
      draw: (c, b, x, w) => {
        const ah = at && this.foeAttackable(S, sel) ? 52 * d : 0, av = 36 * d, h = av + 14 * d + ah, y = b - h, tx = x + av + 14 * d, tw = w - av - 20 * d;
        this.panel(c, x, y, w, h);
        const col = u.side === 'ta' ? '#8fc4ff' : u.side === 'dich' ? '#ff8f74' : '#9fd98a';
        c.fillStyle = 'rgba(232,176,74,.14)'; c.fillRect(x + 6 * d, y + 6 * d, av, av);
        c.fillStyle = col; c.fillRect(x + 6 * d, y + av + 2 * d, av, 3 * d);
        c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = fnt(700, 20 * d);
        c.fillText(Txt.unit(u).charAt(0), x + 6 * d + av / 2, y + 6 * d + av / 2);
        c.textAlign = 'left'; c.textBaseline = 'top';
        c.font = fnt(700, 13 * d); this.fitText(c, Txt.unit(u) + ' · Lv ' + u.lv, tx, y + 6 * d, tw * .62);
        c.font = fnt(400, 12 * d); c.fillStyle = '#e6dccb'; c.textAlign = 'right'; this.fitText(c, T('info.hp', { a: u.hp, b: u.stats.hp }), tx + tw, y + 7 * d, tw * .38); c.textAlign = 'left';
        this.hpBar(c, tx, y + 24 * d, tw, 5 * d, u.hp / u.stats.hp, col);
        this.statusRow(c, Play.statusesOf(u), tx + tw, y + 28 * d, 16 * d, 'right', tw);
        if (at) this.btns.push({ x: x + 2 * d, y: y + 2 * d, w: 44 * d, h: 44 * d, act: 'avatar' });   // vùng chạm ≥ 44
        if (ah) this.button(c, T('btn.attack'), 'danh_dich', x + 6 * d, y + h - ah + 4 * d, w - 12 * d, 44 * d, true);
        return h;
      },
    };
    return {
      w: 250 * d,
      draw: (c, b, x, w) => {
        const ah = at && this.foeAttackable(S, sel) ? 56 * d : 0, av = 58 * d, h = av + 12 * d + extra.length * 18 * d + ah, y = b - h, tx = x + av + 14 * d, tw = w - av - 20 * d;
        this.panel(c, x, y, w, h);
        const col = u.side === 'ta' ? '#8fc4ff' : u.side === 'dich' ? '#ff8f74' : '#9fd98a';
        c.fillStyle = 'rgba(232,176,74,.14)'; c.fillRect(x + 6 * d, y + 6 * d, av, av);
        c.fillStyle = col; c.fillRect(x + 6 * d, y + av + 2 * d, av, 4 * d);
        c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = fnt(700, 28 * d);
        c.fillText(Txt.unit(u).charAt(0), x + 6 * d + av / 2, y + 4 * d + av / 2);
        c.textAlign = 'left'; c.textBaseline = 'top';
        c.font = fnt(700, 14 * d); this.fitText(c, Txt.unit(u) + ' · Lv ' + u.lv, tx, y + 7 * d, tw);
        this.hpBar(c, tx, y + 28 * d, tw, 7 * d, u.hp / u.stats.hp, col);
        c.font = fnt(400, 13 * d); c.fillStyle = '#e6dccb'; this.fitText(c, T('info.hp', { a: u.hp, b: u.stats.hp }), tx, y + 39 * d, tw * .5);
        this.statusRow(c, Play.statusesOf(u), tx + tw, y + 39 * d, 16 * d, 'right', tw * .5);
        extra.forEach((l, i) => { const ly = y + av + 10 * d + i * 18 * d; c.font = fnt(400, 12 * d);
          if (l.segs) Icons.segs(c, l.segs, x + 8 * d, ly, 12 * d, '#e6dccb'); else { c.fillStyle = '#e6dccb'; this.fitText(c, typeof l === 'string' ? l : l.t, x + 8 * d, ly, w - 16 * d); } });
        if (at) this.btns.push({ x: x + 6 * d, y: y + 6 * d, w: av, h: av, act: 'avatar' });
        if (ah) this.button(c, T('btn.attack'), 'danh_dich', x + 6 * d, y + h - 54 * d, w - 12 * d, 48 * d, true);
        return h + (open ? this.briefPanel(S, sel, lines, x, Math.max(w, 300 * d), fs, pad, d, true)(c, y - 6 * d, x, Math.max(w, 300 * d)) + 6 * d : 0);
      },
    };
  },

  // Đặt bảng né nút + mục tiêu (cuối list); 'goc' = ưu tiên trái
  hides(f, x, y, w, b) { const d = R.dpr; return f.x > x - 24 * d && f.x < x + w + 24 * d && f.y1 + 14 * d > y && f.y0 - 8 * d < b; },
  hitsBtn(x, y, w, h, b, gap) {
    if (!b.round) return x < b.x + b.w + gap && x + w > b.x - gap && y < b.y + b.h + gap && y + h > b.y - gap;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    return Math.hypot(Math.max(x - cx, 0, cx - x - w), Math.max(y - cy, 0, cy - y - h)) < b.w / 2 + gap;
  },
  placeWide(c, draw, w, list, side, key, narrow) {
    const d = R.dpr, [sl, st, sr, sb] = this.inset(), pad = 12 * d, nb = this.btns.length, F = this.focusOf(list);
    let pos = key && this._placed && this._placed.key === key ? this._placed.pos : null;
    if (!pos) {
      const bot = R.dh - sb - pad, top = st + pad, x0 = sl + pad;
      let best = Infinity;
      const widths = [w, Math.min(w, 260 * d)];
      if (this.short && narrow) widths.push(Math.min(w, 210 * d));
      for (const ww of widths) {
        const h = draw(this.dryCtx(), bot, x0, ww); this.btns.length = nb;
        const x1 = R.dw - sr - pad - ww, xs = [x0, x1];
        for (let x = x0 + 20 * d; x < x1; x += 20 * d) xs.push(x);
        const bs = [bot, Math.max(top + h, (this.textTop || 0) + h), top + h, (R.dh + h) / 2];
        if (this.short) for (let b = top + h; b < bot; b += 8 * d) bs.push(b);
        const spots = side === 'goc' ? [].concat(...xs.map(x => bs.map(b => [x, b]))) : [].concat(...bs.map(b => xs.map(x => [x, b])));
        for (const [x, b] of spots) {
          const y = b - h; if (y < top - 1 || b > bot + 1) continue;
          let s = 0;
          for (const q of this.btns) if (this.hitsBtn(x, y, ww, h, q, 6 * d)) s += 1e7;
          F.forEach((f, i) => { if (this.hides(f, x, y, ww, b)) s += i === F.length - 1 ? 1e5 : 1e3; });
          // T13-1: đè thanh mục tiêu là chồng chữ — nặng hơn che quân; đè dòng gợi ý dưới thanh nặng hơn che quân phụ
          if (y < (this.barBot || 0) + 4 * d && x < x0 + (this.barW || 0)) s += 1e6;
          else if (y < (this.textTop || 0) && x < x0 + (this.barW || 0)) s += 1e4;
          if (s < best) { best = s; pos = { x, b, w: ww, h }; }
          if (!s) break;
        }
        if (best < 1e3) break;
      }
      pos = pos || { x: x0, b: bot, w };
      if (key) this._placed = { key, pos };
    }
    draw(c, pos.b, pos.x, pos.w);
    return pos;
  },

  swapBar(c, P, q, d) {
    const [, st, , sb] = this.inset(), h = 46 * d, F = this.focusOf([P.unit, P.foe]), t = F[F.length - 1];
    const free = b => b <= R.dh - sb - 12 * d && b - h >= st + 12 * d && !this.btns.some(o => this.hitsBtn(q.x, b - h, q.w, h, o, 6 * d))
      && !(t && this.hides(t, q.x, b - h, q.w, b));
    const near = [q.b + 6 * d + h, q.b - q.h - 6 * d].find(free);
    if (near) { this.weaponBar(c, P, q.x, near + 6 * d, q.w, d); return; }
    const k = this.btns.length; this.btns.push({ x: q.x, y: q.b - q.h, w: q.w, h: q.h });
    this.placeWide(c, (cc, b, x, w) => { this.weaponBar(cc, P, x, b + 6 * d, w, d); return h; }, q.w, [P.unit, P.foe]);
    this.btns.splice(k, 1);
  },

  wideHud(c, P, W, H, d, sl, st, sr, sb, pad, fs) {
    const S = G.map, bv = Anim.battle(P), m = P.mode, sel = G.sel, back = [T('btn.back'), 'quaylai'];
    const endP = Play.endPrompt(P);   // cả đội đã đi: nút Hết lượt (ở giữa vòng; đang ở menu thì thành một nút ở rìa vòng để còn Hoàn tác)
    if (endP && m !== 'menu') this.ring(c, [], [T('btn.endTurn'), 'hetluot']);
    else if (m === 'menu' && !P.anim) this.ring(c, (endP ? [[T('btn.endTurn'), 'hetluot']] : []).concat(this.menuActs(P).filter(a => a[1] !== 'hoantac')), P.undo ? [this.undoLabel(P), 'hoantac'] : null);
    else if (m === 'kynang' || m === 'vatpham') this.ring(c, [], back);
    else if (m === 'muctieu_vp') this.ring(c, P.ifc ? [[T('btn.use'), 'dungvp']] : [], back);
    else if (m === 'muctieu_kn') this.ring(c, P.sfc ? [[T('btn.use'), 'dungkn']] : [], back);
    else if (m === 'muctieu') this.ring(c, P.fc ? this.foeActs(P).reverse().concat([[T('btn.attack'), 'xacnhan']]) : [], back);   // vòng nút: Đánh (◀ ▶ ở thanh vũ khí) · Kỹ năng · Vật phẩm
    const list = Math.min(340 * d, W - sl - sr - 200 * d);
    const kw = P.skills && P.skills.length > 2 ? Math.min(560 * d, W - sl - sr - 200 * d) : list;   // T13-1: đủ rộng cho 2 cột khi thiếu chiều cao
    if (m === 'kynang') this.placeWide(c, (cc, b, x, w) => this.skillMenu(cc, P, W, b, d, x, pad, w), kw, [P.unit], '', P.skills);   // khóa chỗ: bảng không nhảy khi camera trượt
    if (m === 'vatpham') this.placeWide(c, (cc, b, x, w) => this.itemMenu(cc, P, W, b, d, x, pad, w), list, [P.unit]);
    const fw = 300 * d;
    if (m === 'muctieu_vp' && P.ifc) this.placeWide(c, (cc, b, x, w) => this.itemForecast(cc, P, x, b, w, d), fw, [P.unit, P.iAim]);
    if (m === 'muctieu_kn' && P.sfc) this.placeWide(c, (cc, b, x, w) => this.skillForecast(cc, P, x, b, w, d), fw, [P.unit, P.sAim], null, null, true);
    if (m === 'muctieu' && P.fc) {
      const q = this.placeWide(c, (cc, b, x, w) => this.forecast(cc, P.unit, P.foe, P.fc, x, b, w, d, false, P.wpn), fw, [P.unit, P.foe], null, null, true);
      if (P.wpns.length > 1) this.swapBar(c, P, q, d);
    }
    if (bv) { this.placeWide(c, (cc, b, x, w) => this.forecast(cc, bv.a, bv.d, bv.fc, x, b, w, d, bv), fw, [bv.a, bv.d], '', P.battle); this.popups(c, bv, d); }
    else if (sel && (m === 'cho' || m === 'chon' || m === 'menu' || m === 'may') && !P.note) {
      const fog = typeof fogSeesTile === 'function' && !fogSeesTile(sel.x, sel.y);
      const u = (!fog && Core.unitAt(S, sel.x, sel.y)) || (m === 'chon' || m === 'menu' ? P.unit : null), card = this.unitCard(S, sel, u, d, fs, pad);
      const picks = P.pick ? S.units.filter(o => P.pick.units.includes(o.uid)) : Play.attackersOf(P, u);   // né các quân đánh được
      this.placeWide(c, card.draw, card.w, [...picks, ...Play.markFoes(P), P.unit, P.target, sel].filter(Boolean), 'goc');   // bảng quân không che dấu đỏ
    }
  },

  HELP_PAGES: 3,
  badge(c, i, x, y, d) {
    c.fillStyle = '#e8b04a'; c.beginPath(); c.arc(x, y, 10 * d, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a1208'; c.font = fnt(700, 12 * d); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i), x, y + d); c.textAlign = 'left'; c.textBaseline = 'top';
  },
  helpPanel(c, W, H, d) {
    const Q = G.help, [sl, st, sr, sb] = this.inset(), pad = 12 * d, wide = W > H, n = this.HELP_PAGES;
    this.btns = [];
    c.fillStyle = '#0b0d14'; c.fillRect(0, 0, W, H);
    c.textBaseline = 'top'; c.font = fnt(700, 18 * d); c.fillStyle = '#e8b04a';
    c.fillText(T('menu.help') + '  ' + (Q.page + 1) + '/' + n, sl + pad, st + pad);
    const top = st + pad + 30 * d, bot = H - sb - pad - 48 * d - 8 * d, aw = W - sl - sr - pad * 2;
    const A = wide ? { x: sl + pad, y: top, w: Math.round(aw * .55), h: bot - top } : { x: sl + pad, y: top, w: aw, h: Math.round((bot - top) * .5) };
    if (Q.shot) this.helpImage(c, Q, A, d);
    const tx = wide ? A.x + A.w + pad * 1.5 : A.x, tw = wide ? W - sr - pad - tx : aw;
    let y = wide ? top : A.y + A.h + pad;
    for (let i = 1, k; I18N.has(k = 'help.p' + (Q.page + 1) + '.' + i, I18N.BASE); i++) {
      this.badge(c, i, tx + 10 * d, y + 9 * d, d);
      c.font = fnt(400, 13 * d); c.fillStyle = '#e6dccb';
      for (const l of this.wrap(c, T(k), tw - 28 * d)) { c.fillText(l, tx + 28 * d, y + 2 * d); y += 17 * d; }
      y += 10 * d;
    }
    const by = H - sb - pad - 48 * d;
    if (Q.page > 0) this.button(c, '◀', 'help_truoc', sl + pad, by, 72 * d, 48 * d, false);
    if (Q.page < n - 1) this.button(c, '▶', 'help_sau', sl + pad + 80 * d, by, 72 * d, 48 * d, false);
    this.button(c, T('btn.close'), 'help_dong', W - sr - pad - 140 * d, by, 140 * d, 48 * d, true);
  },
  helpImage(c, Q, A, d) {
    const s = Q.shot, M = s.pages[Q.page], img = s.img;
    const sw = Math.min(img.width, s.tile * 9, img.height * A.w / A.h), sh = sw * A.h / A.w;
    const sx = Math.max(0, Math.min(img.width - sw, M.at[0] - sw / 2)), sy = Math.max(0, Math.min(img.height - sh, M.at[1] - sh / 2)), k = A.w / sw;
    const X = p => A.x + (p[0] - sx) * k, Y = p => A.y + (p[1] - sy) * k;
    c.save(); c.beginPath(); c.rect(A.x, A.y, A.w, A.h); c.clip();
    c.drawImage(img, sx, sy, sw, sh, A.x, A.y, A.w, A.h);
    for (const t of M.tiles) { c.beginPath(); t.q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p), Y(p))); c.closePath(); c.fillStyle = t.fill; c.fill(); c.strokeStyle = t.line; c.lineWidth = 2 * d; c.stroke(); }
    for (const [i, p] of M.marks) this.badge(c, i, X(p), Y(p), d);
    (M.icons || []).forEach((id, i) => Icons.draw(c, id, A.x + 10 * d + i * 34 * d, A.y + A.h - 34 * d, 26 * d, '#ffd27a'));
    c.restore();
    c.strokeStyle = '#e8b04a'; c.strokeRect(A.x, A.y, A.w, A.h);
  },
});
