// Đo từng chương ở 390×844, DPR 3, CPU ×4. SwiftShader dùng để đối chiếu các chương.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.dirname(__dirname);
const chapter = process.env.PERF_CH || process.argv[2] || 'ch1';
const windows = [
  { id: 'first', title: 'Lượt đầu' },
  { id: 'fog', title: 'Sương / triều' },
  { id: 'tower', title: 'Sau khi thắp tháp' },
  { id: 'skill', title: 'Kỹ năng đang phát' }
];

function prepare(scene) {
  const { Core, DATA, G, Play } = window.__vd;
  const P = G.play, S = P.S;
  P.banner = null;
  if (scene === 'fog') {
    if (!S.rules?.fog && !S.tide) return { skip: 'không có sương hoặc triều' };
    if (S.tide) { S.turn += 2; Core.envPhaseStart(S, 'ta', DATA); }
    Core.fogExplore(S, DATA);
  }
  if (scene === 'tower') {
    const lighter = S.units.find(u => u.side === 'ta' && u.hp > 0 && u.thap);
    const tower = (S.towers || []).find(t => !t.lit && !Core.unitAt(S, t.x, t.y));
    if (!lighter || !tower) return { skip: 'không có tháp trống và quân có thể thắp' };
    lighter.x = tower.x; lighter.y = tower.y;
    for (let turn = 0; turn < tower.need; turn++) {
      if (!Core.lightTower(S, lighter).ok) throw new Error('Không dựng được cảnh thắp tháp');
      S.turn++;
    }
    const lit = Core.towerPhaseStart(S, 'ta', DATA).some(e => e.kind === 'thapLit');
    if (!lit) throw new Error('Tháp chưa sáng');
    Core.fogExplore(S, DATA);
  }
  if (scene === 'skill') {
    if (S.rules?.noSkills) return { skip: 'chương cấm kỹ năng' };
    for (const u of S.units.filter(u => u.side === 'ta' && u.hp > 0)) {
      for (const id of u.skills || []) {
        if (!Core.canAfford(u, id, DATA)) continue;
        const target = Core.skillTargets(S, u, id, DATA)[0];
        if (!target) continue;
        P.unit = u;
        P.mode = 'muctieu_kn';
        P.skill = id;
        P.sAim = target;
        if (Play.confirmSkill(P) && (P.cast || P.battle)) return { skill: id };
      }
    }
    return { skip: 'không tìm thấy mục tiêu hợp lệ' };
  }
  return {};
}

function collect({ scene, duration }) {
  const { G, R, HUD, Play } = window.__vd, info = R.renderer.info;
  const start = performance.now(), rows = [];
  const hud = HUD.draw, advance = Play.advance;
  let previousTime, previousFrame = info.render.frame, hudMs = 0, stepMs = 0, battles = 0;
  HUD.draw = function (...args) { const t = performance.now(); try { return hud.apply(this, args); } finally { hudMs += performance.now() - t; } };
  Play.advance = function (...args) { const t = performance.now(); try { return advance.apply(this, args); } finally { stepMs += performance.now() - t; } };
  return new Promise(resolve => {
    function read(now) {
      if (info.render.frame !== previousFrame) {
        previousFrame = info.render.frame;
        const active = !!(G.play.cast || G.play.battle?.skill);
        if (previousTime !== undefined && (scene !== 'skill' || active)) {
          rows.push({ ms: now - previousTime, hudMs, stepMs, calls: info.render.calls, tris: info.render.triangles });
          if (G.play.battle) battles = 1;
        }
        hudMs = stepMs = 0;
        previousTime = now;
      }
      if (performance.now() - start < duration) return requestAnimationFrame(read);
      HUD.draw = hud; Play.advance = advance;
      resolve({ rows, battles, geometries: info.memory.geometries, textures: info.memory.textures,
        heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
        render: R.iw + 'x' + R.ih, quality: R.quality });
    }
    requestAnimationFrame(read);
  });
}

const round = (n) => Number(n.toFixed(2));
function stats(values) {
  const n = values.length, sorted = values.slice().sort((a, b) => a - b);
  if (!n) return { avg: null, p95: null, max: null, n };
  return { avg: round(sorted.reduce((sum, ms) => sum + ms, 0) / n),
    p95: round(sorted[Math.ceil(n * .95) - 1]), max: round(sorted.at(-1)), n };
}
function summarize(result) {
  const { rows, ...memory } = result;
  if (!rows.length) return { ...memory, skip: 'không thu được khung trong cảnh', frames: 0 };
  const frames = rows.length;
  return { ...memory, frames,
    calls: Math.max(...rows.map(r => r.calls)), tris: Math.max(...rows.map(r => r.tris)),
    frameGapMs: stats(rows.map(r => r.ms)), stepMs: stats(rows.map(r => r.stepMs)),
    hudMs: stats(rows.map(r => r.hudMs)) };
}

async function main() {
  if (!/^ch[1-8]$/.test(chapter)) throw new Error('PERF_CH phải là ch1 đến ch8');
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], scenes = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const { id, title } of windows) {
      const url = pathToFileURL(path.join(root, 'index.html'));
      url.searchParams.set('perf', id);
      url.hash = 'ch=' + chapter + '&skip=1&seed=5&noscale=1' + (id === 'tower' && chapter === 'ch8' ? '&round=2' : '');
      await page.goto(url.href, { timeout: 30000 });
      await page.waitForFunction(() => window.__vd?.G.play, null, { timeout: 30000 });
      await page.waitForTimeout(500);
      const setup = await page.evaluate(prepare, id);
      if (setup.skip) { scenes.push({ id, title, ...setup }); continue; }
      const result = await page.evaluate(collect, { scene: id, duration: id === 'skill' ? 4000 : 2500 });
      scenes.push({ id, title, ...setup, ...summarize(result) });
    }
  } finally { await browser.close(); }
  const measured = scenes.filter(s => s.frames);
  const heaviest = measured.reduce((max, scene) => !max || scene.frameGapMs.p95 > max.frameGapMs.p95 ? scene : max, null);
  const battle = measured.find(scene => scene.battles);
  const report = { ...heaviest, chapter, scenes, heaviest: heaviest?.id, cpuThrottle: 4, errors,
    battles: battle?.battles || 0, stepMs: battle?.stepMs || heaviest?.stepMs || stats([]),
    hudMs: battle?.hudMs || heaviest?.hudMs || stats([]),
    htmlBytes: fs.statSync(path.join(root, 'index.html')).size };
  const out = path.join(__dirname, 'shots');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'perf-' + chapter + '.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('| Cảnh | Draw call max | Tam giác max | Geometry | Texture | Heap MB | TB ms | p95 ms | Khung |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const s of scenes) {
    if (s.skip) { console.log('| ' + s.title + ' (' + s.skip + ') | — | — | — | — | — | — | — | — |'); continue; }
    console.log('| ' + [s.title, s.calls, s.tris, s.geometries, s.textures, s.heapMB ?? '—', s.frameGapMs.avg, s.frameGapMs.p95, s.frames].join(' | ') + ' |');
  }
  if (errors.length) console.error(errors.join('\n'));
  if (errors.length || !heaviest) process.exitCode = 1;
  console.log('SwiftShader · kết quả đối chiếu · FPS điện thoại thật chưa đo.');
}

main().catch(err => { console.error(err); process.exitCode = 1; });
