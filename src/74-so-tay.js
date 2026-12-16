// ===== Vân Đăng · Sổ tay dân gian: thẻ có hình (GDD 9.3, tuần 12) — CHỈ phần vẽ + điều hướng =====
// Mở từ Nghỉ chân (G.rest) hoặc màn chính (G.title.book). Bố cục dọc: hình 40% trên · tên · tên ở ngôn ngữ kia · dòng đỏ · chữ + bảng (cuộn) · nút.
// Màn ngang: hình bên trái, chữ bên phải. Quái = chân dung mô hình 3D trong game (WebGL, vẽ vào đúng ô hình dưới #hud, chỗ đó HUD để trong suốt);
// lễ / tục / tích = khung chữ tạm (chỗ của tranh khắc gỗ sau này). Màn chính chỉ đọc: không đổi bản lưu.

const bookState = () => G.battleBook || (G.title ? G.title.book : G.rest);
function bookCampaign() {
  if (G.title) return G.title.C;
  const C = G.campaign, S = G.map, id = DATA.dan_gian.legends[S?.chapter]?.boss;
  if (!G.battleBook || !id || !S.legend?.seen && !S.legend?.solved) return C;
  const record = S.legend.solved ? [...C.record, { chapter: S.chapter, legend: true }] : C.record;
  return { ...C, record, legendSeen: [...(C.legendSeen || []), id] };
}
// Thẻ vừa nhận từ kỷ vật trong phiên này (đọc xong thì bản lưu không còn ghi).
const BOOK_RELIC = new Set();
function bookOpen(id) {
  const C = bookCampaign(), more = { card: id, scroll: 0 };
  if ((C.unreadRelics || []).includes(id)) BOOK_RELIC.add(id);
  if (!G.title && !G.battleBook) { const res = Save.readLore(C, id, DATA); if (!res.ok) { restErr(res.code); return false; } restSave(res.C); return restGo('card', more); }
  if (!Save.loreList(C, DATA).some(o => o.id === id)) return false;
  Object.assign(bookState(), more, { view: 'card' }); return true;
}
function bookStep(k) {
  const ids = Save.loreList(bookCampaign(), DATA).map(o => o.id), i = ids.indexOf(bookState().card);
  return i < 0 ? false : bookOpen(ids[(i + k + ids.length) % ids.length]);
}
// Thao tác khi Sổ tay mở từ màn chính.
function bookAction(act) {
  const Q = bookState();
  if (act.startsWith('nghi_c:')) return bookOpen(act.slice(7));
  if (act === 'st_truoc' || act === 'st_sau') return bookStep(act === 'st_sau' ? 1 : -1);
  if (act === 'nghi_prev') { Q.page--; return true; }
  if (act === 'nghi_next') { Q.page++; return true; }
  if (act === 'boast_chapters') { Q.view = 'chapters'; Q.page = 0; return true; }
  if (act.startsWith('boast_ch:')) { Q.chapter = act.slice(9); Q.view = 'chapter'; Q.page = 0; return true; }
  if (act === 'nghi_back') {
    if (Q.view === 'chapter') Q.view = 'chapters';
    else if (Q.view !== 'lore') Q.view = 'lore';
    else if (G.battleBook) G.battleBook = null;
    else G.title.book = null;
    return true;
  }
  return false;
}
// Kéo / lăn chuột trên thẻ = cuộn chữ (thay vì dời camera). dy: px CSS, dương = ngón kéo xuống.
function bookScroll(dy) {
  const Q = bookState(); if (!Q || Q.view !== 'card' || G.settings || G.cs) return false;
  Q.scroll = clamp((Q.scroll || 0) - dy * R.dpr, 0, Q.max || 0); return true;
}
// Chỉ ghi "Kỷ vật" khi chắc người chơi có nó: vừa nhận (chưa đọc), hoặc thẻ mở được mà lịch Nghỉ chân chưa tới. Còn lại: lần nghỉ mở thẻ.
function bookOrigin(C, id) {
  const card = DATA.nghi_chan.cards[id], done = new Set((C.record || []).map(r => r.chapter));
  const r = DATA.nghi_chan.rests.find(r => (done.has(r.after) || r.id === C.rest) && (r.lore || []).includes(id));
  if (card.relic && (!r || BOOK_RELIC.has(id) || (C.unreadRelics || []).includes(id))) return T('nghi.lore.relic', { name: T(card.relic.name) });
  return r ? T('nghi.lore.opened', { name: T('nghi.' + r.id + '.title') }) : '';
}

