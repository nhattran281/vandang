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
  inset: () => R.safe || [0, 0, 0, 0],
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
    this.button(c, T('rotate.stay'), 'vandoc', cx - 90 * d, y + 28 * d, 180 * d, 46 * d, false);
  },
  unitCard(S, sel, u, d, fs, pad) {
    const key = sel.x + ',' + sel.y, plain = Txt.terrain(Core.terrainOf(S, sel.x, sel.y, DATA).id);
    let lines = this.describe(S, sel.x, sel.y);
    if (!u) return { w: 260 * d, draw: (c, b, x, w) => this.info(c, lines, x, b, w, 13 * d, pad, d) };
    const basic = [], at = Core.unitAt(S, sel.x, sel.y) === u;
    this.unitBrief(S, u, Core.terrainOf(S, u.x, u.y, DATA), basic);
    const skip = new Set(basic.slice(0, 4).map(l => JSON.stringify(l))), st = this.statusLine(u);
    if (st) skip.add(JSON.stringify(st));
    if (!at) lines = lines.filter(l => l !== plain);
    const extra = lines.filter(l => !skip.has(JSON.stringify(l))).slice(0, 2), open = at && G.brief === key;
    return {
      w: 250 * d,
      draw: (c, b, x, w) => {
        const av = 58 * d, h = av + 12 * d + extra.length * 18 * d, y = b - h, tx = x + av + 14 * d, tw = w - av - 20 * d;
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
        return h + (open ? this.briefPanel(S, sel, lines, x, Math.max(w, 300 * d), fs, pad, d)(c, y - 6 * d, x, Math.max(w, 300 * d)) + 6 * d : 0);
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
  placeWide(c, draw, w, list, side, key) {
    const d = R.dpr, [sl, st, sr, sb] = this.inset(), pad = 12 * d, nb = this.btns.length, F = this.focusOf(list);
    let pos = key && this._placed && this._placed.key === key ? this._placed.pos : null;
    if (!pos) {
      const bot = R.dh - sb - pad, top = st + pad, x0 = sl + pad;
      let best = Infinity;
      for (const ww of [w, Math.min(w, 260 * d)]) {
        const h = draw(this.dryCtx(), bot, x0, ww); this.btns.length = nb;
        const x1 = R.dw - sr - pad - ww, xs = [x0, x1];
        for (let x = x0 + 20 * d; x < x1; x += 20 * d) xs.push(x);
        const bs = [bot, Math.max(top + h, (this.textTop || 0) + h), top + h, (R.dh + h) / 2];
        const spots = side === 'goc' ? [].concat(...xs.map(x => bs.map(b => [x, b]))) : [].concat(...bs.map(b => xs.map(x => [x, b])));
        for (const [x, b] of spots) {
          const y = b - h; if (y < top - 1 || b > bot + 1) continue;
          let s = 0;
          for (const q of this.btns) if (this.hitsBtn(x, y, ww, h, q, 6 * d)) s += 1e7;
          F.forEach((f, i) => { if (this.hides(f, x, y, ww, b)) s += i === F.length - 1 ? 1e5 : 1e3; });
          if (y < (this.textTop || 0) && x < x0 + (this.barW || 0)) s += 1;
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
});
