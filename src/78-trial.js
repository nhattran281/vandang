// Gợi ý của cảnh thử, chỉ lấy manh mối từ ô đang thấy.
Object.assign(HUD, {
  trialHint(P) {
    const S = P.S, t = S.trial;
    if (Play.busy(P) || S.phase !== 'ta' || !['cho','chon','menu'].includes(P.mode)) return null;
    if (t.cfg.towers) {
      if (S.towers[0].prog) return T('trial.hold');
      return T(t.open ? 'trial.opened' : Core.trialAction(P) === 'phai' ? 'trial.preview' : 'trial.closed');
    }
    if (S.turn < t.until) return T('trial.calm', { n: t.until - S.turn });
    if (t.until || !S.units.some(u => u.side === 'dich' && u.hp > 0)) return T('trial.cross');
    if (t.found) return T('trial.memory');
    return Core.trialAction(P) === 'soitich' ? T('trial.thread') : T('trial.cross');
  },
  trialMarks(c, P, d) {
    const S = P.S, t = S.trial, f = t.cfg;
    c.save();
    c.scale(d,d); c.lineWidth = 2;
    const [x,y] = screenOfTile(...f.post);
    if (f.towers) {
      const [a,b] = screenOfTile(...f.towers.at[0]);
      c.strokeStyle = '#ffdc74';
      c.beginPath(); c.ellipse(a,b,18,12,0,0,2*Math.PI); c.stroke();
      if (!t.open && Core.trialAction(P) === 'phai') {
        for (const group of [f.drain,f.flood]) for (const cell of group) {
          const [i,j] = screenOfTile(...cell);
          c.strokeStyle = group === f.drain ? '#ffe581' : '#84edff';
          c.beginPath();
          for (let k=-1;k<=1;k+=2) {
            const h = group === f.drain ? 4 : -4;
            c.moveTo(i-6,j+k*3-h); c.lineTo(i,j+k*3+h); c.lineTo(i+6,j+k*3-h);
          }
          c.stroke();
        }
      }
    } else if (!t.until && (!FOGV.vis || FOGV.vis[f.post[1]*S.w+f.post[0]])) {
      c.fillStyle = '#5a3322'; c.fillRect(x-3,y-26,6,26);
      c.strokeStyle = '#ff4545'; c.lineWidth = 3; c.beginPath();
      c.moveTo(x-5,y-18); c.bezierCurveTo(x+4,y-13,x+10,y-25,x+18,y-13+3*Math.sin(G.t*4)); c.stroke();
      c.strokeStyle = t.found ? '#ffe18a' : '#a5ecff'; c.lineWidth = 1.6;
      for (let i=0;i<2;i++) {
        const p = (G.t*.65+i*.5)%1;
        c.globalAlpha = 1-p; c.beginPath(); c.ellipse(x,y,6+20*p,4+11*p,0,0,2*Math.PI); c.stroke();
      }
    }
    c.restore(); c.save();
    c.font = '600 ' + 12*d + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    this.trialNames(c,S,d); c.restore();
  }
});

// Sổ tay riêng của bản thử, không dùng kho lưu chiến dịch.
function trialRecord(S) {
  const outcome = S.trial.until ? 'peace' : S.units.some(u => u.side === 'dich' && u.hp <= 0) ? 'fight' : 'pass';
  const key = 'vandang.demo.comb.' + outcome;
  S.trial.entry = outcome;
  try { localStorage.setItem(key, '1'); } catch (_) {}
}
function trialBook(S) {
  const dlg = document.createElement('dialog');
  dlg.className = 'campaign-dialog';
  dlg.style.cssText = 'box-sizing:border-box;width:min(90vw,420px);max-height:85vh;overflow:auto;background:#211718;border:1px solid #d6a25b;border-radius:12px;padding:22px;color:#fce8c3;font:16px/1.5 system-ui';
  function line(tag, id) {
    const el = document.createElement(tag);
    el.textContent = T('trial.' + id); dlg.append(el); return el;
  }
  line('strong','story').style.color = '#ffcc70'; line('p','lore');
  for (const id of ['peace','fight','pass']) {
    let seen = id === S.trial.entry;
    try { seen ||= localStorage.getItem('vandang.demo.comb.' + id) === '1'; } catch (_) {}
    if (seen) line('p',id);
  }
  const btn = line('button','close');
  btn.style.cssText = 'min-height:44px;width:100%;background:#efbe66;color:#211718;border:0;border-radius:6px;font:bold 16px system-ui';
  btn.onclick = () => dlg.close();
  dlg.onclose = () => dlg.remove();
  document.body.append(dlg); dlg.showModal();
}
