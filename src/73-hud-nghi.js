// ===== Vân Đăng · HUD màn Nghỉ chân (GDD 9.3, 5.5, tuần 10 mục 4) =====
// UI một tay: nút ở vùng ngón cái, nút chính (Lên đường / xác nhận) nằm dưới cùng. Đọc G.rest + G.campaign; thao tác ở 89-nghi.
// Chạm nhân vật trong cảnh để nói chuyện. Túi đồ dùng lưới ô và bảng xem món.
function gearIcon(id) {
  const w = DATA.weapons.items[id];
  if (w) return 'wtype.' + w.type;
  return { thuoc: 'camp.potion', nuoc_gung: 'camp.herb', duoc: 'camp.torch' }[id] || 'camp.bag';
}
Object.assign(HUD, {
  restHead(c, W, d, sl, st, sr, pad) {
    const r = Save.restById(G.rest.id, DATA), C = G.campaign, fs = 14 * d, w = Math.min(W - sl - sr - pad * 2, 460 * d), x = (W - w) / 2, y = st + pad;
    const info = [T('nghi.kind.' + r.kind) + ' · ' + T('money.n', { n: C.money | 0 })];
    if (r.kind === 'lang') info.push(T('nghi.lanterns', { n: Save.lanterns(C) }));
    const away = Save.restParty(C, r).filter(p => p.away).map(p => Txt.unit(p.tpl)); if (away.length) info.push(T('nghi.away', { list: away.join(T('join.list')) }));
    const low = W > R.dh && R.cssH < this.SHORT_H;
    const lines = low ? [info.join(' · ')] : info;
    const h = pad * 1.4 + 24 * d + lines.length * fs * 1.35;
    this.campPanel(c, x, y, w, h, d); c.textBaseline = 'top'; c.textAlign = 'left';
    Icons.draw(c, 'map.lantern', x + pad, y + pad, 24 * d);
    const inset = pad + 35 * d;
    c.font = `700 ${19 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; this.fitText(c, T('nghi.' + r.id + '.title'), x + inset, y + pad * .7, w - inset - pad);
    c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc';
    lines.forEach((l, i) => this.fitText(c, l, x + inset, y + pad * .7 + 26 * d + i * fs * 1.35, w - inset - pad));
    return y + h;
  },
  rest(c, W, H, d, sl, st, sr, sb, pad) {
    const Q = G.rest, C = G.campaign, r = Save.restById(Q.id, DATA); if (!r) return;
    if (Q.view === 'card' && !G.promo) return this.loreCard(c, W, H, d, sl, st, sr, sb, pad);   // thẻ Sổ tay chiếm cả màn (74-so-tay)
    if (Q.view === 'member' && !G.promo) return this.restInventory(c, { W, d, sl, sr, pad, bottom: H - sb - pad }, C, Q, [[T('btn.back'), 'nghi_back']]);
    const top = this.restHead(c, W, d, sl, st, sr, pad) + (W > H && R.cssH < this.SHORT_H ? 2 : 8) * d, bottom = H - sb - pad, A = { W, H, d, sl, sr, pad, top, bottom };
    if (G.promo) { c.fillStyle = 'rgba(2,3,8,.62)'; c.fillRect(0, 0, W, H); this.promo(c, G.promo, W, H, d, sl, sr, sb, pad, st + pad, W > H); return; }
    const back = [[T('btn.back'), 'nghi_back']];
    if (Q.view === 'main') return this.restMain(c, A, r);
    if (Q.view === 'talks') {
      const who = Q.talkWho, rows = restTalks(who).map(t => ({
        label: t.kind === 'tale' ? T('nghi.talk.fireTale') : Txt.unit(t.who.find(p => p !== who) || who),
        sub: t.seen ? T('nghi.talk.seen') : null, icon: 'camp.talk', main: !t.seen, act: 'nghi_t:' + t.id,
      }));
      return this.list(c, A, T('nghi.talk.choose', { who: Txt.unit(who) }), null, rows, back);
    }
    if (Q.view === 'dialog') {
      const q = Q.talk, n = q.lines.length, i = Math.min(q.i, n - 1), last = i >= n - 1;
      this.restSpeaker(c, A, q.lines[i].who);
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
        return { label: T('nghi.team.line', { who: Txt.unit(m.tpl), cls: Txt.cls(cls), lv: m.lv }) + mark, sub: [Txt.stat('hp') + ' ' + m.stats.hp].concat(bag).join(' · '), icon: 'camp.team', dim: p.dead || p.away };
      });
      return this.list(c, A, T('nghi.team.title'), null, rows, back);
    }
    if (Q.view === 'bag') {
      const rows = Save.restParty(C, r).filter(p => !p.dead && !p.away).map(p => ({ label: Txt.unit(p.tpl), sub: Txt.cls(p.m.cls || DATA.units.templates[p.tpl].class), icon: 'camp.team', act: 'nghi_m:' + p.tpl }));
      return this.list(c, A, T('nghi.bag.title'), T('nghi.bag.pick'), rows, back, 2);
    }
    if (Q.view === 'shop') {
      let rows;
      if (Q.tab === 'sell') {
        rows = this.sellList(C, r).map(o => { const key = o.from + ':' + o.id; return { label: Txt.item(o.id), sub: Q.armed === key ? T('nghi.shop.sellAgain', { gain: o.gain }) : (o.from === 'convoy' ? T('nghi.convoy') : Txt.unit(o.from)) + ' · ' + T('money.n', { n: o.gain }), icon: gearIcon(o.id), act: 'nghi_s:' + key, main: Q.armed === key }; });
      } else rows = Save.shopList(C, r.shop, DATA).map(o => ({ label: Txt.item(o.id), sub: T('money.n', { n: o.price }), icon: gearIcon(o.id), dim: !o.afford, act: o.afford ? 'nghi_b:' + o.id : null }));
      return this.list(c, A, T('nghi.shop.title') + ' · ' + T(Q.tab === 'sell' ? 'nghi.btn.sell' : 'nghi.btn.buy'), Q.tab === 'sell' && !rows.length ? T('nghi.shop.empty') : T('money.n', { n: C.money | 0 }), rows,
        back.concat([[T(Q.tab === 'sell' ? 'nghi.btn.buy' : 'nghi.btn.sell'), 'nghi_tab']]));
    }
    if (Q.view === 'buyto') {
      const rows = ['convoy'].concat(Save.restParty(C, r).filter(p => !p.dead && !p.away).map(p => p.tpl)).filter(to => Save.buy(C, r.shop, Q.item, DATA, to).ok)
        .map(to => ({ label: to === 'convoy' ? T('nghi.convoy') : Txt.unit(to), icon: to === 'convoy' ? 'map.chest' : 'camp.team', act: 'nghi_to:' + to }));
      const w = DATA.weapons.items[Q.item], desc = w ? Txt.wtype(w.type) : Txt.itemDesc(Q.item);
      return this.list(c, A, Txt.item(Q.item), T('nghi.shop.to', { name: Txt.item(Q.item) }) + '\n' + desc, rows, back, 2);
    }
    if (Q.view === 'lore') return this.loreIndex(c, A, C, back);
  },
  counted(list) { const m = new Map(); for (const id of list) m.set(id, (m.get(id) || 0) + 1); return [...m]; },
  // Đồ bán được của đội có mặt + kho: [{ from, id, gain }] (mỗi cặp một dòng; bỏ vũ khí cuối cùng, đồ không bán được).
  sellList(C, r) {
    const out = [], add = (from, id) => { if (out.some(o => o.from === from && o.id === id)) return; const s = Save.sell(C, id, DATA, from); if (s.ok && s.gain > 0) out.push({ from, id, gain: s.gain }); };
    for (const id of C.convoy) add('convoy', id);
    for (const p of Save.restParty(C, r)) if (!p.dead && !p.away) for (const id of (p.m.items || []).concat((p.m.inventory || []).map(it => it.id))) add(p.tpl, id);
    return out;
  },
  campPanel(c, x, y, w, h, d) {
    c.fillStyle = '#111914f5'; c.fillRect(x, y, w, h);
    c.lineWidth = d; c.strokeStyle = '#75644a'; c.strokeRect(x + .5, y + .5, w - 1, h - 1);
    c.fillStyle = '#b8935b'; c.fillRect(x + 8 * d, y, Math.min(54 * d, w / 3), 2 * d);
  },
  campCard(c, o, x, y, w, h, d, vertical = false) {
    c.fillStyle = o.main ? '#33453a' : '#1d2823'; c.fillRect(x, y, w, h);
    c.strokeStyle = o.main ? '#dac394' : '#716752'; c.lineWidth = d; c.strokeRect(x + .5, y + .5, w - 1, h - 1);
    const size = Math.min(25 * d, h - 8 * d);
    c.save(); if (o.dim) c.globalAlpha = .62;
    Icons.draw(c, o.icon, vertical ? x + (w - size) / 2 : x + 8 * d,
      vertical ? y + 6 * d : y + (h - size) / 2, size);
    const tx = vertical ? x + w / 2 : x + size + 15 * d, tw = vertical ? w - 8 * d : w - size - 23 * d;
    c.textBaseline = 'middle'; c.textAlign = vertical ? 'center' : 'left';
    c.fillStyle = '#f5ead5'; c.font = `600 ${(vertical ? 12 : 14) * d}px system-ui, sans-serif`;
    this.fitText(c, o.label, tx, y + (vertical ? h - 13 * d : o.sub ? h * .32 : h / 2), tw);
    if (o.sub) {
      c.fillStyle = '#c4c6a9'; c.font = `500 ${12 * d}px system-ui, sans-serif`;
      this.fitText(c, o.sub, tx, y + h * .70, tw);
    }
    c.restore(); c.textAlign = 'left'; c.textBaseline = 'top';
    if (o.act) this.btns.push({ x, y, w, h, act: o.act });
  },
  restSpeaker(c, A, who) {
    const { d } = A, u = G.map.units.find(p => p.tpl === who), pos = u && unitScreen(u, 2.75);
    if (!pos || pos[1] * d < A.top + 14 * d) return;
    Icons.draw(c, 'camp.talk', pos[0] * d - 12 * d, pos[1] * d - 12 * d, 24 * d, '#ffe0a3');
  },
  restPeople(c, A, floor) {
    const { W, d, sl, sr, top } = A, labels = [];
    const talks = Save.talkList(G.campaign, DATA).filter(t => t.ok);
    const present = G.map.units.filter(u => u.hp > 0 && talks.some(t => t.who.includes(u.tpl)));
    const people = present.filter((u, i) => present.findIndex(v => v.tpl === u.tpl) === i)
      .map(u => ({ u, pos: unitScreen(u, 2.5) })).filter(o => o.pos)
      .sort((a, b) => a.pos[1] - b.pos[1]);
    for (const { u, pos } of people) {
      const label = Txt.unit(u), fresh = talks.some(t => t.who.includes(u.tpl) && !t.seen);
      const h = 44 * d, px = pos[0] * d, py = pos[1] * d;
      c.font = `600 ${13 * d}px system-ui, sans-serif`;
      const w = Math.max(76 * d, c.measureText(label).width + 44 * d);
      const x = clamp(px - w / 2, sl + 4 * d, W - sr - w - 4 * d);
      let y = clamp(py - h - 4 * d, top + 3 * d, Math.max(top + 3 * d, floor - h));
      while (labels.some(o => x < o.x + o.w + 6 * d && x + w + 6 * d > o.x && y < o.y + h + 6 * d && y + h + 6 * d > o.y)) y -= h + 6 * d;   // T13-1: cách ≥ 6 px
      // Giữ màn nhỏ gọn, chạm vào thân nhân vật luôn khả dụng.
      if (y < top) continue;
      c.beginPath(); c.moveTo(x + w / 2, y + h); c.lineTo(px, py + 5 * d);
      c.strokeStyle = '#dac394'; c.lineWidth = d; c.stroke();
      this.campCard(c, { label, icon: 'camp.talk', main: fresh, act: 'nghi_npc:' + u.tpl }, x, y, w, h, d);
      labels.push({ x, y, w });
    }
  },
  restMain(c, A, r) {
    const { W, d, sl, sr, pad, bottom } = A, C = G.campaign;
    const B = [
      { label: T('nghi.btn.team'), icon: 'camp.team', act: 'nghi_team' },
      { label: T('nghi.btn.bag'), icon: 'camp.bag', act: 'nghi_bag' },
      { label: T('nghi.btn.lore'), icon: 'camp.book', act: 'nghi_lore', main: Save.loreList(C, DATA).some(o => !o.seen) },
    ];
    if (r.shop) B.push({ label: T('nghi.btn.shop'), icon: 'camp.shop', act: 'nghi_shop' });
    if (this.promoList().some(e => e.ok)) B.push({ label: T('nghi.btn.promo'), icon: 'buff', act: 'thangclass' });
    B.push({ label: T('btn.leave'), icon: 'camp.road', act: 'nghi_di', main: true });
    const w = Math.min(W - sl - sr - pad * 2, 550 * d), x = sl + (W - sl - sr - w) / 2;
    const bgH = 61 * d, y = bottom - bgH, gap = 6 * d, cw = (w - gap * (B.length - 1)) / B.length;
    B.forEach((o, i) => this.campCard(c, o, x + i * (cw + gap), y, cw, bgH, d, true));
    if (Save.talkList(C, DATA).some(t => t.ok)) {
      this.restPeople(c, A, y - 32 * d);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${12 * d}px system-ui, sans-serif`;
      const hint = T('nghi.tapTalk'), hw = Math.min(w, c.measureText(hint).width + 26 * d);
      c.fillStyle = '#151e19ec'; c.fillRect(x + (w - hw) / 2, y - 27 * d, hw, 21 * d);
      c.fillStyle = '#f5ead5'; this.fitText(c, hint, x + w / 2, y - 16 * d, hw - 12 * d);
      c.textAlign = 'left'; c.textBaseline = 'top';
    }
  },
  restInventory(c, A, C, Q, back) {
    const { W, d, sl, sr, pad, bottom } = A;
    const m = C.party.find(p => p.tpl === Q.who);
    const inv = m.inventory || [], items = m.items || [], stored = Q.area === 'convoy';
    const w = Math.min(W - sl - sr - pad * 2, 590 * d), x = sl + (W - sl - sr - w) / 2;
    const inner = w - pad * 2, gap = 6 * d, tall = inner < 490 * d;
    const wm = DATA.items.weaponMax || 5, im = Core.bagMax(DATA);
    const cols = Math.max(2, Math.min(8, Math.floor((inner + gap) / (49 * d))));
    const contents = this.counted(C.convoy.filter(id => DATA.weapons.items[id] || Core.isItem(id, DATA)));
    const pages = stored ? Math.max(1, Math.ceil(contents.length / cols)) : 1;
    Q.page = clamp(Q.page | 0, 0, pages - 1);
    const rows = stored ? 1 : tall ? 2 : 1;
    const h = pad * 2 + (125 + rows * 65) * d;
    const y = bottom - 50 * d - pad - h, x0 = x + pad;
    this.campPanel(c, x, y, w, h, d);
    c.fillStyle = '#f8e7bc'; c.font = `700 ${19 * d}px system-ui, sans-serif`; c.textBaseline = 'top';
    this.fitText(c, Txt.unit(Q.who), x0, y + pad, inner);
    const tabs = [
      { label: T('nghi.inventory.carried'), icon: 'camp.bag', act: 'nghi_area:bag', main: !stored },
      { label: T('nghi.convoy'), icon: 'map.chest', act: 'nghi_area:convoy', main: stored },
    ];
    const tabY = y + pad + 27 * d, gridY = tabY + 50 * d;
    tabs.forEach((o, i) => this.campCard(c, o, x0 + i * (inner + gap) / 2, tabY, (inner - gap) / 2, 44 * d, d));
    const tile = (o, tx, ty, width) => {
      const hh = 44 * d, picked = o && o.key === Q.slot;
      c.fillStyle = picked ? '#3f5040' : o ? '#28362f' : '#171f1c';
      c.fillRect(tx, ty, width, hh); c.strokeStyle = picked ? '#f2cb81' : '#655e4f';
      c.lineWidth = d; c.strokeRect(tx + .5, ty + .5, width - 1, hh - 1);
      if (!o) return;
      Icons.draw(c, gearIcon(o.id), tx + (width - 28 * d) / 2, ty + 7 * d, 28 * d);
      if (o.equipped) { c.fillStyle = '#cbe1a8'; c.fillRect(tx + 4 * d, ty + 4 * d, 4 * d, 4 * d); }
      if (o.n > 1) {
        c.font = `700 ${12 * d}px system-ui, sans-serif`; c.textAlign = 'right'; c.textBaseline = 'bottom';
        c.fillStyle = '#fff2ca'; c.fillText('×' + o.n, tx + width - 3 * d, ty + hh - 2 * d);
        c.textAlign = 'left'; c.textBaseline = 'top';
      }
      this.btns.push({ x: tx, y: ty, w: width, h: hh, act: 'nghi_slot:' + o.key });
    };
    const title = (label, tx, ty) => {
      c.font = `600 ${12 * d}px system-ui, sans-serif`; c.fillStyle = '#d8c7a8';
      c.fillText(label, tx, ty);
    };
    let entries;
    if (stored) {
      entries = contents.slice(Q.page * cols, (Q.page + 1) * cols).map(([id, n]) => ({ id, n, key: 'k:' + id }));
      title(contents.length ? T('nghi.page', { i: Q.page + 1, n: pages }) : T('nghi.inventory.empty'), x0, gridY);
      const tw = Math.min(68 * d, (inner - (cols - 1) * gap) / cols);
      for (let i = 0; i < cols; i++) tile(entries[i], x0 + i * (tw + gap), gridY + 16 * d, tw);
    } else {
      const weapons = inv.map((it, i) => ({ id: it.id, uses: it.uses, index: i, equipped: i === (m.slot | 0), key: 'w:' + i }));
      const bag = items.map((id, i) => ({ id, key: 'i:' + i }));
      entries = weapons.concat(bag);
      const groups = [[weapons, wm, 'weapons'], [bag, im, 'items']];
      const wideTile = (inner - (wm + im) * gap) / (wm + im);
      groups.forEach(([slots, n, name], group) => {
        const tx = x0 + (group && !tall ? wm * (wideTile + gap) + gap : 0), ty = gridY + (tall ? group * 65 * d : 0);
        title(T('nghi.inventory.' + name) + ' · ' + slots.length + '/' + n, tx, ty);
        const tw = tall ? Math.min(64 * d, (inner - (n - 1) * gap) / n) : wideTile;
        for (let i = 0; i < n; i++) tile(slots[i], tx + i * (tw + gap), ty + 16 * d, tw);
      });
    }
    const o = entries.find(e => e.key === Q.slot);
    const detailY = gridY + rows * 65 * d;
    if (o) {
      const weapon = DATA.weapons.items[o.id], bw = Math.min(140 * d, inner * .41);
      this.campCard(c, {
        label: Txt.item(o.id), icon: gearIcon(o.id),
        sub: weapon ? (o.uses != null && weapon.uses ? T('nghi.inventory.durability', { n: o.uses, m: weapon.uses }) : Txt.wtype(weapon.type)) : Txt.itemDesc(o.id),
      }, x0, detailY, inner - bw - gap, 44 * d, d);
      this.campCard(c, {
        label: T(stored ? 'nghi.inventory.take' : 'nghi.inventory.deposit'),
        icon: stored ? 'camp.bag' : 'map.chest', main: true,
        act: (stored ? 'nghi_gv:' : 'nghi_st:') + o.id + (o.index == null ? '' : ':' + o.index),
      }, x0 + inner - bw, detailY, bw, 44 * d, d);
    } else title(T('nghi.inventory.choose'), x0, detailY + 13 * d);
    this.row(c, pages > 1 ? [['◀', 'nghi_prev'], ['▶', 'nghi_next'], ...back] : back, bottom, sl, sr, W, pad, d);
  },
  // Bảng danh sách: tiêu đề + dòng phụ ('\n' ngắt đoạn, tự xuống dòng) + dòng { label, act (null = mờ), main } | { text: [dòng đậm, dòng nhỏ], dim };
  // hàng nút `back` ở đáy; nhiều dòng quá thì chia trang (nút ◀ ▶). cols: số cột mong muốn ở màn dọc.
  list(c, A, title, sub, rows, back, cols) {
    const { W, H, d, sl, sr, pad, top, bottom } = A, Q = A.state || G.rest;
    const low = W > H && R.cssH < this.SHORT_H;
    const fs = 14 * d, lh = fs * (low ? 1.2 : 1.4), rh = (low ? 44 : 46) * d, gap = 6 * d;
    const titleH = (low ? 24 : 28) * d;
    const w = Math.min(W - sl - sr - pad * 2, (W > H ? 640 : 460) * d), x = (W - w) / 2, nc = W > H ? 2 : cols && rows.length > 5 ? cols : 1, cw = (w - pad * 2 - gap * (nc - 1)) / nc;
    c.font = `400 ${fs}px system-ui, sans-serif`;
    const S = []; if (sub) for (const part of sub.split('\n')) S.push(...this.wrap(c, part, w - pad * 2));
    const headH = pad + titleH + S.length * lh + 4 * d, floor = bottom - 50 * d - pad * 2;   // đáy bảng: trên hàng nút Quay lại
    const room = floor - top - headH - pad;
    let per = Math.max(1, Math.floor((room + gap) / (rh + gap))) * nc, pages = 1;
    if (rows.length > per) { if (!low) per = Math.max(1, Math.floor((room - rh - gap + gap) / (rh + gap))) * nc; pages = Math.ceil(rows.length / per); }
    Q.page = Math.max(0, Math.min(pages - 1, Q.page | 0));
    const part = rows.slice(Q.page * per, (Q.page + 1) * per), nr = Math.ceil(part.length / nc);
    const h = headH + nr * (rh + gap) + (pages > 1 && !low ? rh + gap : 0) + pad - gap, y = Math.max(top, floor - h);
    if (rows.some(o => o.icon)) this.campPanel(c, x, y, w, h, d);
    else this.panel(c, x, y, w, h);
    c.textBaseline = 'top'; c.textAlign = 'left';
    c.font = `700 ${18 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; this.fitText(c, low && pages > 1 ? title + ' · ' + T('nghi.page', { i: Q.page + 1, n: pages }) : title, x + pad, y + pad, w - pad * 2);
    c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = 'rgba(230,220,200,.92)'; S.forEach((l, i) => this.fitText(c, l, x + pad, y + pad + titleH + i * lh, w - pad * 2));
    const y0 = y + headH;
    part.forEach((o, i) => {
      const xx = x + pad + (i % nc) * (cw + gap), yy = y0 + ((i / nc) | 0) * (rh + gap);
      if (o.icon) return this.campCard(c, o, xx, yy, cw, rh, d);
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
    if (low && pages > 1) {
      return this.row(c, [['◀', 'nghi_prev'], ['▶', 'nghi_next'], ...back], bottom, sl, sr, W, pad, d);
    }
    if (pages > 1) {
      const yy = y0 + nr * (rh + gap), bw = 64 * d;
      this.button(c, '◀', 'nghi_prev', x + pad, yy, bw, rh, false); this.button(c, '▶', 'nghi_next', x + w - pad - bw, yy, bw, rh, false);
      c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(T('nghi.page', { i: Q.page + 1, n: pages }), x + w / 2, yy + rh / 2); c.textAlign = 'left'; c.textBaseline = 'top';
    }
    this.row(c, back, bottom, sl, sr, W, pad, d);
  },
});
