// ===== Vân Đăng · Thao tác màn Nghỉ chân (GDD 9.3, tuần 10 mục 4) =====
// Luồng: Kết quả → Chương sau (tải lại trang) → Nghỉ chân (G.rest, cảnh 3D của lần nghỉ — 59-nghi, tuần 11) → Lên đường → Màn chương (tải lại).
// Mọi thay đổi đi qua hàm logic của Save (39-save) và lưu chương ngay, nên đóng game giữa chừng vẫn Tiếp tục đúng chỗ. G.rest = { id, view, page, ... }.
function restEnter() {
  const r = Save.restOf(G.campaign, DATA); if (!r) return false;
  G.intro = null; G.sel = null; G.rest = { id: r.id, view: 'main', page: 0 }; if (G.play) G.play.banner = null;
  const here = new Set(Save.restParty(G.campaign, r).filter(p => !p.dead && !p.away).map(p => p.tpl));
  const mute = new Set(((DATA.cutscenes[r.cutscene] || {}).steps || []).map(s => s.who).filter(w => w && w !== 'dan_lang' && !here.has(w)));
  cutStart(r.cutscene, { onEnd: () => {}, mute });   // cảnh mở mỗi lần nghỉ chân (Bỏ qua được)
  return true;
}
function restSave(C) { G.campaign = C; const w = G.store.saveChapter(C); if (!w.ok) toast(T('save.err.write')); return w.ok; }
const restErr = code => toast(T('nghi.err.' + (['money', 'type', 'full', 'last', 'worn', 'limit'].includes(code) ? code : 'other')));
function restGo(view, more) { G.rest = Object.assign({ id: G.rest.id, view, page: 0, tab: G.rest.tab, who: G.rest.who }, more); return true; }
function restAction(act) {
  const Q = G.rest, C = G.campaign, r = Save.restById(Q.id, DATA), i = act.indexOf(':'), cmd = i < 0 ? act : act.slice(0, i), arg = i < 0 ? '' : act.slice(i + 1);
  const done = (res, view, more) => { if (!res.ok) { restErr(res.code); return false; } restSave(res.C); return view ? restGo(view, more) : true; };
  switch (cmd) {
    case 'nghi_di': { if (!restSave(Save.leaveRest(C))) { G.campaign = C; return false; } relaunch(true); return true; }
    case 'nghi_back': return restGo({ card: 'lore', buyto: 'shop', member: 'bag', dialog: 'talks' }[Q.view] || 'main');
    case 'nghi_prev': Q.page--; return true;
    case 'nghi_next': Q.page++; return true;
    case 'nghi_talk': return restGo('talks');
    case 'nghi_t': { const h = Save.hearTalk(C, arg, DATA); return done(h, 'dialog', h.ok ? { talk: { lines: h.talk.lines, key: h.talk.key, i: 0 } } : null); }
    case 'nghi_tiep': if (Q.view !== 'dialog') return false; if (++Q.talk.i >= Q.talk.lines.length) return restGo('talks'); return true;
    case 'nghi_xong': return restGo('talks');
    case 'nghi_lore': return restGo('lore');
    case 'nghi_c': return bookOpen(arg);
    case 'st_truoc': case 'st_sau': return Q.view === 'card' ? bookStep(cmd === 'st_sau' ? 1 : -1) : false;
    case 'nghi_team': return restGo('team');
    case 'nghi_bag': return restGo('bag');
    case 'nghi_m': return restGo('member', { who: arg });
    case 'nghi_st': { const id = arg.slice(arg.indexOf(':') + 1); return done(Save.stash(C, Q.who, id, DATA)); }
    case 'nghi_gv': return done(Save.give(C, Q.who, arg, DATA));
    case 'nghi_shop': return r.shop ? restGo('shop', { tab: 'buy' }) : false;
    case 'nghi_tab': return restGo('shop', { tab: Q.tab === 'sell' ? 'buy' : 'sell' });
    case 'nghi_b': return restGo('buyto', { item: arg });
    case 'nghi_to': { const res = Save.buy(C, r.shop, Q.item, DATA, arg); if (res.ok) toast(T('nghi.shop.bought', { name: Txt.item(Q.item) })); return done(res, 'shop', { tab: 'buy' }); }
    case 'nghi_s': {   // bán: chạm 2 lần (không hoàn tác được)
      if (Q.armed !== arg) { Q.armed = arg; return true; }
      const [from, id] = arg.split(':'), res = Save.sell(C, id, DATA, from); Q.armed = null;
      if (res.ok) toast(T('nghi.shop.sold', { gain: res.gain })); return done(res);
    }
  }
  return false;
}
