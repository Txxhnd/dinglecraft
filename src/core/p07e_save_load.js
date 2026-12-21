/* ----- save / load (format v1, see header) ----- */
const WORLD={name:'world'};
/* When the artifact storage API is absent (file:// / plain hosting), back it with localStorage */
if(typeof window!=='undefined'&&!window.storage){
  try{
    const LS=window.localStorage;
    if(LS){
      window.storage={
        async get(k){const v=LS.getItem('vx_'+k);return v==null?null:{key:k,value:v};},
        async set(k,v){LS.setItem('vx_'+k,v);return {key:k,value:v};},
        async delete(k){LS.removeItem('vx_'+k);return {key:k,deleted:true};},
        async list(pf){const keys=[];for(let i=0;i<LS.length;i++){const kk=LS.key(i);
          if(kk&&kk.indexOf('vx_'+(pf||''))===0)keys.push(kk.slice(3));}return {keys};}
      };
    }
  }catch(e){}
}
function storageOK(){return typeof window!=='undefined'&&window.storage&&typeof window.storage.set==='function';}
const SAVE_META_PF='vxwm:',SAVE_BAK_PF='vxwb:',STORAGE_BUDGET=5*1024*1024;
let _saveInFlight=false,_lastSaveAt=0,_saveWarnLv=0,_lastDeleted=null;
/* fast arithmetic rounding (avoids thousands of .toFixed string allocations during snapshot) */
function _r1(v){return Math.round(v*10)/10;}
function _r2(v){return Math.round(v*100)/100;}
function _r3(v){return Math.round(v*1000)/1000;}
function _r4(v){return Math.round(v*10000)/10000;}
function _r6(v){return Math.round(v*1e6)/1e6;}
function _saveCsum(s){
  let h=0x811c9dc5;
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}
  return (h>>>0).toString(16).padStart(8,'0');
}
function _isQuotaErr(e){return !!e&&(e.name==='QuotaExceededError'||e.code===22||e.code===1014||/quota/i.test(e.message||''));}
function fmtBytes(n){return n>=1048576?(n/1048576).toFixed(2)+' MB':Math.max(1,Math.round(n/1024))+' KB';}
function storageUsage(){
  try{
    if(typeof window==='undefined'||!window.localStorage)return null;
    const LS=window.localStorage;let total=0,worlds=0,backups=0;
    for(let i=0;i<LS.length;i++){
      const k=LS.key(i);if(!k||k.indexOf('vx_')!==0)continue;
      const v=LS.getItem(k),sz=(k.length+(v?v.length:0))*2;
      total+=sz;
      if(k.indexOf('vx_vxwb:')===0)backups+=sz;
      else if(k.indexOf('vx_vxw:')===0)worlds+=sz;
    }
    const budget=STORAGE_BUDGET*2;
    return {bytes:total,worlds,backups,budget,pct:Math.min(100,Math.round(total/budget*100))};
  }catch(e){return null;}
}
function maxBackupsFor(len){return len>2.5e6?1:(len>1.5e6?2:3);}
async function getSaveMeta(name){
  if(!storageOK())return null;
  try{const r=await window.storage.get(SAVE_META_PF+name);return r&&r.value?JSON.parse(r.value):null;}catch(e){return null;}
}
async function setSaveMeta(name,meta){
  if(!storageOK())return;
  try{await window.storage.set(SAVE_META_PF+name,JSON.stringify(meta));}catch(e){}
}
function _isNum(v){return typeof v==='number'&&Number.isFinite(v);}
function validateSave(d,raw,expectCsum){
  const warnings=[],errors=[];let csumMismatch=false;
  if(raw!=null&&expectCsum){
    if(_saveCsum(raw)!==expectCsum){csumMismatch=true;errors.push('Checksum mismatch (file may be modified or corrupted)');}
  }
  if(!d||typeof d!=='object'){errors.push('Save data is not an object');return {ok:false,fatal:true,csumMismatch,warnings,errors};}
  if(d.f==null){errors.push('Missing save format version');return {ok:false,fatal:true,csumMismatch,warnings,errors};}
  if(!d.player||typeof d.player!=='object'){errors.push('Missing player data');return {ok:false,fatal:true,csumMismatch,warnings,errors};}
  const pl=d.player;
  if(!_isNum(pl.x)||!_isNum(pl.y)||!_isNum(pl.z))errors.push('Invalid player coordinates');
  if(pl.hp!=null&&!_isNum(pl.hp))warnings.push('Invalid player HP');
  if(pl.hunger!=null&&!_isNum(pl.hunger))warnings.push('Invalid player hunger');
  if(pl.inv!=null&&!Array.isArray(pl.inv))warnings.push('Inventory array malformed');
  if(pl.armor!=null&&!Array.isArray(pl.armor))warnings.push('Armor array malformed');
  if(d.edits!=null&&(typeof d.edits!=='object'||Array.isArray(d.edits)))warnings.push('Chunk edits map malformed');
  if(d.ents!=null&&!Array.isArray(d.ents))warnings.push('Entities list malformed');
  if(d.seed!=null&&!_isNum(d.seed))warnings.push('Seed is not numeric');
  if(d.f>SAVE_FORMAT)warnings.push('Save is from a newer format version');
  return {ok:errors.length===0,fatal:false,csumMismatch,warnings,errors};
}
function repairSave(src){
  const fixes=[],d=JSON.parse(JSON.stringify(src));
  if(d.f==null){d.f=SAVE_FORMAT;fixes.push('Restored format version');}
  if(!_isNum(d.seed)){d.seed=1337;fixes.push('Reset invalid seed');}
  if(!_isNum(d.time))d.time=0.3;
  const pl=d.player&&typeof d.player==='object'?d.player:(d.player={});
  const sx=Array.isArray(pl.spawn)&&_isNum(pl.spawn[0])?pl.spawn[0]:0.5;
  const sy=Array.isArray(pl.spawn)&&_isNum(pl.spawn[1])?pl.spawn[1]:40;
  const sz=Array.isArray(pl.spawn)&&_isNum(pl.spawn[2])?pl.spawn[2]:0.5;
  if(!_isNum(pl.x)||!_isNum(pl.y)||!_isNum(pl.z)){
    pl.x=sx;pl.y=sy;pl.z=sz;fixes.push('Reset invalid player position to spawn');
  }
  if(!_isNum(pl.hp)||pl.hp<=0){pl.hp=20;fixes.push('Restored player HP');}
  if(!_isNum(pl.hunger)){pl.hunger=20;fixes.push('Restored player hunger');}
  if(!Array.isArray(pl.spawn)||pl.spawn.length!==3||!pl.spawn.every(_isNum)){pl.spawn=[pl.x,pl.y,pl.z];fixes.push('Rebuilt spawn point');}
  if(!Array.isArray(pl.inv)){pl.inv=[];fixes.push('Reset corrupted inventory');}
  if(!Array.isArray(pl.armor)){pl.armor=[0,0,0,0];fixes.push('Reset corrupted armor');}
  if(!d.edits||typeof d.edits!=='object'||Array.isArray(d.edits)){d.edits={};fixes.push('Reset corrupted chunk edits');}
  if(!d.be||typeof d.be!=='object'||Array.isArray(d.be)){d.be={};fixes.push('Reset corrupted block entities');}
  if(!Array.isArray(d.ents)){d.ents=[];fixes.push('Reset corrupted entities');}
  else{const okEnts=d.ents.filter(e=>e&&typeof e==='object'&&e.t&&_isNum(e.x)&&_isNum(e.y)&&_isNum(e.z));
    if(okEnts.length!==d.ents.length){fixes.push('Dropped '+(d.ents.length-okEnts.length)+' corrupted entities');d.ents=okEnts;}}
  return {save:d,fixes};
}
async function pruneOldestBackup(){
  if(!storageOK()||typeof window.storage.list!=='function')return false;
  try{
    const lm=await window.storage.list(SAVE_META_PF);
    let best=null;
    for(const k of (lm&&lm.keys?lm.keys:[])){
      const wn=k.slice(SAVE_META_PF.length),m=await getSaveMeta(wn);
      if(!m||!Array.isArray(m.bak)||!m.bak.length)continue;
      for(const b of m.bak){if(!best||b.ts<best.ts)best={wn,m,b};}
    }
    if(!best)return false;
    await window.storage.delete(SAVE_BAK_PF+best.wn+':'+best.b.slot);
    best.m.bak=best.m.bak.filter(x=>x.slot!==best.b.slot);
    await setSaveMeta(best.wn,best.m);
    return true;
  }catch(e){return false;}
}
async function listBackups(name){
  const out=[],meta=await getSaveMeta(name);
  const entries=meta&&Array.isArray(meta.bak)?meta.bak:[];
  for(const e of entries){
    try{
      const r=await window.storage.get(SAVE_BAK_PF+name+':'+e.slot);
      if(!r||!r.value)continue;
      let d=null,vr={ok:false,fatal:true,errors:['Corrupted JSON']};
      try{d=JSON.parse(r.value);vr=validateSave(d,r.value,e.csum);}catch(err){}
      out.push({slot:e.slot,ts:e.ts||0,bytes:r.value.length*2,mode:e.mode||(d&&d.mode)||'s',csum:e.csum,ok:vr.ok,fatal:vr.fatal,errors:vr.errors});
    }catch(err){}
  }
  out.sort((a,b)=>b.ts-a.ts);
  return out;
}
async function restoreBackup(name,slot){
  const r=await window.storage.get(SAVE_BAK_PF+name+':'+slot);
  if(!r||!r.value)throw new Error('Backup missing');
  const raw=r.value,d=JSON.parse(raw);
  const prevMeta=(await getSaveMeta(name))||{};
  await window.storage.set('vxw:'+name,raw);
  prevMeta.ts=Date.now();prevMeta.bytes=raw.length*2;prevMeta.csum=_saveCsum(raw);prevMeta.mode=d.mode||'s';prevMeta.ver=d.v||GAME_VERSION;
  await setSaveMeta(name,prevMeta);
  return d;
}
async function deleteWorldData(name){
  if(!storageOK())return false;
  let prevRaw=null,prevMeta=null;const prevBaks=[];
  try{const r=await window.storage.get('vxw:'+name);prevRaw=r&&r.value||null;}catch(e){}
  prevMeta=await getSaveMeta(name);
  if(prevMeta&&Array.isArray(prevMeta.bak)){
    for(const b of prevMeta.bak){
      try{const br=await window.storage.get(SAVE_BAK_PF+name+':'+b.slot);if(br&&br.value)prevBaks.push({slot:b.slot,raw:br.value});}catch(e){}
    }
  }
  if(prevRaw&&prevRaw.length<3e6)_lastDeleted={name,raw:prevRaw,meta:prevMeta,backups:prevBaks,ts:Date.now()};
  else _lastDeleted=null;
  try{await window.storage.delete('vxw:'+name);}catch(e){}
  try{await window.storage.delete(SAVE_META_PF+name);}catch(e){}
  for(let s=0;s<3;s++){try{await window.storage.delete(SAVE_BAK_PF+name+':'+s);}catch(e){}}
  return true;
}
async function undoDeleteWorld(){
  if(!_lastDeleted||!storageOK())return null;
  const ld=_lastDeleted;
  try{
    await window.storage.set('vxw:'+ld.name,ld.raw);
    if(ld.meta)await setSaveMeta(ld.name,ld.meta);
    for(const b of ld.backups){try{await window.storage.set(SAVE_BAK_PF+ld.name+':'+b.slot,b.raw);}catch(e){}}
    _lastDeleted=null;
    return ld.name;
  }catch(e){showToast('Could not restore "'+ld.name+'" (storage full?)');return null;}
}
async function setLastWorld(n){try{await window.storage.set('vxwlast',n);}catch(e){}}
async function getLastWorld(){try{const r=await window.storage.get('vxwlast');return r&&r.value;}catch(e){return null;}}
function snapshot(name){
  const edits={};
  for(const [k,ed] of chunkEdits){
    if(!ed.size)continue;
    if(MGS.has(k)){const om=mgEditsSave(k,ed);if(om)edits[k]=om;continue;}
    const o={};for(const [lk,id] of ed)o[lk]=id;
    edits[k]=o;
  }
  const be={};
  for(const [k,b] of blockEnts)be[k]=b;
  const ents=[];
  for(const e of entities){
    if(e.dead)continue;
    if(e.t==='mob'&&MOBT[e.mt].pmob){mpSnapMob(e,ents);continue;}
    if(e.t==='mob'&&MOBT[e.mt].mg)continue;
    if(e.t==='mob'&&!e.bot){
      const o={t:e.mt,x:_r2(e.x),y:_r2(e.y),z:_r2(e.z),hp:e.hp};
      if(e.mt==='alien'){o.nm=e.name;o.rel=Math.round(e.rel);o.rom=e.rom;
        o.md=e.mood==='h'?'h':'c';o.hx=Math.round(e.hx);o.hz=Math.round(e.hz);}
      if(MOBT[e.mt].fly){o.tm=e.tame?1:0;o.fed=e.fed||0;o.ang=e.angry?1:0;
        o.hx=Math.round(e.hx);o.hy=Math.round(e.hy);o.hz=Math.round(e.hz);}
      ents.push(o);
    }
    else if(e.t==='subb'){
      const ex=_r2(e.x),ey=_r2(e.y),ez=_r2(e.z);
      const dj=s=>({t:'drop',x:ex,y:ey,z:ez,
        id:s.id,count:s.count||1,dur:s.dur,
        ...(s.mob?{mob:s.mob}:{}),...(s.ench?{ench:s.ench}:{})});
      ents.push(dj(e.st));
      if(e.loot)for(const s of e.loot)ents.push(dj(s));
    }
    else if(e.t==='drop'||e.t==='ball')ents.push({t:'drop',x:_r2(e.x),y:_r2(e.y),z:_r2(e.z),
      id:e.st.id,count:e.st.count||1,dur:e.st.dur,
      ...(e.st.mob?{mob:e.st.mob}:{}),...(e.st.ench?{ench:e.st.ench}:{})});
    else if(e.t==='car'||e.t==='skate'||e.t==='cart'||e.t==='boat'||e.t==='plane')ents.push({t:e.t,x:_r2(e.x),y:_r2(e.y),z:_r2(e.z),
      hp:e.hp,yaw:_r2(e.yaw)});
  }
  return {f:SAVE_FORMAT,v:GAME_VERSION,name,seed:SEED,mode:P.mode,
    time:_r4(timeOfDay%1),
    dim:DIM,
    snl:SNL_ON?1:0,
    nukes:NUKES.map(n=>[n.x,n.y,n.z,n.d==='nether'?1:(n.d==='aether'?2:(n.d==='puppet'?3:0))]),
    player:{x:_r2(P.x),y:_r2(P.y),z:_r2(P.z),
      yaw:_r3(P.yaw),pitch:_r3(P.pitch),hp:P.hp,hunger:P.hunger,sel:P.sel,
      spawn:P.spawn.map(_r1),
      inv:P.inv.map(s=>s?{id:s.id,count:s.count,...(s.dur!=null?{dur:s.dur}:{}),...(s.mob?{mob:s.mob}:{}),...(s.ench?{ench:s.ench}:{})}:0),
      stox:{bal:_r4(P.stox?P.stox.bal:0),
        sh:Object.fromEntries(Object.entries(P.stox?P.stox.sh:{}).filter(e=>e[1]>1e-9).map(e=>[e[0],_r6(e[1])])),
        cb:Object.fromEntries(Object.entries((P.stox&&P.stox.cb)||{}).filter(e=>e[1]>1e-9).map(e=>[e[0],_r4(e[1])]))},
      xp:Math.round(P.xp||0),
      armor:(P.armor||[]).map(a=>a?{id:a.id,...(a.dur!=null?{dur:a.dur}:{})}:0),
      db:Math.round(P.db||0),own:(P.own||[]).slice(),
      cos:{hat:P.cos&&P.cos.hat||null,trail:P.cos&&P.cos.trail||null},
      bp:P.bp?1:0,bpl:P.bpLvl|0,cmp:P.cmpT||0,pcmp:P.pcmpT||0,
      pow:{u:{...(P.pow&&P.pow.u||{})},a:{...(P.pow&&P.pow.a||{})}}},
    market:{p:Object.fromEntries(STOX.map(s=>[s,_r3(MKT.p[s])])),
      mu:Object.fromEntries(STOX.map(s=>[s,_r6(MKT.mu[s])]))},
    vseen:[...VSEEN],
    nseen:[...NSEEN],
    infkill:[...INFKILL],
    valkill:[...VALKILL],
    ...mpSaveFields(),
    aseen:[...ASEEN],
    pseen:[...PSEEN],
    wdseen:[...WDSEEN],
    lsseen:[...LSSEEN],
    rseen:[...RSEEN],
    demon:{ay:DEMON.ay,cs:DEMON.cutSeen?1:0,dead:DEMON.dead?1:0},
    ...mgSaveFields(),
    gr:{...GR},
    ...crSaveFields(),
    bots:agSnapshot(),
    spw:[...SPW.keys()],
    edits,be,ents};
}
function resetWorld(){
  if(typeof _voScClear==='function')_voScClear();
  agReset();
  DIM='over';
  SNL=null;SNL_ON=false;
  NUKES.length=0;NARM.e=null;NARM.t=0;nukeHud(-1);
  for(const k2 in ENT_STASH)delete ENT_STASH[k2];
  NCOLM.clear();ACOLM.clear();mpReset();
  closeModal(true);
  for(const ch of chunks.values())disposeChunkMeshes(ch);
  chunks.clear();chunkEdits.clear();blockEnts.clear();torches.clear();LEAF_DECAY.clear();PLACED_LEAVES.clear();COLM.clear();
  _ucPending=true;_ucPcx=1e9;_ucPcz=1e9;
  crReset();
  initMarket();
  VSEEN.clear();VLAY.clear();VPEND.length=0;VB=null;
  NSEEN.clear();NPEND.length=0;ASEEN.clear();APEND.length=0;INFKILL.clear();VALKILL.clear();
  PSEEN.clear();PLAY_.clear();PPEND.length=0;
  WDSEEN.clear();WDLAY.clear();WDPEND.length=0;
  LSSEEN.clear();LSPEND.length=0;
  RSEEN.clear();RPEND.length=0;TITQ.length=0;
  Object.assign(GR,GR_DEF());
  DEMON.ay=0;DEMON.cutSeen=false;DEMON.dead=false;DEMON.toasted=false;
  mgReset();
  CUT.on=false;WIN.open=false;WIN.pend=0;winOpen=false;
  SPW.clear();
  if(enchOpen)closeEnch();
  if(dselOpen)closeDSel();
  if(dlgOpen)closeDlg();
  if(casOpen)closeCas();
  bjReset();
  hrClearCorpses();
  for(const e of entities)removeEnt(e);
  entities.length=0;
  if(typeof DC_RT!=='undefined')DC_RT.resources.disposeTransient();
  disasterHardReset();
  MINE.active=false;MINE.prog=0;cursorStack=null;hurtFlash=0;
}
function applySave(d){
  if(!d||d.f==null||!d.player)throw new Error('bad save');
  if(d.f>SAVE_FORMAT)showToast('Save is from a newer version — trying anyway');
  resetWorld();
  crLoad(d);
  SEED=d.seed|0;
  mgLoad(d);
  timeOfDay=+d.time||0.3;
  const dd=typeof mpDimAlias==='function'?mpDimAlias(d.dim):d.dim;        /* Release 1.0: the old purgatory key loads as 'puppet' */
  DIM=(dd==='nether'||dd==='aether'||dd==='puppet')?dd:'over';
  SNL=null;SNL_ON=!!d.snl;
  NUKES.length=0;
  for(const a of (d.nukes||[]))NUKES.push({x:a[0],y:a[1],z:a[2],d:a[3]===1?'nether':(a[3]===2?'aether':(a[3]===3?'puppet':'over'))});
  for(const k in (d.edits||{})){
    const m=new Map();
    const kd=(k[1]===';')?k.slice(0,2):'';
    const ck=(kd?k.slice(2):k).split(',');
    for(const lk in d.edits[k]){
      const id=d.edits[k][lk]|0;
      m.set(lk,id);
      if(isTorch(id)){
        const p=lk.split(',');
        torches.add(kd+(+ck[0]*CH+ +p[0])+','+(+p[1])+','+(+ck[1]*CH+ +p[2]));
      }
      if(isLeafId(id)){
        const p=lk.split(',');
        PLACED_LEAVES.add(kd+(+ck[0]*CH+ +p[0])+','+(+p[1])+','+(+ck[1]*CH+ +p[2]));
      }
    }
    chunkEdits.set(k,m);
  }
  for(const k in (d.be||{})){
    const b=d.be[k];
    if(b.t==='chest'){b.inv=(b.inv||[]).slice(0,27);while(b.inv.length<27)b.inv.push(null);}
    blockEnts.set(k,b);
  }
  const pl=d.player;
  P=newPlayer(pl.spawn&&pl.spawn.length===3?pl.spawn:[pl.x,pl.y,pl.z]);
  P.x=pl.x;P.y=pl.y;P.z=pl.z;P.yaw=pl.yaw||0;P.pitch=pl.pitch||0;
  P.hp=pl.hp!=null?pl.hp:20;P.hunger=pl.hunger!=null?pl.hunger:20;P.sel=pl.sel|0;
  P.mode=d.mode==='c'?'c':'s';
  P.inv=(pl.inv||[]).slice(0,36).map(s=>s?{id:s.id,count:s.count,...(s.dur!=null?{dur:s.dur}:{}),...(s.mob?{mob:s.mob}:{}),...(s.ench?{ench:{...s.ench}}:{})}:null);
  P.stox={bal:(pl.stox&&+pl.stox.bal)||0,sh:stoxMigrate((pl.stox&&pl.stox.sh)?{...pl.stox.sh}:{}),
    cb:stoxMigrate((pl.stox&&pl.stox.cb)?{...pl.stox.cb}:{})};
  P.xp=Math.max(0,Math.round(+pl.xp||0));
  P.armor=(pl.armor||[0,0,0,0]).slice(0,4).map(a=>a?{id:a.id,...(a.dur!=null?{dur:a.dur}:{})}:null);
  while(P.armor.length<4)P.armor.push(null);
  P.db=Math.max(0,Math.round(+pl.db||0));
  P.own=Array.isArray(pl.own)?pl.own.slice():[];
  P.cos={hat:pl.cos&&pl.cos.hat||null,trail:pl.cos&&pl.cos.trail||null};
  P.bp=!!pl.bp;P.bpLvl=pl.bpl|0;P.bpT=P.bp?180:0;
  P.cmpT=pl.cmp||null;P.pcmpT=pl.pcmp||null;
  P.pow={u:{...(pl.pow&&pl.pow.u||{})},a:{...(pl.pow&&pl.pow.a||{})}};
  VSEEN.clear();for(const v of (d.vseen||[]))VSEEN.add(v);
  NSEEN.clear();NPEND.length=0;for(const v of (d.nseen||[]))NSEEN.add(v);
  INFKILL.clear();for(const v of (d.infkill||[]))INFKILL.add(v);
  VALKILL.clear();for(const v of (d.valkill||[]))VALKILL.add(v);
  mpLoad(d.mp,d.stash);
  ASEEN.clear();APEND.length=0;for(const v of (d.aseen||[]))ASEEN.add(v);
  PSEEN.clear();for(const v of (d.pseen||[]))PSEEN.add(v);
  WDSEEN.clear();for(const v of (d.wdseen||[]))WDSEEN.add(v);
  LSSEEN.clear();for(const v of (d.lsseen||[]))LSSEEN.add(v);
  RSEEN.clear();for(const v of (d.rseen||[]))RSEEN.add(v);
  Object.assign(GR,GR_DEF(),d.gr||{});
  if(typeof grApplyUI==='function')grApplyUI();
  if(d.demon){DEMON.ay=d.demon.ay||0;DEMON.cutSeen=!!d.demon.cs;DEMON.dead=!!d.demon.dead;}
  else{DEMON.ay=0;DEMON.cutSeen=false;DEMON.dead=false;}
  mgLoadDemon(d);
  if(typeof hnTrunkMigrate==='function')hnTrunkMigrate();
  DEMON.toasted=DEMON.dead;
  SPW.clear();for(const k of (d.spw||[]))SPW.set(k,1+Math.random()*2);
  if(d.market&&d.market.p){
    const mp=stoxMigrate(d.market.p),mmu=d.market.mu?stoxMigrate(d.market.mu):null;
    for(const s of STOX){
      if(mp[s]!=null)MKT.p[s]=+mp[s];
      if(mmu&&mmu[s]!=null)MKT.mu[s]=+mmu[s];
      MKT.h[s]=[MKT.p[s]];
    }
  }
  while(P.inv.length<36)P.inv.push(null);
  for(const e of (d.ents||[])){
    if(e.t==='drop')spawnDrop(e.x,e.y,e.z,{id:e.id,count:e.count,dur:e.dur,...(e.mob?{mob:e.mob}:{})},0,0,0);
    else if(e.t==='car'){
      spawnCar(e.x,e.y,e.z,e.yaw||0);
      const c=entities[entities.length-1];
      if(e.hp!=null)c.hp=e.hp;
    }
    else if(e.t==='skate'){
      spawnSkate(e.x,e.y,e.z,e.yaw||0);
      const c=entities[entities.length-1];
      if(e.hp!=null)c.hp=e.hp;
    }
    else if(e.t==='cart'){
      spawnCart(e.x,e.y,e.z,e.yaw||0);
      const c=entities[entities.length-1];
      if(e.hp!=null)c.hp=e.hp;
    }
    else if(e.t==='boat'){
      spawnBoat(e.x,e.y,e.z,e.yaw||0);
      const c=entities[entities.length-1];
      if(e.hp!=null)c.hp=e.hp;
    }
    else if(e.t==='plane'){
      spawnPlane(e.x,e.y,e.z,e.yaw||0);
      const c=entities[entities.length-1];
      if(e.hp!=null)c.hp=e.hp;
    }
    else if(MOBT[e.t]&&!MOBT[e.t].mg){
      spawnMob(e.t,e.x,e.y,e.z);
      const m=entities[entities.length-1];
      if(e.hp!=null)m.hp=e.hp;
      if(e.t==='alien'){
        if(e.nm)m.name=e.nm;
        m.rel=e.rel||0;m.rom=e.rom||0;
        m.mood=e.md==='h'?'h':'c';
        if(e.hx!=null){m.hx=e.hx;m.hz=e.hz;}
      }
      if(MOBT[e.t].fly){
        m.tame=!!e.tm;m.fed=e.fed||0;m.angry=!!e.ang;
        if(e.hx!=null){m.hx=e.hx;m.hy=e.hy!=null?e.hy:m.hy;m.hz=e.hz;}
      }
    }
  }
  agRestore(d);
}
async function saveToStorage(name,quiet){
  if(!playing||!P)return false;
  if(_saveInFlight&&quiet)return false;
  _saveInFlight=true;
  try{
    const j=JSON.stringify(snapshot(name));
    if(!storageOK()){if(!quiet)showToast('No save storage here — use Export instead');return false;}
    const usage=storageUsage();
    const maxB=maxBackupsFor(j.length);
    const meta=(await getSaveMeta(name))||{bak:[]};
    if(!Array.isArray(meta.bak))meta.bak=[];
    /* rotate previous healthy save before overwriting primary */
    if(!usage||usage.pct<90){
      try{
        const prev=await window.storage.get('vxw:'+name);
        if(prev&&prev.value&&prev.value!==j&&(!meta.csum||_saveCsum(prev.value)===meta.csum)){
          const slot=(meta.nextSlot|0)%maxB;
          await window.storage.set(SAVE_BAK_PF+name+':'+slot,prev.value);
          meta.bak=meta.bak.filter(b=>b.slot!==slot&&b.slot<maxB);
          meta.bak.push({slot,ts:meta.ts||Date.now(),bytes:prev.value.length*2,csum:_saveCsum(prev.value),mode:meta.mode||P.mode,ver:meta.ver||GAME_VERSION});
          meta.nextSlot=(slot+1)%maxB;
        }
      }catch(be){}
    }
    let r=null;
    try{
      r=await window.storage.set('vxw:'+name,j);
    }catch(err){
      if(_isQuotaErr(err)){
        const freed=await pruneOldestBackup();
        if(freed)r=await window.storage.set('vxw:'+name,j);
        else throw err;
      }else throw err;
    }
    if(r){
      meta.ts=Date.now();meta.bytes=j.length*2;meta.csum=_saveCsum(j);meta.mode=P.mode;meta.ver=GAME_VERSION;
      await setSaveMeta(name,meta);
      _lastSaveAt=Date.now();
    }
    const post=storageUsage();
    if(post&&post.pct>=85&&(_saveWarnLv<2||!quiet)){
      _saveWarnLv=2;showToast('Storage '+post.pct+'% full — Export or delete old worlds!');
    }else if(post&&post.pct>=70&&(_saveWarnLv<1||!quiet)){
      _saveWarnLv=1;showToast('Storage '+post.pct+'% full ('+fmtBytes(post.bytes)+')');
    }else if(post&&post.pct<65)_saveWarnLv=0;
    else if(j.length>3.5e6&&!quiet)showToast('World save is large ('+fmtBytes(j.length*2)+')');
    if(!quiet)showToast(r?'World saved ('+fmtBytes(j.length*2)+')':'Save failed — try Export');
    else if(!r)showToast('Autosave failed — Export World to back up!');
    return !!r;
  }catch(e){
    if(typeof DC_RT!=='undefined')DC_RT.errors.report('save',e,{silent:true});
    const msg=_isQuotaErr(e)?'Storage full! Export World to back up safely.':'Save failed — try Export World!';
    showToast(quiet?'Autosave failed: '+msg:msg);
    return false;
  }finally{_saveInFlight=false;}
}
async function listWorlds(){
  if(!storageOK())return null;
  try{
    const r=await window.storage.list('vxw:');
    return r&&r.keys?r.keys.map(k=>k.slice(4)):[];
  }catch(e){return [];}
}
async function loadWorldByName(name){
  try{
    const r=await window.storage.get('vxw:'+name);
    if(!r)throw 0;
    applySave(JSON.parse(r.value));
    WORLD.name=name;
    enterGame();
  }catch(e){showToast('Could not load "'+name+'"');}
}
function _dlTextFile(filename,text){
  const bl=new Blob([text],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(bl);
  a.download=filename;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function exportWorld(){
  try{
    const snap=snapshot(WORLD.name);
    const body=JSON.stringify(snap);
    snap._csum=_saveCsum(body);
    snap._exportedAt=new Date().toISOString();
    const j=JSON.stringify(snap);
    const dt=new Date().toISOString().slice(0,10);
    _dlTextFile((WORLD.name||'world').replace(/[^\w-]+/g,'_')+'_'+dt+'.vxw.json',j);
    showToast('World exported ('+fmtBytes(j.length*2)+')');
  }catch(e){showToast('Export failed');}
}
function exportRawSave(name,raw){
  try{
    const dt=new Date().toISOString().slice(0,10);
    _dlTextFile((name||'world').replace(/[^\w-]+/g,'_')+'_raw_'+dt+'.json',raw||'');
    showToast('Exported raw save file');
  }catch(e){showToast('Export failed');}
}
async function _uniqueWorldName(base){
  base=(base||'world').trim().slice(0,24)||'world';
  const ws=await listWorlds();
  if(!ws||!ws.includes(base))return base;
  for(let i=2;i<100;i++){
    const cand=(base.slice(0,19)+' ('+i+')');
    if(!ws.includes(cand))return cand;
  }
  return base.slice(0,15)+'_'+Date.now().toString(36).slice(-4);
}
async function loadWorldByNameUI(name){
  if(typeof loadUI==='function')loadUI('Loading world data…',5,name);
  let raw=null,d=null,meta=null,vr=null;
  try{
    const r=await window.storage.get('vxw:'+name);
    if(!r||!r.value)throw new Error('missing');
    raw=r.value;
    meta=await getSaveMeta(name);
    try{d=JSON.parse(raw);vr=validateSave(d,raw,meta&&meta.csum);}
    catch(pe){vr={ok:false,fatal:true,csumMismatch:false,warnings:[],errors:['Corrupted JSON: '+(pe.message||'parse failed')]};}
    if(!vr.ok){
      if(typeof loadHide==='function')loadHide();
      if(typeof trecOpen==='function'){trecOpen(name,raw,d,vr);return;}
      throw new Error(vr.errors[0]||'Corrupted save');
    }
    if(vr.warnings.length)showToast(vr.warnings[0]);
    prepareSpawnAsync('Applying world save…',()=>{applySave(d);WORLD.name=name;},enterGame);
  }catch(e){if(typeof loadHide==='function')loadHide();showToast('Could not load "'+name+'"');}
}
function importWorldFile(file){
  const live=typeof uiLive==='function'&&uiLive();
  if(live&&typeof loadUI==='function')loadUI('Reading world file…',5,file.name||'');
  const fr=new FileReader();
  fr.onerror=()=>{if(live&&typeof loadHide==='function')loadHide();showToast('Import failed: could not read file');};
  fr.onload=async()=>{
    try{
      const raw=String(fr.result||'');
      const d=JSON.parse(raw);
      let csumWarn=false;
      if(d&&typeof d==='object'&&d._csum){
        const exp=d._csum,copy=Object.assign({},d);
        delete copy._csum;delete copy._exportedAt;
        if(_saveCsum(JSON.stringify(copy))!==exp)csumWarn=true;
      }
      let vr=validateSave(d,null,null);
      if(vr.fatal)throw new Error(vr.errors[0]||'Not a valid world file');
      let save=d,fixes=[];
      if(!vr.ok||vr.warnings.length){
        const rep=repairSave(d);save=rep.save;fixes=rep.fixes;
      }
      const reqName=d.name||file.name.replace(/\.vxw\.json$|\.json$/,'');
      const wn=live&&storageOK()?await _uniqueWorldName(reqName):reqName;
      const run=()=>{
        applySave(save);
        WORLD.name=wn;
      };
      const done=()=>{
        enterGame();
        if(storageOK())saveToStorage(WORLD.name,true);
        if(wn!==reqName)showToast('Imported as "'+wn+'" (kept existing world)');
        else if(csumWarn)showToast('Imported with checksum warning (re-saved cleanly)');
        else if(fixes.length)showToast('Imported & repaired: '+fixes[0]);
      };
      if(live&&typeof prepareSpawnAsync==='function')prepareSpawnAsync('Importing world…',run,done);
      else{run();done();}
    }catch(e){if(live&&typeof loadHide==='function')loadHide();showToast('Import failed: '+(e&&e.message?e.message:'not a valid world file'));}
  };
  fr.readAsText(file);
}
