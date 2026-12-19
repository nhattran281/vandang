// Mô phỏng các seed 1..N. Mẫu và mạnh dùng cùng đội hình, cách dựng ở simulate trong sim_lib.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { loadGame, simulate } = require('./sim_lib');
const defaults = { ch1: 100, ch2: 100, ch3: 100, ch4: 100, ch5: 100, ch6: 100, ch7: 80, ch8: 90 };
const shots = path.join(__dirname, 'shots');
const round = value => Number(value.toFixed(2));
const count = (table, key, n = 1) => { table[key] = (table[key] || 0) + n; };

function summarize(chapter, seeds, team, lanterns) {
  const game = loadGame();
  const totals = { thắng: 0, thua: 0, hòa: 0 }, losses = {}, units = {}, skills = {}, rounds = [];
  const turns = [], waiting = [], events = {}, levels = {};   // levels: tổng cấp cuối trận theo mẫu quân phe ta (T13-4)
  const douser = { wins: 0, winsHit2: 0, hits: 0 };   // T13-5: quân dap_lua (Ngư tinh) bị đánh trúng trong các trận thắng
  for (let seed = 1; seed <= seeds; seed++) {
    const match = simulate(game, chapter, seed, team, lanterns);
    lanterns = match.lanterns;
    if (match.waits.length) waiting.push({ seed, waits: match.waits });
    count(totals, match.result);
    turns.push(match.turns);
    if (match.cause) count(losses, match.cause);
    for (const [k, n] of Object.entries(match.events || {})) count(events, k, n);
    const dl = Object.entries(match.units).filter(([key]) => (game.data.units.templates[key.split('/')[1]]?.traits || []).some(t => t.type === 'dap_lua'));
    if (dl.length && match.result === 'thắng') {
      const h = dl.reduce((a, [, u]) => a + u.hits, 0);
      douser.wins++; douser.hits += h; if (h >= 2) douser.winsHit2++;
    }
    for (const [tpl, lv] of Object.entries(match.levels || {})) { const r = levels[tpl] ||= { n: 0, sum: 0 }; r.n++; r.sum += lv; }
    for (const [skill, n] of Object.entries(match.skills)) count(skills, skill, n);
    for (const [key, u] of Object.entries(match.units)) {
      const type = key.split('/').slice(0, 2).join('/');
      const row = units[type] ||= { appearances: 0, fallen: 0, dealt: 0, received: 0, boss: false };
      row.appearances++;
      row.fallen += Number(u.fallen);
      row.dealt += u.dealt;
      row.received += u.received;
      row.boss ||= u.boss;
    }
    match.rounds.forEach((r, i) => {
      const row = rounds[i] ||= { reached: 0, wins: 0, losses: 0, draws: 0, turns: 0 };
      row.reached++;
      row[r.result === 'thắng' ? 'wins' : r.result === 'thua' ? 'losses' : 'draws']++;
      row.turns += r.turns;
    });
  }
  for (const row of Object.values(units)) {
    row.fallenPct = round(100 * row.fallen / row.appearances);
    row.meanDealt = round(row.dealt / row.appearances);
    row.meanReceived = round(row.received / row.appearances);
  }
  for (const row of rounds) row.meanTurns = round(row.turns / row.reached);
  return { chapter, team, lanterns, seeds, totals, winPct: round(100 * totals.thắng / seeds), losses,
    turns: { mean: round(turns.reduce((sum, n) => sum + n, 0) / seeds), min: turns.reduce((a,b) => Math.min(a,b)), max: turns.reduce((a,b) => Math.max(a,b)) },
    units, skills, rounds, waiting, events,
    levels: Object.fromEntries(Object.entries(levels).map(([tpl, r]) => [tpl, round(r.sum / r.n)])),
    douser: douser.wins ? { wins: douser.wins, hit2Pct: round(100 * douser.winsHit2 / douser.wins), meanHits: round(douser.hits / douser.wins) } : null };
}

function save(file, content) {
  const temp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(temp, content);
  fs.renameSync(temp, file);
}

const list = obj => Object.entries(obj).map(([key, n]) => key + ' × ' + n).join(', ') || '—';

