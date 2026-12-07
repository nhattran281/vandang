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
});
