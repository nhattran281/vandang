// T13-10b · Chụp kiểm VFX từ index.html với #manual=1, seed 42, khung dọc 390×844.
// Cần Node, Playwright và Chrome/Chromium. Toàn bộ ảnh PNG, bảng JPEG và report.json vào /tmp/shot_chieu.
//   CHROME=/usr/bin/chromium timeout 300 node tools/shot_chieu.js
//   CHROME=/usr/bin/chromium timeout 90 node tools/shot_chieu.js --chieu="Đèn Dẫn" --out=/tmp/shot-moi --so=/tmp/shot-cu
// --chieu nhận tên Việt (có/không dấu) hoặc ID, phân cách bằng dấu phẩy. --so đọc ảnh PNG từ một lần chạy trước.
// Chụp lại cùng một chiêu vào thư mục khác để giữ cả bản trước và sau.

const { existsSync } = require('node:fs');
const fs = require('node:fs/promises');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { chromium } = require('playwright');

const WIDTH = 390, HEIGHT = 844;
const INDEX = path.join(__dirname, '..', 'index.html');
const TEXT = require('../data/i18n/vi.json');
const START = 'http://127.0.0.1:17753';
const PHASES = [['dau', 'Đầu'], ['giua', 'Giữa'], ['cuoi', 'Cuối']];

const SKILLS = [
  { id: 'den_dan', chapter: 'ch4', from: [5, 13], to: [5, 11] },
  { id: 'tran_hoa', from: [5, 13], to: [5, 12], target: 'ma_tranh' },
  { id: 'den_ho_menh', target: 'dang' },
  { id: 'che_chan', target: 'linh' },
  { id: 'yem_ho', target: 'tran' },
  { id: 'nghi_binh', target: 'ma_tranh' },
  { id: 'tung_kinh', target: 'linh', wounded: true },
  { id: 'tinh_tam', target: 'linh' },
  { id: 'dung_vach' },
  { id: 'nang_dat' },
  { id: 'thach_giap', target: 'tran' },
  { id: 'tru_ta', target: 'ma_tranh' },
  { id: 'da_lo', target: 'ma_tranh' },
  { id: 'chua', target: 'vien_kiem', wounded: true, side: 'dich' },
].map(scene => ({
  chapter: 'ch3', from: [5, 14], to: [6, 14], kind: 'skill',
  name: TEXT['skill.' + scene.id + '.name'], ...scene,
}));
const MONSTERS = [
  { id: 'dau_bay_hut_mau', name: 'Đầu bay hút máu', chapter: 'ch7', kind: 'attack', actor: 'dau_bay', from: [5, 13], to: [6, 13] },
  { id: 'thuong_luong_sap_cau', name: 'Thuồng luồng sập cầu', chapter: 'ch8', round: 2, kind: 'bridge' },
  { id: 'ngu_tinh_goi_trieu', name: 'Ngư tinh gọi triều', chapter: 'ch8', round: 2, kind: 'surge' },
  { id: 'ho_tinh_me_hoac', name: 'Hồ tinh mê hoặc', chapter: 'ch5', kind: 'attack', actor: 'ho_tinh', from: [5, 10], to: [6, 10] },
];
const SCENES = [...SKILLS, ...MONSTERS];
const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
const fileName = (scene, key) => scene.id + '-' + key + '.png';

