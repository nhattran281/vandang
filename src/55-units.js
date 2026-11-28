// ===== Vân Đăng · Vẽ đơn vị =====
// Dựng nhân vật bằng bộ phận có sẵn của Cinderwatch (50-rig người, 51-bestiary quái). Rig, màu, vũ khí, phụ kiện
// đọc từ "look" trong data/units.json (xem units.json → _look). Hình dáng hiện là tạm; dựng nhân vật riêng ở tuần 7.
const UNITS = { views: [], torch: [] };
// look.rig → hàm vẽ. Rig người dùng chung rigHuman với bộ phận theo kiểu (giữ khớp với Core.LOOK_RIGS ở 34-core.js).
const HUMAN_RIGS = ['foot', 'ogre', 'skel', 'golem'];
const BEAST_RIGS = { wraith: e => rigWraith(e), wolf: e => rigWolf(e), toad: e => rigToad(e), wisp: e => rigWisp(e), spider: e => rigSpider(e), bat: e => rigBat(e), rat: e => rigRat(e), slime: e => rigSlime(e) };
// Cờ bộ phận/dáng của rig người lấy thẳng từ look.
const LOOK_FLAGS = ['helm', 'plate', 'robe', 'hood', 'bow', 'drum', 'wraps', 'crown', 'keg', 'standard', 'shamble', 'claw', 'heavy'];

function initUnitViews(S) {
  UNITS.views.length = 0;
  for (const u of S.units) {
    const look = (DATA.units.templates[u.tpl] || {}).look || {};
    const v = { u, look, seed: u.uid * 1.7, yaw: u.side === 'dich' ? 0 : PI, x: 0, y: 0, z: 0, flame: null, light: null };
    if (look.lantern) {
      v.flame = addFlame({ x: 0, y: 0, z: 0, size: .16, r: .35, g: .75, b: 1.8, embers: .4, glow: .7 });
      v.light = { lI: 9, lx: 0, ly: 0, lz: 0, lCol: 0x5aa8ff, lseed: u.uid, alive: true };
    } else if (look.torch) {
      v.flame = addFlame({ x: 0, y: 0, z: 0, size: .14, embers: .5, glow: .6 });
      v.light = { lI: 6, lx: 0, ly: 0, lz: 0, lCol: 0xff9a50, lseed: u.uid, alive: true };
    }
    UNITS.views.push(v);
  }
}

function drawUnits(S, t, P) {
  UNITS.torch.length = 0;
  const I = KIT.item, bv = Anim.battle(P);   // I: vũ khí / khiên theo tên trong look; bv: trận đang phát (GSAP Timeline, 54-anim)
  for (const v of UNITS.views) {
    const u = v.u, look = v.look;
    // Trong lúc phát lại trận, quân đã về 0 HP vẫn đứng cho tới khi tới đoạn rút lui.
    const inFight = bv && (bv.a === u || bv.d === u), ko = inFight && bv.ko && bv.ko.uid === u.uid ? bv.ko.k : 0;
    if ((u.hp <= 0 && !inFight) || ko >= 1) { if (v.flame) v.flame.on = 0; if (v.light) v.light.alive = false; continue; }
    // Đang đi: tư thế do Timeline đi (54-anim) tính — giữa hai ô, nảy nhẹ khi đổi bậc, quay mặt theo hướng bước.
    const a = Anim.walk(P, u), picked = !a && P.mode === 'chon' && P.unit === u;
    if (a) { v.x = a.x; v.z = a.z; v.y = a.y; v.yaw = a.yaw; }
    else { const p = tileWorld(S, u.x, u.y); v.x = p.x; v.z = p.z; v.y = standY(S, u.x, u.y) + (picked ? .12 + .08 * Math.sin(t * 6) : 0); }
    // Đánh (Timeline trận, 54-anim): quay mặt vào đối thủ, lao tới + vung vũ khí (rig.atk) rồi lùi về; bên bị trúng giật lùi + chớp,
    // trượt thì né sang bên; rút lui = chìm xuống và mờ dần. Đánh gần lao ~1/3 ô, đánh xa chỉ nhích ~1/8 ô.
    let atk = -1, flinch = 0, flash = 0;
    if (inFight) {
      const o = bv.a === u ? bv.d : bv.a, q = bv.U[u.uid]; v.yaw = Math.atan2(o.x - u.x, o.y - u.y);
      const po = tileWorld(S, o.x, o.y), dx = po.x - v.x, dz = po.z - v.z, len = Math.hypot(dx, dz) || 1, n = Math.abs(o.x - u.x) + Math.abs(o.y - u.y);
      const reach = q.lunge * (n <= 1 ? .34 : .12) * len / Math.max(1, n), side = q.dodge * .22 * len / Math.max(1, n);
      v.x += dx / len * (reach - side * .4) + dz / len * side; v.z += dz / len * (reach - side * .4) - dx / len * side;
      atk = q.atk; flinch = q.flinch; flash = q.flash;
      v.y -= ko * 1.6;
    }
    // Đã đi: tối và lạnh màu đi (kiểu FE: quân xám = hết lượt).
    let tint = look.tint || null;
    if (u.done && !a && !inFight) tint = tint ? [tint[0] * .45, tint[1] * .45, tint[2] * .5] : [.45, .45, .5];
    if (ko) { const f = 1 - ko * .8; tint = tint ? tint.map(c => c * f) : [f, f, f]; }
    const breath = Math.sin(t * 1.8 + v.seed) * .04;
    const e = {
      x: v.x, y: v.y, z: v.z, yaw: v.yaw + Math.sin(t * .4 + v.seed) * .08, mv: a ? 1 : picked ? .25 : 0, ph: t * (a ? 9 : 4) + v.seed, atk, flinch, flash,
      scale: (look.scale || 1) * 1.8, tint, lseed: v.seed,
      weapon: look.weapon ? I[look.weapon] : null, wScale: look.weapon === 'greatsword' ? .8 : 1,
      shield: look.shield ? I[look.shield] : null,
      torch: !!(look.torch || look.lantern), stoop: breath,
    };
    for (const f of LOOK_FLAGS) e[f] = !!look[f];
    if (look.staff) e.staff = true;
    const rig = look.rig || 'foot';
    if (BEAST_RIGS[rig]) { if (atk >= 0) e.flinch = -Math.sin(atk * PI) * .6; BEAST_RIGS[rig](e); }   // quái không có dáng vung: chồm tới thay cho đòn
    else { const k = HUMAN_RIGS.includes(rig) ? rig : 'foot'; rigHuman(KIT[k], SPEC[k], e); }
    if (v.flame && !BEAST_RIGS[rig]) {
      const q = RIGOUT.torch; v.flame.x = q.x; v.flame.y = q.y; v.flame.z = q.z; v.flame.on = 1;
      v.light.lx = q.x; v.light.ly = q.y + .3; v.light.lz = q.z; v.light.alive = true; UNITS.torch.push(v.light);
    }
  }
}

