// ===== Vân Đăng · Đo UX mobile (tuần 6 mục 3, checklist M1–M7 trong tools/CHECKLIST-0.1.md) =====
// Mở index.html trong Chrome không giao diện, dựng lần lượt các trạng thái giao diện qua móc __vd (chỉ để dựng cảnh —
// thao tác thật của người chơi do tools/bot_play.js kiểm), rồi đo trên từng khung nhìn:
//   · nút: cạnh ngắn ≥ 44 CSS px, cách nhau ≥ 6 px, nằm trong vùng an toàn (tai thỏ / thanh home)
//   · chữ: cỡ nhỏ nhất vẽ lên #hud (CSS px) ≥ 12
//   · nút hành động chính (menu sau khi đi, Đánh/Quay lại) ở 1/3 dưới màn hình (dọc)
//   · bảng dự báo / bảng thông tin không che ô mục tiêu và ô quân đang giao tranh
// Chụp ảnh vào tools/shots/qa-<khung>-<trạng thái>.png. Thoát mã 1 nếu có lỗi console hoặc vi phạm.
// Chạy: CHROME=/usr/bin/google-chrome node tools/qa_mobile.js [lang]   (QA_FONT=lon: cỡ chữ Lớn)
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const LANG = process.argv[2] || 'en';   // tiếng Anh: chữ dài hơn → kiểm ép chữ khó hơn
const VIEWS = [
  { id: 'doc', w: 390, h: 844, dpr: 3, safe: { top: 47, bottom: 34, left: 0, right: 0 } },     // máy dọc có tai thỏ
  { id: 'ngang', w: 844, h: 390, dpr: 3, safe: { top: 0, bottom: 21, left: 47, right: 47 } },  // xoay ngang
  { id: 'nho', w: 360, h: 640, dpr: 2, safe: { top: 24, bottom: 0, left: 0, right: 0 } },      // Android nhỏ
];
// Màn ngang rất thấp (iPhone ngang trong Safari ~280 pt) — chỉ chạy khi đặt QA_VIEW=thap (T12-13): QA_VIEW=thap QA_ONLY='^(caidat|menuchinh)$' node tools/qa_mobile.js en
const LOW = [
  { id: 'thap844', w: 844, h: 280, dpr: 2, safe: { top: 0, bottom: 21, left: 47, right: 47 } },
  { id: 'thap667', w: 667, h: 280, dpr: 2, safe: { top: 0, bottom: 21, left: 47, right: 47 } },
];
if (process.env.QA_VIEW === 'thap') VIEWS.splice(0, VIEWS.length, ...LOW);
if (process.env.QA_VIEWS) VIEWS.splice(0, VIEWS.length, ...VIEWS.filter(v => process.env.QA_VIEWS.split(',').includes(v.id)));   // QA_VIEWS=ngang,doc: chỉ vài khung (chạy nhanh)
const MIN_TAP = 44, MIN_GAP = 6, MIN_FONT = 12;

