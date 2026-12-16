// Cược của Cuội và Phép xưa đọc sự kiện thật của trận. Tiến độ nằm trong S để lưu / lùi tất định.
const DanGian = (() => {
  const config = (S, data) => data?.dan_gian?.legends[S.chapter];
  const boss = (S, cfg) => cfg && S.units.find(u => u.tpl === cfg.boss && u.hp > 0 && !u.escaped);
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

  function init(S, data) {
    if (!data.dan_gian) return;
    if (data.dan_gian.boasts[S.chapter]) S.boasts ||= {};
    const cfg = config(S, data), u = boss(S, cfg);
    if (!cfg) return;
    S.legend ||= {};
    if (u && cfg.guard && !S.legend.solved) u.yeuKhi = cfg.guard;
    if (cfg.iron && S.legend.carrier == null) {
      const holder = S.units.find(o => o.side === 'ta' && o.tpl === 'dang' && o.hp > 0) || S.units.find(o => o.side === 'ta' && o.hp > 0);
      if (holder) S.legend.carrier = holder.uid;
    }
  }

  function boasts(S, data, finished = false) {
    const log = S.boasts || {};
    return (data.dan_gian?.boasts[S.chapter] || []).map(b => {
      const goal = {
        noPull: [!log.pulled, !!log.pulled], turns: [S.turn <= b.n, S.turn > b.n],
        guardedKill: [!!log.guardedKill, !!log.unguardedKill], noFall: [!log.fell, !!log.fell],
        noEscape: [!log.escaped, !!log.escaped], allChests: [S.chests.length > 0 && S.chests.every(c => c.takenBy?.side === 'ta'), !!log.escapedChest],
        legend: [!!S.legend?.solved, false],
      }[b.rule];
      const achieved = goal[0] && ['guardedKill', 'allChests', 'legend'].includes(b.rule);
      return { id: b.id, state: finished ? (goal[0] ? 'won' : 'lost') : goal[1] ? 'lost' : achieved ? 'won' : 'open' };
    });
  }

  function combat(S, a, d, result) {
    if (S.boasts) {
      observe(S);
      if ([a, d].some(u => u.side === 'ta' && result.pull?.uid === u.uid)) S.boasts.pulled = true;
      const tiger = [a, d].find(u => u.tpl === 'hum_tinh' && u.hp <= 0);
      if (tiger && (a.side === 'ta' || d.side === 'ta')) {
        const n = S.units.filter(u => u.side === tiger.side && u.tpl === 'ma_tranh' && u.hp > 0).length;
        S.boasts[n >= 2 ? 'guardedKill' : 'unguardedKill'] = true;
      }
    }
    // Ngư tinh há miệng từ sau đòn chủ động tới hết lượt ta kế tiếp.
    if (S.legend && !S.legend.solved && S.phase === 'dich' && a.tpl === 'ngu_tinh' && result.strikes.length) S.legend.openTurn = S.turn + 1;
  }

  function observe(S) {
    if (!S.boasts) return;
    if (S.units.some(u => u.side === 'ta' && u.hp <= 0)) S.boasts.fell = true;
    const escaped = new Set(S.units.filter(u => u.escaped).map(u => u.uid));
    if (S.units.some(u => u.escaped && u.ai?.type === 'dao_tac')) S.boasts.escaped = true;
    if (S.chests.some(c => escaped.has(c.takenBy?.uid))) S.boasts.escapedChest = true;
  }

  function solve(S, u) {
    S.legend.solved = true; S.legend.solvedTurn = S.turn;
    delete u.yeuKhi;
    if (!(S.relicFound ||= []).includes(u.tpl)) S.relicFound.push(u.tpl);
  }

  function roots(S, tiles, data) {
    const cfg = config(S, data), u = boss(S, cfg), L = S.legend;
    if (!L || !u || u.tpl !== 'moc_tinh' || L.solved) return;
    if (L.rootTurn !== S.turn) { L.rootTurn = S.turn; L.roots = []; }
    for (const [x, y] of tiles) {
      const key = y * S.w + x;
      if (dist(u, { x, y }) <= cfg.radius && !L.roots.includes(key)) L.roots.push(key);
    }
    if (L.roots.length >= cfg.count) {
      solve(S, u);
      u.rootsSealed = true;
    }
  }

  function skill(S, actor, id, tg, effects, data, wasWet) {
    const cfg = config(S, data), L = S.legend;
    if (!cfg || !L || L.solved || actor.side !== 'ta') return;
    const u = boss(S, cfg);
    switch (cfg.boss) {
      case 'hum_tinh':
        if (!u || id !== 'soi' || tg?.tpl !== 'ma_tranh' || tg.hp <= 0) return;
        tg.hp = 0;
        L.tranh = (L.tranh || 0) + 1;
        if (L.tranh >= cfg.count) {
          solve(S, u); u.noSupport = true;
          Core.applyStatus(u, { id: 'hoang', turns: cfg.fear }, data, { phase: S.phase });
        }
        break;
      case 'ho_tinh': {
        const fox = u || S.units.find(o => o.tpl === cfg.boss && o === tg);
        if (!fox || Core.heightAt(S, fox.x, fox.y) <= 0) return;
        if (id === 'trieu' && tg === fox && effects.some(e => e.wet && e.applied) && Core.hasStatus(fox, 'uot')) L.flooded = fox.uid;
        const struck = effects.some(e => (e.type === 'damage' && e.target === fox.uid && e.hit) || (e.type === 'chain' && e.hits.some(h => h.target === fox.uid && h.hit)));
        const wet = tg === fox ? wasWet : Core.hasStatus(fox, 'uot');
        if (id === 'set_uot' && L.flooded === fox.uid && wet && struck) {
          solve(S, fox);
          Core.applyStatus(fox, { id: 'giam', turns: cfg.prison }, data, { phase: S.phase });
        }
        break;
      }
      case 'moc_tinh':
        roots(S, effects.filter(e => e.type === 'rootBurn').map(e => [e.x, e.y]), data);
        break;
      case 'ngu_tinh':
        if (actor.tpl === 'dang' && (id === 'hoa' || id === 'tran_hoa') && L.carrier === actor.uid) L.hot = true;
        break;
    }
  }

  function rootAim(S, u, id, x, y, data) {
    return u.side === 'ta' && (id === 'hoa' || id === 'tran_hoa') && config(S, data)?.boss === 'moc_tinh' && Core.rootAt(S, x, y);
  }

  function skillClue(S, u, id, tg, x, y, data) {
    const cfg = config(S, data), L = S.legend;
    if (!cfg || !L || L.solved || u.side !== 'ta') return false;
    if (tg?.side === 'dich' && !Core.seenBy(S, 'ta', tg, data)) return false;
    if (cfg.boss === 'hum_tinh') return id === 'soi' && tg?.tpl === 'ma_tranh';
    if (cfg.boss === 'ho_tinh') {
      const fox = boss(S, cfg);
      return !!fox && Core.heightAt(S, fox.x, fox.y) > 0 && (id === 'trieu' && tg === fox || id === 'set_uot' && L.flooded === fox.uid && Core.hasStatus(fox, 'uot'));
    }
    if (cfg.boss === 'moc_tinh') {
      const tree = boss(S, cfg);
      return (id === 'hoa' || id === 'tran_hoa') && !!tree && dist(tree, { x, y }) <= cfg.radius && Core.rootAt(S, x, y);
    }
    return cfg.iron && u.uid === L.carrier && !L.hot && (id === 'hoa' || id === 'tran_hoa');
  }

  function item(S, u, data) {
    const cfg = config(S, data);
    return cfg?.iron && S.legend?.carrier === u.uid && !S.legend.solved ? cfg.iron : null;
  }

  function ironTargets(S, u, data, from) {
    const cfg = config(S, data), tg = boss(S, cfg), L = S.legend;
    if (!item(S, u, data)) return [];
    const [x, y] = from || [u.x, u.y];
    if (!L.hot) return (S.fires || []).filter(f => dist(f, { x, y }) <= 1).map(f => ({ x: f.x, y: f.y }));
    if (!tg || S.round !== cfg.round || L.openTurn !== S.turn) return [];
    const d = dist(tg, { x, y });
    return d >= cfg.range[0] && d <= cfg.range[1] ? [{ x: tg.x, y: tg.y, unit: tg }] : [];
  }

  function useIron(S, u, x, y, data) {
    const cfg = config(S, data);
    if (!S.legend.hot) {
      S.legend.hot = true;
      return { ok: true, item: cfg.iron, x, y, target: u.uid, effects: [{ type: 'heatIron', applied: true }] };
    }
    const tg = Core.unitAt(S, x, y), damage = Math.min(tg.hp, cfg.damage);
    tg.hp -= damage;
    if (!tg.hp) Core.knockOut(tg, S.mode || 'casual');
    solve(S, tg);
    Core.endTideSurge(S, data);
    return { ok: true, item: cfg.iron, x: tg.x, y: tg.y, target: tg.uid, effects: [{ type: 'legend', applied: true, target: tg.uid, damage }] };
  }

  return { config, boss, skillClue, rootAim, init, boasts, combat, observe, roots, skill, item, ironTargets, useIron };
})();

Object.assign(Core, {
  legendInit: DanGian.init, legendCombat: DanGian.combat, legendObserve: DanGian.observe,
  legendBoasts: DanGian.boasts, legendRoots: DanGian.roots, legendSkill: DanGian.skill,
  legendItem: DanGian.item, legendIronTargets: DanGian.ironTargets,
  legendUseIron: DanGian.useIron, legendRootAim: DanGian.rootAim, legendSkillClue: DanGian.skillClue,
});