function writeTable() {
  const reports = fs.readdirSync(shots).filter(file => /^balance-ch[1-8]-(mau|manh|chuan)-den\d+\.json$/.test(file))
    .map(file => JSON.parse(fs.readFileSync(path.join(shots, file), 'utf8')));
  const lines = ['# Mô phỏng cân bằng', '', 'Seed từ 1 đến N. Hòa khi hết 40 lượt. Sát thương là số ghi trong nhật ký đòn đánh, phản đòn và kỹ năng, gồm đòn lan. Tỷ lệ ngã và sát thương trung bình tính trên số quân cùng mẫu đã xuất hiện. Boss tính theo từng mẫu đã xuất hiện, gồm các hiệp thực sự tới được.', '',
    '| Chương | Đội | Đèn | N | Thắng / thua / hòa | Thắng % | Lượt TB / min / max | Thua do | Boss bị hạ |',
    '|---|---|---:|---:|---|---:|---|---|---|'];
  for (const r of reports) {
    const bosses = Object.entries(r.units).filter(([, u]) => u.boss).map(([k,u]) => k + ' ' + u.fallenPct + '%').join(', ') || '—';
    lines.push(`| ${r.chapter} | ${r.team} | ${r.lanterns} | ${r.seeds} | ${r.totals.thắng}/${r.totals.thua}/${r.totals.hòa} | ${r.winPct} | ${r.turns.mean}/${r.turns.min}/${r.turns.max} | ${list(r.losses)} | ${bosses} |`);
  }
  for (const r of reports) {
    lines.push('', `## ${r.chapter} · ${r.team} · ${r.lanterns} đèn`, '', 'Kỹ năng: ' + list(r.skills), '');
    if (r.levels) lines.push('Cấp TB cuối trận: ' + (Object.entries(r.levels).map(([k, v]) => k + ' ' + v).join(', ') || '—'), '');
    r.rounds.forEach((v,i) => lines.push(`- Hiệp ${i+1}: tới ${v.reached}, thắng/thua/hòa ${v.wins}/${v.losses}/${v.draws}, TB ${v.meanTurns} lượt.`));
    if (r.douser) lines.push(`- Ngư tinh (dap_lua): trận thắng bị đánh trúng ≥ 2 lần ${r.douser.hit2Pct}%, TB ${r.douser.meanHits} đòn trúng · dập lửa ${r.events?.douse || 0} · lặn lùi ${r.events?.retreat || 0}.`);
    lines.push('', '| Phe / mẫu quân | Số quân | Ngã % | ST gây TB | ST nhận TB |', '|---|---:|---:|---:|---:|');
    for (const [key,u] of Object.entries(r.units)) lines.push(`| ${key} | ${u.appearances} | ${u.fallenPct} | ${u.meanDealt} | ${u.meanReceived} |`);
    if (r.waiting.length) {
      lines.push('', '### Đứng chờ khi hòa hiệp 1', '');
      for (const { seed, waits } of r.waiting) {
        const lastTurn = waits.at(-1).turn;
        const last = waits.filter(w => w.turn === lastTurn).map(w => `${w.unit} (${w.x},${w.y})`);
        lines.push(`- Seed ${seed}, lượt ${lastTurn}: ${last.join(', ')}. JSON có toàn bộ lượt đứng chờ.`);
      }
    }
  }
  save(path.join(shots, 'balance.md'), lines.join('\n') + '\n');
}

function main(args) {
  const flags = args.filter(a => a.startsWith('--'));
  const positional = args.filter(a => !a.startsWith('--'));
  const [chapter = 'all', n] = positional;
  const teams = flags.filter(flag => /^--team=(mau|manh|chuan)$/.test(flag));
  const dens = flags.filter(flag => /^--den=(0|[1-9]\d*)$/.test(flag));
  const team = teams[0]?.slice(7) || 'mau';
  const lanterns = dens.length ? Number(dens[0].slice(6)) : undefined;
  if (flags.length !== teams.length + dens.length || teams.length > 1 || dens.length > 1 ||
      (dens.length && (!Number.isSafeInteger(lanterns) || lanterns > 0x7fffffff || !['ch8', 'all'].includes(chapter))) ||
      positional.length > 2 || (chapter !== 'all' && !Object.hasOwn(defaults, chapter)) ||
      (n !== undefined && (!/^[1-9]\d*$/.test(n) || !Number.isSafeInteger(Number(n))))) {
    throw new Error('Cách dùng: node tools/sim_balance.js [ch1..ch8|all] [số seed] [--team=mau|manh|chuan] [--den=N cho ch8]');
  }
  if (chapter === 'all') {
    for (const ch of Object.keys(defaults)) {
      const params = [__filename, ch, ...(n ? [n] : []), '--team=' + team, ...(ch === 'ch8' ? dens : [])];
      const child = spawnSync(process.execPath, params, { stdio: 'inherit', timeout: 300000 });
      if (child.error || child.status !== 0) throw child.error || new Error(ch + ' lỗi');
    }
    return;
  }
  const report = summarize(chapter, Number(n || defaults[chapter]), team, lanterns);
  fs.mkdirSync(shots, { recursive: true });
  const json = JSON.stringify(report, null, 2) + '\n', file = 'balance-' + chapter;
  save(path.join(shots, `${file}-${team}-den${report.lanterns}.json`), json);
  save(path.join(shots, file + '.json'), json);
  writeTable();
  console.log(chapter, team, report.lanterns, 'đèn ·', report.seeds, 'seed · thắng', report.winPct + '%');
}

try { main(process.argv.slice(2)); }
catch (err) { console.error(err.message); process.exitCode = 1; }
