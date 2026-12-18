// ===== Vân Đăng · Bot chơi thử có ảnh duyệt (T13-15a) =====
// Chơi chiến dịch từ màn chính: Chơi mới (Casual) → Ch.1 → Ch.2 → Ch.3, CHỈ bằng chạm cảm ứng thật (Input.dispatchTouchEvent)
// vào toạ độ màn hình của nút HUD / ô bàn cờ. Bộ não là AI của game (Core.planTurn, phe ta dùng 'toi_dich') — chỉ để quyết định
// nước đi; mọi thao tác đi qua đường của người chơi (pointer → HUD.hit / pickTile → Play), không gọi Play.* trực tiếp.
// Đo: số chạm, số khung hình, lượt mỗi chương, thắng/thua, lần chơi lại, chạm hụt (giao diện không phản hồi), khoảng kẹt (softlock),
// lỗi console (trừ cảnh báo hiệu năng "GPU stall due to ReadPixels"). Ghi báo cáo và ảnh JPEG vào /tmp/review.
// Giới hạn cứng: 30 lượt mỗi chương ('hòa'), 3 phút mỗi lần chạy ('treo', đổi bằng BOT_MAX_MS); quá thì ghi báo cáo và dừng.
// Máy chủ dự án: chay_bot.cmd (Windows) / chay_bot_mac.command (macOS, BOT_GPU=1), 1200 s mỗi chương, Ch.8 2400 s.
// Chạy (luôn kèm timeout ngoài): BOT_CH=ch1 BOT_MAX_MS=885000 CHROME=/usr/bin/google-chrome timeout 15m node tools/review_play.js 42 [--size=390x844]
// Chạy từng chương (tuần 8 mục 5, giữ giới hạn 3 phút/lần): BOT_CH=ch2 … (tuần 9: thêm ch4 — Mở rương, Nói chuyện, hội thoại chạm để sang câu;
//   ch5 (mục 4) — Linh Thắp tháp, khoảnh khắc tháp sáng chạm để bỏ qua; ch6 (tuần 10 mục 1) — nút Chặt rễ, tháp 2 thắp 2 lượt; ch7 (mục 2) — tối hoàn toàn, nút Giải cứu (Linh bị giữ), quân ta chặn miếu (AI); chương thắng bằng thắp tháp dùng Tới đích cho phe ta như chương 'area') → vào thẳng #ch=ch2 (chiến dịch tạm trong bộ nhớ, đội theo mẫu,
//   không đụng bản lưu thật; ch5–ch8 mặc định đội chuẩn, đổi bằng BOT_TEAM=mau|chuan), chơi đúng 1 chương; thua thì tải lại #ch=… .
// Tuần 10 mục 3b-2: ch8 — 2 hiệp: thắng hiệp 1 → hội thoại kết → nút Sang hiệp 2 (tải lại #ch=ch8&cont=1, lưu tạm trong sessionStorage) → hiệp 2
//   (Linh thắp tháp cuối) → hội thoại kết → cutscene rước đèn (xem ~3 s, chạm Bỏ qua) → màn Hết chiến dịch (ghi số liệu vào báo cáo).
const path = require('path'), fs = require('fs');
const { execFile } = require('child_process');
const { performance } = require('perf_hooks');
const { promisify } = require('util');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname), OUT = '/tmp/review';
const args = process.argv.slice(2), positional = args.filter(arg => !arg.startsWith('--size='));
const size = args.find(arg => arg.startsWith('--size='))?.slice('--size='.length) ?? positional[1] ?? '844x390';
const [VW, VH] = size.split(/[x,]/).map(Number), SEED = +(positional[0] || 42);
if (!/^\d+[x,]\d+$/.test(size) || ![VW, VH].every(n => Number.isSafeInteger(n) && n > 0) || !Number.isSafeInteger(SEED)) {
  throw new Error('Dùng: node tools/review_play.js [seed=42] [--size=390x844]');
}
fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.env.BOT_CH || '', CHAPTERS = ONLY ? 1 : +(process.env.BOT_CHAPTERS || 3), MAX_RETRY = 3, SOFTLOCK_S = 45;
const SPEED = Number(process.env.BOT_SPEED || 1);
if (!Number.isSafeInteger(SPEED) || SPEED < 1) throw new Error('BOT_SPEED phải là số nguyên dương');
// Đội (T12-10): 'mau' = đội của map; 'chuan' = đội chuẩn của tools/sim_lib.js (cấp, thăng class, số đèn). Mặc định chuan cho ch5–ch8.
const TEAM = process.env.BOT_TEAM || (/^ch[5-8]$/.test(ONLY) ? 'chuan' : 'mau');
if (!['mau', 'chuan'].includes(TEAM) || (TEAM === 'chuan' && !/^ch[1-8]$/.test(ONLY))) throw new Error('BOT_TEAM nhận mau hoặc chuan; đội chuẩn cần BOT_CH=ch1…ch8');
// Giới hạn cứng (yêu cầu 29/11): tối đa 30 lượt mỗi chương, 3 phút mỗi lần chạy. Quá giới hạn → ghi "hòa" / "treo" vào báo cáo rồi dừng hẳn.
const MAX_TURNS = 30, MAX_RUN_MS = +(process.env.BOT_MAX_MS || 180000);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let finished = false;   // đã ghi báo cáo và đang dừng (lỗi của lệnh dở dang sau đó bỏ qua)

