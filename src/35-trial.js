// Hai cảnh thử tách khỏi chiến dịch, chỉ khởi tạo từ #map.
Object.assign(Core, (() => {
  function fieldTrial(S, id, data) {
    const cfg = data.maps[S.id].trial;
    if (!cfg || cfg.id !== id) return false;
    S.trial = { cfg };
    S.rules = { fog: cfg.fog };
    S.units = cfg.units.map(([tpl, side, x, y, ai], i) => {
      const u = Core.makeUnit(tpl, data, side, x, y, i + 1);
      if (ai) u.ai = { type: ai };
      return u;
    });
    S.chests = [];
    S.goal = Core.normalizeGoal(cfg.goal);
    if (cfg.towers) {
      Core.initTowers(S, cfg);
      for (const [x, y] of cfg.bank) Object.assign(Core.tile(S, x, y), { c: '.', id: data.terrain.tiles['.'].id });
      Core.tideInit(S, { tide: { cycle: [cfg.level], mask: mask(S, cfg.drain) } });
    }
    Core.monsterInit(S, data);
    return true;
  }
  function mask(S, cells) {
    const rows = Array.from({ length: S.h }, () => Array(S.w).fill('.'));
    for (const [x, y] of cells) rows[y][x] = '1';
    return rows.map(r => r.join(''));
  }
  function trialAction(P) {
    const { S, unit: u } = P, t = S.trial;
    if (!t || !u || P.mode !== 'menu' || S.phase !== 'ta' || u.done || u.hp <= 0 ||
        u.side !== 'ta' || !Core.canAct(u) || Core.charmed(u)) return null;
    const f = t.cfg, [x, y] = f.post, d = Math.abs(u.x-x) + Math.abs(u.y-y);
    if (f.id === 'phai') return !t.open && u.tpl === 'tran' && d === 0 ? 'phai' : null;
    if (!t.found && u.tpl === 'dang' && Core.canAfford(u, 'soi', P.data) &&
        Core.skillTargets(S, u, 'soi', P.data).some(q => q.x === x && q.y === y)) return 'soitich';
    if (t.found && !t.until && u.tpl === 'linh' && d <= 1 && spirit(S).hp > 0) return 'tralai';
    return null;
  }
  const spirit = S => S.units.find(u => u.tpl === 'ma_da');
  function traceLight(S, x, y, radius) {
    const t = S.trial;
    if (!t || t.cfg.id !== 'tich') return;
    const [a, b] = t.cfg.post;
    if (Math.abs(a-x) + Math.abs(b-y) <= radius) t.found = true;
  }
  function changeTrial(S, data) {
    const t = S.trial, f = t.cfg;
    if (f.id === 'tich') {
      const u = spirit(S);
      t.home = [u.x, u.y]; t.until = S.turn + f.duration;
      [u.x, u.y] = f.refuge;
      u.sub = true;
      return [];
    }
    // Rút nước trước, rồi dùng luật triều đẩy quân ở nhánh mới ngập.
    t.open = true;
    S.tide.cycle = [0];
    Core.tidePhaseStart(S, 'ta', data);
    Core.tideInit(S, { tide: { cycle: [0], mask: mask(S, f.flood) } });
    S.tide.cycle = [f.level];
    return Core.tidePhaseStart(S, 'ta', data);
  }
  function trialReturn(S, data) {
    const t = S.trial;
    if (!t || t.until !== S.turn) return;
    const u = spirit(S), [x, y] = t.home;
    if (u.hp > 0 && !Core.unitAt(S, x, y) && Core.moveCost(S, x, y, u.moveType, data) !== null) {
      u.x = x; u.y = y;
    }
  }
  return { fieldTrial, trialAction, traceLight, changeTrial, trialReturn };
})());
