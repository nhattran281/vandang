// ===== Vân Đăng · Lưu game (GDD 5.4, 2.9, 9; chốt tuần 5) =====
// Logic thuần: không THREE, không DOM. Nơi lưu (localStorage) được truyền vào → test trong Node bằng bộ nhớ giả (Save.memory()).
//
// Trạng thái chiến dịch C (JSON, có số phiên bản):
//   { v, kind:'campaign', mode:'casual'|'classic', seed, chapter (chỉ số chương sắp chơi), done,
//     party: [{ tpl, lv, exp, stats, ranks, wexp, inventory:[{id, uses?}], slot, status:'ok'|'dead', cls?, tier? }],   cls/tier: đã thăng class (tuần 8 mục 5)
//     convoy: [id món đồ quân ta lấy từ rương], record: [{ chapter, turns, chests, kept, villages }],
//     story?: ['<chương>:thap:x,y' | '<chương>:promote:<tpl>:<class>' | '<chương>:<mốc của chương>'] — mốc cốt truyện trong trận (tuần 9 mục 2: thắp tháp, Linh thăng Đèn Thiêng;
//       tuần 10 mục 1: chapters.json → story khi thắng chương, vd 'ch6:linh_bi_bat'), more?: id chương còn tiếp (hết chương có sẵn, cốt truyện chưa hết),
//     money?: quan tiền (tuần 9 mục 3, GDD 5.5; thiếu = 0 — bản lưu cũ),
//     rest?: id lần Nghỉ chân đang chờ (tuần 10 mục 4, data/nghi_chan.json; xoá khi Lên đường),
//     talks?: ['<rest>/<cuộc>'] đã nghe · lore?: [id thẻ Sổ tay] đã đọc (thiếu = rỗng — bản lưu cũ) }
//   party[].items?: túi vật phẩm dùng trong trận [id] (≤ items.bagMax; thiếu = rỗng). record[].money?: quan tiền nhận ở chương đó (rương + thưởng).
//   Quan tiền: rương { tien: N } (đồ quân ta còn giữ cuối trận) + thưởng chương (chapters.json → reward { tien, items? }) cộng ở finishChapter;
//   mua / bán (Save.buy / Save.sell, bán = giá × items.sellRate) ở cửa hàng (items.json → shops; màn Nghỉ chân tuần 10).
//   Số đèn lồng trận cuối = Save.lanterns(C) = tổng rương + làng giữ được qua các chương (GDD 9).
// Hai ô lưu:
//   'chapter' — lưu sau mỗi chương (và lúc Chơi mới): { v, kind:'chapter', at, campaign }
//   'suspend' — lưu tạm giữa trận, 1 ô: { v, kind:'suspend', at, campaign (lúc vào chương), battle (S đã đóng gói), rng (trạng thái RNG) }
//   Tiếp tục: ưu tiên 'suspend', không có thì 'chapter'. Xong chương hoặc Chơi mới thì xoá 'suspend'.
// Mọi lỗi đọc (thiếu, hỏng, khác phiên bản, dữ liệu lạ) trả { ok:false, code, error } — không ném lỗi ra ngoài.
const Save = (() => {
  const VERSION = 1;
  const KEYS = { chapter: 'vandang.chapter', suspend: 'vandang.suspend', turn: 'vandang.turn' };   // turn: bản chụp đầu lượt ta (Đèn kéo quân, P6)
  const MODES = ['casual', 'classic'];
  const clone = o => JSON.parse(JSON.stringify(o));
  const chapters = data => (data.chapters && data.chapters.chapters) || [];   // data/chapters.json (tuần 5 mục 4)
  const chapterSeed = (C, i) => ((C.seed >>> 0) + Math.imul(i + 1, 0x9E3779B1)) >>> 0;   // mỗi chương một seed, tất định theo seed chiến dịch

  // ----- Chương (data/chapters.json, tuần 5 mục 4) -----
  // Mỗi chương: { id, map, units?, roster?, reinforce?, join, win, lose?, rules?, intro?, outro?, tutorial? }
  //   reinforce (tuần 8 mục 5): viện binh [{ turn, every?, until?, side?, at, units, block? }] — xem 35-status (Core.reinforce).
  //   units / roster: ghi đè lớp quân + roster của map (dùng lại map cho chương khác, vd map A cho Ch.1 và Ch.8). Không ghi thì dùng của map.
  //   join: quân ta gia nhập ở chương này (phải có trong roster A, hoặc trong recruit = chiêu mộ bằng hội thoại, tuần 9). Quân ra trận vẫn là roster A (GDD 5.4).
  //   win / lose: xem Core.outcome. rules: { noSkills, noStatus, fog, deadZone } — deadZone = Vùng Chết (GDD 2.9);
  //     noStatus / fog: mới ghi cờ, chạy thật ở tuần 8.
  //   intro / outro: hội thoại ngắn [{ who: id mẫu | null (lời kể) }], câu ở data/i18n ch.<id>.<intro|outro>.<i>. tutorial: { turns, hints: [trạng thái] }, câu ở ch.<id>.hint.<trạng thái>.
  const RULES = ['noSkills', 'noStatus', 'fog', 'deadZone', 'noLantern'];   // noLantern: Đăng không mang đèn ở chương này (Ch.1 đêm)
  const HINT_KEYS = ['cho', 'chon', 'dich', 'menu', 'menuDanh', 'muctieu', 'dubao'];
  const LINE_MAX = 140;
  const MAP_OVERRIDE = ['terrain', 'height', 'biome', 'decor', 'corpses', 'roots', 'lights', 'tide', 'lanterns'];   // + thủy triều, đèn lồng của dân (tuần 10 mục 3a, Ch.8)   // + lights (tuần 10 mục 2: Ch.7 tối hoàn toàn, chỉ còn ánh cổng âm)
  // ----- Chương nhiều hiệp (tuần 10 mục 3b, Ch.8) -----
  // rounds: [{ id, units?, roster?, reinforce?, recruit?, towers?, win, lose?, reward?, intro?, outro? }, ...] — các hiệp LIÊN TIẾP trên cùng
  //   bàn cờ (map, địa hình, thủy triều, đèn lồng, luật của chương dùng chung). Hiệp i = chương + ghi đè của rounds[i] (roundOf).
  //   Hiệp 0 dựng như chương thường (startChapter). Thắng hiệp i < cuối → Save.nextRound: GIỮ NGUYÊN HP, túi đồ, tài nguyên, trạng thái,
  //   quân ngã, mức nước, địa hình, đèn lồng, rương; quân địch / NPC hiệp trước rời bàn cờ, quân của hiệp mới vào; không đổi đồ / cửa hàng.
  //   S.round = chỉ số hiệp (lưu tạm giữ). Thắng hiệp cuối = thắng chương (finishChapter; thưởng = reward của chương + mọi hiệp).
  //   Câu hội thoại riêng của hiệp: ch.<id>.<id hiệp>.<intro|outro>.<i>; intro / outro ở cấp chương: ch.<id>.<intro|outro>.<i>.
  const ROUND_KEYS = ['id', '_doc', 'units', 'roster', 'reinforce', 'recruit', 'towers', 'win', 'lose', 'reward', 'intro', 'outro'];
  function roundOf(ch, i) {
    if (!ch || !ch.rounds) return ch;
    const r = ch.rounds[i]; if (!r) return null;
    const o = Object.assign({}, ch, r, { id: ch.id, round: i, roundId: r.id });
    delete o.rounds; return o;
  }
  const roundCount = ch => (ch && ch.rounds ? ch.rounds.length : 1);
  // Câu hội thoại kết của hiệp `i` (hoặc chương thường): { lines, kind } — kind cho Txt.line ('outro' | '<id hiệp>.outro').
  function outroOf(ch, i) {
    if (!ch) return { lines: [], kind: 'outro' };
    const r = ch.rounds && ch.rounds[i | 0];
    return r ? { lines: r.outro || [], kind: r.id + '.outro' } : { lines: ch.outro || [], kind: 'outro' };
  }
  // Map của chương: map gốc + lớp quân / roster ghi đè.
  function chapterMap(ch, data) {
    const m = data.maps[ch.map]; if (!m) return null;
    const o = Object.assign({}, m, ch.units ? { units: ch.units } : {}, ch.roster ? { roster: ch.roster } : {}, ch.reinforce ? { reinforce: ch.reinforce } : {}, ch.recruit ? { recruit: ch.recruit } : {}, ch.towers ? { towers: ch.towers } : {});   // + tháp đèn cần thắp (tuần 9 mục 2)   // + chiêu mộ (tuần 9)   // viện binh (tuần 8 mục 5)
    // Tuần 10 mục 1 (Ch.6 dùng lại map C): chương ghi đè được địa hình / độ cao / bảng màu / cây cối, xác và rễ đặt sẵn (35-moc).
    for (const k of MAP_OVERRIDE) if (ch[k] !== undefined) o[k] = ch[k];
    return o;
  }
  // Kiểm tra data/chapters.json. Trả về mảng lỗi.
  function validateCampaign(data) {
    const errs = [], L = chapters(data);
    if (!L.length) errs.push('chapters.json: chưa có chương nào');
    const ids = new Set();
    L.forEach((ch, i) => {
      const p = `chương ${ch.id || i}`;   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
      // Chữ của chương ở data/i18n (khi có): mọi ngôn ngữ phải có khóa, mỗi câu ≤ LINE_MAX ký tự.
      const text = key => { for (const l in data.i18n || {}) { const v = data.i18n[l][key]; if (typeof v !== 'string' || !v) errs.push(`${p}: i18n ${l} thiếu '${key}'`); else if (v.length > LINE_MAX) errs.push(`${p}: i18n ${l} '${key}' dài quá ${LINE_MAX} ký tự`); } };
      if (ch.name !== undefined) errs.push(`${p}: tên chương chuyển sang data/i18n (ch.${ch.id}.title)`);
      text(`ch.${ch.id}.title`);
      // Lời phét của Cuội (35-phet): kiểu lời cược + chữ lời cược / câu chữa thẹn ở mọi ngôn ngữ.
      if (ch.bets !== undefined) { if (Core.validateBets) Core.validateBets(ch, errs); (Array.isArray(ch.bets) ? ch.bets : []).forEach((b, j) => { text(`phet.${ch.id}.${j}`); text(`phet.${ch.id}.${j}.miss`); }); }
      if (!ch.id || ids.has(ch.id)) errs.push(`chương ${i}: thiếu id hoặc trùng id`); ids.add(ch.id);
      // Chương nhiều hiệp (tuần 10 mục 3b): mỗi hiệp kiểm như một chương (map + quân của hiệp); quân ta chỉ khai báo ở hiệp đầu.
      if (ch.rounds !== undefined) {
        if (!Array.isArray(ch.rounds) || ch.rounds.length < 2) { errs.push(`${p}: rounds phải là mảng ≥ 2 hiệp`); return; }
        const rid = new Set();
        ch.rounds.forEach((r, j) => {
          if (!r || typeof r !== 'object' || !/^[a-z0-9_]+$/.test(r.id || '') || rid.has(r.id)) errs.push(`${p}: rounds[${j}] thiếu id / trùng id`); else rid.add(r.id);
          for (const k in r || {}) if (!ROUND_KEYS.includes(k)) errs.push(`${p}: rounds[${j}].${k} không ghi đè theo hiệp được (dùng chung cả chương)`);
          if (j > 0 && r && r.units && r.units.some(row => /A/.test(row))) errs.push(`${p}: rounds[${j}] không đặt quân ta (quân ta mang từ hiệp trước)`);
          if (r && !r.win) errs.push(`${p}: rounds[${j}] thiếu win`);
        });
        for (const k of ['units', 'roster', 'win', 'lose', 'towers', 'reinforce', 'recruit', 'outro']) if (ch[k] !== undefined) errs.push(`${p}: chương nhiều hiệp ghi ${k} trong từng hiệp`);
      }
      const views = ch.rounds && Array.isArray(ch.rounds) ? ch.rounds.map((r, j) => roundOf(ch, j)) : [ch];
      for (const v of views) {
        const q = v.roundId ? `${p} · hiệp ${v.roundId}` : p, first = !v.round;   // [dev]
        const m = chapterMap(v, data);
        if (!m) { errs.push(`${q}: không có map '${v.map}'`); return; }
        for (const e of Core.validateMap(m, data)) errs.push(`${q}: ${e}`);
        if (!Array.isArray(m.units)) { errs.push(`${q}: map không có lớp quân`); return; }
        if (first) {
          const A = ((m.roster || {}).A || []).map(Core.rosterTpl);
          if (!A.length) errs.push(`${q}: roster A trống`);
          const R = (m.recruit || []).map(r => r.tpl);   // tuần 9: quân gia nhập bằng hội thoại (recruit) đứng ở roster N
          for (const id of ch.join || []) if (!A.includes(id) && !R.includes(id)) errs.push(`${q}: join '${id}' không có trong roster A hay recruit`);
        }
        for (const e of Core.validateGoal(v.win, v.lose, m, data, q)) errs.push(e);
        if (v.roundId) for (const k of ['intro', 'outro']) {
          const r = ch.rounds[v.round]; if (r[k] === undefined) continue;
          if (!Array.isArray(r[k])) { errs.push(`${q}: ${k} phải là mảng`); continue; }
          r[k].forEach((l, j) => { if (!l || typeof l !== 'object') return errs.push(`${q}: ${k}[${j}] phải là { who }`); if (l.who != null && !data.units.templates[l.who]) errs.push(`${q}: ${k}[${j}] who lạ '${l.who}'`); text(`ch.${ch.id}.${r.id}.${k}.${j}`); });
        }
        if (v.reward !== undefined && !(v.reward && typeof v.reward === 'object' && (v.reward.tien === undefined || (Number.isInteger(v.reward.tien) && v.reward.tien >= 0)))) errs.push(`${q}: reward phải là { tien: số nguyên ≥ 0, items? }`);
      }
      if (ch.deadzone !== undefined) errs.push(`${p}: deadzone chuyển vào rules.deadZone`);
      for (const k in ch.rules || {}) { if (!RULES.includes(k)) errs.push(`${p}: luật lạ '${k}' (${RULES.join('/')})`); else if (k === 'fog' ? !Core.FOG_RULES.includes(ch.rules[k]) : typeof ch.rules[k] !== 'boolean') errs.push(`${p}: rules.${k} phải là ${k === 'fog' ? Core.FOG_RULES.join('/') : 'true/false'}`); }
      if (ch.bridges !== undefined && !(Array.isArray(ch.bridges) && ch.bridges.every(b => Array.isArray(b) && ((ch.terrain || (data.maps[ch.map] || {}).terrain || [])[b[1]] || '')[b[0]] === 'B'))) errs.push(`${p}: bridges phải là [[x,y],...] trên ô cầu 'B'`);   // tuần 10 mục 3b
      if (ch.story !== undefined && !(Array.isArray(ch.story) && ch.story.every(k => typeof k === 'string' && /^[a-z0-9_]+$/.test(k)))) errs.push(`${p}: story phải là mảng id mốc cốt truyện`);   // tuần 10 mục 1
      if (ch.reward !== undefined && !(ch.reward && typeof ch.reward === 'object' && (ch.reward.tien === undefined || (Number.isInteger(ch.reward.tien) && ch.reward.tien >= 0)))) errs.push(`${p}: reward phải là { tien: số nguyên ≥ 0, items? }`);   // tuần 9 mục 3
      for (const k of ['intro', 'outro']) {
        if (ch[k] === undefined) continue;
        if (!Array.isArray(ch[k])) { errs.push(`${p}: ${k} phải là mảng`); continue; }
        ch[k].forEach((l, j) => {
          if (!l || typeof l !== 'object') return errs.push(`${p}: ${k}[${j}] phải là { who }`);
          if (l.text !== undefined) errs.push(`${p}: ${k}[${j}] chữ chuyển sang data/i18n (ch.${ch.id}.${k}.${j})`);
          if (l.who != null && !data.units.templates[l.who]) errs.push(`${p}: ${k}[${j}] who lạ '${l.who}'`);
          text(`ch.${ch.id}.${k}.${j}`);
        });
      }
      const T = ch.tutorial;
      if (T) {
        if (!(Number.isInteger(T.turns) && T.turns > 0)) errs.push(`${p}: tutorial.turns phải là số nguyên > 0`);
        if (!Array.isArray(T.hints || [])) errs.push(`${p}: tutorial.hints phải là mảng trạng thái (chữ ở data/i18n)`);
        else for (const k of T.hints || []) { if (!HINT_KEYS.includes(k)) errs.push(`${p}: tutorial.hints.${k} lạ (${HINT_KEYS.join('/')})`); else text(`ch.${ch.id}.hint.${k}`); }
      }
    });
    return errs;
  }

  // ----- Chiến dịch -----
  function newCampaign(data, opts) {
    opts = opts || {};
    const mode = MODES.includes(opts.mode) ? opts.mode : 'casual';
    return { v: VERSION, kind: 'campaign', mode, seed: (opts.seed != null ? opts.seed : 1) >>> 0, chapter: 0, done: false, party: [], convoy: [], record: [], money: 0, talks: [], lore: [], ...(opts.skillProgress === true ? { skillProgress: true } : {}) };
  }
  const chapterOf = (C, data) => chapters(data)[C.chapter] || null;
  const lanterns = C => (C.record || []).reduce((a, r) => a + (r.kept | 0) + (r.villages | 0), 0);

  // Ghi một đơn vị phe ta thành bản ghi đội hình.
  function memberOf(u) {
    const inv = u.inventory || [];
    return { tpl: u.tpl, lv: u.lv, exp: u.exp | 0, stats: Object.assign({}, u.stats), ranks: Object.assign({}, u.ranks), wexp: Object.assign({}, u.wexp),
      inventory: inv.map(w => w.maxUses ? { id: w.id, uses: w.uses } : { id: w.id }), slot: Math.max(0, inv.indexOf(u.weapon)), status: u.dead ? 'dead' : 'ok',
      items: (u.items || []).slice(),   // túi vật phẩm (tuần 9 mục 3)
      ...((u.tier | 0) > 1 ? { cls: u.cls, tier: u.tier } : {}) };
  }
  // Áp bản ghi đội hình lên đơn vị vừa dựng từ mẫu: cấp, EXP, chỉ số, hạng, túi đồ (độ bền giữ nguyên). HP đầy.
  function applyMember(u, m, data) {
    const tplInv = u.inventory, tplRanks = u.ranks, tplWexp = u.wexp;   // của mẫu (u vừa dựng từ mẫu)
    u.lv = m.lv; u.exp = m.exp | 0; u.stats = Object.assign({}, m.stats); u.hp = u.stats.hp;
    if (m.cls && m.cls !== u.cls) { u.cls = m.cls; u.tier = m.tier | 0 || 2; u.growth = Core.growthOf(Object.assign({}, data.units.templates[u.tpl], { class: m.cls }), data); }   // đã thăng class
    u.ranks = Object.assign({}, m.ranks); u.wexp = Object.assign({}, m.wexp);
    // Bản lưu cũ (tuần 6 mục 2): loại vũ khí mẫu mới có (vd Nhạc khí của Cuội) thì thêm hạng; túi trống mà mẫu nay có vũ khí thì lấy túi của mẫu.
    for (const ty in tplRanks) if (!(ty in u.ranks)) { u.ranks[ty] = tplRanks[ty]; u.wexp[ty] = tplWexp[ty] | 0; }
    u.inventory = !m.inventory.length && tplInv.length ? tplInv : m.inventory.map(it => { const w = Core.makeWeapon(it.id, data); if (w.maxUses && it.uses != null) w.uses = it.uses; return w; });
    const w = u.inventory[m.slot];
    if (w && Core.usable(u, w)) { u.inventory.splice(m.slot, 1); u.inventory.unshift(w); }
    Core.equipFirst(u);
    if (Array.isArray(m.items)) { if (m.items.length) u.items = m.items.slice(); else delete u.items; }   // túi vật phẩm (tuần 9 mục 3); bản lưu cũ thiếu → giữ của mẫu
  }

  // Dựng trạng thái trận đầu chương từ chiến dịch. Trả về { S, seed, chapter }.
  // - Quân ta trong roster của map: đã có trong đội thì lấy bản ghi (chết rồi thì không ra trận); chưa có = gia nhập mới.
  // - Đầu chương: HP đầy, tài nguyên kỹ năng đầy, quân rút lui (Casual) quay lại.
  // - Chế độ tử vong của trận: chương Vùng Chết (rules.deadZone) → 'deadzone'; còn lại theo chiến dịch.
  // - S.goal (điều kiện thắng/thua), S.rules (luật chương) lấy từ chapters.json.
  function startChapter(C, data) {
    const ch0 = chapterOf(C, data); if (!ch0) throw new Error('chiến dịch đã hết chương');
    const ch = roundOf(ch0, 0);   // chương nhiều hiệp: hiệp đầu (tuần 10 mục 3b)
    const S = Core.loadMap(chapterMap(ch, data), data), rules = Object.assign({}, ch.rules);
    S.mode = rules.deadZone ? 'deadzone' : C.mode; S.chapter = ch.id;
    if (ch0.rounds) S.round = 0;
    if (ch.bridges) S.bridges = ch.bridges.map(b => [b[0], b[1]]);   // cầu Thuồng luồng sập được (tuần 10 mục 3b, 35-trieu)
    S.goal = Core.normalizeGoal(ch.win, ch.lose); S.rules = rules;
    S.win = typeof ch.win === 'string' ? ch.win : 'goal';   // giữ trường cũ cho bản lưu tạm cũ; điều kiện thật ở S.goal
    S.units = S.units.filter(u => {
      // Quân bị giữ (NPC held, tuần 10 mục 2 — Linh ở Ch.7) đã có trong đội: lấy bản ghi đội hình (cấp, class, túi đồ) như quân ta.
      if (u.side === 'npc' && u.held) { const m = C.party.find(p => p.tpl === u.tpl && p.status !== 'dead'); if (m) applyMember(u, m, data); return true; }
      if (u.side !== 'ta') return true;
      const m = C.party.find(p => p.tpl === u.tpl);
      if (m && m.status === 'dead') return false;
      if (m) applyMember(u, m, data);
      return true;
    });
    if (C.skillProgress) for (const u of S.units) {
      if (u.side !== 'dich' && Core.skillTree(u, data).length) {
        u.skillProgress = true;
        if (u.tpl === 'dang') u.skillPath = C.dangPath;
        Core.syncSkillTree(u, data);
      }
    }
    if (rules.noLantern) for (const u of S.units) if (u.side === 'ta') delete u.light;   // đèn lồng của Đăng tắt theo chương
    for (const u of S.units) { u.hp = u.stats.hp; u.res = Object.assign({}, u.resMax); u.done = false; }
    if (Core.monsterInit) Core.monsterInit(S, data);   // tiếp sức + Ma da lặn (tuần 8 mục 3)
    if (Core.yeuKhiInit) Core.yeuKhiInit(S);   // Yêu khí theo chế độ: Classic mạnh hơn (35-phepxua)
    if (S.lanternCfg && Core.lanternInit) Core.lanternInit(S, lanterns(C), data);   // đèn lồng của dân = rương + làng giữ được (GDD 9, tuần 10 mục 3a)
    if (ch.towers && ch.towers.lanternStep && Core.initTowers) Core.initTowers(S, chapterMap(ch, data));   // tháp rút ngắn theo đèn (tuần 10 mục 3b)
    if (Core.tideSurgeInit) Core.tideSurgeInit(S);   // triều cường của Ngư tinh (tuần 10 mục 3b)
    if (data.nghi_chan?.cards) S.relicKnown = loreList(C, data).map(card => card.id);
    return { S, seed: chapterSeed(C, C.chapter), chapter: ch0 };
  }

  // Sang hiệp kế (tuần 10 mục 3b): trận S vừa thắng hiệp S.round → trận mới của hiệp S.round + 1 (không sửa S), hoặc null nếu hết hiệp.
  // Giữ quân ta y nguyên (HP, túi đồ, tài nguyên, trạng thái, quân ngã, vị trí), bàn cờ (địa hình, thủy triều, đèn, rương, sương đã khám phá);
  // quân địch / NPC hiệp trước rời bàn cờ; quân hiệp mới đặt theo lớp quân của hiệp (ô bị chiếm / không đứng được → ô gần nhất đứng được);
  // mục tiêu, tháp, viện binh của hiệp mới. Rồi sang LƯỢT TA MỚI (lượt + 1): trạng thái cuối lượt ta, đầu lượt (nước đổi, đèn buff…).
  // Không gọi RNG → trạng thái RNG của trận chạy tiếp (lưu tạm như thường).
  function nextRound(C, S, data) {
    const ch0 = chapterOf(C, data), i = (S.round | 0) + 1;
    if (!ch0 || !ch0.rounds || i >= ch0.rounds.length) return null;
    const ch = roundOf(ch0, i), m = chapterMap(ch, data), N = unpackBattle(packBattle(S)), T = Core.loadMap(m, data);
    N.units = N.units.filter(u => u.side === 'ta');
    let uid = N.units.reduce((a, u) => Math.max(a, u.uid | 0), 0) + 1;
    for (const u of T.units) {
      if (u.side === 'ta') continue;
      u.uid = uid++;
      if (Core.unitAt(N, u.x, u.y) || Core.moveCost(N, u.x, u.y, u.moveType, data) === null) { const to = Core.shoreTile ? Core.shoreTile(N, u, data) : null; if (to) { u.x = to[0]; u.y = to[1]; u.home = [u.x, u.y]; } }
      N.units.push(u);
    }
    for (const k of ['reinforce', 'recruit']) { if (T[k]) N[k] = T[k]; else delete N[k]; }
    N.round = i; N.goal = Core.normalizeGoal(ch.win, ch.lose); N.win = 'goal';
    delete N.towers; delete N.towerCut; if (ch.towers && Core.initTowers) Core.initTowers(N, m);
    delete N.bridgeWarn;
    Core.statusPhaseEnd(N, 'ta');
    N.turn = (N.turn | 0) + 1; N.phase = 'ta'; for (const u of N.units) { u.done = false; delete u.moved; }   // moved: cờ đã đi của thao tác đợt 2 (36-play)
    if (Core.monsterInit) Core.monsterInit(N, data);
    if (Core.yeuKhiInit) Core.yeuKhiInit(N);
    if (Core.tideSurgeInit) Core.tideSurgeInit(N, N.turn);
    Core.envPhaseStart(N, 'ta', data); Core.statusPhaseStart(N, 'ta');
    N.roundStart = N.turn;
    return N;
  }

  // Lựa chọn trước trận. Chưa vào trận thì việc trang bị không tiêu hao lượt.
  function prepareWeapon(C, u, slot) {
    if (!u || u.side !== 'ta' || u.hp <= 0 || u.dead || !Number.isInteger(slot) || !u.inventory?.[slot]
      || !Core.usable(u, u.inventory[slot])) return null;
    const N = prepareMember(C, u), m = N.party.find(p => p.tpl === u.tpl);
    m.slot = slot;
    return { C: N, member: m };
  }
  function prepareMember(C, u) {
    const m = memberOf(u), N = clone(C), i = N.party.findIndex(p => p.tpl === u.tpl);
    if (i < 0) N.party.push(m); else N.party[i] = m;
    return N;
  }
  function chooseDangPath(C, u, path, data) {
    if (!C.skillProgress || C.dangPath || !u || u.tpl !== 'dang' || u.side !== 'ta' || u.hp <= 0 || u.dead
      || !data.units.templates.dang.skillPaths.includes(path)) return null;
    const first = Core.skillTree(u, data).find(n => n.path === path);
    if (!first || Core.effLevel(u) < first.lv) return null;
    return { ...prepareMember(C, u), dangPath: path };
  }

  // Kết thúc chương (thắng): ghi đội hình, rương giữ được, đồ lấy được → chiến dịch mới (không sửa C).
  // Rương giữ được = rương không bị đạo tặc mang thoát khỏi map. Làng: chưa có cơ chế (tuần 8) → 0.
  function finishChapter(C, S, data) {
    const N = clone(C), ch = chapterOf(C, data);
    if (S.relicFound?.length && Core.outcome(S)?.win) {
      N.lore = [...new Set([...(N.lore || []), ...S.relicFound])];
      N.unreadRelics = [...new Set([...(N.unreadRelics || []), ...S.relicFound])];
    }
    let money = 0;
    for (const u of S.units) {
      if (u.side !== 'ta') continue;
      const m = memberOf(u), i = N.party.findIndex(p => p.tpl === u.tpl);
      if (i >= 0) N.party[i] = m; else N.party.push(m);
      if (!u.dead) for (const it of u.loot || []) { if (it && typeof it === 'object') money += it.tien | 0; else N.convoy.push(it); }   // rương quan tiền (tuần 9 mục 3)
    }
    // Thưởng hết chương (tuần 9 mục 3, GDD 5.5): reward { tien?, items? } — tiền cộng vào quan tiền, vật phẩm vào kho đồ.
    const R = (ch && ch.reward) || {};
    money += R.tien | 0; for (const it of R.items || []) N.convoy.push(it);
    for (const r of (ch && ch.rounds) || []) { const q = r.reward || {}; money += q.tien | 0; for (const it of q.items || []) N.convoy.push(it); }   // thưởng từng hiệp (tuần 10 mục 3b)
    N.money = (C.money | 0) + money;
    const escaped = new Set(S.units.filter(u => u.escaped).map(u => u.uid));
    const stolen = S.chests.filter(c => c.takenBy && c.takenBy.side !== 'ta' && escaped.has(c.takenBy.uid)).length;
    N.record.push({ chapter: ch ? ch.id : S.chapter, turns: S.turn, chests: S.chests.length, kept: S.chests.length - stolen, villages: 0, money });
    // Cốt truyện trong trận (tuần 9 mục 2): tháp đã thắp, thăng class theo cốt truyện (Linh → Đèn Thiêng) — S.story của 35-thap.
    if (S.story && S.story.length) N.story = (C.story || []).concat(S.story.map(k => (ch ? ch.id : S.chapter) + ':' + k));
    // Mốc cốt truyện của chương (tuần 10 mục 1, chapters.json → story; vd Ch.6 'linh_bi_bat' cho Ch.7 dùng): ghi khi thắng chương.
    if (ch && ch.story && ch.story.length) N.story = (N.story || C.story || []).concat(ch.story.map(k => ch.id + ':' + k));
    // Đèn kéo quân: hết Ch.1 Cuội đưa đèn kèm 1 giọt Dầu Đa Thần (chỉ một lần). Thắng chương thì xoá đếm thua.
    delete N.losses;
    // Phép xưa (35-phepxua): boss giải lần đầu trong chiến dịch → ghi C.phepxuaDone (dấu Sổ tay) + 1 giọt Dầu Đa Thần (cần đã có đèn).
    { const px = Object.keys(S.phepxua || {}).filter(k => S.phepxua[k] && !(C.phepxuaDone || []).includes(k));
      if (px.length) { N.phepxuaDone = (C.phepxuaDone || []).concat(px); if (N.lantern) N.oil = Math.min(OIL_MAX, (N.oil | 0) + px.length); } }
    // Lời phét của Cuội (35-phet): kết quả 0/1 từng lời; lời thành LẦN ĐẦU ở chương này → +1 giọt Dầu Đa Thần (trần OIL_MAX, cần đã có đèn).
    if (ch && ch.bets && ch.bets.length && Core.phetEnd && Core.outcome?.(S)?.win !== false) {
      const got = Core.phetEnd(S, ch.bets), old = (C.phet && C.phet[ch.id]) || [], merged = got.map((v, i) => (v || old[i] ? 1 : 0));
      const fresh = got.filter((v, i) => v && !old[i]).length;
      N.phet = Object.assign({}, C.phet, { [ch.id]: merged });
      N.record[N.record.length - 1].phet = got;
      if (fresh && N.lantern) N.oil = Math.min(OIL_MAX, (N.oil | 0) + fresh);
    }
    if (ch && ch.id === LANTERN_CH && !N.lantern) { N.lantern = true; N.oil = Math.min(OIL_MAX, (N.oil | 0) + 1); }
    N.chapter = C.chapter + 1; N.done = N.chapter >= chapters(data).length;
    // Nghỉ chân sau chương (tuần 10 mục 4, GDD 9.3): còn chương kế thì hẹn lần nghỉ ghi trong data/nghi_chan.json → màn Nghỉ chân trước Màn chương.
    { const r = !N.done && ch && restAfter(ch.id, data); if (r) N.rest = r.id; else delete N.rest; }
    // Chương đang làm dở trong lộ trình (chapters.json → more, vd 'ch7'): hết chương có sẵn nhưng cốt truyện CHƯA hết → "Còn tiếp", không phải "Hết chiến dịch".
    if (N.done && data.chapters && data.chapters.more) N.more = data.chapters.more; else delete N.more;
    return N;
  }

  // Số liệu màn Hết chiến dịch (tuần 10 mục 3b-2): đèn lồng của dân, tổng lượt + số chương đã thắng, quân còn lại / cả đội, người đã mất, quan tiền.
  // Bỏ bản ghi công cụ ('thu', #den=N). Thuần dữ liệu.
  const dead = p => p.status === 'dead';   // memberOf ghi status 'dead' (Classic / Vùng Chết)
  function campaignStats(C) {
    const rec = (C.record || []).filter(r => r.chapter && r.chapter !== 'thu'), party = C.party || [];
    return { lanterns: lanterns(C), turns: rec.reduce((a, r) => a + (r.turns | 0), 0), chapters: rec.length, alive: party.filter(p => !dead(p)).length, total: party.length,
      lost: party.filter(dead).map(p => p.tpl), money: C.money | 0 };
  }
  // Kiểm tra data/cutscenes.json (GDD 9.3): bước theo thứ tự t trong [0, dur], cam [cột, hàng, zoom], act đúng cú pháp, who là mẫu đơn vị,
  // câu có ở mọi ngôn ngữ (≤ 140 ký tự), pose / procession trong map 12×16. Trả về mảng lỗi.
  const CUT_ACTS = /^(procession|sparks|flare|rise|(walk|face):\d+,\d+)$/;
  function validateCutscenes(data) {
    const errs = [], D = data.cutscenes || {}, U = data.units.templates, I = data.i18n || {}, inMap = a => Array.isArray(a) && a[0] >= 0 && a[0] < 12 && a[1] >= 0 && a[1] < 16;
    for (const id in D) {
      if (id[0] === '_') continue;
      const c = D[id], p = 'cutscenes.' + id;
      if (!(c.dur > 0)) errs.push(p + ': thiếu dur');
      for (const w in c.pose || {}) { if (!U[w]) errs.push(`${p}.pose: mẫu lạ ${w}`); if (!inMap(c.pose[w])) errs.push(`${p}.pose.${w} ngoài map`); }
      if (c.procession) for (const k of ['from', 'via']) for (const a of c.procession[k] || []) if (!inMap(a)) errs.push(`${p}.procession.${k} ngoài map`);
      let t0 = -1;
      (c.steps || []).forEach((s, i) => {
        const q = `${p}.steps[${i}]`;
        if (!(s.t >= t0 && s.t <= c.dur)) errs.push(q + ': t phải tăng dần, trong [0, dur]'); t0 = s.t;
        const near = a => Array.isArray(a) && Math.abs(a[0]) <= 6 && Math.abs(a[1]) <= 8;   // rel: lệch so với ô tháp (khoảnh khắc thắp tháp, tuần 10 mục 4)
        if (s.cam != null && !((c.rel ? near : inMap)(s.cam) && s.cam[2] >= .5 && s.cam[2] <= 4)) errs.push(q + ': cam [cột, hàng, zoom 0,5–4]');
        if (s.who != null && !U[s.who]) errs.push(q + ': who lạ ' + s.who);
        if (s.act != null && !CUT_ACTS.test(s.act)) errs.push(q + ': act lạ ' + s.act);
        if (s.act && /^(walk|face)/.test(s.act) && !s.who) errs.push(q + ': walk / face cần who');
        if (s.line != null) for (const L in I) { const v = I[L]['cut.' + id + '.' + s.line]; if (typeof v !== 'string' || !v) errs.push(`${q}: thiếu câu ${L} cut.${id}.${s.line}`); else if (v.length > 140) errs.push(`${q}: câu ${L} dài quá 140 ký tự`); }
      });
    }
    return errs;
  }

  // ----- Nghỉ chân (GDD 9.3, tuần 10 mục 4; data/nghi_chan.json) -----
  // Luồng: Kết quả → Chương sau → Nghỉ chân → Màn chương. finishChapter hẹn C.rest; leaveRest (nút Lên đường) xoá. Không gọi RNG.
  const REST_KINDS = ['lua_trai', 'cho', 'lang'];
  const TALK_LINES = 6;
  const restData = data => data.nghi_chan || { rests: [], scenes: {}, cards: {} };
  const restById = (id, data) => (restData(data).rests || []).find(r => r.id === id) || null;
  const restAfter = (chId, data) => (restData(data).rests || []).find(r => r.after === chId) || null;
  const restOf = (C, data) => (C && C.rest && !C.done ? restById(C.rest, data) : null);   // id lạ (dữ liệu đổi) → coi như không nghỉ
  const talkMax = data => restData(data).talkMax || 2;
  function leaveRest(C) { const N = clone(C); delete N.rest; return N; }
  // Đội ở lần nghỉ r: bản ghi đội hình + away (vắng mặt theo cốt truyện, vd Linh sau Ch.6) / dead.
  const restParty = (C, r) => C.party.map(m => ({ m, tpl: m.tpl, dead: dead(m), away: ((r && r.away) || []).includes(m.tpl) }));
  const present = (C, r, tpl) => restParty(C, r).some(p => p.tpl === tpl && !p.dead && !p.away);
  // Cuộc trò chuyện của lần nghỉ đang chờ: [{ id, kind: 'talk' | 'tale', who, lines: [{ who }], key (tiền tố i18n), seen, ok, why: null | 'who' | 'limit' }].
  // 'who' = có người cần mà đã mất / vắng (không liệt kê trên màn); 'limit' = đã nghe đủ talkMax cuộc (nghe lại cuộc cũ thì được).
  function talkList(C, data) {
    const r = restOf(C, data); if (!r) return [];
    const seen = C.talks || [], has = id => seen.includes(r.id + '/' + id), used = (r.talks || []).filter(t => has(t.id)).length, out = [];
    for (const t of r.talks || []) {
      const who = (t.need || t.who).every(w => present(C, r, w)), s = has(t.id), why = !who ? 'who' : !s && used >= talkMax(data) ? 'limit' : null;
      out.push({ id: t.id, kind: 'talk', who: t.who.slice(), lines: t.lines, key: `nghi.${r.id}.talk.${t.id}`, seen: s, ok: !why, why });
    }
    if (r.tale) {
      // Mọi người có câu trong chuyện phét phải còn mặt (Classic: người đã ngã không kể được)
      const who = ['cuoi', ...r.tale.lines.map(l => l.who)].every(w => present(C, r, w));
      out.push({ id: 'tale', kind: 'tale', who: ['cuoi'], lines: r.tale.lines, key: `nghi.${r.id}.tale`, seen: has('tale'), ok: who, why: who ? null : 'who' });
    }
    return out;
  }
  function hearTalk(C, id, data) {
    const t = talkList(C, data).find(x => x.id === id);
    if (!t) return { ok: false, code: 'none', error: `không có cuộc trò chuyện '${id}'` };
    if (!t.ok) return { ok: false, code: t.why, error: `${id}: không nghe được (${t.why})` };
    const N = clone(C); N.talks = N.talks || []; const k = C.rest + '/' + id; if (!N.talks.includes(k)) N.talks.push(k);
    return { ok: true, C: N, talk: t };
  }
  // Thẻ mở theo lịch Nghỉ chân hoặc từ kỷ vật đã lưu khi thắng chương.
  function loreList(C, data) {
    const done = new Set((C.record || []).map(r => r.chapter)), cards = restData(data).cards || {}, out = [];
    const add = id => {
      if (cards[id] && !out.some(o => o.id === id)) out.push({ id, kind: cards[id].kind,
        seen: (C.lore || []).includes(id) && !(C.unreadRelics || []).includes(id) });
    };
    for (const r of restData(data).rests || []) if (done.has(r.after) || r.id === C.rest) for (const id of r.lore || []) add(id);
    for (const id of C.lore || []) if (cards[id]?.relic) add(id);
    return out;
  }
  function readLore(C, id, data) {
    if (!loreList(C, data).some(o => o.id === id)) return { ok: false, code: 'none', error: `chưa mở thẻ '${id}'` };
    const N = clone(C); N.lore = N.lore || []; if (!N.lore.includes(id)) N.lore.push(id);
    if (N.unreadRelics) N.unreadRelics = N.unreadRelics.filter(card => card !== id);
    return { ok: true, C: N };
  }
  // Trạng thái trận đi cùng lưu tạm và chuyển hiệp. Chỉ finishChapter đưa thẻ vào chiến dịch.
  function collectRelics(S, data) {
    if (!S.relicKnown) return [];
    const found = S.relicFound || [], events = [];
    const ally = S.units.find(u => u.side === 'ta' && u.hp > 0);
    for (const [id, card] of Object.entries(restData(data).cards || {})) {
      if (!card.relic || S.relicKnown.includes(id) || found.includes(id)) continue;
      const fallen = S.units.find(u => u.tpl === card.tpl && u.side === 'dich' && u.hp <= 0 && !u.escaped);
      if (!fallen) continue;
      found.push(id);
      events.push({ uid: (ally || fallen).uid, id: card.relic.name, kind: 'on' });
    }
    if (found.length) S.relicFound = found;
    return events;
  }
  // Cảnh của lần nghỉ: trạng thái chỉ để vẽ — đội còn sống và có mặt ngồi ở chỗ của cảnh, thêm dân làng; không địch, không rương, không luật.
  // Cảnh có `set` (tuần 11 mục 2): map chỉ giữ toạ độ (chỗ ngồi, camera của cutscene) → mọi ô phẳng, bỏ đồ vật của map; cảnh 3D vẽ ở 59-nghi.
  // Bảng màu: biome của lần nghỉ > của cảnh > của map.
  function restScene(C, data) {
    const r = restOf(C, data); if (!r) return null;
    const sc = restData(data).scenes[r.scene], S = Core.loadMap(data.maps[sc.map], data);
    S.units = []; S.chests = []; S.rules = {}; S.mode = C.mode; delete S.towers; delete S.reinforce; delete S.recruit;
    if (sc.set) { const g = data.terrain.tiles['.'].id; for (const t of S.tiles) { t.c = '.'; t.id = g; t.h = 0; } delete S.decor; delete S.lights; delete S.exits; S.set = sc.set; }
    if (r.biome || sc.biome) S.biome = r.biome || sc.biome;
    let uid = 1;
    for (const p of restParty(C, r)) {
      const at = sc.sit[p.tpl]; if (p.dead || p.away || !at) continue;
      const u = Core.makeUnit(p.tpl, data, 'ta', at[0], at[1], uid++); applyMember(u, p.m, data); u.done = false; S.units.push(u);
    }
    for (const at of sc.villagers || []) S.units.push(Core.makeUnit('dan_lang', data, 'npc', at[0], at[1], uid++));
    return S;
  }
  // Công cụ chụp / thử (#nghi=chN): chiến dịch mới đi thẳng tới lần nghỉ sau chương chId (mỗi chương trước đó "thắng ngay" bằng trận mới dựng).
  function skipTo(C, chId, data) {
    const L = chapters(data), end = L.findIndex(c => c.id === chId); if (end < 0) return null;
    let N = C;
    while (N.chapter <= end) { const r = startChapter(N, data); let S = r.S; for (let i = 1; r.chapter.rounds && i < r.chapter.rounds.length; i++) S = nextRound(N, S, data) || S; N = finishChapter(N, S, data); }
    return N;
  }
  // Kiểm tra data/nghi_chan.json. Trả về mảng lỗi.
  function validateRests(data) {
    const errs = [], D = restData(data), U = data.units.templates, I = data.i18n || {}, chs = new Set(chapters(data).map(c => c.id)), ids = new Set(), after = new Set();
    const text = (key, max) => { for (const l in I) { const v = I[l][key]; if (typeof v !== 'string' || !v) errs.push(`i18n ${l} thiếu '${key}'`); else if (v.length > max) errs.push(`i18n ${l} '${key}' dài quá ${max} ký tự`); } };
    const inMap = (m, a) => { const t = data.maps[m] && data.maps[m].terrain; return !!(t && Array.isArray(a) && t[a[1]] && t[a[1]][a[0]]); };
    const lines = (L, key, p) => {
      if (!Array.isArray(L) || !L.length || L.length > TALK_LINES) return errs.push(`${p}: lines 1–${TALK_LINES} câu`);
      L.forEach((l, i) => { if (!l || (l.who != null && !U[l.who])) errs.push(`${p}.lines[${i}]: who lạ`); text(`${key}.${i}`, LINE_MAX); });
    };
    for (const k in D.scenes || {}) {
      const sc = D.scenes[k], p = 'scenes.' + k;
      if (!data.maps[sc.map]) { errs.push(`${p}: không có map '${sc.map}'`); continue; }
      const S = Core.loadMap(data.maps[sc.map], data), used = new Set();
      if (!inMap(sc.map, sc.fire || sc.center)) errs.push(`${p}: thiếu fire / center trong map`);
      if (sc.fire) used.add(sc.fire.join());
      for (const [who, at] of Object.entries(sc.sit || {}).concat((sc.villagers || []).map(a => ['dan_lang', a]))) {
        if (!U[who]) errs.push(`${p}.sit: mẫu lạ ${who}`);
        else if (!inMap(sc.map, at) || Core.moveCost(S, at[0], at[1], U[who].moveType || 'bo', data) === null) errs.push(`${p}: chỗ ngồi ${who} ${at} không đứng được`);
        else if (used.has(at.join())) errs.push(`${p}: chỗ ngồi trùng ${at}`); else used.add(at.join());
      }
    }
    for (const id in D.cards || {}) { const c = D.cards[id]; if (c.tpl && !U[c.tpl]) errs.push(`cards.${id}: mẫu lạ ${c.tpl}`); text(`lore.${id}.title`, 40); text(`lore.${id}.text`, 220); text('nghi.lore.kind.' + c.kind, 20); }
    for (const r of D.rests || []) {
      const p = 'rests.' + r.id;
      if (!r.id || ids.has(r.id)) errs.push(`${p}: thiếu id / trùng id`); ids.add(r.id);
      if (!chs.has(r.after) || after.has(r.after)) errs.push(`${p}: after phải là id chương, mỗi chương một lần nghỉ`); after.add(r.after);
      if (!REST_KINDS.includes(r.kind)) errs.push(`${p}: kind lạ '${r.kind}' (${REST_KINDS.join('/')})`);
      const sc = (D.scenes || {})[r.scene]; if (!sc) errs.push(`${p}: scene lạ '${r.scene}'`);
      if (!(data.cutscenes && data.cutscenes[r.cutscene])) errs.push(`${p}: cutscene lạ '${r.cutscene}'`);
      text(`nghi.${r.id}.title`, 40);
      if (r.shop != null && !shopOf(r.shop, data)) errs.push(`${p}: shop lạ '${r.shop}'`);
      if (r.kind !== 'lua_trai' && !r.shop) errs.push(`${p}: ${r.kind} cần shop`);
      if (r.kind === 'lua_trai' && r.shop) errs.push(`${p}: lửa trại không có shop`);
      for (const c of r.lore || []) if (!(D.cards || {})[c]) errs.push(`${p}: thẻ lạ '${c}'`);
      for (const w of r.away || []) if (!U[w]) errs.push(`${p}.away: mẫu lạ ${w}`);
      const tid = new Set(['tale']);
      for (const t of r.talks || []) {
        const q = `${p}.talks.${t.id}`;
        if (!t.id || tid.has(t.id)) errs.push(`${q}: thiếu id / trùng id`); tid.add(t.id);
        if (!(Array.isArray(t.who) && t.who.length === 2 && t.who.every(w => U[w]))) errs.push(`${q}: who phải là cặp 2 mẫu`);
        for (const w of t.need || []) if (!U[w]) errs.push(`${q}.need: mẫu lạ ${w}`);
        lines(t.lines, `nghi.${r.id}.talk.${t.id}`, q);
      }
      if (r.tale) lines(r.tale.lines, `nghi.${r.id}.tale`, p + '.tale');
    }
    return errs;
  }

  // ----- Đóng gói trạng thái trận -----
  // S gần như là dữ liệu thuần; chỉ u.weapon trỏ vào một món trong u.inventory → ghi thành chỉ số (wslot).
  function packBattle(S) {
    const o = clone(Object.assign({}, S, { units: [] }));
    o.units = S.units.map(u => {
      const inv = u.inventory || [], k = inv.indexOf(u.weapon), x = clone(Object.assign({}, u, { weapon: null }));
      x.wslot = k; if (k < 0 && u.weapon) x.weapon = clone(u.weapon);
      return x;
    });
    return o;
  }
  function unpackBattle(o) {
    const S = clone(o);
    if (!(S && Number.isInteger(S.w) && Number.isInteger(S.h) && Array.isArray(S.tiles) && S.tiles.length === S.w * S.h && Array.isArray(S.units) && Array.isArray(S.chests)))
      throw new Error('trạng thái trận không hợp lệ');
    for (const u of S.units) {
      if (!u || !u.stats || !Array.isArray(u.inventory)) throw new Error('đơn vị không hợp lệ');
      if (u.wslot >= 0) u.weapon = u.inventory[u.wslot] || null;
      delete u.wslot;
    }
    return S;
  }

  // ----- Thăng class ở màn chương (GDD 5.3, tuần 8 mục 5) -----
  // Danh sách quân trong đội (còn sống, chưa thăng) có đường thăng (classes.json → promotion.paths), kèm lý do chưa thăng được:
  // [{ tpl, cls, lv, to:[...], item, after, story, ok, why: null | 'lv' | 'item' | 'after' | 'story' }]. Không đổi C.
  function promotable(C, data) {
    const P = Core.promoData(data), out = [], done = new Set((C.record || []).map(r => r.chapter));
    for (const m of C.party) {
      if (m.status === 'dead' || (m.tier | 0) > 1) continue;
      const cls = m.cls || data.units.templates[m.tpl].class, p = P.paths[cls]; if (!p) continue;
      const why = p.story ? 'story' : m.lv < P.lv ? 'lv' : p.after && !done.has(p.after) ? 'after' : p.item && !C.convoy.includes(p.item) ? 'item' : null;
      out.push({ tpl: m.tpl, cls, lv: m.lv, to: p.to.slice(), item: p.item || null, after: p.after || null, story: p.story || null, ok: !why, why });
    }
    return out;
  }
  // Thăng quân tpl sang class `to`: dựng đơn vị từ bản ghi đội hình → Core.promote → ghi lại; dùng vật phẩm (bỏ 1 món khỏi convoy).
  // Trả về { ok, C (chiến dịch mới, không sửa C cũ), log } | { ok:false, error }.
  function promote(C, tpl, to, data) {
    const e = promotable(C, data).find(x => x.tpl === tpl);
    if (!e) return { ok: false, error: `${tpl}: không có đường thăng` };
    if (!e.ok) return { ok: false, error: `${tpl}: chưa đủ điều kiện (${e.why})` };
    if (!e.to.includes(to)) return { ok: false, error: `${tpl}: không thăng sang '${to}'` };
    const N = clone(C), i = N.party.findIndex(p => p.tpl === tpl), u = Core.makeUnit(tpl, data, 'ta', 0, 0, 1);
    applyMember(u, N.party[i], data);
    if (C.skillProgress && Core.skillTree(u, data).length) {
      u.skillProgress = true;
      Core.syncSkillTree(u, data);
    }
    const log = Core.promote(u, to, data); if (!log.ok) return log;
    N.party[i] = memberOf(u);
    if (e.item) N.convoy.splice(N.convoy.indexOf(e.item), 1);
    return { ok: true, C: N, log };
  }

  // ----- Quan tiền & cửa hàng (GDD 5.5, tuần 9 mục 3; màn Nghỉ chân / Chợ ở tuần 10) -----
  // Mọi hàm trả { ok:true, C (chiến dịch mới — không sửa C cũ), ... } | { ok:false, code, error }. Không gọi RNG.
  // Nơi để đồ: 'convoy' (kho đồ chiến dịch, mặc định) hoặc id mẫu một quân trong đội:
  //   vật phẩm (items.json) → túi vật phẩm (tối đa items.bagMax) · vũ khí có price (weapons.json) → túi vũ khí (tối đa items.weaponMax,
  //   loại vũ khí phải thuộc class của quân; hạng chưa đủ vẫn mang được, chưa dùng được). Kho đồ chỉ giữ id → vũ khí trong kho luôn đầy độ bền.
  const itemData = data => (data.items && data.items.items) || {};
  const wpnOf = (id, data) => { const w = data.weapons && data.weapons.items[id]; return w && w.price > 0 ? w : null; };
  const shopOf = (id, data) => ((data.items && data.items.shops) || {})[id] || null;
  const priceOf = (id, data) => ((itemData(data)[id] || wpnOf(id, data) || {}).price) | 0;
  const rate = data => (data.items && data.items.sellRate) != null ? data.items.sellRate : .5;
  // Giá bán: price × sellRate; vũ khí có độ bền × uses / maxUses (uses thiếu = đầy). Làm tròn xuống.
  function sellPrice(id, data, uses) {
    const w = wpnOf(id, data), full = w && w.uses ? w.uses : 0, k = full && uses != null ? Math.max(0, Math.min(1, uses / full)) : 1;
    return Math.floor(priceOf(id, data) * rate(data) * k);
  }
  const memberAt = (N, to) => N.party.find(p => p.tpl === to && p.status !== 'dead') || null;
  const weaponMax = data => (data.items && data.items.weaponMax) || 5;
  const clsOf = (m, data) => m.cls || (data.units.templates[m.tpl] || {}).class;
  // Quân m mang thêm được vũ khí id không: null = được, hoặc { code, error }.
  function canCarry(m, id, data) {
    const w = data.weapons.items[id], C = data.classes.classes[clsOf(m, data)] || {};
    if (!(C.weaponTypes || []).includes(w.type)) return { code: 'type', error: `${m.tpl} không dùng được loại ${w.type}` };
    if ((m.inventory || []).length >= weaponMax(data)) return { code: 'full', error: `túi vũ khí của ${m.tpl} đã đầy` };
    return null;
  }
  const newWpn = (id, data) => { const w = data.weapons.items[id]; return w.uses ? { id, uses: w.uses } : { id }; };
  // Bỏ món thứ i khỏi túi vũ khí của m, giữ đúng món đang cầm (slot).
  const dropWpn = (m, i) => { m.inventory.splice(i, 1); m.slot = (m.slot | 0) > i ? m.slot - 1 : (m.slot | 0) === i ? 0 : m.slot | 0; };
  // Cất món id vào `to` (đã clone): lỗi thì trả { code, error }.
  function putTo(N, id, data, to) {
    if (!to || to === 'convoy') { N.convoy.push(id); return null; }
    const m = memberAt(N, to); if (!m) return { code: 'who', error: `không có '${to}' trong đội` };
    if (wpnOf(id, data)) { const e = canCarry(m, id, data); if (e) return e; (m.inventory = m.inventory || []).push(newWpn(id, data)); return null; }
    if ((m.items || []).length >= Core.bagMax(data)) return { code: 'full', error: `túi của ${to} đã đầy` };
    (m.items = m.items || []).push(id); return null;
  }
  // Danh sách hàng của cửa hàng shopId: [{ id, kind: 'item' | 'weapon', price, sell, afford }] (afford: đủ tiền mua 1 món).
  function shopList(C, shopId, data) {
    const sh = shopOf(shopId, data); if (!sh) return [];
    return sh.items.map(id => ({ id, kind: wpnOf(id, data) ? 'weapon' : 'item', price: priceOf(id, data), sell: sellPrice(id, data), afford: (C.money | 0) >= priceOf(id, data) }));
  }
  // Mua 1 món id (vật phẩm hoặc vũ khí) ở cửa hàng shopId, cất vào `to` ('convoy' | tpl).
  function buy(C, shopId, id, data, to) {
    const sh = shopOf(shopId, data); if (!sh) return { ok: false, code: 'shop', error: `không có cửa hàng '${shopId}'` };
    if (!sh.items.includes(id) || !priceOf(id, data)) return { ok: false, code: 'notSold', error: `cửa hàng ${shopId} không bán '${id}'` };
    const price = priceOf(id, data); if ((C.money | 0) < price) return { ok: false, code: 'money', error: `thiếu tiền (${C.money | 0} < ${price})` };
    const N = clone(C); N.money = (C.money | 0) - price;
    const e = putTo(N, id, data, to); if (e) return Object.assign({ ok: false }, e);
    return { ok: true, C: N, price, money: N.money };
  }
  // Bán 1 món id lấy từ `from` ('convoy' | tpl): vật phẩm (items.json) hoặc vũ khí có price; giá = sellPrice. Vật phẩm thăng class, vũ khí bẩm sinh /
  // hạng S không bán. Không bán vũ khí cuối cùng của một quân (túi vũ khí trống thì lần sau quân đó lấy lại túi của mẫu).
  function sell(C, id, data, from) {
    if (!itemData(data)[id] && !wpnOf(id, data)) return { ok: false, code: 'notForSale', error: `'${id}' không bán được` };
    const N = clone(C), m = from && from !== 'convoy' ? memberAt(N, from) : null;
    if (from && from !== 'convoy' && !m) return { ok: false, code: 'who', error: `không có '${from}' trong đội` };
    let gain;
    if (m && wpnOf(id, data)) {
      const inv = m.inventory || [], i = inv.findIndex(it => it.id === id);
      if (i < 0) return { ok: false, code: 'none', error: `${from} không mang '${id}'` };
      if (inv.length <= 1) return { ok: false, code: 'last', error: `không bán vũ khí cuối cùng của ${from}` };
      gain = sellPrice(id, data, inv[i].uses); dropWpn(m, i);
    } else {
      const list = m ? m.items : N.convoy, i = list ? list.indexOf(id) : -1;
      if (i < 0) return { ok: false, code: 'none', error: `không có '${id}' ở ${from || 'convoy'}` };
      list.splice(i, 1); gain = sellPrice(id, data);
    }
    N.money = (C.money | 0) + gain;
    return { ok: true, C: N, gain, money: N.money };
  }
  // Chuyển đồ giữa kho đồ và một quân (sắp túi đồ trước trận — màn Nghỉ chân tuần 10): vật phẩm dùng trong trận hoặc vũ khí.
  function give(C, tpl, id, data) {
    const N = clone(C), m = memberAt(N, tpl), i = N.convoy.indexOf(id);
    if (!m) return { ok: false, code: 'who', error: `không có '${tpl}' trong đội` };
    if (!Core.isItem(id, data) && !(data.weapons && data.weapons.items[id])) return { ok: false, code: 'notItem', error: `'${id}' không phải vật phẩm dùng trong trận / vũ khí` };
    if (i < 0) return { ok: false, code: 'none', error: `kho đồ không có '${id}'` };
    if (data.weapons && data.weapons.items[id]) { const e = canCarry(m, id, data); if (e) return Object.assign({ ok: false }, e); N.convoy.splice(i, 1); (m.inventory = m.inventory || []).push(newWpn(id, data)); return { ok: true, C: N }; }
    if ((m.items || []).length >= Core.bagMax(data)) return { ok: false, code: 'full', error: `túi của ${tpl} đã đầy` };
    N.convoy.splice(i, 1); (m.items = m.items || []).push(id);
    return { ok: true, C: N };
  }
  // Cất 1 món từ quân tpl vào kho đồ. Vũ khí: không cất vũ khí cuối cùng, không cất vũ khí đã mòn (kho chỉ giữ id = đầy độ bền).
  function stash(C, tpl, id, data) {
    const N = clone(C), m = memberAt(N, tpl);
    if (!m) return { ok: false, code: 'who', error: `không có '${tpl}' trong đội` };
    const wi = (m.inventory || []).findIndex(it => it.id === id);
    if (data && data.weapons && data.weapons.items[id] && wi >= 0) {
      const w = data.weapons.items[id], it = m.inventory[wi];
      if (m.inventory.length <= 1) return { ok: false, code: 'last', error: `không cất vũ khí cuối cùng của ${tpl}` };
      if (w.uses && it.uses != null && it.uses < w.uses) return { ok: false, code: 'worn', error: `${id} đã mòn, không cất vào kho được` };
      dropWpn(m, wi); N.convoy.push(id); return { ok: true, C: N };
    }
    const i = m.items ? m.items.indexOf(id) : -1;
    if (i < 0) return { ok: false, code: 'none', error: `túi của ${tpl} không có '${id}'` };
    m.items.splice(i, 1); N.convoy.push(id);
    return { ok: true, C: N };
  }

  // ----- Phong bì + kiểm tra -----
  const envChapter = (C, at) => ({ v: VERSION, kind: 'chapter', at: at || 0, campaign: clone(C) });
  // P: trạng thái Play (36-play). Chỉ lưu tạm khi Play.canSuspend(P).
  const envSuspend = (C, P, at) => ({ v: VERSION, kind: 'suspend', at: at || 0, campaign: clone(C), battle: packBattle(P.S), rng: P.rng.state() });

  // ----- Đèn kéo quân + Dầu Đa Thần (chốt 15/12/2026) -----
  // Bản chụp đầu lượt ta: như lưu tạm, thêm khoá chương / hiệp / lượt để biết còn đúng lượt đang chơi không.
  // Đèn kéo quân: tốn 1 giọt Dầu Đa Thần, về bản chụp này (giữ RNG). P6: thua thì chơi lại từ bản chụp này, không tốn dầu.
  // C.lantern: đã có đèn (Cuội đưa cuối Ch.1). C.oil: số giọt 0–OIL_MAX, mang qua các chương. C.losses: { ch, n } thua liền ở một chương.
  const OIL_MAX = 3, LANTERN_CH = 'ch1', LEND_AFTER = 2;
  const turnKey = (chId, S) => (chId || S.chapter || '') + ':' + (S.round | 0) + ':' + S.turn;
  const envTurn = (C, P, chId, at) => Object.assign(envSuspend(C, P, at), { kind: 'turn', key: turnKey(chId, P.S) });
  const oilOf = C => (C && C.lantern ? Math.max(0, Math.min(OIL_MAX, C.oil | 0)) : 0);
  // Thêm giọt (không quá OIL_MAX); trả { C, gain }.
  function addOil(C, n) { const N = clone(C), before = oilOf(C); N.oil = Math.min(OIL_MAX, before + (n | 0)); return { C: N, gain: N.oil - before }; }
  // Vì sao chưa lùi được (null = được). env: bản chụp đầu lượt (kind 'turn'). Thứ tự: thứ người chơi sửa được nằm sau.
  function rewindWhy(C, P, env, chId) {
    const S = P.S;
    if (!C || !C.lantern || S.trial || S.flute) return 'lantern';
    if (P.over || S.phase !== 'ta' || P.anim || P.battle || P.cut || P.talk || P.levelUp) return 'busy';
    if (!env || env.kind !== 'turn' || env.key !== turnKey(chId, S)) return 'none';
    if (env.scene) return 'scene';
    if (!S.units.some(u => u.side === 'ta' && (u.done || u.moved))) return 'fresh';
    if (!oilOf(C)) return 'oil';
    return null;
  }
  // Bản chụp → lưu tạm để nạp lại, với chiến dịch C (số dầu mới, số lần thua mới).
  const rewindEnv = (env, C, at) => Object.assign(clone(env), { kind: 'suspend', at: at || env.at || 0, campaign: clone(C) });
  function spendOil(C) { if (!oilOf(C)) return null; const N = clone(C); N.oil = oilOf(C) - 1; return N; }
  // Thua một trận ở chương chId. Thua LEND_AFTER lần liền cùng chương và đã có đèn → Cuội cho mượn 1 giọt (vẫn tính trần). Trả { C, lent }.
  // Lời phét của Cuội: số lời đã thành / tổng số lời cược của chiến dịch (màn kết quả, vd 9/14).
  function phetCount(C, data) { const L = chapters(data); let n = 0, all = 0; for (const ch of L) { const k = (ch.bets || []).length; all += k; const a = (C && C.phet && C.phet[ch.id]) || []; for (let i = 0; i < k; i++) n += a[i] ? 1 : 0; } return { n, all }; }
  function noteLoss(C, chId) {
    const N = clone(C), L = N.losses && N.losses.ch === chId ? N.losses : { ch: chId, n: 0 };
    L.n++; N.losses = L;
    if (L.n < LEND_AFTER || !N.lantern) return { C: N, lent: 0 };
    L.n = 0; const r = addOil(N, 1); return { C: r.C, lent: r.gain };
  }

  function checkCampaign(C, data) {
    if (!C || C.kind !== 'campaign' || !MODES.includes(C.mode) || !Number.isInteger(C.chapter) || C.chapter < 0 || !Array.isArray(C.party) || !Array.isArray(C.convoy) || !Array.isArray(C.record)) return 'trạng thái chiến dịch không hợp lệ';   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
    if (C.dangPath !== undefined && !data.units.templates.dang.skillPaths?.includes(C.dangPath)) return 'dangPath';   // [dev]
    if (C.skillProgress !== undefined && typeof C.skillProgress !== 'boolean') return 'skillProgress phải là boolean';   // [dev]
    if (C.story !== undefined && !(Array.isArray(C.story) && C.story.every(k => typeof k === 'string'))) return 'story phải là mảng chuỗi';   // [dev] tuần 9 mục 2
    if (C.more !== undefined && typeof C.more !== 'string') return 'more phải là id chương';   // [dev] tuần 10 mục 1: "còn tiếp"
    if (C.money !== undefined && !(Number.isInteger(C.money) && C.money >= 0)) return 'money phải là số nguyên ≥ 0';   // [dev] tuần 9 mục 3
    for (const k of ['talks', 'lore', 'unreadRelics']) if (C[k] !== undefined && !(Array.isArray(C[k]) && C[k].every(x => typeof x === 'string'))) return k + ' phải là mảng chuỗi';   // [dev] tuần 10 mục 4
    if (C.rest !== undefined && typeof C.rest !== 'string') return 'rest phải là id lần nghỉ chân';   // [dev]
    if (C.lantern !== undefined && typeof C.lantern !== 'boolean') return 'lantern phải là boolean';   // [dev] Đèn kéo quân
    if (C.oil !== undefined && !(Number.isInteger(C.oil) && C.oil >= 0 && C.oil <= OIL_MAX)) return 'oil phải là số nguyên 0–' + OIL_MAX;   // [dev] Dầu Đa Thần
    if (C.phepxuaDone !== undefined && !(Array.isArray(C.phepxuaDone) && C.phepxuaDone.every(k => typeof k === 'string'))) return 'phepxuaDone phải là mảng chuỗi';   // [dev] Phép xưa
    if (C.phet !== undefined && !(C.phet && typeof C.phet === 'object' && !Array.isArray(C.phet) && Object.values(C.phet).every(a => Array.isArray(a) && a.every(v => v === 0 || v === 1)))) return 'phet không hợp lệ';   // [dev] Lời phét của Cuội
    if (C.losses !== undefined && !(C.losses && typeof C.losses.ch === 'string' && Number.isInteger(C.losses.n) && C.losses.n >= 0)) return 'losses không hợp lệ';   // [dev]
    if (C.chapter > chapters(data).length) return 'chương không tồn tại';   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
    for (const m of C.party) {
      if (!m || !data.units.templates[m.tpl] || !m.stats || !Array.isArray(m.inventory)) return 'bản ghi đội hình không hợp lệ';   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
      for (const it of m.inventory) if (!it || !data.weapons.items[it.id]) return `vũ khí lạ '${it && it.id}'`;   // [dev] lỗi dữ liệu cho người làm game, không hiện cho người chơi
      if (m.cls != null && !(data.classes.classes[m.cls] && data.classes.classes[m.cls].tier)) return `class thăng lạ '${m.cls}'`;   // [dev]
      if (m.items !== undefined && !(Array.isArray(m.items) && m.items.every(id => !data.items || (Core.isItem && Core.isItem(id, data))) && m.items.length <= (Core.bagMax ? Core.bagMax(data) : 4))) return 'túi vật phẩm không hợp lệ';   // [dev] tuần 9 mục 3
    }
    return null;
  }
  // Chuỗi JSON → phong bì đã kiểm tra. { ok:true, data } | { ok:false, code:'none'|'corrupt'|'version', error }
  function parse(text, kind, data) {
    if (text == null || text === '') return { ok: false, code: 'none', error: 'chưa có bản lưu' };
    let e; try { e = JSON.parse(text); } catch (x) { return { ok: false, code: 'corrupt', error: 'bản lưu hỏng (không đọc được JSON)' }; }
    if (!e || typeof e !== 'object') return { ok: false, code: 'corrupt', error: 'bản lưu hỏng' };
    if (e.v !== VERSION) return { ok: false, code: 'version', error: `bản lưu phiên bản ${e.v}, game cần phiên bản ${VERSION}` };
    if (e.kind !== kind) return { ok: false, code: 'corrupt', error: `bản lưu sai loại (${e.kind})` };
    const bad = checkCampaign(e.campaign, data);
    if (bad) return { ok: false, code: 'corrupt', error: 'bản lưu hỏng: ' + bad };
    if (kind === 'turn' && typeof e.key !== 'string') return { ok: false, code: 'corrupt', error: 'bản chụp đầu lượt thiếu khoá' };
    if ((kind === 'suspend' || kind === 'turn') && !(e.battle && Number.isInteger(e.rng))) return { ok: false, code: 'corrupt', error: 'bản lưu tạm thiếu trạng thái trận' };
    return { ok: true, data: e };
  }

  // Phong bì → trận sẵn sàng chơi: { ok, C, S, rng, chapter, resumed } | { ok:false, code, error }.
  // rng = seed cho Play.create: đầu chương là seed chương; lưu tạm là trạng thái RNG đã lưu (Core.rng(state) chạy tiếp đúng dãy cũ).
  function begin(env, data) {
    try {
      const C = clone(env.campaign);
      if (C.money === undefined) C.money = 0;   // bản lưu cũ (trước tuần 9 mục 3) thiếu quan tiền
      if (C.talks === undefined) C.talks = []; if (C.lore === undefined) C.lore = [];   // bản lưu cũ (trước tuần 10 mục 4)
      if (C.done) return { ok: true, C, done: true };
      if (env.kind === 'suspend') {
        const S = unpackBattle(env.battle);
        if (data.nghi_chan?.cards && !S.relicKnown) S.relicKnown = loreList(C, data).map(card => card.id);
        for (const u of S.units) if (!data.units.templates[u.tpl]) throw new Error(`mẫu đơn vị lạ '${u.tpl}'`);
        for (const u of S.units) for (const id of u.items || []) if (data.items && !(Core.isItem && Core.isItem(id, data))) throw new Error(`vật phẩm lạ '${id}'`);   // tuần 9 mục 3
        for (const u of S.units) for (const x of u.statuses || []) if (!(x && data.status && data.status.statuses[x.id] && Number.isInteger(x.turns))) throw new Error(`trạng thái lạ '${x && x.id}'`);   // tuần 8
        return { ok: true, C, S, rng: env.rng >>> 0, chapter: chapterOf(C, data), resumed: true };
      }
      const r = startChapter(C, data);
      return { ok: true, C, S: r.S, rng: r.seed, chapter: r.chapter, resumed: false };
    } catch (x) { return { ok: false, code: 'corrupt', error: 'bản lưu hỏng: ' + (x.message || x) }; }
  }

  // ----- Nơi lưu -----
  // backend: { getItem, setItem, removeItem } (giao diện localStorage). Lỗi của backend (đầy bộ nhớ, bị chặn) không ném ra ngoài.
  function memory() { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, _map: m }; }
  function local() {
    try { const ls = typeof localStorage !== 'undefined' ? localStorage : null; if (ls) { ls.setItem('vandang.test', '1'); ls.removeItem('vandang.test'); return ls; } } catch (x) {}
    return memory();   // trình duyệt chặn localStorage (chế độ riêng tư…): vẫn chơi được, chỉ không giữ qua lần tải lại
  }
  function store(backend, data, now) {
    const B = backend || local(), clock = now || (() => Date.now());
    const write = (kind, env) => { try { B.setItem(KEYS[kind], JSON.stringify(env)); return { ok: true }; } catch (x) { return { ok: false, code: 'write', error: 'không ghi được bản lưu: ' + (x.message || x) }; } };
    const read = kind => { let t; try { t = B.getItem(KEYS[kind]); } catch (x) { return { ok: false, code: 'corrupt', error: 'không đọc được bản lưu' }; } return parse(t, kind, data); };
    const clear = kind => { try { B.removeItem(KEYS[kind]); } catch (x) {} };
    return {
      backend: B,
      saveChapter: C => write('chapter', envChapter(C, clock())),
      saveSuspend: (C, P) => write('suspend', envSuspend(C, P, clock())),
      saveTurn: (C, P, chId, extra) => write('turn', Object.assign(envTurn(C, P, chId, clock()), extra || {})),
      saveRaw: (kind, env) => write(kind, env),
      load: read, clear,
      // Bản để Tiếp tục: lưu tạm nếu có và dùng được, không thì lưu chương. errors: các bản lưu có nhưng không dùng được.
      // codes: mã lỗi tương ứng ('corrupt' | 'version') để phần vẽ báo bằng chữ của ngôn ngữ đang chọn (errors chỉ để soi lỗi).
      resume() {
        const errors = [], codes = [];
        for (const kind of ['suspend', 'chapter']) {
          const r = read(kind);
          if (!r.ok) { if (r.code !== 'none') { errors.push(r.error); codes.push(r.code); } continue; }
          const b = begin(r.data, data);
          if (b.ok) return Object.assign(b, { kind, errors, codes });
          errors.push(b.error); codes.push(b.code);
        }
        return { ok: false, code: errors.length ? 'corrupt' : 'none', errors, codes };
      },
    };
  }

  return { phetCount, OIL_MAX, LANTERN_CH, LEND_AFTER, turnKey, envTurn, oilOf, addOil, rewindWhy, rewindEnv, spendOil, noteLoss, prepareWeapon, prepareMember, chooseDangPath, REST_KINDS, validateRests, restById, restAfter, restOf, restParty, leaveRest, talkList, talkMax, hearTalk, loreList, readLore, collectRelics, restScene, skipTo, campaignStats, validateCutscenes, roundOf, roundCount, outroOf, nextRound, shopList, buy, sell, give, stash, sellPrice, promotable, promote, VERSION, KEYS, MODES, RULES, HINT_KEYS, validateCampaign, validateChapters: validateCampaign, chapterMap, chapters, newCampaign, chapterOf, chapterSeed, lanterns, memberOf, applyMember, startChapter, finishChapter, packBattle, unpackBattle, parse, begin, envChapter, envSuspend, memory, local, store };
})();
