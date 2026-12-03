// ===== Vân Đăng · Hình ảnh tháp đèn (tuần 9 mục 2, GDD 1.1 luật "sống", 3.3, 7) — CHỈ phần vẽ =====
// Đọc S.towers (35-thap) và P.cut (36-play), không ghi gì vào logic, không gọi RNG; mọi chuyển động theo đồng hồ game t → record.js khớp từng khung.
// Không thêm đèn, không thêm draw call: lửa tháp là ngọn lửa sẵn có của ô T (35-board → B.flames), hình phụ đẩy vào lô sprite / nét của 40-fx,
// đèn điểm mượn bể đèn đuốc (UNITS.torch), đom đóm của Linh là THREE.Points sẵn có (58-anhsang, domDomAdd).
//   · Tháp chưa thắp: tắt lửa trên đỉnh (map có khai báo towers; map khác giữ lửa như cũ).
//   · Đang thắp dở: lửa le lói, quầng vàng mờ dưới chân Linh, đom đóm bay xoắn từ Linh lên đỉnh tháp, thêm đom đóm quanh Linh.
//   · Tháp sáng: lửa lớn vàng ấm, quầng trên đỉnh + vòng sáng dưới chân tháp, đèn điểm ấm (sương tan do 59-suong đọc S.lights).
//   · Khoảnh khắc tháp sáng (P.cut): cột sáng vút lên, vòng sáng loang ra tới bán kính xua sương (tối đa 6 ô), đom đóm tụ về Linh.
const THAP = { lights: [], flick: (t, s) => .86 + .1 * Math.sin(t * 6.3 + s) + .04 * Math.sin(t * 17.1 + s * 2.3) };

// Số đom đóm thêm quanh quân u (gọi từ quanSang, 57-skillfx): đang thắp tháp +6, đang phát khoảnh khắc tháp sáng do u thắp +10 (DOMDOM.cap 24).
function thapFireflies(S, P, u) {
  if (!S || !S.towers || !Core.channelOf) return 0;
  if (P && P.cut && P.cut.uid === u.uid) return 10;
  return Core.channelOf(S, u) ? 6 : 0;
}

