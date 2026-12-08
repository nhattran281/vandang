// Chạy các công cụ QA và tổng hợp số liệu của đúng lần chạy hiện tại.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const root = path.resolve(__dirname, '..');
const html = path.join(root, 'index.html');
const shots = path.join(__dirname, 'shots');
const windows = process.platform === 'win32';

// Mỗi nhóm có tối đa 7 cảnh để giữ giới hạn 300 giây.
const mobileGroups = [
  ['cơ bản', '^(title|intro|chon|menu|dubao|kynang|tran)$'],
  ['chương 4–6', '^(noichuyen|thoai|thap|kynang5|dubao5|kynang6|chatre6)$'],
  ['chương 7–8', '^(giaicuu7|daubay7|intro8|trieu8|hiep2|chuyenhiep)$'],
  ['nghỉ chân', '^(nghics|nghi|nghicho|nghitalk|nghichon|nghidoi|nghi6)$'],
  ['nghỉ chân · túi và cửa hàng', '^(nghitui|nghimua|nghimuacho|nghiban|nghiso|nghithang|nghilang)$'],
  ['nghỉ chân · Sổ tay có hình', '^(nghidai|nghiquai|nghimanchinh|nghisotay)$'],
  ['cảnh kết và cài đặt', '^(thapsang|cutscene|hetchiendich|caidat|ketqua|vatpham|dubaovp)$'],
  ['giao diện gọn và trận ngang', '^(menuchinh|chitiet|xoaynhac|vongnut|cachchoi)$']
];

function run(command, args, limit, env, signal) {
  return new Promise(resolve => {
    const start = performance.now();
    const child = spawn(command, args, { cwd: root, env, windowsHide: true, detached: !windows });
    const output = [];
    let timedOut = false;
    let error;
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', chunk => output.push(chunk));
    }
    const stop = () => {
      if (!child.pid) return;
      if (windows) {
        spawnSync('taskkill.exe', ['/pid', String(child.pid), '/t', '/f'], { timeout: 5000, windowsHide: true });
        child.kill();
      } else {
        try { process.kill(-child.pid, 'SIGKILL'); }
        catch (err) { if (err.code !== 'ESRCH') error = err; }
      }
    };
    const timer = setTimeout(() => { timedOut = true; stop(); }, limit * 1000);
    signal.addEventListener('abort', stop, { once: true });
    child.once('error', err => { error = err; });
    child.once('close', (code, exitSignal) => {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
      resolve({
        status: signal.aborted ? 'FAIL' : timedOut ? 'TIMEOUT' : code === 0 ? 'PASS' : 'FAIL',
        code,
        seconds: ((performance.now() - start) / 1000).toFixed(1),
        detail: signal.aborted ? 'đã hủy' : timedOut ? `quá ${limit} giây` : error?.message || (code ? `mã thoát ${code}` : exitSignal || ''),
        output: Buffer.concat(output).toString('utf8')
      });
    });
  });
}

function browserEnv() {
  try {
    const { chromium } = require('playwright');
    const candidates = process.env.CHROME ? [process.env.CHROME] : [
      ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
        .filter(Boolean).map(dir => path.join(dir, 'Google', 'Chrome', 'Application', 'chrome.exe')),
      '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
      chromium.executablePath()
    ];
    const chrome = candidates.find(file => fs.existsSync(file));
    return chrome ? { CHROME: chrome } : { missing: 'Chrome/Chromium' };
  } catch {
    return { missing: 'Playwright' };
  }
}