// --- Chân dung 3D: chụp các bộ phận của quân (RIG_CAPTURE, 50-rig) thành một nhóm mesh riêng, tô kiểu nét mực. ---
const CHANDUNG = { tpl: null, scene: null, cam: null, spin: null, r: 1, h: 1, mats: [], geos: [], paper: 0xd9cba8 };
function portraitBuild(tpl) {
  const P = CHANDUNG;
  for (const o of P.mats.concat(P.geos)) o.dispose();
  P.mats = []; P.geos = []; P.tpl = tpl; P.t0 = G.t;   // mở thẻ: quay mặt về phía người xem
  P.scene = new THREE.Scene(); P.spin = new THREE.Group(); P.scene.add(P.spin);
  if (!P.cam) P.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60);
  const look = DATA.units.templates[tpl].look, parts = new THREE.Group(), box = new THREE.Box3(), b = new THREE.Box3();
  const e = { x: 0, y: 0, z: 0, yaw: 0, mv: 0, ph: 0, atk: -1, flinch: 0, flash: 0, scale: (look.scale || 1) * 1.8, tint: look.tint || null, dim: null, lseed: 0,
    weapon: look.weapon ? KIT.item[look.weapon] : null, wScale: 1, shield: look.shield ? KIT.item[look.shield] : null, torch: false, stoop: 0 };
  for (const f of LOOK_FLAGS) e[f] = !!look[f];
  const line = new THREE.LineBasicMaterial({ color: 0x24170f, transparent: true, opacity: .75 }); P.mats.push(line);
  const t0 = SH.uTime.value, torch = RIGOUT.torch.clone();
  SH.uTime.value = 0;
  RIG_CAPTURE = (batch, mat, tint) => {
    const thin = !!HM.troi && batch === HM.troi.tail, geo = batch.mesh.geometry, ink = new THREE.ShaderMaterial({
      vertexColors: true, side: THREE.DoubleSide, uniforms: { uTint: { value: new THREE.Vector3(...(tint || [1, 1, 1])) }, uAlpha: { value: thin ? .35 : 1 } }, transparent: thin, depthWrite: !thin,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      vertexShader: 'attribute vec4 aSurf; varying vec3 vC, vN; varying float vE; void main(){ vC = color; vE = aSurf.w; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // chỗ phát sáng (vE): son đỏ (mắt) hoặc giữ sắc lạnh (lửa ma)
      fragmentShader: `uniform vec3 uTint; uniform float uAlpha; varying vec3 vC, vN; varying float vE;
void main(){
  vec3 base = pow(max(vC * uTint, 0.0), vec3(0.4545));
  float sh = 0.55 + 0.45 * max(dot(normalize(vN), normalize(vec3(-0.4, 0.8, 0.55))), 0.0);
  float tone = floor(clamp(dot(base, vec3(0.3, 0.55, 0.15)) * sh * 1.35 + 0.12, 0.0, 1.0) * 4.0 + 0.5) / 4.0;
  vec3 col = mix(vec3(0.16, 0.11, 0.08), vec3(0.83, 0.76, 0.61), tone);
  col = mix(col, base * sh * 1.15, 0.3);
  vec3 hue = base / max(max(base.r, base.g), max(base.b, 0.001));
  col = mix(col, base.r > base.g ? vec3(0.72, 0.2, 0.1) + base * 0.3 : hue * vec3(0.5, 0.72, 0.6), smoothstep(0.12, 0.5, vE));
  gl_FragColor = vec4(col, uAlpha);
}` });
    const mesh = new THREE.Mesh(geo, ink), edges = new THREE.EdgesGeometry(geo, 28), wire = new THREE.LineSegments(edges, line);
    for (const o of thin ? [mesh] : [mesh, wire]) { o.matrixAutoUpdate = false; o.matrix.copy(mat); o.frustumCulled = false; parts.add(o); }
    P.mats.push(ink); P.geos.push(edges);
    if (!geo.boundingBox) geo.computeBoundingBox();
    box.union(b.copy(geo.boundingBox).applyMatrix4(mat));
  };
  try { lookDraw(look)(e); } finally { RIG_CAPTURE = null; SH.uTime.value = t0; RIGOUT.torch.copy(torch); }
  P.fire = null;
  if (look.form === 'troi') {   // Ma trơi: trong trận là ngọn lửa (hạt); ở đây dựng ba lớp lửa lạnh quanh lõi
    const geo = new THREE.LatheGeometry([[0, -.3], [.24, -.18], [.31, .02], [.2, .26], [.09, .48], [0, .75]].map(q => new THREE.Vector2(q[0], q[1])), 9);
    const mid = box.getCenter(new THREE.Vector3()), at = new THREE.Vector3(0, box.max.y - .4, mid.z); P.fire = new THREE.Group(); P.fire.position.copy(at);
    [[1.45, 0x4fae86, .28], [1.1, 0x3d9c78, .4], [.7, 0x2a8566, .55]].forEach(([k, color, opacity]) => {
      const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), f = new THREE.Mesh(geo, m);
      f.scale.setScalar(k); P.fire.add(f); P.mats.push(m);
    });
    P.geos.push(geo); parts.add(P.fire); box.max.y = Math.max(box.max.y, at.y + 1.1);
  }
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  parts.position.set(-c.x, -c.y, -c.z); P.spin.add(parts);
  P.r = Math.max(.2, Math.hypot(s.x, s.z) / 2); P.h = Math.max(.2, s.y);
}
// rect: ô hình (px thiết bị, gốc trên-trái); top: phần trên bị tai thỏ che (mô hình canh xuống dưới).
function portraitDraw(tpl, rect, top) {
  const P = CHANDUNG; if (P.tpl !== tpl) portraitBuild(tpl);
  const r = R.renderer, cam = P.cam, pitch = .3, aspect = rect.w / rect.h, vis = (rect.h - top) / rect.h;
  const halfH = Math.max((P.h / 2 * Math.cos(pitch) + P.r * Math.sin(pitch)) / vis, P.r / aspect) * 1.08, up = halfH * top / rect.h;
  cam.left = -halfH * aspect; cam.right = halfH * aspect; cam.top = halfH + up; cam.bottom = -halfH + up; cam.updateProjectionMatrix();
  cam.position.set(0, Math.sin(pitch) * 20, Math.cos(pitch) * 20); cam.lookAt(0, 0, 0);
  P.spin.rotation.y = (G.t - P.t0) * .45 - .35;   // xoay chậm (~14 giây một vòng)
  if (P.fire) P.fire.children.forEach((f, i) => { f.scale.y = f.scale.x * (1 + .12 * Math.sin(G.t * (5 + i * 2) + i)); });
  const old = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), y = R.dh - rect.y - rect.h;
  r.setRenderTarget(null); r.setViewport(rect.x, y, rect.w, rect.h); r.setScissor(rect.x, y, rect.w, rect.h); r.setScissorTest(true);
  r.setClearColor(P.paper, 1); r.clear(true, true, true); r.render(P.scene, cam);
  r.setScissorTest(false); r.setViewport(0, 0, R.dw, R.dh); r.setClearColor(old, a);
}

