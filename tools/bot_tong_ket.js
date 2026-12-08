// Tổng kết sau chay_bot.cmd / chay_bot_mac.command: đọc tools/shots/bot-report-ch1…ch8.json → một dòng "thắng X/8". Chạy: node tools/bot_tong_ket.js
// Chương không có báo cáo (bot sập) tính là chưa thắng. Hiệp chưa cuối (Ch.8) không tính là thắng chương.
const fs = require('fs'), path = require('path');
let wins = 0; const lost = [], dirty = [];
for (let i = 1; i <= 8; i++) {
  const ch = 'ch' + i; let M;
  try { M = JSON.parse(fs.readFileSync(path.join(__dirname, 'shots', `bot-report-${ch}.json`), 'utf8')); } catch (e) { lost.push(ch + ' (không có báo cáo)'); continue; }
  if (M.chapters.some(c => c.win && !c.round)) wins++; else lost.push(`${ch} (${M.status})`);
  if (M.softlocks.length || M.errors.length) dirty.push(`${ch} (kẹt ${M.softlocks.length}, lỗi console ${M.errors.length})`);
}
console.log(`TỔNG KẾT: thắng ${wins}/8` + (lost.length ? ' · chưa thắng: ' + lost.join(', ') : '') + (dirty.length ? ' · cần xem: ' + dirty.join(', ') : ''));