// Giữ ảnh ở độ phân giải chụp nếu bảng còn nằm trong giới hạn kích thước JPEG.
const SHEET = `
import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out, width, height, *files = sys.argv[1:]
width, height = int(width), int(height)
cols, gap, label = 4, 8, 28
rows = math.ceil(len(files) / cols)
scale = min(1, (65000 - gap - cols * gap) / (cols * width),
            (65000 - gap - rows * (gap + label)) / (rows * height))
w, h = max(1, int(width * scale)), max(1, int(height * scale))
sheet = Image.new('RGB', (cols * (w + gap) + gap, rows * (h + label + gap) + gap), '#15151b')
draw = ImageDraw.Draw(sheet)
font = ImageFont.load_default(size=20)
for i, file in enumerate(files):
    x, y = gap + i % cols * (w + gap), gap + i // cols * (h + label + gap)
    with Image.open(file) as image:
        if image.size != (w, h):
            image = image.resize((w, h), Image.Resampling.LANCZOS)
        sheet.paste(image, (x, y + label))
    draw.text((x + 3, y + 2), Path(file).stem, fill='white', font=font)
sheet.save(out, quality=90, subsampling=0)
`;

// Math.random / Date.now cố định → seed chiến dịch (Chơi mới) tất định, bot chạy lại ra cùng ván.
const INIT = `(() => { let s = ${SEED} >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  Date.now = () => 1764000000000; })()`;   // game chỉ dùng Date.now cho seed Chơi mới và mốc giờ lưu

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: (process.env.BOT_GPU === '1' ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']).concat('--ignore-gpu-blocklist') });   // BOT_GPU=1 (máy chủ dự án): không ép vẽ bằng CPU
  // Dựng hình đúng kích thước JPEG để giảm tải khi Chromium vẽ bằng CPU.
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(INIT);
  await ctx.addInitScript({ path: path.join(__dirname, "bot_route.js") });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: VW > VH ? { top: 0, bottom: 21, left: 47, right: 47 } : { top: 47, bottom: 34, left: 0, right: 0 } }).catch(() => {});
  const log = m => { console.log('  · ' + m); };
  const reviews = new Map();
  let review, timer, pending = Promise.resolve();
  function capture(reason) {
    const chapter = review;
    if (!chapter || finished) return pending;
    const { ch, dir } = chapter;
    const taps = chapter.taps;
    pending = pending.then(async () => {
      const name = String(chapter.next).padStart(3, '0') + '.jpg';
      const file = path.join(dir, name);
      try {
        const image = await page.screenshot({ type: 'jpeg', quality: 90, scale: 'css', timeout: 8000 });
        fs.writeFileSync(file, image);
        chapter.next++;
        chapter.frames.push({ name, reason, taps, seconds: +((performance.now() - T0_MONO) / 1000).toFixed(3) });
      } catch (error) {
        M.reviewErrors.push(`${ch} ${name} (${reason}): ${error.message}`);
      }
    });
    return pending;
  }
  async function pauseReview() {
    clearInterval(timer);
    review = null;
    await pending;
  }
  async function startReview(ch) {
    if (review?.ch === ch) return;
    await pauseReview();
    if (!reviews.has(ch)) {
      const dir = path.join(OUT, ch);
      fs.mkdirSync(dir, { recursive: true });
      // Lần chạy mới nối tiếp số ảnh để giữ ảnh cũ. Bảng chỉ ghép ảnh của lần này.
      const next = fs.readdirSync(dir).reduce((n, name) => /^\d{3,}\.jpg$/.test(name) ? Math.max(n, parseInt(name, 10) + 1) : n, 1);
      reviews.set(ch, { ch, dir, next, taps: 0, frames: [] });
    }
    review = reviews.get(ch);
    timer = setInterval(() => capture('9 giây'), 9000).unref();
    await capture('mở chương');
  }
  async function finish(status, note) {
    if (finished) return; finished = true;
    clearInterval(timer);
    await pending;
    M.review = {};
    for (const { ch, dir, frames } of reviews.values()) {
      const sheet = path.join(OUT, `${ch}-sheet.jpg`);
      M.review[ch] = { frames };
      if (!frames.length) continue;
      try {
        await promisify(execFile)('python3', ['-c', SHEET, sheet, String(VW), String(VH),
          ...frames.map(frame => path.join(dir, frame.name))], { timeout: 60000 });
        M.review[ch].sheet = sheet;
        log(`${ch} · ${frames.length} ảnh JPEG · ${sheet}`);
      } catch (error) {
        M.reviewErrors.push(`${ch}: ${error.stderr?.trim() || error.message}`);
      }
    }
    M.status = status; if (note) M.note = note; M.seconds = Math.round((Date.now() - T0) / 1000);
    M.pass = status === 'xong' && !M.errors.length && !M.softlocks.length && !M.reviewErrors.length;
    fs.writeFileSync(path.join(OUT, ONLY ? `bot-report-${ONLY}.json` : 'bot-report.json'), JSON.stringify(M, null, 1));
    console.log(`[${status}] đội ${TEAM} · thắng ${M.chapters.filter(c => c.win && !c.round).length}/${CHAPTERS} chương · ${M.seconds}s · chạm ${M.taps} (hụt ${M.missTaps}, kéo ${M.drags}) · kẹt ${M.softlocks.length} · lệch nhịp ${M.desync.length} · bị chặn trong sương ${M.ambush | 0} · lỗi console ${M.errors.length}${note ? ' · ' + note : ''}`);
    if (M.errors.length) console.log('lỗi:\n  ' + M.errors.slice(0, 10).join('\n  '));
    if (M.reviewErrors.length) console.log('lỗi ảnh:\n  ' + M.reviewErrors.join('\n  '));
    try { await Promise.race([browser.close(), sleep(5000)]); } catch (e) {}
    process.exit(M.pass ? 0 : 1);
  }
  const T0 = Date.now();
  const T0_MONO = performance.now();
  setTimeout(async () => {   // hết BOT_MAX_MS: ghi trạng thái hiện tại là "treo" rồi dừng
    if (finished) return;
    const s = await Promise.race([state().catch(() => null), sleep(3000).then(() => null)]);
    const u = await Promise.race([ev(() => window.__vd.G.play.S.units.filter(u => u.hp > 0).map(u => [u.tpl, u.side, u.x, u.y, u.hp, u.done])).catch(() => null), sleep(3000).then(() => null)]);
    M.chapters.push({ ch: s && s.ch, win: false, reason: 'treo', turn: s && s.turn, units: u });
    finish('treo', `quá ${MAX_RUN_MS / 1000}s ở ${s ? s.ch + ' lượt ' + s.turn : 'không đọc được trạng thái'}`);
  }, MAX_RUN_MS).unref();
  const M = { seed: SEED, team: TEAM, speed: SPEED, viewport: [VW, VH], taps: 0, missTaps: 0, drags: 0, reloads: 0, chapters: [], softlocks: [], errors: [], reviewErrors: [], desync: [], perf: [] };
  page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message .*GPU stall due to ReadPixels/.test(m.text())) M.errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => M.errors.push('pageerror: ' + e.message));
  page.on('load', () => M.reloads++);
  const D = m => { M.desync.push(m); log(m); };
  const ev = (fn, arg) => page.evaluate(fn, arg).catch(e => { if (/context was destroyed|navigation/i.test(e.message)) return null; throw e; });   // tải lại trang giữa chừng (Chơi mới / Chương sau)
  const state = () => ev(() => { const V = window.__vd; if (!V || !V.G.play) return null; const G = V.G, P = G.play, S = P.S;
    const animation = P.battle || P.anim || P.cast || P.banner;
    return { title: !!G.title, intro: !!G.intro, settings: !!G.settings, outro: !!(G.outro && G.outro.i < G.outro.lines.length), over: P.over, levelUp: !!P.levelUp, talk: !!P.talk, cut: !!P.cut,
      busy: V.Play.busy(P), mode: P.mode, phase: S.phase, turn: S.turn, ch: S.chapter || null, ff: P.ff, frame: Math.round(G.t * 30), done: !!(G.campaign && G.campaign.done),
      animationTime: animation ? animation.t : null, round: S.round | 0, cs: !!G.cs, ending: G.ending || null, next: !!(P.over && P.over.saved && P.over.saved.round), rest: G.rest ? G.rest.view : null }; });   // hiệp, cutscene, màn Hết chiến dịch (tuần 10 mục 3b-2)
  // Toạ độ CSS của nút HUD theo tên hành động (null nếu không có trên màn hình).
  const btn = act => ev(a => { const V = window.__vd, k = V.R.cssW / V.R.dw; V.HUD.draw(); const b = V.HUD.btns.find(b => b.act === a); return b ? [(b.x + b.w / 2) * k, (b.y + b.h / 2) * k] : null; }, act);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
  const tapXY = async (x, y) => {
    M.taps++; await touch('touchStart', [[x, y]]); await sleep(50); await touch('touchEnd', []); await sleep(120);
    if (review && ++review.taps % 5 === 0) await capture('5 lần chạm');
  };
  const drag = async (x1, y1, x2, y2) => { M.drags++; await touch('touchStart', [[x1, y1]]); for (let i = 1; i <= 8; i++) { await sleep(16); await touch('touchMove', [[x1 + (x2 - x1) * i / 8, y1 + (y2 - y1) * i / 8]]); } await touch('touchEnd', []); await sleep(200); };
  async function tapBtn(act, need = true) {
    const p = await btn(act); if (!p) { if (need) D('không thấy nút ' + act); return false; }
    const before = await ev(() => window.__vd.G.last); await tapXY(p[0], p[1]);
    if (/^(moi_|chuongsau|choilai|manchinh|nghi_di)/.test(act)) return true;   // các nút này tải lại trang
    const after = await ev(() => window.__vd.G.last); if (after !== act) { M.missTaps++; D(`chạm nút ${act} nhưng nhận ${after} (trước: ${before})`); return false; }
    return true;
  }
  // Chạm vào ô (x,y): ô phải nằm trên màn hình, không dưới nút HUD; nếu không thì kéo bàn cờ cho ô về giữa rồi thử lại.
  // Tuần 12 (bot Ch.8 kẹt): (1) chờ camera hết trượt rồi mới đo (chạm lệch vài px khi camera còn trôi làm trúng ô kề);
  // (2) không nhắm cứng tâm ô — ô sát vật che cao (Ch.8: ô (5,8) sau tháp (5,9)) chỉ lộ một dải hẹp (~0,1 ô quanh tâm), nên
  // thử lưới điểm quanh tâm và chọn điểm cách xa "vùng chạm nhầm ô khác" nhất, như người chơi chạm vào phần nhìn thấy của ô.
  const aimOf = ([x, y]) => ev(([x, y]) => { const V = window.__vd, W = V.R.cssW, H = V.R.cssH, hit = (sx, sy) => { const p = V.pickAt ? V.pickAt(sx, sy) : V.pickTile(sx, sy);   // pickAt: chạm thân quân chọn ô quân (tuần 12)
       return !!p && p.x === x && p.y === y; };
    const [cx, cy] = V.screenOfTile(x, y), [nx, ny] = V.screenOfTile(x, y + (y + 1 < V.G.map.h ? 1 : -1)), ts = Math.hypot(nx - cx, ny - cy) || 30;   // ts: cạnh một ô trên màn hình (px)
    const free = (sx, sy) => sx > 8 && sy > 8 && sx < W - 8 && sy < H - 8 && !V.HUD.hit(sx, sy);
    const clear = (sx, sy) => { let m = ts * .5; for (let a = 0; a < 16; a++) for (let r = 1; r <= 25; r++) { const d = r * ts * .02; if (!hit(sx + Math.cos(a * Math.PI / 8) * d, sy + Math.sin(a * Math.PI / 8) * d)) { m = Math.min(m, d); break; } } return m; };
    let best = null;
    if (free(cx, cy) && hit(cx, cy)) { const c0 = clear(cx, cy); if (c0 >= ts * .1) best = { sx: cx, sy: cy, c: c0 }; }   // tâm ô đủ rộng thì chạm tâm (nhanh); chỉ ô bị che sát mới quét lưới
    if (!best) for (let i = -8; i <= 8; i++) for (let j = -14; j <= 8; j++) {   // lưới lệch lên trên: thân quân nằm phía trên tâm ô
      const sx = Math.round(cx + i * ts * .04), sy = Math.round(cy + j * ts * .04);
      if (!free(sx, sy) || !hit(sx, sy)) continue; const c = clear(sx, sy) - Math.hypot(i, j) * .01; if (!best || c > best.c) best = { sx, sy, c }; }
    return { sx: cx, sy: cy, ok: !!best && best.c >= 1, easy: !!best && best.c >= ts * .1, aim: best, W, H, cx, cy }; }, [x, y]);
  async function tapTile(x, y) {
    for (let k = 0; k < 4; k++) {
      await sleep(250);   // camera trượt nhẹ khi đổi ô chọn
      let r = await aimOf([x, y]);
      if (!r.easy) {   // ô lộ hẹp: chờ camera hết trượt rồi nhắm lại (chạm lệch vài px khi camera còn trôi là trúng ô kề)
        for (let i = 0; i < 8; i++) { const a = await ev(([x, y]) => window.__vd.screenOfTile(x, y), [x, y]); await sleep(120); const b = await ev(([x, y]) => window.__vd.screenOfTile(x, y), [x, y]); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5) break; }
        r = await aimOf([x, y]); }
      if (r.ok) { await tapXY(r.aim.sx, r.aim.sy); return true; }
      const cx = r.W / 2, cy = r.H * .45; await drag(cx, cy, cx + Math.max(-150, Math.min(150, cx - r.cx)), cy + Math.max(-150, Math.min(150, cy - r.cy)));
    }
    D(`không chạm được ô ${x},${y}`); return false;
  }
  // Chờ tới khi cond(state) đúng; đo khoảng kẹt (khung hình chạy mà trạng thái không đổi).
  async function until(cond, label, limit = 120) {
    const t0 = Date.now(); let last = '', since = Date.now();
    while (Date.now() - t0 < limit * 1000) {
      const s = await state(); if (s && cond(s)) return s;
      const sig = s ? JSON.stringify([s.mode, s.phase, s.turn, s.busy, s.animationTime, s.levelUp, !!s.over, s.title, s.intro, s.outro]) : 'null';
      if (sig !== last) { last = sig; since = Date.now(); } else if (Date.now() - since > SOFTLOCK_S * 1000) { M.softlocks.push({ label, state: s }); log('kẹt: ' + label); return null; }
      if (s && (s.levelUp || s.talk || s.cut)) await tapXY(VW / 2, VH / 2);   // bảng Lên cấp / hội thoại chiêu mộ (tuần 9) / khoảnh khắc tháp sáng (Ch.5): chạm bất kỳ đâu
      await sleep(250);
    }
    M.softlocks.push({ label, timeout: limit }); return null;
  }
  const perfSample = async tag => { const p = await ev(() => { const R = window.__vd.R, i = R.renderer.info; return { fps: R.fpsText || '', quality: R.quality, calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }; }); M.perf.push(Object.assign({ tag }, p)); };

  // Một quân ta: kế hoạch từ AI → chạm chọn quân → chạm ô đích (sương: 2 lần) → (Đánh / Kỹ năng + chạm mục tiêu 2 lần) hoặc Chờ.
  async function playUnit(uid) {
    const plan = await ev(uid => { const V = window.__vd, P = V.G.play, S = P.S, u = S.units.find(o => o.uid === uid);
      if ((S.chapter === 'ch1' && S.goal.win.some(g => g.type === 'reach')) || S.chapter === 'ch7') {
        const route = window.__botRoute, view = route.visibleBoard(V.Core, S, V.DATA);
        const p = route.planRoute(V.Core, view, uid, V.DATA), a = p.action;
        const target = a && view.units.find(o => o.uid === a.target);
        window.__botW = a ? u.inventory[a.slot] : null;
        return { x: u.x, y: u.y, tx: p.x, ty: p.y, a, tg: target && [target.x, target.y] };
      }
      const area = S.goal && ([].concat(S.goal.win || []).some(w => w && (w.type === 'area' || w.type === 'light')) || (S.rules && S.rules.fog)) && !V.DATA.units.templates[u.tpl].ai   // như AI vs AI của test_chapter / test_ch4 / test_ch5: Tới đích cho chương 'area', 'light' và chương có sương (Ch.4–5; quân không có hành vi riêng — tuần 9 mục 4: trước đó bot thua Ch.4 lượt 2 vì Linh Lao vào trong sương);
      const old = u.ai; if (area) u.ai = { type: 'toi_dich' }; let p = V.Core.planTurn(S, u, V.DATA); u.ai = old;
      // Chương 'area' kéo dài (AI phe ta quá thận trọng với Đăng/Linh, GDD 12): quá 10 lượt thì quân ngoài vùng đi thẳng về vùng đích.
      const zone = area && [].concat(S.goal.win).find(w => w && w.type === 'area'), inZ = (x, y) => V.Core.inZone(S, zone, x, y);
      if (zone && S.turn > 10 && !inZ(p.x, p.y)) { const R = V.Core.reachable(S, u, V.DATA), dz = (x, y) => zone.rect ? Math.max(0, zone.rect[1] - y, y - zone.rect[3]) + Math.max(0, zone.rect[0] - x, x - zone.rect[2]) : 0;
        const best = R.stops.map(i => [i % R.w, (i / R.w) | 0]).sort((a, b) => dz(...a) - dz(...b) || R.cost.get(a[1] * R.w + a[0]) - R.cost.get(b[1] * R.w + b[0]))[0];
        if (best && dz(...best) < dz(p.x, p.y)) p = { x: best[0], y: best[1], action: null }; }
      const a = p.action, w = a && a.type === 'attack' ? (a.slot >= 0 && u.inventory ? u.inventory[a.slot] : u.weapon) : null;
      window.__botW = w; return { x: u.x, y: u.y, tx: p.x, ty: p.y, a: a ? { type: a.type, target: a.target, skill: a.skill, sx: a.tx, sy: a.ty } : null, tg: a && a.target ? (o => o && [o.x, o.y])(S.units.find(o => o.uid === a.target)) : null }; }, uid);
    let s;
    for (let i = 0; i < 3; i++) {
      if (!await tapTile(plan.x, plan.y)) return false;
      s = await state();
      if (s.mode !== 'cho') break;   // camera còn trượt có thể làm chạm trượt quân
    }
    if (s.mode !== 'chon') { D(`chọn quân ${uid}: mode ${s.mode}`); return false; }
    await tapTile(plan.tx, plan.ty);   // chạm ô là đi (B1d); đứng tại chỗ: chạm lại quân
    if ((await state()).mode === 'chon') await tapTile(plan.tx, plan.ty);   // màn sương: chạm lại mới đi
    s = await until(s => s.mode === 'menu' && !s.busy, 'đi tới ô đích', 30); if (!s) return false;
    // Sương (tuần 10 mục 2, Ch.7 tối hoàn toàn): đi đụng quân chưa thấy thì dừng sớm (bị chặn) → bỏ hành động, chỉ Chờ (như AI vs AI).
    const pos = await ev(uid => { const u = window.__vd.G.play.S.units.find(o => o.uid === uid); return u && [u.x, u.y]; }, uid);
    const a = pos && (pos[0] !== plan.tx || pos[1] !== plan.ty) ? (M.ambush = (M.ambush || 0) + 1, null) : plan.a;
    if (a && a.type === 'attack' && await tapBtn('danh', false)) {
      // Chạm mục tiêu có thể rơi nhầm ô kề (ô bị vật che sát, vd Ch.8 (5,8) sau tháp (5,9)): game coi là chạm ngoài mục tiêu (về menu / bỏ dự báo)
      // → làm như người chơi: mở lại Đánh (nếu về menu) rồi chạm lại, tối đa 6 lần mỗi bước (tuần 12).
      const tgt = async needFoe => { for (let i = 0; i < 6; i++) { let m = await ev(() => { const P = window.__vd.G.play; return [P.mode, !!P.foe]; });
        if (m[0] === 'menu' && !await tapBtn('danh', false)) return false;
        if (m[0] !== 'menu' && m[0] !== 'muctieu') return true;   // đã đánh xong
        if (needFoe && m[0] === 'muctieu' && m[1]) return true;   // đã có dự báo
        await tapTile(plan.tg[0], plan.tg[1]); m = await ev(() => { const P = window.__vd.G.play; return [P.mode, !!P.foe]; }); M.retapTarget = (M.retapTarget | 0) + (m[0] === 'menu' || (needFoe && !m[1]) ? 1 : 0);
        if (needFoe ? m[0] === 'muctieu' && m[1] : m[0] !== 'muctieu') return true; } return false; };
      await tgt(true);
      for (let i = 0; i < 4 && await ev(() => { const P = window.__vd.G.play; return P.mode === 'muctieu' && window.__botW && P.wpn && P.wpn !== window.__botW && P.wpns.includes(window.__botW); }); i++) await tapBtn('vukhisau');
      await tgt(false);   // chạm lại mục tiêu = xác nhận
      s = await state(); if (s.mode === 'muctieu') { D('xác nhận đánh bằng chạm lại mục tiêu không ăn; dùng nút'); await tapBtn('xacnhan'); }
    } else if (a && a.type === 'skill' && await tapBtn('kynang', false)) {
      if (await tapBtn('kn:' + a.skill, false)) { await tapTile(a.sx, a.sy); await tapTile(a.sx, a.sy); }
      s = await state(); if (s.mode === 'kynang' || s.mode === 'muctieu_kn') { D('kỹ năng ' + a.skill + ' không dùng được'); for (let i = 0; i < 3 && (await state()).mode !== 'menu'; i++) await tapBtn('quaylai', false); await tapBtn('cho', false); }
    } else if (a && a.type === 'open' && await tapBtn('moruong', false)) {   // Mèo mở rương (tuần 9, Ch.4)
    } else if (a && a.type === 'talk' && await tapBtn('noichuyen', false)) {   // chiêu mộ Sư Không bằng hội thoại (tuần 9, Ch.4)
    } else if (a && a.type === 'light' && await tapBtn('thap', false)) {   // Linh Thắp tháp (tuần 9 mục 4, Ch.5)
    } else if (a && a.type === 'cut' && await tapBtn('chatre', false)) {   // Chặt rễ Mộc tinh (tuần 10 mục 1, Ch.6)
    } else await tapBtn('cho');
    s = await until(s => s.over || (s.mode !== 'menu' && s.mode !== 'muctieu' && s.mode !== 'danh' && !s.busy) || s.phase !== 'ta', 'sau hành động', 120);
    if (!s) D('kẹt sau ' + JSON.stringify(plan.a) + ' · ' + JSON.stringify(await ev(() => { const V = window.__vd, P = V.G.play; return { mode: P.mode, unit: P.unit && [P.unit.tpl, P.unit.x, P.unit.y], acts: V.HUD.btns.map(b => b.act), tg: V.Play.targets(P).map(o => [o.tpl, o.x, o.y]) }; })));   // tuần 10 mục 2: ghi lý do kẹt
    return !!s;
  }

  // Màn Nghỉ chân (tuần 10 mục 4): xem cảnh mở ~2 s rồi Bỏ qua → nghe một cuộc trò chuyện → (chợ / làng) mua 1 món vào kho → đọc 1 thẻ Sổ tay → Lên đường.
  const firstBtn = prefix => ev(p => { const V = window.__vd; V.HUD.draw(); const b = V.HUD.btns.find(b => b.act.startsWith(p)); return b ? b.act : null; }, prefix);
  const campaign = () => ev(() => { const C = window.__vd.G.campaign; return { rest: C.rest || null, money: C.money, talks: C.talks.length, lore: C.lore.length, convoy: C.convoy.length }; });
  async function doRest() {
    await sleep(2000); if ((await state()).cs) await tapBtn('bo_cs');
    if (!await until(s => !s.cs && s.rest === 'main', 'chờ màn Nghỉ chân', 20)) return false;
    await sleep(600); const before = await campaign();
    const person = await firstBtn('nghi_npc:');
    if (person) {
      await tapBtn(person);
      const tk = await firstBtn('nghi_t:'); if (tk) await tapBtn(tk);
      for (let i = 0; i < 8 && await firstBtn('nghi_tiep'); i++) await tapBtn('nghi_tiep');
      await tapBtn('nghi_xong');
    }
    if (await firstBtn('nghi_shop')) { await tapBtn('nghi_shop'); const b = await firstBtn('nghi_b:'); if (b) { await tapBtn(b); await tapBtn('nghi_to:convoy'); } await tapBtn('nghi_back'); }
    await tapBtn('nghi_lore'); const cd = await firstBtn('nghi_c:'); if (cd) { await tapBtn(cd); await tapBtn('nghi_back'); } await tapBtn('nghi_back');
    const after = await campaign(); (M.rests = M.rests || []).push({ id: before.rest, before, after }); console.log('nghỉ chân ' + JSON.stringify(M.rests[M.rests.length - 1]));
    await tapBtn('nghi_di'); await sleep(1500);
    const s = await until(s => !s.rest && s.intro, 'chờ Màn chương sau Nghỉ chân', 40); if (s) M.rests[M.rests.length - 1].next = s.ch;
    return !!s;
  }

  const html = path.join(ROOT, 'index.html'), http = process.env.BOT_HTTP === '1';
  const baseURL = http ? 'http://127.0.0.1/index.html' : require('url').pathToFileURL(html).href;
  // Như test_a2hs.js: dùng đúng bản build dưới origin loopback trên Cloud.
  if (http) await ctx.route(baseURL, route => route.fulfill({ path: html, contentType: 'text/html' }));
  const URL = baseURL + (ONLY ? `#ch=${ONLY}&seed=${SEED}` : '');
  // Đội chuẩn: ghi chiến dịch vào kho tạm của #ch= (sessionStorage, không đụng bản lưu thật) khi còn ở màn mở chương, rồi tải lại với cont=1.
  async function waitGame() {
    await page.waitForFunction(() => window.__vd && window.__vd.G.play, null, { timeout: 60000 });
    // Máy vẽ bằng CPU có thể chạy nhiều bước game mỗi khung. Lịch chụp vẫn dùng đồng hồ Node.
    if (SPEED !== 1) await ev(speed => { window.__vd.G.speed = speed; }, SPEED);
  }
  let preset, lanterns;
  if (TEAM === 'chuan') { const { loadGame, buildCampaign } = require('./sim_lib'), game = loadGame(); preset = buildCampaign(game, ONLY, SEED, TEAM); lanterns = game.Save.lanterns(preset); }
  async function loadPreset() {
    await page.evaluate(campaign => {
      const V = window.__vd, hash = new URLSearchParams(location.hash.slice(1));
      if (!hash.has('ch')) throw new Error('chỉ nạp đội trong chế độ thử chương');
      V.G.store.clear('suspend');
      const r = V.G.store.saveChapter(campaign); if (!r.ok) throw new Error(r.error);
      hash.set('cont', '1'); const url = new window.URL(location.href); url.hash = hash.toString(); history.replaceState(null, '', url);
    }, preset);
    await page.reload(); await waitGame();
    const got = await page.evaluate(() => { const { G, Save } = window.__vd; return { chapter: G.campaign.chapter, lanterns: Save.lanterns(G.campaign), party: G.campaign.party }; });
    if (got.chapter !== preset.chapter || got.lanterns !== lanterns || JSON.stringify(got.party) !== JSON.stringify(preset.party)) throw new Error('không nạp đúng đội chuẩn');
    log(`đội ${TEAM} · đèn ${got.lanterns} · ${got.party.map(u => u.tpl + ' lv' + u.lv).join(', ')}`);
  }
  await page.goto(URL);
  await waitGame();
  if (preset) await loadPreset();
  await sleep(800);
  if (!ONLY && !await tapBtn('moi_casual')) throw new Error('không chạm được Chơi mới');
  let retries = 0, guard = 0;
  const wins = () => M.chapters.filter(c => c.win && !c.round).length;   // thắng hiệp chưa cuối (chương nhiều hiệp, Ch.8) không tính là thắng chương
  while (wins() < CHAPTERS && guard++ < 40) {
    await waitGame().catch(() => {});
    await sleep(800);
    let s = await state(); if (!s) { M.softlocks.push({ label: 'không nạp được trang' }); break; }
    if (s.rest) { if (!await doRest()) break; s = await state(); }
    const t0 = Date.now(), f0 = s.frame, ch = s.ch, taps0 = M.taps;
    await startReview(ch);
    if (s.intro) { await tapBtn('tiep'); if ((await state()).intro) await tapBtn('vaotran'); }   // một câu hội thoại rồi Vào trận (thử cả hai nút)
    if (VH > VW) await tapBtn('vandoc', false);   // B1c: khung dọc → Vẫn chơi dọc
    await perfSample(ch + ' bắt đầu');
    // Tua lượt địch tới Bỏ qua bằng nút (nhớ qua các lần chơi).
    if ((await state()).ff !== 0) {   // Tốc độ địch: màn ngang là icon góc phải (B1c), màn dọc nằm trong Menu ☰
      await until(s => !s.busy && s.phase === 'ta', 'chờ lượt ta để chỉnh tua', 30); if (VH > VW) await tapBtn('menu');
      for (let i = 0; i < 4 && (await state()).ff !== 0; i++) await tapBtn('tua');
      if (VH > VW) await tapBtn('dong_menu'); }
    while (true) {
      s = await until(s => s.over || (s.phase === 'ta' && !s.busy && s.mode === 'cho'), 'chờ lượt ta', 120); if (!s) { M.chapters.push({ ch, win: false, reason: 'treo' }); return finish('treo', ch + ': kẹt chờ lượt ta'); } if (s.over) break;
      if (s.turn > MAX_TURNS) {   // quá 30 lượt: hòa, ghi vị trí quân còn sống rồi dừng hẳn
        const units = await ev(() => window.__vd.G.play.S.units.filter(u => u.hp > 0).map(u => [u.tpl, u.side, u.x, u.y, u.hp]));
        M.chapters.push({ ch, win: false, reason: 'hòa', turns: s.turn - 1, units }); return finish('hòa', `${ch} quá ${MAX_TURNS} lượt`);
      }
      const ready = await ev(() => { const S = window.__vd.G.play.S; return S.units.filter(u => u.side === 'ta' && u.hp > 0 && !u.done).sort((a, b) => (window.__vd.Core.isLord(a) - window.__vd.Core.isLord(b)) || a.uid - b.uid).map(u => u.uid); });
      if (!ready.length) { await tapBtn('hetluot', false); continue; }
      const ok = await playUnit(ready[0]);
      if (!ok) {   // lệch nhịp: quay về trạng thái sạch bằng nút rồi cho quân Chờ (vẫn qua giao diện)
        for (const b of ['quaylai', 'quaylai', 'hoantac']) await tapBtn(b, false);
        const st = await state(); if (st.mode === 'chon') await tapTile(...(await ev(() => { const u = window.__vd.G.play.unit; return [u.x, u.y]; })));
        if ((await state()).mode === 'chon') { const u = await ev(() => { const u = window.__vd.G.play.unit; return [u.x, u.y]; }); await tapTile(u[0], u[1]); }
        await until(s => s.mode === 'menu' && !s.busy, 'phục hồi', 20); await tapBtn('cho', false);
      }
      if (M.perf.length < 12 && s.turn % 3 === 0) await perfSample(`${ch} lượt ${s.turn}`);
    }
    s = await state(); const over = s && s.over;
    if (process.env.BOT_DEBUG && over && !over.win) console.log(JSON.stringify(await ev(() => { const S = window.__vd.G.play.S; return S.units.map(u => [u.tpl, u.side, u.x, u.y, u.hp, u.ai && u.ai.type]); })));
    await sleep(600); await capture(over && over.win ? 'thắng' : 'thua');
    M.chapters.push({ ch, ...(s && s.next ? { round: s.round + 1 } : {}), win: !!(over && over.win), reason: over ? over.type : 'kẹt', turns: over ? over.turns || s.turn : s && s.turn, frames: s ? s.frame - f0 : 0, taps: M.taps - taps0, seconds: Math.round((Date.now() - t0) / 1000) });
    console.log(JSON.stringify(M.chapters[M.chapters.length - 1]));
    if (!over) break;
    // Hội thoại kết: Tiếp một câu rồi Bỏ qua; sau đó Chương sau / Chơi lại (tải lại trang).
    if (over.win) { for (let i = 0; i < 3 && (await state()).levelUp; i++) { await tapXY(VW / 2, VH / 2); await sleep(300); }   // bảng Lên cấp sau đòn cuối (Ch.4) che hội thoại kết
      if ((await state()).outro) { await tapBtn('tiep_ket'); if ((await state()).outro) await tapBtn('boqua_ket'); }
      // Hết chiến dịch (tuần 10 mục 3b-2): cutscene rước đèn → xem ~3 s rồi chạm Bỏ qua → màn Hết chiến dịch có nút Màn chính.
      const se = await until(s => s.cs || s.ending || !s.done, 'chờ cutscene kết', 20);
      if (se && se.cs) { M.cutscene = true; await sleep(3000); await tapBtn('bo_cs'); const e = await until(s => s.ending, 'chờ màn Hết chiến dịch', 20); M.ending = e && e.ending; await sleep(500); await capture('hết chiến dịch'); if (!await btn('manchinh')) D('màn Hết chiến dịch thiếu nút Màn chính'); }
      if (wins() >= CHAPTERS) { if (!ONLY && !s.done) { await pauseReview(); if (await tapBtn('chuongsau', false)) { await sleep(1500); await waitGame().catch(() => {}); await sleep(800); if ((await state()).rest) await doRest(); } } break; }   // lần nghỉ sau chương cuối của lượt chạy
      if (!s.next) await pauseReview();
      await tapBtn('chuongsau'); }
    else { if (++retries > MAX_RETRY) break; if (preset) await loadPreset(); else if (ONLY) { await page.goto(URL + '&r=' + retries); await page.reload(); } else await tapBtn('choilai'); }
    await sleep(1500);
  }
  // Kết thúc: về màn chính để chắc nút Màn chính chạy; ghi báo cáo.
  if (!ONLY) { await tapBtn('manchinh', false); await sleep(1500); }
  const fin = await state(); M.titleAfter = !!(fin && fin.title);
  await finish(wins() >= CHAPTERS ? 'xong' : 'thua');
})().catch(e => { if (!finished) { console.error(e); process.exit(2); } });
