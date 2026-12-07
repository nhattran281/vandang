// ===== Vân Đăng · Sương ma & ánh sáng (tuần 8 mục 4, GDD 3.3, 8, 9.2) =====
// Logic thuần, tất định, không gọi RNG, không THREE/DOM. Gắn thêm hàm vào Core (cần 34-core + 35-status).
// Bật bằng luật chương rules.fog (data/chapters.json, hoặc rules của map thử): true = sương (Ch.4) · 'nhe' = sương nhẹ (Ch.5) · 'toi' = tối hoàn toàn (Ch.7).
// Mức sương ở data/terrain.json → fog.levels (tầm nhìn gốc). Không có sương thì mọi hàm ở đây trả "thấy hết" → Ch.1–3 không đổi gì.
//
// Tầm nhìn (lưới theo PHE, visionGrid):
//   - Mỗi quân còn sống của phe (và phe bạn: ta + NPC) thấy các ô có khoảng cách ô ≤ tầm nhìn = gốc của mức sương + u.vision (mẫu)
//     + vision của ô đang đứng (núi +1, data/terrain.json).
//   - Ô có cờ cheTamNhin (rừng): chỉ thấy khi đứng kề (≤ fog.coverRange), trừ khi ô được soi.
//   - Ô được nguồn sáng THẬT soi (Core.litAt: Soi, đuốc / tháp của map, đèn lồng Đăng — u.light) = MỌI PHE đều thấy (sương bị xua).
//     → đèn lồng của Đăng cũng làm địch thấy Đăng ("ánh sáng gọi quái").
//   - Đèn giả của Ma trơi (trait den_gia, fakeLights): nhìn như đèn nhưng KHÔNG xua sương, không cho ai thấy gì; ô của nó bị đèn thật soi thì tắt.
// Biết (knownBy) = quân phe bạn, hoặc quân đứng ô phe đó đang thấy (kể cả Ma da đang lặn — thấy gợn nước): dùng cho rủi ro ô đứng của AI.
// Thấy rõ (seenBy) = biết + không ẩn nước (Core.isHidden): mới nhắm / dự báo / đánh / dùng kỹ năng được (người chơi lẫn AI).
// Ô đã khám phá (phe ta): S.explored = chuỗi '0'/'1' dài w×h (lưu tạm giữ nguyên); chỉ để vẽ sương mỏng / dày (59-suong).
// Bị chặn (walkPath): đường đi đụng quân địch chưa thấy thì dừng ở ô trống trước đó (kiểu FE); dùng cho cả quân ta lẫn quân máy.
Object.assign(Core, (() => {
  const FOES = { ta: ['dich'], dich: ['ta', 'npc'], npc: ['dich'] };   // giống 36-play / 37-skills / 38-ai
  const hostile = (a, b) => (FOES[a] || []).includes(b);
  const DEF_LEVELS = { suong: { vision: 3 }, nhe: { vision: 4 }, toi: { vision: 1 } };

  // Mức sương đang bật: null (không sương) | { id, vision, coverRange, cover }.
  function fogCfg(S, data) {
    const f = S && S.rules && S.rules.fog; if (!f) return null;
    const F = (data && data.terrain && data.terrain.fog) || {}, id = f === true ? 'suong' : f;
    const L = Object.assign({}, DEF_LEVELS[id] || DEF_LEVELS.suong, (F.levels || {})[id]);
    return { id, vision: L.vision | 0, coverRange: F.coverRange != null ? F.coverRange : 1, cover: F.cover || 'cheTamNhin' };
  }
  const fogOn = S => !!(S && S.rules && S.rules.fog);

  const lanternNight = S => S.rules?.fog === 'dem_den';
  const lampRadius = (u, data) => {
    const night = data.terrain.fog.levels.dem_den;
    return u.side === 'dich' ? night.guardLamp : night.allyLamp;
  };
  const inLamp = (u, x, y, data) => Math.abs(u.x - x) + Math.abs(u.y - y) <= lampRadius(u, data);
  function patrolContacts(S, path, data) {
    if (!lanternNight(S) || !path) return [];
    return S.units.filter(u => u.side === 'dich' && u.hp > 0).flatMap(guard => {
      const at = path.slice(1).findLast(([x, y]) => inLamp(guard, x, y, data));
      return at ? [{ guard, at }] : [];
    });
  }
  function alertPatrol(S, path, data) {
    const contacts = patrolContacts(S, path, data);
    for (const { guard, at } of contacts) { guard.lastLampSight = at; guard.awake = true; }
    return contacts.length > 0;
  }
  function lanternGrid(S, side, data, over, watcher) {
    const g = new Uint8Array(S.w * S.h);
    const stamp = (cx, cy, r) => {
      for (let y = Math.max(0, cy - r); y <= Math.min(S.h - 1, cy + r); y++) {
        const dx = r - Math.abs(y - cy), row = y * S.w;
        g.fill(1, row + Math.max(0, cx - dx), row + Math.min(S.w, cx + dx + 1));
      }
    };
    for (const u of S.units) {
      if (u.hp <= 0 || side === 'dich' && (u.side !== 'dich' || watcher && u !== watcher)) continue;
      const at = over?.uid === u.uid ? over : u;
      stamp(at.x, at.y, lampRadius(u, data));
    }
    if (side !== 'dich') for (const l of S.lights || []) stamp(l.x, l.y, l.r);
    return g;
  }

  // Đèn giả của Ma trơi: [{ x, y, r, uid, side }] — quân còn sống mang trait den_gia, ô của nó không bị đèn thật soi. Không sương thì rỗng.
  function fakeLights(S) {
    if (!fogOn(S)) return [];
    const out = [];
    for (const u of S.units) {
      if (u.hp <= 0) continue;
      const tr = Core.traitOf(u, 'den_gia'); if (!tr) continue;
      if (Core.litAt(S, u.x, u.y)) continue;   // đèn thật xua đèn giả
      out.push({ x: u.x, y: u.y, r: tr.radius | 0, uid: u.uid, side: u.side });
    }
    return out;
  }

  // Lưới tầm nhìn của phe side: Uint8Array w×h (1 = thấy). Không sương: null (= thấy hết).
  // over = { uid, x, y } (tuỳ chọn): coi quân uid như đang đứng ở (x, y) — phần vẽ dùng cho quân đang đi (không ghi vào S).
  function visionGrid(S, side, data, over, watcher) {
    if (lanternNight(S)) return lanternGrid(S, side, data, over, watcher);
    const C = fogCfg(S, data); if (!C) return null;
    const g = new Uint8Array(S.w * S.h), T = data.terrain.tiles;
    const cover = i => { const t = T[S.tiles[i].c]; return !!(t && (t.flags || []).includes(C.cover)); };
    for (let i = 0; i < S.w * S.h; i++) if (Core.litAt(S, i % S.w, (i / S.w) | 0)) g[i] = 1;
    for (const u of S.units) {
      if (u.hp <= 0 || !(u.side === side || !hostile(side, u.side) && !hostile(u.side, side))) continue;
      const ux = over && over.uid === u.uid ? over.x : u.x, uy = over && over.uid === u.uid ? over.y : u.y;
      const t = T[Core.tile(S, ux, uy).c] || {}, r = Math.max(1, C.vision + (u.vision | 0) + (t.vision | 0));
      for (let y = Math.max(0, uy - r); y <= Math.min(S.h - 1, uy + r); y++)
        for (let x = Math.max(0, ux - r); x <= Math.min(S.w - 1, ux + r); x++) {
          const d = Math.abs(x - ux) + Math.abs(y - uy), i = y * S.w + x;
          if (d > r || g[i]) continue;
          if (d > C.coverRange && cover(i)) continue;   // rừng: chỉ lộ khi kề bên
          g[i] = 1;
        }
    }
    return g;
  }
  const friendOf = (side, o) => !hostile(side, o.side);
  // Phe side có biết vị trí quân o không (kể cả đang lặn). grid: lưới đã tính sẵn (tránh tính lại trong vòng lặp).
  function knownBy(S, side, o, data, grid) {
    if (!o || o.hp <= 0) return false;
    if (friendOf(side, o) || !fogOn(S)) return true;
    const g = grid !== undefined ? grid : visionGrid(S, side, data);
    return !g || !!g[o.y * S.w + o.x];
  }
  // Thấy rõ để nhắm / dự báo: biết + không ẩn nước.
  const seenBy = (S, side, o, data, grid) => knownBy(S, side, o, data, grid) && (friendOf(side, o) || !Core.isHidden(S, o));
  // u nhắm được o không (đánh / kỹ năng): o là địch của u và u thấy rõ o.
  const canTarget = (S, u, o, data, grid) => seenBy(S, u.side, o, data, grid);

  // Ô đã khám phá của phe ta: thêm các ô đang thấy. Không sương: không làm gì. Trả về S.
  function fogExplore(S, data) {
    const g = visionGrid(S, 'ta', data); if (!g) return S;
    const n = S.w * S.h; let e = typeof S.explored === 'string' && S.explored.length === n ? S.explored.split('') : new Array(n).fill('0');
    for (let i = 0; i < n; i++) if (g[i]) e[i] = '1';
    S.explored = e.join('');
    return S;
  }
  const explored = (S, x, y) => !fogOn(S) || (typeof S.explored === 'string' && S.explored[y * S.w + x] === '1');

  // Đi theo path của u: dừng trước quân địch đầu tiên chặn đường (quân chưa thấy lúc chọn đường). Ô dừng phải trống (không quân, không rương
  // với quân đi đất); không thì lùi tiếp — ô xuất phát luôn dừng được. Trả về { path, ambush: uid | null }. Không đổi trạng thái.
  function walkPath(S, u, path) {
    if (!path || path.length < 2) return { path, ambush: null };
    let cut = path.length, by = null;
    for (let k = 1; k < path.length; k++) {
      const o = Core.unitAt(S, path[k][0], path[k][1]);
      if (o && o !== u && (FOES[u.side] || []).includes(o.side)) { cut = k; by = o.uid; break; }
    }
    if (by == null) return { path, ambush: null };
    let end = cut - 1;
    const free = k => { const [x, y] = path[k], o = Core.unitAt(S, x, y); return k === 0 || (!(o && o !== u) && !(u.moveType !== 'bay' && Core.chestAt(S, x, y))); };
    while (end > 0 && !free(end)) end--;
    return { path: path.slice(0, end + 1), ambush: by };
  }

  // Nguồn sáng hút quân phe side khi không thấy địch nào (AI, tuần 8 mục 4): đèn của phe địch (Soi, đèn lồng) + đèn giả của phe địch
  // (Ma trơi nhử). Đèn của map (không chủ) không hút. Trả về [[x, y], ...] theo thứ tự S.lights rồi S.units (tất định).
  function attractors(S, side) {
    if (!fogOn(S)) return [];
    const out = [], owner = uid => S.units.find(o => o.uid === uid);
    for (const l of S.lights || []) { const o = l.uid != null ? owner(l.uid) : null; if (o && hostile(side, o.side)) out.push([l.x, l.y]); }
    for (const u of S.units) if (u.hp > 0 && u.light > 0 && hostile(side, u.side)) out.push([u.x, u.y]);
    for (const f of fakeLights(S)) if (hostile(side, f.side)) out.push([f.x, f.y]);
    return out;
  }

  return { lanternNight, lampRadius, patrolContacts, alertPatrol, fogCfg, fogOn, fakeLights, visionGrid, knownBy, seenBy, canTarget, fogExplore, explored, walkPath, attractors };
})());
