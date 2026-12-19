// ===== Vân Đăng · Vẽ đơn vị =====
// Tạo hình theo NHÓM (tuần 7, GDD 7): look.rig trong data/units.json → nhóm người / ma / yêu thú; look.form chọn dạng
// trong nhóm (55-hinh-nguoi.js, 55-hinh-ma.js, 55-hinh-yeu.js). Rig / dạng chưa dựng riêng thì dùng bộ phận Cinderwatch cũ.
// Tên rig giữ khớp với Core.LOOK_RIGS (34-core.js, logic không đổi).
const UNITS = { views: [], torch: [] };
const RIG_GROUP = { foot: 'nguoi', ogre: 'nguoi', skel: 'nguoi', golem: 'nguoi', wraith: 'ma', wisp: 'ma', wolf: 'yeu', toad: 'yeu', spider: 'yeu', bat: 'yeu', rat: 'yeu', slime: 'yeu' };
const BEAST_RIGS = { wraith: e => rigWraith(e), wolf: e => rigWolf(e), toad: e => rigToad(e), wisp: e => rigWisp(e), spider: e => rigSpider(e), bat: e => rigBat(e), rat: e => rigRat(e), slime: e => rigSlime(e) };
// Nhóm của một look (dùng cho vẽ + công cụ chụp ảnh).
function lookGroup(look) { return RIG_GROUP[look.rig || 'foot'] || 'nguoi'; }
// Hàm vẽ của một look: dạng riêng nếu có, không thì rig cũ.
function lookDraw(look) {
  const g = lookGroup(look), rig = look.rig || 'foot';
  if (g === 'ma' && HM[look.form]) return e => veMa(e, look);
  if (g === 'yeu' && HY[look.form]) return e => veYeu(e, look);
  if (g === 'nguoi') return e => veNguoi(e, look);
  return BEAST_RIGS[rig] ? e => { if (e.atk >= 0) e.flinch = -Math.sin(e.atk * PI) * .6; BEAST_RIGS[rig](e); } : e => veNguoi(e, look);   // quái cũ: chồm tới thay cho đòn
}
// Gọi một lần từ initKits (50-rig). soupRng riêng để thêm bộ phận không đổi hình map (cây, đá dùng chung soupRng).
function initHinh() { const sv = soupRng; soupRng = makeRng(4207); try { initHinhNguoi(); initHinhMa(); initHinhYeu(); patchUnitMask(); } finally { soupRng = sv; } }

// Viền nét quanh quân / quái (T13-25, GA-01). Mặt nạ nằm ở kênh alpha của RT cảnh: vật liệu quân ghi alpha 0, mọi thứ khác giữ 1
// (đất, cây, nhà, nền trời). Quân chỉ ghi alpha khi qua phép thử độ sâu nên quân bị che không có mặt nạ. 20-post (comp) dò mép mặt nạ +
// bước nhảy độ sâu ở độ phân giải dựng hình rồi tô viền 1 texel. Chỉ phần vẽ; không đụng logic / RNG.
function patchUnitMask() {
  const edit = (m, id, ghost) => {
    const prev = m.onBeforeCompile;
    m.customProgramCacheKey = () => 'cw-inst-' + id;
    m.onBeforeCompile = sh => {
      prev.call(m, sh);
      if (!ghost) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 0.0;');
    };
    if (ghost) {   // ma bán trong suốt: màu vẫn trộn theo alpha, riêng kênh alpha đích về 0
      m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation;
      m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.ZeroFactor;
    }
    m.needsUpdate = true;
  };
  edit(MAT.inst, 'um', false);
  if (MAT.ma) edit(MAT.ma, 'umg', true);
}
// Điền neo (x, y texel, bán kính texel) + màu viền cho tối đa 24 quân đang hiện; trả số neo. Màu theo phe = BASE_COL (cùng vòng đế);
// ma / quái lớn tối hơn để không chói; quân hết lượt mờ như vòng đế. Ẩn trong cutscene / Nghỉ chân / màn chính (v.ol do drawUnits đặt).
const _olV = new THREE.Vector3();
function outlineUnits(P, C) {
  if (G.cs || G.rest || G.title) return 0;
  const cam = R.cam, half = R.ih * .5, ks = cam.projectionMatrix.elements[5] * half * .85; let n = 0;
  for (const v of UNITS.views) {
    if (!v.ol || n >= 24) continue;
    const k = (v.look.scale || 1) * 1.8, big = v.group === 'ma' || (v.look.scale || 1) >= 1.3;
    _olV.set(v.x, v.y + k * .5, v.z).project(cam);
    const c = BASE_COL[v.u.side] || BASE_COL.npc, f = v.ol * (big ? .5 : .85);
    P[n].set((_olV.x * .5 + .5) * R.iw, (_olV.y * .5 + .5) * R.ih, Math.max(3, k * .55 * ks)); C[n].set(c[0] * f, c[1] * f, c[2] * f); n++;
  }
  return n;
}
// Cờ bộ phận/dáng của rig người lấy thẳng từ look.
const LOOK_FLAGS = ['helm', 'plate', 'robe', 'hood', 'bow', 'drum', 'wraps', 'crown', 'keg', 'standard', 'shamble', 'claw', 'heavy'];

