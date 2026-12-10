// Chính sách bot Ch.1. Chỉ bộ chuyển đổi nhìn trạng thái thật để lấy tầm nhìn như người chơi.
(() => {
  const steps = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  function visibleBoard(Core, S, data) {
    const grid = Core.visionGrid(S, 'ta', data);
    const units = S.units.filter(u => u.side === 'ta' || Core.seenBy(S, 'ta', u, data, grid));
    return { w: S.w, h: S.h, tiles: S.tiles, chests: S.chests, exits: S.exits, goal: S.goal, units };
  }

  function rescueRoute(Core, S, uid, data) {
    const u = S.units.find(o => o.uid === uid);
    if (!u || u.side !== 'ta' || u.hp <= 0) return { x: u ? u.x : 0, y: u ? u.y : 0, action: null };
    const goal = S.goal.win.find(g => g.type === 'rescue');
    const npc = S.units.find(o => o.hp > 0 && o.side === 'npc' && o.held && o.tpl === (goal.tpl || 'linh'));
    if (!npc) return { x: u.x, y: u.y, action: null };
    const goals = [[npc.x, npc.y - 1], [npc.x - 1, npc.y], [npc.x + 1, npc.y], [npc.x, npc.y + 1]]
      .filter(([x, y]) => Core.inside(S, x, y) && Core.moveCost(S, x, y, u.moveType, data) !== null);
    const R = Core.reachable(S, u, data), distToGoal = distanceTo(Core, S, u, data, goals);
    const here = R.start, dHere = distToGoal[here];
    if (Math.abs(u.x - npc.x) + Math.abs(u.y - npc.y) === 1) return { x: u.x, y: u.y, action: { type: 'talk', x: npc.x, y: npc.y } };
    let best = null;
    for (const i of R.stops) {
      if (i === here || !Number.isFinite(distToGoal[i])) continue;
      const value = distToGoal[i] + R.cost.get(i) * 0.001;
      if (!best || value < best.value) best = { i, value };
    }
    if (best && best.value < dHere) return { x: best.i % S.w, y: Math.floor(best.i / S.w), action: null };

    // No reachable stop shortens the route: attack a visible foe from a stop no farther from the goal.
    const foes = S.units.filter(o => o.side === 'dich' && o.hp > 0);
    let attack = null;
    for (const i of R.stops) {
      const x = i % S.w, y = Math.floor(i / S.w);
      if (!Number.isFinite(distToGoal[i]) || distToGoal[i] > dHere) continue;
      for (const o of foes) for (let slot = 0; slot < (u.inventory || []).length; slot++) {
        const weapon = u.inventory[slot], d = Math.abs(o.x - x) + Math.abs(o.y - y);
        if (!Core.usable(u, weapon) || d > weapon.maxRange + (weapon.highGround || 0)) continue;
        const f = Core.forecast({ ...u, x, y, weapon }, o, { distance: d, atkTerrain: Core.terrainOf(S, x, y, data), defTerrain: Core.terrainOf(S, o.x, o.y, data), atkH: Core.heightAt(S, x, y), defH: Core.heightAt(S, o.x, o.y) });
        if (f.attacker.canAttack && f.attacker.dmg > 0 && (!attack || distToGoal[i] < attack.distance || (distToGoal[i] === attack.distance && d < attack.range))) attack = { x, y, distance: distToGoal[i], range: d, action: { type: 'attack', target: o.uid, slot } };
      }
    }
    if (attack) return { x: attack.x, y: attack.y, action: attack.action };
    return { x: u.x, y: u.y, action: null };
  }

  // Khoảng cách đến ô thuyền theo chi phí địa hình, tính ngược để giữ đúng chiều leo.
  function distanceTo(Core, S, u, data, goals) {
    const costs = new Float64Array(S.w * S.h).fill(Infinity), open = [];
    const blocked = new Set(S.chests.map(c => c.y * S.w + c.x));
    for (const [x, y] of goals) { const i = y * S.w + x; costs[i] = 0; open.push(i); }
    while (open.length) {
      let best = 0;
      for (let j = 1; j < open.length; j++) if (costs[open[j]] < costs[open[best]]) best = j;
      const i = open.splice(best, 1)[0], x = i % S.w, y = Math.floor(i / S.w);
      for (const [dx, dy] of steps) {
        const px = x + dx, py = y + dy, k = py * S.w + px;
        if (!Core.inside(S, px, py) || blocked.has(k)) continue;
        const step = Core.stepCost(S, px, py, x, y, u.moveType, data);
        if (step === null || costs[k] <= costs[i] + step) continue;
        if (!Number.isFinite(costs[k])) open.push(k);
        costs[k] = costs[i] + step;
      }
    }
    return costs;
  }

  // S ở đây chỉ chứa quân thấy rõ. Không gọi RNG, không sửa bàn cờ hay đơn vị.
  function planRoute(Core, S, uid, data) {
    if (S.goal && S.goal.win.some(g => g.type === 'rescue')) return rescueRoute(Core, S, uid, data);
    const u = S.units.find(o => o.uid === uid);
    const reach = S.goal.win.find(g => g.type === 'reach');
    const boats = Core.goalTiles(S, reach), lord = reach.units.includes(u.tpl);
    const isBoat = (x, y) => boats.some(([bx, by]) => bx === x && by === y);
    const otherLords = S.units.filter(o => o !== u && o.hp > 0 && o.side === u.side && reach.units.includes(o.tpl));
    const foes = S.units.filter(o => o.side === 'dich' && o.hp > 0);
    const alliedBoat = (x, y) => otherLords.some(o => o.x === x && o.y === y);
    const R = Core.reachable(S, u, data);
    if (lord && isBoat(u.x, u.y)) return { x: u.x, y: u.y, action: null };
    const route = distanceTo(Core, S, u, data, boats.filter(([x, y]) => !alliedBoat(x, y)));
    const front = Math.min(...otherLords.map(o => route[o.y * S.w + o.x]));
    const escort = S.units.find(o => o.side === 'ta' && o.tpl === 'tran' && o.hp > 0);
    // Linh đi sau Trấn để người đi trước phát hiện lính canh.
    const guardLine = escort ? Math.min(route[escort.y * S.w + escort.x], front + 2) : front;
    const threats = foes.filter(o => o.weapon && Core.canAct(o)).map(o => ({
      unit: o, stops: Core.reachable(S, o, data).stops
    }));
    let best = { x: u.x, y: u.y, action: null }, score = -Infinity;
    for (const i of R.stops) {
      const x = i % S.w, y = Math.floor(i / S.w), pos = { x, y };
      if (!Number.isFinite(route[i]) || (!lord && isBoat(x, y) && i !== R.start)) continue;
      const terrain = Core.terrainOf(S, x, y, data), height = Core.heightAt(S, x, y);
      const progress = lord ? -route[i] : -Math.abs(route[i] - Math.max(1, front - 4));
      const sails = lord && isBoat(x, y);
      const exposed = u.tpl === 'linh' && !sails ? Math.max(0, guardLine - route[i] + 1) : 0;
      const base = progress + (sails ? 40 : 0) - exposed * 2.5 - R.cost.get(i) * .01;
      const incoming = threats.map(({ unit: o, stops }) => {
        let damage = 0;
        for (const j of stops) {
          const ox = j % S.w, oy = Math.floor(j / S.w), distance = Math.abs(x - ox) + Math.abs(y - oy);
          if (!distance || distance > o.weapon.maxRange + (o.weapon.highGround || 0)) continue;
          const { attacker: a } = Core.forecast(o, u, {
            distance, atkTerrain: Core.terrainOf(S, ox, oy, data),
            defTerrain: terrain, atkH: Core.heightAt(S, ox, oy), defH: height
          });
          if (a.canAttack) damage = Math.max(damage, a.dmg * a.strikes);
        }
        return [o, damage];
      });
      const threat = (removed, counter = 0) => {
        const damage = incoming.reduce((sum, [o, dmg]) => sum + (o === removed ? 0 : dmg), counter);
        return damage * (lord ? (u.tpl === 'linh' ? .6 : .38) : .08) + (damage >= u.hp ? (lord ? 12 : 4) : 0);
      };
      const consider = (value, action) => {
        if (value > score) { score = value; best = { x, y, action }; }
      };
      consider(base - threat(null), null);
      for (const o of foes) {
        const distance = dist(pos, o);
        for (const [slot, weapon] of u.inventory.entries()) {
          if (!Core.usable(u, weapon) || distance > weapon.maxRange + (weapon.highGround || 0)) continue;
          const { attacker: a, defender: b } = Core.forecast({ ...u, weapon }, o, {
            distance, atkTerrain: terrain, defTerrain: Core.terrainOf(S, o.x, o.y, data), atkH: height, defH: Core.heightAt(S, o.x, o.y)
          });
          if (!a.canAttack || !a.dmg) continue;
          const lethal = a.dmg >= o.hp, hit = a.trueHit / 100;
          const counter = b.canCounter ? b.dmg * b.strikes * (lethal ? 1 - hit : 1) : 0;
          const bonus = (lethal ? (u.tpl === 'linh' ? 6 : 10) : Math.min(a.dmg * a.strikes, o.hp) * (lord ? .3 : .7)) * hit;
          consider(base - threat(lethal && hit > .9 ? o : null, counter) + bonus - counter * (lord ? .65 : .2),
            { type: 'attack', target: o.uid, slot });
        }
      }
    }
    return best;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { visibleBoard, planRoute };
  else globalThis.__botRoute = { visibleBoard, planRoute };
})();
