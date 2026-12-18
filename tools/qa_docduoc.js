// T13-25b (W1–W4) · Chụp kiểm tra khả năng đọc hình trên điện thoại.
// Cần Playwright và Chrome/Chromium. Dùng index.html đã build ở gốc repo.
// CHROME=/usr/bin/google-chrome timeout 300 node tools/qa_docduoc.js
// QA_ONLY='^ch3$' timeout 300 node tools/qa_docduoc.js --out=/tmp/docduoc-moi --so=/tmp/docduoc
// --out mặc định /tmp/docduoc; --so lấy các PNG cùng tên từ một lần chạy trước.
// Bảng HTML nhúng ảnh. Bản thu nhỏ dùng hệ số cố định 0,35 trên cả khung, không đo chiều cao quân.
const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { chromium } = require('playwright');

const INDEX = path.join(__dirname, '..', 'index.html');
const URL = 'http://127.0.0.1/index.html';
const SCALE = 0.35;
const VIEWS = [
  { width: 844, height: 390, insets: { top: 0, bottom: 21, left: 47, right: 47 } },
  { width: 390, height: 844, insets: { top: 47, bottom: 34, left: 0, right: 0 } },
];
const VERSIONS = [
  { id: 'goc', label: 'Gốc' },
  { id: 'nho', label: 'Thu nhỏ × 0,35' },
  { id: 'den-trang', label: 'Đen trắng theo độ sáng' },
];

function stage({ chapter, viewport }) {
  const V = window.__vd;
  const { G, R } = V;
  const P = G.play;
  if (P.S.chapter !== chapter || P.S.turn !== 1 || P.S.phase !== 'ta') {
    throw new Error('Cảnh không ở lượt ta đầu tiên của ' + chapter);
  }
  if (R.cssW !== viewport.width || R.cssH !== viewport.height) {
    throw new Error(`Sai kích thước khung: ${R.cssW}×${R.cssH}`);
  }

  R.touch = matchMedia('(pointer: coarse)').matches;
  G.orient = 'ngang';
  G.portraitOk = R.cssH > R.cssW;
  P.banner = null;
  V.tick(1 / 30); // Khởi tạo camera trước khi chọn quân.
  const allies = P.S.units.filter(u => u.side === 'ta' && u.hp > 0 && !u.done
    && V.Core.inside(P.S, u.x, u.y));
  const unit = allies.find(u => u.tpl === 'dang') || allies[0];
  if (unit) V.tapTile(unit);
  const selected = P.mode === 'chon' && P.unit === unit;

  // Tiến đúng số bước. Chỉ render WebGL ở khung cuối.
  for (let i = 0; i < 54; i++) V.step(1 / 30);
  V.tick(1 / 30, true);
  if (P.S.turn !== 1) throw new Error('Lượt trận đổi khi dựng cảnh');
  return selected ? unit.tpl : null;
}

async function transform({ original, scale }) {
  const img = new Image();
  img.src = 'data:image/png;base64,' + original;
  await img.decode();
  const draw = (factor, grayscale) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * factor);
    canvas.height = Math.round(img.height * factor);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    if (grayscale) ctx.filter = 'grayscale(1)';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png').split(',')[1];
  };
  return [draw(scale, false), draw(1, true)];
}