function initUnitViews(S) {
  UNITS.views.length = 0;
  for (const u of S.units) addUnitView(u);
}
// Quân mới giữa trận (viện binh, tuần 8 mục 5): thêm hình cho quân chưa có (drawUnits gọi mỗi khung, rẻ khi không có quân mới).
function syncUnitViews(S) { if (UNITS.views.length < S.units.length) for (const u of S.units) if (!UNITS.views.some(v => v.u === u)) addUnitView(u); }
function addUnitView(u) {
  {
    let look = (DATA.units.templates[u.tpl] || {}).look || {};
    const tc = u.side === 'dich' && typeof chView === 'function' && typeof G !== 'undefined' && chView(G.map).torch;   // lính đuốc của chương (theo ô xuất phát)
    if (tc && u.home && u.home[0] === tc[0] && u.home[1] === tc[1]) look = Object.assign({}, look, { torch: true });
    const v = { u, look, draw: lookDraw(look), group: lookGroup(look), seed: u.uid * 1.7, yaw: u.side === 'dich' ? 0 : PI, x: 0, y: 0, z: 0, flame: null, light: null };
    if (Core.traitOf(u, 'den_gia')) {   // Ma trơi (tuần 8 mục 4): chính nó là đốm lửa xanh lục lạnh — to hơn đốm quanh các ma khác
      v.flame = addFlame({ x: 0, y: 0, z: 0, size: .2, r: .35, g: 1.6, b: .95, embers: .45, glow: 1.1 });
      v.light = { lI: 5, lx: 0, ly: 0, lz: 0, lCol: 0x6fffb0, lseed: u.uid, alive: true };
    } else if (v.group === 'ma' && HM[look.form]) {   // ma trơi: đốm lửa lạnh nhỏ bay quanh ma
      v.flame = addFlame({ x: 0, y: 0, z: 0, size: .07, r: .45, g: 1.5, b: 1.2, embers: .15, glow: .45 });
      v.light = { lI: 3, lx: 0, ly: 0, lz: 0, lCol: 0x7fffd0, lseed: u.uid, alive: true };
    } else if (!(typeof G !== 'undefined' && G.map && G.map.rules && G.map.rules.noLantern) && look.lantern) {   // noLantern: chương tắt đèn Đăng
      // lửa xanh bằng shader riêng (loại 8, 40-fx; tuần 7 mục 5): I = cường độ, gc = màu quầng, ec = màu tàn lửa; fl do 57-skillfx đặt mỗi khung (denFlick)
      v.flame = addFlame({ x: 0, y: 0, z: 0, size: .17, type: 8, I: 1.9, gc: [.12, .3, .95], ec: [.45, 1.1, 2.6], embers: .3, glow: .8, seed: u.uid * 2.3 });
      v.light = { lI: 9, lx: 0, ly: 0, lz: 0, lCol: 0x5aa8ff, lseed: u.uid, alive: true };
    } else if (look.torch) {
      v.flame = addFlame({ x: 0, y: 0, z: 0, size: .14, embers: .5, glow: .6 });
      v.light = { lI: 6, lx: 0, ly: 0, lz: 0, lCol: 0xff9a50, lseed: u.uid, alive: true };
    }
    UNITS.views.push(v);
  }
}

