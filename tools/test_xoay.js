// ===== Vân Đăng · Test xoay camera 360° (tuần 12) — không cần trình duyệt: node tools/test_xoay.js =====
// Xoay camera quanh bàn cờ (nút ↺ ↻ 90°, vặn hai ngón, Q / E): góc ngẩng tính lại theo góc xoay (camElevNeed, đệm theo bậc 3°). Kiểm tĩnh:
// ở mọi bậc 3° trong 360°, màn dọc và ngang, mọi ô của Ch.1–8 chạm được (tia tâm ô) — riêng Ch.5 (đầm) cho phép vài góc còn tối đa 4 ô
// bị che ở góc ngẩng tối đa 56°, nhưng góc mặc định (0°) phải sạch (các chương khác sạch cả 4 góc 90°); tính 120 góc ≤ 3 s; chuỗi nút + mã nối đủ.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const ROOT=path.dirname(__dirname),src=f=>fs.readFileSync(path.join(ROOT,'src',f),'utf8'),rd=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const board=src('35-board.js'),b0=board.slice(0,board.indexOf('function buildGridBoard'));
const X=vm.runInNewContext(['05-i18n.js','34-core.js','35-moc.js','35-status.js','35-suong.js','35-thap.js','35-trieu.js','36-combat.js','36-play.js','37-skills.js','37-items.js','38-ai.js','39-level.js','39-save.js'].map(src).join('\n')+'\nconst PI=Math.PI;\n'+b0+'\n({Core,Save,I18N,standY,pickLevels,tileWorld,worldTile,camElevNeed})',{});
const DATA={terrain:rd('data/terrain.json'),units:rd('data/units.json'),classes:rd('data/classes.json'),weapons:rd('data/weapons.json'),skills:rd('data/skills.json'),status:rd('data/status.json'),icons:rd('data/icons.json'),ai:rd('data/ai.json'),items:rd('data/items.json'),chapters:rd('data/chapters.json'),maps:{},i18n:{vi:rd('data/i18n/vi.json'),en:rd('data/i18n/en.json')}};
for(const f of fs.readdirSync(ROOT+'/data/maps'))if(f.endsWith('.json')){const m=rd('data/maps/'+f);DATA.maps[m.id]=m;}
X.I18N.load(DATA.i18n);X.I18N.setLang('vi');
const {Core,Save,standY,pickLevels,tileWorld,worldTile,camElevNeed}=X;
const hidden=(M,yaw,e)=>{const out=[],lv=pickLevels(M),dx=Math.cos(e)*Math.sin(yaw),dz=Math.cos(e)*Math.cos(yaw),dy=Math.sin(e);
 for(const q of M.tiles){const w=tileWorld(M,q.x,q.y),y0=standY(M,q.x,q.y);for(const y of lv){if(y<y0-1e-4)break;const k=(y-y0)/dy,p=worldTile(M,w.x+dx*k,w.z+dz*k);if(Core.inside(M,p.x,p.y)&&Math.abs(standY(M,p.x,p.y)-y)<1e-4){if(p.x!==q.x||p.y!==q.y)out.push([q.x,q.y]);break;}}}return out;};

let n=0;const t=(name,f)=>{f();n++;console.log('ok',name);};
const chs=Save.chapters(DATA),S={};
for(const [i,c] of chs.entries()){const C=Save.newCampaign(DATA,{mode:'casual',seed:8});C.chapter=i;C.record=[{kept:3,villages:0},{kept:3,villages:0}];S[c.id]=Save.startChapter(C,DATA).S;}
const VIEWS=[['doc',.22,50],['ngang',Math.PI/4,38]];
t('mọi chương: ô chạm được ở mọi bậc 3° (Ch.5 tối đa 4 ô ở vài góc), góc mặc định sạch (Ch.5: chỉ 0°), ngẩng ≤ 56°',()=>{
  for(const id in S)for(const [name,base,e0] of VIEWS){let worst=0;
    for(let k=0;k<120;k++){const yaw=base+k*Math.PI/60,e=camElevNeed(S[id],yaw,e0*Math.PI/180),h=hidden(S[id],yaw,e);assert.ok(e<=56*Math.PI/180+1e-9,id+' '+name+' ngẩng quá 56°');worst=Math.max(worst,h.length);
      if(id==='ch5'?k===0:k%30===0)assert.strictEqual(h.length,0,`${id} ${name} góc ${k*3}° còn ${h.length} ô che`);}
    assert.ok(worst<=(id==='ch5'?4:0),`${id} ${name}: tối đa ${worst} ô che`);}
});
t('tính góc ngẩng cho 120 bậc ≤ 3 s mỗi map (không giật khi vặn tay)',()=>{for(const id of ['ch3','ch5','ch8']){const t0=Date.now();for(let k=0;k<120;k++)camElevNeed(S[id],.22+k*Math.PI/60,50*Math.PI/180);assert.ok(Date.now()-t0<3000,id);}});
t('nối mã: nút xoay_trai / xoay_phai / xoay_goc ở HUD + hudAction, phím Q / E / 0, vặn hai ngón, chạm thân quân, khóa i18n',()=>{
  const hud=src('72-hud.js')+src('75-hud-gon.js'),main=src('90-main.js');
  for(const a of ['xoay_trai','xoay_phai','xoay_goc'])assert.ok(hud.includes("'"+a+"'")&&main.includes("'"+a+"'"),a);
  assert.ok(/e\.key === 'q'/.test(main)&&/e\.key === 'e'/.test(main),'phím Q / E');assert.ok(main.includes('CAM.twist = true'),'vặn hai ngón');
  assert.ok(main.includes('tapTile(pickAt(e.clientX, e.clientY))')&&main.includes('function pickUnit'),'chạm thân quân');
  for(const L of ['vi','en'])assert.ok(DATA.i18n[L]['btn.camReset'],L+' btn.camReset');
});
console.log(`\n${n} bài kiểm thử xoay camera đều qua.`);
