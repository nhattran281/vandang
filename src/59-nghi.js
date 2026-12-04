// ===== Vân Đăng · Cảnh tạm của Nghỉ chân (GDD 9.3, tuần 10 mục 4) — CHỈ phần vẽ =====
// Dùng lại bàn cờ có sẵn (data/nghi_chan.json → scenes); cảnh 3D riêng làm tuần 11. Ở đây chỉ thêm: đống lửa (sprite + một đèn điểm mượn bể
// đuốc) và, ở Làng, đèn lồng của dân đã giữ được (Save.lanterns). Mọi chuyển động theo đồng hồ game t, không RNG; không thêm draw call.
const NGHIV = { light: { lI: 0, lx: 0, ly: 0, lz: 0, lCol: 0xff9a3c, lseed: 4.2, alive: false, prio: 3 } };
function restScene() { const r = G.rest && Save.restById(G.rest.id, DATA); return r ? DATA.nghi_chan.scenes[r.scene] : null; }
function restFX(S, t, A) {
  const sc = restScene(); if (!sc) return;
  const at = sc.fire || sc.center, p = tileWorld(S, at[0], at[1]), y = standY(S, at[0], at[1]), fk = THAP.flick(t, 4.2);
  if (sc.fire) {
    for (let i = 0; i < 16; i++) {   // lưỡi lửa: đốm bốc lên, nhỏ dần
      const q = (t * (1.1 + (i % 3) * .25) + i / 16) % 1, a = i * 2.39, r = .34 * (1 - q);
      A.push(p.x + Math.cos(a) * r, y + .12 + q * 1.25, p.z + Math.sin(a) * r, .5 * (1 - q) + .1, .5 * (1 - q) + .1, 0, 0, 2.8, 1.5 - q, .3, Math.sin(Math.min(1, q * 1.4) * PI), 2, 0, 0, 0);
    }
    A.push(p.x, y + .3, p.z, .9 * fk, .9 * fk, 0, 0, 3, 1.8, .5, .9, 2, 0, 0, 0);
    A.push(p.x, y + .08, p.z, TS * 3.4 * fk, TS * 3.4 * fk, 0, 0, 1, .55, .18, .65, 2, 0, 0, 1);
    const L = NGHIV.light; L.lx = p.x; L.ly = y + 1; L.lz = p.z; L.lI = 22 * fk; L.alive = true; UNITS.torch.push(L);
  }
  const r = Save.restById(G.rest.id, DATA);
  if (r.kind === 'lang' && G.campaign) {   // đèn lồng của dân treo quanh sân (tối đa 14)
    const n = Math.min(14, Save.lanterns(G.campaign));
    for (let i = 0; i < n; i++) {
      const a = i / Math.max(1, n) * TAU + .3, rr = TS * (2.1 + (i % 2) * .5), x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, f = .85 + .15 * Math.sin(t * 5 + i * 2.4);
      const c = i % 3 === 1 ? [1, .32, .2] : i % 3 === 2 ? [1, .55, .2] : [1, .78, .32], h = y + 1.5 + Math.sin(t * 1.7 + i) * .05;
      A.push(x, h, z, .5 * f, .5 * f, 0, 0, c[0] * 1.7, c[1] * 1.7, c[2] * 1.7, .95, 2, 0, 0, 0);
      A.push(x, h, z, 1.7 * f, 1.7 * f, 0, 0, c[0] * .4, c[1] * .4, c[2] * .4, .7, 2, 0, 0, 0);
    }
  }
}
// Camera đứng ở cảnh nghỉ (gọi trong updateCamera, trước cutscene): nhìn phía Nam đống lửa một chút để người ngồi nằm trên hàng nút.
function restCamera() {
  const sc = restScene(); if (!sc) return;
  const at = sc.fire || sc.center, portrait = R.dw < R.dh, p = tileWorld(G.map, at[0], at[1] + (portrait ? 1.5 : .8));
  CAM.man = false; CAM.x = CAM.sx = CAM.fx = p.x; CAM.z = CAM.sz = CAM.fz = p.z; CAM.zoom = portrait ? 2.1 : 1.7;
}
