// ===== Vân Đăng · Hoạt ảnh hiển thị bằng GSAP Timeline (tuần 6) =====
// GDD mục 1: GSAP chỉ để PHÁT LẠI. Đường đi, kết quả từng đòn, HP, ai ngã… do logic (36-play, 36-combat) tính trước;
// file này dựng Timeline từ dữ liệu đó và không ghi gì ngược vào logic.
//
// Đồng hồ: mọi Timeline tạo ở trạng thái paused và KHÔNG chạy theo ticker/đồng hồ thật của GSAP. Mỗi bước của vòng lặp game,
// Anim.sync(P) tua Timeline tới đúng P.anim.t / P.battle.t (Play tăng hai giá trị này bằng dt của vòng lặp, kể cả khi tua x2/x4).
// → cùng seed + cùng chuỗi dt = cùng giá trị ở từng khung hình; tools/record.js (dt = 1/60) chụp ra đúng từng khung như nhau.
//
// Đi:   mỗi ô một đoạn STEP_TIME: x/z tuyến tính, y = nền (tuyến tính) + nảy (sine lên rồi xuống), quay mặt theo hướng bước.
// Trận: mỗi đòn một đoạn STRIKE_TIME: lao tới (lunge) + vung (atk) → ở IMPACT: trúng (giật lùi + chớp, HP tụt trong DRAIN)
//       hoặc trượt (né sang bên) → số sát thương / "Trượt" bay lên trong POPUP → lùi về. Phản đòn và đánh đôi là các đòn
//       tiếp theo trong nhật ký Core.fight. Hết đòn: bên ngã rút lui (chìm + mờ) trong KO_TIME, rồi +EXP tới hết trận.
// Chốt hạ (GDD 1.1): đòn chí mạng / hạ gục dừng hình HITSTOP ngay lúc trúng (mọi tư thế đứng yên, số hiện nhưng chưa bay) rồi chạy
//       tiếp; V.shake bật lúc trúng, tắt dần sau dừng hình. Mốc từng đòn lấy từ Play.beats (cùng độ dài với P.battle.dur).
// T13-9: + V.zoom (camera vào giữa hai bên, Play.beats .zoom), V.flash (đảo sáng ~2 khung), nén thân bên đánh (crouch), co giãn bên bị đánh (sq), rung theo hướng đòn.
// Kéo (tuần 8 mục 3): trận có res.pull thì sau đòn cuối (Play.beats → tPull) V.pull 0 → 1: quân bị Ma da kéo trượt xuống ô nước.
// Chạy được trong Node (tools/test_anim.js): chỉ cần biến toàn cục gsap; vị trí ô do hàm place(x, y) → {x, y, z} truyền vào.
const Anim = (() => {
  const GS = typeof gsap !== 'undefined' ? gsap : null;
  if (GS) {
    GS.ticker.lagSmoothing(0);                       // không tự bù khung hình chậm (đồng hồ là của game)
    GS.defaults({ ease: 'none', overwrite: false, lazy: false });   // lazy: false → giá trị ghi ngay khi tua, không dồn sang tick sau
    GS.config({ nullTargetWarn: false, autoSleep: 60 });
  }
  const T = () => Play.TIMING;
  const NONE = { immediateRender: false };
  const on = v => Object.assign({}, NONE, v);

  // ----- Đi -----
  // path: [[x,y],…] (ô đầu = ô đứng); place(x, y) → toạ độ thế giới. Trả về { tl, o } với o = tư thế đang hiện.
  function buildWalk(path, place) {
    const ST = T().STEP_TIME, p0 = place(path[0][0], path[0][1]);
    const o = { x: p0.x, z: p0.z, base: p0.y, hop: 0, yaw: 0, k: 0 }, tl = GS.timeline({ paused: true });
    for (let i = 0; i + 1 < path.length; i++) {
      const [x0, y0] = path[i], [x1, y1] = path[i + 1], a = place(x0, y0), b = place(x1, y1), t0 = i * ST;
      const hop = .12 + Math.abs(b.y - a.y) * .6;
      tl.set(o, on({ yaw: Math.atan2(x1 - x0, y1 - y0) }), t0);
      tl.fromTo(o, { x: a.x, z: a.z, base: a.y, k: 0 }, on({ x: b.x, z: b.z, base: b.y, k: 1, duration: ST, ease: 'none' }), t0);
      tl.fromTo(o, { hop: 0 }, on({ hop, duration: ST / 2, ease: 'sine.out' }), t0);   // = hop·sin(k·π) như bản trước
      tl.fromTo(o, { hop }, on({ hop: 0, duration: ST / 2, ease: 'sine.in' }), t0 + ST / 2);
    }
    if (path.length > 1) tl.set(o, on({ k: 1 }), (path.length - 1) * ST);
    return { tl, o };
  }

  // ----- Trận -----
  // b = P.battle { a, d, res: Core.fight, hp0, growth, dur }. Trả về { tl, V }; V là trạng thái hiển thị mà Timeline ghi vào.
  function buildBattle(b) {
    const { STRIKE_TIME: ST, IMPACT, DRAIN, POPUP, KO_TIME, SHAKE_TIME, ZOOM_IN, ZOOM_OUT, FLASH_T, WIND_T, SQUASH_T } = T(), st = b.res.strikes, o = b.res.outcome, B = Play.beats(b.res);
    const pose = () => ({ atk: -1, lunge: 0, flinch: 0, flash: 0, dodge: 0, crouch: 0, sq: 0 });
    const V = { cur: -1, imp: 0, stop: 0, shake: 0, zoom: 1, flash: 0, ko: 0, koOn: 0, exp: 0, end: 0, hp: Object.assign({}, b.hp0), U: { [b.a.uid]: pose(), [b.d.uid]: pose() }, pops: [] };
    const tl = GS.timeline({ paused: true });
    st.forEach((s, j) => {
      // Mốc của đòn j (Play.beats): t0 bắt đầu, ti lúc trúng, hs = dừng hình (0 với đòn thường), tr = lúc chạy lại sau dừng hình.
      const { t0, ti, stop: hs, len, shake, zoom: zm } = B.strikes[j], tr = ti + hs, F = V.U[s.from], D = V.U[s.to];
      tl.set(V, on({ cur: j, imp: 0 }), t0);
      // Lao tới + vung (nhịp vung atk 0 → 1 trong IMPACT/.45 giây, tuyến tính), rồi lùi về chỗ. Dừng hình: mọi thứ đứng yên ở tư thế lúc trúng.
      const aI = .45;   // atk tại lúc trúng
      tl.fromTo(F, { atk: 0 }, on({ atk: aI, duration: IMPACT, ease: 'none' }), t0);
      tl.fromTo(F, { atk: aI }, on({ atk: 1, duration: IMPACT / .45 - IMPACT, ease: 'none' }), tr);
      tl.fromTo(F, { lunge: 0 }, on({ lunge: 1, duration: IMPACT, ease: 'power2.in' }), t0);
      tl.to(F, on({ lunge: 0, duration: ST - IMPACT - .12, ease: 'power2.out' }), tr);
      tl.set(F, on({ atk: -1 }), t0 + len - 1e-4);
      tl.set(V, on({ imp: 1 }), ti);
      if (hs > 0) { tl.set(V, on({ stop: 1 }), ti); tl.set(V, on({ stop: 0 }), tr); }
      // Rung camera (đòn nặng): bật ở lúc trúng, giữ trong lúc dừng hình, tắt dần trong SHAKE_TIME. Phần vẽ đọc V.shake (rung tắt → bỏ qua).
      if (shake > 0) { tl.set(V, on({ shake }), ti); tl.fromTo(V, { shake }, on({ shake: 0, duration: SHAKE_TIME, ease: 'power2.out' }), tr); }
      // Nhịp nén (T13-9): bên đánh hạ thấp người ~WIND_T giây đầu đòn rồi nhả vào đà vung.
      tl.fromTo(F, { crouch: 0 }, on({ crouch: 1, duration: WIND_T, ease: 'power2.out' }), t0);
      tl.to(F, on({ crouch: 0, duration: IMPACT - WIND_T, ease: 'power1.in' }), t0 + WIND_T);
      // Zoom chốt hạ + đảo sáng 1–2 khung (chỉ đòn nặng): chạy theo đồng hồ trận như V.shake.
      if (zm > 1) {
        tl.fromTo(V, { zoom: 1 }, on({ zoom: zm, duration: ZOOM_IN, ease: 'power2.out' }), ti - ZOOM_IN);
        tl.to(V, on({ zoom: 1, duration: ZOOM_OUT, ease: 'power2.inOut' }), tr);
        tl.set(V, on({ flash: 1 }), ti); tl.set(V, on({ flash: 0 }), ti + FLASH_T);
      }
      if (s.hit) {
        // Co giãn thân bên bị đánh: bẹp xuống lúc trúng (giữ trong dừng hình), bật lại có nảy.
        tl.set(D, on({ sq: s.crit ? 1 : .6 }), ti);
        tl.fromTo(D, { sq: s.crit ? 1 : .6 }, on({ sq: 0, duration: SQUASH_T, ease: 'back.out(3)' }), tr);
        const fl = s.crit ? 1 : .5;
        tl.set(D, on({ flinch: 1, flash: fl }), ti);
        tl.fromTo(D, { flinch: 1, flash: fl }, on({ flinch: 0, flash: 0, duration: .3, ease: 'none' }), tr);
        tl.to(V.hp, on({ [s.to]: s.targetHp, duration: DRAIN, ease: 'power1.out' }), tr);
        if (s.drain) tl.to(V.hp, on({ [s.from]: s.srcHp, duration: DRAIN, ease: 'power1.out' }), tr);   // hút máu (Đầu bay, tuần 10 mục 2)
      } else {   // trượt: bên bị đánh né sang bên rồi về (đòn trượt không có dừng hình)
        tl.fromTo(D, { dodge: 0 }, on({ dodge: 1, duration: .14, ease: 'power2.out' }), ti - .1);
        tl.to(D, on({ dodge: 0, duration: .3, ease: 'power1.inOut' }), ti + .12);
      }
      const p = { uid: s.to, hit: s.hit, crit: s.crit, damage: s.damage, broke: s.broke, from: s.from, age: 0, on: 0 };
      V.pops.push(p);
      tl.set(p, on({ on: 1, age: 0 }), ti);   // số hiện ngay lúc trúng, đứng yên trong lúc dừng hình rồi mới bay lên
      tl.fromTo(p, { age: 0 }, on({ age: 1, duration: POPUP, ease: 'none' }), tr);
      tl.set(p, on({ on: 0 }), tr + POPUP);
    });
    const tKO = B.tKO;
    tl.set(V, on({ cur: -1, imp: 0, exp: 1 }), tKO);
    if (o) { tl.set(V, on({ koOn: 1 }), tKO); tl.fromTo(V, { ko: 0 }, on({ ko: 1, duration: KO_TIME, ease: 'power1.in' }), tKO); }
    // Ma da kéo xuống nước (tuần 8 mục 3): V.pull 0 → 1 từ B.tPull (sau đòn cuối) trong ~PULL_TIME; quân bị kéo trượt từ ô cũ xuống ô nước.
    // Lặn lùi (Ngư tinh, T13-5): cùng nhịp — trượt từ ô bị đánh xuống ô nước sâu (Play.slideOf).
    if (B.tPull != null) { V.pull = 0; tl.fromTo(V, { pull: 0 }, on({ pull: 1, duration: T().PULL_TIME * .8, ease: 'power2.inOut' }), B.tPull); }
    if (b.skill) skillOnBattle(tl, V, b, B);
    tl.set(V, on({ end: 1 }), b.dur);   // ghim độ dài Timeline = b.dur (Play kết thúc trận đúng lúc này)
    return { tl, V, B };
  }

  // ----- Kỹ năng (tuần 7 mục 2, GDD 1.1 luật "sống" + 2.6) -----
  // Hiệu ứng đã ghi nhận (Core.useSkill → effects) mà không bị bỏ qua (điều kiện không khớp).
  const fxOn = (effects, type, id) => (effects || []).some(e => e.type === type && !e.skipped && e.applied !== false && (id === undefined || e.id === id));   // bị chặn (noStatus, Ướt…) thì không vẽ
  // Kỹ năng có sát thương (Hỏa) phát như trận: thêm các rãnh vào cùng Timeline trận, không kéo dài trận (mọi tween kết thúc trước b.dur).
  //   SK.stream: luồng lửa xanh bay từ người dùng tới mục tiêu (0 → 1 trong lúc lao tới + vung của đòn đầu), SK.tail: đuôi luồng tắt dần.
  //   SK.burn: dấu hiệu Bỏng trên mục tiêu (trúng + hiệu ứng không bị bỏ qua) · SK.fire: dấu hiệu ô rừng cháy (ignite).
  //   Logic thật của Bỏng / ô cháy ở tuần 8; ở đây chỉ là dấu hiệu trong lúc phát.
  function skillOnBattle(tl, V, b, B) {
    const SK = V.SK = { stream: 0, tail: 0, burn: 0, fire: 0, arc: 0 }, s0 = B.strikes[0];
    if (!s0) return;
    const { t0, ti, stop } = s0, tr = ti + stop, end = Math.max(tr + .05, b.dur - .3);
    tl.fromTo(SK, { stream: 0 }, on({ stream: 1, duration: ti - t0, ease: 'power1.in' }), t0);
    tl.fromTo(SK, { tail: 0 }, on({ tail: 1, duration: .3, ease: 'power1.out' }), tr);
    const hit = b.res.strikes[0].hit;
    if (hit && fxOn(b.effects, 'status', 'bong')) { tl.fromTo(SK, { burn: 0 }, on({ burn: 1, duration: .25, ease: 'power2.out' }), tr); tl.to(SK, on({ burn: 0, duration: .3 }), end); }
    if (fxOn(b.effects, 'chain')) { tl.fromTo(SK, { arc: 0 }, on({ arc: 1, duration: .3, ease: 'power2.out' }), tr); tl.to(SK, on({ arc: 0, duration: .25 }), end); }   // Sét Ướt lan (tuần 9 mục 4)
    if (fxOn(b.effects, 'ignite')) { tl.fromTo(SK, { fire: 0 }, on({ fire: 1, duration: .35, ease: 'power2.out' }), tr); tl.to(SK, on({ fire: 0, duration: .3 }), end); }
  }

  // Kỹ năng không có trận: c = P.cast { u, tg, skill, x, y, ux, uy, effects, dur, ti }. Trả về { tl, V }.
  // Rãnh chung: V.k (0 → 1 cả lần dùng), V.imp (0/1 từ mốc tác động), V.cast (tư thế người dùng: vung như đánh, rig.atk),
  //   V.flare (đèn lồng / nhạc cụ bùng sáng), V.fade (1 → 0 ở cuối, mọi dấu hiệu tắt dần).
  // Rãnh riêng (0 → 1 trừ khi ghi khác):
  //   soi: glow (quầng sáng bán kính 2 trên ô), ring (vòng sáng loang ra, tuổi 0 → 1)
  //   tran: wave (sóng đẩy đi từ người dùng qua mục tiêu), slide (−1 = không trượt; 0 → 1 mục tiêu trượt từ ô cũ sang ô mới — đẩy thật, tuần 8 mục 2)
  //         hoặc push (bị chặn: nảy ra rồi về ô — va), stun (dấu hiệu Choáng, chỉ Ma)
  //   hoa: (có trận, xem skillOnBattle) · ho: shield (khiên quanh quân), pulse (vòng sáng lúc dựng khiên)
  //   hat_xam: notes (nốt nhạc bay tới mục tiêu), lift (mục tiêu sáng lên: được hành động thêm — chạy thật ở tuần 8)
  //   noi_phet: words (chữ bay tới mục tiêu), daze (dấu hiệu −Trúng quay trên đầu) · ve_khich: ring (vòng hô hào bán kính 2), up (mũi tên +Sức trên đồng minh)
  //   khác (vd chua — hồi máu): heal (đốm sáng xanh bay lên)
  function buildCast(c) {
    const ti = c.ti, dur = c.dur, fe = Math.max(ti + .1, dur - .28), tl = GS.timeline({ paused: true });
    const V = { k: 0, imp: 0, cast: -1, flare: 0, fade: 1, glow: 0, ring: 0, wave: 0, push: 0, slide: -1, stun: 0, shield: 0, pulse: 0, notes: 0, lift: 0, words: 0, daze: 0, up: 0, heal: 0, end: 0 };
    tl.fromTo(V, { k: 0 }, on({ k: 1, duration: dur, ease: 'none' }), 0);
    tl.fromTo(V, { cast: 0 }, on({ cast: .45, duration: ti, ease: 'none' }), 0);
    tl.fromTo(V, { cast: .45 }, on({ cast: 1, duration: Math.min(.4, fe - ti), ease: 'none' }), ti);
    tl.set(V, on({ cast: -1 }), Math.min(fe, ti + .4));
    tl.fromTo(V, { flare: 0 }, on({ flare: 1, duration: ti, ease: 'power2.in' }), 0);
    tl.to(V, on({ flare: 0, duration: fe - ti, ease: 'power1.out' }), ti);
    tl.set(V, on({ imp: 1 }), ti);
    tl.fromTo(V, { fade: 1 }, on({ fade: 0, duration: dur - fe, ease: 'power1.in' }), fe);
    const sk = c.skill;
    if (sk === 'soi' || sk === 'trieu') {   // Triều (tuần 9 mục 4): nước dâng trên ô = glow + vòng loang như Soi
      tl.fromTo(V, { glow: 0 }, on({ glow: 1, duration: ti + .15, ease: 'power2.out' }), 0);
      tl.fromTo(V, { ring: 0 }, on({ ring: 1, duration: .6, ease: 'power1.out' }), ti);
    } else if (sk === 'tran' || sk === 'cuon') {   // Cuốn (tuần 9 mục 4): dòng nước kéo = sóng + trượt như Trấn (pushFx.pull)
      tl.fromTo(V, { wave: 0 }, on({ wave: 1, duration: ti + .3 - .12, ease: 'power1.out' }), .12);
      // Tuần 8 mục 2: đẩy thật. Bị đẩy sang ô mới → slide 0 → 1 (trượt từ ô cũ tới ô mới, logic đã chốt ô mới);
      // bị chặn (va) → push nảy ra ~0,3 ô rồi về như cũ; Trói → chỉ rung (push nhỏ).
      const pf = (c.effects || []).find(e => e.type === 'push' && !e.skipped);
      if (pf && pf.moved) tl.fromTo(V, { slide: 0 }, on({ slide: 1, duration: .26, ease: 'power3.out' }), ti);
      else {
        const amp = pf && pf.why === 'rooted' ? .25 : .7;
        tl.fromTo(V, { push: 0 }, on({ push: amp, duration: .12, ease: 'power2.out' }), ti);
        tl.to(V, on({ push: 0, duration: .22, ease: 'bounce.out' }), ti + .12);
      }
      if (fxOn(c.effects, 'status', 'choang')) tl.fromTo(V, { stun: 0 }, on({ stun: 1, duration: .2, ease: 'back.out' }), ti + .08);
    } else if (sk === 'ho') {
      tl.fromTo(V, { shield: 0 }, on({ shield: 1, duration: .22, ease: 'back.out' }), ti);
      tl.fromTo(V, { pulse: 0 }, on({ pulse: 1, duration: .45, ease: 'power1.out' }), ti);
    } else if (sk === 'hat_xam') {
      tl.fromTo(V, { notes: 0 }, on({ notes: 1, duration: fe - .05, ease: 'none' }), .05);
      tl.fromTo(V, { lift: 0 }, on({ lift: 1, duration: .25, ease: 'power2.out' }), ti + .15);
    } else if (sk === 'noi_phet') {
      tl.fromTo(V, { words: 0 }, on({ words: 1, duration: ti + .1, ease: 'power1.in' }), 0);
      tl.fromTo(V, { daze: 0 }, on({ daze: 1, duration: .2, ease: 'back.out' }), ti + .1);
    } else if (sk === 've_khich') {
      tl.fromTo(V, { ring: 0 }, on({ ring: 1, duration: .55, ease: 'power1.out' }), ti - .05);
      tl.fromTo(V, { up: 0 }, on({ up: 1, duration: .5, ease: 'power2.out' }), ti + .1);
    } else {
      tl.fromTo(V, { heal: 0 }, on({ heal: 1, duration: fe - ti, ease: 'none' }), ti);
      if (sk === 'suong_mat') tl.fromTo(V, { pulse: 0 }, on({ pulse: 1, duration: .5, ease: 'power1.out' }), ti);   // Sương Mát: vòng sương loang dưới chân
    }
    tl.set(V, on({ end: 1 }), dur);   // ghim độ dài Timeline = P.cast.dur
    return { tl, V };
  }

  // ----- Đồng bộ với Play (gọi mỗi bước của vòng lặp game, sau Play.update) -----
  const cur = { walk: null, wk: null, battle: null, bk: null, fired: 0, cast: null, ck: null, ev: 0, bev: 0 };
  const clampT = (t, d) => Math.max(0, Math.min(d, Number.isFinite(t) ? t : d));
  // Tua tới t. Lần đầu (Timeline vừa dựng) phải ép vẽ: Timeline mới ở giây 0 mà tua tới 0 thì GSAP coi như không đổi, không ghi giá trị đầu.
  function seek(tl, t) { if (tl.__fresh !== false) { tl.__fresh = false; tl.render(t, false, true); } else tl.totalTime(t); }
  function sync(P, place) {
    if (!GS) return;
    if (cur.wk !== P.anim) {
      if (cur.walk) cur.walk.tl.kill();
      cur.wk = P.anim; cur.walk = P.anim && P.anim.path.length > 1 ? buildWalk(P.anim.path, place) : null;
    }
    if (cur.walk) seek(cur.walk.tl, clampT(P.anim.t, P.anim.dur));
    if (cur.bk !== P.battle) {
      if (cur.battle) cur.battle.tl.kill();
      cur.bk = P.battle; cur.battle = P.battle ? buildBattle(P.battle) : null; cur.fired = 0;
    }
    if (cur.battle) seek(cur.battle.tl, clampT(P.battle.t, P.battle.dur));
    if (cur.ck !== P.cast) {
      if (cur.cast) cur.cast.tl.kill();
      cur.ck = P.cast; cur.cast = P.cast ? buildCast(P.cast) : null; cur.ev = 0;
    }
    if (cur.cast) seek(cur.cast.tl, clampT(P.cast.t, P.cast.dur));
  }
  const SK_KEYS = ['k', 'imp', 'cast', 'flare', 'fade', 'glow', 'ring', 'wave', 'push', 'slide', 'stun', 'shield', 'pulse', 'notes', 'lift', 'words', 'daze', 'up', 'heal'];
  // Ảnh chụp kỹ năng đang phát (không trận) cho phần vẽ: chép số, không trả đối tượng GSAP. null nếu không có.
  function cast(P) {
    const C = cur.cast, c = P.cast; if (!C || !c || cur.ck !== c) return null;
    const o = { skill: c.skill, u: c.u, tg: c.tg, x: c.x, y: c.y, ux: c.ux, uy: c.uy, t: c.t, dur: c.dur, pushFx: (c.effects || []).find(e => e.type === 'push' && !e.skipped) || null };
    for (const k of SK_KEYS) o[k] = C.V[k];
    return o;
  }
  // Rãnh kỹ năng chồng lên trận đang phát (Hỏa): { skill, stream, tail, burn, fire } hoặc null.
  function battleSkill(P) {
    const B = cur.battle, b = P.battle; if (!B || !b || cur.bk !== b || !B.V.SK) return null;
    const q = B.V.SK, ig = (b.effects || []).find(e => e.type === 'ignite' && e.applied);
    const ch = (b.effects || []).find(e => e.type === 'chain' && e.hits);   // Sét Ướt: ô các quân bị sét lan (tuần 9 mục 4)
    return { skill: b.skill, stream: q.stream, tail: q.tail, burn: q.burn, fire: q.fire, arc: q.arc, a: b.a, d: b.d, fx: ig ? [ig.x, ig.y] : [b.d.x, b.d.y], chain: ch ? ch.hits.map(h => [h.x, h.y, h.hit]) : null };
  }
  // Mốc một lần (âm thanh, hạt bắn ra): [{ kind: 'start' | 'impact', skill }] mới qua kể từ lần gọi trước.
  // Như impacts: kỹ năng bị "Bỏ qua" bắt đầu và xong trong cùng khung, không bao giờ tới đây → không có hiệu ứng.
  function skillEvents(P) {
    const out = [], c = P.cast, b = P.battle;
    if (cur.cast && c && cur.ck === c) {
      if (cur.ev === 0) { cur.ev = 1; out.push({ kind: 'start', skill: c.skill }); }
      if (cur.ev === 1 && c.t >= c.ti) { cur.ev = 2; out.push({ kind: 'impact', skill: c.skill }); }
    }
    if (cur.battle && b && cur.bk === b && b.skill && cur.bev !== b) { cur.bev = b; out.push({ kind: 'start', skill: b.skill, battle: true }); }
    return out;
  }
  // Tư thế đang đi của u: { x, y, z, yaw, k } (toạ độ thế giới) hoặc null nếu u không đang đi.
  // T13-12: quân bị nước cuốn / hất khỏi cầu sập (sự kiện tidePush của Core.tidePhaseStart, đã nằm trong P.sfx với from, to) trượt từ ô cũ sang ô mới
  // trong TIDE_SLIDE giây, tính từ tuổi sự kiện (t tăng theo dt của Play.update = đồng hồ trận). Logic đã chốt ô mới từ trước; đây chỉ là tư thế vẽ.
  // Bỏ qua (P.ff = 0) hoặc Hoạt ảnh trận Tắt thì sự kiện hết hạn ngay / không áp: không trượt, quân hiện thẳng ở ô mới.
  const TIDE_SLIDE = .6;
  function tideSlide(P, u) {
    if (!P.sfx || !P.sfx.length || !P.S.tide || P.ff === 0 || (typeof G !== 'undefined' && G.animMode === 'off')) return null;
    const e = P.sfx.find(o => o.kind === 'tidePush' && o.uid === u.uid && o.from && o.to && o.t < TIDE_SLIDE); if (!e) return null;
    const S = P.S, f = e.t / TIDE_SLIDE, k = f * f * (3 - 2 * f), a = tileWorld(S, e.from[0], e.from[1]), b = tileWorld(S, e.to[0], e.to[1]);
    const ya = standY(S, e.from[0], e.from[1]), yb = standY(S, e.to[0], e.to[1]), v = typeof UNITS !== 'undefined' ? UNITS.views.find(o => o.u === u) : null;
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: ya + (yb - ya) * k - Math.sin(k * PI) * .14, yaw: v ? v.yaw : 0, k };
  }
  function walk(P, u) {
    const w = cur.walk; if (!w || !P.anim || cur.wk !== P.anim || P.anim.u !== u) return tideSlide(P, u);
    return { x: w.o.x, y: w.o.base + w.o.hop, z: w.o.z, yaw: w.o.yaw, k: w.o.k };   // chép số, không trả đối tượng GSAP đang giữ
  }
  // Ảnh chụp trận đang phát (cùng dạng với Play.battleView để HUD dùng chung) + U: tư thế từng bên (atk, lunge, flinch, flash, dodge).
  function battle(P) {
    const B = cur.battle, b = P.battle; if (!B || !b || cur.bk !== b) return null;
    // GSAP gắn thuộc tính _gsap vào đối tượng nó tween, nên chỉ chép đúng các trường cần (không chép nguyên đối tượng).
    const V = B.V, st = b.res.strikes, o = b.res.outcome, hp = {}, U = {};
    for (const u of [b.a, b.d]) {
      hp[u.uid] = Math.round(V.hp[u.uid]);
      const q = V.U[u.uid]; U[u.uid] = { atk: q.atk, lunge: q.lunge, flinch: q.flinch, flash: q.flash, dodge: q.dodge, crouch: q.crouch, sq: q.sq };
    }
    return {
      a: b.a, d: b.d, fc: b.res.forecast, hp, U, t: b.t, dur: b.dur,
      cur: V.cur >= 0 ? { i: V.cur, s: st[V.cur], impact: V.imp === 1, stop: V.stop === 1 } : null, shake: V.shake,
      pops: V.pops.filter(p => p.on === 1).map(p => ({ uid: p.uid, hit: p.hit, crit: p.crit, damage: p.damage, broke: p.broke, from: p.from, age: p.age })),
      ko: o && V.koOn === 1 ? { uid: o.uid, result: o.result, k: V.ko } : null,
      pull: Play.slideOf(b.res) ? (q => ({ uid: q.uid, by: q.by != null ? q.by : null, from: q.from, to: q.to, k: V.pull || 0, retreat: !b.res.pull }))(Play.slideOf(b.res)) : null,   // tuần 8 mục 3 · lặn lùi T13-5
      exp: V.cur < 0 && V.exp === 1 && b.growth ? b.growth.exp : null,
    };
  }
  // Mốc trúng mới qua kể từ lần gọi trước (mỗi đòn đúng một lần) → phần vẽ phát hiệu ứng / âm thanh trúng.
  // Trả về [{ i, s, heavy, stop, shake }]. Trận bị bỏ qua (tua "Bỏ qua") bắt đầu và xong trong cùng khung, không bao giờ tới đây → không có hiệu ứng.
  function impacts(P) {
    const B = cur.battle, b = P.battle, out = []; if (!B || !b || cur.bk !== b) return out;
    const st = b.res.strikes;
    while (cur.fired < st.length && b.t >= B.B.strikes[cur.fired].ti) {
      const j = cur.fired++, q = B.B.strikes[j]; out.push({ i: j, s: st[j], heavy: q.stop > 0, stop: q.stop, shake: q.shake });
    }
    return out;
  }
  // Rung camera đang phát: độ lệch [x, y] (đơn vị: toạ độ thế giới) theo V.shake của Timeline trận. on = false (người chơi tắt rung) → [0, 0].
  // T13-9: dirOf(from, to) → [x, y] hướng đòn trên màn hình (vector đơn vị) thì rung dọc hướng đánh (đòn đẩy máy về phía bị đánh) thay cho nhiễu ngẫu nhiên;
  // không có hướng (hoặc đòn đã xong) thì rơi về nhiễu cũ. Tất định theo t (đồng hồ vòng lặp game) → record.js ra cùng khung hình.
  const SHAKE_AMP = .3;
  function shake(P, t, on, dirOf) {
    const B = cur.battle; if (!on || !B || !P.battle || cur.bk !== P.battle || !(B.V.shake > 0)) return [0, 0];
    const k = B.V.shake * B.V.shake * SHAKE_AMP, s = B.V.cur >= 0 ? P.battle.res.strikes[B.V.cur] : null, d = dirOf && s ? dirOf(s.from, s.to) : null;
    if (d) { const w = Math.sin(t * 66) * .8 + Math.sin(t * 41 + 1.1) * .2, n = Math.sin(t * 59.7 + .5) * .25; return [(d[0] * w - d[1] * n) * k, (d[1] * w + d[0] * n) * k]; }
    return [(Math.sin(t * 71.3) * .6 + Math.sin(t * 43.1 + 1.7) * .4) * k, (Math.sin(t * 59.7 + .5) * .6 + Math.sin(t * 37.9 + 2.3) * .4) * k];
  }
  // Zoom chốt hạ đang phát (T13-9): { k (×, > 1), a, d (uid hai bên) } hoặc null. on = false (tắt Rung camera) → null.
  function zoom(P, on) {
    const B = cur.battle; if (!on || !B || !P.battle || cur.bk !== P.battle || !(B.V.zoom > 1.0001)) return null;
    return { k: B.V.zoom, a: P.battle.a.uid, d: P.battle.d.uid };
  }
  // Đảo sáng toàn màn 1–2 khung ở đòn nặng (T13-9): 0 / 1. Tắt cùng nút Rung camera.
  function flash(P, on) { const B = cur.battle; return on && B && P.battle && cur.bk === P.battle && B.V.flash === 1 ? 1 : 0; }
  // Để test / soi: Timeline đang giữ.
  const timelines = () => ({ walk: cur.walk && cur.walk.tl, battle: cur.battle && cur.battle.tl, cast: cur.cast && cur.cast.tl });
  function reset() { if (cur.walk) cur.walk.tl.kill(); if (cur.battle) cur.battle.tl.kill(); if (cur.cast) cur.cast.tl.kill(); cur.walk = cur.wk = cur.battle = cur.bk = cur.cast = cur.ck = null; cur.fired = 0; cur.ev = 0; cur.bev = 0; }
  return { ok: !!GS, buildWalk, buildBattle, buildCast, sync, walk, battle, cast, battleSkill, skillEvents, impacts, shake, zoom, flash, SHAKE_AMP, timelines, reset };
})();
