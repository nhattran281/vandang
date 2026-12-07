// ===== Giao diện gọn (B1b): thanh trên + menu ☰. Chỉ vẽ; hành động ở 90-main (hudAction). =====
Object.assign(HUD, {
  // Trái: tên màn · Lượt N, dưới là mục tiêu 1 dòng (chạm mở đủ). Phải: nút ☰ 48 px. Trả về mép dưới thanh.
  topBar(c, P, W, d, sl, st, sr, pad, fs) {
    const S = G.map, mb = 48 * d, mx = W - sr - pad - mb, y = st + pad, x = sl + pad, w = mx - 10 * d - x;
    if (!P.over) {
      this.button(c, '', 'menu', mx, y, mb, mb, false);
      c.fillStyle = '#ffd27a'; for (let i = 0; i < 3; i++) c.fillRect(mx + 13 * d, y + (16 + i * 7) * d, 22 * d, 2.5 * d);
    }
    const g = S.goal && Txt.goal(S.goal);
    let lines = [], h = mb;
    if (g && G.goalOpen) {
      c.font = `400 ${fs * .85}px system-ui, sans-serif`;
      lines = this.wrap(c, T('hud.goal', { goal: g.win }), w - 8 * d).concat(this.wrap(c, T('hud.lose', { lose: g.lose }), w - 8 * d));
      h = Math.max(mb, 28 * d + lines.length * fs * 1.15 + 6 * d);
      this.panel(c, x - 6 * d, y - 4 * d, w + 8 * d, h + 8 * d);
    }
    c.font = `600 ${fs * 1.15}px system-ui, sans-serif`; c.fillStyle = '#e8b04a';
    this.fitText(c, Txt.map(S.id) + ' · ' + T('hud.turn', { n: S.turn }), x, y + 3 * d, w);
    if (g) {
      c.fillStyle = 'rgba(255,210,122,.9)';
      if (G.goalOpen) { c.font = `400 ${fs * .85}px system-ui, sans-serif`; lines.forEach((l, i) => c.fillText(l, x, y + 28 * d + i * fs * 1.15)); }
      else { c.font = `400 ${fs * .85}px system-ui, sans-serif`; this.fitText(c, T('hud.goal', { goal: g.win }), x, y + 28 * d, w); }
      this.btns.push({ x, y, w, h, act: 'muctieu_xem' });
    }
    return y + h;
  },
  // Menu ☰: Mục tiêu · Hết lượt · Xoay / Góc gốc · Tốc độ địch · Lưu & về màn chính · Cài đặt · Đóng. Màn ngang thấp: 2 cột.
  menuPanel(c, W, H, d) {
    const P = G.play, idle = Play.canSuspend(P);
    this.btns = [];
    c.fillStyle = 'rgba(2,3,8,.6)'; c.fillRect(0, 0, W, H);
    const items = this.menuItems(P, idle);
    const bh = 48 * d, gap = 8 * d, two = 44 * d + (items.length + 1) * (bh + gap) + 12 * d > H - 40 * d && W > H;
    const bw = two ? Math.min((W - 72 * d) / 2, 280 * d) : Math.min(W - 48 * d, 300 * d), pw = two ? bw * 2 + gap + 32 * d : bw + 32 * d;
    const n = (two ? Math.ceil(items.length / 2) : items.length) + 1, ph = 44 * d + n * (bh + gap) + 8 * d, x = (W - pw) / 2, y = (H - ph) / 2;
    c.fillStyle = '#0b0d14'; c.fillRect(x, y, pw, ph); this.panel(c, x, y, pw, ph);
    c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `700 ${20 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a';
    c.fillText(T('menu.title'), W / 2, y + 12 * d); c.textAlign = 'left';
    let yy = y + 44 * d;
    items.forEach((it, i) => {
      const cx = x + 16 * d + (two && i % 2 ? bw + gap : 0);
      if (it.rotate) {
        const w3 = (bw - gap * 2) / 3;
        this.button(c, '', 'xoay_trai', cx, yy, w3, bh, false); this.rotIcon(c, cx, yy, w3, bh, -1);
        this.button(c, T('btn.camReset'), 'xoay_goc', cx + w3 + gap, yy, w3, bh, false);
        this.button(c, '', 'xoay_phai', cx + (w3 + gap) * 2, yy, w3, bh, false); this.rotIcon(c, cx + (w3 + gap) * 2, yy, w3, bh, 1);
      } else if (it.off) {   // không dùng được lúc này: vẽ mờ, không nhận chạm
        c.globalAlpha = .4; this.button(c, it.label, it.act, cx, yy, bw, bh, false); this.btns.pop(); c.globalAlpha = 1;
      } else this.button(c, it.label, it.act, cx, yy, bw, bh, !!it.main);
      if (!two || i % 2 || i === items.length - 1) yy += bh + gap;
    });
    this.button(c, T('btn.close'), 'dong_menu', x + 16 * d, yy, two ? bw * 2 + gap : bw, bh, true);
  },
  // Hết lượt sớm từ Menu: còn quân chưa đi thì lần chạm đầu chỉ đổi nút thành câu xác nhận.
  menuEndTurn(P) {
    if (Play.canSuspend(P) && Play.left(P) && !G.menu.armed) { G.menu.armed = true; return true; }
    const ok = Play.endTurn(P); if (ok) { G.menu = null; G.sel = null; } return ok;
  },
  menuItems(P, idle) {
    const out = [];
    if (G.map.goal) out.push({ label: T('menu.goal'), act: 'muctieu_menu' });
    const n = Play.left(P), armed = !!(G.menu && G.menu.armed && idle && n);
    out.push({ label: armed ? T('menu.endTurnConfirm', { n }) : T('btn.endTurn'), act: 'hetluot_menu', off: !idle, main: armed });
    out.push({ rotate: true });
    out.push({ label: this.speedLabel(P), act: 'tua' });
    if (G.campaign) out.push({ label: T('menu.saveExit'), act: 'luuve', off: !idle });
    out.push({ label: T('btn.settings'), act: 'caidat' });
    return out;
  },
});