// Vị trí hiển thị của quân u: ô logic, trừ quân đang bị Ma da kéo trong trận (tuần 8 mục 3) — đứng ô cũ tới lúc kéo, rồi trượt xuống ô nước
// (bv.pull.k 0 → 1, chìm nhẹ giữa đường). tileOf: ô dùng để tính khoảng cách / hướng trong trận.
function unitWorld(S, u, bv) {
  const pl = bv && bv.pull;
  if (pl && pl.uid === u.uid && pl.k < 1) {
    const k = pl.k, a = tileWorld(S, pl.from[0], pl.from[1]), b = tileWorld(S, pl.to[0], pl.to[1]), ya = standY(S, pl.from[0], pl.from[1]), yb = standY(S, pl.to[0], pl.to[1]);
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: ya + (yb - ya) * k - Math.sin(k * PI) * .18 };
  }
  const p = tileWorld(S, u.x, u.y); return { x: p.x, z: p.z, y: standY(S, u.x, u.y) };
}
const unitTile = (u, bv) => bv && bv.pull && bv.pull.uid === u.uid && bv.pull.k < 1 ? bv.pull.from : [u.x, u.y];

// Vòng đế theo phe (16/12): vòng mỏng dưới chân để đọc phe khi quân nhỏ (ta = lam đèn · địch = đỏ · NPC = vàng); hết lượt thì tối đi.
// Một InstancedMesh (1 draw call), dựng lúc cần; chỉ phần vẽ.
const BASE_COL = { ta: [.35, .78, 1], dich: [1, .3, .22], npc: [1, .82, .38] };
function baseRings() {
  if (UNITS.rings) return UNITS.rings;
  const g = new THREE.RingGeometry(.5, .66, 28); g.rotateX(-PI / 2);
  const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false, toneMapped: false });
  const r = new THREE.InstancedMesh(g, m, 96); r.instanceMatrix.setUsage(THREE.DynamicDrawUsage); r.frustumCulled = false; r.renderOrder = 4; r.count = 0;
  r.setColorAt(0, new THREE.Color(1, 1, 1)); R.scene.add(r); UNITS.rings = r; UNITS._m4 = new THREE.Matrix4(); UNITS._c = new THREE.Color(); return r;
}
function actTiles() {   // ô sáng dưới quân còn việc: tấm vuông phẳng hơi nhỏ hơn ô, màu lam đèn, cộng sáng (1 draw call)
  if (UNITS.act) return UNITS.act;
  const g = new THREE.PlaneGeometry(TS * .88, TS * .88); g.rotateX(-PI / 2);
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, .75, 1), transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const r = new THREE.InstancedMesh(g, m, 48); r.instanceMatrix.setUsage(THREE.DynamicDrawUsage); r.frustumCulled = false; r.renderOrder = 3; r.count = 0; R.scene.add(r); UNITS.act = r; return r;
}
function drawUnits(S, t, P) {
  syncUnitViews(S);
  UNITS.torch.length = 0;
  const RG = baseRings(); let rn = 0;
  // Quân ta còn việc (Play.dots, thay chấm xanh trên đầu từ 16/12): ô dưới chân sáng lam, thở nhẹ; cả đội đã đi mà còn việc thì nháy nhanh hơn.
  const work = P && P.S && P.S.phase === 'ta' && !P.over && P.mode !== 'may' && !(Play.busy(P) && !P.anim) ? Play.dots(P) : [], AT = actTiles(); let an = 0;
  const pulse = work.length && Play.allMoved(P) ? .45 + .55 * Math.abs(Math.sin(t * 4)) : .78 + .22 * Math.sin(t * 2.4);
  AT.material.opacity = .5 * pulse;
  const I = KIT.item, bv = Anim.battle(P), cv = Anim.cast(P);   // I: vũ khí / khiên theo tên trong look; bv: trận đang phát, cv: kỹ năng không trận đang phát (GSAP Timeline, 54-anim)
  for (const v of UNITS.views) {
    const u = v.u, look = v.look; v.ol = 0;   // v.ol: độ sáng viền (0 = không viền), đặt lại trước khi vẽ
    // Trong lúc phát lại trận, quân đã về 0 HP vẫn đứng cho tới khi tới đoạn rút lui.
    const inFight = bv && (bv.a === u || bv.d === u), ko = inFight && bv.ko && bv.ko.uid === u.uid ? bv.ko.k : 0;
    if ((u.hp <= 0 && !inFight) || ko >= 1) { if (v.flame) v.flame.on = 0; if (v.light) v.light.alive = false; continue; }
    // Sương (tuần 8 mục 4, 59-suong): quân địch đứng ô phe ta không thấy → không vẽ (đèn giả của Ma trơi vẽ bằng sương tự sáng, không vẽ ở đây).
    if (!fogShow(u)) { v.hidden = true; if (v.flame) v.flame.on = 0; if (v.light) v.light.alive = false; continue; }
    v.hidden = false;
    const cp = G.cs && typeof cutPose === 'function' ? cutPose(u) : null;   // cutscene (58-cut, tuần 10 mục 3b-2): quân không phải phe ta ẩn, nhân vật có pose đi theo Timeline
    if (cp && cp.hide) { if (v.flame) v.flame.on = 0; if (v.light) v.light.alive = false; continue; }
    // Đang đi: tư thế do Timeline đi (54-anim) tính — giữa hai ô, nảy nhẹ khi đổi bậc, quay mặt theo hướng bước.
    const a = Anim.walk(P, u), picked = !a && P.mode === 'chon' && P.unit === u;
    if (cp) { v.x = cp.x; v.z = cp.z; v.y = cp.y; v.yaw = cp.yaw; }
    else if (a) { v.x = a.x; v.z = a.z; v.y = a.y; v.yaw = a.yaw; }
    else { const p = unitWorld(S, u, bv); v.x = p.x; v.z = p.z; v.y = p.y + (picked ? .12 + .08 * Math.sin(t * 6) : 0); }
    v.hx = v.x; v.hy = v.y; v.hz = v.z;   // chỗ đặt nhãn HUD (trước khi lao / chìm)
    // Đánh (Timeline trận, 54-anim): quay mặt vào đối thủ, lao tới + vung vũ khí (rig.atk) rồi lùi về; bên bị trúng giật lùi + chớp,
    // trượt thì né sang bên; rút lui = chìm xuống và mờ dần. Đánh gần lao ~1/3 ô, đánh xa chỉ nhích ~1/8 ô.
    let atk = -1, flinch = 0, flash = 0, crouch = 0, sq = 0;
    if (inFight) {
      const o = bv.a === u ? bv.d : bv.a, q = bv.U[u.uid], [ux, uy] = unitTile(u, bv), [ox, oy] = unitTile(o, bv); v.yaw = Math.atan2(ox - ux, oy - uy);
      const po = unitWorld(S, o, bv), dx = po.x - v.x, dz = po.z - v.z, len = Math.hypot(dx, dz) || 1, n = Math.abs(ox - ux) + Math.abs(oy - uy);
      const reach = q.lunge * (n <= 1 ? .34 : .12) * len / Math.max(1, n), side = q.dodge * .22 * len / Math.max(1, n);
      v.x += dx / len * (reach - side * .4) + dz / len * side; v.z += dz / len * (reach - side * .4) - dx / len * side;
      atk = q.atk; flinch = q.flinch; flash = q.flash; crouch = q.crouch; sq = q.sq;   // T13-9: nén thân bên đánh, co giãn bên bị đánh
      v.y -= ko * 1.6;
      if (bv.pull && bv.pull.uid === u.uid && bv.pull.k > 0 && bv.pull.k < 1) flinch = Math.max(flinch, Math.sin(bv.pull.k * PI) * .9);   // bị kéo: giật ngửa
    }
    // Kỹ năng không trận (tuần 7 mục 2, 57-skillfx): người dùng quay về ô mục tiêu + vung (V.cast như rig.atk); mục tiêu chớp sáng lúc tác động,
    // Trấn (đẩy thật từ tuần 8 mục 2): bị đẩy → trượt sang ô mới; bị chặn → nảy ra ~0,3 ô rồi về ô (va).
    if (cv && !inFight) {
      if (cv.u === u && cv.cast >= 0) { atk = cv.cast; if (cv.x !== u.x || cv.y !== u.y) v.yaw = Math.atan2(cv.x - u.x, cv.y - u.y); }
      if (cv.u === u && cv.skill === 'che_chan' && cv.t < P.cast.ti) {
        const target = skView(cv.tg);
        if (target) {
          const [nx, nz] = chieuFacing(S, v, target), q = Math.sin(PI * cv.t / P.cast.ti);
          v.x += nx * q * TS * .5; v.z += nz * q * TS * .5;
          v.yaw = Math.atan2(nx, nz);
        }
      }
      if (cv.tg === u && cv.u !== u) {
        // Tuần 8 mục 2: bị đẩy sang ô mới (logic đã chốt) → trượt từ ô cũ (pushFx.from) tới ô hiện tại theo slide; chưa tới mốc tác động thì đứng ô cũ.
        const pf = cv.pushFx;
        const slide = cv.skill === 'tran_hoa' ? chieuPushProgress(cv, P.cast) : cv.slide;
        if (pf && pf.moved && slide < 1) {
          const k = Math.max(0, slide), a0 = tileWorld(S, pf.from[0], pf.from[1]), y0 = standY(S, pf.from[0], pf.from[1]);
          v.x = a0.x + (v.x - a0.x) * k; v.z = a0.z + (v.z - a0.z) * k; v.y = y0 + (v.y - y0) * k + Math.sin(k * PI) * .25; flinch = Math.max(flinch, 1 - k);
        }
        const push = cv.skill === 'tran_hoa' && pf && !pf.moved && pf.bump ? Math.sin(slide * PI) : cv.push;
        if (push > 0) { const pu = tileWorld(S, cv.ux, cv.uy), dx = v.x - pu.x, dz = v.z - pu.z, L = Math.hypot(dx, dz) || 1; v.x += dx / L * push * .45 * TS; v.z += dz / L * push * .45 * TS; flinch = push; }
        if (cv.imp) flash = Math.max(flash, (1 - cv.k) * .5);
      }
    }
    // Đã đi: tối và lạnh màu đi (kiểu FE: quân xám = hết lượt). dim nhân vào mọi bộ phận (cả phụ kiện), tint là màu áo.
    let dim = null;
    const spent = u.done && !a && !inFight;
    if (spent) dim = [.3, .32, .38];
    if (ko) { const f = 1 - ko * .8; dim = dim ? dim.map(c => c * f) : [f, f, f]; }
    // Ẩn dưới nước (tuần 8 mục 3, Core.isHidden): chìm xuống dưới mặt nước, tối và ngả xanh; v.sink đổi dần theo khung hình (chỉ để vẽ).
    const hid = Core.isHidden(S, u) ? 1 : 0; v.sink = v.sink == null ? hid : v.sink + (hid - v.sink) * .14;
    if (v.sink > .005) { v.y -= v.sink * 1.05 * (look.scale || 1); const m = [.62, .45, .3]; dim = (dim || [1, 1, 1]).map((c, i) => c * (1 - v.sink * m[i])); }
    const gray = c => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; return [l, l, l]; };   // hết lượt: áo cũng mất màu
    const t0 = look.tint ? (spent ? gray(look.tint) : look.tint) : null, tint = t0 && dim ? t0.map((c, i) => c * dim[i]) : (t0 || dim);
    const breath = Math.sin(t * 1.8 + v.seed) * .04;
    const e = {
      x: v.x, y: v.y, z: v.z, yaw: v.yaw + Math.sin(t * .4 + v.seed) * .08, mv: cp ? cp.mv : a ? 1 : picked ? .25 : 0, ph: t * (a || (cp && cp.mv > .5) ? 9 : 4) + v.seed, atk, flinch, flash, crouch, sq,
      lanternCast: bv?.cur?.s?.from === u.uid && bv.cur.s.wtype === 'lua_den' || cv?.u === u && cv.skill === 'soi',
      scale: (look.scale || 1) * 1.8, tint, dim, lseed: v.seed,
      weapon: look.weapon ? I[look.weapon] : null, wScale: look.weapon === 'greatsword' ? .8 : 1,
      shield: look.shield ? I[look.shield] : null,
      torch: !!(look.torch || (look.lantern && !look.back)), stoop: breath,
    };
    for (const f of LOOK_FLAGS) e[f] = !!look[f];
    if (look.staff) e.staff = true;
    RIGOUT.torch.set(v.x, v.y + 1.6, v.z);
    const busy = work.includes(u) && !a && !inFight;
    if (busy && !cp && !G.cs && !G.rest && !G.title && an < 48) { const p = tileWorld(S, u.x, u.y); UNITS._m4.makeScale(1, 1, 1).setPosition(p.x, standY(S, u.x, u.y) + .035, p.z); AT.setMatrixAt(an++, UNITS._m4); }
    if (!cp && !G.cs && !G.rest && !G.title && rn < 96 && (v.sink || 0) < .3 && ko < .5) {   // vòng đế
      const k = Math.min(1.6, (look.scale || 1) * (v.group === 'yeu' ? 1.1 : 1)) * TS * .55, c = busy ? [.55, .95, 1] : BASE_COL[u.side] || BASE_COL.npc, f = spent || (u.side === 'ta' && !busy && P && P.S && P.S.phase === 'ta') ? .45 : 1;
      UNITS._m4.makeScale(k, 1, k).setPosition(v.x, v.y + .045, v.z); RG.setMatrixAt(rn, UNITS._m4); RG.setColorAt(rn, UNITS._c.setRGB(c[0] * f, c[1] * f, c[2] * f)); rn++;
    }
    if (!cp && !G.cs && !G.rest && !G.title && (v.sink || 0) < .3 && ko < .5) v.ol = spent ? .45 : 1;
    v.draw(e);   // nhóm người / ma / yêu thú (55-hinh-*.js); mỗi hàm đặt RIGOUT.torch = chỗ lửa của quân (đuốc, đèn lồng, ma trơi)
    if (v.flame) {
      const q = RIGOUT.torch, sk = v.sink || 0; v.flame.x = q.x; v.flame.y = q.y; v.flame.z = q.z; v.flame.on = Math.max(0, 1 - sk * 1.6);   // lặn: tắt đốm ma trơi
      v.light.lx = q.x; v.light.ly = q.y + .3; v.light.lz = q.z; v.light.alive = sk < .5; if (sk < .5) UNITS.torch.push(v.light);
    }
  }
  AT.count = an; AT.visible = an > 0; AT.instanceMatrix.needsUpdate = true;
  RG.count = rn; RG.visible = rn > 0; RG.instanceMatrix.needsUpdate = true; if (RG.instanceColor) RG.instanceColor.needsUpdate = true;
}

// Hiệu ứng lúc trúng (tuần 6, GDD 1.1), gọi mỗi bước sau drawUnits. Mốc trúng do Timeline trận báo (Anim.impacts: mỗi đòn đúng một lần).
// Đòn thường: vài tia lửa + tiếng chém nhẹ. Đòn nặng (chí mạng / hạ gục): chớp sáng + vệt chém (đánh gần) hoặc chớp hình sao (đánh xa),
// nhiều tia lửa, tiếng trúng nặng. Chỉ là phần vẽ/âm thanh; tua "Bỏ qua" không có trận nào hiện ra nên không có hiệu ứng.
function battleFX(S, P) {
  for (const h of Anim.impacts(P)) {
    const s = h.s, vt = UNITS.views.find(v => v.u.uid === s.to), vf = UNITS.views.find(v => v.u.uid === s.from);
    if (s.wid === 'sao_truc' && vf) AU.flute(clamp((vf.x - CAM.x) / 14, -1, 1));   // câu sáo của Cuội, trúng hay trượt (80-audio)
    if (!s.hit || !vt || !vf) continue;
    if (s.absorbed && typeof chieuShieldImpact === 'function' && chieuShieldImpact(S, P, s, vt) && !s.damage) continue;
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

