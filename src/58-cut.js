// ===== Vân Đăng · Cutscene — hoạt cảnh diễn (GDD 9.3; tuần 10 mục 3b-2: rước đèn kết game) — CHỈ phần vẽ =====
// Kịch bản là dữ liệu (data/cutscenes.json): dur, pose (vị trí đầu của nhân vật), procession (đèn của dân), steps [{ t, cam, who, act, line }].
// Phát bằng một GSAP Timeline dừng sẵn, tua tới đồng hồ của cutscene (G.cs.t, tăng bằng dt của vòng lặp game trong step) → record.js khớp
// từng khung, Bỏ qua được (nút / Esc / Enter). Không có logic trận: không đổi S, không gọi RNG; vị trí nhân vật chỉ là vị trí vẽ (cutPose).
//   act: procession (đèn của dân đi từ bến / thềm Nam lên vây quanh tháp) · sparks (mỗi đèn gửi một đốm lửa lên đỉnh tháp) ·
//        flare (tháp bùng sáng, dùng thapBurst của 57-thap) · rise (đốm lửa bay lên trời, khép cảnh) · walk:x,y · face:x,y (của who).
//   Câu thoại: bước có line → HUD hiện hộp hội thoại (who null = lời kể) tới câu sau / tối đa 4 giây.
// Ba kiểu dùng (tuần 10 mục 4):
//   · kết game (mặc định): hết cutscene / Bỏ qua → G.ending = số liệu màn Hết chiến dịch (Save.campaignStats).
//   · mở lần Nghỉ chân (opt.onEnd): nhân vật ngồi ở chỗ của cảnh (keep), câu của người đã mất / vắng bị bỏ (opt.mute); xong gọi onEnd.
//   · khoảnh khắc thắp tháp (opt.moment = P.cut; kịch bản rel: cam lệch so với ô tháp): đồng hồ là P.cut.t của logic (cutSync);
//     Bỏ qua = Play.skipCut; không ẩn quân, không đổi gì trong trận.
const CUTV = { GS: typeof gsap !== 'undefined' ? gsap : null };