function metrics(kind, report) {
  if (!report) return '';
  if (kind === 'bot') {
    const chapters = (report.chapters || []).map(c =>
      `${c.ch || '?'}${c.round ? ` hiệp ${c.round}` : ''} ${c.win ? 'thắng' : 'thua/dừng'}, lượt ${c.turns ?? c.turn ?? '?'}${c.reason ? ` (${c.reason})` : ''}`);
    const rests = (report.rests || []).map(rest => `${rest.id} → ${rest.next ?? 'chưa tới chương sau'}`);
    return [chapters.join('; '), rests.length && `Nghỉ chân: ${rests.join('; ')}`, `chạm hụt ${report.missTaps}/${report.taps}, kẹt ${report.softlocks.length}, console ${report.errors.length}`, report.note]
      .filter(Boolean).join('. ');
  }
  if (kind === 'mobile' || kind === 'tiles') {
    const failures = report.report.filter(row => row.bad.length);
    const fonts = report.report.map(row => row.fontMin).filter(Number.isFinite);
    const checks = `${report.report.length - failures.length}/${report.report.length} trạng thái đạt, console ${report.errors.length}`;
    return [checks, fonts.length && `chữ nhỏ nhất ${Math.min(...fonts)} px`,
      ...failures.slice(0, 3).map(row => `${row.view}/${row.state}: ${row.bad[0]}`)].filter(Boolean).join('. ');
  }
  const counts = [report.stepMs, report.hudMs];
  const js = counts.every(stat => stat.n > 0 && Number.isFinite(stat.avg))
    ? counts.reduce((total, stat) => total + stat.avg, 0) : null;
  const perf = js === null ? 'chưa đủ mẫu JS' : `JS trung bình ${js.toFixed(2)} ms/khung`;
  const p1 = report.battles > 0 ? `${report.battles} trận ghi nhận` : 'P1: chưa đo (0 trận)';
  const p4 = report.battles > 0 && js !== null ? `, ${js < 8 ? 'đạt' : 'vượt'} ngưỡng 8 ms` : '';
  return `${perf}${p4}, ${report.calls} draw call, ${report.tris} tam giác, q${report.quality}, console ${report.errors.length}, ${report.htmlBytes} byte, ${p1}`;
}

const escapeCell = value => String(value || '—').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

function writeSummary(mode, runDir, steps, mobile, beforeBytes, builtBytes) {
  const counts = ['PASS', 'FAIL', 'TIMEOUT', 'SKIP']
    .map(status => `${steps.filter(step => step.status === status).length} ${status}`).join(' · ');
  const icons = { PASS: '✅', FAIL: '❌', TIMEOUT: '⏱️', SKIP: '⏭️' };
  const rows = steps.map(step => {
    const details = [step.detail, step.metrics].filter(Boolean).join('. ');
    return `| ${step.name} | ${icons[step.status]} ${step.status} | ${step.seconds ?? '—'} | ${escapeCell(details)} | [log](${path.basename(runDir)}/${step.id}.log) |`;
  });
  const mobileRows = Object.entries(mobile).map(([lang, reports]) => {
    const states = reports.flatMap(report => report.report);
    const passed = states.filter(row => !row.bad.length).length;
    const errors = new Set(reports.flatMap(report => report.errors));
    const done = reports.length === mobileGroups.length ? 'đủ nhóm' : `${reports.length}/${mobileGroups.length} nhóm có số liệu`;
    return `- Mobile ${lang}: ${passed}/${states.length} trạng thái đạt, ${errors.size} lỗi console riêng biệt (${done}).`;
  });
  fs.writeFileSync(path.join(shots, 'qa-report.md'), [
    '# QA tổng · Vân Đăng', '', `- Chế độ \`${mode}\` · ${new Date().toISOString()}`,
    `- Kết quả ${counts}`,
    `- Tổng thời gian các bước: ${steps.reduce((sum, step) => sum + Number(step.seconds ?? 0), 0).toFixed(1)} giây`,
    `- Dung lượng index.html trước chạy ${beforeBytes} byte, sau build ${builtBytes ?? 'chưa đo'}${builtBytes === null ? '' : ' byte'}, sau khôi phục ${fs.statSync(html).size} byte`,
    ...(builtBytes === null ? ['- Các bước trình duyệt dùng index.html có sẵn vì build không hoàn tất.'] : []),
    '', '| Bước | Kết quả | Giây | Số liệu | Log |', '|---|---|---:|---|---|', ...rows, '',
    '## Tổng hợp mobile', '', ...mobileRows,
    '- Chạm mọi ô được ghi ở bước riêng, dùng tuyến kiểm tra chung của công cụ.', '',
    '## Đối chiếu checklist', '',
    '- M1–M6 đo bằng QA mobile với các kiểm tra có sẵn, gồm cạnh chạm ≥ 44 px, khoảng cách ≥ 6 px, chữ ≥ 12 px, vùng an toàn, vùng ngón cái và bảng che mục tiêu. Xem log để biết lỗi cụ thể.',
    '- M7 đối chiếu số chạm hụt với mục tiêu 0. Bước Q1 kiểm luồng Ch.1 → Nghỉ chân → Ch.2, còn các bước bot từng chương kiểm kết quả từng màn.',
    '- Trạng thái của bước lấy theo mã thoát, thời hạn và báo cáo của công cụ. Các ngưỡng bên dưới được đối chiếu bằng số đo trong bảng.',
    '- P1/P4 đo Chrome headless với CPU chậm ×4. Đối chiếu JS logic + HUD < 8 ms/khung. Checklist không đặt ngưỡng draw call hay tam giác.',
    '- P6 ghi kích thước thực tế. P7 yêu cầu 0 lỗi console. FPS trên điện thoại thật (P8 ≥ 30 FPS khi đánh ở q1.00) và các kiểm tra thủ công chưa được đo trong lần chạy này.',
    ''
  ].join('\n'));
  console.log(`\n${counts}\n${path.join(shots, 'qa-report.md')}`);
}

