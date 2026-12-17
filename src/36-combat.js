// ===== Vân Đăng · Công thức chiến đấu =====
// Logic thuần (GDD 2.1, 2.3, 2.9): không THREE, không DOM. Gắn thêm hàm vào Core của 34-core.js.
// Đơn vị theo makeUnit: { uid, tpl, side, hp, stats:{hp,str,mag,skl,spd,lck,def,res,con}, weapon? }
// weapon: tạo bằng Core.makeWeapon từ data/weapons.json:
//   { id, type, rank, magic, mt, hit, crit, wt, minRange, maxRange, effective:[luật khắc chế], uses?, maxUses?, atkStat?, vs?, onHit? }
//   atkStat / vs (Nhạc khí, GDD 2.5): chỉ số cộng vào Công (mặc định Phép nếu magic, không thì Sức) và chỉ số phòng thủ mục tiêu (mặc định Kháng nếu magic, không thì Thủ).
//   onHit: hiệu ứng khi đòn trúng (vd Sáo trúc −2 Thủ) — gắn trạng thái thật từ tuần 8 (35-status), ghi vào nhật ký đòn.
// Trạng thái (tuần 8, 35-status): chỉ số tạm (Core.effStats), Trúng/Né tạm, Choáng/Ngủ không phản đòn, Khiên hút sát thương,
//   bị trúng thì tỉnh Ngủ. Số liệu bảng dự báo chốt ở đầu trận: trạng thái gắn giữa trận chỉ có tác dụng từ trận sau.
// Khắc chế (GDD 2.4) so w.effective với tags của mục tiêu (Nguoi/Ma/Yeu/Bay/Thuy) và statuses (vd 'uot').
// ctx: { distance, atkTerrain, defTerrain, atkH, defH, rng | seed, mode:'casual'|'classic'|'deadzone', noCounter, noDouble }
//   atkH/defH: độ cao ô hai bên (Core.heightAt) — cung/nỏ đứng cao hơn được +1 tầm, cả khi phản đòn (GDD 3.2).
//   noDouble: bên đánh chỉ ra 1 đòn (kỹ năng sát thương, 37-skills.js).
//   phase: phe đang tới lượt (S.phase, để đếm lượt trạng thái); noStatus: luật chương chặn 6 trạng thái GDD 2.7; data: cần để gắn trạng thái.
//   S (tuần 8 mục 3): trạng thái trận — có thì fight chạy cơ chế quái sau trận (Core.afterFight: nổi lên, kéo nước → res.pull, tiếp sức).
//   atkTerrain/defTerrain: ô địa hình của terrain.json (dùng khóa avo, def) — lấy bằng Core.terrainOf.
Object.assign(Core, (() => {
  const DOUBLE_AS = 4;            // AS chênh ≥ 4 → đánh đôi
  const CRIT_MULT = 3;            // chí mạng ×3
  const LORDS = ['dang', 'linh']; // ngã → thua trận (GDD 2.9)

  const isLord = u => !!u.lord || LORDS.includes(u.tpl);   // Đăng/Linh: ngã là thua, AI phe ta phải che chắn
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const half = v => Math.floor(v / 2);           // chia đôi làm tròn xuống
  const rn = rng => Math.floor(rng() * 100);      // một số 0–99

  // True Hit 2RN: quay 2 số 0–99, lấy trung bình; nhỏ hơn tỷ lệ hiển thị thì trúng.
  function roll2RN(rng, shown) { const a = rn(rng), b = rn(rng); return { hit: (a + b) / 2 < shown, rolls: [a, b] }; }

  // Tỷ lệ thực (%) của tỷ lệ hiển thị, đếm đủ 10.000 cặp. Dùng cho UI/AI.
  function trueHit(shown) {
    if (shown <= 0) return 0; if (shown >= 100) return 100;
    let n = 0; for (let a = 0; a < 100; a++) n += clamp(2 * shown - a, 0, 100);
    return n / 100;
  }

  const attackSpeed = u => { const w = u.weapon, s = Core.effStats(u); return s.spd - Math.max(0, (w ? w.wt || 0 : 0) - s.con); };
  // bonus: tầm cộng thêm (Core.rangeBonus: cung/nỏ đứng cao +1, GDD 3.2).
  function inRange(u, d, bonus) {
    const w = u.weapon; if (!w || !Core.usable(u, w)) return false;   // chưa đủ hạng / đã gãy thì không đánh
    const lo = w.minRange != null ? w.minRange : 1, hi = (w.maxRange != null ? w.maxRange : lo) + (bonus | 0);
    return d >= lo && d <= hi;
  }

  // Luật khắc chế của vũ khí w áp lên mục tiêu tg (khớp một nhãn hoặc một trạng thái là đủ).
  const statusIds = tg => (tg.statuses || []).map(x => typeof x === 'string' ? x : x.id);
  function effectiveOn(w, tg) {
    if (!w || !w.effective) return [];
    const tags = tg.tags || [], st = statusIds(tg);
    return w.effective.filter(r => (r.vs || []).some(t => tags.includes(t)) || (r.vsStatus || []).some(x => st.includes(x)));
  }

  // Số liệu một phía: u đánh tg. uT/tT = ô địa hình đang đứng.
  // Khắc chế: mtMult nhân Uy lực; dmgMult nhân sát thương sau Thủ (làm tròn xuống); hit cộng vào tỷ lệ trúng trận.
  // Nhiều luật cùng khớp thì nhân/cộng dồn (dữ liệu hiện tại chưa có vũ khí nào khớp 2 luật cùng lúc).
  function side(u, tg, uT, tT) {
    const w = u.weapon, s = Core.effStats(u), ts = Core.effStats(tg), magic = !!(w && w.magic), fu = Core.statusFx(u), ft = Core.statusFx(tg);
    const as = attackSpeed(u), tAs = attackSpeed(tg);
    const eff = effectiveOn(w, tg);
    let mtMult = 1, dmgMult = 1, effHit = 0;
    for (const r of eff) { mtMult *= r.mtMult || 1; dmgMult *= r.dmgMult || 1; effHit += r.hit || 0; }
    const atkK = (w && w.atkStat) || (magic ? 'mag' : 'str'), defK = (w && w.vs) || (magic ? 'res' : 'def');
    const atk = w ? (s[atkK] | 0) + Math.floor((w.mt || 0) * mtMult) : 0;
    const dmg = Math.floor(Math.max(0, atk - (ts[defK] + ((tT && tT.def) || 0))) * dmgMult);
    const hitStat = w ? (w.hit || 0) + s.skl * 2 + half(s.lck) : 0;
    const hit = clamp(hitStat + fu.hit + effHit - (tAs * 2 + ts.lck + ((tT && tT.avo) || 0) + ft.avo), 0, 100);   // −Trúng của bên đánh, Choáng −20 né của mục tiêu
    const critStat = w ? (w.crit || 0) + half(s.skl) : 0;
    return {
      atk, dmg, as, hitStat, vs: defK, hit, trueHit: trueHit(hit),
      avoid: as * 2 + s.lck + ((uT && uT.avo) || 0) + fu.avo,
      hitMod: fu.hit, absorb: ft.shield,   // trạng thái (tuần 8): Trúng tạm của bên này, Khiên của mục tiêu (hút tổng cộng, không phải mỗi đòn)
      critStat, crit: clamp(critStat - ts.lck, 0, 100),
      doubles: as - tAs >= DOUBLE_AS,
      effective: eff.map(r => r.id), effHit,
      uses: w && w.maxUses ? w.uses : null,      // null = vũ khí thường, không độ bền
    };
  }

  // Bảng dự báo cho cả hai phía. Không đổi trạng thái → AI gọi thoải mái.
  function forecast(att, def, ctx) {
    ctx = ctx || {};
    const distance = ctx.distance != null ? ctx.distance : 1;
    const a = side(att, def, ctx.atkTerrain, ctx.defTerrain), d = side(def, att, ctx.defTerrain, ctx.atkTerrain);
    a.canAttack = inRange(att, distance, Core.rangeBonus(att, ctx.atkH, ctx.defH));
    d.canCounter = a.canAttack && !ctx.noCounter && def.hp > 0 && !Core.statusFx(def).noCounter && inRange(def, distance, Core.rangeBonus(def, ctx.defH, ctx.atkH));   // Choáng / Ngủ: không phản đòn
    if (ctx.noDouble) a.doubles = false;
    a.strikes = a.canAttack ? (a.doubles ? 2 : 1) : 0;
    d.strikes = d.canCounter ? (d.doubles ? 2 : 1) : 0;
    return { distance, attacker: a, defender: d };
  }

  // §2.9: Casual → rút lui; Classic / Vùng Chết → chết vĩnh viễn. Đăng/Linh ngã → thua trận.
  function knockOut(u, mode) {
    const perma = mode === 'classic' || mode === 'deadzone';
    u.hp = 0; if (perma) u.dead = true; else u.retreated = true; Core.clearStatuses(u);
    return { uid: u.uid, result: perma ? 'dead' : 'retreated', gameOver: isLord(u) };
  }

  // Một hiệu ứng khi trúng → gắn trạng thái (35-status). chance (nếu có) quay 1RN ngay sau đòn, theo thứ tự hiệu ứng.
  // Không có ctx.data (test cũ gọi fight thiếu dữ liệu) thì chỉ ghi nhận như trước tuần 8 (applied: false).
  function onHitStatus(src, tg, e, rng, ctx) {
    const rec = Object.assign({ target: tg.uid, applied: false }, e);
    if (!ctx.data || !ctx.data.status) return rec;
    if (e.chance != null && !(rn(rng) < e.chance)) return Object.assign(rec, { roll: 'miss' });
    const ev = Core.applyStatus(tg, Core.effectToStatus(e, ctx.data), ctx.data, { phase: ctx.phase, noStatus: ctx.noStatus });
    return Object.assign(rec, { applied: !!ev && ev.kind !== 'blocked', status: ev });
  }

  // Chạy một trận: A → D phản → A (đánh đôi) → D (đánh đôi); dừng khi có bên về 0 HP.
  // Ghi HP mới vào đơn vị; trả về nhật ký từng đòn để phần vẽ phát lại.
  function fight(att, def, ctx) {
    ctx = ctx || {};
    const rng = ctx.rng || Core.rng(ctx.seed != null ? ctx.seed : 1);
    const fc = forecast(att, def, ctx), log = [];
    if (!fc.attacker.canAttack) return { forecast: fc, strikes: log, outcome: null };
    const order = [['A', att, def, fc.attacker]];
    if (fc.defender.canCounter) order.push(['D', def, att, fc.defender]);
    if (fc.attacker.doubles) order.push(['A', att, def, fc.attacker]);
    if (fc.defender.canCounter && fc.defender.doubles) order.push(['D', def, att, fc.defender]);
    let fallen = null;
    for (const [who, src, tg, s] of order) {
      const w = src.weapon;
      if (w && w.maxUses && w.uses <= 0) continue;   // vũ khí gãy giữa trận → bỏ các đòn còn lại
      const h = roll2RN(rng, s.hit); let crit = false, damage = 0, broke = false;
      let absorbed = 0, woke = null;
      if (h.hit) {
        crit = s.crit > 0 && rn(rng) < s.crit;   // chí mạng: 1RN, chỉ quay khi trúng
        damage = s.dmg * (crit ? CRIT_MULT : 1);
        absorbed = Core.absorb(tg, damage); damage -= absorbed;   // Khiên hút trước (tuần 8)
        // Không chết (lan_lui.khongChet, Ngư tinh hiệp 2 — T13-5): đòn đủ hạ chỉ còn 1 HP, sau trận lặn lùi (35-trieu retreatCheck).
        const kc = damage >= tg.hp && (tg.traits || []).some(t => t.type === 'lan_lui' && t.khongChet);
        if (kc) { damage = tg.hp - 1; tg.spared = true; }
        tg.hp = Math.max(0, tg.hp - damage);
        if (w && w.maxUses) { w.uses--; broke = w.uses <= 0; }   // độ bền: trừ khi trúng
        woke = Core.wake(tg);   // bị đánh trúng thì tỉnh Ngủ (không phản đòn lại trong trận này: số liệu đã chốt đầu trận)
      }
      const st = { who, from: src.uid, to: tg.uid, hit: h.hit, crit, damage, rolls: h.rolls, targetHp: tg.hp, broke, wid: w ? w.id : null, wtype: w ? w.type : null };
      if (absorbed) st.absorbed = absorbed;
      // Hút máu (trait hut_mau, Đầu bay — tuần 10 mục 2): trúng thì hồi pct% sát thương gây ra (làm tròn xuống, ≤ HP tối đa). Không gọi RNG.
      const hm = h.hit && damage > 0 && src.hp > 0 && (src.traits || []).find(t => t.type === 'hut_mau');
      if (hm) { const mx = Core.effStats ? Core.effStats(src).hp : src.stats.hp, g = Math.min(Math.max(0, mx - src.hp), Math.floor(damage * (hm.pct || 50) / 100)); if (g > 0) { src.hp += g; st.drain = g; st.srcHp = src.hp; } }
      if (woke && woke.length) st.woke = woke;
      // Trúng mà mục tiêu còn sống: gắn trạng thái của vũ khí (onHit, vd Sáo trúc −2 Thủ) và của quái (traits gay_trang_thai, vd Ma đè → Ngủ).
      if (h.hit && tg.hp > 0) {
        const src2 = (w && w.onHit || []).concat((src.traits || []).filter(t => t.type === 'gay_trang_thai'));
        if (src2.length) st.effects = src2.map(e => onHitStatus(src, tg, e, rng, ctx));
      }
      log.push(st);   // wid/wtype: cho EXP vũ khí (39-level)
      if (tg.hp <= 0) { fallen = tg; break; }
    }
    // Vũ khí gãy → tự đổi sang cái tiếp theo trong túi (nếu có) cho lượt sau.
    for (const u of [att, def]) if (u.weapon && u.weapon.maxUses && u.weapon.uses <= 0 && u.inventory) Core.equipFirst(u);
    const res = { forecast: fc, strikes: log, outcome: fallen ? knockOut(fallen, ctx.mode || 'casual') : null };
    // Cơ chế quái (tuần 8 mục 3, 35-status): có S + data thì bên đánh nổi lên (Ma da), kéo nước (pull), tính lại tiếp sức. Không gọi RNG.
    if (ctx.S && ctx.data) Object.assign(res, Core.afterFight(ctx.S, att, def, log, ctx.data, ctx));
    return res;
  }

  return { isLord, effectiveOn, roll2RN, trueHit, attackSpeed, inRange, forecast, fight, knockOut };
})());