function cutStart(id, opt) {
  const o = opt || {}, def = DATA.cutscenes && DATA.cutscenes[id], S = G.map;
  if (G.cs && G.cs.tl) G.cs.tl.kill();
  G.cs = null;
  if (!def || !CUTV.GS) { if (o.onEnd) o.onEnd(); else if (!o.moment) cutEnd(); return; }
  const a0 = def.rel ? (o.anchor || [0, 0]) : [0, 0];
  const w = (c, r) => tileWorld(S, c, r), cw = cam => w(Math.max(0, Math.min(S.w - 1, a0[0] + cam[0])), Math.max(0, Math.min(S.h - 1, a0[1] + cam[1])));
  const first = def.steps.find(s => s.cam) || { cam: def.rel ? [0, 0, 1] : [S.w / 2, S.h / 2, 1] }, c0 = cw(first.cam);
  const st = { cx: c0.x, cz: c0.z, zoom: first.cam[2], proc: 0, sp: 0, fl: 0, rise: 0, P: {} };
  if (o.moment) Object.assign(st, { cx: CAM.x, cz: CAM.z, zoom: CAM.zoom });   // trong trận: lia từ camera đang đứng, không nhảy cảnh
  for (const tpl in def.pose || {}) { const p = w(def.pose[tpl][0], def.pose[tpl][1]); st.P[tpl] = { x: p.x, z: p.z, yaw: PI, mv: 0 }; }
  const tl = CUTV.GS.timeline({ paused: true }), steps = def.steps, dur = def.dur;
  steps.forEach((s, i) => {
    if (s.cam) {
      const nx = steps.slice(i + 1).find(q => q.cam), d = Math.max(.3, Math.min(1.8, (nx ? nx.t : dur) - s.t)), p = cw(s.cam);
      tl.to(st, { cx: p.x, cz: p.z, zoom: s.cam[2], duration: i ? d : o.moment ? .6 : .01, ease: 'sine.inOut' }, s.t);
    }
    const a = s.act || '';
    if (a === 'procession') { const e = steps.find(o => o.act === 'sparks'); tl.to(st, { proc: 1, duration: Math.max(1, (e ? e.t : s.t + 6) - s.t), ease: 'none' }, s.t); }
    else if (a === 'sparks') tl.to(st, { sp: 1, duration: 2, ease: 'none' }, s.t);
    else if (a === 'flare') tl.to(st, { fl: 1, duration: 2.5, ease: 'none' }, s.t);
    else if (a === 'rise') tl.to(st, { rise: 1, duration: Math.max(.5, dur - s.t), ease: 'none' }, s.t);
    else if (/^(walk|face):/.test(a) && s.who) {
      const Q = st.P[s.who] || (st.P[s.who] = null); if (!Q) return;
      const [x, y] = a.split(':')[1].split(',').map(Number), p = w(x, y);
      tl.to(Q, { yaw: Math.atan2(p.x - Q.x, p.z - Q.z), duration: .35, ease: 'sine.out' }, s.t);   // hướng tính theo vị trí lúc dựng (đủ cho kịch bản ngắn)
      if (a[0] === 'w') { tl.to(Q, { x: p.x, z: p.z, duration: 1.4, ease: 'sine.inOut' }, s.t); tl.to(Q, { mv: 1, duration: .1 }, s.t); tl.to(Q, { mv: 0, duration: .2 }, s.t + 1.3); Q.x = p.x; Q.z = p.z; }
    }
  });
  // vị trí sau cùng ở trên chỉ để tính hướng bước sau; trả lại vị trí đầu cho Timeline tua từ 0
  for (const tpl in def.pose || {}) { const p = w(def.pose[tpl][0], def.pose[tpl][1]); Object.assign(st.P[tpl], { x: p.x, z: p.z, yaw: PI, mv: 0 }); }
  tl.render(0, false, true);
  G.cs = { id, def, t: 0, dur, st, tl, lan: cutLanterns(S, def), moment: o.moment || null, onEnd: o.onEnd || null, keep: !!(o.onEnd || o.moment), mute: o.mute || null };
  G.sel = null; camReset && camReset();
}
function cutStep(dt) {
  const cs = G.cs; if (!cs || cs.moment) return;   // khoảnh khắc trong trận: cutSync tua theo P.cut.t
  cs.t = Math.min(cs.dur, cs.t + dt); cs.tl.totalTime(cs.t);
  if (cs.t >= cs.dur) cutEnd();
}
// Khoảnh khắc tháp sáng (gọi mỗi bước sau Play.advance): P.cut xuất hiện → dựng cutscene theo P.cut.id (id lạ dùng 'thap'); mất → dọn.
function cutSync(P) {
  const q = P && P.cut;
  if (G.cs && G.cs.moment && G.cs.moment !== q) cutEnd();
  if (!q) return;
  if (!G.cs) cutStart(DATA.cutscenes && DATA.cutscenes[q.id] ? q.id : 'thap', { moment: q, anchor: [q.x, q.y] });
  const cs = G.cs; if (!cs) return;
  cs.t = Math.max(0, Math.min(cs.dur, q.t)); cs.tl.totalTime(cs.t);
}
function cutSkip() { if (!G.cs) return false; if (G.cs.moment) Play.skipCut(G.play); cutEnd(); return true; }
function cutEnd() {
  const cs = G.cs; if (cs && cs.tl) cs.tl.kill();
  G.cs = null;
  if (cs && cs.moment) return;
  if (cs && cs.onEnd) { cs.onEnd(); return; }
  G.csDone = true;
  G.ending = G.campaign ? Save.campaignStats(G.campaign) : { lanterns: 0, turns: 0, chapters: 0, alive: 0, total: 0, lost: [], money: 0 };
  G.ending.cards = G.campaign ? Save.endCards(G.campaign, DATA) : []; G.ending.card = 0;   // CC-4 (D2): thẻ "sau đêm ấy…"
}
// Câu đang hiện: bước có line gần nhất đã tới, còn hiện tới câu sau hoặc tối đa 4 giây.
function cutLine() {
  const cs = G.cs; if (!cs) return null;
  let cur = null; for (const s of cs.def.steps) { if (s.t > cs.t) break; if (s.line != null) cur = cs.mute && cs.mute.has(s.who) ? null : s; }
  if (!cur || cs.t - cur.t > 4) return null;
  return { who: cur.who, text: T(Save.cutLineKey(cs.def, cs.id, cur.line, G.campaign ? Save.lanterns(G.campaign) : 0)) };   // CC-4 (D1): câu khép theo số đèn
}
// Camera (gọi cuối updateCamera): đặt thẳng vị trí / zoom theo Timeline.
function cutCamera() { const st = G.cs.st; CAM.man = false; CAM.x = CAM.sx = CAM.fx = st.cx; CAM.z = CAM.sz = CAM.fz = st.cz; CAM.zoom = st.zoom; }
// Vị trí vẽ của quân trong cutscene: quân không phải phe ta ẩn đi (Ngư tinh đã lặn — outro); nhân vật có pose đi theo Timeline.
function cutPose(u) {
  const cs = G.cs; if (!cs || cs.moment) return null;
  if (u.side !== 'ta' && !cs.keep) return { hide: true };
  const Q = cs.st.P[u.tpl]; if (!Q) return null;
  const tt = worldTile(G.map, Q.x, Q.z), y = Core.inside(G.map, tt.x, tt.y) ? standY(G.map, tt.x, tt.y) : 0;
  return { x: Q.x, z: Q.z, y, yaw: Q.yaw, mv: Q.mv };
}