async function main() {
  const mode = process.argv[2] || 'nhanh';
  if (process.argv.length > 3 || !['nhanh', 'day_du'].includes(mode)) {
    console.error('Cách dùng: qa_all [nhanh|day_du]');
    return 2;
  }

  fs.mkdirSync(shots, { recursive: true });
  const lock = path.join(shots, 'qa-all.lock');
  try { fs.closeSync(fs.openSync(lock, 'wx')); }
  catch (err) {
    if (err.code !== 'EEXIST') throw err;
    console.error('Một lần QA đang giữ tools/shots/qa-all.lock. Nếu lần chạy đã dừng bất thường, xác minh tiến trình đã thoát trước khi xóa khóa.');
    return 2;
  }

  try {
    const runDir = fs.mkdtempSync(path.join(shots, 'qa-run-'));
    const original = fs.readFileSync(html);
    const steps = [];
    const mobile = { vi: [], en: [] };
    const controller = new AbortController();
    const stop = () => controller.abort();
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    let builtBytes = null;

    async function step(name, command, args, limit, options = {}) {
      if (controller.signal.aborted) throw new Error('Đã dừng QA');
      const id = String(steps.length + 1).padStart(2, '0');
      const artifact = options.file && path.join(shots, options.file);
      const backup = path.join(runDir, `${id}-previous.json`);
      let result;
      if (options.skip) {
        result = { status: 'SKIP', detail: options.skip, output: options.skip };
      } else {
        if (artifact && fs.existsSync(artifact)) fs.renameSync(artifact, backup);
        process.stdout.write(`[${id}] ${name}… `);
        try {
          result = await run(command, args, limit, { ...process.env, ...options.env }, controller.signal);
          if (artifact && fs.existsSync(artifact)) {
            const reportFile = path.join(runDir, `${id}.json`);
            fs.copyFileSync(artifact, reportFile);
            try {
              const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
              if (options.kind === 'tiles') {
                // Công cụ cần chạy toàn bộ khi bỏ QA_ONLY. Chỉ tổng hợp các hàng chạm ô.
                report.report = report.report.filter(row => row.state.startsWith('chamo-'));
                if (report.report.length !== 16) throw new Error('thiếu kết quả chạm ô của 2 khung × 8 chương');
                if (result.status !== 'TIMEOUT' && !controller.signal.aborted && [0, 1].includes(result.code)) {
                  result.status = report.report.some(row => row.bad.length) ? 'FAIL' : 'PASS';
                  result.detail = 'chỉ tính các ô; kết quả giao diện nằm ở các nhóm mobile';
                }
                report.errors = [];
              }
              result.metrics = metrics(options.kind, report);
              if (options.kind === 'mobile') mobile[options.lang].push(report);
              if (options.kind === 'bot' && report.status === 'treo') result.status = 'TIMEOUT';
            } catch (err) {
              result.detail = `lỗi đọc số liệu: ${err.message}`;
              if (result.status === 'PASS') result.status = 'FAIL';
            }
          } else if (artifact && result.status === 'PASS') {
            result.status = 'FAIL';
            result.detail = 'thiếu báo cáo JSON của bước';
          }
        } finally {
          if (fs.existsSync(backup) && !fs.existsSync(artifact)) fs.renameSync(backup, artifact);
        }
      }
      const { output, ...record } = result;
      fs.writeFileSync(path.join(runDir, `${id}.log`), output || result.detail || '');
      console.log(`${options.skip ? `[${id}] ${name}… ` : ''}${result.status}${result.seconds ? ` (${result.seconds}s)` : ''}`);
      steps.push({ ...record, id, name });
      return result.status;
    }

    const node = process.execPath;
    const browser = browserEnv();
    const build = process.env.QA_PYTHON || (windows ? 'python' : 'python3');
    try {
      if (await step('Build', build, ['tools/build.py'], 300, { env: { PYTHONUTF8: '1' } }) === 'PASS') {
        builtBytes = fs.statSync(html).size;
      } else if (!fs.existsSync(html) || !original.equals(fs.readFileSync(html))) {
        fs.writeFileSync(html, original);
      }
      const tests = fs.readdirSync(__dirname).filter(file => /^test_.*\.js$/.test(file)).sort();
      for (const file of tests) await step(file, node, [path.join('tools', file)], 300);

      const skip = browser.missing ? `bỏ qua: thiếu môi trường (${browser.missing})` : null;
      const seeds = mode === 'day_du' ? [42, 7, 99] : [42];
      for (let chapter = 1; chapter <= 8; chapter++) {
        const ch = `ch${chapter}`;
        const botMs = chapter === 8 ? 720000 : 480000;
        for (const seed of seeds) {
          await step(`Bot ${ch} · seed ${seed}`, node, ['tools/bot_play.js', String(seed)], botMs / 1000 + 60, {
            skip, kind: 'bot', file: `bot-report-${ch}.json`,
            env: { ...browser, BOT_CH: ch, BOT_MAX_MS: String(botMs) }
          });
        }
      }
      await step('Bot Q1 · Ch.1 → Nghỉ chân → Ch.2', node, ['tools/bot_play.js', '42'], 1560, {
        skip, kind: 'bot', file: 'bot-report.json',
        env: { ...browser, BOT_CH: undefined, BOT_CHAPTERS: '2', BOT_MAX_MS: '1500000' }
      });
      for (const lang of ['vi', 'en']) {
        for (const [group, filter] of mobileGroups) {
          await step(`Mobile ${lang} · ${group}`, node, ['tools/qa_mobile.js', lang], 300, {
            skip, kind: 'mobile', lang, file: 'qa-mobile.json', env: { ...browser, QA_ONLY: filter }
          });
        }
      }
      await step('Mobile · chạm mọi ô Ch.1–8', node, ['tools/qa_mobile.js', 'vi'], 1500, {
        skip, kind: 'tiles', file: 'qa-mobile.json', env: { ...browser, QA_ONLY: undefined }
      });
      await step('Hiệu năng ch3', node, ['tools/perf_probe.js', 'ch3'], 120, {
        skip, kind: 'perf', file: 'perf-ch3.json', env: browser
      });
    } finally {
      // Khôi phục đúng byte trước khi build, kể cả thay đổi cục bộ của người chạy.
      if (!fs.existsSync(html) || !original.equals(fs.readFileSync(html))) fs.writeFileSync(html, original);
      process.removeListener('SIGINT', stop);
      process.removeListener('SIGTERM', stop);
      writeSummary(mode, runDir, steps, mobile, original.length, builtBytes);
    }
    if (steps.some(step => step.status === 'FAIL' || step.status === 'TIMEOUT')) return 1;
    return steps.some(step => step.status === 'SKIP') ? 2 : 0;
  } finally {
    fs.unlinkSync(lock);
  }
}

main().then(code => { process.exitCode = code; }).catch(err => {
  console.error(err);
  process.exitCode = 1;
});
