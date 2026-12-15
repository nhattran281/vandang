// ===== Vân Đăng · Vật phẩm trong trận + quan tiền (GDD 5.5, 2.1, 2.7, 3.3; tuần 9 mục 3) =====
// Logic thuần: không THREE, không DOM, không gọi RNG (dùng vật phẩm luôn tất định). Gắn thêm hàm vào Core (cần 34-core, 35-status).
// Dữ liệu: data/items.json. Đơn vị có u.items = [id vật phẩm] (tối đa items.bagMax, mỗi món dùng 1 lần) ngoài túi vũ khí (u.inventory).
// Hành động Vật phẩm thay Đánh: phần chơi gọi Core.useItem rồi đặt u.done = true; dùng rồi không Hoàn tác.
// Hiệu ứng theo khung effects của kỹ năng (37-skills): heal { amount } hồi cố định · cure { count, order } giải trạng thái nhóm 'status'
//   (data/status.json) theo thứ tự order · light { radius, turns } cắm đuốc = nguồn sáng S.lights { kind:'duoc', until } (Core.litAt, sương 35-suong;
//   phần vẽ 59-suong vẽ đuốc + lửa cho mọi đèn kind 'duoc'). Thời hạn như Soi: until = S.turn + turns, tắt ở đầu lượt ta có S.turn ≥ until.
// Rơi đồ: quân phe khác mang vật phẩm (roster { tpl, items }) bị quân ta hạ → Core.dropItems (gọi từ 35-status afterFight, cả khi hạ bằng kỹ năng).
// Quan tiền: rương ghi { "tien": N } trong roster C (34-core loadMap → chest.money) — mở thì u.loot nhận { tien: N } (đạo tặc lấy / bị thu hồi
//   như đồ thường), cuối chương cộng vào C.money (39-save finishChapter). Không rơi tiền khi hạ địch thường.
Object.assign(Core, (() => {
  const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
  const FOES = { ta: ['dich'], dich: ['ta', 'npc'], npc: ['dich'] };
  const hostile = (a, b) => (FOES[a.side] || []).includes(b.side);
  const TARGETS = ['ally', 'tile', 'foe'], EFFECTS = ['heal', 'cure', 'light', 'throw'];
  const itemsOf = data => (data && data.items && data.items.items) || {};
  const itemDef = (id, data) => itemsOf(data)[id] || null;
  const isItem = (id, data) => typeof id === 'string' && !!itemDef(id, data);   // vật phẩm dùng trong trận (không phải vũ khí / vật phẩm thăng)
  const bagMax = data => (data && data.items && data.items.bagMax) || 4;
  const isMoney = it => !!(it && typeof it === 'object' && Number.isInteger(it.tien));
  const bag = u => u.items || [];

  // Ô / đơn vị hợp lệ cho vật phẩm id khi u đứng ở opts.from (mặc định ô hiện tại). Trả về [{ x, y, unit? }] theo thứ tự đọc (tất định).
  //   ally: đồng minh còn sống (không thù địch; chính mình nếu range min = 0) mà vật phẩm có tác dụng (heal: còn thiếu máu; cure: có trạng thái giải được).
  //   tile: ô trong map đi được với quân bộ, không có rương, chưa có đuốc.
  function itemTargets(S, u, id, data, opts) {
    const k = itemDef(id, data); if (!k) return [];
    const [fx, fy] = (opts && opts.from) || [u.x, u.y], [lo, hi] = k.range, out = [];
    for (let y = Math.max(0, fy - hi); y <= Math.min(S.h - 1, fy + hi); y++)
      for (let x = Math.max(0, fx - hi); x <= Math.min(S.w - 1, fx + hi); x++) {
        const d = dist(fx, fy, x, y); if (d < lo || d > hi) continue;
        if (k.target === 'tile') {
          const T = Core.terrainOf(S, x, y, data);
          if (!T || T.cost.bo == null || Core.chestAt(S, x, y) || (S.lights || []).some(l => l.kind === 'duoc' && l.x === x && l.y === y)) continue;
          out.push({ x, y }); continue;
        }
        const o = (x === fx && y === fy) ? u : Core.unitAt(S, x, y);
        if (k.target === 'foe') { if (o && o !== u && o.hp > 0 && !o.escaped && !o.sub && hostile(u, o)) out.push({ x, y, unit: o }); continue; }   // ném (Khối sắt, 35-phepxua)
        if (!o || o.hp <= 0 || (o === u && (x !== fx || y !== fy)) || hostile(u, o) || (Core.isHeld && Core.isHeld(o))) continue;   // bị giữ (tuần 10 mục 2): không dùng lên được
        if (!useful(k, o, data)) continue;
        out.push({ x, y, unit: o });
      }
    return out;
  }
  // Vật phẩm có tác dụng gì lên o không (để lọc mục tiêu: không cho uống thuốc khi đầy máu).
  function useful(k, o, data) {
    return k.effects.some(e => e.type === 'heal' ? o.hp < o.stats.hp : e.type === 'cure' ? curable(e, o, data).length > 0 : false);
  }
  // Trạng thái e (cure) giải được trên o, theo thứ tự order, tối đa count.
  function curable(e, o, data) {
    const ST = (data.status && data.status.statuses) || {}, have = (o.statuses || []).map(s => s.id);
    const order = (e.order || Object.keys(ST)).filter(id => (ST[id] || {}).group === 'status' && have.includes(id));
    return order.slice(0, e.count || 1);
  }
  const healOf = (e, o) => o && o.hp > 0 ? Math.max(0, Math.min(o.stats.hp - o.hp, e.amount | 0)) : 0;

  // Dự báo (không đổi trạng thái; bảng dự báo / AI): { item, heal?, cure?: [id], light?: { radius, turns } }.
  function itemForecast(S, u, id, x, y, data) {
    const k = itemDef(id, data), tg = Core.unitAt(S, x, y), out = { item: id };
    if (!k) return out;
    for (const e of k.effects) {
      if (e.type === 'heal') out.heal = healOf(e, tg);
      if (e.type === 'cure') out.cure = tg ? curable(e, tg, data) : [];
      if (e.type === 'light') out.light = { radius: e.radius | 0, turns: e.turns | 0 };
      if (e.type === 'throw' && tg && Core.throwPreview) Object.assign(out, Core.throwPreview(S, id, tg, e, data));   // { dmg, rite }
    }
    return out;
  }

  // Dùng vật phẩm id (món đầu tiên cùng id trong túi u) lên ô (x,y). Không gọi RNG.
  // Trả về { ok:false, code, error } (không đổi gì) hoặc { ok:true, item, x, y, target, left, effects:[...] }:
  //   heal { target, amount, hp } · cure { target, cured:[id], statuses:[sự kiện 'off'] } · light { x, y, radius, until }.
  function useItem(S, u, id, x, y, data) {
    const k = itemDef(id, data);
    if (!k) return { ok: false, code: 'unknown', error: `vật phẩm lạ '${id}'` };
    const i = bag(u).indexOf(id);
    if (i < 0) return { ok: false, code: 'notOwned', error: `${u.tpl} không mang ${id}` };
    if (u.hp <= 0) return { ok: false, code: 'dead', error: 'quân đã ngã' };
    if (!itemTargets(S, u, id, data).some(t => t.x === x && t.y === y)) return { ok: false, code: 'badTarget', error: `ô (${x},${y}) không phải mục tiêu hợp lệ của ${id}` };
    u.items.splice(i, 1); if (!u.items.length) delete u.items;
    if (u.sub) delete u.sub;   // hành động = lộ mình (ẩn nước, tuần 8 mục 3)
    const tg = Core.unitAt(S, x, y), effects = [];
    for (const e of k.effects) {
      if (e.type === 'throw') { const r = Core.throwItem(S, u, id, tg, e, data); effects.push(...r.effects); if (r.keep) (u.items = u.items || []).push(r.keep); continue; }   // ném hụt: sắt nguội lại, không mất
      if (e.type === 'heal') { const amount = healOf(e, tg); tg.hp += amount; effects.push({ type: 'heal', target: tg.uid, x, y, applied: amount > 0, amount, hp: tg.hp }); }
      else if (e.type === 'cure') {
        const cured = curable(e, tg, data).filter(c => Core.removeStatus(tg, c));
        effects.push({ type: 'cure', target: tg.uid, x, y, applied: cured.length > 0, cured, statuses: cured.map(c => ({ uid: tg.uid, id: c, kind: 'off' })) });
      } else if (e.type === 'light') {
        const until = (S.turn | 0) + (e.turns | 0);
        (S.lights = S.lights || []).push({ x, y, r: e.radius | 0, until, kind: 'duoc' });   // không có chủ: đuốc cắm không hút quân (35-suong fakeLights)
        effects.push({ type: 'light', x, y, applied: true, radius: e.radius | 0, until });
      }
    }
    if (Core.refreshAuras) Core.refreshAuras(S);
    return { ok: true, item: id, x, y, target: tg ? tg.uid : null, left: bag(u).length, effects };
  }

  // Nhận một món từ rương / thu hồi vào túi vật phẩm nếu là vật phẩm dùng trong trận và túi còn chỗ. Trả về true nếu đã vào túi.
  function stowItem(u, it, data) {
    if (!isItem(it, data) || bag(u).length >= bagMax(data)) return false;
    (u.items = u.items || []).push(it); return true;
  }

  // Rơi đồ (tuần 9 mục 3): k (phe ta) hạ v (phe khác) đang mang vật phẩm → từng món vào túi k nếu còn chỗ, đầy thì k.loot (kho đồ cuối chương).
  // Trả về { uid: k, from: v, items, bag: [vào túi], loot: [vào u.loot] } hoặc null. Không gọi RNG.
  function dropItems(S, k, v, data) {
    if (!k || k.side !== 'ta' || !v || v.side === 'ta' || !(v.items || []).length) return null;
    const items = v.items.splice(0), bagged = [], looted = []; delete v.items;
    for (const it of items) { if (stowItem(k, it, data)) bagged.push(it); else { (k.loot = k.loot || []).push(it); looted.push(it); } }
    return { uid: k.uid, from: v.uid, items, bag: bagged, loot: looted };
  }

  // Kiểm tra items.json + túi vật phẩm của mẫu đơn vị + nội dung rương (roster C của map và chương) + thưởng chương. Trả về mảng lỗi.
  function validateItems(data) {
    const errs = [], D = data.items;
    if (!D) return ['thiếu data/items.json'];   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
    const I = D.items || {}, ST = (data.status && data.status.statuses) || {};
    if (!(Number.isInteger(D.bagMax) && D.bagMax >= 1)) errs.push('items.bagMax phải là số nguyên ≥ 1');
    if (!(D.sellRate >= 0 && D.sellRate <= 1)) errs.push('items.sellRate phải trong 0–1');
    const promo = (data.classes && data.classes.promotion && data.classes.promotion.items) || {};
    for (const id in I) {
      const k = I[id], p = `vật phẩm ${id}`;   // [dev]
      if (data.weapons && data.weapons.items[id]) errs.push(`${p}: trùng id với vũ khí`);
      if (promo[id]) errs.push(`${p}: trùng id với vật phẩm thăng class`);
      if (!(Number.isInteger(k.price) && k.price > 0)) errs.push(`${p}: price phải là số nguyên > 0`);
      if (!TARGETS.includes(k.target)) errs.push(`${p}: target phải là ${TARGETS.join('/')}`);
      if (!Array.isArray(k.range) || !(k.range[0] >= 0 && k.range[1] >= k.range[0] && k.range[1] <= 4)) errs.push(`${p}: range phải là [min, max], 0 ≤ min ≤ max ≤ 4`);
      if (!Array.isArray(k.effects) || !k.effects.length) errs.push(`${p}: thiếu effects`);
      for (const e of k.effects || []) {
        if (!EFFECTS.includes(e.type)) { errs.push(`${p}: loại hiệu ứng lạ '${e.type}' (${EFFECTS.join('/')})`); continue; }
        if (e.type === 'heal' && !(Number.isInteger(e.amount) && e.amount > 0 && k.target === 'ally')) errs.push(`${p}: heal cần amount > 0 và target ally`);
        if (e.type === 'cure' && (!(e.count >= 1) || k.target !== 'ally' || (e.order || []).some(s => !ST[s] || ST[s].group !== 'status'))) errs.push(`${p}: cure cần count ≥ 1, target ally, order là trạng thái nhóm status`);
        if (e.type === 'throw' && !(Number.isInteger(e.damage) && e.damage >= 0 && k.target === 'foe')) errs.push(`${p}: throw cần damage ≥ 0 và target foe`);
        if (e.type === 'light' && !(Number.isInteger(e.radius) && e.radius >= 0 && Number.isInteger(e.turns) && e.turns >= 1 && k.target === 'tile')) errs.push(`${p}: light cần radius ≥ 0, turns ≥ 1, target tile`);
      }
      for (const f of ['heatTo', 'coolTo']) if (k[f] !== undefined && !I[k[f]]) errs.push(`${p}: ${f} '${k[f]}' không phải vật phẩm`);
      if (k.fx !== undefined && !(data.skills && data.skills.skills[k.fx])) errs.push(`${p}: fx '${k.fx}' không phải kỹ năng`);
      for (const l in data.i18n || {}) if (!data.i18n[l]['item.' + id]) errs.push(`${p}: i18n ${l} thiếu 'item.${id}'`);
    }
    if (!(Number.isInteger(D.weaponMax) && D.weaponMax >= 2)) errs.push('items.weaponMax phải là số nguyên ≥ 2');
    const W = (data.weapons && data.weapons.items) || {};
    for (const s in D.shops || {}) for (const id of (D.shops[s].items || [])) if (!I[id] && !(W[id] && W[id].price > 0)) errs.push(`cửa hàng ${s}: '${id}' không phải vật phẩm / vũ khí có price`);   // [dev]
    for (const id in W) if (W[id].price !== undefined && !(Number.isInteger(W[id].price) && W[id].price > 0)) errs.push(`vũ khí ${id}: price phải là số nguyên > 0`);   // [dev]
    // Vật phẩm mang sẵn trong roster (map / chương): { tpl, items: [...] } — rơi cho quân ta khi bị hạ.
    const bagOk = (roster, where) => { for (const c in roster || {}) if (c !== 'C') (roster[c] || []).forEach((e, i) => {
      if (e && typeof e === 'object' && e.items !== undefined && !(Array.isArray(e.items) && e.items.length <= D.bagMax && e.items.every(id => I[id]))) errs.push(`${where} roster.${c}[${i}]: items phải là mảng ≤ ${D.bagMax} vật phẩm`);   // [dev]
    }); };
    for (const id in data.maps || {}) bagOk(data.maps[id].roster, `map ${id}`);
    for (const ch of (data.chapters && data.chapters.chapters) || []) bagOk(ch.roster, `chương ${ch.id}`);   // [dev]
    for (const t in data.units.templates) {
      const L = data.units.templates[t].items; if (L === undefined) continue;
      if (!Array.isArray(L) || L.length > D.bagMax || L.some(id => !I[id])) errs.push(`mẫu ${t}: items phải là mảng ≤ ${D.bagMax} vật phẩm có trong items.json`);
    }
    // Đồ trong rương: vũ khí · vật phẩm · vật phẩm thăng class · { tien: N } (N nguyên > 0).
    const chestOk = e => isMoney(e) ? e.tien > 0 : typeof e === 'string' && !!(I[e] || promo[e] || (data.weapons && data.weapons.items[e]));
    const chk = (roster, where) => ((roster || {}).C || []).forEach((e, i) => { if (!chestOk(e)) errs.push(`${where} roster.C[${i}]: đồ lạ ${JSON.stringify(e)}`); });
    for (const id in data.maps || {}) chk(data.maps[id].roster, `map ${id}`);
    for (const ch of (data.chapters && data.chapters.chapters) || []) {
      if (ch.roster) chk(ch.roster, `chương ${ch.id}`);   // [dev]
      if (ch.reward !== undefined) {
        const R = ch.reward;
        if (!R || typeof R !== 'object' || (R.tien !== undefined && !(Number.isInteger(R.tien) && R.tien >= 0)) || (R.items || []).some(id => !I[id] && !promo[id])) errs.push(`chương ${ch.id}: reward phải là { tien?: số nguyên ≥ 0, items?: [vật phẩm] }`);
      }
    }
    return errs;
  }

  return { itemDef, isItem, bagMax, isMoney, itemTargets, itemForecast, useItem, stowItem, dropItems, validateItems };
})());