// Đèn của dân: số đèn = 4 + 2 × Save.lanterns (tối đa 2 × số ô xuất phát). Mỗi đèn: ô xuất phát (lệch nhẹ khi dùng lại ô) → ô đi qua gần nhất → vòng
// quanh tháp. Dựng một lần (tất định theo chỉ số, không RNG).
function cutLanterns(S, def) {
  const P = def.procession; if (!P) return [];
  const nL = G.campaign ? Save.lanterns(G.campaign) : 0, from = P.from, n = Math.max(6, Math.min(from.length * 2, 4 + 2 * nL));
  const to = tileWorld(S, P.to[0], P.to[1]), out = [];
  for (let i = 0; i < n; i++) {
    const f = from[i % from.length], o = i >= from.length ? .45 : 0, p0 = tileWorld(S, f[0], f[1]);
    const v = P.via.slice().sort((a, b) => (Math.abs(a[0] - f[0]) + Math.abs(a[1] - f[1])) - (Math.abs(b[0] - f[0]) + Math.abs(b[1] - f[1])))[0], pv = tileWorld(S, v[0], v[1]);
    const a = i / n * TAU + .4, r = TS * (1.35 + (i % 2) * .45);
    out.push({ a: [p0.x + o * TS, p0.z + o * TS * .6], b: [pv.x + Math.sin(i * 2.1) * .5, pv.z + Math.cos(i * 1.7) * .5], c: [to.x + Math.cos(a) * r, to.z + Math.sin(a) * r], d: i / n, col: i % 3 === 1 ? [1, .32, .2] : i % 3 === 2 ? [1, .55, .2] : [1, .78, .32], sd: i * 2.37 });
  }
  return out;
}
const cutGround = (x, z) => { const S = G.map, t = worldTile(S, x, z); return Core.inside(S, t.x, t.y) ? standY(S, t.x, t.y) : 0; };

