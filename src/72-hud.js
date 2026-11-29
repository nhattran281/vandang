// ===== Vân Đăng · HUD tạm =====
// Chữ vẽ lên canvas #hud bằng font hệ thống (font pixel 70-pixelfont chưa có dấu tiếng Việt).
// Tên map, gợi ý, thông tin ô, nút Hết lượt / menu hành động (tuần 2).
// Tuần 3: nút Đánh, bảng dự báo dọc 2 cột (đọc P.fc = Core.forecast), bảng phát lại trận + số sát thương bay lên (tuần 6: đọc Anim.battle).
// Tuần 6: nút tua lượt địch (x1 · x2 · x4 · Bỏ qua) ở góc trên phải, dưới Hết lượt / Lưu tạm; dưới nữa là nút Cài đặt (rung camera, âm thanh).
// Số sát thương dùng font pixel 70-pixelfont (chỉ chữ số); chữ có dấu dùng font hệ thống.
// Tuần 6 mục 2: mọi chữ lấy từ data/i18n qua T / Txt (05-i18n) — không viết chữ cứng ở đây. Menu Kỹ năng + dự báo kỹ năng, tài nguyên kỹ năng ở bảng thông tin quân.
const HUD = {
  ctx: null, btns: [],
  init() { this.ctx = document.getElementById('hud').getContext('2d'); },
  panel(c, x, y, w, h) { c.fillStyle = 'rgba(8,10,16,.72)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(232,176,74,.55)'; c.lineWidth = Math.max(1, R.dpr); c.strokeRect(x + .5, y + .5, w - 1, h - 1); },
  draw() {
    this.drawMain();
    if (G.settings && this.ctx) this.settings(this.ctx, R.dw, R.dh, R.dpr);
  },
  // Bảng Cài đặt (tuần 6): phủ lên mọi thứ (màn chính lẫn trong trận); khi mở chỉ các nút của bảng bấm được.
  settings(c, W, H, d) {
    this.btns = [];
    c.fillStyle = 'rgba(2,3,8,.6)'; c.fillRect(0, 0, W, H);
    const bw = Math.min(W - 48 * d, 300 * d), bh = 52 * d, gap = 12 * d, ph = 56 * d + 4 * (bh + gap) + 34 * d, x = (W - bw) / 2 - 16 * d, y = (H - ph) / 2;
    c.fillStyle = '#0b0d14'; c.fillRect(x, y, bw + 32 * d, ph); this.panel(c, x, y, bw + 32 * d, ph);
    c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `700 ${22 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a';
    c.fillText(T('settings.title'), W / 2, y + 16 * d); c.textAlign = 'left';
    let yy = y + 56 * d;
    const onOff = v => T(v ? 'ui.on' : 'ui.off');
    this.button(c, T('settings.shake', { v: onOff(G.shakeOn) }), 'rung', x + 16 * d, yy, bw, bh, false); yy += bh + gap;
    this.button(c, T('settings.sound', { v: onOff(G.soundOn) }), 'tieng', x + 16 * d, yy, bw, bh, false); yy += bh + gap;
    this.button(c, T('ui.lang', { v: T('lang.name') }), 'ngonngu', x + 16 * d, yy, bw, bh, false); yy += bh + gap;
    this.button(c, T('btn.close'), 'dong_caidat', x + 16 * d, yy, bw, bh, true); yy += bh + 10 * d;
    c.font = `400 ${12 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.75)'; c.textAlign = 'center';
    c.fillText(T('settings.keys'), W / 2, yy, bw); c.textAlign = 'left';
  },
  drawMain() {
    const c = this.ctx; if (!c) return;
    const d = R.dpr, W = R.dw, H = R.dh, [sl, st, sr, sb] = R.safe || [0, 0, 0, 0], pad = 12 * d, fs = 15 * d;
    c.clearRect(0, 0, W, H);
    c.textBaseline = 'top';
    const S = G.map; if (!S) return;
    this.btns = [];
    c.font = `600 ${fs * 1.15}px system-ui, sans-serif`; c.fillStyle = '#e8b04a';
    c.fillText(T('game.short') + ' · ' + Txt.map(S.id), sl + pad, st + pad, W - sl - sr - pad * 2);   // tên ngắn cho thanh trên (en: Mist & Lantern)
    c.font = `400 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.8)';
    // Gợi ý không được đè nút Hết lượt (góc trên phải, rộng 104): ép chữ vào bề rộng còn lại.
    const hw = W - sl - sr - pad * 3 - 104 * d, tut = !G.title && !G.intro && this.tutorial();
    let hy = st + pad + fs * 1.5;
    if (tut) {   // chương hướng dẫn (tuần 5 mục 4): gợi ý đi → đánh → chờ trong ô nổi bật, xuống dòng nếu dài
      c.font = `600 ${fs * .85}px system-ui, sans-serif`; const L = this.wrap(c, tut, hw - pad), lh = fs * 1.15;
      c.fillStyle = 'rgba(60,40,8,.78)'; c.fillRect(sl + pad * .5, hy - 4 * d, hw + pad * .5, L.length * lh + 8 * d);
      c.fillStyle = '#ffd27a'; c.fillRect(sl + pad * .5, hy - 4 * d, 3 * d, L.length * lh + 8 * d);
      L.forEach((l, i) => c.fillText(l, sl + pad, hy + i * lh)); hy += L.length * lh + 8 * d;
    } else { c.fillText(this.hint(), sl + pad, hy, hw); hy += fs * 1.2; }
    const S0 = G.map;
    if (S0.goal && !G.title && !G.intro) {   // mục tiêu chương, luôn hiện dưới gợi ý
      c.font = `400 ${fs * .78}px system-ui, sans-serif`; c.fillStyle = 'rgba(255,210,122,.85)';
      c.fillText(T('hud.goal', { goal: Txt.goal(S0.goal).win }), sl + pad, hy, hw); hy += fs * 1.2;
    }
    if (HASH.fps && R.fpsText) { c.fillStyle = 'rgba(200,190,170,.8)'; c.fillText(R.fpsText, sl + pad, hy); }
    const P = G.play;
    if (G.title) { this.title(c, G.title, W, H, d); return; }
    if (G.intro) { this.intro(c, G.intro, W, H, d, sl, sr, sb, pad); return; }
    // Nút Hết lượt (góc trên phải): khi đang lượt ta và không ở giữa một nước đi. Lưu tạm (chiến dịch) nằm ngay dưới.
    if (S.phase === 'ta' && !Play.busy(P) && (P.mode === 'cho' || P.mode === 'chon')) {
      this.button(c, T('btn.endTurn'), 'hetluot', W - sr - pad - 104 * d, st + pad, 104 * d, 44 * d, false);
      if (G.campaign && Play.canSuspend(P)) this.button(c, T('btn.suspend'), 'luutam', W - sr - pad - 104 * d, st + pad + 52 * d, 104 * d, 40 * d, false);
    }
    // Nút tua lượt địch (tuần 6): luôn ở cùng chỗ khi đang trong trận, chỉnh trước được từ lượt ta.
    if (!P.over) this.button(c, this.speedLabel(P), 'tua', W - sr - pad - 104 * d, st + pad + 100 * d, 104 * d, 40 * d, Play.ffActive(P));
    // Nút Cài đặt (rung camera, âm thanh): ngay dưới nút tua; chỉ hiện ở lượt ta khi rảnh tay để không vướng lúc xem trận.
    if (!P.over && S.phase === 'ta' && !Play.busy(P) && (P.mode === 'cho' || P.mode === 'chon')) this.button(c, T('btn.settings'), 'caidat', W - sr - pad - 104 * d, st + pad + 148 * d, 104 * d, 40 * d, false);
    let top = H - sb - pad; // mép trên của khối dưới cùng
    const sel = G.sel, bv = Anim.battle(P);   // trận đang phát: giá trị do GSAP Timeline ghi (54-anim)
    if (sel && (P.mode === 'cho' || P.mode === 'chon' || P.mode === 'menu' || P.mode === 'may') && !P.note) {
      const lines = this.describe(S, sel.x, sel.y);
      const lh = fs * 1.35, bw = Math.min(W - sl - sr - pad * 2, 420 * d), bh = lines.length * lh + pad * 1.2, bx = sl + pad, by = H - sb - pad - bh;
      this.panel(c, bx, by, bw, bh); top = by;
      lines.forEach((l, i) => {
        const txt = typeof l === 'string' ? l : l.t, tx = bx + pad * .8, ty = by + pad * .6 + i * lh;
        c.font = `${i === 0 ? 600 : 400} ${fs}px system-ui, sans-serif`; c.fillStyle = i === 0 ? '#ffd27a' : '#e6dccb'; c.fillText(txt, tx, ty, l.bar != null ? undefined : bw - pad * 1.6);   // ép vừa bảng (chữ tiếng Anh/Việt dài)
        if (l.bar != null) { const x0 = tx + c.measureText(txt).width + pad * .6; const ww = Math.max(0, bx + bw - pad * .8 - x0); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x0, ty + fs * .3, ww, 7 * d); c.fillStyle = '#8fc4ff'; c.fillRect(x0, ty + fs * .3, ww * Math.min(1, l.bar), 7 * d); }   // thanh EXP
      });
    }
    // Menu hành động sau khi đi: Kỹ năng (quân có kỹ năng, chương cho dùng) / Đánh (khi có địch trong tầm) / Chờ / Hoàn tác. Vật phẩm, Mở rương thêm sau.
    if (P.mode === 'menu' && !P.anim) {
      const acts = [[T('btn.undo'), 'hoantac'], [T('btn.wait'), 'cho']];
      if (Play.canSkill(P)) acts.push([T('btn.skills'), 'kynang']);
      if (Play.targets(P).length) acts.push([T('btn.attack'), 'danh']);
      this.row(c, acts, top, sl, sr, W, pad, d);
    }
    // Menu Kỹ năng (tuần 6 mục 2): danh sách kỹ năng + tài nguyên; chọn kỹ năng → ô mục tiêu → dự báo → Dùng.
    if (P.mode === 'kynang') this.skillMenu(c, P, W, H, d, sl, sr, sb, pad);
    if (P.mode === 'muctieu_kn') {
      let y = H - sb - pad;
      const pw = Math.min(W - sl - sr - pad * 2, 400 * d);
      if (P.sfc) y -= this.skillForecast(c, P, sl + pad, y, pw, d);
      this.row(c, P.sfc ? [[T('btn.back'), 'quaylai'], [T('btn.use'), 'dungkn']] : [[T('btn.back'), 'quaylai']], y, sl, sr, W, pad, d);
    }
    // Chọn mục tiêu: bảng dự báo (nếu đã chạm một địch) + Quay lại / Đánh
    if (P.mode === 'muctieu') {
      let y = H - sb - pad;
      const pw = Math.min(W - sl - sr - pad * 2, 400 * d);
      if (P.fc) { const fh = this.forecast(c, P.unit, P.foe, P.fc, sl + pad, y, pw, d, false, P.wpn); y -= fh; }
      if (P.fc && P.wpns.length > 1) y = this.weaponBar(c, P, sl + pad, y, pw, d);
      this.row(c, P.fc ? [[T('btn.back'), 'quaylai'], [T('btn.attack'), 'xacnhan']] : [[T('btn.back'), 'quaylai']], y, sl, sr, W, pad, d);
    }
    // Phát lại trận
    if (bv) {
      this.forecast(c, bv.a, bv.d, bv.fc, sl + pad, H - sb - pad, Math.min(W - sl - sr - pad * 2, 400 * d), d, bv);
      this.popups(c, bv, d);
    }
    if (P.levelUp) this.levelUp(c, P.levelUp, W, H, d);
    else if (P.banner) this.banner(c, P.banner, W, H, d);
    if (P.over) this.result(c, P.over, W, H, d, sl, sr, sb, pad);
    if (G.toast) this.banner(c, { text: G.toast.text, side: 'ta', t: G.toast.t, dur: G.toast.dur }, W, H, d);
    else if (P.note && !P.battle && !P.levelUp && !P.over) this.banner(c, { text: this.noteText(P, P.note), side: 'ta', t: P.note.t, dur: this.NOTE_TIME }, W, H, d);
  },
  // ----- Chương (tuần 5 mục 4) -----
  // Cắt chữ thành dòng vừa bề rộng maxW (theo font đang đặt).
  wrap(c, text, maxW) {
    const out = []; let line = '';
    for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (line && c.measureText(t).width > maxW) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  },
  RULE_TEXT: { noSkills: [true, 'rule.noSkills'], noStatus: [true, 'rule.noStatus'], fog: [null, 'rule.fog', 'rule.noFog'], deadZone: [true, 'rule.deadZone'] },
  rulesText(rules) {
    const out = [];
    for (const k in this.RULE_TEXT) { const r = this.RULE_TEXT[k], v = (rules || {})[k]; if (v === true) out.push(T(r[1])); else if (v === false && r[2]) out.push(T(r[2])); }
    return out.join(' · ');
  },
  speaker(who) { return who ? Txt.unit(who) : null; },
  // Hộp hội thoại ở đáy: tên người nói (hoặc lời kể in nghiêng) + câu. Trả về mép trên.
  talk(c, line, bottom, W, d, sl, sr, pad) {
    const fs = 16 * d, w = Math.min(W - sl - sr - pad * 2, 460 * d), x = (W - w) / 2, who = this.speaker(line.who);
    c.font = `${who ? 400 : 'italic 400'} ${fs}px system-ui, sans-serif`;
    const L = this.wrap(c, line.text, w - pad * 2), lh = fs * 1.4, h = pad * 2 + (who ? fs * 1.5 : 0) + L.length * lh, y = bottom - h;
    this.panel(c, x, y, w, h);
    let yy = y + pad;
    if (who) { c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = '#8fc4ff'; c.fillText(who, x + pad, yy); yy += fs * 1.5; }
    c.font = `${who ? 400 : 'italic 400'} ${fs}px system-ui, sans-serif`; c.fillStyle = who ? '#f2e6cc' : 'rgba(230,220,200,.85)';
    L.forEach((l, i) => c.fillText(l, x + pad, yy + i * lh));
    return y;
  },
  // Màn chương: tên chương, mục tiêu, thua khi, luật, gia nhập; rồi hội thoại mở đầu từng câu (chạm để sang câu sau).
  intro(c, I, W, H, d, sl, sr, sb, pad) {
    const ch = I.ch, S = G.map, g = Txt.goal(S.goal), fs = 15 * d;
    c.fillStyle = 'rgba(2,3,8,.62)'; c.fillRect(0, 0, W, H);
    const w = Math.min(W - sl - sr - pad * 2, 460 * d), x = (W - w) / 2;
    const rows = [[T('intro.goal'), g.win], [T('intro.lose'), g.lose]], rt = this.rulesText(S.rules);
    if (rt) rows.push([T('intro.rules'), rt, 'rules']);
    if ((ch.join || []).length) rows.push([T('intro.join'), ch.join.map(id => this.speaker(id)).join(T('join.list'))]);
    c.font = `400 ${fs}px system-ui, sans-serif`;
    const wrapped = rows.map(([k, v, tag]) => [k, this.wrap(c, v, w - pad * 2 - 84 * d), tag]), lh = fs * 1.4;
    const h = pad * 2 + 34 * d + wrapped.reduce((a, [, L]) => a + L.length * lh + 4 * d, 0);
    const y = Math.max((R.safe ? R.safe[1] : 0) + 92 * d, H * .14);
    this.panel(c, x, y, w, h);
    c.font = `700 ${22 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; c.fillText(Txt.chapter(ch.id), x + pad, y + pad, w - pad * 2);
    let yy = y + pad + 34 * d;
    for (const [k, L, tag] of wrapped) {
      c.font = `600 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.8)'; c.fillText(k, x + pad, yy + 1 * d);
      c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = tag === 'rules' && S.rules.deadZone ? '#ff8f74' : '#f2e6cc';
      L.forEach((l, i) => c.fillText(l, x + pad + 84 * d, yy + i * lh)); yy += L.length * lh + 4 * d;
    }
    const lines = ch.intro || [], last = I.i >= lines.length - 1, bottom = H - sb - pad;
    const acts = last ? [[T('btn.enter'), 'vaotran']] : [[T('btn.skip'), 'vaotran'], [T('btn.next'), 'tiep']];
    this.row(c, acts, bottom, sl, sr, W, pad, d);
    if (lines.length) {
      const li = Math.min(I.i, lines.length - 1), ty = this.talk(c, { who: lines[li].who, text: Txt.line(ch.id, 'intro', li) }, bottom - 50 * d - pad * 2, W, d, sl, sr, pad);
      c.font = `400 ${12 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.6)'; c.textAlign = 'center';
      c.fillText(T('intro.progress', { i: li + 1, n: lines.length }), W / 2, ty - 18 * d); c.textAlign = 'left';
    }
  },
  // Kết quả trận: Thắng/Thua, lý do, số lượt, quân ta đã ngã, đã lưu; thắng thì hội thoại kết; rồi nút.
  result(c, O, W, H, d, sl, sr, sb, pad) {
    c.fillStyle = 'rgba(2,3,8,.5)'; c.fillRect(0, 0, W, H);
    const S = G.map, fs = 15 * d, w = Math.min(W - sl - sr - pad * 2, 460 * d), x = (W - w) / 2;
    const fell = S.units.filter(u => u.side === 'ta' && u.hp <= 0 && !u.escaped);
    const n = O.turns || S.turn, list = fell.map(u => u.dead ? T('result.deadMark', { who: Txt.unit(u) }) : Txt.unit(u)).join(T('join.list'));
    const info = [Txt.outcome(O, S), S.chapter ? T('result.chapterTurns', { ch: Txt.chapter(S.chapter), n }) : T('result.turns', { n }),
      fell.length ? T(fell.some(u => u.dead) ? 'result.fellDead' : 'result.retreated', { list }) : T('result.noneFell')];
    if (O.saved) info.push(this.savedText(O.saved));
    const h = pad * 2 + 40 * d + info.length * fs * 1.45, y = Math.max((R.safe ? R.safe[1] : 0) + 92 * d, H * .16);
    this.panel(c, x, y, w, h);
    c.font = `800 ${28 * d}px system-ui, sans-serif`; c.fillStyle = O.win ? '#8fc4ff' : '#ff8f74'; c.textAlign = 'center';
    c.fillText(T(O.win ? 'result.win' : 'result.lose'), W / 2, y + pad);
    c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc';
    info.forEach((l, i) => c.fillText(l, W / 2, y + pad + 40 * d + i * fs * 1.45, w - pad * 2)); c.textAlign = 'left';
    const bottom = H - sb - pad, Q = G.outro;
    if (Q && Q.i < Q.lines.length) {
      this.row(c, [[T('btn.skip'), 'boqua_ket'], [T('btn.next'), 'tiep_ket']], bottom, sl, sr, W, pad, d);
      this.talk(c, { who: Q.lines[Q.i].who, text: Txt.line(Q.ch, 'outro', Q.i) }, bottom - 50 * d - pad * 2, W, d, sl, sr, pad);
      return;
    }
    if (G.campaign) this.row(c, O.win ? (G.campaign.done ? [[T('btn.mainMenu'), 'manchinh']] : [[T('btn.mainMenu'), 'manchinh'], [T('btn.nextChapter'), 'chuongsau']]) : [[T('btn.mainMenu'), 'manchinh'], [T('btn.retry'), 'choilai']], bottom, sl, sr, W, pad, d);
  },
  // Gợi ý hướng dẫn của chương (tutorial.hints) theo trạng thái Play, chỉ trong tutorial.turns lượt đầu và khi đang tới lượt ta.
  tutorial() {
    const TU = G.chapter && G.chapter.tutorial, P = G.play; if (!TU || !P || P.over || P.levelUp || P.banner || P.battle || P.anim) return null;
    if (P.S.phase !== 'ta' || P.S.turn > TU.turns) return null;
    const k = P.mode === 'cho' ? 'cho' : P.mode === 'chon' ? (P.target ? 'dich' : 'chon') : P.mode === 'menu' ? (Play.targets(P).length ? 'menuDanh' : 'menu') : P.mode === 'muctieu' ? (P.fc ? 'dubao' : 'muctieu') : null;
    return (k && (TU.hints || []).includes(k)) ? Txt.hint(G.chapter.id, k) : null;
  },
  // Màn chính (tuần 5): Tiếp tục (nếu có bản lưu) · Chơi mới Casual / Classic. Bản lưu hỏng/khác phiên bản thì báo, không vỡ.
  title(c, TI, W, H, d) {
    c.fillStyle = 'rgba(2,3,8,.55)'; c.fillRect(0, 0, W, H);
    const bw = Math.min(W - 48 * d, 320 * d), bx = (W - bw) / 2, bh = 52 * d, gap = 12 * d;
    let y = H * .2;
    c.textAlign = 'center'; c.textBaseline = 'top';
    c.font = `700 ${40 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; c.fillText(T('game.title'), W / 2, y, W - 24 * d); y += 56 * d;   // tên dài (en) ép vừa bề ngang
    const C = G.campaign, ch = C && Save.chapterOf(C, DATA), info = [];
    if (TI.hasSave && ch) info.push(T('title.saveInfo', { ch: Txt.chapter(ch.id), mode: T(C.mode === 'classic' ? 'mode.classic' : 'mode.casual') }) + (TI.resumed ? T('title.resumed', { n: G.map.turn }) : ''));
    if (TI.done) info.push(T('title.done', { n: TI.lanterns }));
    for (const e of TI.codes || []) info.push(T('title.loadFail', { e: T('save.err.' + (e === 'version' ? 'version' : e === 'write' ? 'write' : 'corrupt')) }));
    c.font = `400 ${14 * d}px system-ui, sans-serif`;
    for (const l of info) { c.fillStyle = l[0] === '⚠' ? '#ff8f74' : 'rgba(230,220,200,.9)'; c.fillText(l, W / 2, y, W - 24 * d); y += 22 * d; }
    c.textAlign = 'left'; y += 16 * d;
    const btns = [];
    if (TI.hasSave) btns.push([T('btn.continue'), 'tieptuc', true]);
    for (const [m, label] of [['casual', T('btn.newCasual')], ['classic', T('btn.newClassic')]]) btns.push([TI.confirm === m ? T('btn.confirmWipe') : label, 'moi_' + m, !TI.hasSave && m === 'casual']);
    btns.push([T('ui.lang', { v: T('lang.name') }), 'ngonngu', false]);   // chọn ngôn ngữ ở màn chính (GDD 12.1), nhớ qua các lần chơi
    btns.push([T('btn.settings'), 'caidat', false]);
    for (const [label, act, main] of btns) { this.button(c, label, act, bx, y, bw, bh, main); y += bh + gap; }
    c.font = `400 ${12 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.7)'; c.textAlign = 'center';
    c.fillText(T('title.modeNote'), W / 2, y + 4 * d, W - 24 * d); c.textAlign = 'left';
  },
  // Một hàng nút canh phải, nằm trên mép `bottom`. Nút cuối là nút chính.
  row(c, acts, bottom, sl, sr, W, pad, d) {
    const n = acts.length, bh = 50 * d, bw = Math.min(140 * d, (W - sl - sr - pad * (n + 1)) / n), y = bottom - pad - bh;
    acts.forEach(([label, act], i) => this.button(c, label, act, W - sr - pad - (n - i) * bw - (n - 1 - i) * pad, y, bw, bh, i === n - 1));
  },
  // Thanh đổi vũ khí trên bảng dự báo: [◀]  Lửa đèn · 1/2  [▶]. Trả về mép trên mới.
  weaponBar(c, P, x, bottom, w, d) {
    const h = 46 * d, y = bottom - h - 6 * d, bw = 56 * d, i = P.wpns.indexOf(P.wpn) + 1;
    this.panel(c, x, y, w, h);
    this.button(c, '◀', 'vukhitruoc', x, y, bw, h, false); this.button(c, '▶', 'vukhisau', x + w - bw, y, bw, h, false);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f2e6cc'; c.font = `600 ${15 * d}px system-ui, sans-serif`;
    c.fillText(`${Txt.weapon(P.wpn)} · ${i}/${P.wpns.length}`, x + w / 2, y + h / 2 + d, w - bw * 2 - 12 * d);
    c.textAlign = 'left'; c.textBaseline = 'top';
    return y;
  },
  // Bảng dự báo dọc kiểu FE: cột trái = bên đánh (ta), giữa = tên dòng, cột phải = bên bị đánh. Canh đáy tại `bottom`; trả về chiều cao.
  // bv (khi phát lại): HP lấy theo HP đang hiện, có thanh máu tụt dần. wa: vũ khí bên đánh đang xem (mặc định món đang cầm).
  forecast(c, a, b, fc, x, bottom, w, d, bv, wa) {
    const wA = wa || a.weapon, wB = b.weapon;
    const A = fc.attacker, D = fc.defender, fs = 15 * d, lh = fs * 1.55, pad = 10 * d;
    const COL = { ta: '#8fc4ff', dich: '#ff8f74', npc: '#9fd98a' }, EFF = '#ffb347', DIM = 'rgba(200,190,170,.75)';
    const dash = '–', can = [A.canAttack, D.canCounter];
    const hasUses = A.uses !== null || D.uses !== null;
    const effLine = (s, u) => s.effective.map(id => { const r = DATA.weapons.effectiveness[id] || {}, p = [];
      if (r.hit) p.push(T('fc.effHit', { n: r.hit })); if (r.mtMult) p.push(T('fc.effMt', { n: r.mtMult })); if (r.dmgMult) p.push(T('fc.effDmg', { n: r.dmgMult }));
      return '▲ ' + Txt.eff(id) + ' ' + p.join(' '); }).join(' · ');
    const effs = [effLine(A), effLine(D)];
    const rows = [
      [T('stat.hp'), null],
      [T('fc.dmg'), s => s.dmg + ((s === A ? A.strikes : D.strikes) > 1 ? ' ×2' : ''), true],
      [T('fc.hit'), s => s.hit, true],
      [T('fc.crit'), s => s.crit],
    ];
    if (hasUses) rows.push([T('fc.uses'), s => s.uses === null ? dash : s.uses + '/' + (s === A ? wA : wB).maxUses]);
    // Hiệu ứng khi trúng của vũ khí (vd Sáo trúc −2 Thủ): ghi cạnh dòng khắc chế, kèm "(bản sau)" vì chạy thật ở tuần 8.
    const onHit = (w, s) => w && w.onHit && s ? T('fc.onHit', { fx: w.onHit.map(e => this.fxText(e)).join(', ') }) + ' ' + T('fc.pending') : '';
    [[wA, A.canAttack], [wB, D.canCounter]].forEach(([w, ok], i) => { const o = onHit(w, ok); if (o) effs[i] = effs[i] ? effs[i] + ' · ' + o : o; });
    const effH = effs.some(e => e) ? fs * 1.25 : 0;
    const h = pad * 2 + fs * 1.3 + fs * 1.15 + effH + rows.length * lh + (bv ? fs * .9 : 0), y = bottom - h;
    this.panel(c, x, y, w, h);
    const cl = x + w * .2, cm = x + w * .5, cr = x + w * .8, sideOf = u => COL[u.side] || '#fff';
    // Tên + vũ khí
    c.textBaseline = 'top';
    let yy = y + pad;
    c.font = `700 ${fs * 1.05}px system-ui, sans-serif`;
    c.fillStyle = sideOf(a); c.textAlign = 'left'; c.fillText(Txt.unit(a), x + pad, yy);
    c.fillStyle = sideOf(b); c.textAlign = 'right'; c.fillText(Txt.unit(b), x + w - pad, yy);
    yy += fs * 1.3; c.font = `400 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = DIM;
    c.textAlign = 'left'; c.fillText(bv && bv.skill ? Txt.skill(bv.skill) : wA ? Txt.weapon(wA) : dash, x + pad, yy, w / 2 - pad);
    c.textAlign = 'right'; c.fillText(wB ? Txt.weapon(wB) : dash, x + w - pad, yy, w / 2 - pad);
    yy += fs * 1.15;
    if (effH) {
      c.font = `600 ${fs * .78}px system-ui, sans-serif`; c.fillStyle = EFF;
      c.textAlign = 'left'; c.fillText(effs[0], x + pad, yy); c.textAlign = 'right'; c.fillText(effs[1], x + w - pad, yy); yy += effH;
    }
    // Vạch ngăn
    c.fillStyle = 'rgba(232,176,74,.3)'; c.fillRect(x + pad, yy - fs * .15, w - pad * 2, Math.max(1, d));
    c.textAlign = 'center';
    for (const [label, val, effCol] of rows) {
      const ty = yy + (lh - fs * 1.1) / 2;
      c.font = `400 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = DIM; c.fillText(label, cm, ty + fs * .12);
      [[A, a, cl, 0], [D, b, cr, 1]].forEach(([sd, u, cx, i]) => {
        let txt;
        if (!val) { const hp = bv ? bv.hp[u.uid] : u.hp; txt = hp + '/' + u.stats.hp; if (bv) this.hpBar(c, cx - w * .14, ty + fs * 1.18, w * .28, 4 * d, hp / u.stats.hp, sideOf(u)); }
        else txt = can[i] ? String(val(sd)) : dash;
        c.font = `700 ${fs * 1.1}px system-ui, sans-serif`;
        c.fillStyle = effCol && can[i] && sd.effective.length ? EFF : '#f2e6cc';
        c.fillText(txt, cx, ty);
      });
      yy += lh;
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
    for (const it of L.list) h += it.kind === 'lv' ? fs * 1.6 + rows * lh + pad * .4 : lh;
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
    }
    c.font = `400 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.7)'; c.textAlign = 'center';
    c.fillText(T('hint.tapContinue'), x + w / 2, yy); c.textAlign = 'left';
  },
  hpBar(c, x, y, w, h, k, col) {
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x, y, w, h);
    c.fillStyle = col; c.fillRect(x, y, w * Math.max(0, Math.min(1, k)), h);
  },
  // Số sát thương / "Trượt" / "Chí mạng!" bay lên trên đầu quân bị đánh.
  popups(c, bv, d) {
    for (const p of bv.pops) {
      const u = p.uid === bv.a.uid ? bv.a : bv.d, [sx, sy] = this.headOf(u), a = 1 - p.age * p.age, rise = p.age * 34 * d;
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
  _v: null,
  // Toạ độ màn hình (px thiết bị) trên đầu quân u.
  headOf(u) {
    const v = this._v || (this._v = new THREE.Vector3()), w = tileWorld(G.map, u.x, u.y);
    v.set(w.x, standY(G.map, u.x, u.y) + 3.4, w.z).project(R.cam);
    return [(v.x + 1) / 2 * R.dw, (1 - v.y) / 2 * R.dh];
  },
  button(c, label, act, x, y, w, h, main) {
    const d = R.dpr;
    c.fillStyle = main ? 'rgba(232,176,74,.92)' : 'rgba(8,10,16,.8)'; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(232,176,74,.85)'; c.lineWidth = Math.max(1, d * 1.2); c.strokeRect(x + .5, y + .5, w - 1, h - 1);
    c.font = `600 ${16 * d}px system-ui, sans-serif`; c.fillStyle = main ? '#1a1208' : '#ffd27a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(label, x + w / 2, y + h / 2 + d); c.textAlign = 'left'; c.textBaseline = 'top';
    this.btns.push({ x, y, w, h, act });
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
    c.fillText(this.bannerText(b), W / 2, y + h / 2 - (sub ? 9 * d : 0), W - 16 * d);
    if (sub) { c.font = `400 ${15 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(230,220,200,.85)'; c.fillText(sub, W / 2, y + h / 2 + 16 * d, W - 16 * d); }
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
  savedText(v) { return !v.ok ? T('save.err.write') : v.done ? T('save.done', { n: v.lanterns }) : T('save.next', { ch: Txt.chapter(v.next) }); },
  // Một hiệu ứng (kỹ năng / vũ khí, dạng dữ liệu skills.json) thành chữ ngắn.
  fxText(e) {
    const sg = v => (v > 0 ? '+' : '') + v;
    if (e.type === 'debuff' || e.type === 'buff') return T('fx.statMod', { stat: Txt.stat(e.stat), n: sg(e.amount), t: e.turns });
    if (e.type === 'status') return e.chance != null ? T('fx.statusChance', { p: e.chance, status: Txt.status(e.id), t: e.turns }) : T('fx.status', { status: Txt.status(e.id), t: e.turns });
    if (e.type === 'push') return T('fx.push', { n: e.dist });
    if (e.type === 'light') return T('fx.light', { n: e.radius });
    if (e.type === 'ignite') return T('fx.ignite', { t: e.turns });
    if (e.type === 'shield') return T('fx.shield', { n: e.amount });
    if (e.type === 'refresh') return T('fx.refresh');
    return e.type;
  },
  // ----- Kỹ năng (tuần 6 mục 2) -----
  NOTE_TIME: 1.8,
  // Bảng chọn kỹ năng ở vùng ngón cái: tiêu đề (tên quân · tài nguyên còn), mỗi kỹ năng một nút (tên · giá · mô tả ngắn); xám nếu thiếu tài nguyên / không có mục tiêu.
  skillMenu(c, P, W, H, d, sl, sr, sb, pad) {
    const u = P.unit, fs = 15 * d, w = Math.min(W - sl - sr - pad * 2, 420 * d), x = sl + pad, bh = 58 * d, gap = 8 * d;
    const res = Object.keys(u.resMax || {}).map(r => T('info.res', { name: Txt.res(r), a: (u.res || {})[r] | 0, b: u.resMax[r] })).join(' · ');
    const bottom = H - sb - pad, rowH = 50 * d + pad, list = P.skills, h = pad * 2 + fs * 1.4 + list.length * (bh + gap);
    const y = bottom - rowH - h;
    this.panel(c, x, y, w, h);
    c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = '#8fc4ff'; c.fillText(T('skill.menuTitle', { who: Txt.unit(u) }), x + pad, y + pad, w * .5);
    c.font = `600 ${fs * .85}px system-ui, sans-serif`; c.fillStyle = '#ffd27a'; c.textAlign = 'right'; c.fillText(res, x + w - pad, y + pad + 1 * d, w * .48); c.textAlign = 'left';
    let yy = y + pad + fs * 1.4;
    for (const k of list) {
      const bx = x + pad * .6, bw = w - pad * 1.2, why = !k.afford ? T('skill.noRes', { res: Txt.res(k.resource) }) : !k.targets ? T('skill.noTarget') : '';
      c.fillStyle = k.ok ? 'rgba(232,176,74,.16)' : 'rgba(255,255,255,.04)'; c.fillRect(bx, yy, bw, bh);
      c.strokeStyle = k.ok ? 'rgba(232,176,74,.85)' : 'rgba(200,190,170,.25)'; c.lineWidth = Math.max(1, d); c.strokeRect(bx + .5, yy + .5, bw - 1, bh - 1);
      c.font = `700 ${fs}px system-ui, sans-serif`; c.fillStyle = k.ok ? '#ffd27a' : 'rgba(200,190,170,.5)'; c.fillText(Txt.skill(k.id), bx + pad * .7, yy + 7 * d, bw * .6);
      c.font = `600 ${fs * .85}px system-ui, sans-serif`; c.textAlign = 'right'; c.fillStyle = k.ok ? '#f2e6cc' : 'rgba(200,190,170,.5)';
      c.fillText(T('skill.cost', { n: k.cost, res: Txt.res(k.resource) }), bx + bw - pad * .7, yy + 8 * d, bw * .38); c.textAlign = 'left';
      c.font = `400 ${fs * .78}px system-ui, sans-serif`; c.fillStyle = why ? '#ff8f74' : 'rgba(220,210,190,.8)';
      c.fillText(why || Txt.skillDesc(k.id), bx + pad * .7, yy + 7 * d + fs * 1.4, bw - pad * 1.4);
      if (k.ok) this.btns.push({ x: bx, y: yy, w: bw, h: bh, act: 'kn:' + k.id });
      yy += bh + gap;
    }
    this.row(c, [[T('btn.back'), 'quaylai']], bottom, sl, sr, W, pad, d);
  },
  // Dự báo kỹ năng: có sát thương → bảng dọc như đánh thường (1 đòn, không phản đòn); còn lại → tên kỹ năng, mục tiêu, giá, các hiệu ứng.
  skillForecast(c, P, x, bottom, w, d) {
    const u = P.unit, f = P.sfc, k = DATA.skills.skills[P.skill], tg = Core.unitAt(P.S, P.sAim.x, P.sAim.y);
    if (f.damage && tg) return this.forecast(c, u, tg, f.damage, x, bottom, w, d, false, { skill: P.skill });   // vũ khí tạm của kỹ năng: Txt.weapon ra tên kỹ năng
    const fs = 15 * d, pad = 10 * d, lines = [];
    lines.push([T('fc.cost'), T('skill.cost', { n: k.cost, res: Txt.res(k.resource) }) + `  (${(u.res[k.resource] | 0)} → ${(u.res[k.resource] | 0) - k.cost})`]);
    if (f.heal != null) lines.push([T('fc.heal'), '+' + f.heal + ' HP']);
    const fx = k.effects.filter(e => e.type !== 'damage' && e.type !== 'heal').map(e => this.fxText(e));
    if (fx.length) lines.push(['', fx.join(' · ') + ' ' + T('fc.pending')]);
    c.font = `400 ${fs * .9}px system-ui, sans-serif`;
    const wrapped = lines.map(([a, b]) => [a, this.wrap(c, b, w - pad * 2 - 70 * d)]), lh = fs * 1.35;
    const h = pad * 2 + fs * 1.4 + wrapped.reduce((s, [, L]) => s + L.length * lh, 0), y = bottom - h;
    this.panel(c, x, y, w, h);
    c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${fs * 1.05}px system-ui, sans-serif`; c.fillStyle = '#8fc4ff'; c.fillText(Txt.skill(P.skill), x + pad, y + pad, w * .5);
    c.textAlign = 'right'; c.fillStyle = tg ? ({ ta: '#8fc4ff', dich: '#ff8f74', npc: '#9fd98a' }[tg.side]) : 'rgba(200,190,170,.8)';
    c.fillText(tg ? Txt.unit(tg) : `(${P.sAim.x},${P.sAim.y})`, x + w - pad, y + pad, w * .45); c.textAlign = 'left';
    let yy = y + pad + fs * 1.4;
    for (const [a, L] of wrapped) {
      c.font = `600 ${fs * .8}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.8)'; c.fillText(a, x + pad, yy + 2 * d);
      c.font = `400 ${fs * .9}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc'; L.forEach((l, i) => c.fillText(l, x + pad + 70 * d, yy + i * lh)); yy += L.length * lh;
    }
    return h;
  },
  // Thông báo sau khi dùng kỹ năng không có trận (P.note): hồi máu / hiệu ứng chờ bản sau.
  noteText(P, n) {
    const u = P.S.units.find(o => o.uid === n.uid), who = u ? Txt.unit(u) : '', heal = (n.effects || []).find(e => e.type === 'heal');
    if (heal) { const t = P.S.units.find(o => o.uid === heal.target); return T('skill.healed', { who: t ? Txt.unit(t) : who, n: heal.amount }); }
    const pending = (n.effects || []).some(e => !e.applied);
    return T(pending ? 'skill.pending' : 'skill.used', { who, skill: Txt.skill(n.skill) });
  },
  speedLabel(P) { return P.ff === 0 ? T('speed.skip') : T('speed.x', { n: P.ff }); },
  // Chạm vào nút nào (toạ độ CSS px) → tên hành động hoặc null
  hit(cssX, cssY) {
    const k = R.dw / R.cssW, x = cssX * k, y = cssY * k;
    const b = this.btns.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); return b ? b.act : null;
  },
  // Dòng gợi ý theo trạng thái chọn/đi (Play)
  hint() {
    const P = G.play, n = Play.left(P);
    if (P.over) return T(G.campaign ? 'hint.over' : 'hint.overReload');
    if (P.levelUp) return T('hint.tapContinue');
    if (P.banner) return '';
    if (P.battle) return T('hint.battle');
    if (P.mode === 'kynang') return T('hint.skillList');
    if (P.mode === 'muctieu_kn') return T(P.sfc ? 'hint.skillConfirm' : 'hint.skillPick');
    if (P.mode === 'muctieu') return P.fc ? T(P.wpns.length > 1 ? 'hint.confirmSwap' : 'hint.confirm') : T('hint.pickFoe');
    if (P.mode === 'may') return T('hint.aiMoving', { side: Txt.side(P.S.phase === 'npc' ? 'npc' : 'dich') }) + (P.ff !== 1 ? (P.ff ? T('hint.ffX', { n: P.ff }) : T('hint.ffSkip')) : '');
    if (P.mode === 'di') return T('hint.walking');
    if (P.mode === 'menu') return T(Play.targets(P).length || Play.canSkill(P) ? 'hint.menuAct' : 'hint.menuWait');
    if (P.mode === 'chon') return T(P.target ? 'hint.goTap' : G.last === 'quaduoc' ? 'hint.passOnly' : 'hint.pickTile');
    return n ? T('hint.idle', { n: P.S.turn, k: n }) : T('hint.allDone', { n: P.S.turn });
  },
  describe(S, x, y) {
    const TR = Core.terrainOf(S, x, y, DATA), t = Core.tile(S, x, y), out = [];
    const cost = k => TR.cost[k] === null ? '✗' : TR.cost[k];
    const sg = v => (v > 0 ? '+' : '') + v;
    out.push(T('info.tile', { name: Txt.terrain(TR.id), x, y, h: t.h }));
    out.push(T('info.move', { bo: cost('bo'), nhe: cost('nhe'), bay: cost('bay'), thuy: cost('thuy') }));
    out.push(T('info.avoDef', { avo: sg(TR.avo), def: sg(TR.def) }) + (TR.heal ? T('info.heal', { n: TR.heal }) : ''));
    const u = Core.unitAt(S, x, y);
    if (u) { const s = u.stats, tl = Txt.title(u); out.push(T('info.unit', { name: Txt.unit(u), title: tl ? ' · ' + tl : '', side: T('sideShort.' + u.side), lv: u.lv, hp: u.hp, max: s.hp }) + (u.done ? T('info.done') : ''));
      out.push(['str', 'mag', 'skl', 'spd', 'lck', 'def', 'res', 'mov'].map(k => Txt.stat(k) + ' ' + s[k]).join(' '));
      const rs = Object.keys(u.resMax || {});   // tài nguyên kỹ năng (GDD 2.6): Dầu đèn 6/6 · Nhịp đàn 4/4
      if (rs.length) out.push(rs.map(r => T('info.res', { name: Txt.res(r), a: (u.res || {})[r] | 0, b: u.resMax[r] })).join(' · '));
      if (u.side === 'ta') {   // tuần 5: thanh EXP + hạng vũ khí (điểm tới hạng kế)
        const per = DATA.classes.expPerLevel || 100, max = u.lv >= Core.maxLv(DATA), RE = Core.rankExp(DATA);
        const rk = Object.keys(u.ranks || {}).map(ty => { const r = u.ranks[ty], nx = Core.RANKS[Core.RANKS.indexOf(r) + 1];
          return `${Txt.wtype(ty)} ${r}` + (nx ? ` ${(u.wexp && u.wexp[ty]) | 0}/${RE[nx]}` : ''); }).join(' · ');
        out.push({ t: max ? T('info.expMax') : T('info.exp', { a: u.exp, b: per }), bar: max ? 1 : u.exp / per });
        if (rk) out.push(T('info.ranks', { list: rk }));
      } }
    const k = Core.chestAt(S, x, y); if (k) out.push(T('info.chest', { item: Txt.item(k.item) }));
    return out;
  },
};