async function capture(context, chapters, view, out) {
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: view.insets });
  const viewport = { width: view.width, height: view.height };
  const rows = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const chapter of chapters) {
    const frame = `${view.width}×${view.height}`;
    const id = `${chapter}-${view.width}x${view.height}`;
    try {
      // Query mới buộc tải lại trang; hash dựng chương và cảnh ở lượt đầu.
      const hash = new URLSearchParams({ ch: chapter, skip: '1', seed: '3', lang: 'vi', manual: '1' });
      await page.goto(`${URL}?capture=${chapter}#${hash}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__vd?.G.play);
      const selected = await page.evaluate(stage, { chapter, viewport });
      const original = await page.screenshot({ scale: 'css' });
      const variants = await page.evaluate(transform, { original: original.toString('base64'), scale: SCALE });
      if (errors.length) throw new Error(errors.join(', '));
      const buffers = [original, ...variants.map(b64 => Buffer.from(b64, 'base64'))];
      const images = await Promise.all(VERSIONS.map(async ({ id: suffix }, i) => {
        const file = `${id}-${suffix}.png`;
        await fs.writeFile(path.join(out, file), buffers[i]);
        return { file, data: buffers[i] };
      }));
      console.log(`${chapter} · ${frame} · ${selected ? 'chọn ' + selected : 'lượt đầu, chưa chọn quân'}`);
      rows.push({ chapter, frame, selected, images });
    } catch (error) {
      throw new Error(`${chapter} · ${frame} · ${error.message}`, { cause: error });
    }
  }
  return rows;
}

function figure(label, data) {
  const content = data
    ? `<img alt="${label}" src="data:image/png;base64,${data.toString('base64')}">`
    : '<span class="missing">Thiếu ảnh trước</span>';
  return `<figure><figcaption>${label}</figcaption>${content}</figure>`;
}

async function makeBoard(groups, baseline) {
  let missing = 0;
  const sections = [];
  for (const rows of groups) {
    const body = [];
    for (const row of rows) {
      const label = `${row.chapter.toUpperCase()} · ${row.frame}`;
      const cells = [];
      for (const [i, image] of row.images.entries()) {
        const versionLabel = `${label} · ${VERSIONS[i].label}`;
        if (baseline) {
          const old = await fs.readFile(path.join(baseline, image.file)).catch(error => {
            if (error.code !== 'ENOENT') throw error;
            missing++;
            return null;
          });
          cells.push(`<td><div class="pair">${figure(versionLabel + ' · Trước', old)}${figure(versionLabel + ' · Sau', image.data)}</div></td>`);
        } else {
          cells.push(`<td>${figure(versionLabel, image.data)}</td>`);
        }
      }
      const state = row.selected ? 'Đang chọn quân ta' : 'Lượt đầu';
      body.push(`<tr><th scope="row">${label}<small>${state}</small></th>${cells.join('')}</tr>`);
    }
    const frame = rows[0].frame;
    sections.push(`<section id="${frame}"><h2>${frame}</h2><div class="scroll" tabindex="0" role="region" aria-label="Bảng ảnh ${frame}">
      <table aria-label="Ảnh theo chương · ${frame}"><thead><tr><th scope="col">Chương</th>${VERSIONS.map(v => `<th scope="col">${v.label}</th>`).join('')}</tr></thead>
      <tbody>${body.join('\n')}</tbody></table></div></section>`);
  }

  const title = baseline ? 'Vân Đăng · So sánh trước/sau' : 'Vân Đăng · Kiểm tra đọc hình';
  const links = groups.map(rows => `<a href="#${rows[0].frame}">${rows[0].frame}</a>`).join(' · ');
  const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
  body { margin: 24px; font: 16px system-ui, sans-serif; color: #f3f1ed; background: #161719; }
  h1 { font-size: 26px; } h2 { font-size: 20px; } a { color: #a5ceff; }
  .scroll { overflow: auto; } table { border-collapse: collapse; width: max-content; }
  th, td { padding: 10px; border: 1px solid #505155; text-align: left; vertical-align: top; }
  th { background: #292b30; } th small { display: block; margin-top: 4px; }
  figure { margin: 0; } figcaption { margin-bottom: 6px; } img { display: block; }
  .pair { display: flex; gap: 12px; } .missing { display: block; padding: 20px; }
</style></head><body>
<h1>${title}</h1><nav aria-label="Khung nhìn">${links}</nav>
<p>Ảnh hiển thị ở kích thước gốc của từng bản. Cuộn ngang để xem đủ cột.</p>
${sections.join('\n')}</body></html>`;
  return { html, missing };
}

async function main() {
  const start = performance.now();
  const { values } = parseArgs({ options: { out: { type: 'string' }, so: { type: 'string' } } });
  const out = path.resolve(values.out ?? '/tmp/docduoc');
  const baseline = values.so === undefined ? null : await fs.realpath(values.so);
  if (baseline && !(await fs.stat(baseline)).isDirectory()) throw new Error('--so phải là thư mục');
  const filter = new RegExp(process.env.QA_ONLY || '.');
  const chapters = Array.from({ length: 8 }, (_, i) => `ch${i + 1}`).filter(ch => filter.test(ch));
  if (!chapters.length) throw new Error('QA_ONLY không khớp chương nào từ ch1 đến ch8');
  await fs.mkdir(out, { recursive: true });
  if (baseline === await fs.realpath(out)) throw new Error('--out và --so phải là hai thư mục khác nhau');

  const executablePath = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium']
    .find(file => existsSync(file));
  const browser = await chromium.launch({
    executablePath,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const groups = [];
  try {
    for (const view of VIEWS) {
      const context = await browser.newContext({
        viewport: { width: view.width, height: view.height },
        deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      });
      try {
        // Dùng index.html cục bộ dưới origin loopback, như test_a2hs.js trên Cloud.
        await context.route(URL + '?*', route => route.fulfill({ path: INDEX, contentType: 'text/html' }));
        groups.push(await capture(context, chapters, view, out));
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  const { html, missing } = await makeBoard(groups, baseline);
  const board = path.join(out, baseline ? 'so-sanh.html' : 'bang.html');
  await fs.writeFile(board, html);
  const images = groups.flat().flatMap(row => row.images);
  const bytes = images.reduce((sum, image) => sum + image.data.length, Buffer.byteLength(html));
  console.log(`Bảng: ${board}`);
  console.log(`Thư mục ảnh: ${out}`);
  console.log(`${images.length} PNG + 1 HTML · ${bytes} byte · ${((performance.now() - start) / 1000).toFixed(1)} giây`);
  if (missing) console.warn(`Thiếu ${missing} ảnh trước trong ${baseline}`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
