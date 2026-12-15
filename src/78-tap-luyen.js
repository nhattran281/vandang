// Bài tập độc lập dùng Core và Play, không dùng G.store hay bản lưu chiến dịch.
function campaignDialog(id, title) {
  if (document.querySelector('.campaign-dialog[open]')) return null;
  const el = (name, text) => {
    const node = document.createElement(name);
    if (text != null) node.textContent = text;
    return node;
  };
  const dialog = el('dialog');
  dialog.id = id; dialog.className = 'campaign-dialog';
  dialog.setAttribute('aria-labelledby', id + '-title');
  const header = el('header'), heading = el('h2', title), close = el('button', T('btn.close'));
  heading.id = id + '-title'; close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  header.append(heading, close); dialog.append(header);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  return { el, dialog };
}

function showTraining() {
  const panel = campaignDialog('training', T('training.title'));
  if (!panel) return false;
  const { el, dialog } = panel;
  const guide = el('p'), grid = el('div'), bar = el('div'), feedback = el('p');
  guide.setAttribute('aria-live', 'polite'); feedback.setAttribute('role', 'status');
  grid.className = 'training-grid'; bar.className = 'campaign-actions';
  dialog.append(guide, grid, bar, feedback);

  const { map, boat } = DATA.tap_luyen;
  let P, step;
  const reset = () => {
    const S = Core.loadMap(map, DATA);
    S.goal = Core.normalizeGoal({ type: 'reach', units: ['dang', 'linh'], tiles: boat }, []);
    S.rules = { noSkills: true };
    const guard = S.units.find(u => u.side === 'dich');
    guard.ai = { type: 'giu_vi_tri' };
    P = Play.create(S, DATA, 42); P.banner = null; P.holdTurn = true;
    step = 0; render();
  };
  const settle = () => {
    for (let i = 0; i < 180 && (P.anim || P.banner || P.battle || P.levelUp || P.S.phase !== 'ta') && !P.over; i++) Play.update(P, .1);
  };
  const at = id => { const u = P.S.units.find(unit => unit.tpl === id); return [u.x, u.y]; };
  const stages = [
    { tile: () => at('dang'), do: (x, y) => Play.tap(P, x, y) === 'chon' },
    { tile: () => [2, 1], do: (x, y) => Play.tap(P, x, y) === 'di' },
    { action: 'btn.attack', do: () => Play.attack(P) },
    { tile: () => at('vien_kiem'), do: (x, y) => Play.tap(P, x, y) === 'dubao' },
    { action: 'btn.back', do: () => Play.back(P) },
    { action: 'btn.wait', do: () => Play.wait(P) },
    { tile: () => at('linh'), do: (x, y) => Play.tap(P, x, y) === 'chon' },
    { tile: () => boat[1], do: (x, y) => Play.tap(P, x, y) === 'di' },
    { action: 'btn.wait', do: () => Play.wait(P) },
    { action: 'btn.endTurn', do: () => Play.endTurn(P) },
    { tile: () => at('dang'), do: (x, y) => Play.tap(P, x, y) === 'chon' },
    { tile: () => boat[0], do: (x, y) => Play.tap(P, x, y) === 'di' },
    { action: 'btn.wait', do: () => Play.wait(P) },
    { action: 'btn.endTurn', do: () => Play.endTurn(P) },
  ];
  const advance = (stage, x, y) => {
    if (!stage.do(x, y)) { feedback.textContent = T('training.try'); return; }
    settle();
    Play.checkWin(P);
    step++;
    render();
  };
  function render() {
    const stage = stages[step], target = !P.over && stage?.tile?.();
    guide.textContent = T(P.over ? (P.over.win ? 'training.done' : 'training.retry') : 'training.step.' + step);
    feedback.textContent = '';
    grid.replaceChildren(); bar.replaceChildren();
    grid.style.setProperty('--columns', P.S.w);
    for (let y = 0; y < P.S.h; y++) for (let x = 0; x < P.S.w; x++) {
      const u = Core.unitAt(P.S, x, y), dock = boat.some(([bx, by]) => x === bx && y === by);
      const water = Core.tile(P.S, x, y).c === '~', move = P.mode === 'chon' && Core.canStopAt(P.R, x, y);
      const name = u ? Txt.unit(u) : dock ? T('training.boat') : water ? T('training.water') : T('training.land');
      const button = el('button', u || dock ? name : water ? '≈' : '·');
      button.type = 'button'; button.setAttribute('aria-label', name);
      if (u) button.classList.add(u.side === 'ta' ? 'friend' : 'guard');
      if (water) button.classList.add('water');
      if (dock) button.classList.add('dock');
      if (move) button.classList.add('move');
      const expected = target && target[0] === x && target[1] === y;
      if (expected) button.classList.add('guided');
      button.addEventListener('click', () => {
        if (expected) advance(stage, x, y);
        else feedback.textContent = T('training.try');
      });
      grid.append(button);
    }
    if (P.fc) {
      const a = P.fc.attacker, d = P.fc.defender;
      bar.append(el('p', T('training.forecast', { hit: a.hit, dmg: a.dmg, counter: d.canCounter ? d.dmg : 0 })));
    }
    const key = P.over ? 'training.again' : stage?.action;
    if (key) {
      const button = el('button', T(key)); button.type = 'button'; button.className = 'campaign-primary';
      button.addEventListener('click', () => P.over ? reset() : advance(stage)); bar.append(button);
    }
    if (dialog.open) (grid.querySelector('.guided') || bar.querySelector('button'))?.focus({ preventScroll: true });
  }
  reset(); dialog.showModal(); grid.querySelector('.guided')?.focus({ preventScroll: true });
  return true;
}