function cutFX(S, P, t, A, SG) {
  const cs = G.cs; if (!cs || typeof G === 'undefined' || !G.B) return;
  const st = cs.st, pr = cs.def.procession, tw = pr && (S.towers || []).find(o => o.x === pr.to[0] && o.y === pr.to[1]);
  const tp = pr ? tileWorld(S, pr.to[0], pr.to[1]) : { x: 0, z: 0 }, y0 = pr ? standY(S, pr.to[0], pr.to[1]) : 0;
  const F = pr && G.B.fires.find(f => f.tx === pr.to[0] && f.ty === pr.to[1]), top = F ? F.y : y0 + 3.4;
  const n = cs.lan.length;
  cs.lan.forEach((L, i) => {
    const k = Math.max(0, Math.min(1, st.proc * 1.35 - L.d * .35)), e = k * k * (3 - 2 * k);
    const [x, z] = e < .5 ? [L.a[0] + (L.b[0] - L.a[0]) * e * 2, L.a[1] + (L.b[1] - L.a[1]) * e * 2] : [L.b[0] + (L.c[0] - L.b[0]) * (e * 2 - 1), L.b[1] + (L.c[1] - L.b[1]) * (e * 2 - 1)];
    const g = cutGround(x, z), sway = Math.sin(t * 5 + L.sd) * .05 * (k > 0 && k < 1 ? 1 : .3), y = g + 1.45 + Math.abs(Math.sin(t * 4 + L.sd)) * .06 * (k < 1 ? 1 : 0);
    const gave = Math.max(0, Math.min(1, st.sp * 1.6 - L.d * .6)), fl = (.85 + .15 * Math.sin(t * 7 + L.sd)) * (1 - gave * .35), c = L.col;
    A.push(x + sway, y, z, .55 * fl, .55 * fl, 0, 0, c[0] * 1.6, c[1] * 1.6, c[2] * 1.6, .95, 2, 0, 0, 0);    // đèn ông sao (lõi)
    A.push(x + sway, y, z, 2 * fl, 2 * fl, 0, 0, c[0] * .4, c[1] * .4, c[2] * .4, .7, 2, 0, 0, 0);           // quầng
    A.push(x, g + .06, z, TS * 1.1, TS * 1.1, 0, 0, .8 * fl, .55 * fl, .2 * fl, .5, 2, 0, 0, 1);              // ánh ấm trên đất
    if (gave > 0 && gave < 1) {   // đốm lửa bay từ đèn lên đỉnh tháp
      const q = gave, sx = x + (tp.x - x) * q + Math.cos(q * 8 + i) * .25 * (1 - q), sz = z + (tp.z - z) * q + Math.sin(q * 8 + i) * .25 * (1 - q), sy = y + (top - y) * q + Math.sin(q * PI) * 1.2;
      A.push(sx, sy, sz, .2, .2, 0, 0, 2.6, 2, .7, Math.sin(q * PI), 0, 0, 0, 0); A.push(sx, sy, sz, .7, .7, 0, 0, .9, .6, .2, .5 * Math.sin(q * PI), 2, 0, 0, 0);
    }
  });
  if (tw && st.fl > 0 && st.fl < 1 && typeof thapBurst === 'function') thapBurst(A, SG, S, tw, tp, y0, top, st.fl, t, 5.1);
  if (st.sp > 0) { const g = Math.min(1, st.sp) * (.85 + .15 * Math.sin(t * 3)); A.push(tp.x, top + .3, tp.z, 4.5 * g, 4.5 * g, 0, 0, 1.3, .95, .45, .45, 2, 0, 0, 0); }   // tháp ấm dần
  if (st.rise > 0) for (let i = 0; i < 26; i++) {   // đốm lửa bay lên trời
    const q = ((st.rise * 1.6 + i / 26) % 1), a = i * 2.39 + t * .3, r = .4 + q * 2.2 + (i % 3) * .3;
    A.push(tp.x + Math.cos(a) * r, top + .5 + q * 9, tp.z + Math.sin(a) * r, .22, .22, 0, 0, 2.4, 1.8, .7, Math.sin(q * PI) * Math.min(1, st.rise * 4), 0, 0, 0, 0);
  }
  void n; void P; void SG;
}
