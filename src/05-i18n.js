// ===== Vân Đăng · Đa ngôn ngữ (GDD 12.1, tuần 6 mục 2) =====
// Logic thuần: không THREE, không DOM (chạy được trong Node). Chuỗi chữ ở data/i18n/<lang>.json (build.py nhúng vào DATA.i18n).
// Khóa phẳng dạng 'nhom.id.phan'. Tham số {ten} thay bằng giá trị truyền vào. Thiếu khóa ở ngôn ngữ đang chọn → lấy tiếng Việt → trả về khóa.
// Dữ liệu trò chơi (units, weapons, skills, chapters…) KHÔNG chứa chữ cho người chơi: tên/mô tả tra theo id ở đây (Txt.*).
// Logic (34–39) không ghép chữ: trả về loại + uid/tpl; phần vẽ (72-hud, 90-main) gọi Txt để ra câu.
const I18N = (() => {
  const LANGS = ['vi', 'en'];   // sau thêm 'zh' (GDD 12.1)
  const BASE = 'vi';
  let dict = {}, cur = BASE;
  // dicts: { vi: {...}, en: {...} } (DATA.i18n). Bỏ khóa bắt đầu bằng '_' (ghi chú).
  function load(dicts) { dict = dicts || {}; if (!dict[cur]) cur = BASE; }
  function setLang(l) { if (!LANGS.includes(l) || !dict[l]) return false; cur = l; return true; }
  const lang = () => cur;
  const has = (key, l) => !!(dict[l || cur] && Object.prototype.hasOwnProperty.call(dict[l || cur], key));
  function fill(s, p) { return p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined && p[k] !== null ? String(p[k]) : m)) : s; }
  function t(key, p) {
    const d = dict[cur] || {}, b = dict[BASE] || {};
    const s = Object.prototype.hasOwnProperty.call(d, key) ? d[key] : Object.prototype.hasOwnProperty.call(b, key) ? b[key] : key;
    return fill(String(s), p);
  }
  // Ngôn ngữ mặc định: đã lưu → theo trình duyệt (vi* → vi, còn lại en) → vi.
  function pick(saved, nav) {
    if (LANGS.includes(saved)) return saved;
    if (typeof nav === 'string' && nav) return /^vi/i.test(nav) ? 'vi' : 'en';
    return BASE;
  }
  const keys = l => Object.keys(dict[l] || {}).filter(k => k[0] !== '_');
  return { LANGS, BASE, load, setLang, lang, has, t, fill, pick, keys };
})();
const T = I18N.t;

// Ghép chữ cho người chơi từ dữ liệu trò chơi (tên đơn vị, vũ khí, kỹ năng, mục tiêu chương, lý do thắng/thua…).
const Txt = (() => {
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const tplOf = u => typeof u === 'string' ? u : u && u.tpl;
  const unit = u => T('unit.' + tplOf(u) + '.name');
  const title = u => { const k = 'unit.' + tplOf(u) + '.title'; return I18N.has(k) || I18N.has(k, I18N.BASE) ? T(k) : ''; };
  const weapon = w => !w ? '' : w.skill ? skill(w.skill) : T('weapon.' + (w.id || w));
  // Đồ trong rương: vũ khí (weapon.<id>) hoặc vật phẩm khác (item.<id>).
  // Tuần 9 mục 3: rương quan tiền { tien: N } → "N quan".
  const item = id => id && typeof id === 'object' ? T('money.n', { n: id.tien | 0 }) : I18N.has('weapon.' + id) || I18N.has('weapon.' + id, I18N.BASE) ? T('weapon.' + id) : T('item.' + id);
  const itemDesc = id => T('item.' + id + '.desc');
  const wtype = ty => T('wtype.' + ty);
  const eff = id => T('eff.' + id);
  const cls = id => T('class.' + id);
  const terrain = id => T('terrain.' + id);
  const skill = id => T('skill.' + id + '.name');
  const skillDesc = id => T('skill.' + id + '.desc');
  const res = id => T('res.' + id);
  const status = id => T('status.' + id);
  const stat = k => T('stat.' + k);
  const map = id => T('map.' + id);
  const chapter = id => T('ch.' + id + '.title');
  const side = s => T('side.' + s);
  const names = l => l.map(unit).join(T('join.and'));
  // Câu hội thoại / gợi ý của chương: khóa ch.<id>.<intro|outro>.<i> · ch.<id>.hint.<trạng thái>.
  const line = (chId, kind, i) => T(`ch.${chId}.${kind}.${i}`);
  const hint = (chId, k, args) => T(`ch.${chId}.hint.${k}`, args);
  // Mục tiêu chương (Core.normalizeGoal): { win, lose } là câu hoàn chỉnh. c.textKey → goal.custom.<textKey> (câu riêng của chương).
  function goal(G) {
    const W = c => c.textKey ? T('goal.custom.' + c.textKey)
      : c.type === 'reach' ? T('goal.win.reach', { who: names(c.units || ['dang']) })
      : c.type === 'boss' ? (c.tpl ? T('goal.win.bossOf', { who: unit(c.tpl) }) : T('goal.win.boss'))
      : c.type === 'survive' ? T('goal.win.survive', { n: c.turns })
      : c.type === 'rescue' ? T('goal.win.rescue', { who: unit(c.tpl || 'linh') })   // giải cứu (tuần 10 mục 2)
      : c.type === 'light' && c.count > 1 ? T('goal.win.lightN', { n: c.count })   // thắp tháp (tuần 9 mục 2)
      : T('goal.win.' + c.type);
    const L = c => c.textKey ? T('goal.custom.' + c.textKey) : c.type === 'turns' ? T('goal.lose.turns', { n: c.turns }) : c.type === 'protect' ? T('goal.lose.protect', { who: unit(c.tpl) }) : T('goal.lose.' + c.type);
    return { win: cap(G.win.map(W).join(T('join.or'))), lose: cap([T('goal.lose.lord', { a: unit('dang'), b: unit('linh') })].concat(G.lose.map(L)).join(' · ')) };
  }
  // Lý do thắng/thua (P.over từ Play / Core.outcome): { win, type, uid?, turns? }; S để tra tên quân theo uid.
  function outcome(o, S) {
    const who = o.uid != null && S ? S.units.find(u => u.uid === o.uid) : null;
    if (!o.win && (o.type === 'lord' || o.type === 'protect')) return T('outcome.fell', { who: who ? unit(who) : '?' });
    if (!o.win && o.type === 'turns') return T('outcome.turns', { n: o.limit != null ? o.limit : '' });
    return T((o.win ? 'outcome.win.' : 'outcome.lose.') + o.type);
  }
  return { cap, unit, title, weapon, item, itemDesc, wtype, eff, cls, terrain, skill, skillDesc, res, status, stat, map, chapter, side, names, line, hint, goal, outcome };
})();