Object.assign(HUD, {
  // Sổ tay mở từ màn chính: danh sách thẻ đã mở, hoặc một thẻ.
  titleBook(c, W, H, d, sl, st, sr, sb, pad) {
    const Q = bookState();
    if (Q.view === 'card') return this.loreCard(c, W, H, d, sl, st, sr, sb, pad);
    c.fillStyle = 'rgba(2,3,8,.62)'; c.fillRect(0, 0, W, H);
    const A = { W, H, d, sl, sr, pad, top: st + pad, bottom: H - sb - pad, state: Q }, C = bookCampaign(), back = [[T('btn.back'), 'nghi_back']];
    if (Q.view === 'chapters' || Q.view === 'chapter') this.chapterLedger(c, A, Q, C, back);
    else this.loreIndex(c, A, C, back.concat([[T('boast.chapters'), 'boast_chapters']]));
  },
  chapterLedger(c, A, Q, C, back) {
    const records = new Map((C.record || []).map(r => [r.chapter, r]));
    if (Q.view === 'chapter') {
      const rec = records.get(Q.chapter);
      const rows = (rec?.boasts || []).map(b => ({ label: T('boast.' + b.id), sub: T('boast.' + b.state), icon: 'camp.talk' }));
      if (rec?.legend) rows.push({ label: T('legend.solved'), icon: 'map.lantern' });
      return this.list(c, A, Txt.chapter(Q.chapter), rows.length ? null : T('boast.noRecord'), rows, back, 1);
    }
    const rows = Object.entries(DATA.dan_gian.boasts).map(([ch, bets]) => {
      const r = records.get(ch), n = (r?.boasts || []).filter(b => b.state === 'won').length;
      return { label: Txt.chapter(ch), sub: r?.boasts ? T('boast.chapterCount', { n, m: bets.length }) : T('boast.noRecord'), icon: 'camp.book', dim: !r?.boasts, act: r?.boasts ? 'boast_ch:' + ch : null };
    });
    return this.list(c, A, T('boast.chapters'), null, rows, back, 2);
  },
  loreIndex(c, A, C, back) {
    const rows = Save.loreList(C, DATA).map(o => ({ label: T('lore.' + o.id + '.title'), sub: T('nghi.lore.kind.' + o.kind), icon: o.kind === 'quai' ? 'wtype.am_khi' : o.kind === 'le' ? 'map.lantern' : o.kind === 'tuc' ? 'map.village' : 'camp.book', main: !o.seen, act: 'nghi_c:' + o.id }));
    const count = T('nghi.lore.count', { n: rows.length, m: Object.keys(DATA.nghi_chan.cards).length });
    const records = C.record || [], n = new Set(records.flatMap(r => (r.boasts || []).filter(b => b.state === 'won').map(b => b.id))).size;
    const m = Object.values(DATA.dan_gian.boasts).reduce((a, b) => a + b.length, 0), q = Object.keys(DATA.dan_gian.legends).length;
    const p = new Set(records.filter(r => r.legend).map(r => r.chapter)).size;
    const sub = rows.length ? count + '\n' + T('boast.progress', { n, m, p, q }) : count + '\n' + T('nghi.lore.empty');
    return this.list(c, A, T('nghi.lore.title'), sub, rows, back, 2);
  },
  // Giấy dó: sợi giấy rải cố định + viền mực kép. fill = false: chỉ phủ sợi + viền lên ô hình 3D.
  paper(c, x, y, w, h, d, st, fill) {
    if (fill) { c.fillStyle = '#d9cba8'; c.fillRect(x, y, w, h); }
    const rng = makeRng(917);
    for (let i = 0; i < 260; i++) { c.fillStyle = i & 1 ? 'rgba(112,82,45,.16)' : 'rgba(255,248,226,.3)'; c.fillRect(x + rng() * (w - 8 * d), y + rng() * (h - 2 * d), (1 + rng() * 7) * d, d); }
    c.strokeStyle = 'rgba(52,32,18,.7)';
    for (const [m, lw] of [[7, 2], [12, .8]]) { c.lineWidth = lw * d; c.strokeRect(x + m * d, y + st + m * d, w - m * d * 2, h - st - m * d * 2); }
  },
  loreCard(c, W, H, d, sl, st, sr, sb, pad) {
    const Q = bookState(), C = bookCampaign(), id = Q.card, card = DATA.nghi_chan.cards[id], info = DATA.nghi_chan.loreInfo[id];
    const wide = W > H, art = { x: 0, y: 0, w: wide ? Math.round(W * .42) : W, h: wide ? H : Math.round(H * .4) };
    c.fillStyle = '#0b0d14'; c.fillRect(0, 0, W, H);
    // 1) Ô hình
    if (card.tpl) { c.clearRect(art.x, art.y, art.w, art.h); portraitDraw(card.tpl, art, st); this.paper(c, art.x, art.y, art.w, art.h, d, st, false); }
    else this.loreArt(c, art, st, d, id, card);
    // 2) Tên, tên ở ngôn ngữ kia, dòng đỏ
    const x = wide ? art.w + pad : sl + pad, w = Math.min(W - sr - pad - x, 560 * d);
    let y = wide ? st + pad : art.h + pad * .8;
    c.textAlign = 'left'; c.textBaseline = 'top';
    c.font = `700 ${25 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; this.fitText(c, T('lore.' + id + '.title'), x, y, w); y += 31 * d;
    const other = (DATA.i18n[I18N.lang() === 'vi' ? 'en' : 'vi'] || {})['lore.' + id + '.title'];
    c.font = `400 ${13 * d}px system-ui, sans-serif`; c.fillStyle = 'rgba(200,190,170,.85)';
    this.fitText(c, [other, T('nghi.lore.kind.' + card.kind)].filter(Boolean).join(' · '), x, y, w); y += 19 * d;
    const origin = bookOrigin(C, id);
    if (origin) { c.font = `italic 400 ${14 * d}px Georgia, serif`; c.fillStyle = '#ff7a62'; for (const l of this.wrap(c, origin, w)) { c.fillText(l, x, y); y += 19 * d; } }
    y += 6 * d;
    // 3) Nút thẻ trước / quay lại / sau
    const bh = 48 * d, gap = 8 * d, by = H - sb - pad - bh, bw = (w - gap * 2) / 3;
    [['nghi.lore.prev', 'st_truoc'], ['btn.back', 'nghi_back'], ['nghi.lore.next', 'st_sau']].forEach(([k, act], i) => this.button(c, T(k), act, x + i * (bw + gap), by, bw, bh, false));
    // 4) Chữ + bảng, cuộn trong khung
    const top = y, vh = by - gap - top, tw = w - 8 * d, fs = 15 * d, lh = fs * 1.45;
    Q.scroll = Q.scroll || 0;
    c.save(); c.beginPath(); c.rect(x, top, w, vh); c.clip();
    let yy = top - Q.scroll;
    const key = 'lore.' + id + '.body', text = T((DATA.i18n[I18N.lang()] || {})[key] ? key : 'lore.' + id + '.text');
    c.font = `400 ${fs}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc';
    for (const part of text.split('\n')) { for (const l of this.wrap(c, part, tw)) { c.fillText(l, x, yy); yy += lh; } yy += 4 * d; }
    const legend = Object.entries(DATA.dan_gian.legends).find(([, cfg]) => cfg.boss === id);
    if (legend) {
      const solved = C.record?.some(r => r.chapter === legend[0] && r.legend);
      c.fillStyle = '#ffd27a'; c.fillText(T(solved ? 'legend.solved' : 'legend.unknown'), x, yy); yy += lh;
      c.fillStyle = '#f2e6cc';
      const lines = [T('legend.' + id + '.lore')];
      if (solved) lines.push(T('legend.' + id + '.payoff'));
      for (const l of lines.flatMap(t => this.wrap(c, t, tw))) { c.fillText(l, x, yy); yy += lh; }
    }
    if (info) {
      const lw = 78 * d, vx = x + lw, vw = tw - lw, rule = () => { yy += 6 * d; c.fillStyle = 'rgba(232,176,74,.35)'; c.fillRect(x, yy, tw, d); yy += 8 * d; };
      const label = k => { c.font = `600 ${13 * d}px system-ui, sans-serif`; c.fillStyle = '#e8b04a'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(T(k), x, yy + d); };
      const rows = [['nghi.lore.meet', (info.meet || []).map(m => T(m.startsWith('nghi_') ? 'nghi.' + m + '.title' : 'ch.' + m + '.title'))],
        ['nghi.lore.source', [(info.src || []).map(s => T('lore.src.' + s)).join(' · ')]]];
      for (const [k, values] of rows) {
        rule(); label(k); c.font = `400 ${13.5 * d}px system-ui, sans-serif`; c.fillStyle = '#f2e6cc';
        for (const v of values) for (const l of this.wrap(c, v, vw)) { c.fillText(l, vx, yy + d); yy += 19 * d; }
      }
      rule(); label('nghi.lore.related'); yy += 24 * d;
      const open = new Set(Save.loreList(C, DATA).map(o => o.id)), ch = 44 * d;
      let cx = x;
      for (const rel of info.rel || []) {
        const ok = open.has(rel), name = ok ? T('lore.' + rel + '.title') : '???';   // thẻ chưa mở: giấu tên, không bấm được
        c.font = `600 ${16 * d}px system-ui, sans-serif`;
        const cw = Math.min(tw, Math.max(64 * d, c.measureText(name).width + 24 * d));
        if (cx > x && cx + cw > x + tw) { cx = x; yy += ch + gap; }
        if (ok) {
          this.button(c, name, 'nghi_c:' + rel, cx, yy, cw, ch, false);
          if (yy < top - .5 || yy + ch > top + vh + .5) this.btns.pop();   // ló ra ngoài khung cuộn thì chưa bấm được
        } else {
          c.strokeStyle = 'rgba(200,190,170,.3)'; c.lineWidth = d; c.strokeRect(cx + .5, yy + .5, cw - 1, ch - 1);
          c.fillStyle = 'rgba(200,190,170,.55)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, cx + cw / 2, yy + ch / 2); c.textAlign = 'left'; c.textBaseline = 'top';
        }
        cx += cw + gap;
      }
      yy += ch;
    }
    c.restore();
    Q.max = Math.max(0, yy + Q.scroll - top - vh);
    if (Q.scroll > Q.max) Q.scroll = Q.max;
    if (Q.max > 0) {   // thanh cuộn + mờ đáy khi còn chữ
      const th = Math.max(24 * d, vh * vh / (vh + Q.max));
      c.fillStyle = 'rgba(232,176,74,.6)'; c.fillRect(x + w - 3 * d, top + (vh - th) * Q.scroll / Q.max, 3 * d, th);
      if (Q.scroll < Q.max - 1) { const g = c.createLinearGradient(0, top + vh - 28 * d, 0, top + vh); g.addColorStop(0, 'rgba(11,13,20,0)'); g.addColorStop(1, 'rgba(11,13,20,.95)'); c.fillStyle = g; c.fillRect(x, top + vh - 28 * d, tw, 28 * d); }
    }
  },
  // Khung chữ tạm cho lễ / tục / tích. Sau này thay phần giữa khung bằng tranh (GDD 9.3).
  loreArt(c, a, st, d, id, card) {
    this.paper(c, a.x, a.y, a.w, a.h, d, st, true);
    const cx = a.x + a.w / 2, cy = a.y + st + (a.h - st) / 2, w = a.w - 56 * d;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `600 ${13 * d}px system-ui, sans-serif`; c.fillStyle = '#9c2f1e'; this.fitText(c, T('nghi.lore.kind.' + card.kind), cx, cy - 46 * d, w);
    c.font = `700 ${30 * d}px Georgia, serif`; c.fillStyle = '#2a1c12';
    const L = this.wrap(c, T('lore.' + id + '.title'), w);
    L.forEach((l, i) => this.fitText(c, l, cx, cy + (i - (L.length - 1) / 2) * 36 * d, w));
    c.fillStyle = '#9c2f1e';
    for (const [dx, r] of [[-22, 3], [0, 5], [22, 3]]) { c.save(); c.translate(cx + dx * d, cy + (L.length * 18 + 24) * d); c.rotate(Math.PI / 4); c.fillRect(-r * d, -r * d, r * 2 * d, r * 2 * d); c.restore(); }
    c.textAlign = 'left'; c.textBaseline = 'top';
  },
});
