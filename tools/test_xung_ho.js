// Kiểm thử xưng hô trong cốt truyện (không cần trình duyệt): node tools/test_xung_ho.js
// Dò câu tiếng Việt theo người nói (data/chapters.json, data/nghi_chan.json, câu talk.* của chiêu mộ):
// - Linh không bao giờ tự xưng "em".
// - Linh với Đăng: "cha / con" tới trước mốc đổi; "chú / cháu" từ mốc đổi tới hết hiệp 1 Ch.8; "cha / con" lại từ hiệp 2 Ch.8.
// - Cuội tự xưng "tôi", không xưng "ta" ở đầu câu.
// Mốc đổi đặt ở DOI bên dưới; sửa cảnh thú nhận Ch.7 thì dời mốc theo.
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.dirname(__dirname);
const rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const VI = rd('data/i18n/vi.json'), CH = rd('data/chapters.json').chapters, NGHI = rd('data/nghi_chan.json');
let n = 0, loi = []; const t = (name, fn) => { loi = []; fn(); assert.ok(!loi.length, `${name}:\n${loi.join('\n')}`); n++; console.log('ok', name); };

// Câu theo thứ tự cốt truyện: chương → nghỉ chân sau chương đó. Mỗi câu { key, who, voi?, giai }.
const cau = []; let giai = 0; const moc = {};
const them = (prefix, arr, voi) => (arr || []).forEach((l, i) => cau.push({ key: `${prefix}.${i}`, who: l.who, voi, giai }));
for (const ch of CH) {
  moc[ch.id] = giai;
  them(`ch.${ch.id}.intro`, ch.intro); them(`ch.${ch.id}.outro`, ch.outro);
  for (const r of ch.recruit || []) r.lines.forEach((w, i) => cau.push({ key: `talk.${r.tpl}.${i}`, who: w === '_by' ? null : w, giai }));
  (ch.rounds || []).forEach((r, j) => { moc[`${ch.id}.r${j + 1}`] = ++giai; them(`ch.${ch.id}.r${j + 1}.outro`, r.outro); });
  giai++;
  for (const r of NGHI.rests.filter(x => x.after === ch.id)) {
    moc[r.id] = giai;
    for (const tk of r.talks) them(`nghi.${r.id}.talk.${tk.id}`, tk.lines, tk.who.filter(w => w !== undefined));
    if (r.tale) them(`nghi.${r.id}.tale`, r.tale.lines, ['cuoi']);
    giai++;
  }
}
const DOI = moc.nghi_ch7, HET = moc['ch8.r2'];
const tu = (s, w) => new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, 'iu').test(s);

t('mọi câu dò được đều có chữ tiếng Việt', () => {
  assert.ok(DOI !== undefined && HET !== undefined, 'thiếu mốc nghi_ch7 hoặc hiệp 2 Ch.8');
  for (const c of cau) assert.ok(typeof VI[c.key] === 'string', `thiếu ${c.key}`);
});
t('Linh không tự xưng "em"', () => {
  for (const c of cau) if (c.who === 'linh' && tu(VI[c.key], 'em')) loi.push(`${c.key}: Linh xưng "em" — ${VI[c.key]}`);
});
t('Linh với Đăng: cha/con → chú/cháu → cha/con đúng mốc', () => {
  for (const c of cau) {
    if (c.who !== 'linh') continue;
    // Câu nghỉ chân chỉ tính khi đang nói với Đăng; câu chương thì nói với cả đội, có Đăng nghe.
    if (c.voi && !c.voi.includes('dang')) continue;
    const s = VI[c.key], chu = /chú Đăng/i.test(s) || (c.voi && tu(s, 'chú')) || (c.voi && tu(s, 'cháu'));
    const cha = tu(s, 'cha');
    if (c.giai < DOI && chu) loi.push(`${c.key}: Linh gọi Đăng là chú trước mốc đổi — ${s}`);
    if (c.giai >= DOI && c.giai < HET && cha) loi.push(`${c.key}: Linh gọi Đăng là cha trong đoạn chú/cháu — ${s}`);
    if (c.giai >= HET && chu) loi.push(`${c.key}: Linh gọi Đăng là chú sau hiệp 2 Ch.8 — ${s}`);
  }
});
t('Cuội xưng "tôi", không xưng "ta" ở đầu câu', () => {
  for (const c of cau) if (c.who === 'cuoi' && /(^|[.!?…]\s*)Ta\s/u.test(VI[c.key])) loi.push(`${c.key}: Cuội xưng "ta" — ${VI[c.key]}`);
});
t('câu mới CT-B1-C1-C3 (Vô Minh cuối Ch.4, 6 cuộc trò chuyện) nằm trong phần dò', () => {
  const keys = new Set(cau.map(c => c.key));
  const want = ['ch.ch4.outro.7', 'nghi.nghi_ch4.talk.su_meo.2', 'nghi.nghi_ch5.talk.hung_meo.4', 'nghi.nghi_ch5.talk.tran_cuoi.4',
    'nghi.nghi_ch6.talk.lam_dang.4', 'nghi.nghi_ch6.talk.meo_su.3', 'nghi.nghi_ch7.talk.son_linh.4'];
  for (const k of want) if (!keys.has(k)) loi.push('thiếu ' + k);
  // Sư Không tự xưng "bần tăng", không xưng "tôi"
  for (const c of cau) if (c.who === 'su_khong' && /(^|[^\p{L}])tôi([^\p{L}]|$)/iu.test(VI[c.key])) loi.push(`${c.key}: Sư Không xưng "tôi" — ${VI[c.key]}`);
});
console.log(`${n} nhóm kiểm thử xưng hô đạt (${cau.length} câu)`);
