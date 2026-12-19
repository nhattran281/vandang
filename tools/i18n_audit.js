// node tools/i18n_audit.js · đối chiếu hai từ điển phát hành.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function translationKeys(dict) {
  return Object.keys(dict).filter(key => !key.startsWith('_')).sort();
}

function placeholders(text) {
  return [...String(text).matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
}

const SHORT = 10;

function audit(vi, en) {
  const viKeys = translationKeys(vi);
  const enKeys = translationKeys(en);
  const shared = viKeys.filter(key => Object.hasOwn(en, key));
  const lengths = text => Array.from(String(text)).length;
  return {
    missingEn: viKeys.filter(key => !Object.hasOwn(en, key)),
    missingVi: enKeys.filter(key => !Object.hasOwn(vi, key)),
    parameterMismatches: shared.flatMap(key => {
      const a = placeholders(vi[key]), b = placeholders(en[key]);
      return a.join(',') === b.join(',') ? [] : [{ key, vi: a, en: b }];
    }),
    // T13-22b: bỏ qua nhãn ngắn (vi ≤ SHORT ký tự, vd "Hủy"/"Cancel"): tiếng Anh tự nhiên dài hơn nhưng không tràn giao diện.
    longEnglish: shared.flatMap(key => {
      const a = lengths(vi[key]), b = lengths(en[key]);
      return a > SHORT && b * 5 > a * 8 ? [{ key, vi: a, en: b }] : [];
    })
  };
}

function sourceText(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (file === path.join(root, 'data', 'i18n')) return [];
    if (entry.isDirectory()) return sourceText(file);
    return entry.isFile() && /\.(js|json|html)$/.test(entry.name) ? [fs.readFileSync(file, 'utf8')] : [];
  }).join('\n');
}

// Prefix động là tham chiếu cấp nhóm. Kiểm tra các ứng viên trước khi xóa khóa.
function unusedCandidates(keys, source) {
  const literals = new Set([...source.matchAll(/['"`]([\w.-]+)['"`]/g)].map(match => match[1]));
  const prefixes = [...new Set([...source.matchAll(/['"]([\w.-]+\.)['"]\s*\+|\?\s*['"]([\w.-]+\.)['"]\s*:\s*['"]([\w.-]+\.)['"]\s*\)\s*\+|`([\w.-]+\.)\$\{/g)]
    .flatMap(match => match.slice(1).filter(Boolean)))];
  return keys.filter(key => !literals.has(key) && !prefixes.some(prefix => key.startsWith(prefix)));
}

if (require.main === module) {
  const vi = require('../data/i18n/vi.json'), en = require('../data/i18n/en.json');
  const report = audit(vi, en);
  const source = ['src', 'data'].map(dir => sourceText(path.join(root, dir))).join('\n');
  const keys = [...new Set([...translationKeys(vi), ...translationKeys(en)])].sort();
  console.log(JSON.stringify({ ...report, unusedCandidates: unusedCandidates(keys, source) }, null, 2));
  if (report.missingEn.length || report.missingVi.length || report.parameterMismatches.length) process.exitCode = 1;
}

module.exports = { audit };