// Chạy trong trang. Chỉ đặt quân và điều kiện đầu vào. Logic thi triển vẫn đi qua Play/Core.
function setup(scene) {
  const V = window.__vd;
  const { G, Core, Play, DATA } = V;
  const P = G.play, S = P.S;
  const skip = reason => ({ reason });
  if (G.intro) V.hudAction('vaotran');
  P.banner = null;
  P.tut = null;
  P.holdTurn = true;
  Play.setSpeed(P, 1);
  V.selectTile(null);

  function clearTile(x, y, keep) {
    const old = Core.unitAt(S, x, y);
    if (!old || old === keep) return true;
    const spare = S.tiles.find(t => t.c === '.' && !Core.unitAt(S, t.x, t.y)
      && Math.abs(t.x - x) + Math.abs(t.y - y) > 4);
    if (!spare) return false;
    old.x = spare.x;
    old.y = spare.y;
    return true;
  }
  function place(tpl, side, [x, y]) {
    if (!DATA.units.templates[tpl] || !Core.inside(S, x, y)) return null;
    let u = S.units.find(o => o.tpl === tpl && o.side === side && o.hp > 0 && !Core.isHeld?.(o));
    if (!clearTile(x, y, u)) return null;
    if (!u) {
      const uid = Math.max(...S.units.map(o => o.uid), 0) + 1;
      u = Core.makeUnit(tpl, DATA, side, x, y, uid);
      S.units.push(u);
    }
    Object.assign(u, { x, y, done: false });
    return u;
  }
  function focus(x, y, zoom) {
    V.lock = [(x - (S.w - 1) / 2) * 2, (y - (S.h - 1) / 2) * 2, zoom];
    // Ổn định camera/ánh sáng trước khi kích hoạt. Mọi bước dùng đồng hồ trò chơi.
    for (let i = 0; i < 24; i++) V.tick(1 / 60, false);
  }
  function triggerAI(u, action) {
    S.phase = 'dich';
    P.mode = 'may';
    P.act = { u, a: action };
    Play.update(P, 0);
  }
  function showRhythm(clock, duration, times, effect) {
    window.__shotChieu = { clock, effect };
    return { duration, times };
  }
  function actionRhythm(effect) {
    if (P.cast) {
      const cast = P.cast;
      return showRhythm(() => P.cast === cast ? cast.t : null, cast.dur,
        [.10, Math.min(cast.dur * .70, cast.ti + .08), cast.dur * .88], effect);
    }
    if (P.battle) {
      const battle = P.battle, beat = Play.beats(battle.res).strikes[0];
      if (!beat) return skip('trận không có nhịp đòn');
      return showRhythm(() => P.battle === battle ? battle.t : null, battle.dur,
        [beat.t0 + .10, beat.ti + beat.stop + .06, beat.t0 + beat.len - .05], effect);
    }
    return skip('không có P.cast hoặc P.battle');
  }

  if (scene.kind === 'bridge' || scene.kind === 'surge') {
    const bridge = scene.kind === 'bridge';
    const owner = S.units.find(u => u.tpl === (bridge ? 'thuong_luong' : 'ngu_tinh') && u.hp > 0);
    if (!owner || !S.tide || !Core.envPhaseStart) return skip('thiếu chủ thể hoặc hook đầu lượt');
    V.FOGV.on = false;
    let point = [owner.x, owner.y];
    if (bridge) {
      const at = (S.bridges || []).find(([x, y]) => Core.tile(S, x, y)?.c === 'B');
      if (!at) return skip('không có cầu còn nguyên');
      const [x, y] = at;
      const near = S.tiles.find(t => Math.abs(t.x - x) + Math.abs(t.y - y) === 1
        && /[Ww~]/.test(t.c) && !Core.unitAt(S, t.x, t.y));
      if (!near) return skip('không có ô nước cạnh cầu');
      Object.assign(owner, { x: near.x, y: near.y });
      point = [(x + near.x) / 2, (y + near.y) / 2];
      Core.envPhaseStart(S, 'ta', DATA);
      if (!(S.bridgeWarn || []).some(w => w.uid === owner.uid && w.x === x && w.y === y)) return skip('cầu không được báo sập');
      focus(...point, 3);
      if (!Play.endTurn(P)) return skip('không chuyển được lượt địch');
      P.mode = 'cho';
    } else {
      const surge = S.tide.surge;
      if (!surge || !Core.surgeNext) return skip('thiếu lịch triều cường');
      S.turn = surge.from + surge.every - 1;
      Core.envPhaseStart(S, 'ta', DATA);
      if (!Core.surgeNext(S)) return skip('không tìm được lượt triều cường kế tiếp');
      focus(...point, 2.1);
      // Cho lượt máy rỗng kết thúc qua Play để phát sự kiện đầu lượt ta thật.
      S.phase = 'dich';
      P.mode = 'may';
      for (let i = 0; i < 2 && S.phase !== 'ta'; i++) {
        P.queue = [];
        P.banner = null;
        P.gap = 0;
        Play.update(P, 0);
      }
    }
    P.banner = null;
    const event = P.sfx.find(e => e.uid === owner.uid && e.kind === (bridge ? 'bridgeDown' : 'surge'));
    if (!event) return skip('không phát được sự kiện đầu lượt');
    return showRhythm(() => P.sfx.includes(event) ? event.t : null, Play.SFX_TIME,
      [.05, Play.SFX_TIME * .38, Play.SFX_TIME * .86], event.kind);
  }

  S.rules = { ...S.rules, noSkills: false, noStatus: false };
  const keepFog = scene.id === 'den_dan';
  if (!keepFog) S.rules.fog = V.FOGV.on = false;
  const side = scene.side || (scene.kind === 'attack' ? 'dich' : 'ta');
  const skill = DATA.skills.skills[scene.id];
  if (scene.kind === 'skill' && !skill) return skip('thiếu định nghĩa kỹ năng');
  const actor = place(scene.actor || skill.owner, side, scene.from);
  if (!actor) return skip('không đặt được quân thi triển');
  const [x, y] = scene.to;
  const targetSide = scene.kind === 'attack' || skill.target === 'enemy'
    ? (side === 'ta' ? 'dich' : 'ta') : side;
  const targetTpl = scene.target || (scene.kind === 'attack' ? 'tran' : null);
  const target = targetTpl ? place(targetTpl, targetSide, scene.to) : null;
  if (targetTpl ? !target : !clearTile(x, y)) return skip('không đặt được mục tiêu');

  // Cấp/lớp/nhánh của fixture mở chiêu bằng cùng hook với chiến dịch.
  const node = skill && Core.skillTree(actor, DATA).find(n => n.id === scene.id);
  if (node) {
    actor.skillProgress = true;
    if (node.lv) actor.lv = Math.max(actor.lv, node.lv);
    if (node.class) actor.cls = node.class;
    if (node.path) actor.skillPath = node.path;
    Core.syncSkillTree(actor, DATA);
  }
  // Fixture cho ca hồi HP, trúng đòn và hiệu ứng theo seed, giữ nguyên định nghĩa của chiêu.
  if (scene.wounded) target.hp = Math.max(1, target.hp - 8);
  actor.stats.skl += 25;
  P.ver++;
  focus((actor.x + x) / 2, (actor.y + y) / 2, keepFog ? 2.7 : 3.25);
  if (scene.kind === 'attack') {
    if (!actor.weapon) return skip('quái không có vũ khí');
    actor.hp = Math.max(1, actor.hp - 8);
    target.hp = target.stats.hp = 60;
    target.weapon = null;
    if (scene.id === 'dau_bay_hut_mau') {
      target.stats.def = 0;
      target.stats.res = 0; // Đòn phải gây đủ ST để hút được ít nhất 1 HP.
    }
    P.rng = Core.rng(scene.id === 'ho_tinh_me_hoac' ? 3 : 42);
    triggerAI(actor, { type: 'attack', target: target.uid, weapon: actor.weapon.id });
    const strikes = P.battle?.res.strikes || [];
    if (scene.id === 'dau_bay_hut_mau' && !strikes.some(s => s.drain > 0)) return skip('không có hồi HP hút máu trong nhật ký trận');
    if (scene.id === 'ho_tinh_me_hoac' && !strikes.some(s => s.effects?.some(e => e.applied && e.status?.id === 'me_hoac'))) {
      return skip('seed không kích hoạt Mê hoặc');
    }
    return actionRhythm(scene.id);
  }

  if (side === 'dich') {
    triggerAI(actor, { type: 'skill', skill: scene.id, target: target.uid, tx: x, ty: y });
  } else {
    P.unit = actor;
    P.mode = 'menu';
    if (!Play.skillMenu(P)) return skip('không mở được menu kỹ năng');
    if (!Play.pickSkill(P, scene.id)) return skip('không chọn được kỹ năng hoặc chưa đủ tài nguyên');
    if (!Play.aimSkill(P, x, y) || !Play.confirmSkill(P)) return skip('Play từ chối ô mục tiêu của cảnh');
  }
  if (!P.battle && !P.cast?.effects.some(e => e.applied)) return skip('kỹ năng không tạo hiệu ứng tại ô dựng cảnh');
  return actionRhythm(scene.id);
}

