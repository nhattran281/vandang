// T13-21b (UX-17) · Vùng chạm HUD và ô có thể đi tới.
// Chạy sau khi build: CHROME=/usr/bin/google-chrome timeout 240 node tools/qa_touch.js
// Cần Playwright. Mã thoát 0: đạt, 3: dưới chuẩn, 2: lỗi chạy hoặc dựng cảnh.
const fs = require('node:fs');
const path = require('node:path');

const INDEX = path.join(__dirname, '..', 'index.html');
const URL = 'http://127.0.0.1/index.html';
const VIEWS = [
  { width: 844, height: 390, dpr: 3, insets: { top: 0, bottom: 21, left: 47, right: 47 } },
  { width: 390, height: 844, dpr: 3, insets: { top: 47, bottom: 34, left: 0, right: 0 } },
  { width: 844, height: 280, dpr: 2, insets: { top: 0, bottom: 21, left: 47, right: 47 } },
];
const SCENES = [
  { name: 'Màn chính', state: 'title', button: 'moi_casual' },
  { name: 'Chọn quân Ch.1', state: 'select', chapter: 'ch1', button: 'menu' },
  { name: 'Chọn quân Ch.3', state: 'select', chapter: 'ch3', button: 'menu' },
  { name: 'Chọn quân Ch.8', state: 'select', chapter: 'ch8', button: 'menu' },
  { name: 'Menu hành động', state: 'action', chapter: 'ch1', button: 'hoantac' },
  { name: 'Menu ☰', state: 'menu', chapter: 'ch1', button: 'dong_menu' },
  { name: 'Bảng kết quả', state: 'result', chapter: 'ch1', button: 'chuongsau' },
  { name: 'Cài đặt', state: 'settings', chapter: 'ch1', button: 'dong_caidat' },
];
const MIN_BUTTON = 44;
const MIN_TILE = 36;
const VIOLATIONS = 3;

function measure({ scene, lang, viewport }) {
  const V = window.__vd;
  const { G, R, HUD } = V;
  const P = G.play;
  const check = (ok, note) => {
    if (!ok) throw new Error(note);
  };
  check(document.documentElement.lang === lang, 'Sai ngôn ngữ');
  check(!scene.chapter || P.S.chapter === scene.chapter, 'Sai chương');

  check(R.cssW === viewport.width && R.cssH === viewport.height, 'Sai kích thước khung nhìn');
  // #manual dừng vòng vẽ. Khôi phục cờ thiết bị của lần mở thông thường.
  R.touch = matchMedia('(pointer: coarse)').matches;
  check(R.touch, 'Chưa bật mô phỏng thiết bị cảm ứng');
  G.orient = 'ngang';
  G.portraitOk = R.cssH > R.cssW; // Bố cục sau khi chọn Vẫn chơi dọc.
  V.tick(1 / 30); // Khởi tạo phép chiếu trước khi camera tự căn quanh quân.
  if (scene.chapter) {
    V.hudAction('vaotran');
    P.banner = null;
    check(!G.intro && !G.title, 'Chưa vào trận');
  }

  let stops = [];
  if (scene.state === 'select' || scene.state === 'action') {
    const unit = P.S.units.find(u => u.tpl === 'dang' && u.side === 'ta' && u.hp > 0);
    check(unit, 'Thiếu quân Đăng');
    V.tapTile(unit);
    check(P.mode === 'chon' && P.unit === unit, 'Chưa chọn được quân ta');
    stops = P.R.stops.map(i => ({ x: i % P.R.w, y: Math.floor(i / P.R.w) }))
      .filter(p => p.x !== unit.x || p.y !== unit.y);
    check(stops.length, 'Không có ô đích trong tầm đi');
    if (scene.state === 'action') {
      V.tapTile(stops[0]);
      if (P.mode === 'chon') V.tapTile(stops[0]);
    }
  } else if (scene.state === 'menu' || scene.state === 'settings') {
    V.hudAction('menu');
    check(G.menu, 'Chưa mở menu');
    if (scene.state === 'settings') {
      V.hudAction('caidat');
      check(G.settings, 'Chưa mở Cài đặt');
    }
  } else if (scene.state === 'result') {
    P.over = { win: true, type: P.S.goal.win[0].type, turns: 7 };
    V.tick(1 / 30);
    if (G.outro) V.hudAction('boqua_ket');
    check(G.ended && P.over.win, 'Chưa có kết quả trận');
  } else {
    check(G.title, 'Chưa vào màn chính');
  }

  // Chờ camera tự căn hoặc quân đi tới ô đích, chỉ vẽ HUD khi đo.
  for (let i = 0; i < 54 && (scene.state === 'select' || P.anim); i++) V.step(1 / 30);
  V.tick(1 / 30);
  if (scene.state === 'action') check(P.mode === 'menu' && !P.anim, 'Chưa vào menu hành động');
  check(HUD.btns.some(b => b.act === scene.button), 'Thiếu nút ' + scene.button);

  // Cùng hệ tọa độ với HUD.hit; nút tròn dùng đường kính b.w.
  const css = R.cssW / R.dw;
  const buttons = HUD.btns.map(b => ({
    name: b.act,
    size: (b.round ? b.w : Math.min(b.w, b.h)) * css,
  }));
  let tiles = [];
  if (scene.state === 'select') {
    check(R.cam.isOrthographicCamera, 'Cần đo lại phép chiếu khi đổi loại camera');
    // Camera trực giao: vị trí và cao độ chỉ tịnh tiến hình chiếu. Mọi ô có
    // cùng hai cạnh chiếu từ các trục X và Z (TS = 2 theo src/35-board.js).
    const project = (x, z) => {
      const p = new THREE.Vector3(x, 0, z).project(R.cam);
      return [p.x * R.cssW / 2, p.y * R.cssH / 2];
    };
    const [x0, y0] = project(0, 0);
    const size = Math.min(...[project(2, 0), project(0, 2)]
      .map(([x, y]) => Math.hypot(x - x0, y - y0)));
    tiles = stops.map(({ x, y }) => ({ name: `(${x},${y})`, size }));
  }
  check([...buttons, ...tiles].every(t => Number.isFinite(t.size) && t.size > 0),
    'Kích thước vùng chạm không hợp lệ');
  return { buttons, tiles };
}

