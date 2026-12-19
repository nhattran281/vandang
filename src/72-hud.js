// ===== Vân Đăng · HUD tạm =====
// Chữ vẽ lên canvas #hud bằng font hệ thống (font pixel 70-pixelfont chưa có dấu tiếng Việt).
// Tên map, gợi ý, thông tin ô, nút Hết lượt / menu hành động (tuần 2).
// Tuần 3: nút Đánh, bảng dự báo dọc 2 cột (đọc P.fc = Core.forecast), bảng phát lại trận + số sát thương bay lên (tuần 6: đọc Anim.battle).
// Tuần 6: nút tua lượt địch (x1 · x2 · x4 · Bỏ qua) ở góc trên phải, dưới Hết lượt / Lưu tạm; dưới nữa là nút Cài đặt (rung camera, âm thanh, nhạc).
// Số sát thương dùng font pixel 70-pixelfont (chỉ chữ số); chữ có dấu dùng font hệ thống.
// Tuần 6 mục 2: mọi chữ lấy từ data/i18n qua T / Txt (05-i18n) — không viết chữ cứng ở đây. Menu Kỹ năng + dự báo kỹ năng, tài nguyên kỹ năng ở bảng thông tin quân.
const HUD = {
  ctx: null, btns: [],
  init() { this.ctx = document.getElementById('hud').getContext('2d'); this.scaleFont(this.ctx); },
  FONT_BIG: 1.15,
  // Cỡ chữ Lớn (T13-23, UX-10): setter nhân cỡ px với 1,15 khi G.fontBig, getter chia lại → mã vẽ (fitText, đo chữ) vẫn làm việc với cỡ gốc,
  // và c.save() / c.restore() không làm lệch (getter đọc từ font thật). Chỉ áp cho ngữ cảnh #hud.
  scaleFont(ctx) {
    const pd = typeof CanvasRenderingContext2D !== 'undefined' && Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font'); if (!pd) return;
    const re = /(\d+(?:\.\d+)?)px/, k = () => G.fontBig ? this.FONT_BIG : 1;
    Object.defineProperty(ctx, 'font', { configurable: true,
      get() { const v = pd.get.call(this), s = k(); return s === 1 ? v : v.replace(re, (m, n) => +(n / s).toFixed(3) + 'px'); },
      set(v) { const s = k(); pd.set.call(this, s === 1 ? v : String(v).replace(re, (m, n) => +(n * s).toFixed(3) + 'px')); } });
  },
  // boxes: vùng HUD đã vẽ trong khung này — dấu trên bản đồ không được vẽ đè (clipHud).
  box(x, y, w, h) { if (this.boxes) this.boxes.push([x, y, w, h]); },
  panel(c, x, y, w, h) { if (c === this.ctx) this.box(x, y, w, h); c.fillStyle = 'rgba(8,10,16,.72)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(232,176,74,.55)'; c.lineWidth = Math.max(1, R.dpr); c.strokeRect(x + .5, y + .5, w - 1, h - 1); },
  draw() {
    if (this.ctx && G.map && typeof Huong !== 'undefined' && Huong.paused(G, R)) { this.rotateScreen(); this.syncKeys?.(); return; }
    this.drawMain();
    if (G.detail && this.ctx) this.detailPanel(this.ctx, R.dw, R.dh, R.dpr);
    if (G.menu && this.ctx) this.menuPanel(this.ctx, R.dw, R.dh, R.dpr);
    if (G.settings && this.ctx) this.settings(this.ctx, R.dw, R.dh, R.dpr);
    if (G.help && this.ctx) this.helpPanel(this.ctx, R.dw, R.dh, R.dpr);
    this.drawPress?.();
    this.syncKeys?.();
  },
  // Bảng Cài đặt (tuần 6): phủ lên mọi thứ (màn chính lẫn trong trận); khi mở chỉ các nút của bảng bấm được.
  // T13-23 (UX-11): 3 nhóm Hình · Tiếng · Trận; mỗi hàng là một nút lớn (≥ 44 px): hàng bật/tắt có nút gạt, hàng nhiều lựa chọn
  // (Cỡ chữ, Hướng trận, Ngôn ngữ, Hoạt ảnh trận) hiện giá trị hiện tại và chạm để đổi vòng. Ngang: mỗi nhóm một cột, nút Đóng ở đáy cột Tiếng; dọc: một cột, nút Đóng ở hàng tiêu đề.
  // Chỉ dùng fillRect / strokeRect / fillText (test_nhac chạy hàm này với ngữ cảnh vẽ giả).
  settings(c, W, H, d) {
    this.btns = [];
    c.fillStyle = 'rgba(2,3,8,.6)'; c.fillRect(0, 0, W, H);
    const lab = k => T(k, { v: '' }).replace(/[\s:·]+$/, ''), onOff = v => T(v ? 'ui.on' : 'ui.off');
    const sw = (key, act, on) => ({ kind: 'sw', label: lab(key), act, on: !!on, full: T(key, { v: onOff(on) }) });
    const val = (key, act, v) => ({ kind: 'val', label: lab(key), act, v, full: T(key, { v }) });
    const groups = [
      [T('settings.grp.view'), [sw('settings.shake', 'rung', G.shakeOn), val('settings.fontSize', 'chuco', T(G.fontBig ? 'font.big' : 'font.normal')),
        val('settings.orient', 'huongtran', T(G.orient === 'may' || G.portraitOk ? 'orient.auto' : 'orient.land')), val('ui.lang', 'ngonngu', T('lang.name'))]],
      [T('settings.grp.sound'), [sw('settings.sound', 'tieng', G.soundOn), sw('settings.music', 'nhac', G.musicOn)]],
      [T('settings.grp.play'), [val('settings.animMode', 'hoatanh', T('anim.' + (G.animMode || 'full'))), sw('settings.autoEnd', 'tuhetluot', G.autoEndOn),
        sw('settings.warnEnd', 'canhbao', G.warnEndOn !== false), sw('settings.previewMove', 'xemduongdi', G.play?.previewMove)]],
    ];
    const wide = W > H, low = wide && R.cssH < this.SHORT_H, [sl, sT, sr, sB] = R.safe || [0, 0, 0, 0];
    const bh = 44 * d, gap = 6 * d, hh = (wide && !low ? 22 : 18) * d, pad = 14 * d, titleH = (wide ? (low ? 26 : 34) : 58) * d;
    const cw = wide ? Math.min((W - sl - sr - 16 * d - pad * 2 - gap * 2) / 3, 260 * d) : Math.min(W - sl - sr - 16 * d - pad * 2, 320 * d);
    const pw = wide ? cw * 3 + gap * 2 + pad * 2 : cw + pad * 2;
    const colH = g => hh + g[1].length * (bh + gap) - gap;
    const ph = (wide ? titleH + Math.max(...groups.map(colH)) : titleH + groups.reduce((s, g) => s + colH(g) + 2 * d, 0) - 2 * d) + (wide ? pad : 8 * d);
    const x = sl + (W - sl - sr - pw) / 2, y = Math.max(sT, sT + (H - sT - sB - ph) / 2);
    c.fillStyle = '#0b0d14'; c.fillRect(x, y, pw, ph); this.panel(c, x, y, pw, ph);
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = `700 ${(low ? 18 : 22) * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a';
    c.fillText(T('settings.title'), x + pad, y + (wide ? titleH / 2 + 2 * d : 8 * d + bh / 2));
    let yy = y + titleH;
    groups.forEach((g, gi) => {
      const gx = wide ? x + pad + gi * (cw + gap) : x + pad, gy = wide ? y + titleH : yy;
      c.font = `700 ${13 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(232,176,74,.95)'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(String(g[0]).toUpperCase(), gx + 2 * d, gy + hh / 2); c.fillRect(gx, gy + hh - d, cw, d);   // chữ nhóm + đường kẻ chân
      g[1].forEach((it, i) => this.settingRow(c, it, gx, gy + hh + i * (bh + gap), cw, bh));
      if (!wide) yy += colH(g) + 2 * d;
    });
    // Nút Đóng: ngang → hàng dưới cùng của cột Tiếng (cột này chỉ có 2 hàng); dọc → góc phải hàng tiêu đề.
    if (wide) this.button(c, T('btn.close'), 'dong_caidat', x + pad + (cw + gap), y + titleH + hh + 3 * (bh + gap), cw, bh, true);
    else this.button(c, T('btn.close'), 'dong_caidat', x + pw - pad - Math.min(120 * d, cw * .4), y + 8 * d, Math.min(120 * d, cw * .4), bh, true);
    c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `400 ${13 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(214,204,184,.92)';
    if (y + ph + 26 * d < H - sB) { c.fillStyle = 'rgba(2,3,8,.94)'; c.fillRect(x, y + ph + 2 * d, pw, 24 * d); c.fillStyle = 'rgba(214,204,184,.92)'; this.fitText(c, T('settings.keys'), W / 2, y + ph + 7 * d, pw - 8 * d); }   // nền riêng để không đè lên chữ phía sau (ghi chú màn chính)
    c.textAlign = 'left';
  },
  // Một hàng Cài đặt: it = { kind: 'sw' (nút gạt) | 'val' (giá trị, chạm đổi vòng), label, act, on, v, full }.
  settingRow(c, it, x, y, w, h) {
    const d = R.dpr; this.button(c, '', it.act, x, y, w, h, false); this.btns.at(-1).label = it.full;   // nhãn đầy đủ (kèm trạng thái) cho tên truy cập
    c.textAlign = 'left';
    if (it.kind === 'sw') {
      const sw = 44 * d, sh = 24 * d, sx = x + w - 10 * d - sw, sy = y + (h - sh) / 2, kn = 16 * d;
      c.textBaseline = 'middle'; c.font = `600 ${15 * d}px system-ui, sans-serif`; c.fillStyle = '#ffd27a';
      this.fitText(c, it.label, x + 12 * d, y + h / 2 + d, w - 12 * d - sw - 22 * d);
      c.fillStyle = it.on ? '#e8b04a' : '#232834'; c.fillRect(sx, sy, sw, sh);
      c.strokeStyle = it.on ? '#ffe3a0' : 'rgba(214,204,184,.8)'; c.lineWidth = Math.max(1, d); c.strokeRect(sx + .5, sy + .5, sw - 1, sh - 1);
      c.fillStyle = it.on ? '#1a1208' : 'rgba(214,204,184,.9)'; c.fillRect(it.on ? sx + sw - kn - 4 * d : sx + 4 * d, sy + (sh - kn) / 2, kn, kn);   // vị trí núm + sáng/tối: không chỉ phân biệt bằng màu
    } else {
      c.textBaseline = 'top'; c.font = `500 ${13 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(214,204,184,.92)';
      this.fitText(c, it.label, x + 12 * d, y + 5 * d, w - 40 * d);
      c.font = `700 ${15 * d}px system-ui, sans-serif`; c.fillStyle = '#ffd27a'; this.fitText(c, it.v, x + 12 * d, y + 22 * d, w - 40 * d);
      c.textBaseline = 'middle'; c.font = `700 ${20 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(232,176,74,.95)'; c.textAlign = 'right'; c.fillText('›', x + w - 12 * d, y + h / 2);
    }
    c.textAlign = 'left'; c.textBaseline = 'top';
  },
  drawMain() {
    const c = this.ctx; if (!c) return;
    const d = R.dpr, W = R.dw, H = R.dh, [sl, st, sr, sb] = R.safe || [0, 0, 0, 0], short = this.short = R.cssH < this.SHORT_H && W > H, pad = (short ? 8 : 12) * d, fs = 15 * d;   // short = màn thấp (C1): HUD gọn
    c.clearRect(0, 0, W, H);
    c.textBaseline = 'top';
    const S = G.map; if (!S) return;
    this.btns = []; this.boxes = [];
    if (G.cs) { this.cutHud(c, W, H, d, sl, st, sr, sb, pad); return; }        // cutscene (tuần 10 mục 3b-2): không HUD trận
    if (G.ending) { this.ending(c, G.ending, W, H, d, sl, sr, sb, pad); return; }   // màn Hết chiến dịch
    if (G.title && G.title.book) { this.titleBook(c, W, H, d, sl, st, sr, sb, pad); return; }   // Sổ tay từ màn chính (74-so-tay)
    if (G.rest && !G.title) {   // màn Nghỉ chân (tuần 10 mục 4, 73-hud-nghi)
      this.rest(c, W, H, d, sl, st, sr, sb, pad); if (G.toast) this.banner(c, { text: G.toast.text, side: 'ta', t: G.toast.t, dur: G.toast.dur }, W, H, d); return;
    }
    const P = G.play, battle = !G.title && !G.intro;
    // Giao diện gọn (B1b): tên màn · lượt · mục tiêu 1 dòng bên trái, một nút ☰ bên phải; gợi ý nằm dưới cả hai (75-hud-gon).
    let hy;
    if (battle) this.enemyLamps(c, P, d);   // dưới mọi bảng / chữ
    if (battle && P) { c.save(); this.clipHud(c, W, H); this.hpMarks(c, P, d); c.restore(); }   // T13-20: thanh máu cũng nằm dưới mọi bảng / chữ (không đè menu kỹ năng, dự báo)
    this.barBot = 0;
    if (battle) { const bb = this.barBot = this.topBar(c, P, W, d, sl, st, sr, pad, fs); hy = bb + (short ? 4 : 8) * d; this.box(sl + pad, st + pad, this.barW, bb - st - pad); }
    else {   // màn chính / màn chương: chỉ tên game + tên màn phía sau bảng
      c.font = `600 ${fs * 1.15}px system-ui, sans-serif`; c.fillStyle = '#e8b04a';
      if ((!G.title || W <= H) && !(G.intro && short && !G.intro.talk)) this.fitText(c, T('game.short') + ' · ' + Txt.map(S.id), sl + pad, st + pad, W - sl - sr - pad * 2);   // màn thấp: bảng chương dùng cả chỗ này (T13-1)   // tên ngắn cho thanh trên (en: Mist & Lantern)
      hy = st + pad + fs * 1.5;
    }
    const hw = battle && W > H ? this.barW : W - sl - sr - pad * 2;
    const planning = battle && P.previewMove && P.mode === 'chon';
    const tut = battle && (planning ? this.hint() : this.tutorial());
    const ha = G.endWarn ? 0 : planning && P.target ? 1 : battle ? this.hintAlpha(tut || this.hint(), tut ? 7 : 4.5) : 1;   // hộp cảnh báo cuối lượt (T13-20) phủ lên: không vẽ gợi ý bên dưới (qa_mobile thap667 báo chữ bị đè)   // màn thấp: gợi ý chỉ hiện vài giây rồi ẩn (hintAlpha, 76-hud-ngang)
    if (tut) {   // chương hướng dẫn (tuần 5 mục 4): gợi ý đi → đánh → chờ trong ô nổi bật, xuống dòng nếu dài
     if (ha > 0) {
      c.globalAlpha = ha;
      c.font = `600 ${13.5 * d}px system-ui, sans-serif`; const L = this.wrap(c, tut, hw - pad), lh = 13.5 * d * 1.3;   // T13-1: ≥ 13 px
      c.fillStyle = 'rgba(60,40,8,.78)'; c.fillRect(sl + pad * .5, hy - 4 * d, hw + pad * .5, L.length * lh + 8 * d);
      c.fillStyle = '#ffd27a'; c.fillRect(sl + pad * .5, hy - 4 * d, 3 * d, L.length * lh + 8 * d);
      L.forEach((l, i) => c.fillText(l, sl + pad, hy + i * lh)); c.globalAlpha = 1; this.box(sl + pad * .5, hy - 4 * d, hw + pad * .5, L.length * lh + 8 * d); hy += L.length * lh + 8 * d;
     }
    } else if (battle && ha > 0) {   // xuống dòng thay vì ép chữ (tuần 6 mục 3); T13-1: chữ sáng hơn, ≥ 13 px, nền mờ để đọc được trên nền tối / sáng
      c.globalAlpha = ha; const hf = (short ? 13 : 13.5) * d, hl = hf * 1.3; c.font = `500 ${hf}px system-ui, sans-serif`;
      const L = this.wrap(c, this.hint(), hw - 8 * d), bw = Math.max(...L.map(l => c.measureText(l).width), 0) + 10 * d;
      if (L.length) { c.fillStyle = 'rgba(8,10,16,.58)'; c.fillRect(sl + pad - 5 * d, hy - 3 * d, bw, L.length * hl + 4 * d); this.box(sl + pad - 5 * d, hy - 3 * d, bw, L.length * hl + 4 * d); }
      c.fillStyle = 'rgba(240,232,212,.95)'; for (const l of L) { c.fillText(l, sl + pad, hy); hy += hl; } hy += 3 * d; c.globalAlpha = 1;
    }
    if (HASH.fps && R.fpsText) { c.font = `400 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.8)'; for (const l of this.wrap(c, R.fpsText, hw)) { c.fillText(l, sl + pad, hy); hy += fs * 1.0; } }
    if (G.title) { this.title(c, G.title, W, H, d); return; }
    if (G.intro) { this.intro(c, G.intro, W, H, d, sl, sr, sb, pad); if (G.toast) this.banner(c, { text: G.toast.text, side: 'ta', t: G.toast.t, dur: G.toast.dur }, W, H, d); return; }   // toast: vd đã thăng class (tuần 8 mục 5)
    this.killLabel(c, d);
    this.textTop = hy + 4 * d;   // mép dưới chữ gợi ý / mục tiêu: bảng dời lên trên đặt dưới mép này
    const bottom = H - sb - pad, sel = G.sel, bv = Anim.battle(P);   // trận đang phát: giá trị do GSAP Timeline ghi (54-anim)
    if (W > H) this.wideHud(c, P, W, H, d, sl, st, sr, sb, pad, fs);
    else {
    const idle = Play.canSuspend(P);
    // Khối dưới (tuần 6 mục 3, GDD 1.1): nút hành động luôn sát đáy (vùng ngón cái); bảng thông tin / dự báo nằm ngay trên nút,
    // và tự dời lên trên (dưới chữ gợi ý) nếu che quân/ô đang chọn hay đang giao tranh (HUD.place).
    const rowTop = bottom - pad - 50 * d - 6 * d, pw = Math.min(W - sl - sr - pad * 2, 400 * d);
    let top = bottom; // mép trên của khối dưới cùng
    // Menu hành động sau khi đi: Kỹ năng (quân có kỹ năng, chương cho dùng) / Đánh (khi có địch trong tầm) / Chờ / Hoàn tác. Vật phẩm, Mở rương thêm sau.
    // Hết lượt an toàn (B1b): chỉ hiện nút lớn khi mọi quân đã đi mà "Tự hết lượt" đang tắt; hết lượt sớm thì qua ☰ Menu.
    let endTop = null;
    if (Play.endPrompt(P) && P.mode !== 'menu') {
      const bw = Math.min(220 * d, W - sl - sr - pad * 2), bh = 56 * d, bx = W - sr - pad - bw, by = bottom - pad - bh;   // đang ở menu: nằm trên hàng nút hành động
      this.button(c, T('btn.endTurn'), 'hetluot', bx, by, bw, bh, true); endTop = by - 6 * d;
      if (sl + pad + Math.min(W - sl - sr - pad * 2, 420 * d) > bx - 8 * d) top = endTop;
    }
    if (P.mode === 'menu' && !P.anim) {
      const acts = this.menuActs(P);
      if (Play.endPrompt(P)) acts.push([T('btn.endTurn'), 'hetluot']);
      top = this.actionDock(c, acts, bottom, sl, sr, W, pad, d);

    }
    if (sel && (P.mode === 'cho' || P.mode === 'chon' || P.mode === 'menu' || P.mode === 'may') && !P.note) {
      const lines = this.describe(S, sel.x, sel.y), bw = Math.min(W - sl - sr - pad * 2, 420 * d), F = [sel];
      if (P.unit) F.push(P.unit); if (P.target) F.push(P.target); if (P.pick) F.push(...S.units.filter(o => P.pick.units.includes(o.uid))); F.push(...Play.markFoes(P));
      this.place(c, this.briefPanel(S, sel, lines, sl + pad, bw, fs, pad, d), top, sl + pad, bw, F);
    }
    // Menu Kỹ năng (tuần 6 mục 2): danh sách kỹ năng + tài nguyên; chọn kỹ năng → ô mục tiêu → dự báo → Dùng.
    if (P.mode === 'kynang') {
      this.row(c, [[T('btn.back'), 'quaylai']], bottom, sl, sr, W, pad, d);
      this.place(c, (cc, b, xx = sl + pad, ww) => this.skillMenu(cc, P, W, b, d, xx, pad, ww), rowTop, sl + pad, Math.min(W - sl - sr - pad * 2, 420 * d), [P.unit]);
    }
    // Vật phẩm (tuần 9 mục 3): danh sách vật phẩm trong túi → mục tiêu → dự báo → Dùng (như Kỹ năng).
    if (P.mode === 'vatpham') {
      this.row(c, [[T('btn.back'), 'quaylai']], bottom, sl, sr, W, pad, d);
      this.place(c, (cc, b, xx = sl + pad, ww) => this.itemMenu(cc, P, W, b, d, xx, pad, ww), rowTop, sl + pad, Math.min(W - sl - sr - pad * 2, 420 * d), [P.unit]);
    }
    if (P.mode === 'muctieu_vp') {
      this.row(c, P.ifc ? [[T('btn.back'), 'quaylai'], [T('btn.use'), 'dungvp']] : [[T('btn.back'), 'quaylai']], bottom, sl, sr, W, pad, d);
      if (P.ifc) this.place(c, (cc, b, xx = sl + pad, ww = pw) => this.itemForecast(cc, P, xx, b, ww, d), rowTop, sl + pad, pw, [P.unit, P.iAim]);
    }
    if (P.mode === 'muctieu_kn') {
      this.row(c, P.sfc ? [[T('btn.back'), 'quaylai'], [T('btn.use'), 'dungkn']] : [[T('btn.back'), 'quaylai']], bottom, sl, sr, W, pad, d);
      if (P.sfc) this.place(c, (cc, b, xx = sl + pad, ww = pw) => this.skillForecast(cc, P, xx, b, ww, d), rowTop, sl + pad, pw, [P.unit, P.sAim]);
    }
    // Chọn mục tiêu: Quay lại / Đánh ở đáy, thanh đổi vũ khí ◀ ▶ ngay trên, bảng dự báo trên cùng (nếu đã chạm một địch).
    if (P.mode === 'muctieu') {
      const acts = P.fc ? [[T('btn.back'), 'quaylai'], ...this.foeActs(P), [T('btn.attack'), 'xacnhan']] : [[T('btn.back'), 'quaylai']];
      let y = this.actionDock(c, acts, bottom, sl, sr, W, pad, d);
      if (P.fc && P.wpns.length > 1) y = this.weaponBar(c, P, sl + pad, y, pw, d);
      if (P.fc) this.place(c, (cc, b, xx = sl + pad, ww = pw) => this.forecast(cc, P.unit, P.foe, P.fc, xx, b, ww, d, false, P.wpn), y, sl + pad, pw, [P.unit, P.foe]);
    }
    // Phát lại trận
    if (bv) {
      this.place(c, (cc, b, xx = sl + pad, ww = pw) => this.forecast(cc, bv.a, bv.d, bv.fc, xx, b, ww, d, bv), bottom, sl + pad, pw, [bv.a, bv.d], P.battle);   // nhớ chỗ suốt một trận
      this.popups(c, bv, d);
    }
    }
    c.save(); this.clipHud(c, W, H);
    if (planning && P.target && !Play.busy(P)) this.moveCostMark(c, P, d);
    if (S.trial && !P.over && !P.battle) this.trialMarks(c, P, d);
    if (S.flute && !P.over && !P.battle) this.fluteMarks(c, P, d);
    if (S.towers && !P.over) this.towerBars(c, P, d);   // thanh tiến độ tháp đang thắp dở (T13-5: Sóng dập lửa trừ thì ô mất chớp lam)
    this.foeMarks(c, P, d); this.statusMarks(c, P, d); this.auraMarks(c, P, d); this.lootMarks(c, P, d); this.statusFx(c, P, d); c.restore();   // + số tiếp sức (tuần 8 mục 3)   // icon trạng thái trên đầu quân + nhãn gắn/hết (tuần 8 mục 1)
    this.skillText(c, P, d);   // chữ / nốt nhạc của hiệu ứng kỹ năng (tuần 7 mục 2; hình 3D ở 57-skillfx)
    if (P.levelUp) this.levelUp(c, P.levelUp, W, H, d);
    else if (P.talk) { const L = P.talk.lines[P.talk.i]; if (L) this.talk(c, { who: L.who, text: T(L.key) }, bottom, W, d, sl, sr, pad); }   // hội thoại chiêu mộ (tuần 9)
    else if (P.cut) this.cutCard(c, P.cut, W, H, d, sl, sr);   // tháp đèn sáng khi chưa có cutscene (thiếu GSAP / kịch bản)
    else if (P.banner) this.banner(c, P.banner, W, H, d);
    if (P.over) this.result(c, P.over, W, H, d, sl, sr, sb, pad);
    this.endGuardSync(P);
    if (G.endWarn) this.endWarnBox(c, G.endWarn, W, H, d, sl, sr, sb, pad);   // T13-20 (UX-16): hộp xác nhận chặn mọi nút khác
    if (G.toast) this.banner(c, { text: G.toast.text, side: 'ta', t: G.toast.t, dur: G.toast.dur }, W, H, d);
    else if (P.note && !P.battle && !P.cast && !P.levelUp && !P.over) this.banner(c, { text: this.noteText(P, P.note), side: 'ta', t: P.note.t, dur: this.NOTE_TIME }, W, H, d);
  },
  // Chi phí đọc ngay trên ô đích, kể cả khi sương phủ mặt đất.
  moveCostMark(c, P, d) {
    const { x, y } = P.target;
    const cost = P.R.cost.get(y * P.R.w + x);
    const [sx, sy] = screenOfTile(x, y);
    const cx = sx * d, top = (sy - 31) * d, half = 12 * d, h = 21 * d;
    c.save();
    c.fillStyle = '#ffe09b';
    c.beginPath();
    c.moveTo(cx - half, top);
    c.lineTo(cx + half, top);
    c.lineTo(cx + half, top + h);
    c.lineTo(cx + 4 * d, top + h);
    c.lineTo(cx, top + h + 6 * d);
    c.lineTo(cx - 4 * d, top + h);
    c.lineTo(cx - half, top + h);
    c.closePath();
    c.fill();
    c.fillStyle = '#201408';
    c.font = `700 ${14 * d}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(cost), cx, top + h / 2);
    c.restore();
  },
  // Dấu đích luôn hiện. Tên lính chỉ vẽ khi đang nhìn thấy.
  fluteMarks(c, P, d) {
    const S = P.S, [gx, gy] = screenOfTile(...S.flute.post);
    c.save();
    c.lineWidth = 2 * d; c.strokeStyle = '#ffdc74';
    c.beginPath(); c.ellipse(gx*d, gy*d, 16*d, 11*d, 0, 0, 2*Math.PI); c.stroke();
    const age = G.t - G.fluteAt;
    if (S.noise && age < 1.8) {
      const [x, y] = screenOfTile(S.noise.x, S.noise.y);
      c.strokeStyle = '#8fffe0';
      for (let i = 0; i < 3; i++) {
        const t = age - i * .26;
        if (t <= 0 || t >= 1.25) continue;
        c.globalAlpha = 1 - t / 1.25;
        c.beginPath(); c.ellipse(x*d, y*d, t*125*d, t*90*d, 0, 0, 2*Math.PI); c.stroke();
      }
      c.globalAlpha = 1;
    }
    c.font = '600 ' + 12*d + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    this.trialNames(c, S, d);
    c.restore();
  },
  trialNames(c, S, d) {
    for (const u of S.units) {
      if (u.hp <= 0 || !fogShow(u) || Core.isHidden(S, u)) continue;
      const sc = DATA.units.templates[u.tpl].look?.scale || 1;
      const [x, top] = this.headOf(u, 3.1 * sc);
      const label = (u.awake ? '! ' : u.checking ? '? ' : '') + Txt.unit(u.tpl);
      const w = c.measureText(label).width + 12*d, y = top - 20*d;
      c.fillStyle = 'rgba(12,10,18,.88)'; c.fillRect(x-w/2, y-10*d, w, 20*d);
      c.fillStyle = u.side === 'ta' ? '#afffe5' : '#ffae92'; c.fillText(label, x, y);
    }
  },
  // Cắt lần lượt từng vùng HUD (khung, nút) khỏi vùng vẽ.
  clipHud(c, W, H) {
    for (const [x, y, w, h] of this.boxes.concat(this.btns.map(b => [b.x, b.y, b.w, b.h]))) { c.beginPath(); c.rect(0, 0, W, H); c.rect(x, y, w, h); c.clip('evenodd'); }
  },
  // Chưa rời ô (đứng tại chỗ) thì nút quay lại là "Hủy".
  undoLabel(P) { const q = P.undo; return T(q && q.u && q.u.x === q.x && q.u.y === q.y ? 'btn.cancel' : 'btn.undo'); },
  // Nút thêm ở bảng dự báo: Kỹ năng (lên địch đang chạm) · Vật phẩm.
  foeActs(P) { const a = []; if (Play.foeSkills(P)) a.push([T('btn.skills'), 'kn_foe']); if (Play.bagOk(P)) a.push([T('btn.items'), 'vp_foe']); return a; },
  menuActs(P) {
      const acts = (P.undo ? [[this.undoLabel(P), 'hoantac']] : []).concat([[T('btn.wait'), 'cho']]);   // sương: bị chặn / lộ địch mới thì mất Hoàn tác (tuần 8 mục 4)
      if (P.S.trial) {
        const key = Core.trialAction(P);
        if (key) acts.push([T('trial.' + key), 'trial.' + key]);
      }
      if (P.S.flute && Play.canFlute(P)) acts.push([T('flute.play'), 'sao']);
      if (Play.canSkill(P)) acts.push([T('btn.skills'), 'kynang']);
      if (Play.canItem && Play.canItem(P)) acts.push([T('btn.items'), 'vatpham']);   // Vật phẩm (tuần 9 mục 3, thay Đánh)
      if (Play.chestsOf && Play.chestsOf(P).length) acts.push([T('btn.open'), 'moruong']);
      if (Play.towerOf && Play.towerOf(P)) acts.push([T('btn.light'), 'thap']);   // Thắp tháp (tuần 9 mục 2, Linh đứng trên tháp chưa thắp)
      if (Play.rootsOf && Play.rootsOf(P).length) acts.push([T('btn.cut'), 'chatre']);   // Chặt rễ (tuần 10 mục 1, Ch.6)
      if (Play.talksOf && Play.talksOf(P).length) { const o = Play.talksOf(P)[0], r = (P.S.recruit || []).find(q => q.tpl === o.tpl); acts.push([T(r && r.rescue ? 'btn.rescue' : 'btn.talk'), 'noichuyen']); }   // Giải cứu (Ch.7, tuần 10 mục 2)   // chiêu mộ bằng hội thoại (tuần 9, Sư Không)   // mở rương (quân moRuong, móc nối cho Mèo — tuần 8 mục 5)
      if (Play.targets(P).length) acts.push([T('btn.attack'), 'danh']);
      return acts;
  },
  // Bảng thông tin ô / quân (canh đáy tại `bottom`); trả về chiều cao.
  info(c, lines, bx, bottom, bw, fs, pad, d, rsv = 0) {
    const lh = fs * 1.35, width = bw - pad * 1.6;
    const rows = lines.flatMap((line, i) => {
      const wi = width - (i < 2 ? rsv : 0);
      const font = `${i === 0 && !line.segs ? 600 : 400} ${fs}px system-ui, sans-serif`;
      c.font = font;
      if (line.segs && Icons.segsWidth(c, line.segs, fs) <= wi) return [{ font, line, i }];
      const t = line.segs ? line.segs.map(g => g[1]).join(' · ') : typeof line === 'string' ? line : line.t;
      const wrapped = c.measureText(t).width > wi / .85 ? this.wrap(c, t, wi) : [t];
      return wrapped.slice(0, 3).map((text, j) => ({ font, i, wi, col: line.col, text: j === 2 && wrapped.length > 3 ? text + '…' : text, bar: j === wrapped.length - 1 ? line.bar : null }));
    });
    const bh = rows.length * lh + pad * 1.2, by = bottom - bh;
    this.panel(c, bx, by, bw, bh);
    rows.forEach(({font, line, i, text, bar, wi, col}, j) => {
      const tx = bx + pad * .8, ty = by + pad * .6 + j * lh;
      c.font = font;
      if (line) { Icons.segs(c, line.segs, tx, ty, fs, '#e6dccb'); return; }
      c.fillStyle = i === 0 ? '#ffd27a' : '#e6dccb';
      this.fitText(c, text, tx, ty, wi);
      if (bar != null) { const x0 = tx + Math.min(wi, c.measureText(text).width) + pad * .6; const ww = Math.max(0, bx + bw - pad * .8 - (width - wi) - x0); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x0, ty + fs * .3, ww, 7 * d); c.fillStyle = col || '#8fc4ff'; c.fillRect(x0, ty + fs * .3, ww * Math.min(1, bar), 7 * d); }
    });
    return bh;
  },
  // ----- Bảng tự dời (GDD 1.1, tuần 6 mục 3) -----
  // Ngữ cảnh vẽ rỗng: chạy hàm vẽ một lần để biết chiều cao bảng mà không vẽ gì.
  dryCtx() {
    if (!this._dry) {
      const noop = () => {}, real = this.ctx, D = this._dry = { fillRect: noop, strokeRect: noop, fillText: noop, strokeText: noop, font: '',
        measureText: t => { const f = real.font; real.font = D.font; const m = real.measureText(t); real.font = f; return m; } };
    }
    return this._dry;
  },
  // Dải dọc trên màn hình (px thiết bị) của mỗi ô/quân cần nhìn thấy: từ chân (mặt ô) tới trên đầu quân.
  focusOf(list) {
    const out = [];
    for (const p of list) if (p && G.map && Core.inside(G.map, p.x, p.y)) { const [hx, hy] = this.headOf(p), [fx, fy] = this.footOf(p); out.push({ x: (hx + fx) / 2, y0: Math.min(hy, fy), y1: Math.max(hy, fy) }); }
    return out;
  },
  covers(x, y, w, h, F) { return this.overlap(x, y, w, h, F) > 0; },
  // Tổng phần dải quân/ô bị bảng chồng lên (px, có lề 14 px): 0 = không che. Dùng để chọn chỗ che ít nhất khi chỗ nào cũng che.
  overlap(x, y, w, h, F) { const m = 14 * R.dpr; let s = 0; for (const f of F) if (f.x >= x - m && f.x <= x + w + m) s += Math.max(0, Math.min(f.y1, y + h + m) - Math.max(f.y0, y - m)); return s; },
  // Vẽ bảng canh đáy tại `bottom`; nếu che dải F thì dời lên trên (dưới chữ gợi ý, tránh nút ở nửa trên), miễn chỗ mới không che.
  // `key`: nhớ chỗ đã chọn (vd suốt một trận) để bảng không nhảy qua lại giữa chừng.
  place(c, draw, bottom, x, w, list, key) {
    const nb = this.btns.length, F = this.focusOf(list), d = R.dpr;
    const hOf = (xx, ww) => { const v = draw(this.dryCtx(), bottom, xx, ww); this.btns.length = nb; return v; };   // vẽ thử theo bề rộng (chữ xuống dòng khác nhau); không để lại nút
    const h = hOf(x, w);
    // Chỗ thử theo thứ tự: dưới-trái (mặc định) → trên-trái → dưới/trên-phải → (màn ngang) bản hẹp 320 px nằm sát trái cột nút phải.
    let pos = key && this._placed && this._placed.key === key && this._placed.ref === list[0] ? this._placed.pos : null;
    if (!pos) {
      const [, , sr] = R.safe || [0, 0, 0, 0], xr = R.dw - sr - 12 * d - w, cols = [{ x, w }];
      if (xr > x + 24 * d) cols.push({ x: xr, w });
      if (R.dw > R.dh) {   // màn ngang: bên trái cột nút góc trên phải
        let edge = R.dw - sr; for (const b of this.btns) if (b.y < R.dh / 2 && b.x > R.dw / 2) edge = Math.min(edge, b.x);
        const w2 = Math.min(w, 320 * d); if (edge - 8 * d - w2 > x) cols.push({ x: edge - 8 * d - w2, w: w2 });
      }
      const cands = [];
      const add = ({ x: xx, w: ww }) => {
        const h = ww === w ? hOf(x, w) : hOf(xx, ww);
        let lim = this.textTop || 0, bot = bottom;
        for (const b of this.btns) if (b.x < xx + ww && b.x + b.w > xx) { if (b.y < R.dh / 2) lim = Math.max(lim, b.y + b.h + 8 * d); else if (xx !== x) bot = Math.min(bot, b.y - 8 * d); }
        if (bot - h >= lim) cands.push({ x: xx, w: ww, b: bot, h });
        if (lim + h <= bot) cands.push({ x: xx, w: ww, b: lim + h, h });
      };
      cols.forEach(add);
      const clear = p => !this.covers(p.x, p.b - p.h, p.w, p.h, F);
      pos = cands.find(clear);
      if (!pos && R.dw > R.dh && F.length) {
        // Thử hai khoảng cạnh mục tiêu, giữ cỡ chữ và đo lại chiều cao sau xuống dòng.
        const left = Math.min(...F.map(f => f.x)) - 15 * d;
        const right = Math.max(...F.map(f => f.x)) + 15 * d;
        const edge = R.dw - sr - 12 * d;
        for (const [a, b] of [[x, left], [right, edge]]) {
          for (const width of [320, 260, 220]) {
            const ww = Math.min(w, b - a, width * d);
            if (ww >= 200 * d) add({ x: a, w: ww });
          }
        }
        pos = cands.find(clear);
      }
      if (!pos) { pos = { x, w, b: bottom, h }; let best = this.overlap(x, bottom - h, w, h, F);   // chỗ nào cũng che: lấy chỗ che ít nhất (ưu tiên đáy khi bằng nhau)
        for (const p of cands) { const o = this.overlap(p.x, p.b - p.h, p.w, p.h, F); if (o < best) { best = o; pos = p; } } }
      if (key) this._placed = { key, ref: list[0], pos };
    }
    draw(c, pos.b, pos.x, pos.w);
    return pos.b - pos.h;
  },
  // ----- Chương (tuần 5 mục 4) -----
  // Cắt chữ thành dòng vừa bề rộng maxW (theo font đang đặt).
  wrap(c, text, maxW) {
    const out = []; let line = '';
    for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (line && c.measureText(t).width > maxW) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  },
  // Nhãn một dòng: giảm cỡ chữ tới 12 CSS px, rồi rút bằng dấu ba chấm nếu cần.
  fitText(c, text, x, y, width) {
    if (width == null) { c.fillText(text, x, y); return; }
    if (!(width > 0)) return;
    const font = c.font, size = /(\d+(?:\.\d+)?)px/.exec(font);
    let natural = c.measureText(text).width;
    if (natural * .85 > width && size) {
      const px = +size[1], smaller = Math.min(px, Math.max(12 * R.dpr, px * width / natural));
      if (smaller < px) c.font = font.replace(size[0], smaller + 'px');
    }
    natural = c.measureText(text).width;
    if (natural * .85 > width) {
      const letters = Array.from(String(text));
      if (c.measureText('…').width * .85 > width) { if (c.font !== font) c.font = font; return; }
      do { letters.pop(); text = letters.join('').trimEnd() + '…'; }
      while (letters.length && c.measureText(text).width * .85 > width);
    }
    c.fillText(text, x, y, width);
    if (c.font !== font) c.font = font;
  },
  RULE_TEXT: { noSkills: [true, 'rule.noSkills'], noStatus: [true, 'rule.noStatus'], fog: [null, 'rule.fog', 'rule.noFog'], deadZone: [true, 'rule.deadZone'] },
  FOG_TEXT: { nhe: 'rule.fogLight', toi: 'rule.fogDark' },   // rules.fog = 'nhe' / 'toi' (tuần 8 mục 4)
  rulesText(rules) {
    const out = [];
    for (const k in this.RULE_TEXT) { const r = this.RULE_TEXT[k], v = (rules || {})[k]; if (v === true) out.push(T(r[1])); else if (v === false && r[2]) out.push(T(r[2])); else if (k === 'fog' && this.FOG_TEXT[v]) out.push(T(this.FOG_TEXT[v])); }
    return out.join(' · ');
  },
  // Đèn lồng của dân theo loại: "2 soi sương · 1 +Sức" (thứ tự khai báo fx).
  lanternList(S) { const n = {}; for (const l of S.lanterns || []) n[l.fx] = (n[l.fx] | 0) + 1; return Object.keys(S.lanternCfg.fx).filter(k => n[k]).map(k => n[k] + ' ' + T('lantern.fx.' + k)).join(' · '); },
  speaker(who) { return who ? Txt.unit(who) : null; },
  // Hộp hội thoại ở đáy: tên người nói (hoặc lời kể in nghiêng) + câu. Trả về mép trên.
  // CC-7 (UX-14, phần chân dung): chân dung vuông của người nói bên trái hộp thoại. Ưu tiên ảnh Codex vẽ (data/portraits.json, đã cắt mặt;
  // anh mở Q10 cho riêng ảnh chân dung này, 19/12); nhân vật chưa có ảnh dùng ảnh tĩnh dựng từ mô hình 3D (prepPortrait, 79-chuan-bi) cắt nửa trên.
  // Lời kể (who null), mẫu lạ, hộp quá hẹp hoặc không có ảnh nào dựng được → hộp thoại như cũ, chỉ có tên.
  talkPicSize(who, w, d) {
    const has = who && DATA.units.templates[who] && ((DATA.portraits && DATA.portraits.img && DATA.portraits.img[who]) || typeof prepPortrait === 'function');
    return has && w >= 240 * d ? Math.round(64 * d) : 0;
  },
  talkPic(who) {
    const M = this._talkPics || (this._talkPics = new Map());
    if (!M.has(who)) {
      let pic = null; const art = DATA.portraits && DATA.portraits.img && DATA.portraits.img[who];
      try { const src = art || (typeof prepPortrait === 'function' ? prepPortrait(who) : null); if (src) { const img = new Image(); img.src = src; pic = { img, crop: !art }; } } catch (e) { pic = null; }
      M.set(who, pic);
    }
    return M.get(who);
  },
  // Chiều cao hộp thoại của talk() (không vẽ) — để bảng khác chừa chỗ.
  talkH(c, line, W, d, sl, sr, pad) {
    const fs = 16 * d, w = Math.min(W - sl - sr - pad * 2, 460 * d), who = this.speaker(line.who), ps = this.talkPicSize(line.who, w, d), gx = ps ? ps + pad * .75 : 0;
    c.font = `${who ? 400 : 'italic 400'} ${fs}px system-ui, sans-serif`;
    return Math.max(pad * 2 + (who ? fs * 1.5 : 0) + this.wrap(c, line.text, w - pad * 2 - gx).length * fs * 1.4, ps ? pad * 2 + ps : 0);
  },
  talk(c, line, bottom, W, d, sl, sr, pad) {
    const fs = 16 * d, w = Math.min(W - sl - sr - pad * 2, 460 * d), x = (W - w) / 2, who = this.speaker(line.who), ps = this.talkPicSize(line.who, w, d), gx = ps ? ps + pad * .75 : 0;
    c.font = `${who ? 400 : 'italic 400'} ${fs}px system-ui, sans-serif`;
    const L = this.wrap(c, line.text, w - pad * 2 - gx), lh = fs * 1.4, h = Math.max(pad * 2 + (who ? fs * 1.5 : 0) + L.length * lh, ps ? pad * 2 + ps : 0), y = bottom - h;
    this.panel(c, x, y, w, h);
    if (ps) {   // khung chân dung: nền tối + viền màu phe; ảnh hiện khi đã nạp xong
      const px = x + pad, py = y + pad, pic = this.talkPic(line.who), img = pic && pic.img, col = ((DATA.chapters && DATA.chapters.epilogue) || []).includes(line.who) ? '#8fc4ff' : '#d8b878';   // viền: xanh = người trong đội, vàng đồng = người khác
      c.fillStyle = '#21171a'; c.fillRect(px, py, ps, ps);
      if (img && img.complete && img.naturalWidth) {
        if (pic.crop) { const n = img.naturalWidth, q = n * .62; c.drawImage(img, (n - q) / 2, n * .04, q, q, px, py, ps, ps); }   // ảnh 3D: cắt nửa trên (đầu + vai)
        else c.drawImage(img, px, py, ps, ps);   // ảnh vẽ: đã cắt mặt sẵn
      }
      c.strokeStyle = col; c.lineWidth = Math.max(1, 1.5 * d); c.strokeRect(px + .5, py + .5, ps - 1, ps - 1);
    }
    let yy = y + pad, tx = x + pad + gx;
    if (who) { c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = '#8fc4ff'; c.fillText(who, tx, yy); yy += fs * 1.5; }
    c.font = `${who ? 400 : 'italic 400'} ${fs}px system-ui, sans-serif`; c.fillStyle = who ? '#f2e6cc' : 'rgba(230,220,200,.85)';
    L.forEach((l, i) => c.fillText(l, tx, yy + i * lh));
    return y;
  },
  // Màn chương: tên chương, mục tiêu, thua khi, luật, gia nhập; rồi hội thoại mở đầu từng câu (chạm để sang câu sau).
  intro(c, I, W, H, d, sl, sr, sb, pad) {
    const ch = I.ch, S = G.map, g = Txt.goal(S.goal); let fs = 15 * d;
    c.fillStyle = I.talk && !G.promo ? 'rgba(2,3,8,.22)' : 'rgba(2,3,8,.62)'; c.fillRect(0, 0, W, H);   // lúc thoại thì để thấy cảnh
    if (G.promo) { this.promo(c, G.promo, W, H, d, sl, sr, sb, pad, Math.max((R.safe ? R.safe[1] : 0) + 92 * d, H * .14)); return; }   // bảng Thăng class (tuần 8 mục 5) thay nội dung màn chương
    const lines = ch.intro || [], bottom = H - sb - pad;
    if (I.talk && lines.length) {   // đã đóng bảng chương: chỉ còn thoại
      const li = Math.min(I.i, lines.length - 1);
      this.row(c, li >= lines.length - 1 ? [[T('btn.enter'), 'vaotran']] : [[T('btn.skip'), 'vaotran'], [T('btn.next'), 'tiep']], bottom, sl, sr, W, pad, d);
      const ty = this.talk(c, { who: lines[li].who, text: Txt.line(ch.id, 'intro', li) }, bottom - 50 * d - pad * 2, W, d, sl, sr, pad);
      c.font = `400 ${12 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(214,204,184,.85)'; c.textAlign = 'center';
      this.talkTop = (ty - 18 * d) / H;   // mép trên phần thoại (tính theo cả màn): introCamera canh đội ta vào giữa phần còn lại
      c.fillText(T('intro.progress', { i: li + 1, n: lines.length }), W / 2, ty - 18 * d); c.textAlign = 'left';
      return;
    }
    const w = Math.min(W - sl - sr - pad * 2, (W > H ? 640 : 460) * d), x = (W - w) / 2;   // T13-1: ngang rộng hơn → ít dòng hơn
    const rows = [[T('intro.goal'), g.win], [T('intro.lose'), g.lose]], rt = this.rulesText(S.rules);
    if (rt) rows.push([T('intro.rules'), rt, 'rules']);
    if (S.tide) rows.push([T('intro.tide'), T('intro.tideTxt')]);   // thủy triều (tuần 10 mục 3a, Ch.8)
    if (S.lanternCfg) rows.push([T('intro.lanterns'), (S.lanterns || []).length ? T('intro.lanternsN', { n: S.lanterns.length, list: this.lanternList(S) }) : T('intro.lanterns0')]);   // đèn lồng của dân
    if ((ch.join || []).length) rows.push([T('intro.join'), ch.join.map(id => this.speaker(id)).join(T('join.list'))]);
    if (G.campaign) rows.push([T('intro.money'), T('money.n', { n: G.campaign.money | 0 })]);   // quan tiền (tuần 9 mục 3)
    // T13-1: bảng không được tràn xuống hàng nút (Ch.8 có thêm Thủy triều + Đèn lồng): thiếu chỗ thì thu cỡ chữ dần (tối thiểu 13 px).
    const y = W > H ? (R.safe ? R.safe[1] : 0) + pad + (this.short ? 0 : 30 * d) : Math.max((R.safe ? R.safe[1] : 0) + 92 * d, H * .14);   // ngang: nâng bảng (ngay dưới tên màn; màn thấp bỏ tên màn), chừa hàng nút
    const maxH = bottom - pad - 50 * d - 8 * d - y;   // mép trên hàng nút (row) trừ 8 px
    // Màn ngang rất thấp (280 pt) vẫn chưa vừa: tiêu đề nhỏ lại, bỏ dòng Quan tiền (xem lại ở màn Chuẩn bị).
    let wrapped, lh, h, th = 34 * d, tf = 22 * d;
    const fit = () => { for (const f of [15 * d, 14 * d, 13 * d]) {
      fs = f; lh = fs * (f < 15 * d ? 1.3 : 1.4); c.font = `400 ${fs}px system-ui, sans-serif`;
      wrapped = rows.map(([k, v, tag]) => [k, this.wrap(c, v, w - pad * 2 - 84 * d), tag]);
      h = pad * 2 + th + wrapped.reduce((a, [, L]) => a + L.length * lh + 4 * d, 0);
      if (h <= maxH) break;
    } };
    fit();
    if (h > maxH) { th = 25 * d; tf = 17 * d; if (G.campaign) rows.pop(); fit(); }
    this.panel(c, x, y, w, h);
    c.font = `700 ${tf}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; this.fitText(c, Txt.chapter(ch.id), x + pad, y + pad, w - pad * 2);
    let yy = y + pad + th;
    for (const [k, L, tag] of wrapped) {
      c.font = `600 ${Math.max(12 * d, fs * .85)}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.8)'; c.fillText(k, x + pad, yy + 1 * d);
      c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = tag === 'rules' && S.rules.deadZone ? '#ff8f74' : '#f2e6cc';
      L.forEach((l, i) => c.fillText(l, x + pad + 84 * d, yy + i * lh)); yy += L.length * lh + 4 * d;
    }
    const acts = lines.length ? [[T('btn.skip'), 'vaotran'], [T('btn.next'), 'tiep']] : [[T('btn.enter'), 'vaotran']];
    if (G.campaign) acts.unshift([T('prep.title'), 'chuan_bi']);
    const pn = this.promoList().filter(e => e.ok).length; if (pn) acts.unshift([T('btn.promote', { n: pn }), 'thangclass']);
    this.row(c, acts, bottom, sl, sr, W, pad, d);
  },
  // ----- Thăng class ở màn chương (tuần 8 mục 5, GDD 5.3) -----
  promoList() { return G.campaign && G.campaign.party ? Save.promotable(G.campaign, DATA) : []; },
  promoWhy(e) {
    const P = Core.promoData(DATA);
    return e.why === 'lv' ? T('promo.need.lv', { n: P.lv }) : e.why === 'item' ? T('promo.need.item', { item: Txt.item(e.item) })
      : e.why === 'after' ? T('promo.need.after', { ch: Txt.chapter(e.after) }) : e.why === 'story' ? T('promo.need.story') : '';
  },
  // Dòng tóm tắt một nhánh: cộng chỉ số, hạng vũ khí, loại vũ khí mới.
  promoLines(from, to) {
    const K = DATA.classes.classes[to], F = DATA.classes.classes[from] || {}, out = [];
    const g = Object.keys(K.bonus || {}).map(k => Txt.stat(k) + ' +' + K.bonus[k]).join(' · '); if (g) out.push(T('promo.gain', { list: g }));
    const r = Object.keys(K.ranks || {}).map(ty => Txt.wtype(ty) + ' ' + K.ranks[ty]).join(' · '); if (r) out.push(T('promo.ranks', { list: r }));
    const nw = (K.weaponTypes || []).filter(t => !(F.weaponTypes || []).includes(t)).map(Txt.wtype); if (nw.length) out.push(T('promo.weapons', { list: nw.join(', ') }));
    return out;
  },
  // G.promo = { step: 'list' } | { step: 'branch', tpl } | { step: 'confirm', tpl, to }.
  promo(c, Q, W, H, d, sl, sr, sb, pad, y0, side) {   // side: màn ngang ở Nghỉ chân — bảng dồn trái, chừa cột nút Quay lại bên phải
    const fs = 15 * d, w = side ? Math.min(460 * d, W - sl - sr - pad * 3 - 140 * d) : Math.min(W - sl - sr - pad * 2, 460 * d), x = side ? sl + pad : (W - w) / 2, bh = 50 * d, gap = 8 * d, bottom = H - sb - pad, lh = fs * 1.4;
    const L = this.promoList(), e = Q.tpl ? L.find(o => o.tpl === Q.tpl) : null, y = y0;
    // dựng nội dung trước để biết chiều cao: [{ kind:'text'|'btn', ... }]
    const items = [];
    const text = (t, col, f) => { c.font = `${f || 400} ${fs}px system-ui, sans-serif`; for (const l of this.wrap(c, t, w - pad * 2)) items.push({ kind: 'text', t: l, col: col || '#f2e6cc', f }); };
    if (Q.step === 'list' && side && R.cssH < this.SHORT_H) {
      const lowW = W - sl - sr - pad * 2, gap = 6 * d, cols = 3, cw = (lowW - gap * (cols - 1)) / cols;
      const bh = 44 * d, yy = y + 44 * d;
      this.panel(c, sl + pad, y, lowW, 38 * d);
      c.font = `700 ${18 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; c.textBaseline = 'top';
      this.fitText(c, T('promo.title'), sl + pad * 2, y + 8 * d, lowW - pad * 2);
      L.forEach((o, i) => {
        const label = `${Txt.unit(o.tpl)} · ${Txt.cls(o.cls)}`, xx = sl + pad + (i % cols) * (cw + gap);
        const rowY = yy + Math.floor(i / cols) * (bh + gap);
        if (o.ok) this.button(c, label, 'pc:' + o.tpl, xx, rowY, cw, bh, false);
        else {
          c.font = `400 ${12 * d}px system-ui, sans-serif`; c.fillStyle = '#bdb5a5'; c.textBaseline = 'top';
          this.fitText(c, label, xx + 4 * d, rowY + 5 * d, cw - 8 * d);
          this.fitText(c, this.promoWhy(o), xx + 4 * d, rowY + 21 * d, cw - 8 * d);
        }
      });
      return this.row(c, [[T('btn.close'), 'pc_back']], bottom, sl, sr, W, pad, d);
    }
    if (Q.step === 'list') {
      text(T('promo.pick'), 'rgba(200,190,170,.85)');
      for (const o of L) {
        const label = `${Txt.unit(o.tpl)} · ${Txt.cls(o.cls)} · ${T('promo.lv', { lv: o.lv })}`;
        if (o.ok) items.push({ kind: 'btn', t: label, act: 'pc:' + o.tpl }); else text(label + ' — ' + this.promoWhy(o), 'rgba(214,204,184,.8)');
      }
    } else if (Q.step === 'branch' && e) {
      text(T('promo.branch', { who: Txt.unit(e.tpl) }), 'rgba(200,190,170,.85)');
      for (const to of e.to) { items.push({ kind: 'btn', t: Txt.cls(to), act: 'pb:' + to }); for (const l of this.promoLines(e.cls, to)) text(l, 'rgba(230,220,200,.85)'); }
    } else if (Q.step === 'confirm' && e) {
      text(T('promo.confirm', { who: Txt.unit(e.tpl), cls: Txt.cls(Q.to) }), '#ffd27a', 700);
      for (const l of this.promoLines(e.cls, Q.to)) text(l);
      text(T('promo.note'), 'rgba(200,190,170,.85)');
      if (e.item) text(T('promo.uses', { item: Txt.item(e.item), n: G.campaign.convoy.filter(i => i === e.item).length }), 'rgba(200,190,170,.85)');
    }
    const h = pad * 2 + 34 * d + items.reduce((a, it) => a + (it.kind === 'btn' ? bh + gap : lh), 0);
    this.panel(c, x, y, w, h);
    c.font = `700 ${22 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; c.textBaseline = 'top'; this.fitText(c, T('promo.title'), x + pad, y + pad, w - pad * 2);
    let yy = y + pad + 34 * d;
    for (const it of items) {
      if (it.kind === 'btn') { this.button(c, it.t, it.act, x + pad, yy, w - pad * 2, bh, false); yy += bh + gap; continue; }
      c.font = `${it.f || 400} ${fs}px system-ui, sans-serif`; c.fillStyle = it.col; c.textBaseline = 'top'; c.fillText(it.t, x + pad, yy); yy += lh;
    }
    const acts = [[T(Q.step === 'list' ? 'btn.close' : 'btn.back'), 'pc_back']];
    if (Q.step === 'confirm') acts.push([T('btn.promoteDo'), 'pc_ok']);
    this.row(c, acts, bottom, sl, sr, W, pad, d);
  },
  FIN_DELAY: 1.4, FIN_FADE: 1.2,   // T13-13: bảng cuối game hiện sau 1,4 s, mờ dần 1,2 s
  // Kết quả trận: Thắng/Thua, lý do, số lượt, quân ta đã ngã, đã lưu; thắng thì hội thoại kết; rồi nút.
  result(c, O, W, H, d, sl, sr, sb, pad) {
    c.fillStyle = 'rgba(2,3,8,.5)'; c.fillRect(0, 0, W, H);
    // T13-13: thắng hiệp cuối của chiến dịch (không còn chương / hiệp sau) → bảng riêng "Đèn đã sáng": rộng hơn, tiêu đề lớn có đèn lồng + quầng ấm,
    // hiện chậm (FIN_DELAY rồi mờ dần FIN_FADE theo G.t - G.endT, chỉ phần vẽ). Chương khác giữ bảng cũ.
    const fin = !!(O.win && G.campaign && O.saved && O.saved.done && !O.saved.more && !O.saved.round), short = this.short;
    const kF = fin ? smooth(0, 1, clamp(((G.t || 0) - (G.endT || 0) - this.FIN_DELAY) / this.FIN_FADE, 0, 1)) : 1;
    const S = G.map, fs = 15 * d, w = Math.min(W - sl - sr - pad * 2, (fin ? 560 : 460) * d), x = (W - w) / 2;
    const fell = S.units.filter(u => u.side === 'ta' && u.hp <= 0 && !u.escaped);
    const n = O.turns || S.turn, list = fell.map(u => u.dead ? T('result.deadMark', { who: Txt.unit(u) }) : Txt.unit(u)).join(T('join.list'));
    const info = [Txt.outcome(O, S), S.chapter ? T('result.chapterTurns', { ch: Txt.chapter(S.chapter), n }) : T('result.turns', { n }),
      fell.length ? T(fell.some(u => u.dead) ? 'result.fellDead' : 'result.retreated', { list }) : T('result.noneFell')];
    if (!O.win) for (const q of Core.lossProgress(S)) {
      if (q.type === 'reach') {
        if (q.arrived.length) info.push(T('result.arrived', { who: Txt.names(q.arrived) }));
        if (q.missing.length) info.push(T('result.missing', { who: Txt.names(q.missing) }));
      } else if (q.type === 'light') {
        info.push(T('result.towers', { lit: q.lit, target: q.target }));
        if (q.lit < q.target && q.next != null) info.push(T(q.next ? 'result.towerTurns' : 'result.towerReady', { n: q.next }));
      } else if (q.type === 'area') info.push(T('result.areaProgress', { arrived: q.arrived, total: q.total }));
      else if (q.type === 'boss') info.push(T('result.bossAlive', { who: Txt.unit(q.tpl) }));
      else if (q.type === 'rescue') info.push(T('result.notRescued', { who: Txt.unit(q.tpl) }));
    }
    if (O.saved) info.push(this.savedText(O.saved));
    if (O.saved && O.saved.money) info.push(T('result.money', { gain: O.saved.money.gain, total: O.saved.money.total }));   // quan tiền (tuần 9 mục 3)
    c.font = `400 ${fs}px system-ui, sans-serif`;
    let lines = info.flatMap(l => this.wrap(c, l, w - pad * 2));
    const lh = (this.short ? 18 : 22) * d, safeTop = (R.safe ? R.safe[1] : 0) + pad, bottom = H - sb - pad, Q = G.outro, talking = Q && Q.i < Q.lines.length;
    // T13-1: đang thoại kết → bảng nằm gọn giữa thanh trên và hộp thoại (không bị hộp thoại đè); thiếu chỗ thì chỉ giữ các dòng đầu, đủ bảng hiện khi hết thoại.
    let lant = fin && !short, bigL = H > W, head = (lant ? (bigL ? 196 : 140) : fin ? 44 : 40) * d;   // phần tiêu đề của bảng (bảng cuối game: tiêu đề lớn + đèn lồng; thiếu chỗ thì bỏ đèn lồng)
    let lim = H - sb - 66 * d, top = safeTop;
    if (talking) {
      const tb = bottom - 50 * d - pad * 2, tl = { who: Q.lines[Q.i].who, text: Txt.line(Q.ch, Q.kind || 'outro', Q.i) };
      lim = tb - this.talkH(c, tl, W, d, sl, sr, pad) - 8 * d; top = Math.max(safeTop, this.textTop || 0);
      if (lant && lim - top - pad * 2 < head) { lant = false; head = 44 * d; }   // đang thoại mà không đủ chỗ cho đèn lồng + tiêu đề lớn → gọn lại
      const room = Math.floor((lim - top - pad * 2 - head) / lh); if (room < lines.length) lines = lines.slice(0, Math.max(0, room));
    }
    const h = pad * 2 + head + lines.length * lh;
    const y = Math.max(top, Math.min(Math.max(safeTop + 92 * d, H * .16), lim - h));
    if (fin) {   // quầng ánh đèn ấm sau bảng (mờ dần cùng bảng)
      c.save(); c.globalAlpha = kF; const g = c.createRadialGradient(W / 2, y + h * .35, h * .1, W / 2, y + h * .35, Math.max(w, h) * .95);
      g.addColorStop(0, 'rgba(255,176,72,.42)'); g.addColorStop(.5, 'rgba(226,100,44,.16)'); g.addColorStop(1, 'rgba(226,100,44,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
    }
    c.save(); c.globalAlpha = kF;
    if (fin) { if (c === this.ctx) this.box(x, y, w, h); c.fillStyle = 'rgba(34,18,10,.8)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(244,190,92,.8)'; c.lineWidth = Math.max(1.5, 1.5 * R.dpr); c.strokeRect(x + .5, y + .5, w - 1, h - 1); }
    else this.panel(c, x, y, w, h);
    c.textAlign = 'center';
    if (fin) {
      if (lant) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); this.relicLantern(c, W / 2, y + pad + (bigL ? 64 : 44) * d, (bigL ? 30 : 21) * d, G.t || 0); c.restore(); }   // đèn thiêng cổ vật, cắt trong khung bảng
      c.font = `800 ${(lant ? 38 : 32) * d}px Georgia, 'Times New Roman', serif`; c.fillStyle = '#ffd27a'; c.textBaseline = 'top';
      c.save(); c.shadowColor = 'rgba(255,170,60,.7)'; c.shadowBlur = 16 * d; this.fitText(c, T('result.winFinal'), W / 2, y + pad + (lant ? (bigL ? 144 : 96) * d : 0), w - pad * 2); c.restore();
    } else {
      c.font = `800 ${28 * d}px system-ui, sans-serif`; c.fillStyle = O.win ? '#8fc4ff' : '#ff8f74';
      c.fillText(T(O.win ? 'result.win' : 'result.lose'), W / 2, y + pad);
    }
    c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc';
    lines.forEach((l, i) => this.fitText(c, l, W / 2, y + pad + head + i * lh, w - pad * 2)); c.textAlign = 'left'; c.restore();
    if (talking) {
      this.row(c, [[T('btn.skip'), 'boqua_ket'], [T('btn.next'), 'tiep_ket']], bottom, sl, sr, W, pad, d);
      this.talk(c, { who: Q.lines[Q.i].who, text: Txt.line(Q.ch, Q.kind || 'outro', Q.i) }, bottom - 50 * d - pad * 2, W, d, sl, sr, pad);
      return;
    }
    if (S.trial) {
      const acts = [[T('flute.retry'), 'sao_retry']];
      if (S.trial.found && O.win) acts.push([T('trial.book'), 'book_trial']);
      this.row(c, acts, bottom, sl, sr, W, pad, d);
    }
    if (S.flute) this.row(c, [[T('flute.retry'), 'sao_retry']], bottom, sl, sr, W, pad, d);
    if (G.campaign) this.row(c, O.win ? (O.saved && O.saved.round ? [[T('btn.mainMenu'), 'manchinh'], [T('btn.nextRound', { n: O.saved.round }), 'chuongsau']] : G.campaign.done ? [[T('btn.mainMenu'), 'manchinh']] : [[T('btn.mainMenu'), 'manchinh'], [T('btn.nextChapter'), 'chuongsau']]) : [[T('btn.mainMenu'), 'manchinh'], [T('btn.retry'), 'choilai']], bottom, sl, sr, W, pad, d);   // + Sang hiệp N (tuần 10 mục 3b)
  },
  // Gợi ý hướng dẫn của chương (tutorial.hints) theo trạng thái Play, chỉ trong tutorial.turns lượt đầu và khi đang tới lượt ta.
  tutorial() {
    if (G.map.trial) return this.trialHint(G.play);
    if (G.map.flute) {
      const P = G.play, S = P.S;
      if (P.over || P.banner || P.battle || P.anim || S.phase !== 'ta') return null;
      if (Play.canFlute(P)) return T('flute.range', { n: S.flute.cost });
      if (S.noise && S.noise.turn === S.turn) return T('flute.heard');
      const g = S.units.find(u => u.side === 'dich');
      if (g && g.hp > 0 && fogShow(g)) {
        if (g.awake) return T('flute.alarm');
        if (g.checking) return T('flute.check');
      }
      return P.mode === 'cho' && S.units.some(u => u.tpl === 'cuoi' && Play.ready(P, u)) ? T('flute.pick') : null;
    }
    const TU = G.chapter && G.chapter.tutorial, P = G.play; if (!TU || !P || P.over || P.levelUp || P.banner || P.battle || P.anim) return null;
    if (P.S.phase !== 'ta' || P.S.turn > TU.turns || P.pick) return null;
    const k = P.mode === 'cho' ? 'cho' : P.mode === 'chon' ? (P.target ? 'dich' : 'chon') : P.mode === 'menu' ? (Play.targets(P).length ? 'menuDanh' : 'menu') : P.mode === 'muctieu' ? (P.fc ? 'dubao' : 'muctieu') : null;
    if (!k || !(TU.hints || []).includes(k)) return null;
    // Chỉ nêu quân còn lượt (Trấn, Đăng trước), tối đa 2 tên.
    const first = ['tran', 'dang'], rank = u => { const i = first.indexOf(u.tpl); return i < 0 ? first.length : i; };
    const who = P.S.units.filter(u => Play.ready(P, u)).sort((a, b) => rank(a) - rank(b)).slice(0, 2).map(u => Txt.unit(u));
    if (k === 'cho' && !who.length) return null;
    return Txt.hint(G.chapter.id, k, { who: who.join(T('join.or')) });
  },
  // Màn chính (tuần 5): Tiếp tục (nếu có bản lưu) · Chơi mới Casual / Classic. Bản lưu hỏng/khác phiên bản thì báo, không vỡ.
  // Đèn lồng giấy vẽ bằng canvas (logo màn chính, 16/12): thân đỏ, đai vàng, lửa trong chập chờn theo pulse. Không dùng ảnh ngoài.
  lanternGlyph(c, x, y, r, pulse) {
    c.save(); c.translate(x, y);
    c.strokeStyle = '#c9a25a'; c.lineWidth = r * .08; c.beginPath(); c.moveTo(0, -r * 1.35); c.lineTo(0, -r * .95); c.stroke();
    const g = c.createRadialGradient(0, r * .05, r * .1, 0, 0, r * 1.05); g.addColorStop(0, `rgba(255,${(200 + 40 * pulse) | 0},120,1)`); g.addColorStop(.45, '#e2502c'); g.addColorStop(1, '#7a1a12');
    c.shadowColor = `rgba(255,120,40,${(.7 * pulse).toFixed(3)})`; c.shadowBlur = r * 1.2;
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * .78, r * .95, 0, 0, TAU); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#d9a845'; c.fillRect(-r * .5, -r * 1.02, r, r * .16); c.fillRect(-r * .5, r * .86, r, r * .16);
    c.strokeStyle = 'rgba(120,30,20,.6)'; c.lineWidth = r * .05; for (const k of [-.4, 0, .4]) { c.beginPath(); c.ellipse(0, 0, r * .78 * Math.abs(k || .02) + (k ? 0 : 0), r * .93, 0, 0, TAU); c.stroke(); }
    c.strokeStyle = '#d9a845'; c.lineWidth = r * .07; c.beginPath(); c.moveTo(0, r * 1.02); c.lineTo(0, r * 1.4); c.stroke();
    c.restore();
  },
  // Đèn thiêng cổ vật (T13-13, bảng cuối game): đèn lồng sáu cạnh khung vàng, mái cánh sen, lụa đỏ có gân vàng + vân mây, đáy sen ngược, tua + ngọc bích;
  // quầng ánh, hai vòng đứt nét xoay ngược chiều, tám dấu thoi (rune) và đom đóm quay quanh. Vẽ hoàn toàn bằng canvas, không ảnh ngoài, tất định theo t.
  relicLantern(c, x, y, r, t, mini) {
    const pulse = .8 + .2 * Math.sin(t * 2.1), gold = (a, b) => { const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, b); g.addColorStop(.35, a); g.addColorStop(.5, '#fff0b8'); g.addColorStop(.7, a); g.addColorStop(1, b); return g; };
    c.save(); c.translate(x, y);
    if (!mini) {
    const ag = c.createRadialGradient(0, 0, r * .2, 0, 0, r * 3.3); ag.addColorStop(0, `rgba(255,200,100,${(.6 * pulse).toFixed(3)})`); ag.addColorStop(.4, `rgba(255,130,50,${(.2 * pulse).toFixed(3)})`); ag.addColorStop(1, 'rgba(255,110,40,0)');
    c.fillStyle = ag; c.beginPath(); c.arc(0, 0, r * 3.3, 0, TAU); c.fill();
    c.save(); c.rotate(t * .12); c.fillStyle = 'rgba(255,214,140,.1)';   // tia sáng mảnh quay chậm
    for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(-r * .07, -r * 3.1); c.lineTo(r * .07, -r * 3.1); c.fill(); } c.restore();
    c.lineWidth = Math.max(1, r * .04); c.strokeStyle = 'rgba(244,196,98,.5)';   // hai vòng đứt nét xoay ngược chiều
    c.setLineDash([r * .2, r * .32]); c.lineDashOffset = -t * r * .5; c.beginPath(); c.arc(0, 0, r * 2.35, 0, TAU); c.stroke();
    c.setLineDash([r * .08, r * .2]); c.lineDashOffset = t * r * .4; c.beginPath(); c.arc(0, 0, r * 2.75, 0, TAU); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 6; i++) { const al = Math.max(0, Math.sin(t * .8 + i * 1.9)) ** 2, a = i * TAU / 6 + t * .06; if (al < .02) continue;   // nét bùa trên vòng: lúc ẩn lúc hiện
      c.save(); c.rotate(a); c.translate(0, -r * 2.55); c.strokeStyle = `rgba(255,236,170,${(.9 * al).toFixed(3)})`; c.lineWidth = Math.max(1, r * .05); c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, -r * .2); c.lineTo(0, r * .2); c.moveTo(-r * .12, -r * .08); c.lineTo(r * .12, -r * .08); c.moveTo(-r * .1, r * .08); c.lineTo(0, r * .02); c.lineTo(r * .1, r * .08); c.stroke(); c.restore(); }
    c.fillStyle = 'rgba(255,220,140,.75)';   // tám dấu thoi quanh vòng ngoài
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - t * .14, px = Math.cos(a) * r * 2.55, py = Math.sin(a) * r * 2.55; c.save(); c.translate(px, py); c.rotate(a + PI / 2); c.beginPath(); c.moveTo(0, -r * .13); c.lineTo(r * .07, 0); c.lineTo(0, r * .13); c.lineTo(-r * .07, 0); c.closePath(); c.fill(); c.restore(); }
    }
    c.strokeStyle = '#d9a845'; c.lineWidth = r * .06; c.beginPath(); c.moveTo(0, -r * 2.05); c.lineTo(0, -r * 1.3); c.stroke();   // dây treo + núm
    c.fillStyle = gold('#e9b84f', '#8a5a1c'); c.beginPath(); c.arc(0, -r * 2.05, r * .11, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-r * .95, -r * .96); c.quadraticCurveTo(-r * .5, -r * 1.0, -r * .34, -r * 1.34); c.lineTo(r * .34, -r * 1.34); c.quadraticCurveTo(r * .5, -r * 1.0, r * .95, -r * .96); c.lineTo(r * .72, -r * .84); c.lineTo(-r * .72, -r * .84); c.closePath();   // mái cánh sen
    c.fillStyle = gold('#f0c35e', '#8a5a1c'); c.fill(); c.strokeStyle = '#5a3512'; c.lineWidth = r * .04; c.stroke();
    { const rg = c.createRadialGradient(-r * .02, -r * 1.12, r * .01, 0, -r * 1.08, r * .09); rg.addColorStop(0, '#ffd0c0'); rg.addColorStop(.5, '#d62828'); rg.addColorStop(1, '#5a0c10'); c.fillStyle = rg; c.beginPath(); c.arc(0, -r * 1.08, r * .085, 0, TAU); c.fill(); c.strokeStyle = '#5a3512'; c.lineWidth = r * .025; c.stroke(); }   // hồng ngọc trên mái
    c.save(); c.shadowColor = `rgba(255,150,50,${(.8 * pulse).toFixed(3)})`; c.shadowBlur = r * 1.1;   // thân lụa đỏ, lõi lửa sáng
    const bg = c.createRadialGradient(0, 0, r * .05, 0, 0, r * 1.0); bg.addColorStop(0, '#fff1b0'); bg.addColorStop(.3, `rgb(255,${(170 + 40 * pulse) | 0},80)`); bg.addColorStop(.62, '#d6402a'); bg.addColorStop(1, '#6e150f');
    c.fillStyle = bg; c.beginPath(); c.moveTo(-r * .72, -r * .84); c.bezierCurveTo(-r * 1.05, -r * .3, -r * 1.05, r * .3, -r * .72, r * .84); c.lineTo(r * .72, r * .84); c.bezierCurveTo(r * 1.05, r * .3, r * 1.05, -r * .3, r * .72, -r * .84); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = '#e3b552'; c.lineWidth = r * .07;   // gân khung vàng
    for (const k of [-.56, 0, .56]) { c.beginPath(); c.moveTo(k * r * .75, -r * .84); c.quadraticCurveTo(k * r * 1.55, 0, k * r * .75, r * .84); c.stroke(); }
    c.lineWidth = r * .04; c.strokeStyle = 'rgba(255,226,150,.85)';   // vân mây: hai xoáy đối xứng + chấm
    for (const sg of [-1, 1]) { c.beginPath(); c.arc(sg * r * .3, r * .34, r * .13, PI * .1, PI * 1.9); c.stroke(); c.beginPath(); c.arc(sg * r * .3, r * .34, r * .055, 0, TAU); c.stroke(); c.beginPath(); c.arc(sg * r * .3, -r * .38, r * .1, PI * .1, PI * 1.9); c.stroke(); }
    // nét bùa chú: các nét vàng sáng tự vẽ dần lên thân đèn, giữ một lúc rồi mờ đi, mỗi nét lệch pha nhau (chỉ là hình, không phải chữ)
    { const TAL = [[[0, -.62], [0, .62]], [[-.3, -.5], [.3, -.5]], [[-.22, -.2], [0, -.08], [.22, -.2]], [[-.34, .1], [-.1, .02], [.1, .2], [.34, .1]], [[-.18, .5], [-.18, .3], [.18, .3], [.18, .5]], [[0, -.34], [.16, -.3], [.1, -.14]]];
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = Math.max(1, r * .045); c.shadowColor = 'rgba(255,230,150,.9)'; c.shadowBlur = r * .25;
      TAL.forEach((pts, i) => { const cyc = ((t * .16 + i * .17) % 1 + 1) % 1, prog = Math.min(1, cyc / .35), al = cyc < .35 ? 1 : cyc < .65 ? 1 : Math.max(0, 1 - (cyc - .65) / .25); if (al <= 0) return;
        c.strokeStyle = `rgba(255,243,190,${(.85 * al).toFixed(3)})`; let len = 0; const seg = []; for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); len += l; }
        let rem = prog * len; c.beginPath(); c.moveTo(pts[0][0] * r, pts[0][1] * r);
        for (let k = 1; k < pts.length && rem > 0; k++) { const f = Math.min(1, rem / seg[k - 1]); c.lineTo((pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f) * r, (pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f) * r); rem -= seg[k - 1]; }
        c.stroke(); });
      c.restore(); }
    for (const yy of [-.84, .84]) { c.fillStyle = gold('#f0c35e', '#8a5a1c'); c.fillRect(-r * .76, yy * r - r * .06, r * 1.52, r * .12); c.fillStyle = '#fff0b8'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(i * r * .22, yy * r, r * .028, 0, TAU); c.fill(); } }   // đai vàng đóng đinh
    c.beginPath(); c.moveTo(-r * .72, r * .9); c.lineTo(-r * .3, r * 1.18); c.lineTo(r * .3, r * 1.18); c.lineTo(r * .72, r * .9); c.closePath(); c.fillStyle = gold('#e9b84f', '#7a4d16'); c.fill(); c.strokeStyle = '#5a3512'; c.lineWidth = r * .035; c.stroke();   // đáy sen ngược
    c.strokeStyle = 'rgba(90,53,18,.7)'; for (const k of [-.4, -.13, .13, .4]) { c.beginPath(); c.moveTo(k * r * 1.5, r * .92); c.lineTo(k * r * .85, r * 1.16); c.stroke(); }
    const sw = Math.sin(t * 1.5) * r * .09; c.strokeStyle = '#d9a845'; c.lineWidth = r * .05; c.beginPath(); c.moveTo(0, r * 1.18); c.lineTo(0, r * 1.5); c.stroke();
    const jg = c.createRadialGradient(-r * .04, r * 1.56, r * .02, 0, r * 1.62, r * .17); jg.addColorStop(0, '#d6ffe0'); jg.addColorStop(.45, '#3fae78'); jg.addColorStop(1, '#14543a');   // hạt ngọc bích
    c.fillStyle = jg; c.beginPath(); c.arc(0, r * 1.62, r * .15, 0, TAU); c.fill();
    c.strokeStyle = '#c8321f'; c.lineWidth = r * .045; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(0, r * 1.78); c.quadraticCurveTo(i * r * .09 + sw * .5, r * 2.0, i * r * .14 + sw, r * 2.3); c.stroke(); }   // tua đỏ đung đưa
    c.fillStyle = '#e9b84f'; c.fillRect(-r * .1, r * 1.74, r * .2, r * .1);
    for (let i = 0; i < 7; i++) { const a = t * .45 + i * 0.9, rr = r * (1.55 + .5 * Math.sin(t * .8 + i * 1.7)), al = .35 + .65 * Math.abs(Math.sin(t * 2.3 + i * 2.1)); c.fillStyle = `rgba(255,236,160,${al.toFixed(3)})`; c.beginPath(); c.arc(Math.cos(a) * rr * 1.1, Math.sin(a) * rr * .85 - r * .1, r * .045, 0, TAU); c.fill(); }   // đom đóm quay quanh
    c.restore();
  },
  title(c, TI, W, H, d) {
    // 16/12: nền = bàn cờ thật (camera lắc chậm, 90-main) dưới lớp tối có quầng: tối ở mép, sáng dần quanh tên game.
    const vg = c.createRadialGradient(W / 2, H * .3, Math.min(W, H) * .1, W / 2, H * .45, Math.max(W, H) * .75);
    vg.addColorStop(0, 'rgba(10,8,14,.28)'); vg.addColorStop(.55, 'rgba(4,4,10,.55)'); vg.addColorStop(1, 'rgba(1,1,4,.86)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    const low = W > H && H < 340 * d;   // màn ngang rất thấp (844×280): thu gọn tên / nút / khoảng cách để Cài đặt và ghi chú nằm trong khung
    const bw = Math.min(W - 48 * d, 320 * d), bx = (W - bw) / 2, bh = (low ? 44 : 52) * d, gap = (low ? 8 : 12) * d;
    let y = W > H ? Math.max((R.safe ? R.safe[1] : 0) + (low ? 6 : 16) * d, low ? 0 : H * .06) : H * .2;   // màn ngang thấp: bắt đầu cao hơn để ghi chú dưới không tràn
    c.textAlign = 'center'; c.textBaseline = 'top';
    const fsT = (low ? 30 : 40) * d; c.font = `700 ${fsT}px Georgia, 'Times New Roman', serif`;
    const tw = Math.min(c.measureText(T('game.title')).width, W - 24 * d - fsT * 1.4), lx = W / 2 - tw / 2 - fsT * .55, pulse = .75 + .25 * Math.sin((G.t || 0) * 2.1);
    c.save(); c.shadowColor = `rgba(255,170,60,${(.55 * pulse).toFixed(3)})`; c.shadowBlur = 22 * d;   // quầng đèn sau chữ
    c.fillStyle = '#f0bd58'; this.fitText(c, T('game.title'), W / 2 + fsT * .35, y, W - 24 * d - fsT * 1.4); c.restore();
    c.save(); this.relicLantern(c, lx - fsT * .1, y + fsT * .62, fsT * .3, G.t || 0, true); c.restore();   // đèn thiêng nhỏ bên trái tên game (bản mini: không quầng/vòng để khỏi đè chữ)
    y += fsT * 1.08;
    c.font = `italic 400 ${(low ? 12 : 14) * d}px 'Times New Roman', 'Palatino Linotype', Georgia, serif`; c.fillStyle = 'rgba(240,215,170,.78)'; this.fitText(c, T('title.sub'), W / 2, y, W - 24 * d);
    y += (low ? 18 : 30) * d;
    const C = G.campaign, ch = C && Save.chapterOf(C, DATA), info = [];
    if (TI.hasSave && ch) info.push(T('title.saveInfo', { ch: Txt.chapter(ch.id), mode: T(C.mode === 'classic' ? 'mode.classic' : 'mode.casual') }) + (TI.resumed ? T('title.resumed', { n: G.map.turn }) : ''));
    if (TI.done) info.push(TI.more ? T('title.more', { ch: this.moreText(TI.more) }) : T('title.done', { n: TI.lanterns }));   // còn tiếp (tuần 10 mục 1)
    for (const e of TI.codes || []) info.push(T('title.loadFail', { e: T('save.err.' + (e === 'version' ? 'version' : e === 'write' ? 'write' : 'corrupt')) }));
    c.font = `400 ${14 * d}px system-ui, sans-serif`;
    for (const l of info) { c.fillStyle = l[0] === '⚠' ? '#ff8f74' : 'rgba(230,220,200,.9)'; this.fitText(c, l, W / 2, y, W - 24 * d); y += (low ? 20 : 22) * d; }
    c.textAlign = 'left'; y += (low ? 8 : 16) * d;
    const btns = [];
    if (TI.hasSave) btns.push([T('btn.continue'), 'tieptuc', true]);
    for (const [m, label] of [['casual', T('btn.newCasual')], ['classic', T('btn.newClassic')]]) btns.push([TI.confirm === m ? T('btn.confirmWipe') : label, 'moi_' + m, !TI.hasSave && m === 'casual']);
    btns.push([T('training.menu'), 'tap_luyen', false]);
    btns.push([T('title.lore', { n: Save.loreList(TI.C, DATA).length, m: Object.keys(DATA.nghi_chan.cards).length }), 'sotay', false]);
    // T13-23 (UX-07): Ngôn ngữ chuyển vào Cài đặt (phím L vẫn dùng được ở màn chính); màn chính chỉ còn nút chơi + Sổ tay + Cài đặt.
    btns.push([T('btn.settings'), 'caidat', false]);
    const [, , , sb] = R.safe || [0, 0, 0, 0], mh = Math.round(bh * (low ? 1.1 : W > H ? 1.12 : 1.3)), room = H - sb - 40 * d - y;   // mh: nút chính (Tiếp tục / Chơi mới) cao hơn và chữ to hơn
    if (btns.length * (bh + gap) + (mh - bh) > room && W > H) {   // màn ngang thấp: 2 cột (tuần 6 mục 3, nút không ra ngoài vùng an toàn)
      const cw = Math.min((W - (R.safe ? R.safe[0] + R.safe[2] : 0) - 24 * d - gap) / 2, 300 * d), x0 = (W - cw * 2 - gap) / 2;
      if (btns[0][2]) { this.button(c, btns[0][0], btns[0][1], x0, y, cw * 2 + gap, mh, true, 19); y += mh + gap; btns.shift(); }   // nút chính (Tiếp tục / Chơi mới) rộng cả hai cột (T13-23, UX-07)
      btns.forEach(([label, act, main], i) => this.button(c, label, act, x0 + (i % 2) * (cw + gap), y + ((i / 2) | 0) * (bh + gap), cw, bh, main));
      y += Math.ceil(btns.length / 2) * (bh + gap) - gap * .5;
    } else {
      const pair = btns.length * (bh + gap) + (mh - bh) > room - 40 * d ? 2 : 0;   // màn dọc thấp: Sổ tay + Cài đặt chung một hàng
      for (const [label, act, main] of btns.slice(0, btns.length - pair)) { const hh = main ? mh : bh; this.button(c, label, act, bx, y, bw, hh, main, main ? 19 : 16); y += hh + gap; }
      if (pair) { btns.slice(-2).forEach(([label, act, main], i) => this.button(c, label, act, bx + i * (bw + gap) / 2, y, (bw - gap) / 2, bh, main)); y += bh + gap; }
    }
    c.font = `400 ${14 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(232,224,206,.92)'; c.textAlign = 'center';   // T13-23: ghi chú Casual / Classic ≥ 14 px, tương phản cao
    this.wrap(c, T('title.modeNote'), W - 24 * d).forEach((line, i) =>
      this.fitText(c, line, W / 2, y + (4 + 18 * i) * d, W - 24 * d));
    if (TI.a2hs && !TI.book) {   // nhắc cài lên Màn hình chính (C2): một dòng nhỏ + nút ✕ (≥ 44 px chạm); ở đáy, trên vùng an toàn, nhưng không đè lên nút
      const hh = 44 * d, ty = Math.max(y + 22 * d, H - sb - hh - 6 * d), tw = Math.min(W - 24 * d - hh, 420 * d);
      c.font = `400 ${12 * d}px system-ui, sans-serif`; c.fillStyle = '#ffd27a'; c.textAlign = 'center'; c.textBaseline = 'middle';
      this.fitText(c, T('title.a2hs'), (W - hh) / 2, ty + hh / 2, tw);
      this.button(c, '✕', 'tat_a2hs', (W + tw) / 2 - hh / 2 + 4 * d, ty, hh, hh, false); c.textBaseline = 'top';
    }
    c.textAlign = 'left';
  },
  // Một hàng nút canh phải, nằm trên mép `bottom`. Nút cuối là nút chính.
  // Cutscene (58-cut): dải tối trên / dưới như điện ảnh, nút Bỏ qua góc trên phải (trong vùng an toàn), hộp hội thoại ở đáy (who null = lời kể).
  cutHud(c, W, H, d, sl, st, sr, sb, pad) {
    const band = Math.round(H * .07), k = Math.min(1, G.cs.t / .6), cs = G.cs;
    if (cs.moment) {   // khoảnh khắc tháp sáng (tuần 10 mục 4): dải điện ảnh + thẻ tháp sáng + câu thoại; chạm bất cứ đâu để bỏ qua
      c.fillStyle = 'rgba(0,0,0,.85)'; c.fillRect(0, 0, W, band * k); c.fillRect(0, H - band * k, W, band * k);
      this.cutCard(c, G.play.cut || cs.moment, W, H, d, sl, sr);
      const M = cutLine(); if (M) this.talk(c, M, H - Math.max(sb, band) - pad, W, d, sl, sr, pad);
      return;
    }
    c.fillStyle = 'rgba(0,0,0,.85)'; c.fillRect(0, 0, W, band * k); c.fillRect(0, H - band * k, W, band * k);
    const bw = 104 * d, bh = 44 * d; this.button(c, T('btn.skip'), 'bo_cs', W - sr - pad - bw, Math.max(st, band) + pad, bw, bh, false);
    const L = cutLine(); if (L) this.talk(c, L, H - Math.max(sb, band) - pad, W, d, sl, sr, pad);
    const f = Math.max(0, (cs.t - (cs.dur - 1)) / 1); if (f > 0) { c.fillStyle = `rgba(0,0,0,${(f * .6).toFixed(3)})`; c.fillRect(0, 0, W, H); }   // tối dần ở giây cuối
  },
  // Màn Hết chiến dịch (tuần 10 mục 3b-2): số đèn lồng của dân, tổng lượt, quân còn lại (+ người đã mất ở Classic / Vùng Chết), quan tiền; nút Màn chính.
  ending(c, E, W, H, d, sl, sr, sb, pad) {
    c.fillStyle = 'rgba(2,3,8,.62)'; c.fillRect(0, 0, W, H);
    const fs = 16 * d, w = Math.min(W - sl - sr - pad * 2, 460 * d), x = (W - w) / 2;
    const info = [T('end.lanterns', { n: E.lanterns }), T('end.turns', { n: E.turns, k: E.chapters }), T('end.party', { a: E.alive, b: E.total })];
    if (E.lost.length) info.push(T('end.lost', { list: E.lost.map(t => Txt.unit(t)).join(T('join.list')) }));
    info.push(T('end.money', { n: E.money }));
    c.font = `400 ${fs}px system-ui, sans-serif`; const rows = []; for (const l of info) for (const q of this.wrap(c, l, w - pad * 2)) rows.push(q);
    const lh = fs * 1.5, h = pad * 3 + 40 * d + rows.length * lh + fs * 1.6, y = Math.max((R.safe ? R.safe[1] : 0) + 60 * d, (H - h) * .38);
    this.panel(c, x, y, w, h);
    c.textAlign = 'center'; c.textBaseline = 'top';
    c.font = `800 ${28 * d}px system-ui, sans-serif`; c.fillStyle = '#ffd27a'; this.fitText(c, T('end.title'), W / 2, y + pad, w - pad * 2);
    c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc';
    rows.forEach((l, i) => this.fitText(c, l, W / 2, y + pad + 40 * d + i * lh, w - pad * 2));
    c.font = `italic 400 ${fs * .9}px system-ui, sans-serif`; c.fillStyle = 'rgba(230,220,200,.8)'; this.fitText(c, T('end.thanks'), W / 2, y + pad * 2 + 40 * d + rows.length * lh, w - pad * 2);
    c.textAlign = 'left';
    const by = H - sb - pad - 50 * d - pad;   // mép trên hàng nút
    if (E.cards && E.cards.length) this.endCard(c, E, x, y + h + pad, w, by - pad, d, pad);   // CC-4 (D2): thẻ "sau đêm ấy…"
    this.row(c, [[T('btn.mainMenu'), 'manchinh']], H - sb - pad, sl, sr, W, pad, d);
  },
  // Thẻ kết từng người (CC-4, D2): một thẻ mỗi lần, ◀ ▶ đổi thẻ. Người đã ngã → câu tưởng niệm (end.mem). Không đủ chỗ thì bỏ (màn quá thấp).
  endCard(c, E, x, top, w, bottom, d, pad) {
    const n = E.cards.length, k = Math.max(0, Math.min(n - 1, E.card | 0)), q = E.cards[k], fs = 15 * d, lh = fs * 1.45, bw = 48 * d;
    const name = Txt.unit(q.tpl), text = q.dead ? T('end.mem', { name }) : T('end.card.' + q.tpl);
    c.font = `400 ${fs}px system-ui, sans-serif`; const rows = this.wrap(c, text, w - pad * 2);
    const h = pad * 2 + 22 * d + rows.length * lh + 8 * d + bw;
    if (top + h > bottom) return;
    const y = top; this.panel(c, x, y, w, h);
    c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `600 ${13 * d}px system-ui, sans-serif`; c.fillStyle = q.dead ? 'rgba(200,190,175,.85)' : '#ffd27a';
    this.fitText(c, T('end.cards', { k: k + 1, n }) + ' · ' + name, x + pad, y + pad, w - pad * 2);
    c.font = q.dead ? `italic 400 ${fs}px system-ui, sans-serif` : `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc';
    rows.forEach((l, i) => this.fitText(c, l, x + pad, y + pad + 22 * d + i * lh, w - pad * 2));
    const yb = y + h - pad - bw;
    if (n > 1) {
      this.button(c, '◀', 'ket_truoc', x + pad, yb, bw, bw, false); this.btns.at(-1).label = T('end.cardPrev');
      this.button(c, '▶', 'ket_sau', x + w - pad - bw, yb, bw, bw, false); this.btns.at(-1).label = T('end.cardNext');
    }
  },
  row(c, acts, bottom, sl, sr, W, pad, d) {
    const n = acts.length, bh = 50 * d, bw = Math.min(140 * d, (W - sl - sr - pad * (n + 1)) / n), y = bottom - pad - bh;
    acts.forEach(([label, act], i) => this.button(c, label, act, W - sr - pad - (n - i) * bw - (n - 1 - i) * pad, y, bw, bh, i === n - 1));
  },
  // Hành động chính luôn ở hàng dưới. Hàng thừa dùng ô đủ rộng cho cả biểu tượng và chữ.
  actionDock(c, acts, bottom, sl, sr, W, pad, d) {
    const w = Math.min(W - sl - sr - pad * 2, 460 * d), x = sl + (W - sl - sr - w) / 2;
    const gap = 8 * d, bh = 48 * d, cols = Math.max(1, Math.min(4, Math.floor((w + gap) / (106 * d))));
    const rows = Math.ceil(acts.length / cols), top = bottom - rows * (bh + gap) + gap;
    const perRow = Math.floor(acts.length / rows), extra = acts.length % rows;
    const emphasis = ['xacnhan', 'hetluot', 'danh', 'thap', 'noichuyen', 'chatre', 'moruong', 'cho'];
    const primary = emphasis.find(key => acts.some(a => a[1] === key));
    let index = 0;
    for (let row = 0; row < rows; row++) {
      const n = perRow + (row >= rows - extra ? 1 : 0), bw = (w - (n - 1) * gap) / n;
      for (let col = 0; col < n; col++) {
        const [label, act] = acts[index++];
        this.button(c, label, act, x + col * (bw + gap), top + row * (bh + gap), bw, bh, act === primary);
      }
    }
    return top - 8 * d;
  },
  // Thanh đổi vũ khí trên bảng dự báo: [◀]  Lửa đèn · 1/2  [▶]. Trả về mép trên mới.
  weaponBar(c, P, x, bottom, w, d) {
    const h = 46 * d, y = bottom - h - 6 * d, bw = 56 * d, i = P.wpns.indexOf(P.wpn) + 1;
    this.panel(c, x, y, w, h);
    this.button(c, '◀', 'vukhitruoc', x, y, bw, h, false); this.btns.at(-1).label = T('hud.weaponPrev');
    this.button(c, '▶', 'vukhisau', x + w - bw, y, bw, h, false); this.btns.at(-1).label = T('hud.weaponNext');
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f2e6cc'; c.font = `600 ${15 * d}px system-ui, sans-serif`;
    const wl = `${Txt.weapon(P.wpn)} · ${i}/${P.wpns.length}`, wk = P.wpn && 'wtype.' + P.wpn.type, is = 20 * d, room = w - bw * 2 - 12 * d;
    if (Icons.has(wk) && c.measureText(wl).width + is + 6 * d <= room) { const x0 = x + w / 2 - (c.measureText(wl).width + is + 6 * d) / 2;   // icon loại vũ khí (tuần 7 mục 6)
      Icons.draw(c, wk, x0, y + (h - is) / 2, is, '#f2e6cc'); c.textAlign = 'left'; c.fillText(wl, x0 + is + 6 * d, y + h / 2 + d); }
    else this.fitText(c, wl, x + w / 2, y + h / 2 + d, room);
    c.textAlign = 'left'; c.textBaseline = 'top';
    return y;
  },
  // Bảng dự báo dọc kiểu FE: cột trái = bên đánh (ta), giữa = tên dòng, cột phải = bên bị đánh. Canh đáy tại `bottom`; trả về chiều cao.
  // bv (khi phát lại): HP lấy theo HP đang hiện, có thanh máu tụt dần. wa: vũ khí bên đánh đang xem (mặc định món đang cầm).
  forecast(c, a, b, fc, x, bottom, w, d, bv, wa) {
    const wA = wa || a.weapon, wB = b.weapon;
    const A = fc.attacker, D = fc.defender, fs = 15 * d,
      lh = fs * (this.short && !bv ? 1.2 : 1.55), pad = (this.short ? 6 : 10) * d;
    const COL = { ta: '#8fc4ff', dich: '#ff8f74', npc: '#9fd98a' }, EFF = '#ffb347', DIM = 'rgba(200,190,170,.75)';
    const dash = '–', can = [A.canAttack, D.canCounter], noCounter = !bv && A.canAttack && !D.canCounter;
    const hasUses = A.uses !== null || D.uses !== null;
    const effLine = (s, u) => s.effective.map(id => { const r = DATA.weapons.effectiveness[id] || {}, p = [];
      if (r.hit) p.push(T('fc.effHit', { n: r.hit })); if (r.mtMult) p.push(T('fc.effMt', { n: r.mtMult })); if (r.dmgMult) p.push(T('fc.effDmg', { n: r.dmgMult }));
      return '▲ ' + Txt.eff(id) + ' ' + p.join(' '); }).join(' · ');
    const effs = [effLine(A), effLine(D)];
    const rows = [
      [T('stat.hp'), null],
      [T('fc.dmg'), s => s.dmg + ((s === A ? A.strikes : D.strikes) > 1 ? ' ×2' : ''), true],
      [T('fc.hit'), s => s.hit + '%', true],
      [T('fc.crit'), s => s.crit + '%'],
    ];
    if (hasUses) rows.push([T('fc.uses'), s => s.uses === null ? dash : s.uses + '/' + (s === A ? wA : wB).maxUses]);
    // Hiệu ứng khi trúng của vũ khí (vd Sáo trúc −2 Thủ): ghi cạnh dòng khắc chế (chạy thật từ tuần 8 mục 1).
    const onHit = (w, s) => w && w.onHit && s ? T('fc.onHit', { fx: w.onHit.map(e => this.fxText(e)).join(', ') }) : '';
    [[wA, A.canAttack], [wB, D.canCounter]].forEach(([w, ok], i) => { const o = onHit(w, ok); if (o) effs[i] = effs[i] ? effs[i] + ' · ' + o : o; });
    // Kỹ năng sát thương (Hỏa, tuần 8 mục 2): ghi hiệu ứng khi trúng (Bỏng) + đốt ô (chỉ khi ô đích cháy được) dưới tên bên dùng.
    if (wa && wa.skill && DATA.skills.skills[wa.skill]) {
      const E = DATA.skills.skills[wa.skill].effects, hitFx = E.filter(e => e.type === 'status' && e.if && e.if.onHit).map(e => this.fxText(e));
      const parts = (hitFx.length ? [T('fc.onHit', { fx: hitFx.join(', ') })] : []).concat(wa.sfc && wa.sfc.ignite ? [T('fx.ignite', { t: wa.sfc.ignite.turns })] : [])
        .concat(wa.sfc && wa.sfc.chain ? [T('fc.onHit', { fx: T('fx.chainN', { n: wa.sfc.chain.length }) })] : [])
        .concat(wa.sfc && wa.sfc.wall ? [this.fxText(DATA.skills.skills[wa.sfc.skill].effects.find(e => e.type === 'wall'), wa.sfc)] : [])   // Đá Lở: lấp ô sau lưng (tuần 10 mục 1)
        .concat(wa.sfc && wa.sfc.burnRoot ? [T('fx.burnRoot')] : []);   // Sét Ướt: trúng thì sét lan tới N địch (tuần 9 mục 4)
      if (parts.length) effs[0] = (effs[0] ? effs[0] + ' · ' : '') + parts.join(' · ');
    }
    // Khiên của mỗi bên (tuần 8): ghi dưới tên bên đang có khiên.
    [[D.absorb, 0], [A.absorb, 1]].forEach(([n, i]) => { if (n) { const o = T('fx.shield', { n }); effs[i] = effs[i] ? effs[i] + ' · ' + o : o; } });
    // Cơ chế quái (tuần 8 mục 3): tiếp sức (Hùm tinh) và Ma da trúng thì kéo xuống nước (Core.pullPreview, chỉ khi kéo được thật).
    const S0 = G.map, add = (i, o) => { effs[i] = effs[i] ? effs[i] + ' · ' + o : o; };
    [[a, 0, A.canAttack, b], [b, 1, D.canCounter, a]].forEach(([u, i, ok, o]) => {
      if (u.aura) add(i, T('fx.aura', { list: this.auraList(u) }));
      if (S0 && ok && !bv && Core.traitOf(u, 'keo_nuoc') && Core.pullPreview(S0, u, o, DATA)) add(i, T('fx.pull'));
    });
    const effH = effs.some(e => e) ? fs * 1.25 : 0;
    // Hàng icon trạng thái dưới tên (tuần 8 mục 1): trái = bên đánh, phải = bên bị đánh.
    const stA = Play.statusesOf(a), stB = Play.statusesOf(b), stH = stA.length || stB.length ? fs * 1.15 : 0;
    // T13-20 (UX-04): máu TRƯỚC → SAU nếu mọi đòn đều trúng (không tính chí mạng) + nhãn Hạ gục / Có thể ngã. Trận đang phát giữ cách cũ (máu thật + thanh).
    const oc = bv ? null : this.fcOutcome(a, b, fc), tags = oc ? this.fcTags(a, b, oc) : [null, null], tagH = tags[0] || tags[1] ? fs * 1.05 : 0, noteH = oc ? fs * 1.05 : 0;
    const h = pad * 2 + fs * 1.3 + fs * 1.15 + stH + effH + rows.length * lh + tagH + noteH + (noCounter ? fs * 1.35 : 0) + (bv ? fs * .9 : 0), y = bottom - h;
    this.panel(c, x, y, w, h);
    c.fillStyle = '#151c21'; c.fillRect(x + d, y + d, w - 2 * d, h - 2 * d);
    const cl = x + w * .2, cm = x + w * .5, cr = x + w * .8, sideOf = u => COL[u.side] || '#fff';
    // Tên + vũ khí
    c.textBaseline = 'top';
    let yy = y + pad;
    c.font = `700 ${fs * 1.05}px system-ui, sans-serif`;
    c.fillStyle = sideOf(a); c.textAlign = 'left'; this.fitText(c, Txt.unit(a), x + pad, yy, w / 2 - pad * 1.6);
    c.fillStyle = sideOf(b); c.textAlign = 'right'; this.fitText(c, Txt.unit(b), x + w - pad, yy, w / 2 - pad * 1.6);
    yy += fs * 1.3; c.font = `400 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = DIM;
    // Icon loại vũ khí trước tên (tuần 7 mục 6); kỹ năng (wa.skill) không có loại vũ khí → chỉ chữ.
    const wi = (wp, sk) => !sk && wp && wp.type && Icons.has('wtype.' + wp.type) ? 'wtype.' + wp.type : null, isz = Math.round(fs * .85 * 1.15), ig = fs * .3;
    const iA = wi(wA, bv && bv.skill || (wa && wa.skill)), iB = wi(wB);
    c.textAlign = 'left'; if (iA) Icons.draw(c, iA, x + pad, yy - fs * .04, isz, DIM);
    this.fitText(c, bv && bv.skill ? Txt.skill(bv.skill) : wA ? Txt.weapon(wA) : dash, x + pad + (iA ? isz + ig : 0), yy, w / 2 - pad - (iA ? isz + ig : 0));
    c.textAlign = 'right'; const tB = wB ? Txt.weapon(wB) : dash; this.fitText(c, tB, x + w - pad, yy, w / 2 - pad - (iB ? isz + ig : 0));
    if (iB) Icons.draw(c, iB, x + w - pad - Math.min(c.measureText(tB).width, w / 2 - pad - isz - ig) - ig - isz, yy - fs * .04, isz, DIM);
    yy += fs * 1.15;
    if (stH) { this.statusRow(c, stA, x + pad, yy, fs, 'left', w / 2 - pad); this.statusRow(c, stB, x + w - pad, yy, fs, 'right', w / 2 - pad); yy += stH; }
    if (effH) {
      c.font = `600 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = EFF;
      c.textAlign = 'left'; this.fitText(c, effs[0], x + pad, yy, w / 2 - 2 * pad);
      c.textAlign = 'right'; this.fitText(c, effs[1], x + w - pad, yy, w / 2 - 2 * pad); yy += effH;
    }
    // Vạch ngăn
    c.fillStyle = 'rgba(232,176,74,.3)'; c.fillRect(x + pad, yy - fs * .15, w - pad * 2, Math.max(1, d));
    c.textAlign = 'center';
    for (const [i, [label, val, effCol]] of rows.entries()) {
      if (i % 2 === 0) { c.fillStyle = '#ffffff0b'; c.fillRect(x + pad * .5, yy, w - pad, lh); }
      const ty = yy + (lh - fs * 1.1) / 2;
      c.font = `400 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = DIM; c.fillText(!val && oc ? label + '*' : label, cm, ty + fs * .12);
      [[A, a, cl, 0], [D, b, cr, 1]].forEach(([sd, u, cx, i]) => {
        let txt, red = false;
        if (!val) {
          const hp = bv ? bv.hp[u.uid] : u.hp;
          if (oc) { const af = i ? oc.b : oc.a; txt = hp + ' → ' + af; red = af <= 0; }
          else txt = hp + '/' + u.stats.hp;
          if (bv) this.hpBar(c, cx - w * .14, ty + fs * 1.18, w * .28, 4 * d, hp / u.stats.hp, sideOf(u));
        }
        else txt = can[i] ? String(val(sd)) : dash;
        c.font = `700 ${fs * 1.1}px system-ui, sans-serif`;
        c.fillStyle = red ? '#ff7a66' : effCol && can[i] && sd.effective.length ? EFF : '#f2e6cc';
        if (oc && !val) this.fitText(c, txt, cx, ty, w * .36); else c.fillText(txt, cx, ty);
        if (!val && tags[i]) { c.font = `700 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = tags[i].col; this.fitText(c, tags[i].text, cx, ty + fs * 1.2, w * .36); }
      });
      yy += lh + (!val && tagH ? tagH : 0);
    }
    if (oc) { c.font = `400 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = DIM; c.textAlign = 'center'; this.fitText(c, T('fc.hpAll'), cm, yy + 2 * d, w - pad * 2); yy += noteH; }   // chú thích dấu *: máu tính khi mọi đòn đều trúng
    if (noCounter) {
      c.fillStyle = '#9bd5bf'; c.font = `600 ${fs * .85}px system-ui, sans-serif`;
      c.textAlign = 'center'; this.fitText(c, T('fc.noCounter'), cm, yy + 4 * d, w - pad * 2);
    }
    if (bv) {   // trạng thái đòn đang phát
      const cur = bv.cur, ko = bv.ko; let msg = '';
      if (ko) { const u = ko.uid === a.uid ? a : b; msg = T(ko.result === 'dead' ? 'battle.dead' : 'battle.retreat', { who: Txt.unit(u) }); }
      else if (cur) { const u = cur.s.from === a.uid ? a : b; msg = bv.skill ? T('battle.skill', { who: Txt.unit(u), skill: Txt.skill(bv.skill) }) : T(cur.s.who === 'D' ? 'battle.counter' : 'battle.attack', { who: Txt.unit(u) }) + (cur.i >= 2 ? T('battle.double') : ''); }
      if (!cur && bv.exp && bv.exp.length) msg = (msg ? msg + ' · ' : '') + bv.exp.map(e => T('battle.exp', { who: Txt.unit(e), n: e.gained })).join(' · ');
      c.font = `400 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = DIM; c.fillText(msg, cm, yy);
    }
    c.textAlign = 'left';
    return h;
  },
  // Bảng "Lên cấp" (tuần 5): mỗi đơn vị một khối — Lv cũ → mới, lưới chỉ số với +1 tô vàng; tăng hạng vũ khí một dòng. Chạm để đóng.
  levelUp(c, L, W, H, d) {
    const fs = 15 * d, pad = 12 * d, lh = fs * 1.45;
    const keys = Core.STAT_KEYS, rows = Math.ceil(keys.length / 2);
    let h = pad * 2 + fs * .9;
    for (const it of L.list) h += it.kind === 'lv' ? fs * 1.6 + rows * lh + pad * .4 + (it.learned ? lh : 0) : lh;
    const w = Math.min(W - 24 * d, 360 * d), x = (W - w) / 2, y = Math.max(12 * d, (H - h) / 2);
    this.btns.push({ x: 0, y: 0, w: W, h: H, act: 'lencap' });   // chạm bất kỳ đâu để đóng
    c.fillStyle = 'rgba(4,5,9,.55)'; c.fillRect(0, 0, W, H);   // làm tối nền cho dễ đọc
    this.panel(c, x, y, w, h); c.fillStyle = 'rgba(8,10,16,.6)'; c.fillRect(x, y, w, h);
    c.textBaseline = 'top'; let yy = y + pad;
    for (const it of L.list) {
      if (it.kind === 'rank') {
        c.font = `600 ${fs}px system-ui, sans-serif`; c.fillStyle = '#ffd27a'; c.textAlign = 'left';
        c.fillText(T('level.rank', { who: Txt.unit(it), type: Txt.wtype(it.type), a: it.from, b: it.to }), x + pad, yy); yy += lh; continue;
      }
      c.font = `700 ${fs * 1.15}px system-ui, sans-serif`; c.fillStyle = '#8fc4ff'; c.textAlign = 'left'; c.fillText(Txt.unit(it), x + pad, yy);
      c.fillStyle = '#ffd27a'; c.textAlign = 'right'; c.fillText(T('level.up', { a: it.from, b: it.to }), x + w - pad, yy);
      yy += fs * 1.6;
      keys.forEach((k, i) => {
        const col = i < rows ? 0 : 1, row = i % rows, cx = x + pad + col * (w - pad * 2) / 2, cw = (w - pad * 2) / 2 - pad, ty = yy + row * lh, g = it.gains[k] || 0;
        c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.85)'; c.textAlign = 'left'; c.fillText(Txt.stat(k), cx, ty);
        c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = g ? '#ffd04a' : '#f2e6cc'; c.textAlign = 'right';
        c.fillText(String(it.stats[k]) + (g ? `  +${g}` : '     '), cx + cw, ty);
      });
      yy += rows * lh + pad * .4;
      if (it.learned) {
        c.fillStyle = '#ffd27a'; c.textAlign = 'left';
        this.fitText(c, T('tree.new', { skills: it.learned.map(Txt.skill).join(', ') }), x + pad, yy, w - pad * 2);
        yy += lh;
      }
    }
    c.font = `400 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = 'rgba(214,204,184,.85)'; c.textAlign = 'center';
    c.fillText(T('hint.tapContinue'), x + w / 2, yy); c.textAlign = 'left';
  },
  // ----- T13-20 (UX-01 / UX-04 / UX-16): thanh máu trên đầu quân, máu trước → sau trong bảng dự báo, cảnh báo cuối lượt -----
  // Chỉ ĐỌC logic (Core.forecast / Core.threatTiles / Core.terrainOf); không đổi luật, không gọi RNG.
  HP_COL: { ta: '#8fc4ff', dich: '#ff8f74', npc: '#9fd98a' },
  // Thông tin một thanh máu: k = HP / tối đa (0..1), màu + dấu hình theo phe (ta ◆ · địch ▲ · NPC ●) — không chỉ phân biệt bằng màu.
  hpInfo(u, hp) {
    const mx = Math.max(1, (u.stats && u.stats.hp) || 1), h = hp != null ? hp : u.hp;
    return { hp: h, mx, k: Math.max(0, Math.min(1, h / mx)), col: this.HP_COL[u.side] || '#e8e0cc', shape: u.side === 'ta' ? 'diamond' : u.side === 'dich' ? 'tri' : 'dot' };
  },
  // Quân nào có thanh máu: còn sống (hoặc đang trong trận đang phát), nằm trên bàn, đang hiện (sương / lặn nước), cùng điều kiện icon trạng thái.
  hpList(P, bv) {
    const S = P.S, out = [];
    for (const u of S.units) {
      const inB = !!bv && (u === bv.a || u === bv.d);
      if (!(u.hp > 0 || inB) || (u.retreated && !inB) || (u.dead && !inB) || !Core.inside(S, u.x, u.y) || !this.shown(u) || (Core.isHidden && Core.isHidden(S, u))) continue;
      out.push({ u, info: this.hpInfo(u, bv && bv.hp && bv.hp[u.uid] != null ? bv.hp[u.uid] : null) });
    }
    return out;
  },
  hpMarks(c, P, d) {
    const bv = Anim.battle(P);
    for (const { u, info } of this.hpList(P, bv)) {
      const sc = ((DATA.units.templates[u.tpl] || {}).look || {}).scale || 1, w = Math.round(26 * d * Math.min(1.5, Math.max(1, sc))), h = Math.round(5 * d), [hx, hy] = this.headOf(u);
      const x = Math.round(hx - w / 2 + 5 * d), y = Math.round(hy - h / 2), g = Math.max(1, Math.round(d)), mx = x - 7 * d, my = y + h / 2, r = 4 * d;
      c.fillStyle = 'rgba(0,0,0,.78)'; c.fillRect(x - g, y - g, w + 2 * g, h + 2 * g);
      c.fillStyle = 'rgba(60,60,64,.9)'; c.fillRect(x, y, w, h);
      c.fillStyle = info.col; c.fillRect(x, y, Math.round(w * info.k), h);
      // dấu hình theo phe: viền tối rồi nền màu phe
      for (const [rr, col] of [[r + g, 'rgba(0,0,0,.78)'], [r, info.col]]) {
        c.beginPath();
        if (info.shape === 'diamond') { c.moveTo(mx, my - rr); c.lineTo(mx + rr, my); c.lineTo(mx, my + rr); c.lineTo(mx - rr, my); }
        else if (info.shape === 'tri') { c.moveTo(mx, my - rr); c.lineTo(mx + rr, my + rr * .8); c.lineTo(mx - rr, my + rr * .8); }
        else c.arc(mx, my, rr * .9, 0, Math.PI * 2);
        c.closePath(); c.fillStyle = col; c.fill();
      }
    }
  },
  // Máu hai bên sau đòn NẾU MỌI ĐÒN ĐỀU TRÚNG (không tính chí mạng): thứ tự như Combat.fight — đánh, phản, đánh đôi, phản đôi; ai về 0 thì dừng.
  // Khiên hút tổng cộng (A.absorb = khiên của bên bị đánh); quân "không chết" (lan_lui.khongChet) giữ lại 1 HP.
  // aSure / bSure: bên đó ngã mà mọi đòn đánh vào nó đều 100% trúng → "chắc hạ".
  fcOutcome(a, b, fc, hpA, hpB) {
    const A = fc.attacker, D = fc.defender, hp = { a: hpA != null ? hpA : a.hp, b: hpB != null ? hpB : b.hp }, sh = { a: D.absorb | 0, b: A.absorb | 0 };
    const out = { a: hp.a, b: hp.b, aFall: false, bFall: false, aSure: false, bSure: false };
    if (!A.canAttack) return out;
    const keep = u => (u.traits || []).some(t => t.type === 'lan_lui' && t.khongChet), sure = { a: true, b: true }, unit = { a, b };
    const seq = [['a', A, 'b']];
    if (D.canCounter) seq.push(['b', D, 'a']);
    if (A.strikes > 1) seq.push(['a', A, 'b']);
    if (D.canCounter && D.strikes > 1) seq.push(['b', D, 'a']);
    for (const [, s, tg] of seq) {
      let dmg = s.dmg | 0; const ab = Math.min(sh[tg], dmg); sh[tg] -= ab; dmg -= ab;
      if (s.hit < 100) sure[tg] = false;
      if (dmg >= hp[tg] && keep(unit[tg])) dmg = Math.max(0, hp[tg] - 1);
      hp[tg] = Math.max(0, hp[tg] - dmg);
      if (hp[tg] <= 0) { out[tg + 'Fall'] = true; out[tg + 'Sure'] = sure[tg]; break; }
    }
    out.a = hp.a; out.b = hp.b; return out;
  },
  // Nhãn dưới ô HP: "Hạ gục" (địch / NPC, chắc hạ) · "Có thể ngã" (quân ta có thể về 0). [bên đánh, bên bị đánh]; null = không nhãn.
  fcTags(a, b, oc) {
    const tag = (u, fall, sure) => !fall ? null : u.side === 'ta' ? { text: T('fc.mayFall'), col: '#ff8f74' } : sure ? { text: T('fc.kill'), col: '#ffd27a' } : null;
    return [tag(a, oc.aFall, oc.aSure), tag(b, oc.bFall, oc.bSure)];
  },
  // Cảnh báo cuối lượt: Đăng / Linh (isLord) đang đứng ô mà các địch ĐANG HIỆN có thể hạ ở lượt địch.
  // Ca xấu: mọi địch với tới ô đó (Core.threatTiles — cùng nguồn với nút ⚠) cùng trúng hết, tính cả đánh đôi, trừ Khiên. Không lộ địch trong sương.
  // Trả [{ u, hp, dmg, foes }]; nhớ theo vị trí / máu quân để không tính lại mỗi khung.
  endRisk(P) {
    const S = P && P.S;
    if (!S || S.phase !== 'ta' || P.over || !Core.threatTiles || !Core.isLord) return [];
    const lords = S.units.filter(u => u.side === 'ta' && u.hp > 0 && !u.retreated && !u.dead && Core.isLord(u) && Core.inside(S, u.x, u.y));
    if (!lords.length) return [];
    const foes = S.units.filter(o => o.side === 'dich' && o.hp > 0 && !o.retreated && !o.dead && this.shown(o) && !(Core.isHidden && Core.isHidden(S, o)) && !(Core.retreating && Core.retreating(S, o)) && !Core.statusFx(o).noAct);
    const key = [S.turn, ...lords.map(u => [u.uid, u.x, u.y, u.hp, (u.statuses || []).length]), '|', ...foes.map(o => [o.uid, o.x, o.y, o.hp, o.weapon && o.weapon.id])].join(',');
    if (this._risk && this._risk.key === key) return this._risk.list;
    const list = [];
    for (const u of lords) {
      const idx = u.y * S.w + u.x, dh = Core.heightAt ? Core.heightAt(S, u.x, u.y) : 0, dT = Core.terrainOf ? Core.terrainOf(S, u.x, u.y, P.data) : null;
      let total = 0, n = 0;
      for (const o of foes) {
        if (!Core.threatTiles(S, o, P.data).includes(idx)) continue;
        let best = 0;
        for (let dist = 1; dist <= 3; dist++) {   // tầm đánh khả dĩ: lấy khoảng cách gây nhiều sát thương nhất
          const s = Core.forecast(o, u, { distance: dist, noCounter: true, defTerrain: dT, atkH: dh, defH: dh }).attacker;
          if (s.canAttack) best = Math.max(best, (s.dmg | 0) * s.strikes);
        }
        if (best > 0) { total += best; n++; }
      }
      if (n && total >= u.hp + Core.statusFx(u).shield) list.push({ u, hp: u.hp, dmg: total, foes: n });
    }
    this._risk = { key, list }; return list;
  },
  // Cảnh báo có hiệu lực? Tắt trong Cài đặt thì không. Công cụ / bot (#ch= #manual #nghi) mặc định không có hộp (tránh kẹt bot); #canhbao=1 ép bật để kiểm.
  guardOn() {
    if (G._warnPref === undefined) { G._warnPref = 1; try { if (!HASH.manual && localStorage.getItem('vandang.warnEnd') === '0') G.warnEndOn = false; } catch (e) {} }
    return G.warnEndOn !== false && (!(HASH.ch || HASH.manual || HASH.nghi) || HASH.canhbao === '1');
  },
  // Mỗi khung: có ca xấu thì giữ lượt (P.holdTurn) để "tự hết lượt" không bỏ qua cảnh báo — nút Hết lượt hiện, bấm ra hộp xác nhận; hết ca xấu thì trả theo Cài đặt.
  endGuardSync(P) {
    if (G.endWarn && (P.S.phase !== 'ta' || P.over)) G.endWarn = null;
    if (P.S.phase !== 'ta' || P.over) return;
    const want = !G.autoEndOn || (this.guardOn() && this.endRisk(P).length > 0);
    if (P.holdTurn !== want) P.holdTurn = want;
  },
  // Nút Hết lượt đi qua đây (bọc hudAction, cuối file): có ca xấu → mở hộp; "Vẫn hết lượt" mới thật sự hết lượt. Hộp mở thì mọi nút khác không tác dụng.
  actGuard(base, act) {
    const P = G.play;
    if (act === 'canhbao' && G.settings) { G.warnEndOn = G.warnEndOn === false; if (!HASH.manual) try { localStorage.setItem('vandang.warnEnd', G.warnEndOn ? '1' : '0'); } catch (e) {} G.last = act; return true; }
    if (G.endWarn) {
      G.last = act;
      if (act === 'hetluot_van') { G.endWarn = null; return base('hetluot'); }
      if (act === 'hetluot_quay') { G.endWarn = null; return true; }
      return false;
    }
    if (act === 'hetluot' && P && P.S && !G.settings && !G.cs && !G.title && this.guardOn() && P.S.phase === 'ta' && !Play.busy(P) && ['cho', 'chon', 'menu'].includes(P.mode)) {
      const r = this.endRisk(P);
      if (r.length) { G.endWarn = { names: r.map(o => Txt.unit(o.u)).join(' · '), uids: r.map(o => o.u.uid) }; G.last = act; return true; }
    }
    return base(act);
  },
  // Hộp xác nhận cuối lượt: "<Linh> có thể ngã lượt sau" · Quay lại / Vẫn hết lượt. Modal (xoá nút cũ, nút phủ kín cuối cùng nuốt chạm).
  endWarnBox(c, ew, W, H, d, sl, sr, sb, pad) {
    this.btns = []; this.boxes = [];
    c.fillStyle = 'rgba(4,5,9,.6)'; c.fillRect(0, 0, W, H);
    const fs = 15 * d, bh = 48 * d, gap = 10 * d, pw = Math.min(W - sl - sr - pad * 2, 380 * d);
    c.font = `500 ${fs}px system-ui, sans-serif`;
    const lines = this.wrap(c, T('warn.endFall', { who: ew.names }), pw - pad * 2), lh = fs * 1.35, ph = pad * 2 + fs * 1.4 + lines.length * lh + pad * .6 + bh;
    const x = sl + (W - sl - sr - pw) / 2, y = Math.max(8 * d, (H - sb - ph) / 2);
    this.panel(c, x, y, pw, ph); c.fillStyle = 'rgba(8,10,16,.92)'; c.fillRect(x + d, y + d, pw - 2 * d, ph - 2 * d);
    c.textBaseline = 'top'; c.textAlign = 'center';
    c.font = `700 ${fs * 1.1}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; c.fillText(T('warn.endTitle'), x + pw / 2, y + pad);
    c.font = `500 ${fs}px system-ui, sans-serif`; c.fillStyle = '#ff9a80'; let yy = y + pad + fs * 1.4;
    for (const l of lines) { c.fillText(l, x + pw / 2, yy); yy += lh; }
    const bw = (pw - pad * 2 - gap) / 2, by = y + ph - pad - bh;
    this.button(c, T('btn.back'), 'hetluot_quay', x + pad, by, bw, bh, true);
    this.button(c, T('warn.endAnyway'), 'hetluot_van', x + pad + bw + gap, by, bw, bh, false);
    this.btns.push({ x: 0, y: 0, w: W, h: H, act: 'canhbao_nen' }); c.textAlign = 'left';
  },
  hpBar(c, x, y, w, h, k, col) {
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x, y, w, h);
    c.fillStyle = col; c.fillRect(x, y, w * Math.max(0, Math.min(1, k)), h);
  },
  // Số sát thương / "Trượt" / "Chí mạng!" bay lên trên đầu quân bị đánh.
  popups(c, bv, d) {
    for (const p of bv.pops) {
      const u = p.uid === bv.a.uid ? bv.a : bv.d, [sx, hy] = this.headOf(u), sy = hy - 18 * d, a = 1 - p.age * p.age, rise = p.age * 34 * d;   // số bắt đầu cao hơn đầu quân để không che chỗ trúng (GDD 12, tuần 6 mục 3)
      if (!p.hit) {
        c.globalAlpha = a; c.font = `700 ${18 * d}px system-ui, sans-serif`; c.textAlign = 'center'; c.lineWidth = 4 * d; c.strokeStyle = 'rgba(0,0,0,.85)';
        const miss = T('battle.miss'); c.strokeText(miss, sx, sy - rise); c.fillStyle = '#cfd6e6'; c.fillText(miss, sx, sy - rise); c.globalAlpha = 1; c.textAlign = 'left'; continue;
      }
      const sc = Math.round((p.crit ? 4 : 3) * d * (1 + .35 * Math.max(0, 1 - p.age * 5)));
      PX.text(c, String(p.damage), sx, sy - rise, sc, p.crit ? '#ffd04a' : '#fff4e0', { align: 'c', outline: '#1a0a06', shadow: 'rgba(0,0,0,.6)', alpha: a });
      const extra = p.crit ? T('battle.crit') : p.broke ? T('battle.broke') : '';
      if (extra) {
        c.globalAlpha = a; c.font = `800 ${15 * d}px system-ui, sans-serif`; c.textAlign = 'center'; c.lineWidth = 4 * d; c.strokeStyle = 'rgba(0,0,0,.85)';
        c.strokeText(extra, sx, sy - rise - 14 * d); c.fillStyle = p.crit ? '#ff7a3a' : '#e0e0e0'; c.fillText(extra, sx, sy - rise - 14 * d); c.globalAlpha = 1; c.textAlign = 'left';
      }
    }
  },
  // Chữ đi kèm hiệu ứng kỹ năng (tuần 7 mục 2). Số liệu từ Timeline (Anim.cast / Anim.battleSkill); chữ lấy từ i18n
  // (trạng thái / buff / debuff chạy thật từ tuần 8 mục 1; đẩy, đốt, Soi, hành động thêm từ tuần 8 mục 2). Nốt nhạc vẽ bằng đường (không phụ thuộc phông có ký tự ♪).
  skillText(c, P, d) {
    const cv = Anim.cast(P), bs = Anim.battleSkill(P);
    // Nhãn nổi trên đầu quân: icon trạng thái/hiệu ứng (tuần 7 mục 6, viền tối) + chữ.
    const tag = (u, text, col, k, dy = 0, ic) => {
      if (!(k > .02)) return; const [sx, hy] = this.headOf(u), y = hy - (16 + dy) * d - (1 - Math.min(1, k * 1.4)) * 10 * d;
      c.globalAlpha = Math.min(1, k); c.font = `800 ${14 * d}px system-ui, sans-serif`; c.lineWidth = 4 * d; c.strokeStyle = 'rgba(0,0,0,.85)';
      const is = 18 * d, has = ic && Icons.has(ic), tw = c.measureText(text).width, x0 = sx - (tw + (has ? is + 4 * d : 0)) / 2;
      c.textAlign = 'left'; c.textBaseline = 'middle';
      const ym = Math.max(y + 7 * d, (this.textTop || 0) + 11 * d); if (has) Icons.drawOutlined(c, ic, x0, ym - is / 2, is, col);   // T13-1: không đè thanh trên
      const tx = x0 + (has ? is + 4 * d : 0); c.strokeText(text, tx, ym); c.fillStyle = col; c.fillText(text, tx, ym); c.globalAlpha = 1; c.textBaseline = 'top';
    };
    if (bs && bs.burn > 0) tag(bs.d, T('status.bong'), '#8fc8ff', bs.burn, 30, 'status.bong');
    if (!cv) return;
    const eff = type => ((P.cast && P.cast.effects) || []).find(e => e.type === type && !e.skipped), f = cv.fade;
    const arc = (p, a, b, lift) => { const A = this.headOf(a), B = this.headOf(b); return [A[0] + (B[0] - A[0]) * p, A[1] + (B[1] - A[1]) * p - Math.sin(p * Math.PI) * lift * d]; };
    if (cv.skill === 'tran' && cv.tg) tag(cv.tg, T('status.choang'), '#ffe07a', cv.stun * f, 0, 'status.choang');
    else if (cv.skill === 'ho' && cv.tg) { const e = eff('shield'); if (e) tag(cv.tg, '+' + e.amount, '#bfe0ff', cv.shield * f, 0, 'shield'); }
    else if (cv.skill === 'hat_xam' && cv.u && cv.tg) {
      for (let i = 0; i < 4; i++) {
        const p = Math.max(0, Math.min(1, cv.notes * 1.5 - i * .17)); if (p <= 0 || p >= 1) continue;
        const [x, y] = arc(p, cv.u, cv.tg, 46), s = (9 + 2 * (i % 2)) * d, wob = Math.sin(cv.t * 9 + i) * 3 * d;
        c.globalAlpha = Math.min(1, (1 - p) * 4) * f; c.fillStyle = '#ffd86a'; c.strokeStyle = '#ffd86a'; c.lineWidth = 2 * d;
        c.beginPath(); c.ellipse(x + wob, y, s * .42, s * .3, -.4, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(x + wob + s * .38, y); c.lineTo(x + wob + s * .38, y - s * 1.3); c.lineTo(x + wob + s * .9, y - s * .95); c.stroke();
        c.globalAlpha = 1;
      }
    } else if (cv.skill === 'noi_phet' && cv.u && cv.tg) {
      const W = ['?!', '…', '?'];
      for (let i = 0; i < 3; i++) {
        const p = Math.max(0, Math.min(1, cv.words * 1.25 - i * .12)); if (p <= 0 || p >= 1) continue;
        const [x, y] = arc(p, cv.u, cv.tg, 30 + i * 8);
        c.globalAlpha = Math.min(1, (1 - p) * 5); c.font = `900 ${(15 + i * 2) * d}px system-ui, sans-serif`; c.textAlign = 'center'; c.lineWidth = 4 * d; c.strokeStyle = 'rgba(20,0,30,.85)';
        c.strokeText(W[i], x, y - i * 6 * d); c.fillStyle = '#e2b4ff'; c.fillText(W[i], x, y - i * 6 * d); c.globalAlpha = 1; c.textAlign = 'left';
      }
      const e = eff('debuff'); if (e) tag(cv.tg, `${e.amount} ${T('stat.' + e.stat)}`, '#e2b4ff', cv.daze * f, 0, Icons.fx(e));
    } else if (cv.skill === 've_khich') {
      const e = eff('buff'); if (e) for (const o of skillAllies(P.S, cv)) tag(o, `+${e.amount} ${T('stat.' + e.stat)}`, '#ffb070', cv.up * f, cv.up * 10, Icons.fx(e));
    }
  },
  _v: null,
  // Toạ độ màn hình (px thiết bị) trên đầu quân u.
  // ----- Trạng thái (tuần 8 mục 1) -----
  stDef(id) { return (DATA.status && DATA.status.statuses[id]) || {}; },
  // Một hàng icon trạng thái + số lượt còn (vd [Bỏng]3), canh trái/phải tại x; hết chỗ thì dừng.
  statusRow(c, list, x, y, fs, align, maxW) {
    const s = Math.round(fs * .95), gap = fs * .35; c.font = `700 ${fs * .75}px system-ui, sans-serif`; c.textBaseline = 'top';
    const items = list.map(st => { const n = String(st.turns); return { st, n, w: s + c.measureText(n).width + 2 }; });
    let used = 0; const fit = items.filter(it => (used += it.w + gap) <= maxW + gap);
    // T13-3: không đủ chỗ cho cả hàng → bớt một icon để ghi "+N" (đủ danh sách ở bảng Chi tiết)
    const tag = n => '+' + n, tagW = n => c.measureText(tag(n)).width + 2;
    while (fit.length && fit.length < items.length && fit.reduce((a, it) => a + it.w + gap, 0) + tagW(items.length - fit.length) > maxW) fit.pop();
    const more = items.length - fit.length;
    let xx = align === 'right' ? x - fit.reduce((a, it) => a + it.w + gap, -gap) - (more ? tagW(more) + gap : 0) : x;
    for (const it of fit) { const D = this.stDef(it.st.id), col = D.color || '#f2e6cc';
      Icons.draw(c, D.icon, xx, y, s, col); c.fillStyle = col; c.textAlign = 'left'; c.fillText(it.n, xx + s + 1, y + s * .25); xx += it.w + gap; }
    if (more) { c.fillStyle = '#f2e6cc'; c.textAlign = 'left'; c.fillText(tag(more), xx, y + s * .25); }
    c.textAlign = 'left';
  },
  // Icon trạng thái nhỏ trên đầu mọi quân đang mang trạng thái (luật "sống": thấy được mà không cần mở bảng).
  // T13-3: tối đa STATUS_MAX icon + "+N" (Ch.8 từng rối); quân đang chọn / đang giao tranh hiện đủ (statusFocus). Đủ danh sách ở bảng thông tin (75-hud-gon).
  STATUS_MAX: 2,
  statusFocus(P) {
    const ids = new Set(), add = u => { if (u && u.uid != null) ids.add(u.uid); };
    add(P.unit); add(P.foe); add(P.sAim); add(P.iAim);
    if (P.battle) { add(P.battle.a); add(P.battle.d); }
    if (P.cast) { add(P.cast.u); add(P.cast.tg); }
    const sel = G.sel && Core.unitAt && Core.unitAt(P.S, G.sel.x, G.sel.y); add(sel);
    return ids;
  },
  // Icon trên đầu một quân: { list, more } — list ≤ STATUS_MAX trừ khi quân đang được chú ý (full).
  statusShown(u, full) {
    const all = u.statuses || [], n = full ? all.length : Math.min(all.length, this.STATUS_MAX);
    return { list: all.slice(0, n), more: all.length - n };
  },
  statusMarks(c, P, d) {
    const S = P.S, s = Math.round(13 * d), gap = 2 * d, F = this.statusFocus(P);
    c.font = `800 ${12 * d}px system-ui, sans-serif`;
    for (const u of S.units) {
      if (u.hp <= 0 || !u.statuses || !u.statuses.length || !Core.inside(S, u.x, u.y) || !this.shown(u)) continue;
      const { list: L, more } = this.statusShown(u, F.has(u.uid)), tag = more ? '+' + more : '', tw = tag ? c.measureText(tag).width + gap : 0;
      const [hx, hy] = this.headOf(u), w = L.length * (s + gap) - gap + tw, x0 = hx - w / 2, y = hy - s - 2 * d;
      L.forEach((st, i) => { const D = this.stDef(st.id); Icons.drawOutlined(c, D.icon, x0 + i * (s + gap), y, s, D.color || '#f2e6cc'); });
      if (tag) {
        const tx = x0 + L.length * (s + gap); c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 3.5 * d; c.strokeStyle = 'rgba(0,0,0,.85)';
        c.strokeText(tag, tx, y + s / 2); c.fillStyle = '#f2e6cc'; c.fillText(tag, tx, y + s / 2); c.textBaseline = 'top';
      }
    }
  },
  // Đạo tặc đang mang đồ (tuần 8 mục 5): icon rương nhỏ trên đầu (bên phải hàng icon trạng thái) → biết phải chặn ai.
  lootMarks(c, P, d) {
    const S = P.S, s = Math.round(15 * d);
    for (const u of S.units) {
      const loot = u.loot && u.loot.length, items = u.items && u.items.length;   // + địch mang vật phẩm sẽ rơi (tuần 9 mục 3): rương xanh
      if (u.hp <= 0 || !(loot || items) || u.side === 'ta' || !Core.inside(S, u.x, u.y) || !this.shown(u)) continue;
      const [hx, hy] = this.headOf(u), sh = this.statusShown(u, this.statusFocus(P).has(u.uid)), n = sh.list.length + (sh.more ? 1.4 : 0), x = hx + (n ? n * 7.5 * d + 4 * d : -s / 2);   // T13-3: theo số icon đang hiện
      Icons.drawOutlined(c, 'map.chest', x, hy - s - 18 * d, s, loot ? '#ffd86a' : '#9fe08a');
    }
  },
  // Tiếp sức (tuần 8 mục 3): "+4 Sức +4 Tốc".
  auraList(u) { const st = (u.aura && u.aura.stats) || {}; return Object.keys(st).map(k => (st[k] > 0 ? '+' : '') + st[k] + ' ' + Txt.stat(k)).join(' '); },
  // Số tiếp sức trên đầu quân được tiếp sức (Hùm tinh): icon mũi tên + "+N" (N = mức cộng lớn nhất), trên hàng icon trạng thái.
  auraMarks(c, P, d) {
    const S = P.S, s = Math.round(15 * d);
    for (const u of S.units) {
      if (u.hp <= 0 || !u.aura || !Core.inside(S, u.x, u.y) || !this.shown(u)) continue;
      const sc = ((DATA.units.templates[u.tpl] || {}).look || {}).scale || 1, [hx, hy] = this.headOf(u, 1.4 * sc), n = Math.max(...Object.values(u.aura.stats)), txt = '+' + n; let y = hy - s;   // ngay trên đầu quân (thấp hơn hàng icon trạng thái)
      const bar = this.headOf(u)[1]; if (y + s > bar - 4 * d && y < bar + 8 * d) y = bar + 8 * d;   // T13-20: quái to — số tiếp sức không đè thanh máu, dời xuống dưới thanh
      c.font = `900 ${14 * d}px system-ui, sans-serif`; const tw = c.measureText(txt).width, x0 = hx - (s + 3 * d + tw) / 2;
      Icons.drawOutlined(c, 'buff', x0, y, s, '#ffb070');
      c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 4 * d; c.strokeStyle = 'rgba(0,0,0,.85)';
      c.strokeText(txt, x0 + s + 3 * d, y + s / 2); c.fillStyle = '#ffb070'; c.fillText(txt, x0 + s + 3 * d, y + s / 2); c.textBaseline = 'top';
    }
  },
  // Nhãn nổi khi gắn / hết / Bỏng trừ máu / mất lượt (P.sfx của Play, mỗi sự kiện sống Play.SFX_TIME giây).
  statusFx(c, P, d) {
    const per = {}, TT = Play.SFX_TIME || 1.4; this._lab = [];   // ô nhãn đã đặt trong khung này (labelSlot)
    for (const e of P.sfx || []) {
      const u = P.S.units.find(o => o.uid === e.uid); if (!u || !Core.inside(P.S, u.x, u.y) || !this.shown(u)) continue;
      const QK = { pull: 'status.pull', dive: 'status.dive', surface: 'status.surface', ambush: 'status.ambush', spot: 'status.spot',   // cơ chế quái (tuần 8 mục 3): bị kéo, lặn, nổi lên; sương (mục 4): bị chặn, lộ địch
        open: 'status.open', escape: 'status.escape', loot: 'status.loot', reinforce: 'status.reinforce', rblock: 'status.rblock', recruit: 'status.recruit', rescue: 'status.rescue',
        thap: 'status.thap', thapBreak: 'status.thapBreak', thapLit: 'status.thapLit', promote: 'status.promoteStory',
        tidePush: 'status.tidePush', bridgeDown: 'status.bridgeDown', surge: 'status.surge', douse: 'status.douse', retreat: 'status.retreat', retreatDeep: 'status.retreatDeep', cut: 'status.cut', rise: 'status.rise', item: 'status.item', heal: 'status.heal', torch: 'status.torch', drop: 'status.drop', chain: 'status.chain', chainMiss: 'status.chainMiss' };   // Sét Ướt lan (tuần 9 mục 4)   // vật phẩm (tuần 9 mục 3)   // Thắp tháp + thăng theo cốt truyện (tuần 9 mục 2)   // + chiêu mộ (tuần 9)   // đạo tặc, viện binh (mục 5)
      const QC = { tidePush: '#7fc8ff', bridgeDown: '#7fc8ff', surge: '#7fc8ff', douse: '#5fd8f0', retreat: '#7fc8ff', retreatDeep: '#7fc8ff', cut: '#b8e08a', rise: '#c8b0ff', chain: '#9fd8ff', chainMiss: 'rgba(220,210,190,.9)', drop: '#9fe08a', item: '#ffd27a', heal: '#9fe08a', torch: '#ffb070', ambush: '#ffcf6a', spot: '#ffcf6a', open: '#ffd86a', escape: '#ff8f74', loot: '#9fe08a', reinforce: '#d79bff', rblock: '#9fe08a', recruit: '#8fc4ff', thap: '#ffd27a', thapBreak: '#ff8f74', thapLit: '#ffe08a', promote: '#ffe08a' };
      if (QK[e.kind]) { this.floatLabel(c, u, T(QK[e.kind], { item: e.item ? Txt.item(e.item) : '', n: e.amount, m: e.need, cls: e.cls ? Txt.cls(e.cls) : '' }), QC[e.kind] || '#7fc8ff', e.t / TT, per[e.uid] = (per[e.uid] || 0) + 1, d); continue; }
      const k = per[e.uid] = (per[e.uid] || 0) + 1, D = this.stDef(e.id), name = e.kind === 'bump' || e.kind === 'again' ? '' : Txt.status(e.id);
      // tuần 8 mục 2: 'bump' = va khi bị đẩy vào vật cản, 'again' = Hát Xẩm cho hành động thêm
      const text = e.kind === 'bump' ? T('status.bump', { n: e.amount }) : e.kind === 'again' ? T('status.again') : e.kind === 'off' ? T('status.off', { name }) : e.kind === 'dot' ? T('status.dot', { name, n: e.amount }) : e.kind === 'skip' ? T('status.skip') : e.kind === 'blocked' ? T('status.blocked') : name;
      const col = e.kind === 'bump' ? '#ff9a7a' : e.kind === 'again' ? '#ffd86a' : e.kind === 'off' || e.kind === 'blocked' ? 'rgba(220,210,190,.9)' : e.kind === 'dot' ? '#ff7a3a' : D.color || '#f2e6cc';
      const p = e.t / TT, a = p < .15 ? p / .15 : 1 - Math.max(0, (p - .6) / .4), [sx, hy] = this.headOf(u); let y = hy - (30 + 18 * (k - 1)) * d - p * 22 * d;
      c.globalAlpha = Math.max(0, Math.min(1, a)); c.font = `800 ${13 * d}px system-ui, sans-serif`; c.lineWidth = 4 * d; c.strokeStyle = 'rgba(0,0,0,.85)';
      const is = 16 * d, has = D.icon && Icons.has(D.icon) && e.kind !== 'skip', tw = c.measureText(text).width, x0 = sx - (tw + (has ? is + 4 * d : 0)) / 2;
      y = this.labelSlot(x0, y, tw + (has ? is + 4 * d : 0), 17 * d);
      c.textAlign = 'left'; c.textBaseline = 'middle';
      if (has) { if (e.kind === 'off') c.globalAlpha *= .6; Icons.drawOutlined(c, D.icon, x0, y - is / 2, is, col); c.globalAlpha = Math.max(0, Math.min(1, a)); }
      const tx = x0 + (has ? is + 4 * d : 0); c.strokeText(text, tx, y); c.fillStyle = col; c.fillText(text, tx, y);
      c.globalAlpha = 1; c.textBaseline = 'top';
    }
  },
  // Thanh tiến độ tháp (T13-5): tháp chưa sáng, đang thắp dở → need ô nhỏ trên đỉnh tháp, prog ô vàng. Vừa bị Sóng dập lửa (P.sfx kind 'douse'
  // ở ô tháp) → ô vừa mất chớp lam rồi tắt dần trong SFX_TIME. Chỉ đọc S.towers / P.sfx.
  towerBars(c, P, d) {
    const S = P.S, TT = Play.SFX_TIME || 1.4, v = this._v || (this._v = new THREE.Vector3());
    for (const tw of S.towers) {
      if (tw.lit) continue;
      const hit = (P.sfx || []).filter(e => e.kind === 'douse' && e.x === tw.x && e.y === tw.y), lost = hit.length ? Math.max(...hit.map(e => 1 - e.t / TT)) : 0;
      if (!(tw.prog > 0) && !lost) continue;
      const w = tileWorld(S, tw.x, tw.y); v.set(w.x, standY(S, tw.x, tw.y) + 3.9, w.z).project(R.cam);
      const cx = (v.x + 1) / 2 * R.dw, cy = (1 - v.y) / 2 * R.dh, n = tw.need | 0, s = 9 * d, g = 3 * d, bw = n * s + (n - 1) * g, x0 = cx - bw / 2;
      c.fillStyle = 'rgba(10,8,4,.78)'; c.fillRect(x0 - 3 * d, cy - 3 * d, bw + 6 * d, s + 6 * d);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (s + g), on = i < (tw.prog | 0);
        c.fillStyle = on ? '#ffd27a' : 'rgba(120,110,90,.45)'; c.fillRect(x, cy, s, s);
        if (lost > 0 && i === (tw.prog | 0)) {   // ô vừa bị dập (amount 1)
          c.globalAlpha = lost; c.fillStyle = '#5fd8f0'; c.fillRect(x - d, cy - d, s + 2 * d, s + 2 * d); c.globalAlpha = 1; }
      }
    }
  },
  // (16/12) Chấm xanh trên đầu đã bỏ: quân còn việc (Play.dots) giờ sáng ô dưới chân (actTiles, 55-units). workDots giữ lại không gọi.
  // Dấu đỏ mục tiêu (Play.markFoes): vòng đỏ + ngắm bốn mũi, thở nhẹ.
  foeMarks(c, P, d) {
    const list = Play.markFoes(P); if (!list.length) return;
    const k = 1 + .08 * Math.sin(G.t * 5), r = 9 * d * k;
    for (const o of list) {
      if (!this.shown(o)) continue;
      const sc = ((DATA.units.templates[o.tpl] || {}).look || {}).scale || 1, [x, y] = this.headOf(o, 2.1 * sc);
      c.lineCap = 'round';
      for (const [col, w] of [['rgba(30,0,0,.85)', 5 * d], ['#ff4a3a', 2.4 * d]]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
        c.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + dx * r * .55, y + dy * r * .55); c.lineTo(x + dx * r * 1.45, y + dy * r * 1.45); } c.stroke();
      }
      c.beginPath(); c.arc(x, y, 2.2 * d, 0, 7); c.fillStyle = '#ff4a3a'; c.fill();
    }
  },
  workDots(c, P, d) {
    if (P.S.phase !== 'ta' || P.over || P.mode === 'may' || Play.busy(P) && !P.anim) return;
    const list = Play.dots(P); if (!list.length) return;
    const blink = Play.allMoved(P), a = blink ? .35 + .65 * Math.abs(Math.sin(G.t * 4)) : 1, r = 4.2 * d;   // nhỏ, nằm trên đỉnh đầu — không che mặt
    for (const u of list) {
      if (u.hp <= 0 || !Core.inside(P.S, u.x, u.y) || !this.shown(u) || (P.anim && P.anim.u === u)) continue;
      const sc = ((DATA.units.templates[u.tpl] || {}).look || {}).scale || 1, [x, y0] = this.headOf(u, 3.1 * sc), y = y0 - 2 * d * Math.abs(Math.sin(G.t * 3 + u.uid));   // nhấp nhô nhẹ phía trên đầu
      c.globalAlpha = a; c.beginPath(); c.arc(x, y, r + 2.2 * d, 0, 7); c.fillStyle = 'rgba(20,60,40,.7)'; c.fill();
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#5ee08a'; c.fill(); c.lineWidth = 1.5 * d; c.strokeStyle = '#e9ffe9'; c.stroke();
    }
    c.globalAlpha = 1;
  },
  // Ch.1 đêm (view.enemyLamps): lính ngoài tầm nhìn chỉ hiện một đốm đèn — không lộ loại, máu.
  enemyLamps(c, P, d) {
    const S = P && P.S; if (!S || typeof chView !== 'function' || !chView(S).enemyLamps) return;
    for (const u of S.units) {
      if (u.side !== 'dich' || u.hp <= 0 || this.shown(u)) continue;
      const ap = P.anim && P.anim.u === u ? Play.animPos(P, u) : null, x = ap ? Math.round(ap.x) : u.x, y = ap ? Math.round(ap.y) : u.y;
      const [sx, sy] = this.headOf({ x, y }, 1.3), r = (11 + 1.2 * Math.sin(G.t * 5 + u.uid * 2.1)) * d;
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(.28, 'rgba(255,160,60,.75)'); g.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = g; c.beginPath(); c.arc(sx, sy, r, 0, 7); c.fill();
    }
  },
  killLabel(c, d) {
    const k = G.kill; if (!k || k.t > 1.4) return;
    const [sx, sy] = this.headOf(k.at, 3.2), text = T('hud.firstKill');
    c.save(); c.globalAlpha = Math.min(1, k.t / .12, (1.4 - k.t) / .3); c.font = `800 ${22 * d}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 5 * d; c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(text, sx, sy - 18 * d); c.fillStyle = '#ffd27a'; c.fillText(text, sx, sy - 18 * d); c.restore();
  },
  // Sương (tuần 8 mục 4, 59-suong): quân có đang được vẽ không (quân địch trong sương thì không). Không nạp 59-suong (test) → luôn hiện.
  shown(u) { return typeof fogShow !== 'function' || fogShow(u); },
  // Nhãn nổi chỉ có chữ (cơ chế quái): bay lên rồi tắt như statusFx.
  floatLabel(c, u, text, col, p, k, d) {
    const a = p < .15 ? p / .15 : 1 - Math.max(0, (p - .6) / .4), [sx, hy] = this.headOf(u); let y = hy - (30 + 18 * (k - 1)) * d - p * 22 * d;
    c.globalAlpha = Math.max(0, Math.min(1, a)); c.font = `800 ${13 * d}px system-ui, sans-serif`; c.lineWidth = 4 * d; c.strokeStyle = 'rgba(0,0,0,.85)';
    const tw = c.measureText(text).width; y = this.labelSlot(sx - tw / 2, y, tw, 17 * d);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(text, sx, y); c.fillStyle = col; c.fillText(text, sx, y);
    c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'top';
  },
  // Nhãn nổi không chồng nhau (tuần 10 mục 3b-2; vd "Cầu sập!" và "Triều cường!" khi hai boss đứng gần): ô nhãn [x, y−h/2, w, h] trùng ô đã đặt
  // trong khung này (của bất kỳ quân nào) thì dời lên trên một bậc cho tới khi trống. Thứ tự đặt = thứ tự P.sfx → tất định.
  labelSlot(x, y, w, h) {
    const L = this._lab || (this._lab = []), hit = yy => L.some(r => x < r[0] + r[2] && r[0] < x + w && yy - h / 2 < r[1] + r[3] && r[1] < yy + h / 2);
    for (let i = 0; i < 8 && hit(y); i++) y -= h;
    // T13-1: không bay lên đè thanh mục tiêu / dòng gợi ý (HUD.textTop) — chạm trần thì dời xuống dưới mép đó, vẫn không chồng nhau.
    const floor = (this.textTop || 0) + h * .6;
    if (y < floor) { y = floor; for (let i = 0; i < 8 && hit(y); i++) y += h; }
    L.push([x, y - h / 2, w, h]); return y;
  },
  // Toạ độ màn hình trên đầu quân: theo vị trí đang vẽ (55-units: v.hx/hy/hz — quân đang bị kéo, đang đi) nếu có, không thì ô logic.
  headOf(u, lift) {
    const L = lift != null ? lift : 3.4, v = this._v || (this._v = new THREE.Vector3()), q = (typeof UNITS !== 'undefined') && UNITS.views.find(o => o.u === u);
    if (q && q.hx !== undefined && Core.inside(G.map, u.x, u.y)) { v.set(q.hx, q.hy + L, q.hz).project(R.cam); return [(v.x + 1) / 2 * R.dw, (1 - v.y) / 2 * R.dh]; }
    const w = tileWorld(G.map, u.x, u.y);
    v.set(w.x, standY(G.map, u.x, u.y) + L, w.z).project(R.cam);
    return [(v.x + 1) / 2 * R.dw, (1 - v.y) / 2 * R.dh];
  },
  footOf(u) {
    const v = this._v || (this._v = new THREE.Vector3()), w = tileWorld(G.map, u.x, u.y);
    v.set(w.x, standY(G.map, u.x, u.y), w.z).project(R.cam);
    return [(v.x + 1) / 2 * R.dw, (1 - v.y) / 2 * R.dh];
  },
  // Icon cho nút HUD (Kenney CC0, data/icons.json); nút khác chỉ có chữ.
  BTN_ICON: {
    danh: 'wtype.kiem', xacnhan: 'wtype.kiem', danh_dich: 'wtype.kiem',
    kynang: 'map.lantern', kn_foe: 'map.lantern', vatpham: 'camp.bag', vp_foe: 'camp.bag',
    moruong: 'map.chest', noichuyen: 'camp.talk', thap: 'map.lantern', sao: 'wtype.nhac_khi',
    hetluot: 'nut.het_luot', hetluot_menu: 'nut.het_luot', luuve: 'nut.luu_tam', tua: 'nut.tua', caidat: 'nut.cai_dat' },
  // Mũi tên vòng ↺ (dir −1) / ↻ (dir +1) vẽ bằng nét, không dùng ký tự (phông máy khác nhau).
  rotIcon(c, x, y, w, h, dir) {
    const d = R.dpr, cx = x + w / 2, cy = y + h / 2, r = 9 * d, a0 = dir > 0 ? -2.6 : Math.PI + 2.6, a1 = dir > 0 ? .9 : Math.PI - .9;
    c.save(); c.strokeStyle = c.fillStyle = '#ffd27a'; c.lineWidth = 2.2 * d; c.lineCap = 'round';
    c.beginPath(); c.arc(cx, cy, r, a0, a1, dir < 0); c.stroke();
    const px = cx + Math.cos(a1) * r, py = cy + Math.sin(a1) * r, tx = dir > 0 ? -Math.sin(a1) : Math.sin(a1), ty = dir > 0 ? Math.cos(a1) : -Math.cos(a1), nx = -ty, ny = tx;   // đầu mũi tên theo tiếp tuyến
    c.beginPath(); c.moveTo(px + tx * 6 * d, py + ty * 6 * d); c.lineTo(px + nx * 4.5 * d, py + ny * 4.5 * d); c.lineTo(px - nx * 4.5 * d, py - ny * 4.5 * d); c.closePath(); c.fill();
    c.restore();
  },
  button(c, label, act, x, y, w, h, main, fs = 16) {   // fs: cỡ chữ CSS px (nút chính màn chính 19)
    const d = R.dpr;
    c.fillStyle = main ? 'rgba(232,176,74,.92)' : 'rgba(8,10,16,.8)'; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(232,176,74,.85)'; c.lineWidth = Math.max(1, d * 1.2); c.strokeRect(x + .5, y + .5, w - 1, h - 1);
    c.font = `${main && fs > 16 ? 700 : 600} ${fs * d}px system-ui, sans-serif`; c.fillStyle = main ? '#1a1208' : '#ffd27a'; c.textBaseline = 'middle';
    const ic = this.BTN_ICON[act], is = 20 * d, gap = 6 * d;
    if (ic && Icons.has(ic) && c.measureText(label).width + is + gap <= w - 12 * d) {   // icon (tuần 7 mục 6) + chữ, canh giữa cả cụm; hẹp quá thì chỉ chữ
      const tw = Math.min(c.measureText(label).width, w - is - gap - 12 * d), x0 = x + (w - tw - is - gap) / 2;
      Icons.draw(c, ic, x0, y + (h - is) / 2, is, c.fillStyle, main ? { flat: true } : null); c.textAlign = 'left'; this.fitText(c, label, x0 + is + gap, y + h / 2 + d, tw);
    } else { c.textAlign = 'center'; this.fitText(c, label, x + w / 2, y + h / 2 + d, w - 8 * d); }
    c.textAlign = 'left'; c.textBaseline = 'top';
    this.btns.push({ x, y, w, h, act, label });
  },
  // Băng chữ đầu mỗi phe: hiện dần, đứng, tắt dần
  banner(c, b, W, H, d) {
    const k = b.t / b.dur, a = Math.min(1, k * 6, (1 - k) * 5); if (a <= 0) return;
    const col = { ta: '90,150,255', dich: '220,80,60', npc: '120,190,110' }[b.side], h = (this.bannerSub(b) ? 84 : 64) * d, y = H * .38;
    c.globalAlpha = a;
    c.fillStyle = 'rgba(8,10,16,.78)'; c.fillRect(0, y, W, h);
    c.fillStyle = `rgba(${col},.9)`; c.fillRect(0, y, W, 2 * d); c.fillRect(0, y + h - 2 * d, W, 2 * d);
    c.font = `700 ${24 * d}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const sub = this.bannerSub(b);
    this.fitText(c, this.bannerText(b), W / 2, y + h / 2 - (sub ? 9 * d : 0), W - 16 * d);
    if (sub) { c.font = `400 ${15 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(230,220,200,.85)'; this.fitText(c, sub, W / 2, y + h / 2 + 16 * d, W - 16 * d); }
    c.textAlign = 'left'; c.textBaseline = 'top'; c.globalAlpha = 1;
  },
  // Khoảnh khắc tháp đèn sáng (P.cut, tuần 9 mục 2): dải chữ vàng ở 1/5 trên (tháp và sương tan ở giữa màn vẫn thấy), dòng thăng class,
  // "Chạm để bỏ qua". Hoạt cảnh thật (camera, thoại) làm ở tuần 10 theo P.cut.id (GDD 9.3).
  cutCard(c, q, W, H, d, sl, sr) {
    const k = q.t / q.dur, a = Math.min(1, k * 5, (1 - k) * 4); if (a <= 0) return;
    const u = G.play.S.units.find(o => o.uid === q.uid), sub = q.promote && u ? T('cut.promote', { who: Txt.unit(u), cls: Txt.cls(q.promote) }) : '';
    const h = (q.learned ? 112 : sub ? 92 : 68) * d, y = Math.max(H * (G.cs ? .09 : .16), (R.safe || [0, 0])[1] + (G.cs ? 12 : 64) * d), mw = W - sl - sr - 24 * d;
    c.globalAlpha = a;
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(40,24,6,.82)'); g.addColorStop(1, 'rgba(14,10,6,.86)');
    c.fillStyle = g; c.fillRect(0, y, W, h);
    c.fillStyle = 'rgba(255,200,90,.95)'; c.fillRect(0, y, W, 2 * d); c.fillRect(0, y + h - 2 * d, W, 2 * d);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 ${20 * d}px system-ui, sans-serif`; c.fillStyle = '#ffe3a0'; this.fitText(c, T('cut.thap'), W / 2, y + 24 * d, mw);
    if (sub) { c.font = `700 ${16 * d}px system-ui, sans-serif`; c.fillStyle = '#fff2c8'; this.fitText(c, sub, W / 2, y + 50 * d, mw); }
    if (q.learned) this.fitText(c, T('tree.new', { skills: q.learned.map(Txt.skill).join(', ') }), W / 2, y + 74 * d, mw);
    c.font = `500 ${12 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(240,225,190,.8)'; this.fitText(c, T('cut.skip'), W / 2, y + h - 14 * d, mw);
    c.textAlign = 'left'; c.textBaseline = 'top'; c.globalAlpha = 1;
  },
  // Chữ băng: b.text (thông báo) hoặc ghép từ { side, turn, chapter } của Play; dòng phụ: mục tiêu chương / Vùng Chết.
  bannerText(b) {
    if (b.text) return b.text;
    if (b.side !== 'ta') return Txt.side(b.side);
    return b.chapter ? T('banner.chapterTurn', { ch: Txt.chapter(b.chapter), n: b.turn }) : T('banner.turn', { n: b.turn });
  },
  bannerSub(b) {
    if (b.sub === 'deadZone') return T('banner.deadZone');
    if (b.sub === 'goal' && G.map && G.map.goal) return T('banner.goal', { goal: Txt.goal(G.map.goal).win });
    return '';
  },
  // Dòng "đã lưu" ở màn kết quả (90-main gắn O.saved = { ok, done, lanterns, next }).
  // Chương / hiệp còn tiếp (chapters.json → more): chữ riêng more.<id> nếu có (vd 'ch8_2' → "8 · Hiệp 2"), không thì bỏ tiền tố ch.
  moreText(id) { return I18N.has('more.' + id) || I18N.has('more.' + id, I18N.BASE) ? T('more.' + id) : String(id).replace(/^ch/, ''); },
  savedText(v) { return !v.ok ? T('save.err.write') : v.round ? T('save.round', { n: v.round }) : v.done && v.more ? T('save.more', { ch: this.moreText(v.more) }) : v.done ? T('save.done', { n: v.lanterns }) : T('save.next', { ch: Txt.chapter(v.next) }); },
  // Một hiệu ứng (kỹ năng / vũ khí, dạng dữ liệu skills.json) thành chữ ngắn.
  fxText(e, f) {
    const sg = v => (v > 0 ? '+' : '') + v;
    if (e.type === 'push' && f && f.push) {   // dự báo đẩy (Core.pushPreview)
      const q = f.push;
      if (q.why === 'rooted') return T('fx.pushStuck');
      if (!q.moved) return T('fx.pushBump', { n: q.bump });
      return T(e.pull ? 'fx.pull1' : 'fx.push', { n: Math.abs(q.to[0] - q.from[0]) + Math.abs(q.to[1] - q.from[1]) }) + (q.wet ? ' · ' + T('fx.pushWet', { t: e.waterTurns || 2 }) : '');
    }
    if (e.type === 'flood') return T('fx.flood', { t: e.turns }) + (f && f.flood && f.flood.wet ? ' · ' + T('fx.status', { status: Txt.status(e.water || 'uot'), t: e.waterTurns || 2 }) : '');   // Triều (tuần 9 mục 4)
    if (e.type === 'wall') return e.at ? (f && f.wall && !f.wall.at ? T('fx.wallNone') : T('fx.wallBehind', { t: e.turns })) : T('fx.wall', { t: e.turns }) + (f && f.wall && f.wall.crush ? ' · ' + T('fx.crush') : '');   // Dựng Vách / Đá Lở (tuần 10 mục 1)
    if (e.type === 'raise') return T('fx.raise', { n: e.amount || 1 });
    if (e.type === 'ignite' && f && f.burnRoot) return T('fx.ignite', { t: e.turns }) + ' · ' + T('fx.burnRoot');
    if (e.type === 'chain') return f && f.chain ? T('fx.chainN', { n: f.chain.length }) : T('fx.chain', { n: e.radius });   // Sét Ướt
    if (e.type === 'debuff' || e.type === 'buff') return T('fx.statMod', { stat: Txt.stat(e.stat), n: sg(e.amount), t: e.turns });
    if (e.type === 'status') return e.chance != null ? T('fx.statusChance', { p: e.chance, status: Txt.status(e.id), t: e.turns }) : T('fx.status', { status: Txt.status(e.id), t: e.turns });
    if (e.type === 'push') return T(e.pull ? 'fx.pull1' : 'fx.push', { n: e.dist });
    if (e.type === 'light') return T('fx.light', { n: e.radius });
    if (e.type === 'ignite') return T('fx.ignite', { t: e.turns });
    if (e.type === 'shield') return T('fx.shield', { n: e.amount });
    if (e.type === 'refresh') return T('fx.refresh');
    return e.type;
  },
  // ----- Kỹ năng (tuần 6 mục 2) -----
  NOTE_TIME: 1.8,
  // Bảng chọn kỹ năng ở vùng ngón cái: tiêu đề (tên quân · tài nguyên còn), mỗi kỹ năng một nút (tên · giá · mô tả ngắn); xám nếu thiếu tài nguyên / không có mục tiêu.
  // Canh đáy tại `bottom` (ngay trên nút Quay lại); trả về chiều cao.
  skillMenu(c, P, W, bottom, d, x, pad, ww) {
    const [sl, , sr] = R.safe || [0, 0, 0, 0], u = P.unit, fs = 15 * d, w = ww || Math.min(W - sl - sr - pad * 2, 420 * d), gap = 8 * d;
    const resL = Object.keys(u.resMax || {}).map(r => ['res.' + r, T('info.res', { name: Txt.res(r), a: (u.res || {})[r] | 0, b: u.resMax[r] })]), res = resL.map(g => g[1]).join(' · ');
    const bx = x + pad * .6, bwAll = w - pad * 1.2, descStep = 14 * d;
    // Màn ngang: 1 cột nếu vừa chỗ dưới thanh mục tiêu + gợi ý (HUD.textTop), không thì 2 cột (T13-1: bảng 4 kỹ năng của Đăng từng đè tiêu đề lên thanh trên);
    // màn ngang rất thấp luôn 2 cột (T12-13).
    const layout = cols => {
      const bw = (bwAll - gap * (cols - 1)) / cols, descWidth = bw - pad * 1.4, maxLines = W > R.dh && (cols === 1 || this.short) ? 2 : 3;
      c.font = `400 ${fs * .8}px system-ui, sans-serif`;
      const list = P.skills.map(k => {
        const why = !k.afford ? T('skill.noRes', { res: Txt.res(k.resource) }) : !k.targets ? T('skill.noTarget') : '';
        const wrapped = this.wrap(c, why || Txt.skillDesc(k.id), descWidth);
        const lines = wrapped.slice(0, maxLines);
        if (wrapped.length > maxLines) lines[maxLines - 1] += '…';
        return { ...k, why, lines, bh: Math.max(58 * d, 30 * d + lines.length * descStep) };
      });
      const rowsH = []; list.forEach((k, i) => { rowsH[(i / cols) | 0] = Math.max(rowsH[(i / cols) | 0] || 0, k.bh); });
      return { cols, bw, descWidth, list, rowsH, h: pad * 2 + fs * 1.4 + rowsH.reduce((total, r) => total + r + gap, 0) };
    };
    const [, st0, , sb0] = R.safe || [0, 0, 0, 0], room = R.dh - sb0 - 12 * d - Math.max(this.textTop || 0, st0 + 12 * d);
    let Lo = layout(1);
    if (W > R.dh && P.skills.length > 2 && (R.cssH < this.SHORT_H || Lo.h > room && bwAll >= 400 * d)) Lo = layout(2);   // bản hẹp (placeWide thử 260 px) giữ 1 cột
    const { cols, bw, descWidth, list, rowsH } = Lo, h = Lo.h, y = bottom - h;
    this.panel(c, x, y, w, h);
    c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = '#8fc4ff'; this.fitText(c, T('skill.menuTitle', { who: Txt.unit(u) }), x + pad, y + pad, w * .5);
    c.font = `600 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = '#ffd27a';
    { const rw = Icons.segsWidth(c, resL, fs * .85); if (rw <= w * .48) Icons.segs(c, resL, x + w - pad - rw, y + pad + 1 * d, fs * .85, '#ffd27a');   // icon tài nguyên (tuần 7 mục 6)
      else { c.textAlign = 'right'; this.fitText(c, res, x + w - pad, y + pad + 1 * d, w * .48); c.textAlign = 'left'; } }
    let yy = y + pad + fs * 1.4;
    let ki = 0;
    for (const k of list) {
      const { why, lines } = k, bh = rowsH[(ki / cols) | 0], bx0 = bx + (ki % cols) * (bw + gap); ki++;
      c.fillStyle = k.ok ? 'rgba(232,176,74,.16)' : 'rgba(255,255,255,.04)'; c.fillRect(bx0, yy, bw, bh);
      c.strokeStyle = k.ok ? 'rgba(232,176,74,.85)' : 'rgba(200,190,170,.25)'; c.lineWidth = Math.max(1, d); c.strokeRect(bx0 + .5, yy + .5, bw - 1, bh - 1);
      const iconX = bx0 + pad * .7, iconSize = 18 * d;
      Icons.skillBadge(c, k.id, iconX, yy + 5 * d, iconSize, !k.ok);
      const nameX = iconX + iconSize + 5 * d;
      c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = k.ok ? '#ffd27a' : 'rgba(200,190,170,.5)';
      this.fitText(c, Txt.skill(k.id), nameX, yy + 7 * d, bx0 + bw * .62 - nameX);
      c.font = `600 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = k.ok ? '#f2e6cc' : 'rgba(200,190,170,.5)';
      { const cl = [['res.' + k.resource, T('skill.cost', { n: k.cost, res: Txt.res(k.resource) })]], cw2 = Icons.segsWidth(c, cl, fs * .85);
        if (cw2 <= bw * .38) { if (!k.ok) c.globalAlpha = .5; Icons.segs(c, cl, bx0 + bw - pad * .7 - cw2, yy + 8 * d, fs * .85, c.fillStyle); c.globalAlpha = 1; }
        else { c.textAlign = 'right'; this.fitText(c, cl[0][1], bx0 + bw - pad * .7, yy + 8 * d, bw * .38); c.textAlign = 'left'; } }
      c.font = `400 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = why ? '#ff8f74' : 'rgba(220,210,190,.8)';
      lines.forEach((line, i) => this.fitText(c, line, bx0 + pad * .7, yy + 7 * d + fs * 1.4 + i * descStep, descWidth));
      if (k.ok) this.btns.push({ x: bx0, y: yy, w: bw, h: bh, act: 'kn:' + k.id, label: Txt.skill(k.id) });
      if (ki % cols === 0 || ki === list.length) yy += bh + gap;
    }
    return h;
  },
  // Dự báo kỹ năng: có sát thương → bảng dọc như đánh thường (1 đòn, không phản đòn); còn lại → tên kỹ năng, mục tiêu, giá, các hiệu ứng.
  skillForecast(c, P, x, bottom, w, d) {
    const u = P.unit, f = P.sfc, k = DATA.skills.skills[P.skill], tg = Core.unitAt(P.S, P.sAim.x, P.sAim.y);
    if (f.damage && tg) return this.forecast(c, u, tg, f.damage, x, bottom, w, d, false, { skill: P.skill, sfc: f });   // vũ khí tạm của kỹ năng: Txt.weapon ra tên kỹ năng
    const fs = 15 * d, pad = 10 * d, lines = [];
    lines.push([T('fc.cost'), T('skill.cost', { n: k.cost, res: Txt.res(k.resource) }) + `  (${(u.res[k.resource] | 0)} → ${(u.res[k.resource] | 0) - k.cost})`, null, 'res.' + k.resource]);
    if (f.heal != null) lines.push([T('fc.heal'), '+' + f.heal + ' HP']);
    // Tuần 8 mục 2: hiệu ứng tất định ghi theo dự báo thật (Core.skillForecast): đẩy được / va / xuống nước / bị Trói; đốt ô chỉ khi ô cháy được.
    const fxE = k.effects.filter(e => e.type !== 'damage' && e.type !== 'heal' && !(e.type === 'ignite' && !f.ignite)), fx = fxE.map(e => this.fxText(e, f));
    const pend = e => !((DATA.skills.effects[e.type] || {}).live), fxP = fxE.map((e, i) => fx[i] + (pend(e) ? ' ' + T('fc.pending') : ''));   // "(bản sau)" chỉ cho hiệu ứng chưa chạy thật
    if (fx.length) lines.push(['', fxP.join(' · '), fxE.map((e, i) => [Icons.fx(e), fxP[i]])]);
    c.font = `400 ${fs * .9}px system-ui, sans-serif`;
    // Dòng có icon (tuần 7 mục 6): vừa một dòng thì vẽ icon + chữ, không thì xuống dòng chữ như cũ.
    const wrapped = lines.map(([a, b, sg, ic]) => { const segs = sg || (ic ? [[ic, b]] : null), cw = w - pad * 2 - 70 * d;
      return [a, segs && Icons.segsWidth(c, segs, fs * .9) <= cw ? [segs] : this.wrap(c, b, cw)]; }), lh = fs * 1.35;
    const h = pad * 2 + fs * 1.4 + wrapped.reduce((s, [, L]) => s + L.length * lh, 0), y = bottom - h;
    this.panel(c, x, y, w, h);
    c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${fs * 1.05}px system-ui, sans-serif`; c.fillStyle = '#8fc4ff'; this.fitText(c, Txt.skill(P.skill), x + pad, y + pad, w * .5);
    c.textAlign = 'right'; c.fillStyle = tg ? ({ ta: '#8fc4ff', dich: '#ff8f74', npc: '#9fd98a' }[tg.side]) : 'rgba(200,190,170,.8)';
    this.fitText(c, tg ? Txt.unit(tg) : `(${P.sAim.x},${P.sAim.y})`, x + w - pad, y + pad, w * .45); c.textAlign = 'left';
    let yy = y + pad + fs * 1.4;
    for (const [a, L] of wrapped) {
      c.font = `600 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.8)'; c.fillText(a, x + pad, yy + 2 * d);
      c.font = `400 ${fs * .9}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc'; L.forEach((l, i) => Array.isArray(l) ? Icons.segs(c, l, x + pad + 70 * d, yy + i * lh, fs * .9, '#f2e6cc') : c.fillText(l, x + pad + 70 * d, yy + i * lh)); yy += L.length * lh;
    }
    return h;
  },
  // ----- Vật phẩm (tuần 9 mục 3) -----
  // Bảng chọn vật phẩm: tiêu đề (tên quân · Túi n/4), mỗi loại một nút (tên ×số lượng · mô tả); xám khi chưa ai cần dùng.
  itemMenu(c, P, W, bottom, d, x, pad, ww) {
    const [sl, , sr] = R.safe || [0, 0, 0, 0], u = P.unit, fs = 15 * d, w = ww || Math.min(W - sl - sr - pad * 2, 420 * d), bh = 58 * d, gap = 8 * d;
    const list = P.bag, h = pad * 2 + fs * 1.4 + list.length * (bh + gap), y = bottom - h;
    this.panel(c, x, y, w, h);
    c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = '#8fc4ff'; this.fitText(c, T('item.menuTitle', { who: Txt.unit(u) }), x + pad, y + pad, w * .6);
    c.font = `600 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = '#ffd27a'; c.textAlign = 'right';
    this.fitText(c, T('item.bag', { n: (u.items || []).length, m: Core.bagMax(DATA) }), x + w - pad, y + pad + 1 * d, w * .36); c.textAlign = 'left';
    let yy = y + pad + fs * 1.4;
    for (const k of list) {
      const bx = x + pad * .6, bw = w - pad * 1.2;
      c.fillStyle = k.ok ? 'rgba(232,176,74,.16)' : 'rgba(255,255,255,.04)'; c.fillRect(bx, yy, bw, bh);
      c.strokeStyle = k.ok ? 'rgba(232,176,74,.85)' : 'rgba(200,190,170,.25)'; c.lineWidth = Math.max(1, d); c.strokeRect(bx + .5, yy + .5, bw - 1, bh - 1);
      c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = k.ok ? '#ffd27a' : 'rgba(200,190,170,.5)';
      this.fitText(c, Txt.item(k.id), bx + 40 * d, yy + 7 * d, Math.max(1, bw * .73 - 40 * d));
      Icons.draw(c, gearIcon(k.id), bx + 8 * d, yy + 15 * d, 26 * d);
      c.font = `600 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = k.ok ? '#f2e6cc' : 'rgba(200,190,170,.5)'; c.textAlign = 'right';
      this.fitText(c, T('item.count', { n: k.count }), bx + bw - pad * .7, yy + 8 * d, bw * .25); c.textAlign = 'left';
      c.font = `400 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = k.ok ? 'rgba(220,210,190,.8)' : '#ff8f74';
      this.fitText(c, k.ok ? Txt.itemDesc(k.id) : T('item.noUse'), bx + 40 * d, yy + 7 * d + fs * 1.4, bw - 40 * d - pad);
      if (k.ok) this.btns.push({ x: bx, y: yy, w: bw, h: bh, act: 'vp:' + k.id, label: Txt.item(k.id) });
      yy += bh + gap;
    }
    return h;
  },
  // Dự báo vật phẩm: tên món, mục tiêu, các tác dụng (hồi HP: a → b · giải: tên trạng thái · đuốc: bán kính, số lượt).
  itemForecast(c, P, x, bottom, w, d) {
    const f = P.ifc, tg = Core.unitAt(P.S, P.iAim.x, P.iAim.y), fs = 15 * d, pad = 10 * d, lines = [];
    if (f.heal != null && tg) lines.push([T('fc.heal'), `+${f.heal} HP  (${tg.hp} → ${tg.hp + f.heal}/${tg.stats.hp})`]);
    if (f.cure && f.cure.length) lines.push([T('fc.cure'), f.cure.map(Txt.status).join(', ')]);
    if (f.light) lines.push([T('fc.torch'), T('fc.torchVal', { r: f.light.radius, t: f.light.turns })]);
    if (!lines.length) lines.push(['', T('fc.nothing')]);
    c.font = `400 ${fs * .9}px system-ui, sans-serif`;
    const wrapped = lines.map(([a, b]) => [a, this.wrap(c, b, w - pad * 2 - 70 * d)]), lh = fs * 1.35;
    const h = pad * 2 + fs * 1.4 + wrapped.reduce((s, [, L]) => s + L.length * lh, 0), y = bottom - h;
    this.panel(c, x, y, w, h);
    c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${fs * 1.05}px system-ui, sans-serif`; c.fillStyle = '#ffd27a'; this.fitText(c, Txt.item(P.item), x + pad, y + pad, w * .5);
    c.textAlign = 'right'; c.fillStyle = tg ? ({ ta: '#8fc4ff', dich: '#ff8f74', npc: '#9fd98a' }[tg.side]) : 'rgba(200,190,170,.8)';
    this.fitText(c, tg ? Txt.unit(tg) : `(${P.iAim.x},${P.iAim.y})`, x + w - pad, y + pad, w * .45); c.textAlign = 'left';
    let yy = y + pad + fs * 1.4;
    for (const [a, L] of wrapped) {
      c.font = `600 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.8)'; c.fillText(a, x + pad, yy + 2 * d);
      c.font = `400 ${fs * .9}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc'; L.forEach((l, i) => c.fillText(l, x + pad + 70 * d, yy + i * lh)); yy += L.length * lh;
    }
    return h;
  },
  // Thông báo sau khi dùng kỹ năng không có trận (P.note): hồi máu / hành động thêm (Hát Xẩm) / đã dùng.
  noteText(P, n) {
    if (n.item) {   // vật phẩm (tuần 9 mục 3)
      const by = P.S.units.find(o => o.uid === n.uid), tgt = n.target != null ? P.S.units.find(o => o.uid === n.target) : null, fx = n.effects || [];
      const heal = fx.find(e => e.type === 'heal' && e.applied), cure = fx.find(e => e.type === 'cure' && e.applied), lit = fx.find(e => e.type === 'light');
      if (heal && tgt) return T('skill.healed', { who: Txt.unit(tgt), n: heal.amount });
      if (cure && tgt) return T('item.cured', { who: Txt.unit(tgt), list: cure.cured.map(Txt.status).join(', ') });
      if (lit) return T('item.torch', { n: lit.until });
      return T('item.used', { who: by ? Txt.unit(by) : '', item: Txt.item(n.item) });
    }
    const u = P.S.units.find(o => o.uid === n.uid), who = u ? Txt.unit(u) : '', heal = (n.effects || []).find(e => e.type === 'heal');
    if (heal) { const t = P.S.units.find(o => o.uid === heal.target); return T('skill.healed', { who: t ? Txt.unit(t) : who, n: heal.amount }); }
    const again = (n.effects || []).find(e => e.type === 'refresh' && e.applied);   // Hát Xẩm (tuần 8 mục 2)
    if (again) { const t = P.S.units.find(o => o.uid === again.target); if (t) return T('skill.again', { who: Txt.unit(t) }); }
    const pending = (n.effects || []).some(e => !e.skipped && !((DATA.skills.effects[e.type] || {}).live));   // còn hiệu ứng chưa chạy thật (loại hiệu ứng mới, live: false)
    return T(pending ? 'skill.pending' : 'skill.used', { who, skill: Txt.skill(n.skill) });
  },
  speedLabel(P) { return P.ff === 0 ? T('speed.skip') : T('speed.x', { n: P.ff }); },
  // Chạm vào nút nào (toạ độ CSS px) → tên hành động hoặc null
  hit(cssX, cssY) {
    const k = R.dw / R.cssW, x = cssX * k, y = cssY * k;
    const b = this.btns.find(b => b.round ? Math.hypot(x - b.x - b.w / 2, y - b.y - b.h / 2) <= b.w / 2 : x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); return b ? b.act : null;
  },
  // Dòng gợi ý theo trạng thái chọn/đi (Play). T13-22: mỗi lúc chỉ hiện MỘT chỉ dẫn (≤ 60 ký tự, tools/test_i18n.js);
  // khi có nhiều (cảnh báo + việc chính) thì lần lượt đổi câu mỗi HINT_SEC giây, cảnh báo trước. Đồng hồ = G.t (chỉ phần vẽ).
  HINT_SEC: 4,
  hint() {
    const L = this.hintParts(); if (L.length < 2) return L[0] || '';
    const t = G.t || 0, sig = L.join('\n'); if (!this._hp || this._hp.sig !== sig) this._hp = { sig, t0: t };
    return L[Math.max(0, Math.floor((t - this._hp.t0) / this.HINT_SEC)) % L.length];
  },
  hintParts() {
    const P = G.play, one = k => [T(k)];
    if (P.over) return one(G.campaign ? 'hint.over' : 'hint.overReload');
    if (P.levelUp || P.talk) return one('hint.tapContinue');
    if (P.cut) return one('cut.skip');
    if (P.banner) return [];
    if (P.battle) return one('hint.battle');
    if (P.mode === 'kynang') return one('hint.skillList');
    if (P.mode === 'vatpham') return one('hint.itemList');
    if (P.mode === 'muctieu_vp') return one(P.ifc ? 'hint.itemConfirm' : 'hint.itemPick');
    if (P.mode === 'muctieu_kn') return one(P.sfc ? 'hint.skillConfirm' : 'hint.skillPick');
    if (P.mode === 'muctieu') return P.fc ? [T('hint.confirm')].concat(P.wpns.length > 1 ? [T('hint.confirmSwap')] : []) : one('hint.pickFoe');
    if (P.mode === 'may' && P.auto) return one('hint.charmed');
    if (P.mode === 'may') return [T('hint.aiMoving', { side: Txt.side(P.S.phase === 'npc' ? 'npc' : 'dich') }) + (P.ff !== 1 ? (P.ff ? T('hint.ffX', { n: P.ff }) : T('hint.ffSkip')) : '')];
    if (P.mode === 'di') return one('hint.walking');
    if (P.mode === 'menu') {
      if (Play.towerOf && Play.towerOf(P)) return [T('hint.light'), T('hint.lightHold')];
      return [T(Play.targets(P).length || Play.canSkill(P) || (Play.canItem && Play.canItem(P)) ? 'hint.menuAct' : 'hint.menuWait')].concat(P.undo ? [T('hint.moveAgain')] : []);
    }
    if (P.mode === 'chon') {
      if (P.previewMove && P.target && P.R) {
        const { x, y } = P.target;
        return [T('hint.previewConfirm', { n: P.R.cost.get(y * P.R.w + x) })];
      }
      return G.last === 'quaduoc' ? one('hint.passOnly') : P.previewMove ? one('hint.previewPick') : [T('hint.pickTile'), T('hint.stay')];
    }
    if (P.pick) return one('hint.pickAttacker');
    const W = [];   // cảnh báo của lượt này, đứng trước việc chính
    const rw = Core.reinforceDue ? Core.reinforceDue(P.S).filter(w => !w.blocked.length).length : 0;   // viện binh cuối lượt địch này (tuần 8 mục 5)
    if (rw) W.push(T((typeof chView === 'function' && chView(P.S).reinfHint) || 'hint.reinf'));
    if (P.S.roots && P.S.turn <= 2 && Core.rootOwners && Core.rootOwners(P.S).length) W.push(T('hint.roots'), T('hint.rootsCut'));   // rễ Mộc tinh (tuần 10 mục 1): nhắc 2 lượt đầu
    const tp = P.S.tide && Core.tidePlan ? Core.tidePlan(P.S) : [], tw = tp.filter(c => !c.bridge);
    if (tw.length) W.push(T(tw.some(c => c.to === 'sau') ? 'hint.tideDeep' : 'hint.tide'));   // nước lên lượt sau (tuần 10 mục 3a)
    if (Core.surgeNext && Core.surgeNext(P.S)) W.push(T('hint.surge'));   // triều cường (tuần 10 mục 3b)
    if (tp.some(c => c.bridge)) W.push(T('hint.bridge'), T('hint.bridgePush'));   // cầu sắp sập
    if (Core.dousePlan && P.S.towers && Core.dousePlan(P.S).length) W.push(T('hint.douse'));   // Ngư tinh sắp dập lửa tháp (T13-5)
    const fl = Play.freshLeft(P), allMoved = Play.allMoved(P);
    const main = fl ? [T('hint.idle', { k: fl })] : allMoved ? (Play.dots(P).length ? [T('hint.moreToDo'), T('hint.allMoved')] : [T('hint.allMoved'), T('hint.undoMove')]) : one(P.holdTurn ? 'hint.allDoneHold' : 'hint.allDone');
    return W.concat(main);
  },
  // Bảng thông tin gọn (B1b). full = bảng "Chi tiết" của quân ở ô (x,y).
  describe(S, x, y, full) {
    const TR = Core.terrainOf(S, x, y, DATA), out = [];
    const sg = v => (v > 0 ? '+' : '') + v;
    const fx = [TR.avo && T('stat.avo') + ' ' + sg(TR.avo), TR.def && T('stat.def') + ' ' + sg(TR.def)].filter(Boolean).join(' · ') + (TR.heal ? T('info.heal', { n: TR.heal }) : '');
    const ground = fx ? T('info.terrainFx', { name: Txt.terrain(TR.id), fx: fx.replace(/^ · /, '') }) : '';
    // Sương (tuần 8 mục 4): ô phe ta không thấy → không lộ quân; ghi "Trong sương" / "Chưa khám phá"; đèn giả của Ma trơi = "Ánh sáng lạ".
    const fogTile = typeof fogSeesTile === 'function' && !fogSeesTile(x, y);
    if (fogTile) { out.push({ segs: [['status.uot', T(Core.explored(S, x, y) ? 'info.fog' : 'info.fogNew')]] }); if (Core.fakeLights(S).some(f => Math.abs(f.x - x) + Math.abs(f.y - y) <= f.r)) out.push(T('info.fakeLight')); }
    else if (Core.fogOn(S) && Core.litAt(S, x, y)) out.push(T('info.light'));
    const u = fogTile ? null : Core.unitAt(S, x, y);
    if (full) return u ? this.unitDetail(S, u) : [];
    if (u) { this.unitBrief(S, u, TR, out); if (ground) out.push(ground); }
    else out.unshift(ground || Txt.terrain(TR.id));
    const tw = Core.towerAt && Core.towerAt(S, x, y);   // tháp đèn cần thắp (tuần 9 mục 2)
    if (tw) out.push({ segs: [['map.lantern', tw.lit ? (tw.r >= S.w + S.h ? T('info.towerLitAll') : T('info.towerLit', { r: tw.r })) : tw.prog ? T('info.towerProg', { a: tw.prog, b: tw.need }) : T('info.tower', { n: tw.need })]] });
    // Tuần 10 mục 3a (Ch.8, 35-trieu): thủy triều ở ô (nông / sâu / sắp ngập / ô thấp) · đèn lồng của dân.
    if (S.tide && Core.tideAt) {
      const st = Core.tideAt(S, x, y), nx = Core.tideNext(S, x, y), dp = Core.tideDepth(S, x, y);
      out.push(T('info.tideLevel', { n: Core.tideLevel(S), m: Core.tideLevel(S, S.turn + 1) }));
      if (st === 'nong' || st === 'sau') out.push({ segs: [['status.uot', T(st === 'sau' ? 'info.tideDeep' : 'info.tideShallow')]] });
      if (Core.bridgeWarnAt && Core.bridgeWarnAt(S, x, y)) out.push({ segs: [['status.uot', T('info.bridgeWarn')]] });   // cầu sắp sập (tuần 10 mục 3b)
      else if (nx) out.push({ segs: [['status.uot', T(nx === 'sau' ? 'info.tideNextSau' : 'info.tideNextNong')]] });
      if ((S.bridgesDown || []).some(b => b[0] === x && b[1] === y)) out.push(T('info.bridgeDown'));
      else if (dp && st === 'kho') out.push(T('info.tideMask', { d: dp }));
    }
    const ln = Core.lanternAt && Core.lanternAt(S, x, y);
    if (ln) { const f = S.lanternCfg.fx[ln.fx]; out.push({ segs: [['map.lantern', T('info.lantern', { fx: [f.light && T('info.lanternLight', { r: f.light }), f.status && T('info.lanternBuff', { status: Txt.status(f.status), r: f.r | 0 })].filter(Boolean).join(' · ') })]] }); }
    // Tuần 10 mục 1 (Ch.6, 35-moc): rễ / rễ sắp lan · vách / đá lở · đất nâng · xác.
    if (Core.rootAt) {
      if (Core.rootAt(S, x, y)) out.push({ segs: [['status.troi', T('info.root')]] });
      else if (S.roots && Core.rootPlan(S, DATA).some(r => r[0] === x && r[1] === y)) out.push({ segs: [['status.troi', T('info.rootNext')]] });
      const wl = Core.wallAt(S, x, y); if (wl) out.push(T(wl.kind === 'da' ? 'info.rubble' : 'info.wall', { t: Math.max(1, wl.until - S.turn) }));
      const rs = (S.raised || []).filter(r => r[0] === x && r[1] === y); if (rs.length) out.push(T('info.raised', { n: rs.length }));
      if (!u && Core.corpseAt(S, x, y) && S.units.some(o => o.hp > 0 && Core.traitOf(o, 'goi_xac'))) out.push(T('info.corpse'));
    }
    const k = Core.chestAt(S, x, y); if (k) out.push({ segs: [['map.chest', k.open ? T('info.chestOpen') : T('info.chest', { item: Txt.item(k.item) })]] });
    // Viện binh sắp tới ô này (tuần 8 mục 5): báo trước cả lượt; có ô chặn (miếu) thì ghi cách chặn.
    for (const w of (Core.reinforceDue ? Core.reinforceDue(S) : [])) {
      const at = w.tiles.find(p => p[0] === x && p[1] === y), R = S.reinforce[w.i];
      if (at) out.push({ segs: [['debuff', T(w.blocked.length ? 'info.reinfBlocked' : 'info.reinf', { who: Txt.unit({ tpl: at[2] }) })]] });
      else if ((R.block || []).some(p => p[0] === x && p[1] === y)) out.push({ segs: [['buff', T('info.reinfBlock')]] });
    }
    return out;
  },
};
// T13-20: nút Hết lượt (HUD, vòng tròn, phím E) đều đi qua hudAction → bọc một chỗ để hỏi lại khi quân chủ lực có thể ngã (90-main không đổi).
if (typeof hudAction === 'function') { const baseAct = hudAction; hudAction = act => HUD.actGuard(baseAct, act); }