function renderAt(seconds) {
  const dt = 1 / 60, { clock, effect } = window.__shotChieu;
  let t = clock();
  while (t != null && t < seconds - 1e-6) {
    window.__vd.tick(dt, t + dt >= seconds - 1e-6);
    const next = clock();
    if (next != null && next <= t) throw new Error('đồng hồ không tiến ở ' + effect);
    t = next;
  }
  if (t == null) throw new Error('nhịp đã kết thúc trước khi chụp ' + effect);
  return Math.round(t * 1000);
}

async function capture(context, dir, scenes) {
  const page = await context.newPage();
  const report = { captured: [], skipped: [], errors: [] };
  let current;
  page.on('pageerror', error => report.errors.push(current + ' · ' + error.message));
  page.on('console', message => {
    if (message.type() === 'error') report.errors.push(current + ' · ' + message.text());
  });
  try {
    for (const scene of scenes) {
      current = scene.id;
      const hash = new URLSearchParams({ ch: scene.chapter, lang: 'vi', seed: '42', skip: '1', manual: '1' });
      if (scene.round) hash.set('round', scene.round);
      try {
        await page.goto(START + '/game?scene=' + scene.id + '#' + hash, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.__vd?.G.play);
        const result = await page.evaluate(setup, scene);
        if (result.reason) {
          report.skipped.push({ id: scene.id, name: scene.name, reason: result.reason });
          console.warn('Bỏ qua ' + scene.name + ' · ' + result.reason);
          continue;
        }
        const samples = [];
        for (const [i, [key]] of PHASES.entries()) {
          const ms = await page.evaluate(renderAt, result.times[i]);
          const file = fileName(scene, key);
          await page.screenshot({ path: path.join(dir, file), animations: 'allow', timeout: 15000 });
          samples.push({ file, ms });
        }
        report.captured.push({ id: scene.id, name: scene.name, samples });
        console.log(scene.name + ' · ' + samples.map(s => s.ms).join(' / ') + ' ms');
      } catch (error) {
        report.skipped.push({ id: scene.id, name: scene.name, reason: error.message });
        report.errors.push(scene.id + ' · ' + error.message);
        console.error(scene.name + ' · ' + error.message);
      }
    }
    return report;
  } finally {
    await page.close();
  }
}