// Hiệu ứng lúc trúng (tuần 6, GDD 1.1), gọi mỗi bước sau drawUnits. Mốc trúng do Timeline trận báo (Anim.impacts: mỗi đòn đúng một lần).
// Đòn thường: vài tia lửa + tiếng chém nhẹ. Đòn nặng (chí mạng / hạ gục): chớp sáng + vệt chém (đánh gần) hoặc chớp hình sao (đánh xa),
// nhiều tia lửa, tiếng trúng nặng. Chỉ là phần vẽ/âm thanh; tua "Bỏ qua" không có trận nào hiện ra nên không có hiệu ứng.
function battleFX(S, P) {
  for (const h of Anim.impacts(P)) {
    const s = h.s; if (!s.hit) continue;
    const vt = UNITS.views.find(v => v.u.uid === s.to), vf = UNITS.views.find(v => v.u.uid === s.from); if (!vt || !vf) continue;
    const sc = (vt.look.scale || 1), x = vt.x, y = vt.y + 1.05 * sc, z = vt.z, dx = vt.x - vf.x, dz = vt.z - vf.z;
    const far = Math.abs(vt.u.x - vf.u.x) + Math.abs(vt.u.y - vf.u.y) > 1, len = Math.hypot(dx, dz) || 1, pan = clamp((x - CAM.x) / 14, -1, 1);
    // điểm trúng lệch nhẹ về phía người đánh
    const hx = x - dx / len * .25, hz = z - dz / len * .25;
    if (!h.heavy) { fxSparks(hx, y, hz, 5, 3.2, 2.6, 1.6, .7, { size: .05, life: .7 }); AU.play(far ? 'arrowHit' : 'slash', pan, .55); continue; }
    const ko = s.targetHp <= 0, col = s.crit ? [1.6, 1.25, .55] : [1.1, 1.3, 1.7];
    lightFlash(hx, y + .6, hz, s.crit ? 0xffd890 : 0xbfe0ff, 70 + (ko ? 30 : 0), .16 + h.stop, 6);
    fxTimed(5, hx, y, hz, 1.1 * sc, 1.1 * sc, col[0] * 1.6, col[1] * 1.6, col[2] * 1.6, 1, .08 + h.stop);
    if (far) fxTimed(3, hx, y, hz, 1.1 * sc, 1.1 * sc, col[0] * 3, col[1] * 3, col[2] * 3, 1, .22 + h.stop, { grow: .8 });
    else fxSlash(hx, y, hz, dx, dz, col, .2 + h.stop, sc * (ko ? 1.25 : 1.05));
    fxSparks(hx, y, hz, ko ? 20 : 14, 5.5, col[0] * 2, col[1] * 1.6, col[2], { size: .065 });
    if (ko) fxDust(vt.x, vt.y, vt.z, 4, .7, { speed: 1.6 });
    AU.play('heavyHit', pan, 1, ko ? 1 : .4);
  }
}

