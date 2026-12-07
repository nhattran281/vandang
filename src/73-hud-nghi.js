// ===== Vân Đăng · HUD màn Nghỉ chân (GDD 9.3, 5.5, tuần 10 mục 4) =====
// UI một tay: nút ở vùng ngón cái, nút chính (Lên đường / xác nhận) nằm dưới cùng. Đọc G.rest + G.campaign; thao tác ở 89-nghi.
// Danh sách (trò chuyện, đội, túi, cửa hàng, sổ tay) dùng chung list(): bảng dựng từ đáy lên, tự chia trang; màn ngang chia 2 cột.
const chanDungSoTay = new Map();
function anhSoTay(tpl) {
  const src = DATA.chan_dung_quai?.[tpl];
  if (!src) return null;
  if (!chanDungSoTay.has(tpl)) {
    const img = new Image();
    img.src = src;
    chanDungSoTay.set(tpl, img);
  }
  const img = chanDungSoTay.get(tpl);
  return img.complete && img.naturalWidth ? img : null;
}

Object.assign(HUD, {
  restHead(c, W, d, sl, st, sr, pad) {
    const r = Save.restById(G.rest.id, DATA), C = G.campaign, fs = 14 * d, w = Math.min(W - sl - sr - pad * 2, 460 * d), x = (W - w) / 2, y = st + pad;
    const info = [T('nghi.kind.' + r.kind) + ' · ' + T('money.n', { n: C.money | 0 })];
    if (r.kind === 'lang') info.push(T('nghi.lanterns', { n: Save.lanterns(C) }));
    const away = Save.restParty(C, r).filter(p => p.away).map(p => Txt.unit(p.tpl)); if (away.length) info.push(T('nghi.away', { list: away.join(T('join.list')) }));
    const h = pad * 1.4 + 24 * d + info.length * fs * 1.35;
    this.panel(c, x, y, w, h); c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${19 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; this.fitText(c, T('nghi.' + r.id + '.title'), x + pad, y + pad * .7, w - pad * 2);
    c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc';
    info.forEach((l, i) => this.fitText(c, l, x + pad, y + pad * .7 + 26 * d + i * fs * 1.35, w - pad * 2));
    return y + h;
  },
  rest(c, W, H, d, sl, st, sr, sb, pad) {
    const Q = G.rest, C = G.campaign, r = Save.restById(Q.id, DATA); if (!r) return;
    const top = this.restHead(c, W, d, sl, st, sr, pad) + 8 * d, bottom = H - sb - pad, A = { W, H, d, sl, sr, pad, top, bottom };
    if (G.promo) { c.fillStyle = 'rgba(2,3,8,.62)'; c.fillRect(0, 0, W, H); this.promo(c, G.promo, W, H, d, sl, sr, sb, pad, st + pad, W > H); return; }
    const back = [[T('btn.back'), 'nghi_back']];
    if (Q.view === 'main') return this.restMain(c, A, r);
    if (Q.view === 'talks') {
      const L = Save.talkList(C, DATA).filter(t => t.why !== 'who'), left = Math.max(0, Save.talkMax(DATA) - L.filter(t => t.kind === 'talk' && t.seen).length);
      const rows = L.map(t => ({ label: (t.kind === 'tale' ? T('nghi.talk.fireTale') : T('nghi.talk.pair', { a: Txt.unit(t.who[0]), b: Txt.unit(t.who[1]) })) + (t.seen ? ' · ' + T('nghi.talk.seen') : ''), act: t.ok ? 'nghi_t:' + t.id : null }));
      return this.list(c, A, T('nghi.talk.title'), L.length ? T('nghi.talk.left', { n: left }) : T('nghi.talk.none'), rows, back);
    }
    if (Q.view === 'dialog') {
      const q = Q.talk, n = q.lines.length, i = Math.min(q.i, n - 1), last = i >= n - 1;
      this.row(c, last ? [[T('btn.close'), 'nghi_xong']] : [[T('btn.skip'), 'nghi_xong'], [T('btn.next'), 'nghi_tiep']], bottom, sl, sr, W, pad, d);
      const ty = this.talk(c, { who: q.lines[i].who, text: T(q.key + '.' + i) }, bottom - 50 * d - pad * 2, W, d, sl, sr, pad);
      c.font = `400 ${12 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(230,220,200,.85)'; c.textAlign = 'center';
      c.fillText(T('intro.progress', { i: i + 1, n }), W / 2, ty - 18 * d); c.textAlign = 'left';
      return;
    }
    if (Q.view === 'team') {
      const rows = Save.restParty(C, r).map(p => {
        const m = p.m, cls = m.cls || DATA.units.templates[m.tpl].class, mark = p.dead ? ' — ' + T('nghi.team.dead') : p.away ? ' — ' + T('nghi.team.away') : '';
        const bag = (m.inventory || []).map(it => Txt.weapon(it.id)).concat((m.items || []).map(Txt.item));
        return { text: [T('nghi.team.line', { who: Txt.unit(m.tpl), cls: Txt.cls(cls), lv: m.lv }) + mark, [Txt.stat('hp') + ' ' + m.stats.hp].concat(bag).join(' · ')], dim: p.dead || p.away };
      });
      return this.list(c, A, T('nghi.team.title'), null, rows, back);
    }
    if (Q.view === 'bag') {
      const rows = Save.restParty(C, r).filter(p => !p.dead && !p.away).map(p => ({ label: Txt.unit(p.tpl), act: 'nghi_m:' + p.tpl }));
      return this.list(c, A, T('nghi.bag.title'), T('nghi.bag.pick'), rows, back, 2);
    }
    if (Q.view === 'member') {
      const m = C.party.find(p => p.tpl === Q.who), inv = m.inventory || [], items = m.items || [];
      const rows = inv.map(it => it.id).concat(items).map((id, i) => ({ label: T('nghi.bag.has', { name: Txt.item(id) }), act: 'nghi_st:' + i + ':' + id, main: true }));
      for (const [id, n] of this.counted(C.convoy.filter(id => DATA.weapons.items[id] || Core.isItem(id, DATA)))) rows.push({ label: T('nghi.bag.store', { name: Txt.item(id) }) + (n > 1 ? ' ×' + n : ''), act: 'nghi_gv:' + id });
      const sub = T('nghi.bag.count', { who: Txt.unit(Q.who), w: inv.length, wm: (DATA.items && DATA.items.weaponMax) || 5, i: items.length, im: Core.bagMax(DATA) }) + '\n' + T('nghi.bag.hint');
      return this.list(c, A, T('nghi.bag.title'), sub, rows, back);
    }
    if (Q.view === 'shop') {
      let rows;
      if (Q.tab === 'sell') {
        rows = this.sellList(C, r).map(o => { const key = o.from + ':' + o.id; return { label: Q.armed === key ? T('nghi.shop.sellAgain', { gain: o.gain }) : T('nghi.shop.sellRow', { name: Txt.item(o.id), who: o.from === 'convoy' ? T('nghi.convoy') : Txt.unit(o.from), gain: o.gain }), act: 'nghi_s:' + key, main: Q.armed === key }; });
      } else rows = Save.shopList(C, r.shop, DATA).map(o => ({ label: T(o.afford ? 'nghi.shop.buyRow' : 'nghi.shop.poor', { name: Txt.item(o.id), price: o.price }), act: o.afford ? 'nghi_b:' + o.id : null }));
      return this.list(c, A, T('nghi.shop.title') + ' · ' + T(Q.tab === 'sell' ? 'nghi.btn.sell' : 'nghi.btn.buy'), Q.tab === 'sell' && !rows.length ? T('nghi.shop.empty') : T('money.n', { n: C.money | 0 }), rows,
        back.concat([[T(Q.tab === 'sell' ? 'nghi.btn.buy' : 'nghi.btn.sell'), 'nghi_tab']]));
    }
    if (Q.view === 'buyto') {
      const rows = ['convoy'].concat(Save.restParty(C, r).filter(p => !p.dead && !p.away).map(p => p.tpl)).filter(to => Save.buy(C, r.shop, Q.item, DATA, to).ok)
        .map(to => ({ label: to === 'convoy' ? T('nghi.convoy') : Txt.unit(to), act: 'nghi_to:' + to }));
      const w = DATA.weapons.items[Q.item], desc = w ? Txt.wtype(w.type) : Txt.itemDesc(Q.item);
      return this.list(c, A, Txt.item(Q.item), T('nghi.shop.to', { name: Txt.item(Q.item) }) + '\n' + desc, rows, back, 2);
    }
    if (Q.view === 'lore') {
      const rows = Save.loreList(C, DATA).map(o => ({ label: o.seen ? T('lore.' + o.id + '.title') : T('nghi.lore.new', { name: T('lore.' + o.id + '.title') }), act: 'nghi_c:' + o.id }));
      return this.list(c, A, T('nghi.lore.title'), rows.length ? null : T('nghi.lore.empty'), rows, back, 2);
    }
    if (Q.view === 'card') {
      const card = DATA.nghi_chan.cards[Q.card];
      return this.list(c, A, T('lore.' + Q.card + '.title'), T('nghi.lore.kind.' + card.kind) + '\n' + T('lore.' + Q.card + '.text'), [], back, 1, anhSoTay(card.tpl));
    }
  },
  counted(list) { const m = new Map(); for (const id of list) m.set(id, (m.get(id) || 0) + 1); return [...m]; },
  // Đồ bán được của đội có mặt + kho: [{ from, id, gain }] (mỗi cặp một dòng; bỏ vũ khí cuối cùng, đồ không bán được).
  sellList(C, r) {
    const out = [], add = (from, id) => { if (out.some(o => o.from === from && o.id === id)) return; const s = Save.sell(C, id, DATA, from); if (s.ok && s.gain > 0) out.push({ from, id, gain: s.gain }); };
    for (const id of C.convoy) add('convoy', id);
    for (const p of Save.restParty(C, r)) if (!p.dead && !p.away) for (const id of (p.m.items || []).concat((p.m.inventory || []).map(it => it.id))) add(p.tpl, id);
    return out;
  },
  restMain(c, A, r) {
    const { W, d, sl, sr, pad, bottom } = A, C = G.campaign;
    const talks = Save.talkList(C, DATA).filter(t => t.ok && !t.seen).length, cards = Save.loreList(C, DATA).filter(o => !o.seen).length, pn = this.promoList().filter(e => e.ok).length;
    const tag = (k, n) => T(k) + (n ? ' •' : '');
    const B = [[tag('nghi.btn.talk', talks), 'nghi_talk']];
    if (r.shop) B.push([T('nghi.btn.shop'), 'nghi_shop']);
    B.push([tag('nghi.btn.lore', cards), 'nghi_lore'], [T('nghi.btn.team'), 'nghi_team'], [T('nghi.btn.bag'), 'nghi_bag']);
    if (pn) B.push([T('nghi.btn.promo') + ' (' + pn + ')', 'thangclass']);
    const w = Math.min(W - sl - sr - pad * 2, 460 * d), x = (W - w) / 2, gap = 8 * d, bh = 48 * d, cols = 3, rows = Math.ceil(B.length / cols);
    const h = (rows + 1) * bh + rows * gap, y = bottom - h;
    B.forEach(([label, act], i) => {
      const row = (i / cols) | 0, n = Math.min(cols, B.length - row * cols), cw = (w - gap * (n - 1)) / n;   // hàng cuối ít nút thì giãn đều
      this.button(c, label, act, x + (i % cols) * (cw + gap), y + row * (bh + gap), cw, bh, false);
    });
    this.button(c, T('btn.leave'), 'nghi_di', x, y + rows * (bh + gap), w, bh, true);
  },
  // Bảng danh sách: tiêu đề + dòng phụ ('\n' ngắt đoạn, tự xuống dòng) + dòng { label, act (null = mờ), main } | { text: [dòng đậm, dòng nhỏ], dim };
  // hàng nút `back` ở đáy; nhiều dòng quá thì chia trang (nút ◀ ▶). cols: số cột mong muốn ở màn dọc.
  list(c, A, title, sub, rows, back, cols, portrait = null) {
    const { W, H, d, sl, sr, pad, top, bottom } = A, fs = 14 * d, lh = fs * 1.4, rh = 46 * d, gap = 6 * d;
    const w = Math.min(W - sl - sr - pad * 2, (W > H ? 640 : 460) * d), x = (W - w) / 2, nc = W > H ? 2 : cols && rows.length > 5 ? cols : 1, cw = (w - pad * 2 - gap * (nc - 1)) / nc;
    c.font = `400 ${fs}px system-ui, sans-serif`;
    const inner = w - pad * 2, floor = bottom - 50 * d - pad * 2;   // đáy bảng: trên hàng nút Quay lại
    const lines = width => sub ? sub.split('\n').flatMap(part => this.wrap(c, part, width)) : [];
    const textTop = pad + 28 * d, artRoom = floor - top - textTop - pad - 4 * d;
    let S = lines(inner), artW = 0, artH = 0, side = false;
    if (portrait && artRoom > 0) {
      const ratio = portrait.naturalWidth / portrait.naturalHeight;
      side = W > H || artRoom - S.length * lh < 104 * d;
      const maxW = side ? Math.min(136 * d, inner * .29, artRoom * ratio)
        : Math.min(176 * d, inner, Math.max(0, artRoom - S.length * lh - gap) * ratio);
      if (maxW >= 48 * d) {
        const wrapped = side ? lines(inner - maxW - pad) : S;
        if (wrapped.length * lh <= artRoom) {
          artW = maxW; artH = artW / ratio; S = wrapped;
        }
      }
    }
    const headH = textTop + 4 * d + (side ? Math.max(S.length * lh, artH) : S.length * lh + (artH ? artH + gap : 0));
    const room = floor - top - headH - pad;
    let per = Math.max(1, Math.floor((room + gap) / (rh + gap))) * nc, pages = 1;
    if (rows.length > per) { per = Math.max(1, Math.floor((room - rh - gap + gap) / (rh + gap))) * nc; pages = Math.ceil(rows.length / per); }
    G.rest.page = Math.max(0, Math.min(pages - 1, G.rest.page | 0));
    const part = rows.slice(G.rest.page * per, (G.rest.page + 1) * per), nr = Math.ceil(part.length / nc);
    const h = headH + nr * (rh + gap) + (pages > 1 ? rh + gap : 0) + pad - gap, y = Math.max(top, floor - h);
    this.panel(c, x, y, w, h); c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${18 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; this.fitText(c, title, x + pad, y + pad, w - pad * 2);
    const bodyY = y + textTop, textY = bodyY + (!side && artH ? artH + gap : 0);
    const inset = side && artW ? artW + pad : 0;
    if (artW) {
      const artX = side ? x + pad : x + (w - artW) / 2;
      c.drawImage(portrait, artX, bodyY, artW, artH);
      c.strokeStyle = '#735a35'; c.strokeRect(artX, bodyY, artW, artH);
    }
    c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = 'rgba(230,220,200,.92)';
    S.forEach((l, i) => this.fitText(c, l, x + pad + inset, textY + i * lh, inner - inset));
    const y0 = y + headH;
    part.forEach((o, i) => {
      const xx = x + pad + (i % nc) * (cw + gap), yy = y0 + ((i / nc) | 0) * (rh + gap);
      if (o.act) return this.button(c, o.label, o.act, xx, yy, cw, rh, !!o.main);
      c.textBaseline = 'top'; c.textAlign = 'left';
      if (o.text) {
        c.font = `600 ${fs}px system-ui, sans-serif`; c.fillStyle = o.dim ? 'rgba(200,190,170,.55)' : '#ffd27a'; this.fitText(c, o.text[0], xx, yy + 4 * d, cw);
        c.font = `400 ${12.5 * d}px system-ui, sans-serif`; c.fillStyle = o.dim ? 'rgba(200,190,170,.5)' : '#f2e6cc';
        this.wrap(c, o.text[1], cw).slice(0, 2).forEach((l, j) => this.fitText(c, l, xx, yy + 4 * d + lh + j * 15 * d, cw));
      } else {
        c.strokeStyle = 'rgba(200,190,170,.3)'; c.strokeRect(xx + .5, yy + .5, cw - 1, rh - 1);
        c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.55)'; c.textAlign = 'center'; c.textBaseline = 'middle'; this.fitText(c, o.label, xx + cw / 2, yy + rh / 2, cw - 8 * d);
      }
    });
    c.textAlign = 'left'; c.textBaseline = 'top';
    if (pages > 1) {
      const yy = y0 + nr * (rh + gap), bw = 64 * d;
      this.button(c, '◀', 'nghi_prev', x + pad, yy, bw, rh, false); this.button(c, '▶', 'nghi_next', x + w - pad - bw, yy, bw, rh, false);
      c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(T('nghi.page', { i: G.rest.page + 1, n: pages }), x + w / 2, yy + rh / 2); c.textAlign = 'left'; c.textBaseline = 'top';
    }
    this.row(c, back, bottom, sl, sr, W, pad, d);
  },
});