async function sheet(context, rows, dir, before) {
  const page = await context.newPage();
  const pixelFiles = new Map();
  for (const row of rows) for (const sample of row.samples) {
    pixelFiles.set('/now/' + sample.file, path.join(dir, sample.file));
    if (before) {
      const file = path.join(before, sample.file);
      try {
        await fs.access(file);
        pixelFiles.set('/before/' + sample.file, file);
      } catch {
        sample.noBefore = true;
      }
    }
  }
  try {
    await page.route(START + '/**', route => {
      const file = pixelFiles.get(new URL(route.request().url()).pathname);
      return file ? route.fulfill({ path: file, contentType: 'image/png' })
        : route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8">' });
    });
    await page.goto(START + '/sheet');
    const jpeg = await page.evaluate(async ({ rows, compare, labels, width, height }) => {
      const gap = 12, top = 58, rowTitle = 42, caption = compare ? 28 : 0, columns = 3;
      const cell = compare ? 2 * width + gap : width, rowHeight = rowTitle + caption + height + gap;
      const canvas = document.createElement('canvas');
      canvas.width = columns * cell + (columns + 1) * gap;
      canvas.height = top + rows.length * rowHeight;
      const c = canvas.getContext('2d');
      c.fillStyle = '#151821';
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.textBaseline = 'middle';
      c.fillStyle = '#fff0d7';
      c.font = 'bold 26px sans-serif';
      labels.forEach((label, i) => c.fillText(label, gap + i * (cell + gap), 30));
      for (const [i, row] of rows.entries()) {
        const y = top + i * rowHeight;
        c.fillStyle = '#fff0d7';
        c.font = 'bold 22px sans-serif';
        c.fillText(row.name, gap, y + rowTitle / 2);
        for (const [j, sample] of row.samples.entries()) {
          const x = gap + j * (cell + gap);
          const items = compare ? ['before', 'now'] : ['now'];
          for (const [k, set] of items.entries()) {
            const xx = x + k * (width + gap);
            if (compare) {
              c.fillStyle = '#e2e6ef';
              c.font = '18px sans-serif';
              c.fillText(set === 'before' ? 'Trước' : 'Sau · ' + sample.ms + ' ms', xx, y + rowTitle + caption / 2);
            } else {
              c.font = '18px sans-serif';
              c.fillStyle = '#e2e6ef';
              c.fillText(sample.ms + ' ms', x + width - 100, y + rowTitle / 2);
            }
            if (set === 'before' && sample.noBefore) {
              c.fillStyle = '#272c38';
              c.fillRect(xx, y + rowTitle + caption, width, height);
              c.fillStyle = '#e2e6ef';
              c.fillText('Thiếu ảnh trước', xx + gap, y + rowTitle + caption + height / 2);
              continue;
            }
            const img = new Image();
            img.src = '/' + set + '/' + sample.file;
            await img.decode();
            if (img.width !== width || img.height !== height) throw new Error('Sai kích thước ' + img.src);
            c.drawImage(img, xx, y + rowTitle + caption);
          }
        }
      }
      return canvas.toDataURL('image/jpeg', .86).split(',')[1];
    }, { rows, compare: !!before, labels: PHASES.map(p => p[1]), width: WIDTH, height: HEIGHT });
    const name = before ? 'bang-truoc-sau.jpg' : 'bang.jpg';
    const bytes = Buffer.from(jpeg, 'base64');
    await fs.writeFile(path.join(dir, name), bytes);
    return { file: name, bytes: bytes.length };
  } finally {
    await page.close();
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    chieu: { type: 'string' }, so: { type: 'string' }, out: { type: 'string', default: '/tmp/shot_chieu' },
  } });
  const dir = path.resolve(values.out), before = values.so && path.resolve(values.so);
  if (before && !(await fs.stat(before)).isDirectory()) throw new Error('--so cần thư mục ảnh cũ');
  const requested = values.chieu?.split(',').map(normalize);
  const selected = !requested ? SCENES : SCENES.filter(scene =>
    [scene.id, scene.name].some(name => requested.includes(normalize(name))));
  if (!selected.length) throw new Error('Chiêu không có trong danh sách: ' + SCENES.map(s => s.name).join(', '));
  await fs.mkdir(dir, { recursive: true });
  if (before && await fs.realpath(dir) === await fs.realpath(before)) {
    throw new Error('--so phải khác --out');
  }
  const t0 = performance.now();
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const ctx = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    ctx.setDefaultTimeout(15000);
    await ctx.route(START + '/game?*', route => route.fulfill({ path: INDEX, contentType: 'text/html' }));
    const report = await capture(ctx, dir, selected);
    report.sheets = [];
    if (report.captured.length) {
      report.sheets.push(await sheet(ctx, report.captured, dir, null));
      if (before) report.sheets.push(await sheet(ctx, report.captured, dir, before));
    }
    report.frameBytes = 0;
    for (const row of report.captured) for (const sample of row.samples) {
      report.frameBytes += (await fs.stat(path.join(dir, sample.file))).size;
    }
    report.seconds = Math.round((performance.now() - t0) / 100) / 10;
    report.viewport = [WIDTH, HEIGHT];
    await fs.writeFile(path.join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(`${report.captured.length}/${selected.length} cảnh · ${report.seconds}s · ${dir}`);
    if (report.errors.length || report.captured.length !== selected.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