// Dựng từng trạng thái trong trang (chạy trong trình duyệt). Trả về { ok, focus: [[x,y]...] } — ô cần không bị che.
const SETUP = {
  title: `(() => ({ ok: !!__vd.G.title }))()`,
  intro: `(() => ({ ok: !!__vd.G.intro }))()`,
  chon: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null;
    const u = P.S.units.find(o => o.tpl === 'dang'); V.tapTile(u); const t = P.R.stops.map(i => [i % P.R.w, (i / P.R.w) | 0]).filter(([x, y]) => x !== u.x || y !== u.y).sort((a, b) => a[1] - b[1])[0];
    return { ok: P.mode === 'chon', focus: [[u.x, u.y], t] }; })()`,
  // B1d: thoại mở chương (sau bảng chương) · đã đi, còn đổi chỗ · bảng địch có nút Đánh + ô nó đánh tới · quân đã xong lượt
  introthoai: `(() => { const V = __vd; V.hudAction('tiep'); V.HUD.draw(); return { ok: !!V.G.intro && V.G.intro.talk === true && V.G.intro.i === 0 }; })()`,
  didoicho: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; const u = P.S.units.find(o => o.tpl === 'dang'); V.tapTile(u);
    const t = P.R.stops.map(i => [i % P.R.w, (i / P.R.w) | 0]).filter(([x, y]) => x !== u.x || y !== u.y).sort((a, b) => a[1] - b[1])[0]; V.tapTile({ x: t[0], y: t[1] }); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    V.HUD.draw(); return { ok: P.mode === 'menu' && !!P.undo && V.HUD.btns.some(b => b.act === 'hoantac'), focus: [[u.x, u.y]] }; })()`,
  bangdich: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'tran'), e = S.units.find(o => o.side === 'dich' && o.tpl === 'vien_kiem') || S.units.find(o => o.side === 'dich');
    const f = [[0,-3],[1,-2],[-1,-2],[0,-2],[2,-1]].map(([dx,dy]) => [u.x+dx, u.y+dy]).find(([x,y]) => V.Core.inside(S,x,y) && !V.Core.unitAt(S,x,y)); e.x = f[0]; e.y = f[1]; P.ver++;
    V.tapTile(e); V.HUD.draw(); return { ok: P.threat === e.uid && V.Play.threatTiles(P).length > 0 && V.HUD.btns.some(b => b.act === 'danh_dich'), focus: [[e.x, e.y]] }; })()`,
  xongluot: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; const u = P.S.units.find(o => o.tpl === 'dang');
    V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); V.hudAction('cho'); for (let i = 0; i < 10; i++) V.step(1 / 30); return { ok: u.done, focus: [[u.x, u.y]] }; })()`,
  menu: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; const u = P.S.units.find(o => o.tpl === 'dang');
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); return { ok: P.mode === 'menu', focus: [[u.x, u.y]] }; })()`,
  dubao: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null;
    const u = S.units.find(o => o.tpl === 'tran') || S.units.find(o => o.side === 'ta'), e = S.units.find(o => o.side === 'dich');
    // dời một địch tới kề quân ta để có mục tiêu (chỉ dựng cảnh)
    const free = [[0,-1],[1,0],[-1,0],[0,1]].map(([dx,dy]) => [u.x+dx, u.y+dy]).find(([x,y]) => V.Core.inside(S,x,y) && !V.Core.unitAt(S,x,y));
    e.x = free[0]; e.y = free[1]; P.ver++;
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    V.hudAction('danh'); V.tapTile(e); return { ok: P.mode === 'muctieu' && !!P.fc, focus: [[u.x, u.y], [e.x, e.y]] }; })()`,
  kynang: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; const u = P.S.units.find(o => o.tpl === 'cuoi');
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); V.hudAction('kynang'); return { ok: P.mode === 'kynang', focus: [[u.x, u.y]] }; })()`,
  tran: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null;
    const u = S.units.find(o => o.tpl === 'tran'), e = S.units.find(o => o.side === 'dich'); e.x = u.x; e.y = u.y - 1; P.ver++;
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    V.hudAction('danh'); V.tapTile(e); V.hudAction('xacnhan'); for (let i = 0; i < 12; i++) V.step(1 / 30);   // đang ở đòn đầu
    return { ok: !!P.battle, focus: [[u.x, u.y], [e.x, e.y]] }; })()`,
  // T13-20 (UX-01): thanh máu trên đầu mọi quân (ta / địch / NPC) ở Ch.3 và Ch.8; vài quân bị thương để đọc độ dài thanh.
  mauquan3: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; S.units.filter(o => o.hp > 0).forEach((o, i) => { if (i % 2) o.hp = Math.max(1, Math.round(o.stats.hp * (i % 4 === 1 ? .5 : .25))); }); P.ver++; V.HUD.draw();
    const l = V.HUD.hpList(P, null); return { ok: l.length >= 4 && l.some(o => o.info.shape === 'diamond') && l.some(o => o.info.shape === 'tri'), focus: [] }; })()`,
  mauquan8: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; S.units.filter(o => o.hp > 0).forEach((o, i) => { if (i % 2) o.hp = Math.max(1, Math.round(o.stats.hp * (i % 4 === 1 ? .5 : .25))); }); P.ver++; V.HUD.draw();
    const l = V.HUD.hpList(P, null); return { ok: l.length >= 4 && l.some(o => o.info.shape === 'diamond') && l.some(o => o.info.shape === 'tri'), focus: [] }; })()`,
  // T13-20 (UX-04): bảng dự báo có máu trước → sau; "Hạ gục" (địch còn 1 HP) và "Có thể ngã" (quân ta mỏng máu, địch đánh mạnh).
  dubaoha: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null;
    const u = S.units.find(o => o.tpl === 'tran') || S.units.find(o => o.side === 'ta'), e = S.units.find(o => o.side === 'dich');
    const free = [[0,-1],[1,0],[-1,0],[0,1]].map(([dx,dy]) => [u.x+dx, u.y+dy]).find(([x,y]) => V.Core.inside(S,x,y) && !V.Core.unitAt(S,x,y)); e.x = free[0]; e.y = free[1]; e.hp = 1; P.ver++;
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); V.hudAction('danh'); V.tapTile(e); if (P.fc) P.fc.attacker.hit = 100; V.HUD.draw();   // đòn 100% để thấy nhãn Hạ gục
    return { ok: P.mode === 'muctieu' && !!P.fc && V.HUD.fcTags(u, e, V.HUD.fcOutcome(u, e, P.fc))[1] != null, focus: [[u.x, u.y], [e.x, e.y]] }; })()`,
  dubaongax: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null;
    const u = S.units.find(o => o.tpl === 'tran') || S.units.find(o => o.side === 'ta'), e = S.units.find(o => o.side === 'dich');
    const free = [[0,-1],[1,0],[-1,0],[0,1]].map(([dx,dy]) => [u.x+dx, u.y+dy]).find(([x,y]) => V.Core.inside(S,x,y) && !V.Core.unitAt(S,x,y)); e.x = free[0]; e.y = free[1]; u.hp = 1; P.ver++;
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); V.hudAction('danh'); V.tapTile(e); V.HUD.draw();
    const oc = P.fc && V.HUD.fcOutcome(u, e, P.fc); return { ok: P.mode === 'muctieu' && !!oc && oc.aFall, focus: [[u.x, u.y], [e.x, e.y]] }; })()`,
  // T13-20 (UX-16): Đăng đứng cạnh địch với máu thấp, bấm Hết lượt → hộp "có thể ngã lượt sau" (cần #canhbao=1 vì #ch= mặc định không hỏi).
  canhbao: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const l = S.units.find(o => o.side === 'ta' && V.Core.isLord(o)), e = S.units.find(o => o.side === 'dich');
    const free = [[0,-1],[1,0],[-1,0],[0,1]].map(([dx,dy]) => [l.x+dx, l.y+dy]).find(([x,y]) => V.Core.inside(S,x,y) && !V.Core.unitAt(S,x,y)); e.x = free[0]; e.y = free[1]; l.hp = 1; P.ver++; V.HUD.draw();
    const risk = V.HUD.endRisk(P).length; V.hudAction('hetluot'); V.HUD.draw(); return { ok: risk > 0 && !!V.G.endWarn && S.phase === 'ta' && V.HUD.btns.some(b => b.act === 'hetluot_van'), focus: [] }; })()`,
  // Ch.4 (tuần 9): menu có nút Nói chuyện (quân ta kề Sư Không ở miếu) và hộp hội thoại chiêu mộ
  noichuyen: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'linh');
    u.x = 2; u.y = 4; P.ver++; V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    return { ok: P.mode === 'menu' && V.HUD.btns.some(b => b.act === 'noichuyen') || (V.HUD.draw(), V.HUD.btns.some(b => b.act === 'noichuyen')), focus: [[u.x, u.y]] }; })()`,
  thoai: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'linh');
    u.x = 2; u.y = 4; P.ver++; V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    V.hudAction('noichuyen'); V.hudAction('tiep_thoai'); return { ok: !!P.talk, focus: [[1, 4]] }; })()`,
  // Thắp tháp (tuần 9 mục 2, map thử thu_thap): Linh đứng trên tháp → menu có nút Thắp; rồi khoảnh khắc tháp sáng (dải chữ + Chạm để bỏ qua)
  thap: `(() => { const V = __vd, P = V.G.play, S = P.S; P.banner = null; const l = S.units.find(o => o.tpl === 'linh');
    const k = S.units.find(o => o.tpl === 'vien_kiem' && o.x === 6 && o.y === 1); if (k) { k.x = 0; k.y = 0; }
    l.x = 6; l.y = 4; P.ver++; V.tapTile(l); V.tapTile({ x: 6, y: 2 }); if (P.mode === 'chon') V.tapTile({ x: 6, y: 2 }); for (let i = 0; i < 90 && P.anim; i++) V.step(1 / 30);
    V.HUD.draw(); return { ok: P.mode === 'menu' && V.HUD.btns.some(b => b.act === 'thap'), focus: [[6, 2]] }; })()`,
  thapsang: `(() => { const V = __vd, P = V.G.play, S = P.S; P.banner = null; const l = S.units.find(o => o.tpl === 'linh');
    const k = S.units.find(o => o.tpl === 'vien_kiem' && o.x === 6 && o.y === 1); if (k) { k.x = 0; k.y = 0; }
    l.x = 6; l.y = 2; P.mode = 'menu'; P.unit = l; V.hudAction('thap'); for (const u of S.units) if (u.side === 'ta') u.done = true;
    S.units.filter(o => o.side === 'dich').forEach(o => { o.inventory = []; o.weapon = null; }); P.ff = 0; V.Play.endTurn(P);
    for (let i = 0; i < 4000 && S.phase !== 'ta'; i++) V.step(1 / 30); if (P.cut) { P.cut.dur = 1000; P.cut.t = 350; }
    return { ok: !!P.cut && l.cls === 'den_thieng', focus: [[6, 2]] }; })()`,
  // Vật phẩm (tuần 9 mục 3): Trấn bị thương mang Thuốc + Nước gừng + Đuốc → menu Vật phẩm; rồi dự báo Thuốc lên Linh kề bên
  vatpham: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'tran');
    u.items = ['thuoc', 'nuoc_gung', 'duoc', 'thuoc']; u.hp -= 6; P.ver++; V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    V.HUD.draw(); const btn = V.HUD.btns.some(b => b.act === 'vatpham'); V.hudAction('vatpham'); return { ok: btn && P.mode === 'vatpham', focus: [[u.x, u.y]] }; })()`,
  dubaovp: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'tran'), l = S.units.find(o => o.tpl === 'linh');
    u.items = ['thuoc']; u.hp -= 3; l.x = u.x + 1; l.y = u.y; l.hp -= 5; P.ver++; V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    V.hudAction('vatpham'); V.hudAction('vp:thuoc'); V.tapTile(l); return { ok: P.mode === 'muctieu_vp' && !!P.ifc && P.iAim.x === l.x, focus: [[u.x, u.y], [l.x, l.y]] }; })()`,
  // Ch.5 (tuần 9 mục 4): danh sách 4 kỹ năng của Lam Thủy; dự báo Sét Ướt lên Ma da ở ao (dòng "Trúng: sét lan tới N địch")
  kynang5: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'lam_thuy');
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); V.hudAction('kynang'); return { ok: P.mode === 'kynang' && P.skills.length === 4, focus: [[u.x, u.y]] }; })()`,
  dubao5: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'lam_thuy');
    const md = S.units.filter(o => o.tpl === 'ma_da'); md[0].x = 3; md[0].y = 11; md[1].x = 4; md[1].y = 12; md.forEach(o => { delete o.sub; });
    u.x = 3; u.y = 13; P.ver++; V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30);
    V.hudAction('kynang'); V.hudAction('kn:set_uot'); V.tapTile(md[0]); return { ok: P.mode === 'muctieu_kn' && !!P.sfc && !!P.sfc.chain && P.sfc.chain.length === 1, focus: [[u.x, u.y], [md[0].x, md[0].y]] }; })()`,
  // Ch.6 (tuần 10 mục 1): danh sách 4 kỹ năng của Sơn Nhạn; menu sau khi đi có nút Chặt rễ (Đăng kề rễ Mộc tinh) — 4 nút ở hàng đáy
  kynang6: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'son_nhan');
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); V.hudAction('kynang'); return { ok: P.mode === 'kynang' && P.skills.length === 4, focus: [[u.x, u.y]] }; })()`,
  chatre6: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'dang');
    u.x = 6; u.y = 4; P.mode = 'menu'; P.unit = u; P.undo = { u, x: 3, y: 13 }; P.ver++; V.selectTile({ x: 6, y: 4 }); V.HUD.draw();
    return { ok: V.HUD.btns.some(b => b.act === 'chatre'), focus: [[6, 4]] }; })()`,
  // Ch.7 (tuần 10 mục 2): menu sau khi đi có nút Giải cứu (Mèo kề Linh đang bị giữ); bảng thông tin Đầu bay (hút máu, bay xuyên) trong bóng tối
  giaicuu7: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'meo');
    u.x = 7; u.y = 1; P.mode = 'menu'; P.unit = u; P.undo = { u, x: 3, y: 14 }; P.ver++; V.selectTile({ x: 7, y: 1 }); V.HUD.draw();
    return { ok: V.HUD.btns.some(b => b.act === 'noichuyen'), focus: [[7, 1], [6, 1]] }; })()`,
  daubay7: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const d = S.units.find(o => o.tpl === 'dang'), b = S.units.find(o => o.tpl === 'dau_bay');
    b.x = d.x; b.y = d.y - 1; P.ver++; V.selectTile({ x: b.x, y: b.y }); V.HUD.draw(); return { ok: true, focus: [[b.x, b.y]] }; })()`,
  // Ch.8 (tuần 10 mục 3a): màn chương có dòng Thủy triều + Đèn lồng; trận: nước lên lượt 3, bảng thông tin ô ngập sâu + báo nước lên
  intro8: `(() => ({ ok: !!__vd.G.intro && !!__vd.G.map.tide }))()`,
  trieu8: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null;
    for (const k of [2, 3]) { S.turn = k; V.Core.envPhaseStart(S, 'ta', V.DATA); } P.ver++; V.selectTile({ x: 1, y: 6 }); V.HUD.draw();
    return { ok: S.tide.level === 2 && V.Core.tideAt(S, 1, 6) === 'nong', focus: [[1, 6]] }; })()`,
  // Ch.8 hiệp 2 + kết game (tuần 10 mục 3b-2): trận hiệp 2 · kết quả hiệp 1 với nút Sang hiệp 2 · cutscene rước đèn (có câu thoại) · màn Hết chiến dịch
  hiep2: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const l = S.units.find(o => o.tpl === 'linh'); V.tapTile(l);
    return { ok: S.round === 1 && S.units.some(o => o.tpl === 'ngu_tinh') && S.units.some(o => o.tpl === 'thuong_luong'), focus: [[l.x, l.y]] }; })()`,
  chuyenhiep: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; P.over = { win: true, type: 'boss', turns: 7 }; V.step(1 / 30);
    if (V.G.outro) V.G.outro.i = V.G.outro.lines.length; V.HUD.draw(); return { ok: !!(P.over.saved && P.over.saved.round === 2) && V.HUD.btns.some(b => b.act === 'chuongsau') }; })()`,
  cutscene: `(() => { const V = __vd, G = V.G; V.hudAction('vaotran'); G.play.banner = null; G.campaign = V.Save.finishChapter(G.campaign, G.map, V.DATA); V.cutStart('ruoc_den');
    G.cs.t = 6.2; G.cs.tl.totalTime(6.2); V.HUD.draw(); return { ok: !!G.cs && V.HUD.btns.some(b => b.act === 'bo_cs') }; })()`,
  hetchiendich: `(() => { const V = __vd, G = V.G; V.hudAction('vaotran'); G.play.banner = null; G.campaign = V.Save.finishChapter(G.campaign, G.map, V.DATA); V.cutStart('ruoc_den');
    V.hudAction('bo_cs'); V.HUD.draw(); return { ok: !G.cs && !!G.ending && G.ending.total > 0 && V.HUD.btns.some(b => b.act === 'manchinh') }; })()`,
  // Nghỉ chân (tuần 10 mục 4, #nghi=chN): cảnh mở · lửa trại · chợ · trò chuyện · xem đội · túi đồ · mua / chọn người / bán · sổ tay · thăng class · làng · đêm thiếu Linh
  nghics: `(() => { const V = __vd, G = V.G; for (let i = 0; i < 110; i++) V.step(1 / 30); V.HUD.draw(); return { ok: !!G.cs && V.HUD.btns.some(b => b.act === 'bo_cs') }; })()`,
  nghi: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.HUD.draw(); return { ok: !G.cs && !!G.rest && V.HUD.btns.some(b => b.act === 'nghi_di') && V.HUD.btns.some(b => b.act.startsWith('nghi_npc:')) }; })()`,
  nghicho: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.HUD.draw(); return { ok: V.HUD.btns.some(b => b.act === 'nghi_shop') }; })()`,
  nghitalk: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.hudAction('nghi_npc:tran'); V.hudAction('nghi_tiep'); V.HUD.draw(); return { ok: G.rest.view === 'dialog' && G.campaign.talks.length === 1 }; })()`,
  nghichon: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.hudAction('nghi_npc:dang'); V.HUD.draw(); return { ok: G.rest.view === 'talks' }; })()`,
  nghidoi: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.hudAction('nghi_team'); V.HUD.draw(); return { ok: G.rest.view === 'team' }; })()`,
  nghitui: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); G.campaign.convoy.push('thuoc', 'nuoc_gung', 'kiem_sat'); V.hudAction('nghi_bag'); V.hudAction('nghi_m:dang'); V.hudAction('nghi_area:convoy'); V.hudAction('nghi_slot:k:thuoc'); V.hudAction('nghi_gv:thuoc'); V.HUD.draw(); return { ok: G.rest.view === 'member' && G.campaign.party.find(p => p.tpl === 'dang').items.includes('thuoc') }; })()`,
  nghimua: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.hudAction('nghi_shop'); V.HUD.draw(); return { ok: G.rest.view === 'shop' && V.HUD.btns.some(b => b.act.startsWith('nghi_b:')) }; })()`,
  nghimuacho: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.hudAction('nghi_shop'); V.hudAction('nghi_b:thuoc'); V.HUD.draw(); return { ok: G.rest.view === 'buyto' && V.HUD.btns.some(b => b.act === 'nghi_to:convoy') }; })()`,
  nghiban: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); G.campaign.convoy.push('thuoc'); V.hudAction('nghi_shop'); V.hudAction('nghi_tab'); V.HUD.draw(); V.hudAction(V.HUD.btns.find(b => b.act.startsWith('nghi_s:')).act); V.HUD.draw(); return { ok: G.rest.tab === 'sell' && !!G.rest.armed }; })()`,
  nghiso: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.hudAction('nghi_lore'); V.hudAction('nghi_c:ma_tranh'); V.HUD.draw(); return { ok: G.rest.view === 'card' && G.campaign.lore.includes('ma_tranh') }; })()`,
  // Sổ tay thẻ có hình (74-so-tay): body dài + cuộn xuống đáy tới nút Liên quan; thẻ quái (chân dung 3D); mở từ màn chính.
  nghidai: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.hudAction('nghi_lore'); V.hudAction('nghi_c:no_than'); V.HUD.draw(); const max = G.rest.max; G.rest.scroll = max; V.HUD.draw(); const rel = V.HUD.btns.some(b => b.act === 'nghi_c:lac_long_quan'); G.rest.scroll = 0; V.HUD.draw(); return { ok: max > 0 && rel }; })()`,
  nghiquai: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.hudAction('nghi_lore'); V.hudAction('nghi_c:hum_tinh'); V.HUD.draw(); V.hudAction('st_sau'); V.hudAction('st_truoc'); V.HUD.draw(); return { ok: G.rest.card === 'hum_tinh' && G.rest.view === 'card' }; })()`,
  nghimanchinh: `(() => { const V = __vd; V.HUD.draw(); return { ok: !!V.G.title && V.HUD.btns.some(b => b.act === 'sotay') }; })()`,
  nghisotay: `(() => { const V = __vd, G = V.G; G.title.C = Object.assign({}, G.title.C, { record: [{ chapter: 'ch1' }, { chapter: 'ch2' }] }); V.hudAction('sotay'); V.HUD.draw(); const n = V.HUD.btns.filter(b => b.act.startsWith('nghi_c:')).length; V.hudAction('nghi_c:ma_da'); V.HUD.draw(); return { ok: n > 0 && G.title.book.view === 'card' }; })()`,
  nghithang: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); for (const p of G.campaign.party) p.lv = 10; G.campaign.convoy.push('an_den', 'phach_tre', 'vuot_kim_quy'); V.hudAction('thangclass'); V.HUD.draw(); return { ok: !!G.promo && V.HUD.btns.some(b => b.act.startsWith('pc:')) }; })()`,
  nghilang: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.HUD.draw(); return { ok: V.HUD.btns.some(b => b.act === 'nghi_shop') }; })()`,
  nghi6: `(() => { const V = __vd, G = V.G; V.hudAction('bo_cs'); V.HUD.draw(); return { ok: V.HUD.btns.some(b => b.act === 'nghi_di') }; })()`,
  // Giao diện gọn (B1b): Menu ☰ (đang ở bước xác nhận Hết lượt) · bảng Chi tiết của quân
  menuchinh: `(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; V.HUD.draw(); V.hudAction('menu'); V.hudAction('hetluot_menu'); V.HUD.draw(); return { ok: !!V.G.menu && V.G.menu.armed && V.HUD.btns.some(b => b.act === 'luuve') }; })()`,
  chitiet: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; const u = P.S.units.find(o => o.tpl === 'dang'); V.tapTile(u); V.HUD.draw(); V.hudAction('chitiet'); V.HUD.draw(); return { ok: !!V.G.detail && V.HUD.btns.length === 1 }; })()`,
  caidat: `(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; V.hudAction('caidat'); return { ok: V.G.settings }; })()`,
  // Trận màn ngang (B1c): màn nhắc xoay (chỉ khung dọc) · vòng đủ nút (Đánh + Kỹ năng + Vật phẩm + Chờ + Hoàn tác) · Cách chơi
  xoaynhac: `(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; V.HUD.draw(); const gate = V.HUD.btns.some(b => b.act === 'vandoc');
    return { ok: V.R.dh > V.R.dw ? gate && V.HUD.btns.every(b => b.act === 'vandoc' || b.act === 'xoayngang') : !gate && V.HUD.btns.some(b => b.act === 'tua') }; })()`,
  vongnut: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const u = S.units.find(o => o.tpl === 'cuoi'), e = S.units.find(o => o.side === 'dich');
    u.items = ['thuoc']; u.hp -= 3; const f = [[0,-2],[2,0],[-2,0],[1,-1],[-1,-1],[0,2]].map(([dx,dy]) => [u.x+dx, u.y+dy]).find(([x,y]) => V.Core.inside(S,x,y) && !V.Core.unitAt(S,x,y)); e.x = f[0]; e.y = f[1]; P.ver++;   // Cuội đánh tầm 2
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); V.HUD.draw();
    return { ok: ['danh', 'kynang', 'vatpham', 'cho', 'hoantac'].every(a => V.HUD.btns.some(b => b.act === a)), focus: [[u.x, u.y]] }; })()`,
  cachchoi: `(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; V.HUD.draw(); V.hudAction('menu'); V.hudAction('cachchoi'); V.HUD.draw(); return { ok: !!(V.G.help && V.G.help.shot) && V.HUD.btns.some(b => b.act === 'help_sau') }; })()`,
  // T13-1: năm chỗ chồng chữ sau đánh giá người chơi (17/12) — kiểm thêm "hai hộp chữ không chồng nhau" (OVERLAP)
  thangthoai: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; P.over = { win: true, type: 'boss', turns: 7 }; V.step(1 / 30);
    V.HUD.draw(); return { ok: !!V.G.outro && V.G.outro.i < V.G.outro.lines.length && V.HUD.btns.some(b => b.act === 'tiep_ket') }; })()`,
  thangcuoi: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; P.over = { win: true, type: P.S.goal.type || 'light', turns: 9 }; V.step(1 / 30);
    V.HUD.draw(); return { ok: !!P.over && !!V.G.outro && V.G.outro.i < V.G.outro.lines.length }; })()`,
  // T13-13: bảng thắng riêng của hiệp cuối chiến dịch (O.saved.done, không còn chương sau): đợi qua FIN_DELAY + FIN_FADE rồi mới soát chồng chữ
  dencuoi: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; P.over = { win: true, type: P.S.goal.type || 'light', turns: 9 }; V.step(1 / 30);
    P.over.saved = { ok: true, done: true, more: null, lanterns: 3, next: null, money: { gain: 60, total: 150 } };   // onBattleEnd vừa ghi saved của chương thường; ép thành hết chiến dịch để vẽ bảng cuối game
    for (let i = 0; i < 90; i++) V.step(1 / 30); V.HUD.draw(); return { ok: !!P.over && !!V.G.outro && V.G.outro.i < V.G.outro.lines.length && V.G.t - V.G.endT > V.HUD.FIN_DELAY + V.HUD.FIN_FADE }; })()`,
  kynang8: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; const u = P.S.units.find(o => o.tpl === 'dang');
    V.tapTile(u); V.tapTile(u); V.tapTile(u); for (let i = 0; i < 60 && P.anim; i++) V.step(1 / 30); V.hudAction('kynang'); V.HUD.draw(); return { ok: P.mode === 'kynang', focus: [[u.x, u.y]] }; })()`,
  nhantren: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null;
    const u = S.units.find(o => o.side === 'ta' && o.hp > 0); let best = null;
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const sy = V.screenOfTile(x, y)[1]; if (sy > 0 && !V.Core.unitAt(S, x, y) && (!best || sy < best[2])) best = [x, y, sy]; }
    u.x = best[0]; u.y = best[1];
    P.sfx.push({ uid: u.uid, kind: 'thap', amount: 3, need: 3, t: .3 }, { uid: u.uid, kind: 'thapLit', t: .3 }); P.ver++; V.HUD.draw();
    return { ok: P.sfx.length >= 2 }; })()`,
  muctieu5: `(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; V.HUD.draw(); return { ok: !!V.G.map.goal }; })()`,
  muctieu7: `(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; V.HUD.draw(); return { ok: !!V.G.map.goal }; })()`,
  muctieu8: `(() => { const V = __vd; V.hudAction('vaotran'); V.G.play.banner = null; V.HUD.draw(); return { ok: !!V.G.map.goal }; })()`,
  // T13-3: nhiều trạng thái trên đầu quân (Ch.8 lượt 3): tối đa 2 icon + "+N"; quân đang chọn hiện đủ
  trangthai8: `(() => { const V = __vd, P = V.G.play, S = P.S; V.hudAction('vaotran'); P.banner = null; const ids = Object.keys(V.DATA.status.statuses).filter(k => V.DATA.status.statuses[k].icon).slice(0, 4);
    for (const k of [2, 3]) { S.turn = k; V.Core.envPhaseStart(S, 'ta', V.DATA); }
    const A = S.units.filter(o => o.hp > 0 && V.Core.inside(S, o.x, o.y)), u = A.find(o => o.side === 'ta'), L = A.filter(o => o.side === 'ta'); L.forEach(o => { o.statuses = ids.map(id => ({ id, turns: 2 })); });
    P.ver++; V.selectTile({ x: u.x, y: u.y }); V.HUD.draw(); return { ok: ids.length >= 3, focus: [[u.x, u.y]] }; })()`,
  ketqua: `(() => { const V = __vd, P = V.G.play; V.hudAction('vaotran'); P.banner = null; P.over = { win: true, type: 'rout', turns: 7 }; V.G.ended = true; return { ok: true }; })()`,
};
const PAGES = { mauquan3: 'ch=ch3', mauquan8: 'ch=ch8&den=6', dubaoha: 'ch=ch1', dubaongax: 'ch=ch1', canhbao: 'ch=ch1&canhbao=1', nghics: 'nghi=ch1', nghi: 'nghi=ch1', nghicho: 'nghi=ch2', nghitalk: 'nghi=ch1', nghichon: 'nghi=ch1', nghidoi: 'nghi=ch7', nghitui: 'nghi=ch4', nghimua: 'nghi=ch4', nghimuacho: 'nghi=ch2', nghiban: 'nghi=ch2', nghiso: 'nghi=ch3', nghidai: 'nghi=ch3', nghiquai: 'nghi=ch3', nghithang: 'nghi=ch4', nghilang: 'nghi=ch7', nghi6: 'nghi=ch6', title: '', intro: 'ch=ch1', introthoai: 'ch=ch1', didoicho: 'ch=ch1', bangdich: 'ch=ch1', xongluot: 'ch=ch1', chon: 'ch=ch1', menu: 'ch=ch1', dubao: 'ch=ch1', kynang: 'ch=ch2', tran: 'ch=ch1', noichuyen: 'ch=ch4', thoai: 'ch=ch4', thap: 'map=thu_thap', thapsang: 'map=thu_thap', kynang5: 'ch=ch5', dubao5: 'ch=ch5', kynang6: 'ch=ch6', chatre6: 'ch=ch6', giaicuu7: 'ch=ch7', daubay7: 'ch=ch7', intro8: 'ch=ch8&den=6', dencuoi: 'ch=ch8&den=6', trieu8: 'ch=ch8&den=6', hiep2: 'ch=ch8&round=2&den=6', chuyenhiep: 'ch=ch8&den=6', cutscene: 'ch=ch8&round=2&den=6', hetchiendich: 'ch=ch8&round=2&den=6', vatpham: 'ch=ch1', dubaovp: 'ch=ch1', menuchinh: 'ch=ch1', chitiet: 'ch=ch1', caidat: 'ch=ch1', ketqua: 'ch=ch1', xoaynhac: 'ch=ch1', vongnut: 'ch=ch2', cachchoi: 'ch=ch1', thangthoai: 'ch=ch8&den=6', thangcuoi: 'ch=ch8&round=2&den=6', kynang8: 'ch=ch8&den=6', nhantren: 'ch=ch8&den=6', muctieu5: 'ch=ch5', muctieu7: 'ch=ch7', muctieu8: 'ch=ch8&den=6', trangthai8: 'ch=ch8&den=6' };

// Ghi lại mọi cỡ chữ vẽ lên #hud trong một khung hình.
const INIT = `(() => { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font');
  window.__fonts = []; Object.defineProperty(CanvasRenderingContext2D.prototype, 'font', { get() { return d.get.call(this); },
    set(v) { if (this.canvas && this.canvas.id === 'hud') { const m = /(\\d+(?:\\.\\d+)?)px/.exec(v); if (m) window.__fonts.push(+m[1] / (window.devicePixelRatio || 1)); } d.set.call(this, v); } }); })()`;

const CHECK_SQUEEZE = process.env.QA_SQUEEZE === '1';
// T13-1: cảnh kiểm "hai hộp chữ không chồng nhau" — chữ không chồng chữ khác, không bị bảng / nút vẽ sau đè, không bị cắt "…".
const OVERLAP = ['canhbao', 'dubaoha', 'dubaongax', 'intro8', 'thangthoai', 'thangcuoi', 'dencuoi', 'chuyenhiep', 'kynang', 'kynang5', 'kynang6', 'kynang8', 'nhantren', 'muctieu5', 'muctieu7', 'muctieu8', 'trieu8'];
// QA_ONLY=tiles chạy riêng phần chạm ô khi chia nhóm để giữ timeout.
const TILES_ONLY = process.env.QA_ONLY === 'tiles';
const MEASURE = `(() => { const V = __vd, R = V.R, HUD = V.HUD, k = R.cssW / R.dw;
  window.__fonts = []; window.__panels = []; const p0 = HUD.panel; HUD.panel = function (c, x, y, w, h) { if (c === HUD.ctx) window.__panels.push([x * k, y * k, w * k, h * k]); return p0.apply(this, arguments); };
  const ctx = HUD.ctx, fill = ctx.fillText, squeeze = new Map();
  if (${CHECK_SQUEEZE}) ctx.fillText = function (text, x, y, maxWidth) {
    if (maxWidth > 0) {
      const natural = this.measureText(text).width;
      if (natural > maxWidth + .5) squeeze.set(text, Math.min(squeeze.get(text) || 1, maxWidth / natural));
    }
    return fill.apply(this, arguments);
  };
  // Ghi hộp chữ / bảng / nút theo thứ tự vẽ (CSS px) để kiểm chồng chữ (T13-1).
  const ops = [], fr = ctx.fillRect, bt = HUD.button, box = (t, x, y, w, h) => ops.push({ t, x: x * k, y: y * k, w: w * k, h: h * k });
  const fill2 = ctx.fillText; ctx.fillText = function (text, x, y, mw) {
    if (this.globalAlpha > .05 && String(text).trim()) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font), fs = m ? +m[1] : 12, w = Math.min(this.measureText(text).width, mw > 0 ? mw : 1e9);
      const al = this.textAlign, bl = this.textBaseline, x0 = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
      const y0 = bl === 'top' || bl === 'hanging' ? y : bl === 'middle' ? y - fs / 2 : bl === 'bottom' ? y - fs : y - fs * .8;
      ops.push({ t: 'text', s: String(text), x: x0 * k, y: y0 * k, w: w * k, h: fs * .95 * k });
    }
    return fill2.apply(this, arguments);
  };
  ctx.fillRect = function (x, y, w, h) { if (w * h > 400 * k && this.globalAlpha > .3) box('rect', x, y, w, h); return fr.apply(this, arguments); };
  HUD.button = function (c, t, act, x, y, w, h) { if (c === ctx) box('btn', x, y, w, h); return bt.apply(this, arguments); };
  try { HUD.draw(); } finally { HUD.panel = p0; HUD.button = bt; ctx.fillRect = fr; ctx.fillText = fill2; if (${CHECK_SQUEEZE}) ctx.fillText = fill; }
  const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const T = ops.filter(o => o.t === 'text'), gb = HUD.btns.find(b => b.act === 'muctieu_xem') || (HUD.barBot ? { x: 0, y: 0, w: (R.safe[0] + 12 * R.dpr + HUD.barW) , h: HUD.barBot } : null);   // mục tiêu cắt "…" trong thanh mục tiêu (chạm mở đủ; lúc chọn kỹ năng / vật phẩm thì mở lại sau) thì đọc được
  const inGoal = o => gb && o.x >= gb.x * k - 1 && o.y >= gb.y * k - 1 && o.x + o.w <= (gb.x + gb.w) * k + 1 && o.y + o.h <= (gb.y + gb.h) * k + 1;
  const clash = [], cut = T.filter(o => /…$/.test(o.s) && !inGoal(o)).map(o => o.s);
  T.forEach((a, i) => { const ai = ops.indexOf(a);
    for (const b of T.slice(i + 1)) if (b.s !== a.s && over(a, b) > .2 * Math.min(a.w * a.h, b.w * b.h)) clash.push('"' + a.s + '" × "' + b.s + '"');
    for (const b of ops.slice(ai + 1)) if (b.t !== 'text' && over(a, b) > .1 * a.w * a.h && b.w * b.h < .5 * R.cssW * R.cssH) clash.push('"' + a.s + '" bị ' + b.t + ' đè'); });
  const safe = R.safe.map(v => v * k);   // [trái, trên, phải, dưới]
  return { W: R.cssW, H: R.cssH, safe, btns: HUD.btns.filter(b => b.act !== 'lencap' && b.act !== 'canhbao_nen').map(b => ({ act: b.act, x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k, round: !!b.round })),
    panels: window.__panels, fonts: window.__fonts.slice(), squeeze: [...squeeze], clash: [...new Set(clash)].slice(0, 6), cut }; })()`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const report = [], errors = [];
  for (const V of TILES_ONLY ? [] : VIEWS) {
    for (const st of Object.keys(SETUP).filter(k => !process.env.QA_ONLY || new RegExp(process.env.QA_ONLY).test(k))) {   // QA_ONLY=^nghi: chỉ chạy vài trạng thái
      const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: V.dpr, isMobile: true, hasTouch: true });
      const page = await ctx.newPage(); await ctx.addInitScript(INIT);
      page.on('console', m => { if (m.type() === 'error') errors.push(`${V.id}/${st}: ${m.text()}`); });
      page.on('pageerror', e => errors.push(`${V.id}/${st}: ${e.message}`));
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: V.safe }).catch(e => errors.push('safe-area: ' + e.message));
      await page.goto('file://' + ROOT + '/index.html#' + [PAGES[st], 'lang=' + LANG, 'seed=3'].filter(Boolean).join('&'));
      await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 30000 });
      await page.waitForTimeout(400);
      if (process.env.QA_FONT === 'lon') await page.evaluate(() => { __vd.G.fontBig = true; });   // T13-23: QA_FONT=lon → Cỡ chữ Lớn (×1,15) cho toàn bộ HUD
      if (st !== 'xoaynhac') await page.evaluate(() => { __vd.G.portraitOk = true; });   // B1c: cảnh dọc là dự phòng "Vẫn chơi dọc"
      const s = await page.evaluate(SETUP[st]);
      await page.waitForTimeout(1800);   // chờ camera trượt xong rồi mới đo
      const m = await page.evaluate(MEASURE);
      m.focus = await page.evaluate(f => (f || []).map(([x, y]) => __vd.screenOfTile(x, y)), s.focus);
      await page.screenshot({ path: path.join(OUT, `qa-${V.id}-${st}.png`) });
      await ctx.close();
      const bad = [];
      if (!s.ok) bad.push('không dựng được trạng thái');
      const [sl, stp, sr, sb] = m.safe;
      for (const b of m.btns) {
        if (b.round && b.w < 54 - .5) bad.push(`vòng nút ${b.act} ${b.w.toFixed(0)} < 54`);
        if (Math.min(b.w, b.h) < MIN_TAP - .5) bad.push(`nút ${b.act} ${b.w.toFixed(0)}×${b.h.toFixed(0)} < ${MIN_TAP}`);
        if (b.x < sl - .5 || b.y < stp - .5 || b.x + b.w > m.W - sr + .5 || b.y + b.h > m.H - sb + .5) bad.push(`nút ${b.act} ra ngoài vùng an toàn`);
      }
      for (let i = 0; i < m.btns.length; i++) for (let j = i + 1; j < m.btns.length; j++) {
        const a = m.btns[i], b = m.btns[j], gx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w)), gy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
        // nút tròn (vòng nút ngang): đo theo mép tròn, và đòi cạnh ≥ 54 px
        const o = a.round ? a : b.round ? b : null, p = o === a ? b : a;
        const gap = !o ? Math.max(gx, gy) : p.round ? Math.hypot(o.x + o.w / 2 - p.x - p.w / 2, o.y + o.h / 2 - p.y - p.h / 2) - (o.w + p.w) / 2
          : Math.hypot(Math.max(p.x - o.x - o.w / 2, 0, o.x + o.w / 2 - p.x - p.w), Math.max(p.y - o.y - o.h / 2, 0, o.y + o.h / 2 - p.y - p.h)) - o.w / 2;
        if (gap < MIN_GAP - .5) bad.push(`nút ${a.act} / ${b.act} sát nhau (${gap.toFixed(1)} px)`);
      }
      const fmin = Math.min(...m.fonts); if (m.fonts.length && fmin < MIN_FONT - .05) bad.push(`chữ nhỏ nhất ${fmin.toFixed(1)} px < ${MIN_FONT}`);
      if (OVERLAP.includes(st)) { for (const x of m.clash) bad.push('chồng chữ: ' + x); if (!st.startsWith('kynang')) for (const x of m.cut) bad.push('chữ bị cắt: ' + x); }   // mô tả kỹ năng tối đa 2–3 dòng có "…" là luật sẵn có (GDD 1.1, T12-1)
      const squeezeMin = Math.min(1, ...m.squeeze.map(([, ratio]) => ratio));
      if (squeezeMin < .85) bad.push(`ép ngang ${(squeezeMin * 100).toFixed(1)}% < 85%`);
      const portrait = m.H > m.W;
      if (portrait && ['menu', 'dubao', 'chon', 'didoicho', 'noichuyen', 'thap', 'dubaovp', 'chatre6', 'giaicuu7', 'nghi', 'nghicho', 'nghilang', 'nghi6'].includes(st)) for (const b of m.btns.filter(b => !['menu', 'muctieu_xem', 'chitiet', 'vungnguyhiem'].includes(b.act) && !b.act.startsWith('nghi_npc:')))   // T13-1: nhãn chạm nhân vật ở Nghỉ chân bám theo người trong cảnh (PR #85), không phải nút hành động   // thanh trên (gồm nút Vùng nguy hiểm ⚠, T12-20) + nút Chi tiết trên bảng (bảng tự dời) không thuộc vùng ngón cái
        if (b.y < m.H * 2 / 3) bad.push(`nút ${b.act} không ở 1/3 dưới (y=${b.y.toFixed(0)})`);
      if (['dubao', 'tran', 'chon', 'didoicho', 'bangdich', 'xongluot', 'menu', 'noichuyen', 'thap', 'thapsang', 'dubaovp', 'dubao5', 'chatre6', 'giaicuu7', 'daubay7', 'trieu8', 'hiep2', 'vongnut'].includes(st)) for   // danh sách kỹ năng / vật phẩm là bảng chọn tạm thời: chỉ ghi nhận, không tính lỗi
         (const [fx, fy] of m.focus) for (const p of m.panels)
        if (fx >= p[0] && fx <= p[0] + p[2] && fy >= p[1] - 8 && fy <= p[1] + p[3]) bad.push(`bảng che ô (${fx},${fy}) bảng [${p.map(v => v.toFixed(0))}]`);
      if (!st.startsWith('kynang') && st !== 'vatpham') for (const [fx, fy] of m.focus) for (const b of m.btns) if (b.round ? Math.hypot(fx - b.x - b.w / 2, fy - b.y - b.h / 2) <= b.w / 2 : fx >= b.x && fx <= b.x + b.w && fy >= b.y - 8 && fy <= b.y + b.h) bad.push(`nút ${b.act} che ô (${fx},${fy})`);
      report.push({ view: V.id, state: st, fontMin: +fmin.toFixed(1), btns: m.btns.length, bad,
        ...(CHECK_SQUEEZE ? { squeezeMin, squeeze: m.squeeze } : {}) });
      console.log(`${bad.length ? 'FAIL' : 'ok  '} ${V.id}/${st}  chữ≥${fmin.toFixed(1)}px  nút ${m.btns.length}${bad.length ? '\n       - ' + [...new Set(bad)].join('\n       - ') : ''}`);
    }
  }
  // Mọi ô của Ch.1–8 chạm trúng được (pickTile từ toạ độ màn hình của chính ô đó), màn dọc và ngang — ô cao sát mép cũng vậy.
  for (const V of VIEWS.slice(0, process.env.QA_ONLY && !TILES_ONLY ? 0 : 2)) for (const ch of ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8']) {
    const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await ctx.newPage();
    await page.goto('file://' + ROOT + '/index.html#ch=' + ch + '&skip=1&seed=3'); await page.waitForFunction(() => window.__vd && window.__vd.G.play); await page.waitForTimeout(1500);
    const bad = await page.evaluate(() => { const V = window.__vd, S = V.G.map, out = []; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const [sx, sy] = V.screenOfTile(x, y);
      if (sx < 0 || sy < 0 || sx > V.R.cssW || sy > V.R.cssH) continue; const q = V.pickTile(sx, sy); if (q && q.x === x && q.y === y) continue;
      if (q && V.Core.tile(S, q.x, q.y).h > V.Core.tile(S, x, y).h) V.__hidden = (V.__hidden || 0) + 1;   // ô thấp bị sườn cao phía trước che kín: từ tuần 7 mục 4 tính là lỗi (camera tự ngẩng, camElevNeed)
      out.push([x, y]); } return { out, hidden: V.__hidden || 0, elev: Math.round(V.CAM.elev * 1800 / Math.PI) / 10 }; });
    await ctx.close(); report.push({ view: V.id, state: 'chamo-' + ch, hidden: bad.hidden, bad: bad.out.map(b => 'không chạm được ô ' + b) });
    console.log(`${bad.out.length ? 'FAIL' : 'ok  '} ${V.id}/chạm mọi ô ${ch}  camera ${bad.elev}°  ${bad.hidden} ô bị che${bad.out.length ? '  ' + JSON.stringify(bad.out.slice(0, 6)) : ''}`);
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'qa-mobile.json'), JSON.stringify({ lang: LANG, report, errors }, null, 1));
  if (errors.length) console.log('LỖI CONSOLE:\n  ' + errors.join('\n  '));
  if (CHECK_SQUEEZE) {
    console.log('\n| Cảnh | Khung nhìn | Tỷ lệ thấp nhất |\n|---|---|---:|');
    for (const r of report.filter(r => r.squeezeMin != null)) console.log(`| ${r.state} | ${r.view} | ${(r.squeezeMin * 100).toFixed(1)}% |`);
  }
  const nbad = report.filter(r => r.bad.length).length;
  console.log(`${report.length - nbad}/${report.length} trạng thái đạt · lỗi console: ${errors.length}`);
  process.exit(nbad || errors.length ? 1 : 0);
})();
