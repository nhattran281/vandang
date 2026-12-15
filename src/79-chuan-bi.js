// Dùng mẫu 3D của Sổ tay để làm chân dung tĩnh, đọc ảnh một lần mỗi nhân vật.
const prepPortraits = new Map();
function prepPortrait(tpl) {
  if (prepPortraits.has(tpl)) return prepPortraits.get(tpl);
  if (CHANDUNG.tpl !== tpl) portraitBuild(tpl);
  const P = CHANDUNG, r = R.renderer, n = 128;
  const target = new THREE.WebGLRenderTarget(n, n);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60);
  const half = Math.max(.35, Math.min(P.h * .36, P.r * .92)), center = P.h * .24;
  camera.left = -half; camera.right = half; camera.top = half; camera.bottom = -half;
  camera.position.set(4, center + 2, 20); camera.lookAt(0, center, 0); camera.updateProjectionMatrix();
  const prev = r.getRenderTarget(), clear = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha();
  const spin = P.spin.rotation.y, pixels = new Uint8Array(n * n * 4);
  try {
    P.spin.rotation.y = -.22;
    r.setRenderTarget(target); r.setClearColor(0x21171a, 1);
    r.clear(true, true, true); r.render(P.scene, camera);
    r.readRenderTargetPixels(target, 0, 0, n, n, pixels);
  } finally {
    P.spin.rotation.y = spin; r.setRenderTarget(prev); r.setClearColor(clear, alpha);
    target.dispose();
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d'), frame = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) frame.data.set(pixels.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4);
  ctx.putImageData(frame, 0, 0);
  const src = canvas.toDataURL();
  prepPortraits.set(tpl, src);
  return src;
}

