// Mở từ menu trong trận. Hộp thoại nằm trên HUD để cuộn được ở màn ngang thấp.
function showSkillTree(P) {
  const units = P.S.units.filter(u => u.side === 'ta' && u.hp > 0 && Core.skillTree(u, DATA).length);
  if (!units.length || document.getElementById('skill-tree')) return;
  const el = (tag, text) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    return node;
  };
  const dialog = el('dialog');
  dialog.id = 'skill-tree';
  const head = el('header');
  const title = el('h2', T('tree.title'));
  title.id = 'skill-tree-title';
  dialog.setAttribute('aria-labelledby', title.id);
  const close = el('button', T('btn.close'));
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  head.append(title, close);
  const choice = el('label', T('tree.character'));
  const select = el('select');
  for (const u of units) {
    const opt = el('option', T('info.unit', { name: Txt.unit(u), cls: Txt.cls(u.cls), lv: u.lv }));
    opt.value = u.uid;
    select.append(opt);
  }
  const selected = G.sel && Core.unitAt(P.S, G.sel.x, G.sel.y);
  if (selected && units.includes(selected)) select.value = selected.uid;
  choice.append(select);
  const detail = el('section');
  const render = () => {
    const u = units.find(unit => String(unit.uid) === select.value);
    const tree = Core.skillTree(u, DATA);
    const list = el('ul');
    const branch = (parent, container) => {
      for (const node of tree.filter(item => item.after === parent)) {
        const li = el('li');
        const card = el('article');
        const learned = u.skills.includes(node.id);
        card.classList.toggle('learned', learned);
        const icon = el('canvas');
        const scale = Math.min(window.devicePixelRatio || 1, 3);
        icon.width = icon.height = Math.round(44 * scale);
        icon.setAttribute('aria-hidden', 'true');
        const ctx = icon.getContext('2d');
        if (ctx) Icons.skillBadge(ctx, node.id, 0, 0, icon.width, !learned);
        const name = el('strong', Txt.skill(node.id));
        const requirements = [];
        if (node.lv) requirements.push(T('tree.level', { lv: node.lv }));
        if (node.class) requirements.push(T('tree.class', { name: Txt.cls(node.class) }));
        if (node.path) requirements.push(T('tree.path', { name: T('path.' + node.path) }));
        if (node.after) requirements.push(T('tree.after', { skill: Txt.skill(node.after) }));
        const status = el('small', learned ? T('tree.learned') + ' · ' + requirements.join(' · ') : requirements.join(' · '));
        const skill = DATA.skills.skills[node.id];
        const cost = T('skill.cost', { n: skill.cost, res: Txt.res(skill.resource) });
        card.append(icon, name, status, el('p', Txt.skillDesc(node.id)), el('small', cost));
        li.append(card);
        const children = el('ul');
        branch(node.id, children);
        if (children.childElementCount) li.append(children);
        container.append(li);
      }
    };
    branch(undefined, list);
    detail.replaceChildren();
    if (!u.skillProgress) detail.append(el('p', T('tree.legacy')));
    if (P.S.rules?.noSkills) detail.append(el('p', T('tree.blocked')));
    detail.append(list);
  };
  select.addEventListener('change', render);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.append(head, choice, detail);
  document.body.append(dialog);
  render();
  dialog.showModal();
}