function summarize(targets, threshold) {
  const smallest = targets.reduce((min, t) => t.size < min.size ? t : min);
  // Chỉ bù sai số dấu phẩy động. So ngưỡng trước khi làm tròn để in.
  const bad = targets.filter(t => t.size < threshold - 1e-9);
  return {
    min: `${smallest.name} ${smallest.size.toFixed(2)} px`,
    bad: bad.map(t => `${t.name} ${t.size.toFixed(2)} px`),
  };
}

async function main() {
  const { chromium } = require('playwright');
  const executablePath = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium']
    .find(file => fs.existsSync(file));
  const browser = await chromium.launch({
    executablePath,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const failures = [];
  const errors = [];
  let passed = 0;
  try {
    console.log('| Cảnh | Khung · ngôn ngữ | Nút nhỏ nhất | Ô nhỏ nhất | Đạt |');
    console.log('|---|---|---|---|---|');
    for (const view of VIEWS) {
      for (const lang of ['vi', 'en']) {
        const viewport = { width: view.width, height: view.height };
        const frame = `${view.width}×${view.height} · ${lang}`;
        const context = await browser.newContext({
          viewport, deviceScaleFactor: view.dpr, isMobile: true, hasTouch: true,
        });
        try {
          // Dùng HTML cục bộ dưới origin loopback như test_a2hs.js trên Cloud.
          await context.route(URL + '?*', route => route.fulfill({ path: INDEX, contentType: 'text/html' }));
          const page = await context.newPage();
          page.setDefaultTimeout(15000);
          const cdp = await context.newCDPSession(page);
          await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: view.insets });
          const pageErrors = [];
          page.on('pageerror', error => pageErrors.push(error.message));
          for (const scene of SCENES) {
            const key = `${scene.name} · ${frame}`;
            pageErrors.length = 0;
            try {
              const hash = new URLSearchParams({ lang, seed: '3', manual: '1' });
              if (scene.chapter) hash.set('ch', scene.chapter);
              if (scene.chapter === 'ch8') hash.set('den', '6');
              // Đổi query để tải lại cả trang khi hai cảnh dùng chung chương.
              await page.goto(`${URL}?scene=${scene.state}-${scene.chapter || 'title'}#${hash}`, { waitUntil: 'domcontentloaded' });
              await page.waitForFunction(() => window.__vd?.G.play);
              const targets = await page.evaluate(measure, { scene, lang, viewport });
              if (pageErrors.length) throw new Error(pageErrors.join(', '));
              const buttons = summarize(targets.buttons, MIN_BUTTON);
              const tiles = targets.tiles.length ? summarize(targets.tiles, MIN_TILE) : { min: '—', bad: [] };
              const ok = buttons.bad.length + tiles.bad.length === 0;
              if (ok && passed + 1 === VIEWS.length * 2 * SCENES.length) {
                const shot = path.join(__dirname, 'shots', 'qa-touch.png');
                await page.evaluate(() => __vd.tick(1 / 30, true));
                await page.screenshot({ path: shot, scale: 'css' });
                console.log(`Ảnh: ${shot}`);
              }
              if (ok) passed++;
              if (buttons.bad.length) failures.push(`${key} · nút < ${MIN_BUTTON} px · ${buttons.bad.join(', ')}`);
              if (tiles.bad.length) failures.push(`${key} · ô < ${MIN_TILE} px · ${tiles.bad.join(', ')}`);
              console.log(`| ${scene.name} | ${frame} | ${buttons.min} | ${tiles.min} | ${ok ? 'Đạt' : 'Không'} |`);
            } catch (error) {
              errors.push(`${key} · ${error.message}`);
              console.log(`| ${scene.name} | ${frame} | — | — | Lỗi chạy |`);
            }
          }
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }

  if (failures.length) console.log(`\nVi phạm vùng chạm\n- ${failures.join('\n- ')}`);
  if (errors.length) console.error(`\nLỗi chạy\n- ${errors.join('\n- ')}`);
  console.log(`${passed}/${VIEWS.length * 2 * SCENES.length} cảnh đạt`);
  if (!failures.length && !errors.length) console.log('0 vi phạm');
  return errors.length ? 2 : failures.length ? VIOLATIONS : 0;
}

main().then(code => { process.exitCode = code; }).catch(error => {
  console.error(error);
  process.exitCode = 2;
});
