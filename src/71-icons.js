// ===== Vân Đăng · Icon HUD (tuần 7 mục 6) =====
// Chỉ phần vẽ (canvas 2D của #hud). Dữ liệu: data/icons.json (sinh bằng tools/icons_draw.py; lưới 24×24).
// Nguồn: tự vẽ (tài nguyên, trạng thái, buff/debuff, loại vũ khí, rương/làng/đèn lồng) + Kenney CC0 (4 nút HUD) — xem README "Ghi công".
// Icons.draw(c, key, x, y, size, màu): vẽ icon vào ô vuông (x, y, size). Icons.fx(e): hiệu ứng (skills.json) → khóa icon.
// Icons.segs / segsWidth: một dòng "icon + chữ · icon + chữ" (bảng thông tin, menu kỹ năng, dự báo).
const Icons = {
  _p: {},
  data() { return (typeof DATA !== 'undefined' && DATA.icons) || { icons: {}, grid: 24 }; },
  has(k) { return !!(k && this.data().icons[k]); },
  color(k, fb) { const i = this.data().icons[k]; return (i && i.c) || fb; },
  paths(k) {
    if (this._p[k]) return this._p[k];
    const i = this.data().icons[k]; if (!i || typeof Path2D === 'undefined') return null;
    return (this._p[k] = i.p.map(([m, d, w]) => ({ m, w: w || 2, p: new Path2D(d) })));
  },
  // Vẽ icon k trong ô vuông cạnh s tại (x, y). Ngữ cảnh đo thử (HUD.dryCtx) không có fill → bỏ qua.
  draw(c, k, x, y, s, col) {
    if (!c || typeof c.fill !== 'function') return false;
    const P = this.paths(k); if (!P) return false;
    const g = this.data().grid || 24, sc = s / g;
    c.save(); c.translate(x, y); c.scale(sc, sc);
    c.fillStyle = col || this.color(k, '#ffd27a'); c.strokeStyle = c.fillStyle; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const e of P) { if (e.m === 's') { c.lineWidth = e.w; c.stroke(e.p); } else c.fill(e.p, 'evenodd'); }
    c.restore();
    return true;
  },
  // Viền tối quanh icon (đọc rõ trên nền 3D sáng, vd chữ nổi trên đầu quân): vẽ icon màu tối lệch 8 hướng rồi vẽ icon thật.
  drawOutlined(c, k, x, y, s, col, out) {
    const o = Math.max(1, s / 16);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) this.draw(c, k, x + dx * o, y + dy * o, s, out || 'rgba(0,0,0,.85)');
    return this.draw(c, k, x, y, s, col);
  },
  // Hiệu ứng (data/skills.json, onHit của vũ khí) → khóa icon; không có thì null.
  fx(e) {
    if (!e) return null;
    if (e.type === 'status') return 'status.' + e.id;
    if (e.type === 'shield') return 'shield';
    if (e.type === 'buff' || e.type === 'debuff') return this.has(e.type + '.' + e.stat) ? e.type + '.' + e.stat : e.type;
    return null;
  },
  // Một dòng gồm các đoạn [khóa icon | null, chữ, màu chữ?]; icon cao ≈ 1,15 × cỡ chữ, canh giữa dòng. Trả về bề rộng đã vẽ.
  segs(c, list, x, y, fs, col, sep) {
    let xx = x; const s = Math.round(fs * 1.15), gap = fs * .3, sp = sep == null ? ' · ' : sep;
    list.forEach(([k, t, tc], i) => {
      if (i && sp) { c.fillStyle = col; c.fillText(sp, xx, y); xx += c.measureText(sp).width; }
      if (k && this.has(k)) { this.draw(c, k, xx, y + (fs - s) / 2 - fs * .02, s); xx += s + gap; }
      if (t) { c.fillStyle = tc || col; c.fillText(t, xx, y); xx += c.measureText(t).width; }
    });
    return xx - x;
  },
  segsWidth(c, list, fs, sep) {
    const s = Math.round(fs * 1.15), gap = fs * .3, sp = sep == null ? ' · ' : sep; let w = 0;
    list.forEach(([k, t], i) => { if (i && sp) w += c.measureText(sp).width; if (k && this.has(k)) w += s + gap; if (t) w += c.measureText(t).width; });
    return w;
  },
};
