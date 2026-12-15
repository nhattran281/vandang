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
  // Vẽ phẳng một màu (dùng trực tiếp khi không có document, vd test Node; hoặc o.flat — icon tối trên nút vàng).
  // ol > 0: vẽ thêm viền dày ol (đơn vị lưới) quanh mọi nét — dùng cho lớp viền tối / bóng của bản "đậm".
  flat(c, k, x, y, s, col, ol) {
    if (!c || typeof c.fill !== 'function') return false;
    const P = this.paths(k); if (!P) return false;
    const g = this.data().grid || 24, sc = s / g;
    c.save(); c.translate(x, y); c.scale(sc, sc);
    c.fillStyle = col || this.color(k, '#ffd27a'); c.strokeStyle = c.fillStyle; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const e of P) {
      if (e.m === 's') { c.lineWidth = e.w + (ol || 0); c.stroke(e.p); }
      else { if (ol) { c.lineWidth = ol; c.stroke(e.p); } c.fill(e.p, 'evenodd'); }
    }
    c.restore();
    return true;
  },
  // Vẽ icon k trong ô vuông cạnh s tại (x, y). Mặc định bản "đậm" (lượt chỉnh 02/12): bóng đổ nhẹ + viền tối + 2 tông
  // (nửa trên sáng, đáy tối dần) — dựng một lần trên canvas phụ rồi lưu đệm theo (icon, cỡ, màu). o.flat: một màu phẳng.
  // Ngữ cảnh đo thử (HUD.dryCtx) không có fill → bỏ qua.
  _cache: new Map(),
  draw(c, k, x, y, s, col, o) {
    if (!c || typeof c.fill !== 'function' || !this.paths(k)) return false;
    if ((o && o.flat) || typeof document === 'undefined' || typeof c.drawImage !== 'function' || s < 8) return this.flat(c, k, x, y, s, col);
    col = col || this.color(k, '#ffd27a');
    const m = (c.getTransform && Math.abs(c.getTransform().a)) || 1, S = s * m;   // dựng theo điểm ảnh thật (canvas có thể đang scale)
    s = S; const key = k + '|' + Math.round(S * 4) + '|' + col; let im = this._cache.get(key);
    if (!im) {
      const pad = Math.ceil(s * .14), n = Math.ceil(s) + pad * 2, mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = n; return cv; };
      const A = mk(), a = A.getContext('2d'); this.flat(a, k, pad, pad, s, col);
      a.globalCompositeOperation = 'source-atop';   // 2 tông: sáng ở trên, tối ở đáy (chỉ trên nét của icon)
      const gr = a.createLinearGradient(0, pad, 0, pad + s); gr.addColorStop(0, 'rgba(255,255,255,.30)'); gr.addColorStop(.42, 'rgba(255,255,255,0)'); gr.addColorStop(.58, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.34)');
      a.fillStyle = gr; a.fillRect(0, 0, n, n);
      im = mk(); const b = im.getContext('2d');
      this.flat(b, k, pad, pad + s * .07, s, 'rgba(0,0,0,.45)', 2.6);   // bóng đổ
      this.flat(b, k, pad, pad, s, 'rgba(14,10,6,.88)', 2.2);            // viền tối
      b.drawImage(A, 0, 0); im._pad = pad;
      if (this._cache.size > 400) this._cache.clear(); this._cache.set(key, im);
    }
    c.drawImage(im, x - im._pad / m, y - im._pad / m, im.width / m, im.height / m);
    return true;
  },
  // Sơn then, son và thếp vàng. Dựng một lần theo cỡ pixel để dùng lại trong HUD.
  _lacquer: new Map(),
  lacquerTile(k, pixels) {
    const key = k + '|' + pixels;
    const cached = this._lacquer.get(key);
    if (cached) return cached;
    const image = document.createElement('canvas');
    image.width = image.height = pixels;
    const c = image.getContext('2d');
    c.scale(pixels / 48, pixels / 48);
    const ramp = (x, y, stops) => {
      const g = c.createLinearGradient(0, 0, x, y);
      for (const [at, color] of stops) g.addColorStop(at, color);
      return g;
    };
    const silhouette = new Path2D('M6 1H42L47 6V42L42 47H6L1 42V6Z');
    c.fillStyle = ramp(42, 48, [[0, '#ffefb1'], [.27, '#9e5730'], [.51, '#f1b660'], [.77, '#74401e'], [1, '#e2b36b']]);
    c.fill(silhouette);
    const bevel = new Path2D('M7 3H41L45 7V41L41 45H7L3 41V7Z');
    c.fillStyle = ramp(33, 45, [[0, '#902a22'], [.43, '#431817'], [1, '#250d13']]);
    c.fill(bevel);
    const field = new Path2D('M8 5H40L43 8V40L40 43H8L5 40V8Z');
    c.fillStyle = ramp(20, 44, [[0, '#381a1b'], [.37, '#191518'], [.70, '#111015'], [1, '#260f16']]);
    c.fill(field);
    if (pixels >= 32) {
      c.save();
      c.clip(field);
      c.lineWidth = .55;
      c.strokeStyle = '#edb86348';
      c.stroke(new Path2D('M5 15Q13 5 28 5M19 43Q36 42 43 31'));
      c.fillStyle = '#ffdb9668';
      for (const [x, y, r] of [[9, 13, .47], [11, 9, .44], [16, 8, .34], [35, 42, .42], [38, 39, .48], [41, 34, .35], [6, 22, .29]]) {
        c.fillRect(x, y, r * 2, r * 2);
      }
      c.restore();
      c.fillStyle = '#ffe4a1';
      c.fill(new Path2D('M5 5l2 1-1 2-2-1Zm38 38-2-1 1-2 2 1Z'));
    }
    const tint = this.color(k, '#f7cb78');
    this.flat(c, k, 7, 8, 34, '#070609', 1.25);
    const inlay = ramp(16, 45, [[0, '#fff5d1'], [.26, '#fff1bd'], [.53, tint], [.72, tint], [1, '#ce8753']]);
    this.flat(c, k, 7, 7, 34, inlay);
    if (this._lacquer.size >= 160) this._lacquer.clear();
    this._lacquer.set(key, image);
    return image;
  },
  skillBadge(c, id, x, y, size, muted = false) {
    const k = 'skill.' + id;
    if (!this.has(k) || !c || typeof c.drawImage !== 'function' || typeof document === 'undefined') return;
    const scale = Math.abs(c.getTransform().a) || 1;
    const pixels = Math.min(256, Math.max(14, Math.round(size * scale)));
    const image = this.lacquerTile(k, pixels);
    c.save();
    if (muted) c.globalAlpha *= .69;
    c.drawImage(image, Math.round(x * scale) / scale, Math.round(y * scale) / scale, size, size);
    c.restore();
  },
  // Giữ tên cũ (tuần 8 dùng cho icon trên đầu quân): bản đậm đã có viền tối.
  drawOutlined(c, k, x, y, s, col) { return this.draw(c, k, x, y, s, col); },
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
