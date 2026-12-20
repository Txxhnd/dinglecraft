/* ----- world lifecycle ----- */
function hashSeed(str){
  str=(str||'').trim();
  if(!str)return (Math.random()*2147483647)|0;
  if(/^-?\d+$/.test(str))return parseInt(str,10)|0;
  let h=2166136261;
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
  return h|0;
}
function findSpawn(){
  for(let r=0;r<40;r++){
    for(let i=0;i<8;i++){
      const a=i/8*Math.PI*2;
      const x=Math.round(Math.sin(a)*r*9),z=Math.round(Math.cos(a)*r*9);
      const ci=colInfo(x,z);
      if(ci.h>=SEA+1&&ci.b!==0)return [x+0.5,ci.h+2,z+0.5];
    }
  }
  return [0.5,Math.max(colInfo(0,0).h,SEA)+2,0.5];
}
function startNewWorld(name,seedStr,mode,bots){
  resetWorld();
  SEED=hashSeed(seedStr);
  timeOfDay=0.3;
  P=newPlayer(findSpawn());
  P.mode=mode==='c'?'c':'s';
  WORLD.name=(name||'world').trim()||'world';
  enterGame();
  if(bots){GR.bots=true;agJoinAll(false);}
}
/* ----- loading progress overlay (real browser only) ----- */
let _loadBusy=false;
function loadUI(stage,pct,sub){
  const el=$('loading');if(!el)return;
  el.style.display='flex';
  const st=$('load_stage'),fl=$('load_fill'),pc=$('load_pct'),sb=$('load_sub');
  const p=clamp(Math.round(pct),0,100);
  if(st)st.textContent=stage;
  if(fl)fl.style.width=p+'%';
  if(pc)pc.textContent=p+'%';
  if(sb)sb.textContent=sub||'';
}
function loadHide(){
  const el=$('loading');if(el)el.style.display='none';
  _loadBusy=false;
}
function prepareSpawnAsync(label,setupFn,afterFn){
  if(!uiLive()){setupFn();if(afterFn)afterFn();return;}
  if(_loadBusy)return;
  _loadBusy=true;
  loadUI(label,6,'Initializing world state…');
  const nextFrame=typeof requestAnimationFrame==='function'?requestAnimationFrame:(fn=>setTimeout(fn,0));
  nextFrame(()=>{
    let ok=true;
    try{setupFn();}catch(e){ok=false;loadHide();showToast(e&&e.message?e.message:'Failed to open world');}
    if(!ok||!P){loadHide();return;}
    const pcx=Math.floor(P.x/CH),pcz=Math.floor(P.z/CH);
    const R=2,coords=[];
    for(let dx=-R;dx<=R;dx++)for(let dz=-R;dz<=R;dz++)coords.push([pcx+dx,pcz+dz]);
    coords.sort((a,b)=>(a[0]-pcx)*(a[0]-pcx)+(a[1]-pcz)*(a[1]-pcz)-((b[0]-pcx)*(b[0]-pcx)+(b[1]-pcz)*(b[1]-pcz)));
    const total=coords.length;
    let gi=0,mi=0;
    const step=()=>{
      if(gi<total){
        const end=Math.min(total,gi+3);
        while(gi<end){const [cx,cz]=coords[gi++];if(!chunks.get(ckey(cx,cz)))createChunk(cx,cz);}
        loadUI('Generating terrain…',12+(gi/total)*48,gi+' / '+total+' chunks');
        nextFrame(step);
        return;
      }
      if(mi<total){
        const end=Math.min(total,mi+3);
        while(mi<end){
          const [cx,cz]=coords[mi++],ch=chunks.get(ckey(cx,cz));
          if(ch&&ch.dirty){applyMesh(ch,meshChunk(ch));ch.dirty=false;}
        }
        loadUI('Meshing terrain…',60+(mi/total)*36,mi+' / '+total+' chunks');
        nextFrame(step);
        return;
      }
      loadUI('Entering world…',100,'Ready!');
      if(afterFn)afterFn();
      nextFrame(loadHide);
    };
    nextFrame(step);
  });
}
function enterGame(){
  playing=true;paused=false;
  autoT=0;
  if(WORLD.name&&storageOK())setLastWorld(WORLD.name);
  $('title').style.display='none';
  $('death').style.display='none';
  $('pause').style.display='none';
  handKind=null;
  redrawHotbar();drawStats();
  tryLock();
}
async function quitToTitle(){
  endDisaster(true);
  if(P&&P.dead)respawn();
  const saved=await saveToStorage(WORLD.name,true);
  if(!saved&&storageOK()&&uiLive())showToast('Save failed before quitting — Export World to back up!');
  playing=false;paused=false;
  closeModal(true);
  document.exitPointerLock&&document.exitPointerLock();
  $('pause').style.display='none';
  $('death').style.display='none';
  if(typeof mg2HudHide==='function')mg2HudHide();   /* Malgorath's bar never follows Dan back to the title */
  $('title').style.display='flex';
  refreshWorldList();
}
async function refreshWorldList(){
  const box=$('t_worlds');
  box.innerHTML='';
  const stEl=$('t_storage'),stLab=$('t_st_label'),stPct=$('t_st_pct'),stFill=$('t_st_fill');
  if(stEl&&typeof storageUsage==='function'){
    const u=storageUsage();
    if(u){
      stEl.hidden=false;
      if(stLab)stLab.textContent='Storage: '+fmtBytes(u.bytes)+' (backups '+fmtBytes(u.backups)+')';
      if(stPct)stPct.textContent=u.pct+'%';
      if(stFill){stFill.style.width=u.pct+'%';stFill.className=u.pct>=85?'crit':(u.pct>=65?'warn':'');}
    }else stEl.hidden=true;
  }
  const undoBar=$('t_undo'),undoMsg=$('t_undo_msg'),undoBtn=$('t_undo_btn');
  if(undoBar){
    if(typeof _lastDeleted!=='undefined'&&_lastDeleted){
      undoBar.hidden=false;
      if(undoMsg)undoMsg.textContent='Deleted "'+_lastDeleted.name+'".';
      if(undoBtn)undoBtn.onclick=async()=>{const rn=await undoDeleteWorld();if(rn)showToast('Restored "'+rn+'"');refreshWorldList();};
    }else undoBar.hidden=true;
  }
  const ws=await listWorlds();
  const last=await getLastWorld();
  const cb=$('t_continue');
  if(cb){
    if(last&&ws&&ws.includes(last)){
      cb.style.display='';
      cb.textContent='Continue — '+last;
      cb.onclick=()=>uiLive()?loadWorldByNameUI(last):loadWorldByName(last);
    }else cb.style.display='none';
  }
  if(ws===null){
    box.innerHTML='<div class="mlabel">In-app saving is unavailable here.<br>Use Export / Import World instead — your file works across versions.</div>';
    return;
  }
  if(!ws.length){box.innerHTML='<div class="mlabel">No saved worlds yet.</div>';return;}
  for(const n of ws){
    const meta=typeof getSaveMeta==='function'?await getSaveMeta(n):null;
    const row=document.createElement('div');row.className='wrow';
    const wm=document.createElement('div');wm.className='wmeta';
    const sp=document.createElement('span');sp.textContent=n;wm.appendChild(sp);
    if(meta){
      const sm=document.createElement('small');
      const age=meta.ts?new Date(meta.ts).toLocaleDateString():'';
      const nb=Array.isArray(meta.bak)?meta.bak.length:0;
      sm.textContent=(meta.bytes?fmtBytes(meta.bytes):'')+(age?' · '+age:'')+(nb?' · '+nb+' bak':'');
      wm.appendChild(sm);
    }
    row.appendChild(wm);
    const lb=document.createElement('button');lb.className='mc-btn small';lb.textContent='Load';
    lb.onclick=()=>uiLive()?loadWorldByNameUI(n):loadWorldByName(n);row.appendChild(lb);
    const bb=document.createElement('button');bb.className='mc-btn small';bb.textContent='\u21BA';bb.title='Backups & recovery';
    bb.onclick=()=>typeof trecOpen==='function'?trecOpen(n):null;row.appendChild(bb);
    const db=document.createElement('button');db.className='mc-btn small danger';db.textContent='X';db.title='Delete world';
    db.onclick=()=>typeof tdelOpen==='function'?tdelOpen(n,meta):deleteWorldData(n).then(()=>refreshWorldList());
    row.appendChild(db);
    box.appendChild(row);
  }
}