function thapFX(S, P, t, A, SG) {
  if (!S.towers || !S.towers.length || typeof G === 'undefined' || !G.B) return;
  const B = G.B, cut = P && P.cut;
  let li = 0;
  const pool = (x, y, z, I, col, seed) => { const L = THAP.lights[li] || (THAP.lights[li] = { lI: 0, lx: 0, ly: 0, lz: 0, lCol: col, lseed: seed, alive: true, prio: 2.5 }); li++;
    L.lx = x; L.ly = y; L.lz = z; L.lI = I; L.lCol = col; L.lseed = seed; L.alive = true; UNITS.torch.push(L); };
  for (const tw of S.towers) {
    const i = B.fires.findIndex(f => f.tx === tw.x && f.ty === tw.y), fl = i >= 0 ? B.flames[i] : null, F = i >= 0 ? B.fires[i] : null;
    const p = tileWorld(S, tw.x, tw.y), y0 = standY(S, tw.x, tw.y), top = F ? F.y : y0 + 3, sd = tw.x * 7.7 + tw.y * 3.1, fk = THAP.flick(t, sd);
    const k = cut && cut.x === tw.x && cut.y === tw.y ? Math.min(1, cut.t / cut.dur) : -1;   // tiến trình khoảnh khắc tháp sáng (−1: không phát)
    // Đèn hiệu lớn của map (LT.beacon, 40-fx) đặt ở tháp đầu tiên: theo tháp đó sáng / tắt.
    if (B.beacon && F && Math.abs(B.beacon.x - F.x) < .01 && Math.abs(B.beacon.z - F.z) < .01) LT.beaconOn = tw.lit ? 1 : tw.prog ? .25 : 0;
    if (fl) { fl.on = tw.lit ? 1 : tw.prog ? .35 + .2 * Math.sin(t * 9 + sd) : 0; fl.size = .55 * (tw.lit ? 1.15 + (k >= 0 ? .5 * Math.sin(Math.min(1, k * 2) * PI) : 0) : .7); fl.r = 1; fl.g = tw.lit ? .95 : .8; fl.b = tw.lit ? .75 : .55; }
    if (tw.lit) {
      const g = fk * (1 + (k >= 0 ? 1.4 * (1 - k) : 0));
      A.push(p.x, top + .2, p.z, 3.2 * g, 3.2 * g, 0, 0, 1.5, 1.05, .42, .55, 2, 0, 0, 0);             // quầng vàng ấm trên đỉnh
      A.push(p.x, top + .2, p.z, .5, .5, 0, 0, 3, 2.5, 1.4, .9, 0, 0, 0, 0);                          // lõi sáng
      A.push(p.x, y0 + .35, p.z, TS * 2.6, TS * 2.6, 0, 0, .9 * g, .62 * g, .22 * g, .6, 2, 0, 0, 1);  // vòng sáng dưới chân tháp
      pool(p.x, top + .4, p.z, 16 * g, 0xffb85a, sd);
    } else if (tw.prog) {
      A.push(p.x, top + .1, p.z, 1.4 * fk, 1.4 * fk, 0, 0, .9, .6, .25, .4, 2, 0, 0, 0);
      pool(p.x, top + .3, p.z, 5 * fk, 0xffa040, sd);
    }
    // Đang thắp dở: đom đóm bay xoắn từ Linh lên đỉnh tháp + quầng vàng dưới chân người thắp.
    const by = tw.prog && !tw.lit ? UNITS.views.find(v => v.u.uid === tw.by && v.u.hp > 0) : null;
    if (by) {
      const b = .7 + .3 * Math.sin(t * 2.2 + sd);
      A.push(by.x, by.y + .1, by.z, TS * 1.8, TS * 1.8, 0, 0, .7 * b, .5 * b, .14 * b, .6, 2, 0, 0, 1);
      thapStream(A, by.x, by.y + .9, by.z, p.x, top, p.z, t, sd, 8, 1);
    }
    if (k >= 0) thapBurst(A, SG, S, tw, p, y0, top, k, t, sd);
  }
  for (let j = li; j < THAP.lights.length; j++) THAP.lights[j].alive = false;
}
// Dòng đom đóm từ (ax,ay,az) lên (bx,by,bz): n đốm, mỗi đốm đi theo pha riêng, quỹ đạo xoắn hẹp dần, mờ ở hai đầu.
function thapStream(A, ax, ay, az, bx, by, bz, t, sd, n, k) {
  for (let i = 0; i < n; i++) {
    const q = ((t * .42 + i / n + sd * .013) % 1 + 1) % 1, a = q * 9 + i * 2.4 + t * 1.3, r = .55 * (1 - q) + .12;
    const x = ax + (bx - ax) * q + Math.cos(a) * r, z = az + (bz - az) * q + Math.sin(a) * r, y = ay + (by - ay) * (q * q * (3 - 2 * q)) + Math.sin(q * PI) * .6;
    const al = Math.sin(q * PI) * k * (.7 + .3 * Math.sin(t * 13 + i));
    A.push(x, y, z, .16, .16, 0, 0, 2.6, 2, .6, al, 0, 0, 0, 0);
    A.push(x, y, z, .6, .6, 0, 0, .9, .6, .15, al * .5, 2, 0, 0, 0);
  }
}
// Khoảnh khắc tháp sáng (k: 0 → 1): cột sáng vút lên rồi mờ, vòng sáng loang ra tới bán kính xua sương (tối đa 6 ô), đom đóm tụ từ đỉnh tháp toả ra.
function thapBurst(A, SG, S, tw, p, y0, top, k, t, sd) {
  const up = Math.min(1, k * 3), fade = 1 - Math.max(0, (k - .55) / .45);
  for (let j = 0; j < 6; j++) { const h0 = top + j * 1.6 * up, h1 = top + (j + 1) * 1.6 * up, w = .22 * (1 - j / 7);   // cột sáng
    SG.push(p.x, h0, p.z, w, p.x, h1, p.z, w * .8, 2.6, 2, .9, .7 * fade * (1 - j / 7)); }
  A.push(p.x, top + 2.5 * up, p.z, 6 * up, 6 * up, 0, 0, 1.4, 1, .45, .5 * fade, 2, 0, 0, 0);
  const R = (Math.min(tw.r, 6) + .5) * TS * Math.min(1, k * 1.6), N = 28;   // vòng loang trên mặt đất
  for (let i = 0; i < N; i++) { const a = i / N * TAU + sd, x = p.x + Math.cos(a) * R, z = p.z + Math.sin(a) * R;
    A.push(x, y0 + .3, z, TS * 1.1, TS * 1.1, 0, 0, 1.2, .85, .3, .55 * fade, 2, 0, 0, 1); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .6, rr = 1.2 + 3 * k;   // đom đóm toả ra từ đỉnh tháp
    A.push(p.x + Math.cos(a) * rr, top - k * 1.5 + Math.sin(t * 3 + i) * .3, p.z + Math.sin(a) * rr, .18, .18, 0, 0, 2.6, 2, .6, fade, 0, 0, 0, 0); }
}
