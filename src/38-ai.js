// ===== Vân Đăng · AI chấm điểm =====
// Logic thuần (GDD 4): không THREE, không DOM. Gắn thêm Core.planTurn (cần 34-core + 36-combat + 37-skills).
// Với mỗi cặp (ô đứng, mục tiêu, hành động) — hành động = đánh bằng từng vũ khí dùng được hoặc kỹ năng sát thương —
//   điểm = sát thương kỳ vọng gây ra + thưởng hạ gục − rủi ro bị phản đòn − rủi ro ô đứng.
// Trọng số ở data/ai.json (thiếu thì dùng DEF). Phương án không đánh (tiến về ô gần nhất đánh được / đứng yên) cũng bị trừ
// rủi ro ô đứng; nước đánh tốt nhất phải hơn nó quá minScore thì mới đánh.
// Không đổi trạng thái: vũ khí / vị trí chỉ đặt tạm trong lúc tính rồi trả lại (try/finally).
// Trạng thái (tuần 8 mục 1, 35-status): forecast đã tính chỉ số tạm, Choáng/Ngủ không phản đòn, Choáng −20 né → AI tự ưu tiên mục tiêu bị
//   −Thủ / Choáng. Thêm: Khiên tính vào kỳ vọng; quân đang Ngủ không đe dọa ô đứng (mất lượt kế); đánh quân đang Ngủ mà không hạ được
//   bị trừ wake × xác suất đánh thức; quân bị Mê hoặc chỉ đánh đồng đội gần nhất (không kỹ năng, không tính rủi ro).
// Tuần 8 mục 2: kỹ năng hỗ trợ (Trấn, Hộ, Hát Xẩm, Nói Phét, Vè Khích) chấm theo kết quả thật — đẩy (pushPreview: giảm đe dọa lên quân ta,
//   va), Choáng (stun nếu còn đồng đội chưa đi), Khiên (sát thương kỳ vọng sẽ nhận, tối đa phần khiên tăng thêm), −Trúng (đe dọa giảm khi đặt thử
//   chỉ số tạm), Mê hoặc (xác suất × đe dọa), +Sức (đồng minh dùng Sức trong bán kính), hành động thêm (điểm planTurn của người được hát);
//   trừ rủi ro ô đứng + chi phí. Hỏa cộng dot × xác suất Bỏng. Soi chưa có giá trị (chưa có sương). Trọng số ở data/ai.json.
// Tuần 8 mục 3 (cơ chế quái, 35-status): quân đang ẩn nước không làm mục tiêu; ô đứng mà một quân kéo nước (Ma da) với tới và kéo được
//   (Core.pullPreview) bị cộng pull vào rủi ro ô đứng (×lordTile với Đăng/Linh) → phe ta tránh mép nước; Ma da được thưởng keo × xác suất
//   trúng-mà-còn-sống khi kéo được mục tiêu; hạ quân tiếp sức (trành) thưởng tiepSuc × xác suất hạ × tổng chỉ số tiếp sức;
//   đòn gây Ngủ (Ma đè) thưởng sleep × xác suất trúng-mà-còn-sống; Soi thưởng reveal × số quân địch đang ẩn trong vùng sáng.
// Tuần 8 mục 4 (sương, 35-suong; chỉ khi S.rules.fog): AI cũng bị giới hạn tầm nhìn — lưới tầm nhìn của phe nó tính MỘT lần lúc lập kế hoạch
//   (vị trí hiện tại, không "nhìn trước" từ ô định tới). Mục tiêu (đánh / kỹ năng) chỉ là quân thấy rõ; rủi ro ô đứng chỉ từ quân đã biết vị trí
//   (thấy ô, kể cả Ma da đang lặn); vùng đi không tính quân địch chưa thấy (đụng phải thì bị chặn — Play / Core.walkPath). Không thấy địch nào thì
//   bị ánh sáng phe kia hút tới (Core.attractors: Soi, đèn lồng; đèn giả Ma trơi → AI phe ta bị nhử). Soi: + scout × số ô chưa thấy trong vùng sáng.
//   Hành vi nhu_den (Ma trơi): không có nước đánh tốt thì tới ô nhử — đèn giả ở chỗ đồng đội phục sẵn (nhiều đồng đội với tới quanh ô),
//   ngoài tầm nhìn của quân địch đã biết, không quá xa chúng.
// Tất định: không dùng RNG; duyệt ô theo chỉ số tăng dần, quân theo thứ tự S.units, vũ khí theo thứ tự túi; hòa điểm giữ nước gặp trước.
Object.assign(Core, (() => {
  const DEF = { weights: { tide: 3, flood: 3, chain: 1, damage: 1, kill: 15, counter: 1, death: 25, tile: .5, skillCost: 2, heal: 1, low: 2, guard: 1, lordTile: 3, lordDeath: 4, wake: 12, dot: .5, push: 1, stun: 4, shield: 1, debuff: 1, charm: 1, buff: 1, extra: 1,
    pull: 6, keo: 4, chanSong: 10, tiepSuc: 2, sleep: 6, reveal: 3, scout: .25, lure: 3, lureSeen: 4, lureFar: .25, cure: 8, cohesion: 2, thief: 8 }, minScore: 0 };
  // Hành vi gắn theo đơn vị (GDD 4) và tham số mặc định; data/ai.json → behaviors ghi đè, u.ai (mẫu / roster) ghi đè tiếp.
  const BEHAVIORS = {
    lao_vao: {},                         // Lao vào: chấm điểm đầy đủ, không có nước đánh thì tiến về địch
    giu_vi_tri: { radius: 2 },           // Giữ vị trí: chỉ đứng trong bán kính quanh ô xuất phát (u.home), ra ngoài thì quay về
    cho_tam: {},                         // Chỉ phản ứng khi vào tầm: đứng yên tới khi có địch đánh được lượt này hoặc bị thương
    canh_gac: { alert: 3 },                 // Lính canh (Ch.1 đêm): đứng yên tới khi chính nó, hoặc lính canh cách ≤ alert ô, TỰ nhìn thấy địch; hoặc bị thương
    dung_yen: {},                        // Đứng yên (boss): không bao giờ rời ô, đánh ai vào tầm
    ho_ve: { follow: null, radius: 2, protect: 2 },   // Hộ vệ: chỉ đứng trong bán kính quanh đơn vị follow (id mẫu hoặc uid)
    dao_tac: { then: 'lao_vao' },        // Đạo tặc: tới rương chưa mở → mở → chạy tới ô thoát; hết rương thì dùng hành vi 'then'
    mo_ruong: { then: 'toi_dich' },      // Mở rương (tuần 9, Mèo — AI phe ta / AI vs AI): như đạo tặc nhưng mở xong KHÔNG bỏ chạy; hết rương thì dùng 'then'
    chua_tri: { radius: 2 },             // Chữa trị: hồi đồng minh máu thấp; không ai bị thương thì đi theo đội, chọn ô an toàn
    nhu_den: { far: 4 },                 // Nhử bằng đèn giả (Ma trơi, tuần 8 mục 4): không có nước đánh tốt thì tới ô nhử (xem lureTile)
    pha_cau: {},                         // Phá cầu (Thuồng luồng, tuần 10 mục 3b): không đánh được từ ô kề cầu thì tiến về ô kề cầu còn nguyên gần nhất (trait sap_cau); hết cầu = Lao vào
    toi_dich: {}                         // Tới đích (tuần 5 mục 5, chủ yếu cho AI phe ta / AI vs AI): không có nước đánh tốt thì tiến về vùng đích của chương
  };
  const FOES = { ta: ['dich'], dich: ['ta', 'npc'], npc: ['dich'] };   // giống 36-play.js / 37-skills.js
  const hostile = (a, b) => (FOES[a.side] || []).includes(b.side);
  const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
  const usableWeapons = u => (u.inventory && u.inventory.length ? u.inventory : u.weapon ? [u.weapon] : []).filter(w => Core.usable(u, w));
  function withWeapon(u, w, fn) { const o = u.weapon; u.weapon = w; try { return fn(); } finally { u.weapon = o; } }
  function withPos(u, x, y, fn) { const ox = u.x, oy = u.y; u.x = x; u.y = y; try { return fn(); } finally { u.x = ox; u.y = oy; } }
  const config = data => {
    const A = data.ai || {}, beh = {};
    for (const k in BEHAVIORS) beh[k] = Object.assign({}, BEHAVIORS[k], (A.behaviors || {})[k]);
    return { W: Object.assign({}, DEF.weights, A.weights), minScore: A.minScore != null ? A.minScore : DEF.minScore, beh };
  };
  function behaviorOf(u, C) {
    const type = (u.ai && u.ai.type) || 'lao_vao';
    if (!C.beh[type]) throw new Error(`${u.tpl}: hành vi AI lạ '${type}'`);
    return Object.assign({}, C.beh[type], u.ai, { type });
  }

  // Kỳ vọng của một trận theo forecast: duyệt đủ nhánh trượt / trúng / chí mạng của từng đòn theo thứ tự A → D → A → D,
  // dừng khi có bên về 0 HP (giống Core.fight). Tỷ lệ trúng dùng True Hit 2RN; chí mạng 1RN chỉ khi trúng.
  // Trả về { dealt, taken, kill, die, touch }: HP kỳ vọng mất của bên bị đánh / bên đánh, xác suất hạ gục / bị hạ,
  // touch = xác suất bên bị đánh trúng ít nhất 1 đòn mà còn sống (đánh thức quân đang Ngủ vô ích).
  // Khiên (tuần 8): a.absorb / d.absorb = khiên của bên bị đánh / bên đánh, hút dần qua các đòn như Core.fight.
  // aMin / dMin: HP thấp nhất mỗi bên có thể về (1 = không chết — lan_lui.khongChet, Ngư tinh T13-5): không tính hạ gục, vẫn tính phản đòn.
  const floorOf = o => ((o && o.traits) || []).some(t => t.type === 'lan_lui' && t.khongChet) ? 1 : 0;
  function expect(fc, aHp, dHp, aMin, dMin) {
    aMin = aMin | 0; dMin = dMin | 0;
    const a = fc.attacker, d = fc.defender, r = { dealt: 0, taken: 0, kill: 0, die: 0, touch: 0 };
    if (!a.canAttack) return r;
    const order = [a];
    if (d.canCounter) order.push(d);
    if (a.doubles) order.push(a);
    if (d.canCounter && d.doubles) order.push(d);
    (function go(i, ah, dh, pr, as, ds, tch) {
      if (pr <= 0) return;
      if (i === order.length || ah <= 0 || dh <= 0) {
        r.dealt += pr * (dHp - dh); r.taken += pr * (aHp - ah);
        if (dh <= 0) r.kill += pr; if (ah <= 0) r.die += pr; if (dh > 0 && tch) r.touch += pr;
        return;
      }
      const s = order[i], p = s.trueHit / 100, c = s.crit / 100;
      // as / ds: khiên còn lại của bên đánh / bên bị đánh.
      const hit = dmg => { if (s === a) { const k = Math.min(ds, dmg); return [ah, Math.max(dMin, dh - dmg + k), as, ds - k, true]; } const k = Math.min(as, dmg); return [Math.max(aMin, ah - dmg + k), dh, as - k, ds, tch]; };
      go(i + 1, ah, dh, pr * (1 - p), as, ds, tch);
      const h1 = hit(s.dmg), h3 = hit(s.dmg * 3);
      go(i + 1, h1[0], h1[1], pr * p * (1 - c), h1[2], h1[3], h1[4]);
      go(i + 1, h3[0], h3[1], pr * p * c, h3[2], h3[3], h3[4]);
    })(0, aHp, dHp, 1, d.absorb | 0, a.absorb | 0, false);
    return r;
  }

  // Vùng đe dọa của o trong lượt sau: ô idx → [vũ khí, khoảng cách, độ cao ô đứng] đầu tiên tìm được (o đi tới một ô dừng rồi đánh).
  function threatOf(S, o, data, tilesOnly = false) {
    const R = Core.reachable(S, o, data), cover = new Map(), ws = usableWeapons(o);
    for (const i of R.stops) {
      const sx = i % S.w, sy = (i / S.w) | 0, sh = Core.heightAt(S, sx, sy);
      for (const w of ws) {
        const base = w.maxRange != null ? w.maxRange : w.minRange, hi = base + (w.highGround | 0);   // cung/nỏ đứng cao +1 tầm
        for (let y = Math.max(0, sy - hi); y <= Math.min(S.h - 1, sy + hi); y++)
          for (let x = Math.max(0, sx - hi); x <= Math.min(S.w - 1, sx + hi); x++) {
            const k = y * S.w + x;
            // Giữ phương án đầu tiên, bỏ qua ô đã phủ trước khi đọc cao độ.
            if (cover.has(k)) continue;
            const d = dist(sx, sy, x, y);
            if (d < w.minRange || d > hi) continue;
            const top = base + (w.highGround && sh > Core.heightAt(S, x, y) ? w.highGround : 0);
            if (d <= top) cover.set(k, tilesOnly ? true : [w, d, sh]);
          }
      }
    }
    return { o, cover };
  }

  // Lên kế hoạch cho một quân: trả về { uid, path, x, y, action, score, behavior, wake? }.
  //   path: [[x,y],...] từ ô hiện tại tới ô đứng (dài 1 = đứng yên).
  //   score: điểm nước đã chọn (không đánh = −tile × rủi ro ô đứng).
  //   action: null (chỉ đi / chờ) hoặc
  //     { type:'attack', target, x, y, weapon (id), slot (chỉ số trong túi), score, parts }
  //     { type:'skill',  target, x, y, skill, tx, ty, score, parts }    (tx,ty = ô mục tiêu kỹ năng; gồm cả kỹ năng hồi máu)
  //     { type:'item', target, x, y, item, tx, ty, score, parts }  (dùng vật phẩm — Thuốc / Nước gừng, tuần 9 mục 3, 37-items; Đuốc AI chưa dùng)
  //     { type:'open', x, y }  (mở rương ở ô x,y — Core.openChest)   { type:'escape' }  (rời map ở ô thoát — Core.escape)
  //   parts: { dealt, kill, taken, die, risk, guard?, heal? } để soi / chỉnh trọng số.
  //   wake: true khi quân 'cho_tam' bị đánh thức lượt này — bên chạy kế hoạch đặt u.awake = true (từ đó như Lao vào).
  // Hành vi chỉ lọc ô đứng / thêm điểm / đổi phương án không đánh; lõi chấm điểm dùng chung.
  // Đăng/Linh (Core.isLord, phe ta): rủi ro ô đứng ×lordTile, chết khi phản đòn ×lordDeath, không có nước đánh thì lùi về ô an toàn nhất.
  // Đồng đội được thưởng guard × xác suất hạ × sát thương kỳ vọng mà mục tiêu đó sẽ gây cho Đăng/Linh (hoặc người được Hộ vệ, ×protect).
  // opts.mov ghi đè tầm di chuyển như Core.reachable.
  function planTurn(S, u, data, opts) {
    opts = opts || {};
    const C = config(data), { W, minScore } = C;
    if (Core.isHeld && Core.isHeld(u)) return { uid: u.uid, path: [[u.x, u.y]], x: u.x, y: u.y, action: null, behavior: 'held', score: 0 };   // bị giữ (tuần 10 mục 2): không hành động
    if (Core.retreating && Core.retreating(S, u)) return { uid: u.uid, path: [[u.x, u.y]], x: u.x, y: u.y, action: null, behavior: 'lan_lui', score: 0 };   // lặn lùi (Ngư tinh, T13-5): không hành động
    let B = behaviorOf(u, C);
    const charm = Core.charmed(u);   // Mê hoặc (tuần 8): như Lao vào, đánh đồng đội gần nhất
    if (charm) B = behaviorOf({ ai: {} }, C);
    const isLord = o => o.side === 'ta' && Core.isLord(o);   // Đăng/Linh chỉ ở phe ta (mẫu 'dang' dựng làm địch trong test thì không tính)
    const lord = isLord(u) && !charm, wTile = W.tile * (lord ? W.lordTile : 1), wDeath = W.death * (lord ? W.lordDeath : 1);
    const mov = B.type === 'dung_yen' ? 0 : opts.mov;
    // Sương (tuần 8 mục 4): tầm nhìn của phe u lúc này (null = không sương, thấy hết).
    const grid = Core.fogOn && Core.fogOn(S) ? Core.visionGrid(S, u.side, data) : null;
    const known = o => !grid || Core.knownBy(S, u.side, o, data, grid);
    const ropts = mov !== undefined || grid ? Object.assign({}, mov !== undefined ? { mov } : {}, grid ? { blind: grid } : {}) : undefined;
    const R = Core.reachable(S, u, data, ropts);
    const plan = (x, y, action, extra) => Object.assign({ uid: u.uid, path: x === u.x && y === u.y ? [[u.x, u.y]] : Core.pathTo(R, x, y), x, y, action: action || null, behavior: B.type }, extra);
    let stops = R.stops.map(i => [i % S.w, (i / S.w) | 0]);
    // Thắp tháp (tuần 9 mục 2): đồng đội của người thắp (phe ta, không có thap) không đứng lên ô tháp chưa thắp — chừa chỗ cho Linh.
    if (u.side === 'ta' && !u.thap && Core.towersOpen && S.units.some(o => o.hp > 0 && o.side === 'ta' && o.thap)) {
      const open = Core.towersOpen(S), free = stops.filter(([x, y]) => !open.some(t => t.x === x && t.y === y));
      if (free.length) stops = free;
    }
    // Sóng dập lửa (Ngư tinh, T13-5): Lao vào nhưng ưu tiên ô cách tháp chưa sáng ≤ radius (tới được thì chỉ xét các ô đó); không thì tiến về đó.
    const dlTr = !Core.charmed(u) && Core.traitOf(u, 'dap_lua'), dlOpen = dlTr && Core.towersOpen ? Core.towersOpen(S) : [];
    const douseGoal = dlOpen.length ? ([x, y]) => dlOpen.some(t => dist(x, y, t.x, t.y) <= (dlTr.radius | 0)) : null;
    if (douseGoal) { const nearT = stops.filter(douseGoal); if (nearT.length) stops = nearT; }
    if (!Core.canAct(u)) return plan(u.x, u.y, null, { score: 0, asleep: true });   // Ngủ: mất lượt (36-play không gọi tới đây; phòng khi bên khác gọi)

    if (S.flute && B.type === 'canh_gac' && !charm && !u.awake && u.hp >= u.stats.hp && !alerted(S, u, B, data))
      return investigate(S, u, R, plan);

    // Nói chuyện (tuần 9, chiêu mộ bằng hội thoại): quân ta tới được ô kề quân NPC chiêu mộ được thì đứng ô an toàn nhất trong đó và nói chuyện.
    if (u.side === 'ta' && !charm && S.recruit) {
      const p = talker(S, u, data, R, stops, plan);
      if (p) return p;
    }
    if ((B.type === 'dao_tac' || B.type === 'mo_ruong') && !charm) {
      const p = thief(S, u, data, R, stops, plan, B.type === 'mo_ruong');
      if (p) return p;
      B = behaviorOf({ tpl: u.tpl, ai: { type: B.then || 'lao_vao' } }, C);
      if (B.type === 'dao_tac' || B.type === 'mo_ruong') B = behaviorOf({ ai: {} }, C);
    }

    const held = o => !!(Core.isHeld && Core.isHeld(o));   // quân bị giữ (tuần 10 mục 2): không nhắm, không đe dọa
    let foes = S.units.filter(o => o.hp > 0 && o !== u && (charm ? o.side === u.side : hostile(u, o)) && !Core.isHidden(S, o) && !held(o) && known(o));   // ẩn nước: không nhắm (tuần 8 mục 3); sương: chỉ quân thấy (mục 4)
    if (charm && foes.length) { const m = Math.min(...foes.map(o => dist(u.x, u.y, o.x, o.y))); foes = foes.filter(o => dist(u.x, u.y, o.x, o.y) === m); }   // đồng đội gần nhất
    // Quân đang Ngủ mất lượt kế (trạng thái chỉ trừ ở cuối lượt phe nó) → không đe dọa ô đứng. Quân bị Mê hoặc không tính rủi ro.
    const threats = charm ? [] : S.units.filter(o => o.hp > 0 && o !== u && hostile(o, u) && !held(o) && !(Core.retreating && Core.retreating(S, o)) && Core.canAct(o) && usableWeapons(o).length && known(o)).map(o => threatOf(S, o, data));
    const wpns = usableWeapons(u);
    const skills = charm || (S.rules && S.rules.noSkills) ? [] : (u.skills || []).filter(id => Core.canAfford(u, id, data));   // luật chương noSkills (Ch.1)
    const dmgSkills = skills.filter(id => data.skills.skills[id].effects.some(e => e.type === 'damage'));
    const healSkills = skills.filter(id => data.skills.skills[id].effects.some(e => e.type === 'heal'));
    const allies = charm ? [] : S.units.filter(o => o.hp > 0 && o !== u && o.side === u.side && !held(o));
    const noStatus = !!(S.rules && S.rules.noStatus);
    // Kỹ năng hỗ trợ (tuần 8 mục 2): đẩy / khiên / buff / debuff / trạng thái / hành động thêm. Soi (chỉ light) chưa có giá trị khi chưa có sương.
    const SUP = ['push', 'status', 'shield', 'buff', 'debuff', 'refresh', 'light', 'flood', 'wall'];   // + Dựng Vách (tuần 10 mục 1)   // + Triều (tuần 9 mục 4)   // light (Soi): chỉ có giá trị khi soi lộ quân địch đang ẩn (tuần 8 mục 3)
    const supSkills = skills.filter(id => !dmgSkills.includes(id) && !healSkills.includes(id) && data.skills.skills[id].effects.some(e => SUP.includes(e.type)));

    // Người được Hộ vệ: follow = uid (số) hoặc id mẫu; lấy quân cùng phe còn sống gặp trước. Không có thì như Lao vào.
    let ward = null;
    if (B.type === 'ho_ve') {
      ward = allies.find(o => typeof B.follow === 'number' ? o.uid === B.follow : o.tpl === B.follow) || null;
      if (!ward) B = behaviorOf({ ai: {} }, C);
    }
    const near = (o, r) => ([x, y]) => dist(x, y, o.x, o.y) <= r;
    let allowed = B.type === 'giu_vi_tri' ? ([x, y]) => dist(x, y, u.home[0], u.home[1]) <= B.radius
      : ward ? near(ward, B.radius) : () => true;
    let pin = null, march = null;   // chặn miếu (tuần 10 mục 2) — tính sau tileRisk, trước khi chấm điểm
    // Đuổi đạo tặc (tuần 10 mục 2, phe ta mức cơ bản): đánh quân hành vi dao_tac được thưởng thief × (xác suất hạ + 0,3) (×2 khi nó đang mang đồ);
    //   không có nước đánh mà đạo tặc đã biết ở trong 2 × Di chuyển → tiến về ô kề nó.
    const thiefBonus = (tg, kill) => u.side === 'ta' && tg && tg.ai && tg.ai.type === 'dao_tac' ? (W.thief || 0) * (kill + .3) * (tg.loot && tg.loot.length ? 2 : 1) : 0;

    // Rủi ro ô đứng (x,y): tổng sát thương kỳ vọng các địch đe dọa gây ra (không tính phản đòn của u),
    // tối đa = HP còn lại sau trận (cap) — không mất quá số HP đang có. Mục tiêu tg nhân thêm (1 − xác suất bị hạ).
    const riskCache = new Map();
    function hurtRaw(t, v, x, y) {   // không dùng cache (AI kỹ năng hỗ trợ: thử mục tiêu ở ô khác / có chỉ số tạm)
      const c = t.cover.get(y * S.w + x); if (!c) return 0;
      const fc = withWeapon(t.o, c[0], () => Core.forecast(t.o, v, { distance: c[1], defTerrain: Core.terrainOf(S, x, y, data), atkH: c[2], defH: Core.heightAt(S, x, y), noCounter: true }));
      return expect(fc, t.o.hp, v.hp, floorOf(t.o), floorOf(v)).dealt;
    }
    function hurt(t, v, x, y) {   // sát thương kỳ vọng t.o gây cho v nếu v đứng ở (x,y) lượt sau (0 nếu ngoài tầm)
      const k = (t.key || t.o.uid) + ':' + v.uid + ':' + (y * S.w + x);
      if (riskCache.has(k)) return riskCache.get(k);
      const r = hurtRaw(t, v, x, y);
      riskCache.set(k, r); return r;
    }
    // Mép nước (tuần 8 mục 3): quân kéo nước với tới ô (x,y) lượt sau và kéo được u từ đó → + pull (nhân xác suất quân kéo còn sống nếu nó là mục tiêu).
    const pullers = u.moveType === 'bay' ? [] : threats.filter(t => Core.traitOf(t.o, 'keo_nuoc')), edgeCache = new Map();
    const edge = (x, y) => { const k = y * S.w + x; if (!edgeCache.has(k)) edgeCache.set(k, !!withPos(u, x, y, () => Core.pullPreview(S, null, u, data, null))); return edgeCache.get(k); };
    const pullRisk = (x, y, tg, pKill) => { if (!pullers.length || !edge(x, y)) return 0; const on = pullers.filter(t => t.cover.has(y * S.w + x)); return on.length ? W.pull * (on.every(t => t.o === tg) ? 1 - pKill : 1) : 0; };
    // Rễ Mộc tinh (tuần 10 mục 1, 35-moc): ô rễ / ô rễ sẽ mọc ở lần lan kế → + root (quân bị rễ quấn được: thù địch với chủ rễ, không bay,
    //   chưa miễn quấn — vừa bị quấn ở lần lan trước thì lần lan kế bỏ qua). Rễ héo / không có chủ rễ thì 0.
    const owners = Core.rootOwners ? Core.rootOwners(S).filter(o => hostile(o, u)) : [];
    const rootSet = owners.length && u.moveType !== 'bay' && u.rootT !== S.turn - 1 ? new Set([...(S.roots || []), ...Core.rootPlan(S, data)].map(r => r[1] * S.w + r[0])) : null;
    const rootRisk = (x, y) => rootSet && rootSet.has(y * S.w + x) ? W.root || 0 : 0;
    // Thủy triều (tuần 10 mục 3a, 35-trieu): ô sẽ ngập ở đầu lượt ta kế → + tide (ngập sâu: bị đẩy + Ướt) / tide × 0,3 (ngập nông: Ướt).
    //   Quân bay / Thủy / đi nước không sợ.
    const tideSafe = !S.tide || u.moveType === 'bay' || u.moveType === 'thuy' || (u.tags || []).includes('Thuy');
    const tideRisk = (x, y) => { if (tideSafe) return 0; const nx = Core.tideNext(S, x, y); return nx === 'sau' ? W.tide || 0 : nx === 'nong' ? (W.tide || 0) * .3 : 0; };
    const tileRisk = (x, y, tg, pKill, cap) => Math.min(cap != null ? cap : u.hp, threats.reduce((s, t) => s + hurt(t, u, x, y) * (t.o === tg ? 1 - pKill : 1), 0)) + pullRisk(x, y, tg, pKill) + rootRisk(x, y) + tideRisk(x, y);
    // Đồng đội cần che: Đăng/Linh (×lordTile) và người được Hộ vệ (×protect). guardOf(tg) = sát thương kỳ vọng tg sẽ gây cho họ.
    const wards = allies.filter(o => isLord(o) || o === ward).map(o => [o, (isLord(o) ? W.lordTile : 1) * (o === ward ? B.protect : 1)]);
    const guardOf = tg => { const t = threats.find(q => q.o === tg); return t ? wards.reduce((s, [o, m]) => s + m * Math.min(o.hp, hurt(t, o, o.x, o.y)), 0) : 0; };

    // ----- Giá trị kỹ năng hỗ trợ (tuần 8 mục 2). u đang đứng thử ở (x,y) (withPos). -----
    const ours = () => S.units.filter(o => o.hp > 0 && !hostile(u, o) && o.side === u.side);
    const posOf = v => [v.x, v.y];   // u đã được đặt tạm ở ô đứng thử
    const mult = v => isLord(v) ? W.lordTile : 1;
    // Mức đe dọa của địch o lên phe u ở lượt sau: max qua quân ta v của sát thương kỳ vọng × (Đăng/Linh ×lordTile). t = vùng đe dọa của o.
    const danger = (t, raw) => ours().reduce((m, v) => { const [vx, vy] = posOf(v); return Math.max(m, mult(v) * Math.min(v.hp, (raw ? hurtRaw : hurt)(t, v, vx, vy))); }, 0);
    const threatCache = new Map();
    const threatAt = (o, x, y) => { const k = o.uid + '@' + x + ',' + y; if (!threatCache.has(k)) { const q = withPos(o, x, y, () => threatOf(S, o, data)); q.key = k; threatCache.set(k, q); } return threatCache.get(k); };
    const incoming = (v, x, y) => Math.min(v.hp, threats.reduce((s, t) => s + hurt(t, v, x, y), 0));   // sát thương kỳ vọng v nhận lượt sau ở (x,y)
    const stAmt = (v, id) => { const q = Core.getStatus(v, id); return q ? q.amount | 0 : 0; };
    const extraCache = new Map();
    function supportValue(id, tg, x, y, at) {   // at = ô mục tiêu { x, y } (kỹ năng nhắm ô: tg = undefined)
      const k = data.skills.skills[id], ST = (data.status && data.status.statuses) || {};
      let val = 0;
      for (const e of k.effects) {
        if (e.type === 'push') {
          const pv = Core.pushPreview(S, u, tg, e, data);
          val += W.damage * pv.bump;
          if (pv.moved && Core.canAct(tg)) val += W.push * (danger(threatAt(tg, tg.x, tg.y)) - danger(threatAt(tg, pv.to[0], pv.to[1])));
          if (pv.wet && !noStatus && Core.hasStatus(tg, 'bong')) val -= W.dot * ((ST.bong || {}).dot | 0) * (Core.getStatus(tg, 'bong').turns | 0);   // Ướt dập Bỏng của địch
          else if (pv.wet && !noStatus && !Core.hasStatus(tg, 'uot')) val += W.flood * .5;   // Cuốn kéo xuống nước: Ướt → dễ trúng sét (tuần 9 mục 4)
        } else if (e.type === 'status' && e.id === 'choang') {
          const vs = e.if && e.if.vs; if (vs && !vs.some(g => (tg.tags || []).includes(g))) continue;
          if (noStatus || Core.hasStatus(tg, e.id)) continue;
          // Choáng: đồng đội chưa đi đánh nó không bị phản đòn → cộng phản đòn tránh được (tối đa 2 người, đánh kề) + stun (×0,3 khi không còn ai).
          const pend = allies.filter(o => !o.done && usableWeapons(o).length).slice(0, 2);
          val += W.stun * (pend.length ? 1 : .3);
          for (const a of pend) { const fc = Core.forecast(tg, a, { distance: 1, noCounter: true }); if (fc.attacker.canAttack) val += W.counter * expect(fc, tg.hp, a.hp).dealt * mult(a); }
        } else if (e.type === 'shield') {
          const gain = Math.max(0, (e.amount | 0) - stAmt(tg, 'khien')), [vx, vy] = posOf(tg);
          val += W.shield * mult(tg) * Math.min(gain, incoming(tg, vx, vy));
        } else if (e.type === 'debuff' && e.stat === 'hit') {
          const t = threats.find(q => q.o === tg); if (!t) continue;
          const before = danger(t), cur = stAmt(tg, 'tru_trung');
          if (Math.abs(e.amount) <= Math.abs(cur)) continue;
          (tg.statuses = tg.statuses || []).push({ id: '_thu', stat: 'hit', amount: e.amount - cur, turns: 1 });
          try { val += W.debuff * Math.max(0, before - danger(t, true)); } finally { tg.statuses.pop(); if (!tg.statuses.length) delete tg.statuses; }
        } else if (e.type === 'status' && e.chance != null && ST[e.id] && ST[e.id].charm) {
          const t = threats.find(q => q.o === tg);
          if (t && !noStatus && !Core.hasStatus(tg, e.id)) val += W.charm * (e.chance / 100) * danger(t);   // bị mê: lượt sau đánh đồng đội thay vì ta
        } else if (e.type === 'buff' && e.radius) {
          for (const a of ours()) {
            if (Math.abs(a.x - x) + Math.abs(a.y - y) > e.radius) continue;
            const w = a.weapon, key = w ? (w.atkStat || (w.magic ? 'mag' : 'str')) : null; if (key !== e.stat) continue;
            val += W.buff * Math.max(0, (e.amount | 0) - stAmt(a, 'cong_suc')) * (a.done ? .5 : 1.5);   // còn đi được: ~1 đòn chủ động + phản đòn
          }
        } else if (e.type === 'light') {   // Soi: lộ quân địch đang ẩn nước trong bán kính (tuần 8 mục 3) + xua sương: ô chưa thấy (mục 4)
          val += W.reveal * S.units.filter(o => hostile(u, o) && Core.isHidden(S, o) && known(o) && dist(o.x, o.y, at.x, at.y) <= (e.radius | 0)).length;
          if (grid) { let n = 0; const r = e.radius | 0; for (let yy = at.y - r; yy <= at.y + r; yy++) for (let xx = at.x - r; xx <= at.x + r; xx++) if (Core.inside(S, xx, yy) && dist(xx, yy, at.x, at.y) <= r && !grid[yy * S.w + xx]) n++; val += W.scout * n; }
        } else if (e.type === 'status' && ST[e.id] && ST[e.id].cures) {   // Tịnh Tâm (tuần 9): giải Ngủ / Mê hoặc (1 mỗi cái) / Trói (½) của đồng minh
          for (const c of ST[e.id].cures) if (Core.hasStatus(tg, c)) val += W.cure * (ST[c] && ST[c].noMove && !ST[c].noAct ? .5 : 1) * mult(tg);
        } else if (e.type === 'flood') {   // Triều (tuần 9 mục 4): quân địch đứng ô bị ngập → Ướt (dễ trúng sét) + đi chậm
          const o = Core.unitAt(S, at.x, at.y);
          if (o && hostile(u, o) && known(o) && !noStatus && o.moveType !== 'bay' && !(o.tags || []).includes('Thuy') && !Core.hasStatus(o, 'uot')) val += W.flood;
        } else if (e.type === 'buff' && !e.radius && e.stat === 'def') {   // Thạch Giáp (tuần 10 mục 1): Thủ cộng thêm chặn bớt sát thương kỳ vọng mục tiêu sẽ nhận
          const gain = Math.max(0, (e.amount | 0) - stAmt(tg, 'cong_thu')), [vx, vy] = posOf(tg);
          if (gain) val += (W.armor || 1) * mult(tg) * Math.min(gain * 1.5, incoming(tg, vx, vy));
        } else if (e.type === 'wall' && !e.at && at && owners.length) {   // Dựng Vách chặn rễ sắp mọc gần đồng đội / đè rễ
          const next = Core.rootPlan(S, data).some(r => r[0] === at.x && r[1] === at.y), near2 = ours().some(o => dist(o.x, o.y, at.x, at.y) <= 2);
          if (near2) val += (W.wall || 0) * ((next ? 1 : 0) + (Core.rootAt(S, at.x, at.y) ? .7 : 0));
        } else if (e.type === 'refresh') {
          if (!extraCache.has(tg.uid)) { const p = planTurn(S, tg, data); extraCache.set(tg.uid, p.action ? Math.max(0, p.score) : 0); }
          val += W.extra * extraCache.get(tg.uid);
        }
      }
      return val;
    }

    // Cơ chế quái (tuần 8 mục 3): kéo nước (u là Ma da), hạ quân tiếp sức, gây Ngủ (u có gay_trang_thai Ngủ). wpn = đánh bằng vũ khí (không phải kỹ năng).
    const sleepTr = (u.traits || []).find(t => t.type === 'gay_trang_thai' && (s => s.noAct || s.charm)((data.status && data.status.statuses[t.status]) || {}));   // Ngủ (Ma đè) / Mê hoặc (Hồ tinh, tuần 9 mục 4)
    function monster(e, tg, x, y, wpn) {
      let v = 0;
      if (wpn && Core.traitOf(u, 'keo_nuoc') && Core.pullPreview(S, u, tg, data, [x, y])) v += W.keo * e.touch;
      const sup = Core.traitOf(tg, 'tiep_suc');
      if (sup && S.units.some(o => o.hp > 0 && o.side === tg.side && o.tpl === sup.to)) v += W.tiepSuc * e.kill * Object.values(sup.stats).reduce((a, b) => a + Math.abs(b), 0);
      if (wpn && sleepTr && !noStatus && Core.canAct(tg) && !Core.hasStatus(tg, sleepTr.status)) v += W.sleep * e.touch * (sleepTr.chance != null ? sleepTr.chance / 100 : 1);
      return v;
    }
    // Miêu quỷ (tuần 10 mục 1): + goiXac × số xác trên đường tới ô đứng (Core.wakeCorpses gọi dậy đúng các xác đó).
    const caller = !charm && Core.traitOf(u, 'goi_xac') && Core.corpsesOf && Core.corpsesOf(S).length && (u.called | 0) < (Core.traitOf(u, 'goi_xac').max || 99);
    const goiCache = new Map();
    const goi = (x, y) => { if (!caller || (x === u.x && y === u.y)) return 0; const k = y * S.w + x; if (!goiCache.has(k)) goiCache.set(k, (W.goiXac || 0) * Core.corpsesOnPath(S, Core.pathTo(R, x, y))); return goiCache.get(k); };
    // Chặn sóng (T13-5, phe ta): đánh quân dap_lua (Ngư tinh) không lặn, cách tháp chưa sáng ≤ radius + 2 → + chanSong × xác suất trúng.
    const openT = u.side === 'ta' && Core.towersOpen ? Core.towersOpen(S) : [];
    const chanSong = (tg, e) => { const tr = openT.length && Core.traitOf(tg, 'dap_lua'); return tr && !Core.retreating(S, tg) && openT.some(t => dist(tg.x, tg.y, t.x, t.y) <= (tr.radius | 0) + 2) ? (W.chanSong || 0) * e.touch : 0; };
    function score(fc, tg, x, y, extra, wpn) {
      const e = expect(fc, u.hp, tg.hp, floorOf(u), floorOf(tg)), risk = tileRisk(x, y, tg, e.kill, Math.max(0, u.hp - e.taken)) * (1 - e.die);
      const guard = wards.length ? guardOf(tg) * e.kill : 0;
      const wake = Core.canAct(tg) ? 0 : e.touch;   // đánh quân đang Ngủ mà không hạ được → nó tỉnh, lượt sau đánh lại
      const mon = charm ? 0 : monster(e, tg, x, y, wpn) + (Core.channelOf && Core.channelOf(S, tg) ? W.ngatThap * e.touch : 0) + goi(x, y) + chanSong(tg, e);   // ngắt người đang thắp tháp (tuần 9 mục 2) · gọi xác (tuần 10 mục 1)
      const parts = { dealt: e.dealt, kill: e.kill, taken: e.taken, die: e.die, risk, guard, wake, touch: e.touch, monster: mon };
      return { score: W.damage * e.dealt + W.kill * e.kill - W.counter * e.taken - wDeath * e.die - wTile * risk + W.guard * guard - W.wake * wake + mon - (extra || 0), parts };
    }

    // Thắp tháp (tuần 9 mục 2): quân ta thắp được (Linh) đang thắp dở → Thắp tiếp tại chỗ; tới được ô tháp chưa thắp mà rủi ro ô đứng
    // (sát thương kỳ vọng lượt địch, đã kẹp ≤ HP) còn dưới HP hiện có → tới và Thắp trước mọi việc khác. Không thì Tới đích / lùi như thường (goalZone).
    // Tuần 9 mục 4 (Ch.5): còn tháp chưa thắp thì người thắp GIỮ MÌNH — chỉ đánh / dùng kỹ năng từ ô không bị đe dọa (rủi ro ô đứng 0).
    //   Đăng (lord không thắp) chỉ đánh từ ô có rủi ro dưới nửa HP hiện có — hộ tống thay vì xông lên (AI vs AI Ch.5: Đăng ngã 27/100 khi chưa có luật này).
    const escort = u.side === 'ta' && !charm && Core.towersOpen && Core.towersOpen(S).length > 0 && S.goal && S.goal.win.some(c => c.type === 'light');
    const keeper = escort && !!u.thap;
    // Tuần 10 mục 0 (sương): Đăng/Linh không biết quân ẩn trong sương → rủi ro ô đứng tính thiếu. GIỮ ĐỘI HÌNH: chỉ dừng ở ô cách
    //   một đồng đội không phải Đăng/Linh ≤ cohesion ô (vị trí hiện tại của đồng đội), và chỉ đánh từ ô rủi ro < ½ HP như hộ tống tháp.
    //   Chương thắp tháp (escort) không áp — đã có luật hộ tống riêng (áp vào Ch.5 thì Linh ngã 19 → 45/100). Không còn đồng đội nào thì không áp. (Bot Ch.4 seed 42: Đăng bị đèn giả hút lên (3,4) một mình, ngã lượt 2.)
    //   Thêm: không dừng ở ô mà các địch đã biết với tới, nếu CÙNG TRÚNG hết (không chí mạng, kể cả đánh đôi), đủ hạ Đăng/Linh (rủi ro kỳ vọng
    //   che mất ca xấu: bot Ch.4 seed 2, Đăng 14 HP đứng ô rủi ro kỳ vọng 4,1 → chỉ huy 12 + cung 6 = ngã).
    const pack = grid && lord && !escort ? allies.filter(o => !isLord(o)) : [];
    const worstCache = new Map();
    const worst = (x, y) => { const k = y * S.w + x; if (worstCache.has(k)) return worstCache.get(k);
      let s = 0; for (const t of threats) { const c = t.cover.get(k); if (!c) continue;
        const fc = withWeapon(t.o, c[0], () => Core.forecast(t.o, u, { distance: c[1], defTerrain: Core.terrainOf(S, x, y, data), atkH: c[2], defH: Core.heightAt(S, x, y), noCounter: true }));
        if (fc.attacker.canAttack && fc.attacker.trueHit > 0) s += fc.attacker.dmg * (fc.attacker.doubles ? 2 : 1); }
      worstCache.set(k, s); return s; };
    //   Ngoại lệ: ô LÙI (xa mọi địch đã biết hơn ô đang đứng, không lại gần nguồn sáng hút nào) mà ca xấu = 0 → Đăng/Linh máu thấp rút được về sau.
    const knownFoes = pack.length ? S.units.filter(o => o.hp > 0 && hostile(u, o) && known(o)) : [], lures = pack.length ? Core.attractors(S, u.side) : [];
    const nearFoe = (x, y) => Math.min(...knownFoes.map(o => dist(x, y, o.x, o.y)));
    const retreat = (x, y) => knownFoes.length > 0 && nearFoe(x, y) > nearFoe(u.x, u.y) && worst(x, y) === 0 && lures.every(([lx, ly]) => dist(x, y, lx, ly) >= dist(u.x, u.y, lx, ly));
    //   Sửa đứng chờ Ch.8 (06/12): Sư Không (chua_tri) luôn đi theo đồng minh gần nhất trong 2 ô → nếu chỉ còn quân bám theo như vậy làm "đồng đội" thì Đăng/Linh
    //   bám Sư Không còn Sư Không bám Đăng/Linh: cả ba đứng im tới hết trận (hòa). Khi không còn ai tự đi (leaders rỗng) thì bỏ yêu cầu ≤ cohesion ô, GIỮ luật ca xấu.
    const leaders = pack.filter(o => behaviorOf(o, C).type !== 'chua_tri');
    const cohesive = ([x, y]) => !pack.length || (x === u.x && y === u.y) || ((!leaders.length || pack.some(o => dist(x, y, o.x, o.y) <= (W.cohesion || 2))) && worst(x, y) < u.hp) || retreat(x, y);
    if (pack.length) stops = stops.filter(cohesive);
    const lordCap = (escort && !u.thap && isLord(u)) || pack.length ? u.hp / 2 : Infinity;
    if (keeper) {
      const p = lighter(S, u, R, stops, plan, (x, y) => tileRisk(x, y, null, 0) < u.hp * .6);   // tuần 9 mục 4: rủi ro < 60% HP (trước: < HP) — Ch.5 Linh ngã 25/100
      if (p) return p;
    }
    // Chặn miếu (tuần 10 mục 2, AI phe ta mức cơ bản — việc mở GDD 12): các đợt viện binh địch còn sắp tới có block (ô miếu) mà chưa quân ta nào đứng
    //   = cổng mở. (1) u đang đứng ô block của một đợt và là người duy nhất chặn đợt đó → GIỮ Ô (chỉ đánh / kỹ năng từ ô đó, không đi).
    //   (2) Tới được ô block của cổng mở lượt này, rủi ro ô đứng < HP → tới đứng (đánh được từ đó thì đánh). (3) Không tới được: quân gần cổng mở nhất
    //   (khoảng cách ô, trong số quân ta không phải Đăng/Linh chưa giữ cổng nào) tiến dần về đó. Đăng/Linh, quân bị Mê hoặc không chặn.
    if (u.side === 'ta' && !charm && !lord && S.reinforce && Core.reinforcePending) {
      const waves = S.reinforce.filter(w => (w.side || 'dich') === 'dich' && w.block && w.block.length && Core.reinforcePending({ reinforce: [w], turn: S.turn }, 'dich'));
      const onB = (o, w) => w.block.some(([x, y]) => o.x === x && o.y === y);
      const mates = S.units.filter(o => o.hp > 0 && o.side === 'ta' && !held(o));
      const mine = waves.find(w => onB(u, w) && !mates.some(o => o !== u && onB(o, w)));
      if (mine) pin = [u.x, u.y];
      else {
        const open = waves.filter(w => !mates.some(o => onB(o, w)));
        const free = open.flatMap(w => w.block).filter(([x, y]) => stops.some(p => p[0] === x && p[1] === y) && tileRisk(x, y, null, 0) < u.hp);
        if (free.length) pin = free.reduce((b, p) => R.cost.get(p[1] * S.w + p[0]) < R.cost.get(b[1] * S.w + b[0]) ? p : b);
        else if (open.length) {
          const gd = (o, w) => Math.min(...w.block.map(([x, y]) => dist(o.x, o.y, x, y)));
          const idle = mates.filter(o => !isLord(o) && !waves.some(w => onB(o, w)) && !Core.charmed(o));
          const w = open.find(w => idle.every(o => o === u || gd(o, w) > gd(u, w) || (gd(o, w) === gd(u, w) && o.uid > u.uid)));
          if (w) march = w.block;
        }
      }
      if (pin) { const P0 = pin; allowed = p => p[0] === P0[0] && p[1] === P0[1]; }
    }
    let best = null, canHit = false;
    const consider = o => { if (o.type !== 'item' && o.type !== 'cut' && (o.type !== 'skill' || (o.parts.heal == null && o.parts.support == null))) canHit = true; if (!best || o.score > best.score) best = o; };
    // Vật phẩm (tuần 9 mục 3): Thuốc (heal) / Nước gừng (cure) trong túi u.items; mỗi loại một lần. Không dùng khi bị Mê hoặc.
    const ITEM_ST = (data.status && data.status.statuses) || {};
    const useItems = charm || !Core.itemTargets ? [] : (u.items || []).filter((id, i, L) => L.indexOf(id) === i && Core.itemDef(id, data) && Core.itemDef(id, data).target === 'ally');
    for (const [x, y] of stops) {
      if (!allowed([x, y]) || (keeper && tileRisk(x, y, null, 0) > 0) || (lordCap < Infinity && tileRisk(x, y, null, 0) >= lordCap)) continue;
      // Sương (tuần 10 mục 2): chỉ nhắm quân THẤY ĐƯỢC TỪ Ô ĐỨNG — tầm nhìn tính lại với u đứng ở (x, y) (đèn lồng đi theo); ô cũ của u không còn soi.
      //   Trước đây dùng lưới lúc lập kế hoạch → trong bóng tối (Ch.7, tầm nhìn 1) AI nhắm quân chỉ thấy từ ô cũ, người chơi / Play không nhắm được (bot kẹt).
      //   Chỉ nhắm quân ĐÃ BIẾT lúc lập kế hoạch VÀ thấy từ ô đứng (AND hai lưới) — không "nhìn trước" quân chỉ lộ ra khi tới ô mới (tuần 10 mục 0 vẫn đúng).
      const gs = grid ? withPos(u, x, y, () => Core.visionGrid(S, u.side, data)).map((v, i) => v & grid[i]) : null;
      const tT = Core.terrainOf(S, x, y, data), tH = Core.heightAt(S, x, y);
      for (const tg of foes) {
        if (gs && !gs[tg.y * S.w + tg.x]) continue;
        const d = dist(x, y, tg.x, tg.y), gT = Core.terrainOf(S, tg.x, tg.y, data), gH = Core.heightAt(S, tg.x, tg.y);
        wpns.forEach(w => {
          const fc = withWeapon(u, w, () => Core.forecast(u, tg, { distance: d, atkTerrain: tT, defTerrain: gT, atkH: tH, defH: gH }));
          if (!fc.attacker.canAttack) return;
          // Đăng/Linh trong sương (tuần 10 mục 0): phản đòn tối đa + ca xấu của ô đứng đủ hạ thì không đánh từ ô này.
          if (pack.length && worst(x, y) + (fc.defender.canCounter ? fc.defender.dmg * (fc.defender.doubles ? 2 : 1) : 0) >= u.hp) return;
          const s = score(fc, tg, x, y, 0, true);
          consider({ type: 'attack', target: tg.uid, x, y, weapon: w.id, slot: u.inventory ? u.inventory.indexOf(w) : -1, score: s.score + thiefBonus(tg, s.parts.kill), parts: s.parts });
        });
      }
      // Kỹ năng: đặt tạm u ở (x,y) để skillTargets / skillForecast tính từ ô đó. Hiệu ứng khác làm thật ở tuần 8.
      for (const id of dmgSkills) withPos(u, x, y, () => {
        const cost = data.skills.skills[id].cost;
        for (const t of Core.skillTargets(S, u, id, data, { grid: gs })) {
          const fc = Core.skillForecast(S, u, id, t.x, t.y, data).damage;
          if (!fc || !fc.attacker.canAttack) continue;
          const s = score(fc, t.unit, x, y, W.skillCost * cost);
          // Bỏng khi trúng mà còn sống (tuần 8 mục 2): dot × xác suất × HP Bỏng lấy được (3 lượt × dot, không hạ gục). noStatus / đang Ướt thì 0.
          const bs = data.skills.skills[id].effects.find(f => f.type === 'status' && data.status && (data.status.statuses[f.id] || {}).dot);
          if (bs && !noStatus && !(data.status.statuses[bs.id].blockedBy || []).some(b => Core.hasStatus(t.unit, b))) {
            const d = data.status.statuses[bs.id]; s.score += W.dot * s.parts.touch * Math.min(d.dot * (bs.turns || d.turns), Math.max(0, t.unit.hp - 1));
          }
          // Sét Ướt (tuần 9 mục 4): + chain × sát thương kỳ vọng từng đòn lan × xác suất đòn chính trúng (hạ được thì + kill).
          const sf = data.skills.skills[id].effects.some(e => e.type === 'chain') ? Core.skillForecast(S, u, id, t.x, t.y, data) : {};
          for (const c of sf.chain || []) { const o = S.units.find(v => v.uid === c.uid); if (!o || !c.fc.attacker.canAttack) continue; const ex = expect(c.fc, u.hp, o.hp); s.score += s.parts.touch * (W.chain * ex.dealt + W.kill * ex.kill); }
          consider({ type: 'skill', target: t.unit.uid, x, y, skill: id, tx: t.x, ty: t.y, score: s.score + thiefBonus(t.unit, s.parts.kill), parts: s.parts });
        }
      });
      // Hồi máu: heal × HP hồi thực × (1 + low × tỷ lệ máu đã mất) − rủi ro ô đứng − chi phí. Đăng/Linh ×lordTile.
      for (const id of healSkills) withPos(u, x, y, () => {
        const cost = data.skills.skills[id].cost;
        for (const t of Core.skillTargets(S, u, id, data, { grid })) {
          const amt = Core.healAmount(u, id, t.unit, data), o = t.unit;
          // Sương Mát (tuần 9 mục 4): Ướt dập Bỏng → + cure × 0,3 khi đồng minh đang Bỏng.
          const douse = !noStatus && Core.hasStatus(o, 'bong') && data.skills.skills[id].effects.some(e => e.type === 'status' && e.id === 'uot') ? W.cure * .3 * (isLord(o) ? W.lordTile : 1) : 0;
          if (amt <= 0 && !douse) continue;
          const risk = tileRisk(x, y, null, 0);
          const val = W.heal * amt * (1 + W.low * (1 - o.hp / o.stats.hp)) * (isLord(o) ? W.lordTile : 1) + douse;
          consider({ type: 'skill', target: o.uid, x, y, skill: id, tx: t.x, ty: t.y, score: val - wTile * risk - W.skillCost * cost,
            parts: { heal: amt, risk, dealt: 0, kill: 0, taken: 0, die: 0 } });
        }
      });
      // Vật phẩm (tuần 9 mục 3): Thuốc = heal × HP hồi × (1 + low × tỷ lệ máu đã mất) (Đăng/Linh ×lordTile) · Nước gừng = cure × trạng thái giải được
      //   (Ngủ / Mê hoặc / Trói như Tịnh Tâm; còn lại ×0,3) — trừ tile × rủi ro ô đứng + item (món dùng 1 lần, không phí vào vết xước).
      for (const id of useItems) withPos(u, x, y, () => {
        for (const t of Core.itemTargets(S, u, id, data)) {
          const f = Core.itemForecast(S, u, id, t.x, t.y, data), o = t.unit, risk = tileRisk(x, y, null, 0);
          let val = 0;
          if (f.heal) val += W.heal * f.heal * (1 + W.low * (1 - o.hp / o.stats.hp)) * mult(o);
          for (const c of f.cure || []) val += W.cure * (ITEM_ST[c] && (ITEM_ST[c].noAct || ITEM_ST[c].charm) ? 1 : ITEM_ST[c] && ITEM_ST[c].noMove ? .5 : .3) * mult(o);
          if (!(val > 0)) continue;
          consider({ type: 'item', target: o.uid, x, y, item: id, tx: t.x, ty: t.y, score: val - wTile * risk - (W.item | 0),
            parts: { heal: f.heal || 0, cure: (f.cure || []).length, risk, dealt: 0, kill: 0, taken: 0, die: 0 } });
        }
      });
      // Kỹ năng hỗ trợ (tuần 8 mục 2): chấm theo kết quả thật (pushPreview, chỉ số tạm đặt thử, planTurn của người được hát) − rủi ro ô đứng − chi phí.
      for (const id of supSkills) withPos(u, x, y, () => {
        const cost = data.skills.skills[id].cost;
        for (const t of Core.skillTargets(S, u, id, data, { grid: gs })) {
          const val = supportValue(id, t.unit, x, y, t); if (!(val > 0)) continue;
          const risk = tileRisk(x, y, null, 0);
          consider({ type: 'skill', target: t.unit ? t.unit.uid : null, x, y, skill: id, tx: t.x, ty: t.y, score: val - wTile * risk - W.skillCost * cost,
            parts: { support: val, risk, dealt: 0, kill: 0, taken: 0, die: 0 } });
        }
      });
      // Chặt rễ (tuần 10 mục 1): cut × số ô rễ chặt được (×2 ô kề Đăng/Linh hay tháp chưa thắp, ×2 ô đang đứng) − tile × rủi ro ô đứng.
      if (owners.length && S.roots && !charm) {
        const cut = withPos(u, x, y, () => Core.cutTiles(S, u));
        if (cut.length) {
          const vip = S.units.filter(o => o.hp > 0 && o.side === u.side && isLord(o)).map(o => [o.x, o.y]).concat(Core.towersOpen ? Core.towersOpen(S).map(t => [t.x, t.y]) : []);
          const val = cut.reduce((a, [cx, cy]) => a + (W.cut || 0) * ((cx === x && cy === y ? 2 : 1) + (vip.some(([vx, vy]) => dist(vx, vy, cx, cy) <= 1) ? 1 : 0)), 0);
          const risk = tileRisk(x, y, null, 0) - rootRisk(x, y) * (cut.some(([cx, cy]) => cx === x && cy === y) ? 1 : 0);
          consider({ type: 'cut', x, y, score: val - wTile * risk, parts: { support: val, risk, dealt: 0, kill: 0, taken: 0, die: 0 } });
        }
      }
    }

    // Chỉ phản ứng khi vào tầm: còn ngủ (chưa awake, chưa bị thương) và chưa đánh được ai lượt này thì đứng yên.
    let wake = false;
    if (B.type === 'cho_tam' && !u.awake && u.hp >= u.stats.hp) {
      if (!canHit) return plan(u.x, u.y, null, { score: -wTile * tileRisk(u.x, u.y, null, 0) });
      wake = true;
    }

    // Lính canh: chỉ cụm quanh người thấy mới lao tới (không dùng tầm nhìn chung cả phe để thức). Thức rồi thì như Lao vào.
    if (B.type === 'canh_gac' && !charm && !u.awake && u.hp >= u.stats.hp) {
      if (!alerted(S, u, B, data)) return plan(u.x, u.y, null, { score: -wTile * tileRisk(u.x, u.y, null, 0) });
      wake = true;
    }

    // Phương án không đánh theo hành vi; cũng chịu rủi ro ô đứng → nước đánh được chọn khi hơn nó quá minScore.
    const risk0 = ([x, y]) => tileRisk(x, y, null, 0);
    const safest = list => list.reduce((b, p) => risk0(p) < risk0(b) ? p : b);           // hòa: giữ ô gặp trước
    const here = [u.x, u.y], withHere = list => [here, ...list.filter(p => p[0] !== u.x || p[1] !== u.y)];
    // Tới được ngay ô thỏa goal thì đứng ô an toàn nhất trong số đó (ưu tiên ô hiện tại khi hòa), không thì tiến dần về ô gần nhất.
    function settle(goal) {
      const ok = withHere(stops).filter(p => R.stops.includes(p[1] * S.w + p[0]) && goal(p));
      if (ok.length) return safest(ok);
      return approach(S, u, data, mov !== undefined ? mov : u.stats.mov, goal) || here;
    }
    let fb = here;
    const zone = B.type === 'toi_dich' ? goalZone(S, u) : null;
    const brk = B.type === 'pha_cau' && !charm && Core.bridgesIntact ? Core.bridgesIntact(S) : [], brTr = (u.traits || []).find(t => t.type === 'sap_cau');
    const bridgeGoal = brk.length && brTr ? ([x, y]) => brk.some(b => dist(x, y, b.x, b.y) <= (brTr.range || 1)) : null;
    if (B.type === 'dung_yen') fb = here;
    else if (zone) {
      fb = settle(zone);
      // Đăng/Linh: chỉ nhích về đích qua ô không nguy hiểm hơn ô đang đứng (ô gần đích hơn theo chi phí đi), không có thì đứng ô an toàn nhất.
      if (lord && risk0(fb) > 0) {
        const zd = zoneDist(S, u, data, zone), d0 = zd.get(u.y * S.w + u.x);
        const prog = stops.filter(([x, y]) => zd.has(y * S.w + x) && zd.get(y * S.w + x) < (d0 == null ? Infinity : d0));
        const pick = prog.reduce((b, p) => !b || risk0(p) < risk0(b) || (risk0(p) === risk0(b) && zd.get(p[1] * S.w + p[0]) < zd.get(b[1] * S.w + b[0])) ? p : b, null);
        fb = pick && risk0(pick) <= risk0(here) ? pick : safest(withHere(stops));
      }
    }
    else if (B.type === 'giu_vi_tri') fb = allowed(here) ? here : settle(allowed);
    else if (ward) fb = settle(near(ward, B.radius));
    else if (B.type === 'chua_tri') {
      const hi = Math.max(0, ...healSkills.map(id => data.skills.skills[id].range[1]));
      const hurtA = allies.filter(o => o.hp < o.stats.hp).sort((a, b) => a.hp / a.stats.hp - b.hp / b.stats.hp)[0];
      const goalA = hurtA && hi ? hurtA : allies.slice().sort((a, b) => dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y))[0];
      if (goalA) fb = settle(near(goalA, hurtA && hi ? hi : B.radius));
      else if (wpns.length) fb = lunge(S, u, data, wpns, foes, mov) || here;
    } else if (B.type === 'nhu_den' && !charm) fb = lureTile(B);
    else if (bridgeGoal) fb = settle(bridgeGoal);
    else if (douseGoal) fb = settle(douseGoal);
    else {
      fb = lunge(S, u, data, wpns, foes, mov) || here;
      // Sương (tuần 8 mục 4): không thấy địch nào → bị ánh sáng phe kia hút tới (đèn giả của Ma trơi nhử quân ta).
      if (grid && !foes.length && wpns.length && !charm) fb = seekLight() || fb;
      // Đăng/Linh: ô tiến tới có rủi ro thì lùi về ô an toàn nhất (hòa thì ô tiến tới, rồi ô hiện tại).
      if (lord && risk0(fb) > 0) fb = safest([fb, ...withHere(stops)]);
    }
    // Thủy triều (tuần 10 mục 3a): ô dự phòng sắp ngập → ô đi được (trong vùng hành vi cho phép) ít nước nhất, gần ô dự phòng nhất.
    if (!tideSafe && tideRisk(fb[0], fb[1]) > 0) {
      const ok = withHere(stops).filter(p => R.stops.includes(p[1] * S.w + p[0]) && (B.type !== 'giu_vi_tri' || allowed(p)));
      let best = null;
      for (const p of ok) { const k = [tideRisk(p[0], p[1]), dist(p[0], p[1], fb[0], fb[1])]; if (!best || k[0] < best.k[0] || (k[0] === best.k[0] && k[1] < best.k[1])) best = { p, k }; }
      if (best && best.k[0] < tideRisk(fb[0], fb[1])) fb = best.p;
    }
    // Giữ đội hình trong sương (tuần 10 mục 0): ô dự phòng của Đăng/Linh ngoài đội hình (đèn hút, tiến về đích…) → ô trong đội hình
    //   gần ô đó nhất (hòa thì ô rủi ro thấp hơn, rồi ô gặp trước), không tệ hơn ô đang đứng về rủi ro thì mới đi.
    if (pack.length && !cohesive(fb)) {
      const ok = withHere(stops), d = p => dist(p[0], p[1], fb[0], fb[1]);
      const pick = ok.reduce((b, p) => d(p) < d(b) || (d(p) === d(b) && risk0(p) < risk0(b)) ? p : b);
      fb = risk0(pick) <= risk0(here) ? pick : safest(ok);
    }
    // Chặn miếu / đuổi đạo tặc (tuần 10 mục 2): ô dự phòng = ô miếu đang giữ / sẽ tới, hoặc tiến về cổng mở / đạo tặc gần.
    if (pin) fb = pin;
    else if (march) fb = approach(S, u, data, mov !== undefined ? mov : u.stats.mov, ([x, y]) => march.some(b => b[0] === x && b[1] === y)) || fb;
    else if (u.side === 'ta' && !charm && !lord && wpns.length && (W.thief || 0) > 0) {
      const mv = mov !== undefined ? mov : u.stats.mov;
      const th = foes.filter(o => o.ai && o.ai.type === 'dao_tac' && dist(u.x, u.y, o.x, o.y) <= 2 * mv).sort((a, b) => dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y))[0];
      if (th) fb = approach(S, u, data, mv, ([x, y]) => dist(x, y, th.x, th.y) === 1) || fb;
    }
    // Tiến về ô kề nguồn sáng hút gần nhất (Core.attractors); không có / đã tới → null.
    // Phe ta (AI vs AI / demo) không còn ánh sáng nào để theo thì đi dò ô chưa khám phá gần nhất (S.explored).
    function seekLight() {
      const at = Core.attractors(S, u.side), mv = mov !== undefined ? mov : u.stats.mov;
      if (at.length) return approach(S, u, data, mv, ([x, y]) => at.some(([ax, ay]) => dist(x, y, ax, ay) <= 1));
      if (u.side !== 'ta' || typeof S.explored !== 'string') return null;
      const dò = approach(S, u, data, mv, ([x, y]) => !Core.explored(S, x, y));
      // Đã khám phá hết mà vẫn chưa thấy địch (địch giữ vị trí ngoài tầm nhìn) → đi tới ô chưa thấy ở lượt này (trước đây đứng yên tới hết trận).
      return dò || (grid ? approach(S, u, data, mv, ([x, y]) => !grid[y * S.w + x]) : null);
    }
    // Ô nhử của Ma trơi (nhu_den): điểm = lure × số đồng đội với tới ô quanh đèn giả (≤ 1 ô — quân bị nhử sẽ đứng đó)
    //   − lureSeen nếu quân địch đã biết thấy được ô (trong tầm nhìn gốc) − lureFar × (khoảng cách tới quân địch gần nhất vượt far) − rủi ro ô đứng.
    //   Chưa biết quân địch nào: tiến về ánh sáng phe kia. Hòa: ô hiện tại, rồi thứ tự ô.
    function lureTile(Bh) {
      const foesK = S.units.filter(o => o.hp > 0 && hostile(u, o) && known(o));
      if (!foesK.length) return seekLight() || here;
      const mates = S.units.filter(o => o.hp > 0 && o !== u && o.side === u.side && usableWeapons(o).length).map(o => threatOf(S, o, data).cover);
      const C = Core.fogCfg(S, data), vr = C ? C.vision : 0;
      const val = ([x, y]) => {
        let amb = 0;
        for (const cov of mates) { let hit = false; for (let dy = -1; dy <= 1 && !hit; dy++) for (let dx = -1; dx <= 1 && !hit; dx++) if (Math.abs(dx) + Math.abs(dy) <= 1 && Core.inside(S, x + dx, y + dy) && cov.has((y + dy) * S.w + x + dx)) hit = true; if (hit) amb++; }
        const near = Math.min(...foesK.map(o => dist(x, y, o.x, o.y))), seen = foesK.some(o => dist(x, y, o.x, o.y) <= vr) ? 1 : 0;
        return W.lure * amb - W.lureSeen * seen - W.lureFar * Math.max(0, near - (Bh.far | 0)) - wTile * risk0([x, y]);
      };
      return withHere(stops).reduce((b, p) => !b || val(p) > val(b) ? p : b, null) || here;
    }
    // Miêu quỷ: ô dừng có đường đi qua nhiều xác nhất (hòa: rủi ro thấp hơn, rồi gặp trước) làm phương án không đánh, cộng điểm gọi xác.
    if (caller) { const c = stops.filter(([x, y]) => goi(x, y) > 0); if (c.length) fb = c.reduce((b, p) => goi(p[0], p[1]) - wTile * risk0(p) > goi(b[0], b[1]) - wTile * risk0(b) ? p : b); }
    // Mê hoặc: đánh được thì luôn đánh (kể cả khi thiệt), không thì tiến về đồng đội gần nhất.
    // Phá cầu: tới được ô kề cầu thì không bỏ ô đó để đánh từ chỗ khác (đánh được ngay từ ô kề cầu thì vẫn đánh).
    if (bridgeGoal && best && !charm && bridgeGoal(fb) && !bridgeGoal([best.x, best.y])) best = null;
    const fbScore = -wTile * risk0(fb) + goi(fb[0], fb[1]), w8 = wake ? { wake: true } : {};
    if (best && (charm || best.score - fbScore > minScore)) return plan(best.x, best.y, best, Object.assign({ score: best.score }, w8));
    return plan(fb[0], fb[1], null, Object.assign({ score: fbScore }, w8));
  }

  // Cảnh thử riêng trên bản đồ Chợ Ma, không nối vào chiến dịch.
  function fluteTrial(S, data) {
    const f = S.flute = data.maps.cho_ma.fluteTrial;
    const guard = Core.makeUnit(f.guard, data, 'dich', ...f.post, 3);
    guard.ai = { type: 'canh_gac' };
    S.units = [Core.makeUnit('cuoi', data, 'ta', ...f.cuoi, 1), Core.makeUnit('linh', data, 'ta', ...f.linh, 2), guard];
    S.chests = []; delete S.recruit; delete S.reinforce;
    S.lights.push({ ...f.torch });
    S.goal = Core.normalizeGoal({ type: 'reach', units: ['linh'], tiles: [f.post] });
  }

  // Lan theo bốn hướng, lấy đường ít hao nhất. Nhà chặn âm, quân không cản âm.
  function soundField(S, x, y) {
    const f = S.flute, cost = new Map([[y * S.w + x, 0]]);
    const queue = [[x, y]];
    for (const [a, b] of queue) {
      for (const [i, j] of [[a-1,b], [a+1,b], [a,b-1], [a,b+1]]) {
        const t = Core.tile(S, i, j), step = t && f.terrain[t.c];
        if (!step) continue;
        const k = j * S.w + i, d = cost.get(b * S.w + a) + step;
        if (d <= f.range && (!cost.has(k) || cost.get(k) > d)) {
          cost.set(k, d); queue.push([i, j]);
        }
      }
    }
    return cost;
  }

  // Chỉ nhớ ô phát âm trong lượt đó. Dùng lưới đi có sương, không truy tìm người thổi.
  function investigate(S, u, R, plan) {
    const n = S.noise, f = S.flute;
    const heard = n && n.turn === S.turn && soundField(S, n.x, n.y).has(u.y * S.w + u.x);
    const [x, y] = heard ? [n.x, n.y] : f.post;
    let best = R.start, d = dist(u.x, u.y, x, y);
    for (const i of R.stops) {
      if (R.cost.get(i) > f.steps) continue;
      const delta = dist(i % S.w, Math.floor(i / S.w), x, y);
      if (delta < d || (delta === d && R.cost.get(i) < R.cost.get(best))) { best = i; d = delta; }
    }
    return plan(best % S.w, Math.floor(best / S.w), null, { score: 0, checking: !!heard });
  }

  // Lính canh g tự thấy quân o: trong tầm nhìn gốc của mức sương; ô che (rừng) phải kề, trừ khi được đèn soi.
  function selfSees(S, g, o, data) {
    const F = Core.fogCfg(S, data); if (!F) return true;
    const d = dist(g.x, g.y, o.x, o.y), lit = Core.litAt(S, o.x, o.y), t = Core.terrainOf(S, o.x, o.y, data);
    if (!lit && d > F.coverRange && (t.flags || []).includes(F.cover)) return false;
    return d <= F.vision + (g.vision | 0);
  }
  // u có được báo động không: một lính canh cùng phe, còn tỉnh táo (không Ngủ / Mê hoặc), đang đứng cách u ≤ alert ô (kể cả chính u),
  // đang tự thấy một địch hợp lệ (không ẩn nước, không bị giữ — cùng bộ lọc với bước chọn mục tiêu).
  function alerted(S, u, B, data) {
    return S.units.some(g => g.hp > 0 && g.side === u.side && g.ai && g.ai.type === 'canh_gac' && Core.canAct(g) && !Core.charmed(g)
      && (g === u || dist(g.x, g.y, u.x, u.y) <= B.alert)
      && S.units.some(o => o.hp > 0 && hostile(g, o) && !Core.isHidden(S, o) && !(Core.isHeld && Core.isHeld(o)) && selfSees(S, g, o, data)));
  }

  // Vùng đích của chương cho quân u (S.goal, Core.outcome): area → vùng rect/tiles/exits (mọi quân cùng phe ta);
  // reach → ô đích nếu u thuộc units. Không có (map thử, chương chỉ hạ địch / hạ boss) → null, khi đó Tới đích như Lao vào.
  function goalZone(S, u) {
    if (u.side !== 'ta' || !S.goal) return null;
    // Thắp tháp (tuần 9 mục 2): người thắp → ô tháp chưa thắp; đồng đội → hộ tống, đứng trong bán kính 2 quanh tháp chưa thắp.
    if (S.goal.win.some(c => c.type === 'light') && Core.towersOpen && Core.towersOpen(S).length) {
      const T = Core.towersOpen(S);
      return u.thap ? ([x, y]) => T.some(t => t.x === x && t.y === y) : ([x, y]) => T.some(t => dist(x, y, t.x, t.y) <= 2 && (x !== t.x || y !== t.y));
    }
    // Giải cứu (tuần 10 mục 2, Ch.7): tới ô kề quân bị giữ (talker lo phần Giải cứu khi tới được).
    const rc = S.goal.win.find(c => c.type === 'rescue');
    if (rc) { const H = S.units.filter(o => o.hp > 0 && o.side === 'npc' && Core.isHeld && Core.isHeld(o) && o.tpl === (rc.tpl || 'linh')); if (H.length) return ([x, y]) => H.some(o => dist(x, y, o.x, o.y) === 1); }
    const c = S.goal.win.find(c => c.type === 'area' || (c.type === 'reach' && (c.units || ['dang']).includes(u.tpl)));
    return c ? ([x, y]) => Core.inZone(S, c, x, y) : null;
  }

  // Chi phí đi (bỏ qua quân) từ mọi ô tới vùng đích: Dijkstra ngược từ các ô trong vùng. Map idx → chi phí.
  function zoneDist(S, u, data, zone) {
    const d = new Map(), open = [];
    for (let i = 0; i < S.w * S.h; i++) if (zone([i % S.w, (i / S.w) | 0]) && Core.moveCost(S, i % S.w, (i / S.w) | 0, u.moveType, data) !== null) { d.set(i, 0); open.push(i); }
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (d.get(open[k]) < d.get(open[bi])) bi = k;
      const b = open.splice(bi, 1)[0], bx = b % S.w, by = (b / S.w) | 0;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const ax = bx + dx, ay = by + dy, a = ay * S.w + ax; if (!Core.inside(S, ax, ay)) continue;
        const c = Core.stepCost(S, ax, ay, bx, by, u.moveType, data); if (c === null) continue;
        if (!d.has(a) || d.get(b) + c < d.get(a)) { if (!d.has(a)) open.push(a); d.set(a, d.get(b) + c); }
      }
    }
    return d;
  }

  // Đạo tặc: mang đồ thì chạy tới ô thoát (tới được thì thoát luôn); còn rương chưa mở thì tới ô kề rương và mở
  // (ưu tiên rương gặp trước trong S.chests, rồi ô tốn ít bước nhất); không thì tiến về rương gần nhất. Hết việc → null.
  // keep (mo_ruong, tuần 9): quân ta mở rương giữ đồ, không chạy ra ô thoát.
  function thief(S, u, data, R, stops, plan, keep) {
    const byCost = list => list.reduce((b, p) => R.cost.get(p[1] * S.w + p[0]) < R.cost.get(b[1] * S.w + b[0]) ? p : b);
    const step = goal => { const a = approach(S, u, data, u.stats.mov, goal); return a ? plan(a[0], a[1]) : plan(u.x, u.y); };
    if (!keep && u.loot && u.loot.length) {
      const ex = stops.filter(([x, y]) => Core.isExit(S, x, y));
      if (ex.length) { const [x, y] = byCost(ex); return plan(x, y, { type: 'escape', x, y }); }
      return step(([x, y]) => Core.isExit(S, x, y));
    }
    const shut = S.chests.filter(c => !c.open);
    if (!shut.length) return null;
    for (const c of shut) {
      const adj = stops.filter(([x, y]) => Core.reachChest(S, x, y, c.x, c.y));   // kề + chênh ≤ 1 bậc (rương trên mái, tuần 9)
      if (adj.length) { const [x, y] = byCost(adj); return plan(x, y, { type: 'open', x: c.x, y: c.y }); }
    }
    const goal = ([x, y]) => shut.some(c => Core.reachChest(S, x, y, c.x, c.y));
    return approach(S, u, data, u.stats.mov, goal) ? step(goal) : null;
  }

  // Thắp tháp (tuần 9 mục 2): đang thắp dở → Thắp tiếp tại chỗ (dù nguy hiểm); không thì ô tháp chưa thắp tới được (trống, safe) tốn ít bước nhất
  // (gồm ô đang đứng) → tới và Thắp.
  // Không tới được tháp nào lượt này → null (Tới đích / Lao vào lo phần tiến về tháp, goalZone).
  function lighter(S, u, R, stops, plan, safe) {
    if (Core.canLight(S, u) && Core.channelOf(S, u)) return plan(u.x, u.y, { type: 'light', x: u.x, y: u.y });
    const open = stops.filter(([x, y]) => { const t = Core.towerAt(S, x, y); return t && !t.lit && !(t.by === u.uid && t.last === S.turn) && safe(x, y); });
    if (!open.length) return null;
    const [x, y] = open.reduce((b, p) => R.cost.get(p[1] * S.w + p[0]) < R.cost.get(b[1] * S.w + b[0]) ? p : b);
    return plan(x, y, { type: 'light', x, y });
  }
  // Nói chuyện (tuần 9): ô dừng kề quân NPC chiêu mộ được (Core.talkTargets thử ở từng ô) → ô tốn ít bước nhất. Không có → null.
  function talker(S, u, data, R, stops, plan) {
    for (const [x, y] of stops) {
      const o = withPos(u, x, y, () => Core.talkTargets(S, u)[0]);
      if (o) return plan(x, y, { type: 'talk', x: o.x, y: o.y });
    }
    return null;
  }

  // Tiến về ô gần nhất (theo chi phí đi thật, bỏ qua giới hạn Di chuyển) thỏa goal([x,y]), đi xa nhất có thể dọc đường đó
  // trong tầm mov. Trả về ô [x, y] hoặc null (không tới được / đã ở đó / không nhích được ô nào).
  function approach(S, u, data, mov, goal) {
    const far = Core.reachable(S, u, data, { mov: 999 });
    let g = -1, bestCost = Infinity;
    for (const i of far.stops) {
      const c = far.cost.get(i);
      if (c < bestCost && goal([i % S.w, (i / S.w) | 0])) { bestCost = c; g = i; }
    }
    if (g < 0 || g === far.start) return null;
    const path = Core.pathTo(far, g % S.w, (g / S.w) | 0);
    let end = 0;
    for (let k = 0; k < path.length; k++) { const [x, y] = path[k]; if (far.cost.get(y * S.w + x) > mov) break; if (Core.canStopAt(far, x, y)) end = k; }
    if (!end) return null;
    return [path[end][0], path[end][1]];
  }
  // Lao vào khi chưa đánh được: tiến về ô gần nhất mà từ đó có vũ khí với tới một địch. Không vũ khí (dân làng) → null.
  function lunge(S, u, data, wpns, foes, mov) {
    if (!wpns.length || !foes.length) return null;
    return approach(S, u, data, mov !== undefined ? mov : u.stats.mov,
      ([x, y]) => foes.some(f => { const d = dist(x, y, f.x, f.y), up = Core.heightAt(S, x, y) > Core.heightAt(S, f.x, f.y);
        return wpns.some(w => d >= w.minRange && d <= w.maxRange + (up ? w.highGround | 0 : 0)); }));
  }

  // Chạy hành động của một kế hoạch (sau khi đã đặt u vào ô đứng). Dùng chung cho 36-play.js và tools/test_ai.js.
  // ctx: { rng | seed, mode }. Trả về { ok, combat?, effects?, growth?, item?, loot?, error? } — combat là kết quả Core.fight để phát lại; growth: EXP/lên cấp/hạng vũ khí (39-level).
  function aiAct(S, u, a, data, ctx) {
    if (!a || u.hp <= 0) return { ok: false, error: 'không có hành động' };
    if (a.type === 'open') return Core.openChest(S, u, a.x, a.y, data);   // Mèo (phe ta) cất vật phẩm vào túi (tuần 9 mục 3)
    if (a.type === 'item') return Core.useItem(S, u, a.item, a.tx, a.ty, data);   // Thuốc / Nước gừng (tuần 9 mục 3)
    if (a.type === 'escape') return Core.escape(S, u);
    if (a.type === 'talk') return Core.talk(S, u, a.x, a.y, data);   // chiêu mộ (tuần 9)
    if (a.type === 'light') return Core.lightTower(S, u);              // Thắp tháp (tuần 9 mục 2)
    if (a.type === 'cut') return Core.cutRoots(S, u);                   // Chặt rễ (tuần 10 mục 1)
    if (a.type === 'skill' && a.target == null) { const r = Core.useSkill(S, u, a.skill, a.tx, a.ty, data, ctx); return r.ok ? { ok: true, combat: r.combat, effects: r.effects, growth: Core.awardSkill(S, u, r, data, Core.growthRng(ctx)) } : r; }   // kỹ năng nhắm ô (Soi)
    const tg = S.units.find(o => o.uid === a.target);
    if (!tg || tg.hp <= 0) return { ok: false, error: 'mục tiêu không còn' };
    if (a.type === 'attack') {
      const w = a.slot >= 0 && u.inventory ? u.inventory[a.slot] : u.weapon, d = dist(u.x, u.y, tg.x, tg.y);
      const uH = Core.heightAt(S, u.x, u.y), gH = Core.heightAt(S, tg.x, tg.y);
      if (!w || !withWeapon(u, w, () => Core.inRange(u, d, Core.rangeBonus(u, uH, gH)))) return { ok: false, error: 'ngoài tầm' };
      u.weapon = w; if (u.inventory) { const i = u.inventory.indexOf(w); if (i > 0) { u.inventory.splice(i, 1); u.inventory.unshift(w); } }
      const combat = Core.fight(u, tg, Object.assign({ phase: S.phase, noStatus: !!(S.rules && S.rules.noStatus), data, S }, ctx, { distance: d, atkTerrain: Core.terrainOf(S, u.x, u.y, data), defTerrain: Core.terrainOf(S, tg.x, tg.y, data), atkH: uH, defH: gH }));
      // EXP / lên cấp / hạng vũ khí (39-level): chỉ phe ta nhận (quân ta do AI điều khiển, hoặc quân ta phản đòn khi bị địch đánh).
      return { ok: true, combat, growth: Core.awardCombat(u, tg, combat, data, Core.growthRng(ctx)) };
    }
    if (a.type === 'skill') { const r = Core.useSkill(S, u, a.skill, a.tx, a.ty, data, ctx); return r.ok ? { ok: true, combat: r.combat, effects: r.effects, growth: Core.awardSkill(S, u, r, data, Core.growthRng(ctx)) } : r; }
    return { ok: false, error: 'hành động lạ ' + a.type };
  }

  // Kiểm tra hành vi khai báo ở mẫu đơn vị và roster các map (data.maps). Trả về mảng lỗi.
  function validateAi(data) {
    const errs = [], C = config(data);
    const check = (ai, where) => {
      if (!ai || ai.type === undefined) return;
      if (!C.beh[ai.type]) return errs.push(`${where}: hành vi AI lạ '${ai.type}'`);
      if ((ai.type === 'dao_tac' || ai.type === 'mo_ruong') && ai.then && (!C.beh[ai.then] || ['dao_tac', 'mo_ruong'].includes(ai.then))) errs.push(`${where}: then phải là hành vi khác dao_tac / mo_ruong`);
      if (ai.type === 'ho_ve' && ai.follow == null && C.beh.ho_ve.follow == null) errs.push(`${where}: ho_ve cần follow`);
    };
    for (const t in data.units.templates) check(data.units.templates[t].ai, `mẫu ${t}`);   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
    for (const id in data.maps || {}) for (const c in data.maps[id].roster || {}) data.maps[id].roster[c].forEach((e, i) => { if (e && typeof e === 'object') check(e.ai, `map ${id} roster.${c}[${i}]`); });
    return errs;
  }

  // Ô mà địch o đánh tới được (đi + tầm vũ khí), cho người chơi xem (B1d): chỉ số ô y*w+x. Không đổi trạng thái, không RNG.
  const threatTiles = (S, o, data) => [...threatOf(S, o, data, true).cover.keys()];

  return { fluteTrial, soundField, threatTiles, planTurn, aiAct, validateAi, aiExpect: expect, AI_BEHAVIORS: Object.keys(BEHAVIORS) };
})());
