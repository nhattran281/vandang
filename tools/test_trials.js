const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const {data} = require('./sim_lib').loadGame();
const root = path.join(__dirname,'../src');
const files = fs.readdirSync(root).filter(f => /^(05-i18n|3[4-9]-.+)\.js$/.test(f)).sort();
const {Core, Play} = vm.runInNewContext(files.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+'\n;({Core,Play})');
function scene(id, speed) {
  const m = data.maps[id], S = Core.loadMap(m,data);
  assert.equal(Core.fieldTrial(S,'other',data),false);
  assert.equal(S.trial,undefined);
  Core.fieldTrial(S,m.trial.id,data);
  const P = Play.create(S,data,42);
  Play.setSpeed(P,speed); P.banner = null;
  function settle() {
    for(let i=0;i<1200 && !P.over && Play.busy(P);i++) Play.advance(P,.05);
    assert.ok(P.over || !Play.busy(P));
  }
  function move(u,x=u.x,y=u.y) {
    Play.tap(P,u.x,u.y); Play.tap(P,x,y); settle();
    assert.equal(P.mode,'menu'); assert.equal(u.x,x); assert.equal(u.y,y);
  }
  return {S,P,move,settle};
}
for (const speed of [1,2,4,0]) {
  {
    const {S,P,move,settle} = scene('ben_do',speed);
    const [a,b,c] = S.units;
    Core.traceLight(S,0,0,2); assert.ok(!S.trial.found);
    move(a); const oil = a.res.dau_den;
    assert.ok(!Play.useTrial(P,'tralai'));
    assert.ok(Play.useTrial(P,'soitich')); settle();
    assert.equal(a.res.dau_den,oil-1); assert.ok(S.trial.found);
    move(b); assert.ok(Play.useTrial(P,'tralai')); settle();
    assert.equal(S.turn,2); assert.equal(c.x,0);
    move(b,4,4); Play.wait(P); move(a,4,5); Play.wait(P); settle();
    assert.ok(P.over.win);
  }
  {
    const {S,P,move,settle} = scene('dam_ho',speed);
    const [a,b,c] = S.units;
    move(a); assert.equal(Core.trialAction(P),'phai');
    assert.equal(Core.tile(S,6,10).c,'W');
    assert.ok(!Core.canStopAt(Core.reachable(S,b,data),6,7));
    assert.ok(Play.useTrial(P,'phai')); settle();
    assert.equal(Core.tile(S,6,10).c,'.'); assert.equal(Core.tile(S,8,9).c,'W');
    assert.notEqual(c.y,9); assert.ok(c.statuses.some(s=>s.id==='uot'));
    move(b,6,7); assert.ok(Play.light(P)); settle();
    assert.ok(P.over.win); assert.equal(S.turn,2);
  }
}
console.log('OK · Bến đò và Đầm Hồ Tinh, bốn tốc độ');
// Chờ thêm thay vì qua cầu, Ma Da về đúng đầu lượt 3.
{
  const {S,P,move,settle} = scene('ben_do',0);
  const [a,b,c] = S.units;
  move(a); Play.useTrial(P,'soitich'); settle();
  move(b); Play.useTrial(P,'tralai'); settle();
  assert.equal(S.turn,2); assert.equal(c.x,0);
  Play.endTurn(P); settle();
  assert.equal(S.turn,3); assert.equal(c.x,5); assert.equal(c.y,8);
}
{
  const {S,P,move,settle} = scene('dam_ho',1);
  const [a,b] = S.units;
  move(a); Play.wait(P); Play.endTurn(P); settle();
  assert.equal(Core.tile(S,6,10).c,'W');
  move(a); assert.ok(Play.useTrial(P,'phai'));
  assert.equal(Play.useTrial(P,'phai'),false);
  assert.ok(Core.canStopAt(Core.reachable(S,b,data),6,7));
}
console.log('OK · thời hạn kỷ vật và mở phai muộn');
