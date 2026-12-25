/* ----- Advanced Photo Mode (zero background overhead when closed) ----- */
let photoOpen=false;
const PHOTO={
  save:null,x:0,y:0,z:0,yaw:0,pitch:0,roll:0,fov:75,spd:1,
  tod:0.25,hidePlayer:false,crop:'full',grid:'off',filter:'none',
  brt:100,con:100,sat:100,vig:0,ui:true,stamp:false,scale:1,
  preset:'default',applyTod:true,slots:[null,null,null],slotsLoaded:false,tab:'presets',
  drag:false,lx:0,ly:0,dirty:false,skyDirty:false,keys:{}
};
const PHOTO_PRESETS={
  default:  {label:'Default',     fov:75,roll:0, crop:'full',grid:'off',   filter:'none',   brt:100,con:100,sat:100,vig:0, stamp:false,tod:null},
  build:    {label:'Build',       fov:66,roll:0, crop:'16:9',grid:'thirds',filter:'vivid',  brt:104,con:108,sat:112,vig:8, stamp:false,tod:0.25},
  golden:   {label:'Golden Hour', fov:64,roll:0, crop:'16:9',grid:'golden',filter:'sunset', brt:106,con:110,sat:118,vig:22,stamp:false,tod:0.48},
  cinematic:{label:'Cinematic',   fov:48,roll:0, crop:'21:9',grid:'thirds',filter:'cool',   brt:96, con:118,sat:88, vig:34,stamp:false,tod:null},
  action:   {label:'Action',      fov:88,roll:8, crop:'16:9',grid:'cross', filter:'vivid',  brt:102,con:120,sat:118,vig:26,stamp:false,tod:null},
  portrait: {label:'Portrait',    fov:42,roll:2, crop:'4:3', grid:'thirds',filter:'warm',   brt:104,con:106,sat:104,vig:28,stamp:false,tod:null},
  midnight: {label:'Midnight',    fov:54,roll:-4,crop:'16:9',grid:'golden',filter:'cool',   brt:88, con:128,sat:68, vig:48,stamp:false,tod:0.78},
  postcard: {label:'Postcard',    fov:70,roll:0, crop:'4:3', grid:'off',   filter:'vintage',brt:98, con:112,sat:86, vig:34,stamp:true, tod:null}
};
const PHOTO_PRESET_KEYS=Object.keys(PHOTO_PRESETS);
function photoLoadSlots(){
  PHOTO.slotsLoaded=true;
  try{
    const raw=typeof localStorage!=='undefined'?localStorage.getItem('vx_photo_presets'):null;
    const arr=raw?JSON.parse(raw):null;
    if(Array.isArray(arr))for(let i=0;i<3;i++)PHOTO.slots[i]=(arr[i]&&typeof arr[i]==='object')?arr[i]:null;
  }catch(e){}
}
function photoWriteSlots(){
  try{if(typeof localStorage!=='undefined')localStorage.setItem('vx_photo_presets',JSON.stringify(PHOTO.slots));}catch(e){}
}
function photoSaveSlot(idx){
  if(idx<0||idx>2)return false;
  if(!PHOTO.slotsLoaded)photoLoadSlots();
  PHOTO.slots[idx]={
    label:'Slot '+(idx+1),fov:Math.round(PHOTO.fov),roll:Math.round(PHOTO.roll),
    crop:PHOTO.crop,grid:PHOTO.grid,filter:PHOTO.filter,
    brt:Math.round(PHOTO.brt),con:Math.round(PHOTO.con),sat:Math.round(PHOTO.sat),
    vig:Math.round(PHOTO.vig),stamp:!!PHOTO.stamp,tod:Number(PHOTO.tod.toFixed(3))
  };
  PHOTO.preset='slot'+idx;
  photoWriteSlots();
  photoSyncUI();
  if(typeof showToast==='function')showToast('📸 Saved to Slot '+(idx+1));
  return true;
}
function photoClearSlot(idx){
  if(idx<0||idx>2)return false;
  if(!PHOTO.slotsLoaded)photoLoadSlots();
  PHOTO.slots[idx]=null;
  if(PHOTO.preset==='slot'+idx)PHOTO.preset='custom';
  photoWriteSlots();
  photoSyncUI();
  if(typeof showToast==='function')showToast('Cleared Slot '+(idx+1));
  return true;
}
function photoApplyPreset(id,quiet){
  if(!PHOTO.slotsLoaded)photoLoadSlots();
  let p=PHOTO_PRESETS[id]||null;
  if(!p&&/^slot[0-2]$/.test(String(id)))p=PHOTO.slots[+String(id).slice(4)];
  if(!p)return false;
  PHOTO.preset=id;
  PHOTO.fov=clamp(p.fov,25,110);
  PHOTO.roll=clamp(p.roll,-30,30);
  PHOTO.crop=p.crop||'full';
  PHOTO.grid=p.grid||'off';
  PHOTO.filter=p.filter||'none';
  PHOTO.brt=clamp(p.brt,70,140);
  PHOTO.con=clamp(p.con,70,150);
  PHOTO.sat=clamp(p.sat,0,180);
  PHOTO.vig=clamp(p.vig,0,80);
  PHOTO.stamp=!!p.stamp;
  if(PHOTO.applyTod&&p.tod!==null&&p.tod!==undefined){
    PHOTO.tod=clamp(p.tod,0,1);
    if(typeof timeOfDay!=='undefined'){
      const base=PHOTO.save?Math.floor(PHOTO.save.tod):Math.floor(timeOfDay);
      timeOfDay=base+PHOTO.tod;
      PHOTO.skyDirty=true;
    }
  }
  PHOTO.dirty=true;
  photoApplyPreview();
  photoRenderOnce();
  if(!quiet&&typeof showToast==='function')showToast('📸 Preset: '+p.label);
  return true;
}
function photoCyclePreset(dir){
  if(!PHOTO.slotsLoaded)photoLoadSlots();
  const list=PHOTO_PRESET_KEYS.slice();
  for(let i=0;i<3;i++)if(PHOTO.slots[i])list.push('slot'+i);
  const cur=list.indexOf(PHOTO.preset);
  const next=list[(cur<0?(dir>0?0:list.length-1):(cur+dir+list.length)%list.length)];
  photoApplyPreset(next);
}
const PHOTO_FILTERS={
  none:'',
  warm:'sepia(0.18) saturate(1.16) hue-rotate(-8deg)',
  cool:'saturate(0.92) hue-rotate(14deg) brightness(1.03)',
  vintage:'sepia(0.45) contrast(1.08) brightness(0.96) saturate(0.82)',
  noir:'grayscale(1) contrast(1.28) brightness(0.96)',
  vivid:'saturate(1.42) contrast(1.12)',
  sunset:'sepia(0.32) saturate(1.38) hue-rotate(-18deg) contrast(1.06)'
};
const PHOTO_RATIOS={'16:9':16/9,'4:3':4/3,'1:1':1,'9:16':9/16,'21:9':21/9};
function photoCropRect(sw,sh,crop){
  const r=PHOTO_RATIOS[crop];
  if(!r||sw<=0||sh<=0)return {sx:0,sy:0,sw:Math.max(1,sw|0),sh:Math.max(1,sh|0)};
  const cur=sw/sh;
  if(cur>r){
    const w=Math.round(sh*r);
    return {sx:Math.round((sw-w)/2),sy:0,sw:w,sh:sh|0};
  }
  const h=Math.round(sw/r);
  return {sx:0,sy:Math.round((sh-h)/2),sw:sw|0,sh:h};
}
function photoCssFilter(){
  const parts=[];
  const pre=PHOTO_FILTERS[PHOTO.filter]||'';
  if(pre)parts.push(pre);
  if(PHOTO.brt!==100)parts.push('brightness('+(PHOTO.brt/100).toFixed(2)+')');
  if(PHOTO.con!==100)parts.push('contrast('+(PHOTO.con/100).toFixed(2)+')');
  if(PHOTO.sat!==100)parts.push('saturate('+(PHOTO.sat/100).toFixed(2)+')');
  return parts.length?parts.join(' '):'none';
}
function photoRenderOnce(){
  if(!photoOpen||typeof renderer==='undefined'||!renderer||!scene||!camera)return;
  photoCam();
  if(PHOTO.skyDirty&&typeof updateSky==='function'){updateSky(0);PHOTO.skyDirty=false;}
  if(typeof updateUnderwaterPost==='function'){
    const camUW=!!(camera&&typeof getBlock==='function'&&typeof B!=='undefined'&&getBlock(Math.floor(camera.position.x),Math.floor(camera.position.y),Math.floor(camera.position.z))===B.WATER);
    const wl=(typeof voComputeWaterline==='function')?voComputeWaterline():null;
    updateUnderwaterPost(0.05,camUW||!!(wl&&wl.active),wl);
  }
  if(typeof SHD!=='undefined'&&SHD.on&&SHD.rt){
    renderer.setRenderTarget(SHD.rt);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(SHD.scn,SHD.cam);
  }else renderer.render(scene,camera);
}
function photoCam(){
  if(!camera)return;
  camera.position.set(PHOTO.x,PHOTO.y,PHOTO.z);
  camera.rotation.order='YXZ';
  camera.rotation.y=PHOTO.yaw;
  camera.rotation.x=PHOTO.pitch;
  camera.rotation.z=PHOTO.roll*Math.PI/180;
  const f=clamp(PHOTO.fov,25,110);
  if(Math.abs(camera.fov-f)>0.05){camera.fov=f;camera.updateProjectionMatrix();}
}
function photoTick(dt){
  if(!photoOpen)return;
  let f=0,s=0,u=0;
  if(PHOTO.keys.KeyW||PHOTO.keys.ArrowUp)f+=1;
  if(PHOTO.keys.KeyS||PHOTO.keys.ArrowDown)f-=1;
  if(PHOTO.keys.KeyD||PHOTO.keys.ArrowRight)s+=1;
  if(PHOTO.keys.KeyA||PHOTO.keys.ArrowLeft)s-=1;
  if(PHOTO.keys.Space)u+=1;
  if(PHOTO.keys.ShiftLeft||PHOTO.keys.ShiftRight)u-=1;
  if(f||s||u){
    const step=clamp(dt||0.016,0.001,0.05)*10*PHOTO.spd;
    const len=Math.hypot(f,s)||1;
    const nf=f/len,ns=s/len;
    const sy=Math.sin(PHOTO.yaw),cy=Math.cos(PHOTO.yaw);
    PHOTO.x+=(-sy*nf+cy*ns)*step;
    PHOTO.z+=(-cy*nf-sy*ns)*step;
    PHOTO.y+=u*step;
    PHOTO.dirty=true;
  }
  if(PHOTO.dirty){
    PHOTO.dirty=false;
    photoRenderOnce();
  }
}
function photoSetTab(tab){
  PHOTO.tab=tab||'presets';
  const tabs=$('ph_tabs');
  if(tabs&&typeof tabs.querySelectorAll==='function')for(const b of tabs.querySelectorAll('[data-phtab]')){
    const on=b.getAttribute('data-phtab')===PHOTO.tab;
    b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');
  }
  const ui=$('photo_ui');
  if(ui&&typeof ui.querySelectorAll==='function')for(const p of ui.querySelectorAll('[data-phpane]')){
    p.classList.toggle('on',p.getAttribute('data-phpane')===PHOTO.tab);
  }
}
function photoApplyPreview(){
  const gl=$('gl');
  if(gl&&gl.style)gl.style.filter=photoOpen?photoCssFilter():'';
  const vig=$('photo_vig');
  if(vig&&vig.style){
    const v=clamp(PHOTO.vig,0,80)/100;
    vig.style.opacity=photoOpen&&v>0?String(v):'0';
  }
  const grid=$('photo_grid');
  if(grid)grid.className='pgrid-'+(photoOpen?PHOTO.grid:'off');
  const crop=$('photo_crop');
  if(crop&&crop.style){
    const vw=typeof innerWidth==='number'?innerWidth:1280;
    const vh=typeof innerHeight==='number'?innerHeight:720;
    const r=photoCropRect(vw,vh,PHOTO.crop);
    if(PHOTO.crop==='full'){crop.style.display='none';}
    else{
      crop.style.display='block';
      crop.style.left=r.sx+'px';crop.style.top=r.sy+'px';
      crop.style.width=r.sw+'px';crop.style.height=r.sh+'px';
    }
  }
  const ui=$('photo_ui');
  if(ui&&ui.style)ui.style.display=(photoOpen&&PHOTO.ui)?'flex':'none';
  const sh=$('ph_show');
  if(sh&&sh.style)sh.style.display=(photoOpen&&!PHOTO.ui)?'block':'none';
  const hint=$('photo_hint');
  if(hint){
    hint.textContent=PHOTO.ui?'WASD/Space/Shift Move · Drag Look · Scroll FOV · [ / ] Presets · H Preview · Esc Exit':'Preview · [ / ] Presets · H Show UI · F2/Esc Exit';
    if(hint.classList&&typeof hint.classList.toggle==='function')hint.classList.toggle('ph-preview',!PHOTO.ui);
  }
  photoSetTab(PHOTO.tab);
  photoSyncUI();
}
function photoSyncUI(){
  const sv=(id,v,suf)=>{const l=$(id+'v');if(l)l.textContent=v+(suf||'');const el=$(id);if(el&&el.type==='range')el.value=v;};
  sv('ph_fov',Math.round(PHOTO.fov),'°');
  sv('ph_roll',Math.round(PHOTO.roll),'°');
  sv('ph_spd',Number(PHOTO.spd).toFixed(1),'×');
  sv('ph_tod',Math.round(PHOTO.tod*1000),'');
  const tl=$('ph_todv');if(tl&&typeof fmtTime==='function')tl.textContent=fmtTime(PHOTO.tod);
  sv('ph_brt',Math.round(PHOTO.brt),'%');
  sv('ph_con',Math.round(PHOTO.con),'%');
  sv('ph_sat',Math.round(PHOTO.sat),'%');
  sv('ph_vig',Math.round(PHOTO.vig),'%');
  const seg=(id,attr,val)=>{const b=$(id);if(b&&typeof b.querySelectorAll==='function')for(const el of b.querySelectorAll('['+attr+']')){const on=String(el.getAttribute(attr))===String(val);el.classList.toggle('on',on);el.setAttribute('aria-pressed',on?'true':'false');}};
  seg('ph_presets','data-pre',PHOTO.preset);
  seg('ph_crop','data-crop',PHOTO.crop);
  seg('ph_grid','data-grid',PHOTO.grid);
  seg('ph_filter','data-flt',PHOTO.filter);
  seg('ph_scale','data-sc',PHOTO.scale);
  const pt=$('ph_ptod');if(pt)pt.textContent='Time: '+(PHOTO.applyTod?'On':'Off');
  for(let i=0;i<3;i++){
    const lb=$('ph_sl'+i);
    if(lb){
      const filled=!!PHOTO.slots[i];
      lb.textContent='Slot '+(i+1)+(filled?' ★':' (empty)');
      if(lb.classList&&typeof lb.classList.toggle==='function'){
        lb.classList.toggle('on',PHOTO.preset==='slot'+i);
        lb.classList.toggle('empty',!filled);
      }
    }
  }
  const pb=$('ph_body');if(pb)pb.textContent='Body: '+(PHOTO.hidePlayer?'Off':'On');
  const st=$('ph_stamp');if(st)st.textContent='Stamp: '+(PHOTO.stamp?'On':'Off');
}
function photoResetCam(){
  if(!P)return;
  const s=PHOTO.save;
  PHOTO.yaw=s?s.yaw:P.yaw;
  PHOTO.pitch=s?s.pitch:P.pitch;
  PHOTO.roll=0;
  PHOTO.fov=s?s.curFov:(typeof FOVB==='number'?FOVB:75);
  PHOTO.x=P.x;PHOTO.y=P.y+(P.eyeY||1.62);PHOTO.z=P.z;
  PHOTO.dirty=true;
  photoSyncUI();
  photoRenderOnce();
}
function openPhoto(){
  if(photoOpen||!playing||!P||P.dead)return;
  if(typeof hidePause==='function')hidePause();
  if(typeof closeModal==='function')closeModal(true);
  if(typeof document!=='undefined'&&document.exitPointerLock)document.exitPointerLock();
  PHOTO.save={
    paused:!!paused,
    camMode:typeof camMode!=='undefined'?camMode:0,
    fov:camera?camera.fov:75,
    curFov:typeof curFov!=='undefined'?curFov:75,
    yaw:P.yaw,pitch:P.pitch,
    tod:typeof timeOfDay!=='undefined'?timeOfDay:0.25,
    pVis:(typeof pMesh!=='undefined'&&pMesh)?pMesh.visible:null
  };
  PHOTO.x=camera?camera.position.x:P.x;
  PHOTO.y=camera?camera.position.y:(P.y+1.62);
  PHOTO.z=camera?camera.position.z:P.z;
  PHOTO.yaw=camera?camera.rotation.y:P.yaw;
  PHOTO.pitch=camera?camera.rotation.x:P.pitch;
  PHOTO.roll=0;
  PHOTO.fov=camera?camera.fov:(typeof FOVB==='number'?FOVB:75);
  PHOTO.tod=((PHOTO.save.tod%1)+1)%1;
  PHOTO.hidePlayer=false;
  PHOTO.ui=true;
  PHOTO.drag=false;
  PHOTO.keys={};
  if(!PHOTO.slotsLoaded)photoLoadSlots();
  PHOTO.skyDirty=false;
  PHOTO.dirty=true;
  paused=true;
  photoOpen=true;
  if(typeof MB!=='undefined'){MB.l=false;MB.r=false;}
  if(typeof document!=='undefined'&&document.body&&document.body.classList&&typeof document.body.classList.toggle==='function'){
    document.body.classList.toggle('photo-on',true);
  }
  const ov=$('photo_ovl');if(ov)ov.style.display='block';
  photoApplyPreview();
  photoRenderOnce();
}
function closePhoto(){
  if(!photoOpen)return;
  photoOpen=false;
  PHOTO.drag=false;
  PHOTO.keys={};
  const s=PHOTO.save;PHOTO.save=null;
  const ov=$('photo_ovl');if(ov)ov.style.display='none';
  const gl=$('gl');if(gl&&gl.style)gl.style.filter='';
  if(typeof document!=='undefined'&&document.body&&document.body.classList&&typeof document.body.classList.toggle==='function'){
    document.body.classList.toggle('photo-on',false);
  }
  if(s){
    if(P){P.yaw=s.yaw;P.pitch=s.pitch;}
    if(typeof camMode!=='undefined')camMode=s.camMode;
    if(typeof curFov!=='undefined')curFov=s.curFov;
    if(typeof timeOfDay!=='undefined'){
      const changed=Math.abs(timeOfDay-s.tod)>1e-6;
      timeOfDay=s.tod;
      if(changed&&typeof updateSky==='function')updateSky(0);
    }
    if(typeof pMesh!=='undefined'&&pMesh&&s.pVis!==null)pMesh.visible=s.pVis;
    if(camera){
      camera.rotation.order='YXZ';
      camera.rotation.z=0;
      camera.fov=s.fov;
      if(typeof camera.updateProjectionMatrix==='function')camera.updateProjectionMatrix();
    }
    paused=s.paused;
  }
  PHOTO.skyDirty=false;
  PHOTO.dirty=false;
  if(typeof _pausedRendered!=='undefined')_pausedRendered=false;
  if(typeof updateCamera==='function'&&P)updateCamera();
  if(paused){if(typeof restorePause==='function')restorePause();}
  else if(typeof tryLock==='function'&&playing&&P&&!P.dead)tryLock();
}
function photoKey(e){
  if(!photoOpen)return false;
  const k=e.code;
  if(k==='KeyW'||k==='KeyA'||k==='KeyS'||k==='KeyD'||k==='Space'||k==='ShiftLeft'||k==='ShiftRight'||k==='ArrowUp'||k==='ArrowDown'||k==='ArrowLeft'||k==='ArrowRight'){
    PHOTO.keys[k]=true;
    if(e.preventDefault)e.preventDefault();
    return true;
  }
  if(k==='KeyH'&&!e.repeat){
    PHOTO.ui=!PHOTO.ui;photoApplyPreview();
    if(e.preventDefault)e.preventDefault();
    return true;
  }
  if((k==='BracketLeft'||k==='BracketRight')&&!e.repeat){
    photoCyclePreset(k==='BracketRight'?1:-1);
    if(e.preventDefault)e.preventDefault();
    return true;
  }
  return false;
}
function photoKeyUp(e){
  if(PHOTO.keys[e.code])delete PHOTO.keys[e.code];
}
function photoFlash(){
  const fl=$('photo_flash');
  if(!fl||!fl.style)return;
  fl.style.opacity='0.85';
  setTimeout(()=>{if(fl&&fl.style)fl.style.opacity='0';},110);
}
function photoCaptureCanvas(){
  const gl=$('gl');
  if(!gl||!renderer||typeof document==='undefined')return null;
  const basePR=Math.min(window.devicePixelRatio||1,2)*(typeof RES_SCALE==='number'?RES_SCALE:1);
  const targetPR=Math.min(basePR*(PHOTO.scale===2?2:1),3);
  const restorePR=PHOTO.scale===2&&Math.abs(targetPR-basePR)>0.01;
  try{
    if(restorePR&&typeof renderer.setPixelRatio==='function'){
      renderer.setPixelRatio(targetPR);
      renderer.setSize(window.innerWidth,window.innerHeight);
    }
    photoRenderOnce();
    const sw=gl.width|0,sh=gl.height|0;
    const r=photoCropRect(sw,sh,PHOTO.crop);
    const out=document.createElement('canvas');
    out.width=r.sw;out.height=r.sh;
    const ctx=out.getContext('2d');
    if(!ctx)return null;
    ctx.filter=photoCssFilter();
    ctx.drawImage(gl,r.sx,r.sy,r.sw,r.sh,0,0,r.sw,r.sh);
    ctx.filter='none';
    if(PHOTO.vig>0){
      const a=clamp(PHOTO.vig,0,80)/100;
      const cx=r.sw/2,cy=r.sh/2,rad=Math.hypot(cx,cy);
      const gr=ctx.createRadialGradient(cx,cy,rad*0.35,cx,cy,rad);
      gr.addColorStop(0,'rgba(0,0,0,0)');
      gr.addColorStop(1,'rgba(0,0,0,'+a.toFixed(2)+')');
      ctx.fillStyle=gr;ctx.fillRect(0,0,r.sw,r.sh);
    }
    if(PHOTO.stamp&&P){
      const fs=Math.max(12,Math.round(r.sh*0.022));
      ctx.font='bold '+fs+'px "Courier New", monospace';
      const txt='DINGLECRAFT · '+Math.floor(PHOTO.x)+' '+Math.floor(PHOTO.y)+' '+Math.floor(PHOTO.z);
      const tw=ctx.measureText(txt).width;
      const pad=Math.round(fs*0.6);
      ctx.fillStyle='rgba(0,0,0,0.45)';
      ctx.fillRect(r.sw-tw-pad*2.6,r.sh-fs-pad*2.2,tw+pad*1.6,fs+pad*1.2);
      ctx.fillStyle='rgba(255,255,255,0.9)';
      ctx.fillText(txt,r.sw-tw-pad*1.8,r.sh-pad*1.3);
    }
    return out;
  }finally{
    if(restorePR&&typeof renderer.setPixelRatio==='function'){
      renderer.setPixelRatio(basePR);
      renderer.setSize(window.innerWidth,window.innerHeight);
      photoRenderOnce();
    }
  }
}
function photoExport(fmt){
  if(!photoOpen)return;
  photoFlash();
  const out=photoCaptureCanvas();
  if(!out){if(typeof showToast==='function')showToast('Capture failed in this browser');return;}
  const stamp=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
  if(fmt==='copy'){
    if(typeof navigator!=='undefined'&&navigator.clipboard&&typeof ClipboardItem==='function'&&out.toBlob){
      out.toBlob(async blob=>{
        try{
          if(!blob)throw new Error('empty');
          await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
          showToast('📸 Copied photo to clipboard');
        }catch(e){showToast('Clipboard copy blocked — use Save PNG/WebP');}
      },'image/png');
    }else showToast('Clipboard image copy unavailable — use Save PNG/WebP');
    return;
  }
  const mime=fmt==='webp'?'image/webp':'image/png';
  const ext=fmt==='webp'?'webp':'png';
  const q=fmt==='webp'?0.92:undefined;
  const dl=url=>{
    const a=document.createElement('a');
    a.href=url;a.download='dinglecraft-photo-'+stamp+'.'+ext;
    if(document.body&&document.body.appendChild)document.body.appendChild(a);
    a.click();
    if(a.remove)a.remove();
    showToast('📸 Saved '+a.download+(PHOTO.scale===2?' (2×)':''));
  };
  if(out.toBlob){
    out.toBlob(blob=>{
      if(!blob){showToast('Export failed');return;}
      const u=URL.createObjectURL(blob);
      dl(u);setTimeout(()=>URL.revokeObjectURL(u),4000);
    },mime,q);
  }else if(out.toDataURL)dl(out.toDataURL(mime,q));
}
{
  const on=(id,fn)=>{const b=$(id);if(b)b.onclick=fn;};
  on('p_photo',()=>{openPhoto();if(typeof playS==='function')playS('click');});
  on('ph_close',()=>{closePhoto();if(typeof playS==='function')playS('click');});
  on('ph_reset',()=>{photoResetCam();if(typeof playS==='function')playS('click');});
  on('ph_hide',()=>{PHOTO.ui=false;photoApplyPreview();});
  on('ph_show',()=>{PHOTO.ui=true;photoApplyPreview();});
  {const tabs=$('ph_tabs');if(tabs&&typeof tabs.querySelectorAll==='function')for(const tb of tabs.querySelectorAll('[data-phtab]')){tb.onclick=()=>{photoSetTab(tb.getAttribute('data-phtab'));if(typeof playS==='function')playS('click');};}}
  on('ph_png',()=>photoExport('png'));
  on('ph_webp',()=>photoExport('webp'));
  on('ph_copy',()=>photoExport('copy'));
  on('ph_body',()=>{
    PHOTO.hidePlayer=!PHOTO.hidePlayer;
    if(typeof pMesh!=='undefined'&&pMesh)pMesh.visible=!PHOTO.hidePlayer;
    photoSyncUI();photoRenderOnce();
  });
  on('ph_stamp',()=>{PHOTO.preset='custom';PHOTO.stamp=!PHOTO.stamp;photoSyncUI();});
  on('ph_ptod',()=>{PHOTO.applyTod=!PHOTO.applyTod;photoSyncUI();if(typeof playS==='function')playS('click');});
  for(let i=0;i<3;i++){
    const idx=i;
    on('ph_sl'+idx,()=>{if(!photoApplyPreset('slot'+idx)&&typeof showToast==='function')showToast('Slot '+(idx+1)+' is empty — click Save first');else if(typeof playS==='function')playS('click');});
    on('ph_sv'+idx,()=>{photoSaveSlot(idx);if(typeof playS==='function')playS('click');});
    on('ph_cl'+idx,()=>{photoClearSlot(idx);if(typeof playS==='function')playS('click');});
  }
  const bindSl=(id,fn)=>{const el=$(id);if(el&&el.addEventListener)el.addEventListener('input',e=>{fn(+e.target.value);photoApplyPreview();});};
  bindSl('ph_fov',v=>{PHOTO.preset='custom';PHOTO.fov=clamp(v,25,110);PHOTO.dirty=true;photoRenderOnce();});
  bindSl('ph_roll',v=>{PHOTO.preset='custom';PHOTO.roll=clamp(v,-30,30);PHOTO.dirty=true;photoRenderOnce();});
  bindSl('ph_spd',v=>{PHOTO.spd=clamp(v,0.5,3);});
  bindSl('ph_tod',v=>{
    PHOTO.tod=clamp(v/1000,0,1);
    if(typeof timeOfDay!=='undefined'){
      const base=PHOTO.save?Math.floor(PHOTO.save.tod):Math.floor(timeOfDay);
      timeOfDay=base+PHOTO.tod;PHOTO.skyDirty=true;photoRenderOnce();
    }
  });
  bindSl('ph_brt',v=>{PHOTO.preset='custom';PHOTO.brt=clamp(v,70,140);});
  bindSl('ph_con',v=>{PHOTO.preset='custom';PHOTO.con=clamp(v,70,150);});
  bindSl('ph_sat',v=>{PHOTO.preset='custom';PHOTO.sat=clamp(v,0,180);});
  bindSl('ph_vig',v=>{PHOTO.preset='custom';PHOTO.vig=clamp(v,0,80);});
  const bindSeg=(id,attr,fn)=>{const b=$(id);if(b&&typeof b.querySelectorAll==='function')for(const el of b.querySelectorAll('['+attr+']')){el.onclick=()=>{fn(el.getAttribute(attr));photoApplyPreview();if(typeof playS==='function')playS('click');};}};
  bindSeg('ph_presets','data-pre',v=>{photoApplyPreset(v,true);});
  bindSeg('ph_crop','data-crop',v=>{PHOTO.preset='custom';PHOTO.crop=v;});
  bindSeg('ph_grid','data-grid',v=>{PHOTO.preset='custom';PHOTO.grid=v;});
  bindSeg('ph_filter','data-flt',v=>{PHOTO.preset='custom';PHOTO.filter=v;});
  bindSeg('ph_scale','data-sc',v=>{PHOTO.scale=+v===2?2:1;});
  const ov=$('photo_ovl');
  if(ov&&ov.addEventListener){
    ov.addEventListener('pointerdown',e=>{
      if(e.target&&e.target.closest&&e.target.closest('#photo_ui'))return;
      PHOTO.drag=true;PHOTO.lx=e.clientX;PHOTO.ly=e.clientY;
    });
    addEventListener('pointermove',e=>{
      if(!photoOpen||!PHOTO.drag)return;
      const dx=e.clientX-PHOTO.lx,dy=e.clientY-PHOTO.ly;
      PHOTO.lx=e.clientX;PHOTO.ly=e.clientY;
      PHOTO.yaw-=dx*0.0045;
      PHOTO.pitch=clamp(PHOTO.pitch-dy*0.0045,-1.52,1.52);
      PHOTO.dirty=true;photoRenderOnce();
    });
    addEventListener('pointerup',()=>{PHOTO.drag=false;});
    ov.addEventListener('wheel',e=>{
      if(!photoOpen)return;
      if(e.target&&e.target.closest&&e.target.closest('#photo_ui'))return;
      e.preventDefault();
      PHOTO.fov=clamp(PHOTO.fov+(e.deltaY>0?3:-3),25,110);
      photoSyncUI();photoRenderOnce();
    },{passive:false});
  }
  addEventListener('resize',()=>{if(photoOpen)photoApplyPreview();});
}
