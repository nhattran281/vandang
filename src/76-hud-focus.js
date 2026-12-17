// Nút canvas giữ xử lý chạm cũ. Nút HTML trùng vị trí cho Tab, Enter và trình đọc màn hình.
HUD.syncKeys = function () {
  if (typeof document === 'undefined') return;
  const layer = document.getElementById('hud-keys');
  if (!layer) return;
  const d = R.dpr, active = document.activeElement, focused = layer.contains(active);
  const labels = this.btns.filter(b => b.act && b.label && b.w > 0 && b.h > 0);
  const signature = JSON.stringify([T('hud.actions'), d, labels]);
  if (signature === this.keySignature) return;
  this.keySignature = signature;
  layer.setAttribute('aria-label', T('hud.actions'));

  const keep = new Map(Array.from(layer.children, node => [node.dataset.act, node]));
  const sorted = [...labels].sort((a, b) => a.y - b.y || a.x - b.x);
  const seen = new Set();
  let index = 0;
  for (const b of sorted) {
    if (seen.has(b.act)) continue;
    seen.add(b.act);
    const node = keep.get(b.act) || document.createElement('button');
    if (!node.dataset.act) {
      node.type = 'button';
      node.dataset.act = b.act;
      node.addEventListener('click', () => { hudAction(node.dataset.act); HUD.draw(); });
    }
    keep.delete(b.act);
    node.setAttribute('aria-label', b.label);
    for (const attr of ['pressed', 'expanded']) {
      if (b[attr] === undefined) node.removeAttribute('aria-' + attr);
      else node.setAttribute('aria-' + attr, b[attr]);
    }
    Object.assign(node.style, {
      left: b.x / d + 'px', top: b.y / d + 'px', width: b.w / d + 'px', height: b.h / d + 'px',
      borderRadius: b.round ? '50%' : '2px',
    });
    if (layer.children[index] !== node) layer.insertBefore(node, layer.children[index] || null);
    index++;
  }
  for (const node of keep.values()) node.remove();
  if (focused && document.activeElement !== active) {
    (layer.contains(active) ? active : layer.firstElementChild)?.focus({ preventScroll: true });
  }
};


// Phản hồi ngón tay khi đang giữ nút, không đổi kích cỡ hay vị trí.
HUD.drawPress = function () {
  const c = this.ctx, b = this.pressAct && this.btns.find(o => o.act === this.pressAct);
  if (!c || !b) return;
  c.save(); c.fillStyle = '#fff2bc38';
  if (b.round) {
    c.beginPath(); c.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, Math.PI * 2); c.fill();
  } else c.fillRect(b.x, b.y, b.w, b.h);
  c.restore();
};
