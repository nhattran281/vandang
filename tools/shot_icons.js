// ===== Vân Đăng · Bảng xem icon (tuần 7 mục 6) =====
// Vẽ mọi icon trong data/icons.json bằng chính src/71-icons.js ở 24 px và 32 px (màu gợi ý + vàng HUD), trên nền bảng HUD
// và trên nút chính (nền vàng), rồi chụp tools/shots/icons-sheet.png bằng Chrome không giao diện (DPR 3, như điện thoại).
// Chạy: CHROME=/usr/bin/google-chrome node tools/shot_icons.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.dirname(__dirname), OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const icons = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/icons.json'), 'utf8'));
const lib = fs.readFileSync(path.join(ROOT, 'src/71-icons.js'), 'utf8');
const keys = Object.keys(icons.icons), cols = 6, cw = 150, rh = 58, W = cols * cw + 16, H = Math.ceil(keys.length / cols) * rh + 40;
const html = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#26322a"><canvas id=c></canvas><script>
const DATA = { icons: ${JSON.stringify(icons)} };
${lib}
const cv = document.getElementById('c'), d = 3; cv.width = ${W} * d; cv.height = ${H} * d; cv.style.width = '${W}px';
const c = cv.getContext('2d'); c.scale(d, d);
c.fillStyle = '#26322a'; c.fillRect(0, 0, ${W}, ${H});
c.fillStyle = '#eee'; c.font = '600 13px system-ui'; c.fillText('Icon HUD Vân Đăng — 24 px (màu gợi ý) · 32 px · 24 px vàng HUD · trên nút chính', 8, 20);
${JSON.stringify(keys)}.forEach((k, i) => {
  const x = 8 + (i % ${cols}) * ${cw}, y = 30 + ((i / ${cols}) | 0) * ${rh};
  c.fillStyle = 'rgba(8,10,16,.75)'; c.fillRect(x, y, ${cw} - 6, ${rh} - 6);
  Icons.draw(c, k, x + 4, y + 4, 24); Icons.draw(c, k, x + 32, y + 1, 32); Icons.draw(c, k, x + 70, y + 4, 24, '#ffd27a');
  c.fillStyle = 'rgba(232,176,74,.92)'; c.fillRect(x + 100, y + 2, 32, 32); Icons.draw(c, k, x + 104, y + 6, 24, '#1a1208', { flat: true });
  c.fillStyle = '#bbb'; c.font = '10px system-ui'; c.fillText(k + (DATA.icons.icons[k].src === 'kenney' ? ' (Kenney)' : ''), x + 4, y + 47);
});
</script>`;
const page = path.join(OUT, 'icons-sheet.html'); fs.writeFileSync(page, html);
const r = spawnSync('node', [path.join(__dirname, 'cdp.js'), 'x', `${W},${H}`, 'wait:600', 'shot:icons-sheet'], { env: { ...process.env, PAGE: 'file://' + page, MOBILE: '1', DPR: '3' }, timeout: 60000, encoding: 'utf8' });
process.stdout.write((r.stdout || '') + (r.stderr || ''));
if (r.status !== 0) { console.error('lỗi chụp', r.status, r.signal); process.exit(1); }