function showPreparation() {
  const panel = campaignDialog('preparation', T('prep.title'));
  if (!panel) return false;
  const { el, dialog } = panel;
  const units = G.map.units.filter(u => u.side === 'ta' && u.hp > 0 && !u.dead);
  const select = el('select'), label = el('label', T('tree.character')), content = el('section'), note = el('p');
  note.setAttribute('role', 'status');
  for (const u of units) {
    const option = el('option', Txt.unit(u)); option.value = u.uid; select.append(option);
  }
  label.append(select);
  dialog.append(label, content, note);
  const act = (text, fn) => {
    const button = el('button', text); button.type = 'button';
    button.addEventListener('click', fn);
    return button;
  };
  const save = C => {
    if (!G.store.saveChapter(C).ok) { note.textContent = T('save.err.write'); return false; }
    G.campaign = C;
    return true;
  };
  function render() {
    content.replaceChildren();
    const u = units.find(q => String(q.uid) === select.value);
    if (!u) return;
    const head = el('div'); head.className = 'prep-profile';
    const portrait = el('img');
    portrait.alt = Txt.unit(u); portrait.src = prepPortrait(u.tpl);
    const summary = el('div');
    summary.append(el('h3', T('info.unit', { name: Txt.unit(u), cls: Txt.cls(u.cls), lv: u.lv })));
    const title = Txt.title(u);
    if (title) summary.append(el('p', title));
    head.append(portrait, summary);
    content.append(head, el('h3', T('prep.weapons')));
    const weapons = el('div'); weapons.className = 'campaign-actions';
    (u.inventory || []).forEach((weapon, slot) => {
      const name = Txt.weapon(weapon), equipped = weapon === u.weapon;
      const uses = weapon.maxUses ? ' · ' + weapon.uses + '/' + weapon.maxUses : '';
      const button = act((equipped ? T('prep.equipped', { name }) : name) + uses, () => {
        const r = Save.prepareWeapon(G.campaign, u, slot);
        if (r && save(r.C)) {
          Save.applyMember(u, r.member, DATA);
          note.textContent = T('prep.equipped', { name });
          render();
        }
      });
      button.disabled = equipped || !Core.usable(u, weapon); weapons.append(button);
    });
    content.append(weapons);
    const supply = el('div'); supply.className = 'campaign-actions';
    const convoy = el('div'); convoy.className = 'campaign-actions';
    const transfer = (id, intoBag) => {
      const C = Save.prepareMember(G.campaign, u);
      const result = intoBag ? Save.give(C, u.tpl, id, DATA) : Save.stash(C, u.tpl, id, DATA);
      if (!result.ok) { note.textContent = T('prep.transferError'); return; }
      if (!save(result.C)) return;
      Save.applyMember(u, result.C.party.find(m => m.tpl === u.tpl), DATA);
      note.textContent = T(intoBag ? 'prep.taken' : 'prep.stored', { name: Txt.item(id) });
      render();
    };
    for (const id of new Set(u.items || [])) {
      supply.append(act(T('prep.store', { name: Txt.item(id) }), () => transfer(id, false)));
    }
    for (const id of new Set(G.campaign.convoy.filter(id => Core.isItem(id, DATA)))) {
      const button = act(T('prep.take', { name: Txt.item(id) }), () => transfer(id, true));
      button.disabled = (u.items || []).length >= Core.bagMax(DATA);
      convoy.append(button);
    }
    content.append(el('h3', T('prep.items')), supply.childElementCount ? supply : el('p', T('prep.empty')),
      el('h3', T('prep.convoy')), convoy.childElementCount ? convoy : el('p', T('prep.empty')));
    const skills = el('div'); skills.className = 'prep-skills';
    const tree = Core.skillTree(u, DATA), pathFits = n => !n.path || n.path === u.skillPath;
    const nodes = [...new Set([...(u.skills || []), ...tree.filter(n => pathFits(n)).map(n => n.id)])];
    for (const id of nodes) {
      const learned = u.skills.includes(id), node = tree.find(n => n.id === id), card = el('div');
      const icon = el('canvas'); icon.width = icon.height = 68; icon.setAttribute('aria-hidden', 'true');
      Icons.skillBadge(icon.getContext('2d'), id, 0, 0, 68, !learned);
      const rule = learned ? T('tree.learned') : node.lv ? T('tree.level', { lv: node.lv }) : T('tree.class', { name: Txt.cls(node.class) });
      const text = el('span'); text.append(el('strong', Txt.skill(id)), el('small', rule));
      card.append(icon, text); skills.append(card);
    }
    content.append(el('h3', T('tree.title')), nodes.length ? skills : el('p', T('prep.empty')));
    const paths = DATA.units.templates[u.tpl].skillPaths;
    if (!u.skillProgress || !paths) return;
    content.append(el('h3', T('prep.pathTitle')));
    if (u.skillPath) {
      content.append(el('p', T('prep.pathChosen', { path: T('path.' + u.skillPath) })));
      return;
    }
    const options = el('div'); options.className = 'prep-paths';
    for (const path of paths) {
      const node = tree.find(n => n.path === path), option = el('article');
      const button = act(T('prep.choose', { path: T('path.' + path) }), () => {
        if (button.dataset.confirm !== '1') {
          for (const other of options.querySelectorAll('button')) {
            other.dataset.confirm = '';
            other.textContent = other.dataset.label;
          }
          button.dataset.confirm = '1'; button.textContent = T('prep.confirm');
          note.textContent = T('prep.permanent'); return;
        }
        const result = Save.chooseDangPath(G.campaign, u, path, DATA);
        if (result && save(result)) {
          u.skillPath = result.dangPath; Core.syncSkillTree(u, DATA); G.play.ver++;
          note.textContent = T('prep.pathChosen', { path: T('path.' + path) });
          render();
        }
      });
      button.dataset.label = button.textContent;
      button.disabled = Core.effLevel(u) < node.lv;
      option.append(el('strong', T('path.' + path)), el('p', T('path.' + path + '.desc')),
        el('small', Txt.skill(node.id) + ' · ' + T('tree.level', { lv: node.lv })), button);
      options.append(option);
    }
    content.append(options);
  }
  select.addEventListener('change', () => { note.textContent = ''; render(); });
  render(); dialog.showModal();
  return true;
}
