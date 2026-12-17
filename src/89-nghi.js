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
// Các chuyện của đúng người được chạm. Đăng có thể có nhiều lựa chọn.
function restTalks(who) {
  return Save.talkList(G.campaign, DATA).filter(t => t.ok && t.who.includes(who));
}
function restTap(x, y) {
  if (G.cs || G.promo) return false;
  if (G.rest.view === 'dialog') return hudAction('nghi_tiep');
  if (G.rest.view !== 'main') return false;
  const at = pickUnit(x, y, 2.54);
  const u = at && Core.unitAt(G.map, at.x, at.y);
  return !!(u && hudAction('nghi_npc:' + u.tpl));
}
function restAction(act) {
  const Q = G.rest, C = G.campaign, r = Save.restById(Q.id, DATA), i = act.indexOf(':'), cmd = i < 0 ? act : act.slice(0, i), arg = i < 0 ? '' : act.slice(i + 1);
  const done = (res, view, more) => { if (!res.ok) { restErr(res.code); return false; } restSave(res.C); return view ? restGo(view, more) : true; };
  switch (cmd) {
    case 'nghi_di': { if (!restSave(Save.leaveRest(C))) { G.campaign = C; return false; } relaunch(true); return true; }
    case 'nghi_back': return restGo({ card: 'lore', buyto: 'shop', member: 'bag', dialog: 'main' }[Q.view] || 'main');
    case 'nghi_prev': Q.page--; return true;
    case 'nghi_next': Q.page++; return true;
    case 'nghi_npc': {
      if (Q.view !== 'main' || !G.map.units.some(u => u.tpl === arg && u.hp > 0)) return false;
      const talks = restTalks(arg);
      if (!talks.length) return false;
      if (talks.length === 1) return restAction('nghi_t:' + talks[0].id);
      return restGo('talks', { talkWho: arg });
    }
    case 'nghi_t': { const h = Save.hearTalk(C, arg, DATA); return done(h, 'dialog', h.ok ? { talk: { lines: h.talk.lines, key: h.talk.key, i: 0 } } : null); }
    case 'nghi_tiep': if (Q.view !== 'dialog') return false; if (++Q.talk.i >= Q.talk.lines.length) return restGo('main'); return true;
    case 'nghi_xong': return restGo('main');
    case 'nghi_lore': return restGo('lore');
    case 'nghi_c': return bookOpen(arg);
    case 'st_truoc': case 'st_sau': return Q.view === 'card' ? bookStep(cmd === 'st_sau' ? 1 : -1) : false;
    case 'nghi_team': return restGo('team');
    case 'nghi_bag': return restGo('bag');
    case 'nghi_m':
      return Save.restParty(C, r).some(p => p.tpl === arg && !p.dead && !p.away)
        ? restGo('member', { who: arg, area: 'bag' }) : false;
    case 'nghi_area':
      if (Q.view !== 'member' || !['bag', 'convoy'].includes(arg)) return false;
      Q.area = arg; Q.page = 0; Q.slot = null;
      return true;
    case 'nghi_slot':
      if (Q.view !== 'member') return false;
      Q.slot = arg;
      return true;
    case 'nghi_st': case 'nghi_gv': {
      if (Q.view !== 'member') return false;
      const [id, index] = arg.split(':');
      const ok = done(cmd === 'nghi_st' ? Save.stash(C, Q.who, id, DATA, index == null ? undefined : Number(index)) : Save.give(C, Q.who, id, DATA));
      if (ok) Q.slot = null;
      return ok;
    }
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
