// ===== Vân Đăng · Điều khiển lượt (chọn quân → ô đích → đi → Chờ/Hoàn tác; vòng lượt Ta → Địch → NPC) =====
// Thuần dữ liệu như 34-core: không dùng THREE/DOM, chạy được trong Node (tools/test_core.js).
// Phần vẽ chỉ đọc P (mode, unit, R, target, path, anim, banner) và P.ver để biết khi nào cần dựng lại lớp tô ô.
//
// P.mode (lượt ta):
//   'cho'   chưa chọn quân nào
//   'chon'  đã chọn quân ta, đang hiện vùng đi được (có thể kèm ô đích + đường đi)
//   'di'    quân đang đi theo đường (bỏ qua chạm)
//   'menu'  đã tới ô đích, chờ chọn hành động: Đánh (nếu có địch trong tầm) / Chờ / Hoàn tác
//   'muctieu' đang chọn mục tiêu; P.targets = địch trong tầm của ít nhất một vũ khí dùng được trong túi,
//            P.foe + P.fc = mục tiêu đang xem và bảng dự báo (Core.forecast); P.wpns = vũ khí với tới P.foe, P.wpn = món đang xem
//            Đổi vũ khí tự do (GDD 2.5): xác nhận đánh thì món đã chọn thành món đang cầm (lên đầu túi) và quyết định phản đòn lượt địch.
//   'danh'  đang phát lại trận (P.battle: nhật ký Core.fight + đồng hồ phát lại; phần vẽ đọc qua battleView)
//   'kynang' (tuần 6 mục 2) menu Kỹ năng: P.skills = skillList (mỗi kỹ năng: giá, còn đủ tài nguyên không, có mục tiêu không)
//   'vatpham' (tuần 9 mục 3) menu Vật phẩm: P.bag = itemList (mỗi loại trong túi u.items: số lượng, có mục tiêu không).
//   'muctieu_vp' chọn mục tiêu của vật phẩm P.item: P.iTargets = Core.itemTargets; P.iAim + P.ifc = ô đang xem + Core.itemForecast.
//            Chạm lại / Dùng = xác nhận (Core.useItem, 37-items: không gọi RNG) → P.cast phát hiệu ứng hình của kỹ năng items.json → fx.
//            Dùng rồi không Hoàn tác. Quân máy dùng Thuốc qua Core.aiAct (type 'item').
//   'muctieu_kn' chọn ô mục tiêu của kỹ năng P.skill: P.sTargets = Core.skillTargets; P.sAim + P.sfc = ô đang xem + Core.skillForecast.
//            Chạm lại ô đang xem / Dùng = xác nhận (Core.useSkill). Kỹ năng có sát thương phát lại như trận (P.battle.skill);
//            còn lại: logic chạy xong ngay, rồi P.cast phát hiệu ứng (tuần 7 mục 2; P.cast.t tăng bằng dt như trận, bận trong lúc phát);
//            P.note = kết quả để phần vẽ báo. Đã dùng kỹ năng thì không Hoàn tác. Quân máy dùng kỹ năng không trận cũng qua P.cast.
// P.mode = 'may': lượt Địch / NPC đang tự chạy (Core.planTurn, 38-ai.js). Trận của quân máy phát lại qua P.battle như quân ta;
//   P.act = hành động chờ chạy sau khi đi xong; P.lastPlan = kế hoạch gần nhất, P.lastAct = kết quả Core.aiAct gần nhất (để soi).
//   Hành vi (38-ai.js): quân 'cho_tam' được đánh thức thì đặt u.awake; đạo tặc thoát thì u.escaped (hp = 0, biến khỏi bàn cờ).
// P.over: trận đã kết thúc — mọi thao tác bị khóa. { win, type, uid?, limit?, side, turns }: Đăng/Linh ngã → thua; điều kiện thắng/thua của chương (S.goal, Core.outcome).
//   Không chứa chữ: phần vẽ ghép câu bằng Txt.outcome (05-i18n). P.banner: { side, turn, t, dur } (+ chapter, sub do 90-main gắn).
// P.levelUp (tuần 5): { list: growth.levels + growth.ranks, t } — bảng "Lên cấp" sau trận; chạm (Play.tap / dismissLevel) hoặc hết LEVEL_TIME thì đóng.
//   Trong lúc hiện bảng, mọi thứ khác tạm dừng (busy). P.lastGrowth = growth log gần nhất (39-level).
// S.phase: 'ta' | 'dich' | 'npc'. Hết lượt NPC thì sang lượt ta mới (S.turn + 1).
// Môi trường + kỹ năng (tuần 8 mục 2): startPhase gọi Core.envPhaseStart (37-skills: tắt ô cháy / nguồn sáng hết hạn, Bỏng khi đứng trên ô cháy,
//   xoá cờ u.refreshed) trước Core.statusPhaseStart. Hát Xẩm của quân máy: người được hát vào đầu P.queue (endCast).
// Trạng thái (tuần 8 mục 1, 35-status): startPhase gọi Core.statusPhaseEnd (phe vừa xong) rồi Core.statusPhaseStart (phe mới: Bỏng trừ HP,
//   Ngủ mất lượt). Quân bị Mê hoặc: đầu lượt phe nó, máy điều khiển (planTurn đánh đồng đội gần nhất); phe ta thì chạy trước khi người chơi
//   điều khiển (P.auto = true, P.mode 'may'). P.sfx = [{ uid, id, kind: 'on'|'up'|'off'|'dot'|'skip'|'blocked', amount?, t }]: sự kiện trạng thái
//   cho phần vẽ (nhãn nổi); t tăng bằng dt, hết SFX_TIME thì bỏ — chỉ để hiển thị, không ảnh hưởng logic hay RNG.
// P.ff (tuần 6): tốc độ phát lượt Địch/NPC — 1 · 2 · 4 · 0 = bỏ qua hoạt ảnh. Chỉ nhân dt cho băng chữ, đi, trận, nghỉ giữa quân;
//   không đổi thứ tự tính toán hay số lần gọi RNG, nên kết quả trận như nhau ở mọi tốc độ. Bảng Lên cấp không bị tua.
// Hoạt ảnh hiển thị (54-anim.js, GSAP Timeline) tua theo đồng hồ của Play (P.anim.t, P.battle.t); file này không dùng GSAP.
// Sương (tuần 8 mục 4, 35-suong; chỉ khi S.rules.fog): vùng đi được không lộ quân địch chưa thấy (reachable blind); đi đụng quân địch chưa thấy
//   thì bị chặn, dừng ở ô trống trước đó (Core.walkPath, nhãn 'ambush'); đi xong mà lộ thêm địch hoặc bị chặn thì MẤT Hoàn tác (P.undo = null)
//   → không dò sương bằng Hoàn tác. Chỉ nhắm / dự báo quân thấy rõ (Core.canTarget). Quân máy đi hoàn toàn trong sương (phe ta không thấy ô nào
//   trên đường) thì không phát hoạt cảnh đi (dur 0) — chỉ đổi nhịp hiển thị, không đổi kết quả hay RNG. S.explored cập nhật ở Play (fogTick).
// Thao tác (B1d): chạm ô xanh = đi ngay (cả màn sương, chốt 08/12: chạm nhầm người chơi chịu); còn Hoàn tác (P.undo) thì chạm ô xanh khác = đổi chỗ, tính từ ô xuất phát (P.undo.R).
// Đợt 2 (09/12): chuyển quân tự do — đi xong không bắt Chờ (u.moved, chưa done); chạm lại quân đã đi → menu tại chỗ, không đi thêm.
//   P.moves[uid] = nước đi còn Hoàn tác; khóa khi có hành động đổi thế trận (lockMoves), lộ địch trong sương, hoặc ô cũ bị chiếm (undoOf). u.moved đi theo bản lưu tạm, P.moves thì không.
//   P.threat = uid địch đang xem tầm đánh; P.pick = { foe, units } đang chờ chọn quân sẽ đánh (nút Đánh ở bảng địch).
const Play = (() => {
  const STEP_TIME = .16;   // giây mỗi ô khi đi (nhịp hiển thị; logic chốt ngay khi ra lệnh)
  const BANNER_TIME = 0.66; // băng chữ đầu mỗi phe
  const GAP_TIME = .18;    // nghỉ giữa hai quân máy
  const LEVEL_TIME = 6;    // bảng Lên cấp tự đóng sau (giây)
  const ORDER = ['ta', 'dich', 'npc'];
  // Nhịp phát lại trận (giây). Mỗi đòn: vung → trúng ở IMPACT → HP tụt trong DRAIN → nghỉ tới hết STRIKE.
  const STRIKE_TIME = .9, IMPACT = .28, DRAIN = .35, POPUP = .85, KO_TIME = .8, END_TIME = .45;
  // Ma da kéo xuống nước (tuần 8 mục 3): sau đòn cuối, quân bị kéo trượt từ ô cũ xuống ô nước trong PULL_TIME (nằm trong P.battle.dur).
  const PULL_TIME = .6;
  // Tháp đèn sáng (tuần 9 mục 2): khoảnh khắc CUT_TIME giây (P.cut) — chỗ giữ cho hoạt cảnh thật tuần 10 (GDD 9.3). Chạm để bỏ qua.
  const CUT_TIME = 2.6;
  // Khoảnh khắc chốt hạ (GDD 1.1, tuần 6): đòn trúng chí mạng / hạ gục dừng hình HITSTOP giây ngay lúc trúng, rồi mới tụt HP, bay số,
  // lùi về. Thời lượng này nằm TRONG đồng hồ trận (P.battle.dur) nên logic và Timeline cùng độ dài; không đổi kết quả hay số lần gọi RNG.
  // SHAKE: biên độ rung camera (0–1, phần vẽ nhân ra toạ độ thế giới), tắt dần trong SHAKE_TIME tính từ lúc hết dừng hình.
  const HITSTOP_CRIT = .08, HITSTOP_KO = .1, SHAKE_CRIT = .6, SHAKE_KO = .8, SHAKE_TIME = .32;
  // T13-9: zoom ngắn vào giữa hai bên (hệ số ×; chí mạng + hạ gục cùng lúc lấy mức lớn nhất), vào ZOOM_IN giây trước lúc trúng, giữ trong dừng hình, ra ZOOM_OUT giây;
  // đảo sáng toàn màn FLASH_T giây (~2 khung); nén thân bên đánh WIND_T giây đầu đòn; co giãn thân bên bị đánh SQUASH_T giây. Chỉ phần vẽ: nằm trong đòn đã có, không đổi P.battle.dur.
  const ZOOM_CRIT = 1.15, ZOOM_KO = 1.2, ZOOM_BOTH = 1.25, ZOOM_IN = .15, ZOOM_OUT = .2, FLASH_T = .034, WIND_T = .1, SQUASH_T = .24;
  const FOES = { ta: ['dich'], dich: ['ta', 'npc'], npc: ['dich'] };   // ai đánh được ai
  // Hiệu ứng kỹ năng không có trận (tuần 7 mục 2, GDD 1.1 luật "sống"): P.cast phát trong CAST[id] giây (thiếu → CAST._), mốc tác động
  // ở CAST_IMPACT. Kỹ năng có sát thương (Hỏa) vẫn phát như trận (P.battle.skill), hiệu ứng vẽ chồng lên Timeline trận, độ dài trận không đổi.
  const CAST = { soi: 1.1, tran: .95, ho: .9, hat_xam: 1.1, noi_phet: 1.1, ve_khich: 1.1, trieu: 1.1, cuon: .95, suong_mat: 1.0, _: .8 }, CAST_IMPACT = .32;   // + Lam Thủy (tuần 9 mục 4)
  const TIMING = { STEP_TIME, STRIKE_TIME, IMPACT, DRAIN, POPUP, KO_TIME, END_TIME, PULL_TIME, HITSTOP_CRIT, HITSTOP_KO, SHAKE_CRIT, SHAKE_KO, SHAKE_TIME, ZOOM_CRIT, ZOOM_KO, ZOOM_BOTH, ZOOM_IN, ZOOM_OUT, FLASH_T, WIND_T, SQUASH_T, CAST, CAST_IMPACT };
  // Nhịp của một lần dùng kỹ năng không có trận: { ti: lúc tác động, dur }. Play (P.cast.dur) và Timeline (54-anim) cùng đọc hàm này.
  const castBeats = id => ({ ti: CAST_IMPACT, dur: CAST[id] || CAST._ });   // dùng chung với Timeline (54-anim)
  // Đòn nặng = trúng và (chí mạng hoặc đưa mục tiêu về 0 HP). Trả về số giây dừng hình (0 nếu đòn thường / trượt).
  const hitStop = s => !s.hit ? 0 : Math.max(s.crit ? HITSTOP_CRIT : 0, s.targetHp <= 0 ? HITSTOP_KO : 0);
  const shakeOf = s => !s.hit ? 0 : Math.max(s.crit ? SHAKE_CRIT : 0, s.targetHp <= 0 ? SHAKE_KO : 0) + (s.crit && s.targetHp <= 0 ? .2 : 0);
  const zoomOf = s => !s.hit ? 0 : s.crit && s.targetHp <= 0 ? ZOOM_BOTH : s.targetHp <= 0 ? ZOOM_KO : s.crit ? ZOOM_CRIT : 0;
  // Nhịp của một trận từ nhật ký Core.fight: mỗi đòn { t0: bắt đầu, ti: lúc trúng, stop: dừng hình, len: STRIKE_TIME + stop, shake, zoom (0 = không zoom) };
  // tKO: hết đòn (bắt đầu rút lui / bị kéo); tPull: lúc bắt đầu kéo (res.pull, tuần 8 mục 3; kéo và ngã không cùng xảy ra);
  // dur: độ dài cả trận. Play (P.battle.dur, battleView) và Timeline (54-anim) cùng đọc hàm này.
  // Lặn lùi (Ngư tinh, T13-5): res.retreat đổi ô thì trượt như bị kéo (cùng tPull / PULL_TIME; kéo và lặn lùi không cùng một trận).
  const slideOf = res => res.pull || (res.retreat && (res.retreat.from[0] !== res.retreat.to[0] || res.retreat.from[1] !== res.retreat.to[1]) ? res.retreat : null);
  function beats(res) {
    let t = 0;
    const strikes = res.strikes.map(s => { const stop = hitStop(s), b = { t0: t, ti: t + IMPACT, stop, len: STRIKE_TIME + stop, shake: shakeOf(s), zoom: zoomOf(s) }; t += b.len; return b; });
    const sl = slideOf(res);
    return { strikes, tKO: t, tPull: sl ? t : null, dur: t + (res.outcome ? KO_TIME : 0) + (sl ? PULL_TIME : 0) + END_TIME };
  }
  const SFX_TIME = 1.4;    // nhãn trạng thái nổi trên đầu quân (giây)
  const TALK_LINE = 3.2;   // mỗi câu hội thoại chiêu mộ (tuần 9; chạm để sang câu sớm)
  const SPEEDS = [1, 2, 4, 0];   // nút tua lượt địch: x1 → x2 → x4 → bỏ qua → x1
  const SKIP_STEPS = 600;        // bỏ qua: tối đa số bước update trong một khung hình

  function create(S, data, seed) {
    const P = { S, data, mode: 'cho', unit: null, R: null, target: null, path: null, anim: null, undo: null, banner: null, queue: [], gap: 0, ver: 0,
      rng: Core.rng(seed != null ? seed : 1), targets: [], foe: null, skills: [], skill: null, sTargets: [], sAim: null, sfc: null, note: null, fc: null, wpns: [], wpn: null, battle: null, cast: null, lastFight: null, over: null, act: null, lastPlan: null, lastAct: null, levelUp: null, lastGrowth: null, ff: 1, auto: false, sfx: [], moves: {} };
    P.banner = { side: 'ta', turn: S.turn, t: 0, dur: BANNER_TIME };
    fogTick(P);
    return P;
  }

  // Quân có nhận lệnh được không: quân ta, còn sống, chưa đi, đang lượt ta.
  const ready = (P, u) => !!(u && u.side === 'ta' && u.hp > 0 && !u.done && P.S.phase === 'ta');
  const fresh = (P, u) => ready(P, u) && !u.moved;
  const busy = P => !!(P.over || P.levelUp || P.talk || P.cut || P.banner || P.anim || P.battle || P.cast || P.mode === 'may');
  // Máy đang điều khiển: lượt Địch/NPC, hoặc quân ta bị Mê hoặc chạy đầu lượt ta (P.auto).
  const machine = P => P.S.phase !== 'ta' || P.auto;
  // Ghi sự kiện trạng thái cho phần vẽ (nhãn nổi). Không ảnh hưởng logic.
  function pushSfx(P, list) { for (const e of list || []) if (e) P.sfx.push(Object.assign({ t: 0 }, e)); if (list && list.length) P.ver++; }
  // Sự kiện trạng thái trong kết quả trận / kỹ năng (nhật ký đòn: woke, effects[].status; kỹ năng: effects[].statuses).
  function statusEvents(res, effects) {
    const out = [];
    for (const s of (res && res.strikes) || []) {
      for (const id of s.woke || []) out.push({ uid: s.to, id, kind: 'off' });
      for (const e of s.effects || []) if (e.status) out.push(e.status);
    }
    // Cơ chế quái (tuần 8 mục 3): bị kéo xuống nước (+ Ướt / không dính), Ma da nổi lên.
    if (res && res.pull) { out.push({ uid: res.pull.uid, id: 'keo', kind: 'pull' }); for (const v of res.pull.statuses || []) out.push(v); }
    if (res && res.surfaced != null) out.push({ uid: res.surfaced, id: 'an_nuoc', kind: 'surface' });
    if (res && res.loot) out.push({ uid: res.loot.uid, id: 'loot', kind: 'loot', item: res.loot.items[0] });   // hạ đạo tặc: thu hồi đồ (tuần 8 mục 5)
    if (res && res.drop) out.push({ uid: res.drop.uid, id: 'drop', kind: 'drop', item: res.drop.items[0], n: res.drop.items.length });   // địch rơi vật phẩm (tuần 9 mục 3)
    if (res && res.retreat) out.push(retreatEvent(res.retreat));   // Ngư tinh lặn lùi / lặn sâu (T13-5)
    for (const e of effects || []) {
      for (const v of e.statuses || []) out.push(v);
      if (e.type === 'push' && e.bump > 0) out.push({ uid: e.target, id: 'bump', kind: 'bump', amount: e.bump });   // va (tuần 8 mục 2)
      if (e.type === 'refresh' && e.applied) out.push({ uid: e.target, id: 'again', kind: 'again' });                // Hát Xẩm: hành động thêm
      for (const h of e.type === 'chain' ? e.hits || [] : []) out.push({ uid: h.target, id: 'chain', kind: h.hit ? 'chain' : 'chainMiss', amount: h.damage });   // Sét Ướt: sét lan (tuần 9 mục 4)
      for (const h of e.type === 'chain' ? e.hits || [] : []) { const r = h.combat; if (r && r.loot) out.push({ uid: r.loot.uid, id: 'loot', kind: 'loot', item: r.loot.items[0] }); if (r && r.drop) out.push({ uid: r.drop.uid, id: 'drop', kind: 'drop', item: r.drop.items[0], n: r.drop.items.length }); if (r && r.retreat) out.push(retreatEvent(r.retreat)); }
    }
    return out;
  }
  const retreatEvent = r => ({ uid: r.uid, id: 'lan_lui', kind: r.deep ? 'retreatDeep' : 'retreat' });

  function clearSel(P) { P.threat = null; P.pick = null; P.mode = 'cho'; P.unit = null; P.R = null; P.target = null; P.path = null; P.undo = null; P.targets = []; P.foe = null; P.fc = null; P.wpns = []; P.wpn = null; clearSkill(P); P.ver++; }
  function clearSkill(P) { P.touch = null; P.skills = []; P.skill = null; P.sTargets = []; P.sAim = null; P.sfc = null; P.bag = []; P.item = null; P.iTargets = []; P.iAim = null; P.ifc = null; }
  function select(P, u) {
    if (u.moved) return reopen(P, u);   // đã đi rồi thì không đi thêm: mở menu tại chỗ
    P.mode = 'chon'; P.unit = u; P.R = Core.reachable(P.S, u, P.data, blindOf(P.S, u.side, P.data)); P.target = null; P.path = null; P.ver++;
  }
  // Quân đã đi chưa hành động: mở lại menu tại chỗ (còn Hoàn tác nếu chưa khóa).
  function reopen(P, u) {
    P.mode = 'menu'; P.unit = u; P.R = null; P.target = null; P.path = null; P.targets = []; P.foe = null; P.fc = null; P.wpns = []; P.wpn = null; clearSkill(P);
    P.undo = undoOf(P, u); P.ver++;
  }
  // Hoàn tác của u nếu còn hợp lệ (ô cũ trống); vùng đi tính lại từ ô cũ.
  function undoOf(P, u) {
    const m = P.moves[u.uid]; if (!m || m.u !== u) return null;
    const o = Core.unitAt(P.S, m.x, m.y); if (o && o !== u) return null;
    const ux = u.x, uy = u.y; u.x = m.x; u.y = m.y;
    try { return { u, x: m.x, y: m.y, R: Core.reachable(P.S, u, P.data, blindOf(P.S, u.side, P.data)) }; } finally { u.x = ux; u.y = uy; }
  }
  const lockMoves = P => { P.moves = {}; };
  // ----- Sương (tuần 8 mục 4) -----
  const fogOn = S => !!(Core.fogOn && Core.fogOn(S));
  // Tuỳ chọn reachable khi có sương: quân địch phe side chưa thấy không chặn vùng đi (đụng phải lúc đi thì bị chặn — Core.walkPath).
  const blindOf = (S, side, data) => fogOn(S) ? { blind: Core.visionGrid(S, side, data) } : undefined;
  // uid các quân địch của phe side đang thấy rõ.
  const seenFoes = (P, side) => { const S = P.S, g = Core.visionGrid(S, side, P.data); return S.units.filter(o => o.hp > 0 && (FOES[side] || []).includes(o.side) && Core.seenBy(S, side, o, P.data, g)).map(o => o.uid); };
  function fogTick(P) { if (fogOn(P.S)) { Core.fogExplore(P.S, P.data); P.ver++; } }
  function cancel(P) { if (P.mode === 'chon') clearSel(P); else dropView(P); }
  function dropView(P) { if (P.threat != null || P.pick) { P.threat = null; P.pick = null; P.ver++; } }
  // Người chơi có thấy quân địch này trên bàn không (quân trong sương thì không).
  const visible = (P, o) => !fogOn(P.S) || Core.knownBy(P.S, 'ta', o, P.data);
  const viewThreat = (P, o) => { P.threat = o.uid; P.ver++; };
  // Ô mà địch đang xem đánh tới được ([] nếu không xem ai / nó đã ngã hoặc khuất trong sương).
  function threatTiles(P) {
    const o = P.threat == null ? null : P.S.units.find(q => q.uid === P.threat);
    if (o && Core.retreating && Core.retreating(P.S, o)) return [];   // Ngư tinh đang lặn lùi (T13-5): không đánh → không tô tầm đánh
    return o && o.hp > 0 && Core.threatTiles && visible(P, o) ? Core.threatTiles(P.S, o, P.data) : [];
  }

  function toggleDanger(P) {
    if (P.over) return false;
    P.danger = !P.danger;
    P.ver++;
    return true;
  }

  // Dùng cùng công thức xem tầm một địch, nhưng bỏ mọi quân khuất khỏi bàn tính
  // để đoạn viền bị khuyết cũng không tiết lộ vị trí của chúng.
  function dangerTiles(P) { return new Set(dangerCounts(P).keys()); }
  function dangerCounts(P) {
    const { S, data } = P;
    if (!P.danger || S.phase !== 'ta' || P.over || P.anim || P.battle || P.cast || !Core.threatTiles) return new Map();
    const grid = fogOn(S) ? Core.visionGrid(S, 'ta', data) : null;
    const units = S.units.filter(u => u.side !== 'dich' || (u.hp > 0 && (Core.seenBy ? Core.seenBy(S, 'ta', u, data, grid) : !grid)));
    const knownBoard = { ...S, units };
    const range = new Map();
    for (const u of units) if (u.side === 'dich' && !(Core.retreating && Core.retreating(S, u))) {   // Ngư tinh đang lặn lùi (T13-5): không đánh → không đe dọa
      for (const i of Core.threatTiles(knownBoard, u, data)) range.set(i, (range.get(i) || 0) + 1);
    }
    return range;
  }

  // Bắt đầu hoạt cảnh đi; vị trí trong logic chốt ngay.
  function walk(P, u, path, quiet) {
    const [x, y] = path[path.length - 1]; u.x = x; u.y = y;
    P.anim = { u, path, t: 0, dur: quiet ? 0 : Math.max(0, path.length - 1) * STEP_TIME };
  }

  // Ra lệnh đi tới ô đích; nhớ ô cũ để Hoàn tác. Đi xong sang 'menu'.
  function commit(P) {
    const u = P.unit; P.undo = { u, x: u.x, y: u.y, R: P.R };   // R: vùng đi từ ô xuất phát (đổi chỗ)
    u.moved = true; P.moves[u.uid] = P.undo;
    if (!fogOn(P.S)) { walk(P, u, P.path); P.mode = 'di'; P.R = null; P.target = null; P.path = null; P.ver++; return; }
    // Sương: bị chặn giữa đường / lộ thêm địch → không Hoàn tác được.
    const before = seenFoes(P, u.side), w = Core.walkPath(P.S, u, P.path);
    walk(P, u, w.path); P.mode = 'di'; P.R = null; P.target = null; P.path = null; P.ver++;
    const spotted = seenFoes(P, u.side).filter(id => !before.includes(id));
    if (w.ambush != null || spotted.length) { P.undo = null; delete P.moves[u.uid]; }
    pushSfx(P, (w.ambush != null ? [{ uid: u.uid, id: 'ambush', kind: 'ambush' }] : []).concat(spotted.map(id => ({ uid: id, id: 'spot', kind: 'spot' }))));
    P.lastWalk = w; fogTick(P);
  }

  // Ra lệnh đi tới ô (x,y) của P.R.
  function go(P, x, y) { P.target = { x, y }; P.path = Core.pathTo(P.R, x, y); commit(P); }
  // Về ô xuất phát rồi chọn lại (đổi chỗ khi còn Hoàn tác).
  function rewind(P) { const { u, x, y } = P.undo; u.x = x; u.y = y; P.undo = null; delete u.moved; delete P.moves[u.uid]; select(P, u); }
  // Đi tới ô đánh được d rồi mở dự báo (P.autoFoe, xử lý khi đi xong). false = không ô nào đánh tới.
  function goStrike(P, d) { const at = hitTile(P, d); if (!at) return false; P.autoFoe = d; go(P, at.x, at.y); return true; }
  // Chạm bàn cờ khi đang ở menu hành động (quân đã đi, chưa làm gì).
  function tapMenu(P, onMap, x, y, o) {
    if (!onMap) return 'ban';
    const u = P.unit;
    if (o && o !== u && o.side === 'ta' && ready(P, o)) { select(P, o); return P.mode === 'menu' ? 'menu' : 'chon'; }   // chuyển quân tự do: quân vừa đi ở lại chỗ, chưa done
    if (o && o !== u && hostile(u, o) && visible(P, o)) {
      if (targets(P).includes(o)) { attack(P); aim(P, o); return 'dubao'; }
      if (P.undo) {   // còn Hoàn tác: thử từ ô xuất phát như lúc đang chọn quân
        const keep = P.undo, here = { x: u.x, y: u.y }, ux = keep.x, uy = keep.y;
        u.x = ux; u.y = uy; const at = hitTile({ S: P.S, data: P.data, unit: u, R: keep.R }, o); u.x = here.x; u.y = here.y;
        if (at) { rewind(P); goStrike(P, o); return 'didanh'; }
      }
      viewThreat(P, o); return 'ngoaitam';
    }
    if (!P.undo || (x === u.x && y === u.y) || !Core.canStopAt(P.undo.R, x, y)) return 'ban';
    rewind(P); go(P, x, y); return 'di';
  }
  // Quân ta chưa đi nào đánh tới được địch d (kể cả phải đi). Nhớ theo P.ver vì HUD hỏi mỗi khung.
  function attackersOf(P, d) {
    if (P.mode !== 'cho' || busy(P) || P.S.phase !== 'ta' || !d || d.hp <= 0 || d.side !== 'dich') return [];
    const c = P.atkMemo; if (c && c.ver === P.ver && c.d === d) return c.list;
    const list = !visible(P, d) || Core.isHidden(P.S, d) ? [] : P.S.units.filter(u => fresh(P, u) && hitTile({ S: P.S, data: P.data, unit: u, R: Core.reachable(P.S, u, P.data, blindOf(P.S, u.side, P.data)) }, d));
    P.atkMemo = { ver: P.ver, d, list };
    return list;
  }
  // Dấu đỏ: địch quân đang chọn đánh tới được (kể cả phải đi); chỉ địch đang thấy, không lộ sương. Nhớ theo P.ver.
  function markFoes(P) {
    if (P.mode !== 'chon' || !P.unit || !P.R || busy(P)) return [];
    const c = P.markMemo; if (c && c.ver === P.ver && c.u === P.unit) return c.list;
    const u = P.unit, list = P.S.units.filter(o => o.hp > 0 && hostile(u, o) && visible(P, o) && !Core.isHidden(P.S, o) && hitTile(P, o));
    P.markMemo = { ver: P.ver, u, list }; return list;
  }
  // Nút Đánh ở bảng địch: một quân → đi tới + mở dự báo ('didanh'); nhiều quân → chờ chạm quân sẽ đánh ('chonquan'). Không bao giờ đánh ngay.
  function engage(P, d) {
    const list = attackersOf(P, d); if (!list.length) return null;
    P.threat = null;
    if (list.length === 1) { select(P, list[0]); goStrike(P, d); return 'didanh'; }
    P.pick = { foe: d.uid, units: list.map(u => u.uid) }; P.ver++;
    return 'chonquan';
  }

  // Xử lý một lần chạm vào ô (x,y); (x,y) = null nghĩa là chạm ra ngoài bàn cờ.
  // Trả về: 'chon' · 'di' (ra lệnh đi) · 'dich' (xem đường đi, chạm lại ô đích mới đi) · 'quaduoc' (ô chỉ đi qua) · 'huy' · 'xem' · 'ban' (đang bận)
  //   'didanh' (đi tới ô đánh được + dự báo) · 'ngoaitam' (địch ngoài tầm, giữ quân đang chọn)
  //   Khi chọn mục tiêu: 'dubao' (hiện bảng dự báo) · 'danh' (chạm lại mục tiêu đang xem = xác nhận) · 'bodubao' · 'menu' (quay lại menu)
  function tap(P, x, y) {
    if (P.levelUp) { dismissLevel(P); return 'lencap'; }
    if (P.talk) { nextTalk(P); return 'thoai'; }   // hội thoại chiêu mộ (tuần 9): chạm để sang câu
    if (P.cut) { skipCut(P); return 'cut'; }        // tháp sáng (tuần 9 mục 2): chạm để bỏ qua
    if (busy(P) || P.S.phase !== 'ta') return 'ban';
    const S = P.S, onMap = x !== null && x !== undefined && Core.inside(S, x, y), u = onMap ? Core.unitAt(S, x, y) : null;
    const pick = P.pick; dropView(P);
    if (P.mode === 'menu') return tapMenu(P, onMap, x, y, u);
    if (P.mode === 'kynang' || P.mode === 'vatpham') return 'ban';
    if (P.mode === 'muctieu_vp') {   // vật phẩm (tuần 9 mục 3): như chọn mục tiêu kỹ năng
      const ok = onMap && P.iTargets.some(t => t.x === x && t.y === y);
      if (ok) {
        if (P.iAim && P.iAim.x === x && P.iAim.y === y) { confirmItem(P); return 'dungvp'; }
        aimItem(P, x, y); return 'dubaovp';
      }
      if (P.iAim) { P.iAim = null; P.ifc = null; P.ver++; return 'bodubao'; }
      back(P); return 'vatpham';
    }
    if (P.mode === 'muctieu_kn') {
      const ok = onMap && P.sTargets.some(t => t.x === x && t.y === y);
      if (ok) {
        if (P.sAim && P.sAim.x === x && P.sAim.y === y) { confirmSkill(P); return 'dungkn'; }
        aimSkill(P, x, y); return 'dubaokn';
      }
      if (P.sAim) { P.sAim = null; P.sfc = null; P.ver++; return 'bodubao'; }
      back(P); return 'kynang';
    }
    if (P.mode === 'muctieu') {
      if (u && P.targets.includes(u)) {
        if (P.foe === u) { confirm(P); return 'danh'; }
        aim(P, u); return 'dubao';
      }
      if (P.foe) { P.foe = null; P.fc = null; P.ver++; return 'bodubao'; }
      back(P); return 'menu';
    }
    if (P.mode === 'chon') {
      if (!onMap) { cancel(P); return 'huy'; }
      if (u && u !== P.unit && ready(P, u)) { select(P, u); return P.mode === 'menu' ? 'menu' : 'chon'; }
      // Chạm địch khi đang chọn quân: tự đi tới ô đánh được gần nhất (ưu tiên đứng yên) rồi mở dự báo; chạm lại địch / Đánh để xác nhận.
      // Địch ngoài tầm: giữ quân đang chọn, xem tầm của nó. Địch khuất trong sương thì coi như ô trống.
      if (u && hostile(P.unit, u) && visible(P, u)) {
        if (goStrike(P, u)) return 'didanh';
        P.target = null; P.path = null;
        viewThreat(P, u);
        return 'ngoaitam';
      }
      // Chạm lại chính quân đang chọn = đứng tại chỗ → vào menu ngay (đánh / kỹ năng không cần đi)
      if (x === P.unit.x && y === P.unit.y && Core.canStopAt(P.R, x, y)) { go(P, x, y); return 'di'; }
      if (Core.canStopAt(P.R, x, y)) {
        if (P.previewMove && !(P.target && P.target.x === x && P.target.y === y)) {
          P.target = { x, y };
          P.path = Core.pathTo(P.R, x, y);
          P.ver++;
          return 'dich';
        }
        go(P, x, y);
        return 'di';
      }
      if (P.R.cost.has(y * P.R.w + x)) { P.target = null; P.path = null; P.ver++; return 'quaduoc'; }
      cancel(P); return 'huy';
    }
    if (ready(P, u)) {
      select(P, u);
      if (P.mode === 'menu') return 'menu';   // quân đã đi: mở lại menu hành động
      if (pick && pick.units.includes(u.uid)) { const d = S.units.find(o => o.uid === pick.foe); if (d && goStrike(P, d)) return 'didanh'; }
      return 'chon';
    }
    if (u && u.side === 'dich' && visible(P, u)) viewThreat(P, u);
    return 'xem';
  }

  // ----- Menu sau khi đi -----
  // Chờ: kết thúc hành động của quân này. Hết quân ta chưa đi thì tự kết thúc lượt.
  function useTrial(P, act) {
    if (busy(P) || !act || !P.S.trial || Core.trialAction(P) !== act) return false;
    if (act === 'soitich') {
      return skillMenu(P) && pickSkill(P, 'soi') && aimSkill(P, ...P.S.trial.cfg.post) && confirmSkill(P);
    }
    pushSfx(P, Core.changeTrial(P.S, P.data).filter(e => e.uid != null));
    lockMoves(P); fogTick(P);
    return wait(P);
  }
  function canFlute(P) {
    const u = P.unit, f = P.S.flute;
    return !!(f && P.mode === 'menu' && !busy(P) && ready(P, u) && u.tpl === 'cuoi' &&
      Core.canAct(u) && !Core.charmed(u) && u.res.nhip_dan >= f.cost);
  }
  function playFlute(P) {
    if (!canFlute(P)) return false;
    const { S, unit: u } = P;
    u.res.nhip_dan -= S.flute.cost;
    S.noise = { x: u.x, y: u.y, turn: S.turn };
    return wait(P);
  }
  function wait(P) {
    if (P.mode !== 'menu') return false;
    P.unit.done = true; delete P.moves[P.unit.uid]; clearSel(P);
    autoEnd(P);
    return true;
  }
  // Mở rương (móc nối cho Mèo, Ch.4; tuần 8 mục 5): quân ta có moRuong đứng kề rương chưa mở → hành động thay Đánh. Đồ vào u.loot
  // (cuối chương vào kho đồ, Save.finishChapter). Rương mở bằng tay phe ta vẫn tính là giữ được. Mở rồi thì không Hoàn tác.
  function chestsOf(P) {
    const u = P.unit; if (P.mode !== 'menu' || !u || !u.moRuong) return [];
    return P.S.chests.filter(c => !c.open && Core.reachChest(P.S, u.x, u.y, c.x, c.y));   // kề + chênh ≤ 1 bậc (tuần 9: rương trên mái)
  }
  function openChest(P) {
    const c = chestsOf(P)[0]; if (!c) return false;
    const u = P.unit, r = Core.openChest(P.S, u, c.x, c.y, P.data); if (!r.ok) return false;   // vật phẩm dùng trong trận vào túi nếu còn chỗ (tuần 9 mục 3)
    pushSfx(P, [{ uid: u.uid, id: 'open', kind: 'open', item: r.item }]);
    u.done = true; lockMoves(P); clearSel(P); if (checkWin(P)) return true;
    autoEnd(P);
    return true;
  }
  // Chặt rễ (tuần 10 mục 1, Ch.6, 35-moc): quân ta có ô rễ ở ô đứng / 4 ô kề → hành động thay Đánh, xoá các ô rễ đó. Không Hoàn tác.
  function rootsOf(P) { return P.mode === 'menu' && P.unit && Core.cutTiles ? Core.cutTiles(P.S, P.unit) : []; }
  function cutRoots(P) {
    if (!rootsOf(P).length) return false;
    const u = P.unit, r = Core.cutRoots(P.S, u); if (!r.ok) return false;
    pushSfx(P, [{ uid: u.uid, id: 'cut', kind: 'cut', amount: r.n }]);
    u.done = true; lockMoves(P); clearSel(P); if (checkWin(P)) return true;
    autoEnd(P);
    return true;
  }
  // Nói chuyện (tuần 9, Ch.4 — chiêu mộ Sư Không): quân ta đứng kề quân NPC chiêu mộ được (Core.talkTargets) → hành động thay Đánh.
  // NPC sang phe ta (Core.talk), người nói hết hành động, không Hoàn tác; rồi phát hội thoại P.talk (mỗi câu TALK_LINE giây, chạm để sang câu).
  function talksOf(P) { return P.mode === 'menu' && P.unit && Core.talkTargets ? Core.talkTargets(P.S, P.unit) : []; }
  function talk(P) {
    const o = talksOf(P)[0]; if (!o) return false;
    const u = P.unit, r = Core.talk(P.S, u, o.x, o.y, P.data); if (!r.ok) return false;
    u.done = true; lockMoves(P); clearSel(P); startTalk(P, r);
    return true;
  }
  function startTalk(P, r) {
    P.talk = { tpl: r.tpl, uid: r.unit, lines: r.lines.map((who, i) => ({ who, key: `talk.${r.tpl}.${i}` })), i: 0, t: 0 }; P.ver++;
    pushSfx(P, [r.rescue ? { uid: r.unit, id: 'rescue', kind: 'rescue' } : { uid: r.unit, id: 'recruit', kind: 'recruit' }]);   // giải cứu (Ch.7, tuần 10 mục 2)
  }
  // Sang câu sau (chạm / Enter); hết câu thì đóng hội thoại.
  function nextTalk(P) {
    const T = P.talk; if (!T) return false;
    T.i++; T.t = 0; P.ver++;
    if (T.i >= T.lines.length) P.talk = null;
    return true;
  }
  // Thắp tháp (tuần 9 mục 2, 35-thap): quân có thap (Linh) đứng trên ô tháp chưa thắp → hành động thay Đánh; hết lượt quân đó, không Hoàn tác.
  // Tiến độ / sáng / gián đoạn xét ở đầu lượt kế (Core.towerPhaseStart qua envPhaseStart).
  function towerOf(P) { return P.mode === 'menu' && P.unit && Core.canLight ? Core.canLight(P.S, P.unit) : null; }
  function light(P) {
    if (!towerOf(P)) return false;
    const u = P.unit, r = Core.lightTower(P.S, u); if (!r.ok) return false;
    pushSfx(P, [{ uid: u.uid, id: 'thap', kind: 'thap', amount: r.prog, need: r.need }]);
    u.done = true; lockMoves(P); clearSel(P); fogTick(P); if (checkWin(P)) return true;
    autoEnd(P);
    return true;
  }
  // Khoảnh khắc tháp sáng: P.cut = { id, uid, x, y, promote?, t, dur } — phần vẽ (57-thap) đọc; không có logic trận trong lúc này.
  // Thời lượng = dur của kịch bản data/cutscenes.json (tuần 10 mục 4; id lạ dùng 'thap'), không có dữ liệu thì CUT_TIME.
  const cutDur = (P, id) => { const D = (P.data && P.data.cutscenes) || {}, c = D[id] || D.thap; return c && c.dur > 0 ? c.dur : CUT_TIME; };
  function startCut(P, e) { const id = e.cutscene || 'thap'; P.cut = { id, uid: e.uid, x: e.x, y: e.y, promote: e.promote ? e.promote.to : null, ...(e.promote?.learned ? { learned: e.promote.learned } : {}), t: 0, dur: cutDur(P, id) }; P.ver++; }
  function skipCut(P) { if (!P.cut) return false; P.cut = null; P.ver++; return true; }
  // Hoàn tác: về ô cũ, chọn lại quân đó (như lúc vừa chạm vào nó).
  function undo(P) {
    if (P.mode !== 'menu' || !P.undo) return false;
    P.threat = null; rewind(P);
    return true;
  }

  // ----- Đánh (tuần 3) -----
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const hostile = (a, b) => (FOES[a.side] || []).includes(b.side);
  // Vũ khí dùng được trong túi (đủ hạng, chưa gãy). Đơn vị không có túi thì chỉ có món đang cầm.
  const usableWeapons = u => (u.inventory && u.inventory.length ? u.inventory : u.weapon ? [u.weapon] : []).filter(w => Core.usable(u, w));
  // Tạm cầm w để gọi hàm của Core (Core đọc u.weapon), rồi trả lại món cũ.
  function withWeapon(u, w, fn) { const o = u.weapon; u.weapon = w; try { return fn(); } finally { u.weapon = o; } }
  // Các vũ khí của u với tới o từ ô đang đứng (Core.inRange đã loại vũ khí chưa đủ hạng / đã gãy).
  // Cung/nỏ đứng cao hơn mục tiêu +1 tầm (GDD 3.2, Core.rangeBonus).
  const reachOf = (S, u, o) => usableWeapons(u).filter(w => withWeapon(u, w, () => Core.inRange(u, dist(u, o), Core.rangeBonus(u, Core.heightAt(S, u.x, u.y), Core.heightAt(S, o.x, o.y)))));
  // Địch còn sống mà ít nhất một vũ khí trong túi của u với tới.
  // Quân đang ẩn nước (Ma da lặn, ô không được soi — tuần 8 mục 3) không nhắm được.
  // Sương (tuần 8 mục 4): chỉ quân thấy rõ (Core.canTarget, cần data). Không truyền data / không sương: như cũ.
  function targetsOf(S, u, data) {
    const g = data && fogOn(S) ? Core.visionGrid(S, u.side, data) : null;
    return S.units.filter(o => o.hp > 0 && hostile(u, o) && !Core.isHidden(S, o) && !(Core.isHeld && Core.isHeld(o)) && (!g || g[o.y * S.w + o.x]) && reachOf(S, u, o).length);
  }
  const targets = P => P.unit ? targetsOf(P.S, P.unit, P.data) : [];
  // Ngữ cảnh cho Core.forecast / Core.fight: khoảng cách, ô địa hình hai bên, RNG có seed của trận, chế độ tử vong.
  function ctxOf(P, a, d) {
    const S = P.S, data = P.data;
    return { distance: dist(a, d), atkTerrain: Core.terrainOf(S, a.x, a.y, data), defTerrain: Core.terrainOf(S, d.x, d.y, data), atkH: Core.heightAt(S, a.x, a.y), defH: Core.heightAt(S, d.x, d.y), rng: P.rng, mode: S.mode || 'casual',
      phase: S.phase, noStatus: !!(S.rules && S.rules.noStatus), data, S };   // trạng thái (tuần 8): đếm lượt + luật chương; S: cơ chế quái sau trận (tuần 8 mục 3)
  }
  // Menu → Đánh: sang chọn mục tiêu (nếu có ai trong tầm).
  // Ô dừng (trong vùng đi P.R) mà từ đó đánh được d. Ưu tiên ô đang đứng, rồi ô tốn ít bước, rồi ô xa địch hơn (cung / phép giữ khoảng cách).
  function hitTile(P, d) {
    const u = P.unit, S = P.S, ox = u.x, oy = u.y; let best = null;
    for (const k of P.R.stops) {
      const x = k % P.R.w, y = (k / P.R.w) | 0;
      if (Core.unitAt(S, x, y) && !(x === ox && y === oy)) continue;
      u.x = x; u.y = y; const ok = targetsOf(S, u, P.data).includes(d); u.x = ox; u.y = oy;
      if (!ok) continue;
      const c = [x === ox && y === oy ? 0 : 1, P.R.cost.get(k) || 0, -dist({ x, y }, d), k];
      const less = () => { for (let i = 0; i < c.length; i++) if (c[i] !== best.c[i]) return c[i] < best.c[i]; return false; };
      if (!best || less()) best = { x, y, c };
    }
    return best && { x: best.x, y: best.y };
  }
  function attack(P) {
    if (P.mode !== 'menu') return false;
    const list = targets(P); if (!list.length) return false;
    P.mode = 'muctieu'; P.targets = list; P.foe = null; P.fc = null; P.threat = null; P.target = null; P.path = null; P.ver++;
    return true;
  }
  // Xem dự báo với mục tiêu d. Giữ món đang xem nếu còn với tới; không thì món đang cầm; không thì món đầu tiên với tới.
  // forecast không đổi trạng thái (vũ khí chỉ cầm tạm trong lúc tính).
  function aim(P, d) {
    const u = P.unit, list = reachOf(P.S, u, d);
    P.foe = d; P.wpns = list;
    P.wpn = list.includes(P.wpn) ? P.wpn : list.includes(u.weapon) ? u.weapon : list[0];
    refresh(P);
  }
  function refresh(P) { const u = P.unit, d = P.foe; P.fc = withWeapon(u, P.wpn, () => Core.forecast(u, d, ctxOf(P, u, d))); P.ver++; }
  // ◀ ▶ đổi vũ khí trong bảng dự báo (dir = -1 / +1). Chỉ đổi giữa các món với tới mục tiêu.
  function cycleWeapon(P, dir) {
    if (P.mode !== 'muctieu' || !P.foe || P.wpns.length < 2) return false;
    const n = P.wpns.length; P.wpn = P.wpns[(P.wpns.indexOf(P.wpn) + (dir < 0 ? -1 : 1) + n) % n]; refresh(P);
    return true;
  }
  // Trang bị w: thành món đang cầm và lên đầu túi (để equipFirst sau này vẫn ra đúng món).
  function equip(u, w) { u.weapon = w; if (u.inventory) { const i = u.inventory.indexOf(w); if (i > 0) { u.inventory.splice(i, 1); u.inventory.unshift(w); } } }
  // Quay lại menu hành động (vẫn ở ô vừa đi tới, vẫn Hoàn tác được).
  function back(P) {
    if (P.mode === 'muctieu_vp') { P.mode = 'vatpham'; P.item = null; P.iTargets = []; P.iAim = null; P.ifc = null; P.bag = itemList(P); P.ver++; return true; }
    if (P.mode === 'vatpham') { P.mode = 'menu'; clearSkill(P); P.ver++; return true; }
    if (P.mode === 'muctieu_kn') { P.mode = 'kynang'; P.skill = null; P.sTargets = []; P.sAim = null; P.sfc = null; P.skills = skillList(P); P.ver++; return true; }
    if (P.mode === 'kynang') { P.mode = 'menu'; clearSkill(P); P.ver++; return true; }
    if (P.mode !== 'muctieu') return false;
    P.mode = 'menu'; P.targets = []; P.foe = null; P.fc = null; P.wpns = []; P.wpn = null; P.ver++;
    return true;
  }
  // Xác nhận: chạy Core.fight (ghi HP ngay), rồi phát lại nhật ký. Sau khi đánh thì không Hoàn tác được nữa.
  function confirm(P) {
    if (P.mode !== 'muctieu' || !P.foe) return false;
    const a = P.unit, d = P.foe, hp0 = { [a.uid]: a.hp, [d.uid]: d.hp };
    if (P.wpn) equip(a, P.wpn);
    const res = Core.fight(a, d, ctxOf(P, a, d));
    const growth = Core.awardCombat(a, d, res, P.data, P.rng);   // EXP / lên cấp / hạng vũ khí (39-level), hiện sau khi phát lại
    a.done = true; P.undo = null; lockMoves(P);
    P.battle = { a, d, res, hp0, growth, t: 0, dur: beats(res).dur };
    P.mode = 'danh'; P.targets = []; P.ver++;
    return true;
  }
  function endBattle(P) {
    const b = P.battle; P.battle = null; P.lastFight = b.res; clearSel(P); fogTick(P);
    pushSfx(P, statusEvents(b.res, b.effects));
    if (P.S.relicKnown) pushSfx(P, Save.collectRelics(P.S, P.data));
    showGrowth(P, b.growth);
    const o = b.res.outcome;
    if (o && o.gameOver) { P.over = { win: false, type: 'lord', uid: o.uid, side: 'dich', turns: P.S.turn }; P.ver++; return; }
    if (checkWin(P)) return;
    if (machine(P)) { P.mode = 'may'; P.gap = GAP_TIME; return; }   // trận của quân máy: đi tiếp quân sau
    autoEnd(P);
  }
  // Ảnh chụp phát lại tại thời điểm hiện tại, cho phần vẽ: HP đang hiện, đòn đang chạy, số bay lên, quân đang rút lui.
  function battleView(P) {
    const b = P.battle; if (!b) return null;
    const hp = Object.assign({}, b.hp0), pops = [], st = b.res.strikes, B = beats(b.res);
    let cur = null;
    st.forEach((s, j) => {
      const { t0, stop, len } = B.strikes[j], k = b.t - t0, h = Math.max(0, k - IMPACT - stop);   // h: thời gian sau khi hết dừng hình
      // atk: nhịp vung tuyến tính, đứng yên trong lúc dừng hình
      if (k >= 0 && k < len) cur = { i: j, s, k, atk: Math.min(1, (Math.min(k, IMPACT) + h) / (IMPACT / .45)), impact: k >= IMPACT, stop: k >= IMPACT && k < IMPACT + stop };
      if (k >= IMPACT) {
        const prev = j ? hpAfter(st, j - 1, s.to, b.hp0) : b.hp0[s.to];
        hp[s.to] = Math.round(prev + (s.targetHp - prev) * Math.min(1, h / DRAIN));
        if (s.drain) { const p0 = j ? hpAfter(st, j - 1, s.from, b.hp0) : b.hp0[s.from]; hp[s.from] = Math.round(p0 + (s.srcHp - p0) * Math.min(1, h / DRAIN)); }   // hút máu (Đầu bay, tuần 10 mục 2)
        if (h < POPUP) pops.push({ uid: s.to, hit: s.hit, crit: s.crit, damage: s.damage, broke: s.broke, from: s.from, age: h / POPUP });
      }
    });
    const tKO = B.tKO, o = b.res.outcome;
    const ko = o && b.t >= tKO ? { uid: o.uid, result: o.result, k: Math.min(1, (b.t - tKO) / KO_TIME) } : null;
    return { a: b.a, d: b.d, fc: b.res.forecast, hp, cur, pops, ko, t: b.t, dur: b.dur, exp: !cur && b.t >= tKO && b.growth ? b.growth.exp : null };
  }
  // HP của uid sau đòn thứ j (đọc ngược nhật ký).
  function hpAfter(st, j, uid, hp0) { for (let i = j; i >= 0; i--) { if (st[i].to === uid) return st[i].targetHp; if (st[i].from === uid && st[i].drain) return st[i].srcHp; } return hp0[uid]; }

  // ----- Kỹ năng (tuần 6 mục 2, GDD 2.6): menu → kỹ năng → ô mục tiêu → dự báo → xác nhận; thay cho Đánh -----
  // Có nút Kỹ năng không: quân có kỹ năng và chương không cấm (rules.noSkills). Kỹ năng không dùng được vẫn liệt kê (xám).
  const canSkill = P => !!(P.unit && (P.unit.skills || []).length && !(P.S.rules && P.S.rules.noSkills));
  // Danh sách kỹ năng của quân đang chọn: { id, cost, resource, afford, targets (số ô hợp lệ), ok }.
  function skillList(P) {
    const u = P.unit, S = P.S, data = P.data;
    return (u.skills || []).map(id => {
      const k = data.skills.skills[id], afford = Core.canAfford(u, id, data), n = Core.skillTargets(S, u, id, data).length;
      const tg = P.touch ? (k.target === 'enemy' ? Core.skillTargets(S, u, id, data).filter(t => t.x === P.touch.x && t.y === P.touch.y).length : 0) : n;   // đang chạm địch: chỉ kỹ năng dùng được lên địch đó
      return { id, cost: k.cost, resource: k.resource, afford, targets: tg, ok: afford && tg > 0 };
    });
  }
  // Menu → Kỹ năng.
  function skillMenu(P) {
    if (P.mode !== 'menu' || !canSkill(P)) return false;
    P.mode = 'kynang'; P.skills = skillList(P); P.threat = null; P.target = null; P.path = null; P.ver++;
    return true;
  }
  // Chọn kỹ năng id trong danh sách: sang chọn ô mục tiêu (chỉ khi đủ tài nguyên và có mục tiêu).
  function pickSkill(P, id) {
    if (P.mode !== 'kynang') return false;
    const e = P.skills.find(s => s.id === id); if (!e || !e.ok) return false;
    P.mode = 'muctieu_kn'; P.skill = id; P.sTargets = Core.skillTargets(P.S, P.unit, id, P.data); P.sAim = null; P.sfc = null; P.ver++;
    if (P.touch) aimSkill(P, P.touch.x, P.touch.y);   // đang chạm địch: xem dự báo kỹ năng lên đúng địch đó
    return true;
  }
  // Xem dự báo kỹ năng ở ô (x,y) (Core.skillForecast không đổi trạng thái).
  function aimSkill(P, x, y) {
    if (P.mode !== 'muctieu_kn' || !P.sTargets.some(t => t.x === x && t.y === y)) return false;
    P.sAim = { x, y }; P.sfc = Core.skillForecast(P.S, P.unit, P.skill, x, y, P.data, { rng: P.rng, mode: P.S.mode || 'casual' }); P.ver++;
    return true;
  }
  // Xác nhận: Core.useSkill (trừ tài nguyên, sát thương/hồi máu chạy thật; hiệu ứng khác ghi nhận, tuần 8) → EXP → phát lại nếu có trận.
  function confirmSkill(P) {
    if (P.mode !== 'muctieu_kn' || !P.sAim) return false;
    const u = P.unit, S = P.S, { x, y } = P.sAim, tg = Core.unitAt(S, x, y), hp0 = tg ? { [u.uid]: u.hp, [tg.uid]: tg.hp } : null;
    const r = Core.useSkill(S, u, P.skill, x, y, P.data, { rng: P.rng, mode: S.mode || 'casual' });
    if (!r.ok) return false;
    if (S.trial && P.skill === 'soi') {
      for (const e of r.effects) if (e.type === 'light' && e.applied) Core.traceLight(S, x, y, e.radius);
    }
    const growth = Core.awardSkill(S, u, r, P.data, P.rng);
    u.done = true; P.undo = null; lockMoves(P); P.lastSkill = r;
    for (const e of r.effects || []) if (e.type === 'refresh' && e.applied) { const t = S.units.find(o => o.uid === e.target); if (t) delete t.moved; }   // Hát Xẩm: hành động thêm = được đi lại
    P.note = { uid: u.uid, skill: r.skill, target: r.target, effects: r.effects, t: 0 };
    if (r.combat && r.combat.strikes.length && tg) {
      P.battle = { a: u, d: tg, res: r.combat, hp0, growth, skill: r.skill, effects: r.effects, t: 0, dur: beats(r.combat).dur };
      P.mode = 'danh'; clearSkill(P); P.targets = []; P.ver++;
      return true;
    }
    // Không có trận: phát hiệu ứng kỹ năng trong P.cast (đồng hồ của Play), xong mới tới Lên cấp / thắng thua / hết lượt (endCast).
    // Logic đã chốt ở Core.useSkill phía trên; P.cast chỉ là thời gian hiển thị, không gọi RNG.
    clearSel(P); startCast(P, u, r, growth);
    return true;
  }
  // ----- Vật phẩm (tuần 9 mục 3, GDD 2.1, 5.5; logic 37-items) -----
  const canItem = P => !!(P.unit && (P.unit.items || []).length && Core.itemTargets);
  // Danh sách vật phẩm của quân đang chọn (mỗi loại một dòng, theo thứ tự trong túi): { id, count, targets, ok }.
  function itemList(P) {
    const u = P.unit, L = u.items || [], ids = L.filter((id, i) => L.indexOf(id) === i);
    return ids.map(id => { const n = Core.itemTargets(P.S, u, id, P.data).length; return { id, count: L.filter(x => x === id).length, targets: n, ok: n > 0 }; });
  }
  // Từ bảng dự báo đánh sang Kỹ năng (chỉ chiêu lên địch đang chạm) / Vật phẩm.
  function skillOnFoe(P) {
    if (P.mode !== 'muctieu' || !P.foe || !canSkill(P)) return false;
    const foe = P.foe; back(P); P.touch = { x: foe.x, y: foe.y };
    if (!skillMenu(P)) { P.touch = null; return false; }
    return true;
  }
  const bagOk = P => canItem(P) && itemList(P).some(k => k.ok);
  function itemFromFoe(P) { if (P.mode !== 'muctieu' || !bagOk(P)) return false; back(P); return itemMenu(P); }
  function foeSkills(P) {
    if (P.mode !== 'muctieu' || !P.foe || !canSkill(P)) return false;
    const t = P.touch; P.touch = { x: P.foe.x, y: P.foe.y };
    try { return skillList(P).some(k => k.ok); } finally { P.touch = t; }
  }
  function itemMenu(P) {
    if (P.mode !== 'menu' || !canItem(P)) return false;
    P.mode = 'vatpham'; P.bag = itemList(P); P.threat = null; P.target = null; P.path = null; P.ver++;
    return true;
  }
  function pickItem(P, id) {
    if (P.mode !== 'vatpham') return false;
    const e = P.bag.find(s => s.id === id); if (!e || !e.ok) return false;
    P.mode = 'muctieu_vp'; P.item = id; P.iTargets = Core.itemTargets(P.S, P.unit, id, P.data); P.iAim = null; P.ifc = null; P.ver++;
    // Chỉ một mục tiêu (vd chỉ mình thiếu máu): xem dự báo ngay, chạm lại / Dùng để xác nhận.
    if (P.iTargets.length === 1) aimItem(P, P.iTargets[0].x, P.iTargets[0].y);
    return true;
  }
  function aimItem(P, x, y) {
    if (P.mode !== 'muctieu_vp' || !P.iTargets.some(t => t.x === x && t.y === y)) return false;
    P.iAim = { x, y }; P.ifc = Core.itemForecast(P.S, P.unit, P.item, x, y, P.data); P.ver++;
    return true;
  }
  function confirmItem(P) {
    if (P.mode !== 'muctieu_vp' || !P.iAim) return false;
    const u = P.unit, { x, y } = P.iAim, r = Core.useItem(P.S, u, P.item, x, y, P.data);
    if (!r.ok) return false;
    u.done = true; P.undo = null; lockMoves(P); P.lastItem = r;
    P.note = { uid: u.uid, item: r.item, target: r.target, effects: r.effects, t: 0 };
    pushSfx(P, [{ uid: u.uid, id: 'item', kind: 'item', item: r.item }]);
    clearSel(P); startCast(P, u, castOfItem(P, r), null);
    return true;
  }
  // Kết quả useItem → dữ liệu P.cast: hiệu ứng hình dùng lại của kỹ năng items.json → fx (Thuốc ~ Tụng Kinh, Nước gừng ~ Tịnh Tâm, Đuốc ~ Soi).
  const castOfItem = (P, r) => ({ skill: (Core.itemDef(r.item, P.data) || {}).fx || '_', item: r.item, x: r.x, y: r.y, target: r.target, effects: r.effects });
  // P.cast = { u, tg, skill, x, y, effects, growth, t, dur, ti }: phần vẽ đọc qua Anim.cast (54-anim); không chứa đối tượng THREE/GSAP.
  function startCast(P, u, r, growth) {
    const B = castBeats(r.skill), tg = r.target != null ? P.S.units.find(o => o.uid === r.target) || null : null;
    P.cast = { u, tg, skill: r.skill, x: r.x, y: r.y, ux: u.x, uy: u.y, effects: r.effects, growth, t: 0, dur: B.dur, ti: B.ti }; P.ver++;
    if (r.item) P.cast.item = r.item;   // vật phẩm (tuần 9 mục 3): phần vẽ dùng hiệu ứng của kỹ năng r.skill
  }
  function endCast(P) {
    const c = P.cast; P.cast = null; P.ver++; fogTick(P);
    pushSfx(P, statusEvents(null, c.effects));
    if (P.S.relicKnown) pushSfx(P, Save.collectRelics(P.S, P.data));
    if (c.item) pushSfx(P, (c.effects || []).filter(e => e.applied && (e.type === 'heal' || e.type === 'light')).map(e => e.type === 'heal' ? { uid: e.target, id: 'heal', kind: 'heal', amount: e.amount } : { uid: c.u.uid, id: 'duoc', kind: 'torch' }));   // vật phẩm: "+N HP" / "Cắm đuốc"
    showGrowth(P, c.growth);
    if (checkWin(P)) return;
    // Hát Xẩm của quân máy (tuần 8 mục 2): người được hát đi tiếp ngay sau (đầu hàng đợi). Quân ta thì người chơi tự chọn lại (ready).
    const again = (c.effects || []).find(e => e.type === 'refresh' && e.applied);
    if (again && machine(P) && !P.queue.includes(again.target)) P.queue.unshift(again.target);
    if (machine(P)) { P.mode = 'may'; P.gap = GAP_TIME; return; }   // kỹ năng của quân máy: đi tiếp quân sau
    autoEnd(P);
  }

  // ----- Vòng lượt -----
  // Tự hết lượt khi mọi quân ta đã đi. P.holdTurn (Cài đặt "Tự hết lượt: Tắt", B1b) → chờ người chơi bấm Hết lượt.
  // Hết lượt khi không quân nào còn việc; chỉ gọi sau Đánh / Chờ / kỹ năng…, không sau nước đi. Đang bận thì nhớ (endWhenFree).
  function autoEnd(P) { if (!P.holdTurn && !pending(P).length && !endTurn(P)) P.endWhenFree = true; }
  function endTurn(P) {
    if (P.S.phase !== 'ta' || busy(P) || !['cho', 'chon', 'menu'].includes(P.mode)) return false;
    P.endWhenFree = false; clearSel(P); startPhase(P, 'dich'); return true;
  }
  function startPhase(P, side) {
    const S = P.S;
    pushSfx(P, Core.statusPhaseEnd(S, S.phase));   // cuối lượt phe vừa xong: trừ thời hạn trạng thái
    if (Core.reinforce && S.reinforce) pushSfx(P, Core.reinforce(S, S.phase, P.data).filter(e => e.uid != null));   // viện binh cuối lượt phe đó (tuần 8 mục 5)
    if (Core.hazardPhaseEnd) pushSfx(P, Core.hazardPhaseEnd(S, S.phase, P.data).filter(e => e.uid != null));   // rễ Mộc tinh lan + quấn (Trói), rễ héo (tuần 10 mục 1, 35-moc)
    lockMoves(P);
    if (side === 'ta') { S.turn++; for (const u of S.units) { u.done = false; delete u.moved; } }
    else for (const u of S.units) if (u.side === side) u.done = false;
    S.phase = side; P.ver++; P.auto = false;
    if (side === 'ta' && S.trial) Core.trialReturn(S, P.data);
    const env = Core.envPhaseStart ? Core.envPhaseStart(S, side, P.data) : [];
    pushSfx(P, env.filter(e => e.uid != null));
    for (const e of env) if (e.kind === 'thapLit') { startCut(P, e); if (e.promote) pushSfx(P, [{ uid: e.uid, id: 'promote', kind: 'promote', cls: e.promote.to }]); }   // tháp sáng (+ thăng theo cốt truyện)   // tuần 8 mục 2: tắt ô cháy / nguồn sáng hết hạn, đứng trên ô cháy → Bỏng
    pushSfx(P, Core.statusPhaseStart(S, side));   // đầu lượt: Bỏng trừ HP, Ngủ mất lượt (u.done)
    if (S.relicKnown) pushSfx(P, Save.collectRelics(S, P.data));
    fogTick(P);
    // Sang phe khác = mọi quân ta đã xong lượt: xét thắng/thua ngay (tuần 6 mục 3). Không có bước này thì khi địch + NPC đã hết,
    // phe trống bị bỏ qua và lượt ta mới xoá cờ done trước khi kịp xét → 'area' / 'reach' không bao giờ thoả (bot kẹt Ch.2).
    if (side !== 'ta' && checkWin(P)) return;
    const units = S.units.filter(u => u.side === side && u.hp > 0);
    if (side !== 'ta' && !units.length) return startPhase(P, ORDER[(ORDER.indexOf(side) + 1) % 3]); // phe trống: bỏ qua
    P.banner = { side, turn: S.turn, t: 0, dur: BANNER_TIME };
    P.mode = side === 'ta' ? 'cho' : 'may'; P.queue = side === 'ta' ? [] : units.map(u => u.uid); P.gap = 0;
    // Quân ta bị Mê hoặc (tuần 8): máy cho nó đánh đồng đội trước, xong mới trả quyền cho người chơi.
    if (side === 'ta') { const ch = units.filter(u => !u.done && Core.charmed(u)); if (ch.length) { P.auto = true; P.mode = 'may'; P.queue = ch.map(u => u.uid); } }
  }

  // ----- Quân máy (tuần 4): Core.planTurn (38-ai.js) chọn ô đứng + hành động; đi xong mới đánh. -----
  // Thực hiện hành động đã lên kế hoạch cho quân máy u (Core.aiAct: đánh / kỹ năng / mở rương / thoát).
  // Trả về true nếu có trận để phát lại; hành động không có trận (hồi máu, mở rương, thoát) chạy xong ngay.
  function act(P, u, a) {
    const S = P.S, tg = a.target != null ? S.units.find(o => o.uid === a.target) : null;
    const hp0 = tg ? { [u.uid]: u.hp, [tg.uid]: tg.hp } : null;
    const r = Core.aiAct(S, u, a, P.data, { rng: P.rng, mode: S.mode || 'casual' });
    P.lastAct = r; P.ver++;
    if (r.ok && a.type === 'open') pushSfx(P, [{ uid: u.uid, id: 'open', kind: 'open', item: r.item }]);    // đạo tặc mở rương (tuần 8 mục 5)
    if (r.ok && a.type === 'escape') pushSfx(P, [{ uid: u.uid, id: 'escape', kind: 'escape' }]);              // mang đồ thoát khỏi map
    if (r.ok && a.type === 'light') pushSfx(P, [{ uid: u.uid, id: 'thap', kind: 'thap', amount: r.prog, need: r.need }]);   // Linh do máy chạy Thắp (tuần 9 mục 2)
    if (r.ok && a.type === 'cut') pushSfx(P, [{ uid: u.uid, id: 'cut', kind: 'cut', amount: r.n }]);           // Chặt rễ (tuần 10 mục 1)
    if (r.ok && a.type === 'talk') startTalk(P, r);                                                           // quân ta do máy chạy (demo) chiêu mộ (tuần 9)
    if (r.ok && a.type === 'item') { pushSfx(P, [{ uid: u.uid, id: 'item', kind: 'item', item: a.item }]); startCast(P, u, castOfItem(P, Object.assign({}, r, { item: a.item, x: a.tx, y: a.ty, target: a.target })), null); return true; }   // quân máy dùng Thuốc (tuần 9 mục 3)
    const sk = a.type === 'skill' ? a.skill : null;
    if (r.ok && sk && (!r.combat || !r.combat.strikes.length)) { startCast(P, u, { skill: sk, x: a.tx, y: a.ty, target: a.target, effects: r.effects }, r.growth); return true; }   // kỹ năng không trận (hồi máu…): có hiệu ứng như quân ta
    if (!r.ok || !r.combat || !r.combat.strikes.length) { if (r.ok) showGrowth(P, r.growth); return false; }
    const res = r.combat;
    P.battle = { a: u, d: tg, res, hp0, growth: r.growth, t: 0, dur: beats(res).dur };
    if (sk) { P.battle.skill = sk; P.battle.effects = r.effects; }   // Hỏa của quân máy: vẽ hiệu ứng kỹ năng chồng lên trận như quân ta
    return true;
  }

  // ----- Lên cấp (tuần 5) -----
  // Ghi growth log gần nhất; có lên cấp / tăng hạng vũ khí thì mở bảng Lên cấp.
  function showGrowth(P, g) {
    if (!g) return; P.lastGrowth = g;
    const list = g.levels.map(l => Object.assign({ kind: 'lv' }, l)).concat(g.ranks.map(r => Object.assign({ kind: 'rank' }, r)));
    if (list.length) { P.levelUp = { list, t: 0, dur: LEVEL_TIME }; P.ver++; }
  }
  function dismissLevel(P) { if (!P.levelUp) return false; P.levelUp = null; P.ver++; return true; }

  // ----- Thắng / thua theo chương (tuần 5 mục 4) -----
  // Điều kiện do chương bật qua S.goal (Save.startChapter, Core.outcome); map thử không có S.goal thì không bao giờ thắng (như trước).
  // Đăng/Linh ngã trong trận đánh vẫn xử lý ngay ở endBattle; ở đây bắt thêm: hạ hết địch, tới ô đích, hạ boss, cả đội tới vùng, giữ sống N lượt, quá N lượt.
  const won = S => { const o = Core.outcome(S); return !!(o && o.win); };
  function checkWin(P) {
    const o = P.over ? null : Core.outcome(P.S);
    if (!o) return false;
    clearSel(P); P.mode = 'cho'; P.queue = []; P.act = null; P.banner = null; P.anim = null;
    P.over = Object.assign({}, o, { side: o.win ? 'ta' : 'dich', turns: P.S.turn }); P.ver++;
    return true;
  }
  // Lưu tạm được không (GDD 5.4): lượt ta, không có gì đang chạy, chưa chọn quân / mới chọn / đang ở menu của quân đã đi (u.moved đi theo bản lưu).
  const canSuspend = P => !P.over && P.S.phase === 'ta' && !busy(P) && (P.mode === 'cho' || P.mode === 'chon' || P.mode === 'menu');

  // ----- Tua nhanh lượt địch (tuần 6) -----
  const ffActive = P => P.S.phase !== 'ta' && P.ff !== 1;
  function setSpeed(P, v) { if (!SPEEDS.includes(v)) return false; P.ff = v; return true; }
  function nextSpeed(P) { return setSpeed(P, SPEEDS[(SPEEDS.indexOf(P.ff) + 1) % SPEEDS.length]); }
  // Hệ số nhân dt: lượt ta luôn 1; lượt Địch/NPC theo P.ff (0 = bỏ qua → Infinity: mỗi bước update xong ngay một việc).
  const scaleOf = P => P.S.phase === 'ta' ? 1 : P.ff === 0 ? Infinity : P.ff;
  // Một khung hình của vòng lặp game. Bỏ qua: chạy liền nhiều bước update tới khi về lượt ta / có bảng Lên cấp / hết trận.
  function advance(P, dt) {
    if (P.ff !== 0 || P.S.phase === 'ta' || P.levelUp || P.over) return update(P, dt);   // bảng Lên cấp vẫn đếm giờ thật
    for (let i = 0; i < SKIP_STEPS && !P.over && !P.levelUp && P.S.phase !== 'ta'; i++) update(P, dt);
  }

  function update(P, dt0) {
    if (P.over) return;
    if (P.levelUp) { P.levelUp.t += dt0; if (P.levelUp.t >= P.levelUp.dur) dismissLevel(P); return; }
    if (P.talk) { if (P.sfx.length) { for (const e of P.sfx) e.t += dt0; P.sfx = P.sfx.filter(e => e.t < SFX_TIME); } if ((P.talk.t += dt0) >= TALK_LINE) nextTalk(P); return; }   // hội thoại chiêu mộ: không bị tua
    if (P.cut) { if (P.sfx.length) { for (const e of P.sfx) e.t += dt0; P.sfx = P.sfx.filter(e => e.t < SFX_TIME); } if ((P.cut.t += dt0) >= P.cut.dur) skipCut(P); return; }   // tháp sáng: không bị tua
    const dt = dt0 * scaleOf(P);
    if (P.sfx.length) { for (const e of P.sfx) e.t += dt0; P.sfx = P.sfx.filter(e => e.t < SFX_TIME); }   // nhãn trạng thái (chỉ hiển thị)
    if (P.battle) { P.battle.t += dt; if (P.battle.t >= P.battle.dur) endBattle(P); return; }
    if (P.cast) { P.cast.t += dt; if (P.cast.t >= P.cast.dur) endCast(P); return; }
    if (!P.anim && checkWin(P)) return;
    if (P.banner) { P.banner.t += dt; if (P.banner.t >= P.banner.dur) { P.banner = null; P.ver++; } return; }
    // Lượt ta mà mọi quân ta còn sống đều mất lượt (Ngủ): tự hết lượt.
    if (P.S.phase === 'ta' && P.mode === 'cho' && !P.auto && !P.holdTurn && (!left(P) || (P.endWhenFree && !pending(P).length)) && P.S.units.some(u => u.side === 'ta' && u.hp > 0)) { endTurn(P); return; }
    const a = P.anim;
    if (a) {
      a.t += dt; if (a.t < a.dur) return;
      P.anim = null; P.ver++; if (machine(P)) fogTick(P);
      if (!machine(P)) { P.mode = 'menu'; const f = P.autoFoe; P.autoFoe = null; if (f && attack(P)) { if (P.targets.includes(f)) aim(P, f); } } else P.gap = GAP_TIME;
      return;
    }
    if (P.mode !== 'may') return;
    if (P.gap > 0) { P.gap -= dt; return; }
    const S = P.S;
    if (P.act) { const { u, a } = P.act; P.act = null; if (act(P, u, a)) return; }   // đi xong → đánh
    while (P.queue.length) {
      const id = P.queue.shift(), u = S.units.find(o => o.uid === id); if (!u || u.hp <= 0) continue;
      if (!Core.canAct(u)) { u.done = true; continue; }   // Ngủ: mất lượt (statusPhaseStart đã đánh dấu)
      if (S.trial && S.turn < S.trial.until && u.tpl === 'ma_da') { u.done = true; continue; }
      u.done = true; const plan = Core.planTurn(S, u, P.data); P.lastPlan = plan; if (plan.wake) u.awake = true;
      if (S.flute && u.side === 'dich') u.checking = !!plan.checking;
      if (plan.path.length > 1) {
        let path = plan.path, quiet = false;
        if (fogOn(S)) {   // sương: bị chặn thì bỏ hành động; đi hoàn toàn trong sương (phe ta không thấy ô nào trên đường) thì không phát hoạt cảnh
          const w = Core.walkPath(S, u, path); path = w.path;
          if (w.ambush != null) { plan.action = null; pushSfx(P, [{ uid: u.uid, id: 'ambush', kind: 'ambush' }]); }
          const g = u.side === 'dich' ? Core.visionGrid(S, 'ta', P.data) : null;
          quiet = !!g && path.every(([x, y]) => !g[y * S.w + x]);
        }
        P.act = plan.action ? { u, a: plan.action } : null; walk(P, u, path, quiet); P.ver++;
        if (Core.wakeCorpses) pushSfx(P, Core.wakeCorpses(S, u, path, P.data));   // Miêu quỷ đi qua xác → Quỷ nhập tràng dậy (tuần 10 mục 1)
        return;
      }
      if (plan.action && act(P, u, plan.action)) return;
    }
    if (P.auto) { P.auto = false; P.mode = 'cho'; P.ver++; autoEnd(P); return; }   // xong quân ta bị Mê hoặc → người chơi điều khiển
    startPhase(P, ORDER[(ORDER.indexOf(S.phase) + 1) % 3]);
  }

  // Vị trí đang hiển thị của quân u khi đi: nội suy giữa hai ô. null nếu quân không đang đi.
  function animPos(P, u) {
    const a = P.anim; if (!a || a.u !== u || a.path.length < 2) return null;
    const f = Math.min(a.t / STEP_TIME, a.path.length - 1 - 1e-6), i = Math.floor(f), k = f - i;
    const [x0, y0] = a.path[i], [x1, y1] = a.path[i + 1];
    return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, dx: x1 - x0, dy: y1 - y0, k, from: [x0, y0], to: [x1, y1] };
  }

  const left = P => P.S.units.filter(u => ready(P, u)).length;
  // ----- Chấm xanh: chưa đi luôn có; đã đi thì còn đánh / kỹ năng / vật phẩm / rương / nói chuyện / chặt rễ / thắp tháp mới có -----
  function withMenu(P, u, fn) { const m = P.mode, o = P.unit; P.mode = 'menu'; P.unit = u; try { return fn(); } finally { P.mode = m; P.unit = o; } }
  const hasWork = (P, u) => withMenu(P, u, () => targets(P).length > 0 || (canSkill(P) && skillList(P).some(k => k.ok)) || (canItem(P) && itemList(P).some(k => k.ok))
    || chestsOf(P).length > 0 || rootsOf(P).length > 0 || talksOf(P).length > 0 || !!towerOf(P));
  const pending = P => P.S.units.filter(u => ready(P, u) && (!u.moved || hasWork(P, u)));
  function dots(P) {
    if (P.over || P.auto || P.S.phase !== 'ta') return [];
    const c = P.dotMemo; if (c && c.ver === P.ver) return c.list;
    const list = pending(P); P.dotMemo = { ver: P.ver, list }; return list;
  }
  const freshLeft = P => P.S.units.filter(u => fresh(P, u)).length;
  const allMoved = P => left(P) > 0 && !freshLeft(P);
  // Nút Hết lượt: cả đội đã đi (kể cả hết việc, để còn Hoàn tác) hoặc "Tự hết lượt" tắt mà hết quân.
  const endPrompt = P => canSuspend(P) && (!!(P.S.trial && P.mode === 'cho') || !!(P.S.flute && P.mode === 'cho' && P.S.noise && P.S.noise.turn === P.S.turn) || allMoved(P) || (!!P.holdTurn && !left(P)));
  // Quân đang mang trạng thái (cho phần vẽ / bảng thông tin): [{ id, turns, amount? }].
  const statusesOf = u => (u && u.statuses || []).map(s => ({ id: s.id, turns: s.turns, amount: s.amount }));

  return { useTrial, canFlute, playFlute, markFoes, skillOnFoe, itemFromFoe, foeSkills, bagOk, dots, allMoved, endPrompt, freshLeft, fresh, threatTiles, toggleDanger, dangerCounts, dangerTiles, attackersOf, engage, rootsOf, cutRoots, canItem, itemList, itemMenu, pickItem, aimItem, confirmItem, towerOf, light, skipCut, CUT_TIME, create, chestsOf, openChest, talksOf, talk, nextTalk, TALK_LINE, statusesOf, PULL_TIME, SFX_TIME, machine, canSkill, skillList, skillMenu, pickSkill, aimSkill, confirmSkill, ready, busy, canSuspend, won, checkWin, dismissLevel, LEVEL_TIME, select, cancel, tap, wait, undo, endTurn, update, advance, setSpeed, nextSpeed, ffActive, SPEEDS, animPos, left, targets, targetsOf, usableWeapons, attack, aim, cycleWeapon, back, confirm, battleView, beats, slideOf, castBeats, STEP_TIME, STRIKE_TIME, IMPACT, TIMING };
})();
