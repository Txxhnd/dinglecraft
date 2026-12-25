/* PART 32 — settings panel (tabbed: Graphics, Controls, Audio, Access & HUD) */
let setOpen=false,_setTab='gfx';
const A11Y={hc:false,rm:false,bt:false,xh:1};
const GFX={preset:'balanced',shq:0,ao:2,tlit:6,brt:1.0,fog:2,cld:2,wth:2,lod:1,wat:1,fps:0,aa:1,msaa:1};
const GFX_PRESETS={
  laptop:{rd:5,res:0.75,shq:0,ao:1,tlit:2,fog:1,cld:1,wth:0,lod:0,wat:0,veg:false,sh:false,aa:0,fps:60,msaa:0},
  fast:{rd:5,res:0.75,shq:0,ao:1,tlit:2,fog:1,cld:1,wth:0,lod:0,wat:0,veg:false,sh:false,aa:0,fps:0,msaa:0},
  balanced:{rd:8,res:1.0,shq:2,ao:2,tlit:6,fog:2,cld:2,wth:2,lod:1,wat:1,veg:false,sh:false,aa:1,fps:0,msaa:1},
  fancy:{rd:10,res:1.0,shq:2,ao:2,tlit:6,fog:2,cld:2,wth:2,lod:2,wat:1,veg:true,sh:true,aa:1,fps:0,msaa:1}
};
function lodScale(){
  const lv=typeof GFX!=='undefined'&&GFX.lod!==undefined?(GFX.lod|0):1;
  return lv===0?0.72:(lv>=2?1.4:1.0);
}
let _lowPowerCache=null;
function isLowPowerGPU(){
  if(_lowPowerCache!==null)return _lowPowerCache;
  let low=false;
  try{
    if(typeof navigator!=='undefined'&&navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)low=true;
    if(!low&&typeof document!=='undefined'&&document.createElement){
      const c=document.createElement('canvas');
      const gl=c.getContext&&(c.getContext('webgl')||c.getContext('experimental-webgl'));
      if(gl){
        const ext=gl.getExtension&&gl.getExtension('WEBGL_debug_renderer_info');
        const r=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||''):String(gl.getParameter(gl.RENDERER)||'');
        if(/intel\s*(hd|uhd|iris)|swiftshader|llvmpipe|software|angle.*intel/i.test(r))low=true;
        const lose=gl.getExtension&&gl.getExtension('WEBGL_lose_context');
        if(lose&&lose.loseContext)lose.loseContext();
      }
    }
  }catch(e){}
  _lowPowerCache=low;
  return low;
}
function applyGfxSettings(opts){
  opts=opts||{};
  if(typeof matWat!=='undefined'&&matWat){
    const tr=!!GFX.wat;
    if(typeof VO!=='undefined'&&VO.watU&&VO.watU.uVoWatTrans)VO.watU.uVoWatTrans.value=tr?1.0:0.0;
    if(matWat.transparent!==tr){
      matWat.transparent=tr;
      matWat.opacity=tr?0.78:1.0;
      matWat.depthWrite=!tr;
      matWat.needsUpdate=true;
    }
  }
  if(typeof SHD!=='undefined'&&SHD.mat&&SHD.mat.uniforms&&SHD.mat.uniforms.uAA){
    SHD.mat.uniforms.uAA.value=GFX.aa?1.0:0.0;
  }
  if(opts.remeshAO&&typeof setAOMode==='function')setAOMode(GFX.ao);
  else if(typeof AO_CURVES!=='undefined')AO_CURVE=AO_CURVES[clamp(GFX.ao|0,0,2)];
  if(typeof applyShadows==='function')applyShadows(SHD.on||GFX.shq>0);
  if(typeof cloudG!=='undefined'&&cloudG)cloudG.visible=(GFX.cld>0&&ugT<0.92);
  if(typeof _syncDecFade==='function'){
    const decMax=Math.max(2,Math.min(RD,Math.floor(RD*0.72*lodScale())));
    _syncDecFade(decMax);
  }
  if(typeof _ucPending!=='undefined')_ucPending=true;
  if(typeof _pausedRendered!=='undefined')_pausedRendered=false;
}
function applyGfxPreset(name,skipSave){
  const p=GFX_PRESETS[name];
  if(!p){GFX.preset='custom';return;}
  const prevAO=GFX.ao;
  GFX.preset=name;
  GFX.shq=p.shq;GFX.ao=p.ao;GFX.tlit=p.tlit;GFX.fog=p.fog;GFX.cld=p.cld;GFX.wth=p.wth;GFX.lod=p.lod;GFX.wat=p.wat;GFX.aa=p.aa;
  if(p.fps!==undefined)GFX.fps=p.fps;
  if(p.msaa!==undefined)GFX.msaa=p.msaa?1:0;
  if(typeof setRD==='function')setRD(p.rd,true);
  if(typeof setResScale==='function')setResScale(p.res);
  if(typeof setVegSway==='function')setVegSway(p.veg);
  if(typeof setShaders==='function')setShaders(p.sh);
  applyGfxSettings({remeshAO:prevAO!==GFX.ao});
  syncSetUI();
  if(!skipSave&&typeof saveSettings==='function')saveSettings();
}
function gfxLoadEstimate(){
  let score=0;
  score+=(RD>=16?4:(RD>=11?2:(RD>=7?1:0)));
  score+=(RES_SCALE>=0.95?1:0);
  score+=(GFX.shq>=3?3:(GFX.shq===2?2:(GFX.shq===1?1:0)));
  score+=(SHD.on?2:0)+(vegSway?1:0)+(GFX.wth>=2?1:0)+(GFX.tlit>=6?1:0)+(GFX.lod>=2?1:0);
  if(score>=7)return {cls:'heavy',txt:'Load: Heavy'};
  if(score>=4)return {cls:'med',txt:'Load: Medium'};
  return {cls:'light',txt:'Load: Light'};
}
function resetGfxDefaults(){
  GFX.brt=1.0;GFX.fps=0;
  applyGfxPreset('balanced');
  showToast('Graphics settings reset to Balanced');
}
function applyA11y(){
  REDUCED_MOTION=!!A11Y.rm;
  if(typeof document==='undefined'||!document.body||!document.body.classList||typeof document.body.classList.toggle!=='function')return;
  document.body.classList.toggle('a11y-hc',!!A11Y.hc);
  document.body.classList.toggle('a11y-rm',!!A11Y.rm);
  document.body.classList.toggle('a11y-txt',!!A11Y.bt);
  if(typeof uiSetVar==='function')uiSetVar('--xhair-s',A11Y.xh||1);
}
function setTab(k){
  _setTab=k||'gfx';
  const tabs=$('s_tabs');
  if(tabs&&typeof tabs.querySelectorAll==='function')for(const b of tabs.querySelectorAll('[data-stab]')){
    const on=b.getAttribute('data-stab')===_setTab;
    b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');
  }
  const st=$('settings');
  if(st&&typeof st.querySelectorAll==='function')for(const p of st.querySelectorAll('[data-spane]')){
    p.classList.toggle('on',p.getAttribute('data-spane')===_setTab);
  }
}
const _KB_GROUPS=[
  ['Movement',['fwd','back','left','right','jump','sneak','sprint']],
  ['Inventory & World',['inv','drop','sort','pow']],
  ['Camera & Tools',['cam','zoom','photo','debug']]
];
function syncKbUI(){
  const box=$('s_kb');if(!box||typeof KEYBIND_LABELS==='undefined')return;
  const lblMap=new Map(KEYBIND_LABELS);
  box.innerHTML='';
  for(const [grp,keys] of _KB_GROUPS){
    const hd=document.createElement('div');hd.className='kbgrp';hd.textContent=grp;
    box.appendChild(hd);
    const grid=document.createElement('div');grid.className='kbgrid';
    for(const act of keys){
      const lbl=lblMap.get(act);if(!lbl)continue;
      const custom=typeof KEYBINDS_DEF!=='undefined'&&KEYBINDS[act]!==KEYBINDS_DEF[act];
      const row=document.createElement('div');row.className='kbrow'+(custom?' mod':'');
      const sp=document.createElement('span');sp.textContent=lbl;row.appendChild(sp);
      const btns=document.createElement('div');btns.className='kbbtns';
      const btn=document.createElement('button');btn.className='mc-btn'+(custom?' mod':'');
      btn.textContent=kbLabel(KEYBINDS[act]);
      btn.title=custom?('Default: '+kbLabel(KEYBINDS_DEF[act])):'Click to rebind';
      btn.onclick=()=>{playS('click');kbStartBind(act,btn);};
      btns.appendChild(btn);
      if(custom){
        const rst=document.createElement('button');rst.className='mc-btn kbrst';
        rst.textContent='↺';rst.title='Reset '+lbl+' to '+kbLabel(KEYBINDS_DEF[act]);
        rst.onclick=()=>{KEYBINDS[act]=KEYBINDS_DEF[act];if(typeof saveSettings==='function')saveSettings();syncKbUI();playS('click');};
        btns.appendChild(rst);
      }
      row.appendChild(btns);grid.appendChild(row);
    }
    box.appendChild(grid);
  }
}
function syncSetUI(){
  const t=(id,txt)=>{const b=$(id);if(b)b.textContent=txt;};
  t('p_sound','Sound: '+(soundOn?'On':'Off'));
  t('p_music','World Music: '+(musicOn?'On':'Off'));
  t('p_bright','Fullbright: '+(fullbright?'On':'Off'));
  t('s_shaders','✨ Shaders: '+(SHD.on?'On':'Off'));
  t('s_aa','FXAA: '+(GFX.aa?'On':'Off'));
  t('s_msaa','MSAA: '+(GFX.msaa?'On':'Off')+' (reload)');
  t('s_wat','Water: '+(GFX.wat?'Translucent':'Fast'));
  t('s_vegsway','🌿 Veg Sway: '+(vegSway?'On':'Off'));
  t('s_lock','Mouse Capture: '+(usePLock?'On':'Off'));
  t('s_invy','Invert Y-Axis: '+(INVERT_Y?'On':'Off'));
  t('s_tsnk','Toggle Sneak: '+(TOGGLE_SNEAK?'On':'Off'));
  t('s_touch','Touch UI: '+(TOUCH_MODE==='on'?'On':(TOUCH_MODE==='off'?'Off':'Auto')));
  t('s_hcon','High Contrast: '+(A11Y.hc?'On':'Off'));
  t('s_rmot','Reduced Motion: '+(A11Y.rm?'On':'Off'));
  t('s_bigtxt','Larger HUD Text: '+(A11Y.bt?'On':'Off'));
  t('s_gpinfo',GP.connected?('Controller: '+GP.id.slice(0,36)):'Controller: None detected (press any button)');
  {const gd=$('s_gpdot');if(gd&&gd.classList&&typeof gd.classList.toggle==='function')gd.classList.toggle('on',!!GP.connected);}
  uiSyncSetUI();
  const rv=$('p_rdv');if(rv)rv.textContent=RD;
  const rr=$('p_rd');if(rr)rr.value=RD;
  const fv=$('s_fov');if(fv)fv.value=FOVB;const fl=$('s_fovv');if(fl)fl.textContent=FOVB;
  const sl=(id,v)=>{const r=$(id);if(r)r.value=v;const l=$(id+'v');if(l)l.textContent=v;};
  const pn=$('s_pname');if(pn&&document.activeElement!==pn)pn.value=PNAME;
  sl('s_res',Math.round(RES_SCALE*100));
  sl('s_brt',Math.round(GFX.brt*100));
  sl('s_sens',Math.round(MSENS*100));
  sl('s_csmooth',Math.round(CAM_SMOOTH*100));
  sl('s_sfx',Math.round(SFXVOL*100));sl('s_mus',Math.round(MUSVOL*100));
  const seg=(id,attr,val)=>{const b=$(id);if(b&&typeof b.querySelectorAll==='function')for(const el of b.querySelectorAll('['+attr+']')){const on=String(el.getAttribute(attr))===String(val);el.classList.toggle('on',on);el.setAttribute('aria-pressed',on?'true':'false');}};
  seg('s_preset','data-pre',GFX.preset);
  seg('s_fps','data-fps',GFX.fps);
  seg('s_shq','data-shq',GFX.shq);
  seg('s_ao','data-ao',GFX.ao);
  seg('s_tlit','data-tlit',GFX.tlit);
  seg('s_fog','data-fog',GFX.fog);
  seg('s_cld','data-cld',GFX.cld);
  seg('s_wth','data-wth',GFX.wth);
  seg('s_lod','data-lod',GFX.lod);
  seg('s_perf','data-perf',PERF_MODE);
  seg('s_xhair','data-xh',A11Y.xh);
  const ld=$('s_gfxload');
  if(ld){const est=gfxLoadEstimate();ld.textContent=est.txt;ld.className='gfx-load '+est.cls;}
  syncKbUI();
  if(typeof grApplyUI==='function')grApplyUI();
}
function openSet(){setOpen=true;setTab(_setTab);syncSetUI();const el=$('settings');if(el)el.style.display='flex';}
function closeSet(noBack){_kbListen=null;setOpen=false;const el=$('settings');if(el)el.style.display='none';if(!noBack&&playing)restorePause();}
{
  const b=$('p_settings');if(b)b.onclick=()=>{hidePause();openSet();playS('click');};
  const c=$('s_close');if(c)c.onclick=()=>{closeSet();};
  const tabs=$('s_tabs');
  if(tabs&&typeof tabs.querySelectorAll==='function')for(const tb of tabs.querySelectorAll('[data-stab]')){
    tb.onclick=()=>{setTab(tb.getAttribute('data-stab'));playS('click');};
  }
  const fv=$('s_fov');if(fv&&fv.addEventListener)fv.addEventListener('input',e=>{FOVB=clamp(+e.target.value|0,50,110);const l=$('s_fovv');if(l)l.textContent=FOVB;saveSettings();});
  const slide=(id,f)=>{const r=$(id);if(r&&r.addEventListener)r.addEventListener('input',e=>{const v=+e.target.value;f(v);const l=$(id+'v');if(l)l.textContent=v;saveSettings();});};
  {const pn=$('s_pname');if(pn&&pn.addEventListener)pn.addEventListener('change',()=>{if(!pnSet(pn.value)){if(pnClean(pn.value))showToast('Pick another name: 2 or more letters, and not an AI player\u2019s name');pn.value=PNAME;}});}
  slide('s_res',v=>{GFX.preset='custom';setResScale(v/100);syncSetUI();});
  slide('s_brt',v=>{GFX.brt=clamp(v/100,0.8,1.4);});
  slide('s_sens',v=>{MSENS=clamp(v/100,0.1,3);});
  slide('s_csmooth',v=>{CAM_SMOOTH=clamp(v/100,0,0.8);});
  slide('s_sfx',v=>{SFXVOL=clamp(v/100,0,1);acVol();});
  slide('s_mus',v=>{MUSVOL=clamp(v/100,0,1);acVol();});
  const bindSeg=(id,attr,fn)=>{const b=$(id);if(b&&typeof b.querySelectorAll==='function')for(const el of b.querySelectorAll('['+attr+']')){el.onclick=()=>{fn(el.getAttribute(attr));syncSetUI();saveSettings();playS('click');};}};
  bindSeg('s_preset','data-pre',v=>{if(v!=='custom')applyGfxPreset(v,true);});
  bindSeg('s_fps','data-fps',v=>{GFX.fps=+v|0;});
  bindSeg('s_shq','data-shq',v=>{GFX.preset='custom';GFX.shq=clamp(+v|0,0,3);applyGfxSettings();});
  bindSeg('s_ao','data-ao',v=>{GFX.preset='custom';GFX.ao=clamp(+v|0,0,2);applyGfxSettings({remeshAO:true});});
  bindSeg('s_tlit','data-tlit',v=>{GFX.preset='custom';GFX.tlit=clamp(+v|0,0,6);});
  bindSeg('s_fog','data-fog',v=>{GFX.preset='custom';GFX.fog=clamp(+v|0,0,2);});
  bindSeg('s_cld','data-cld',v=>{GFX.preset='custom';GFX.cld=clamp(+v|0,0,2);applyGfxSettings();});
  bindSeg('s_wth','data-wth',v=>{GFX.preset='custom';GFX.wth=clamp(+v|0,0,2);});
  bindSeg('s_lod','data-lod',v=>{GFX.preset='custom';GFX.lod=clamp(+v|0,0,2);applyGfxSettings();});
  const aa=$('s_aa');if(aa)aa.onclick=()=>{GFX.preset='custom';GFX.aa=GFX.aa?0:1;applyGfxSettings();syncSetUI();saveSettings();playS('click');};
  const ms=$('s_msaa');if(ms)ms.onclick=()=>{GFX.preset='custom';GFX.msaa=GFX.msaa?0:1;syncSetUI();saveSettings();playS('click');showToast('Reload page to apply Hardware MSAA');};
  const wt=$('s_wat');if(wt)wt.onclick=()=>{GFX.preset='custom';GFX.wat=GFX.wat?0:1;applyGfxSettings();syncSetUI();saveSettings();playS('click');};
  const grst=$('s_gfx_reset');if(grst)grst.onclick=()=>{resetGfxDefaults();playS('click');};
  const sh=$('s_shaders');if(sh)sh.onclick=()=>{GFX.preset='custom';setShaders(!SHD.on);syncSetUI();saveSettings();playS('click');
    showToast(SHD.on?'✨ Fancy mode engaged':'Back to honest pixels');};
  const vs=$('s_vegsway');if(vs)vs.onclick=()=>{GFX.preset='custom';setVegSway(!vegSway);syncSetUI();saveSettings();playS('click');
    showToast(vegSway?'🌿 Gentle breeze enabled':'Static classic foliage');};
  const lk=$('s_lock');if(lk)lk.onclick=()=>{setLock(!usePLock);syncSetUI();saveSettings();playS('click');
    showToast(usePLock?'Mouse captured while playing (the browser will show its ESC note)':'Free-range mouse: no capture, no browser banner');};
  const iy=$('s_invy');if(iy)iy.onclick=()=>{INVERT_Y=!INVERT_Y;syncSetUI();saveSettings();playS('click');};
  const ts=$('s_tsnk');if(ts)ts.onclick=()=>{TOGGLE_SNEAK=!TOGGLE_SNEAK;_sneakTog=false;syncSetUI();saveSettings();playS('click');};
  const tc=$('s_touch');if(tc)tc.onclick=()=>{TOUCH_MODE=TOUCH_MODE==='auto'?'on':(TOUCH_MODE==='on'?'off':'auto');applyTouchMode();syncSetUI();saveSettings();playS('click');};
  const kr=$('s_kb_reset');if(kr)kr.onclick=()=>{kbReset();playS('click');showToast('Keybindings reset to defaults');};
  const hc=$('s_hcon');if(hc)hc.onclick=()=>{A11Y.hc=!A11Y.hc;applyA11y();syncSetUI();saveSettings();playS('click');};
  const rm=$('s_rmot');if(rm)rm.onclick=()=>{A11Y.rm=!A11Y.rm;if(A11Y.rm&&vegSway)setVegSway(false);applyA11y();syncSetUI();saveSettings();playS('click');};
  const bt=$('s_bigtxt');if(bt)bt.onclick=()=>{A11Y.bt=!A11Y.bt;applyA11y();syncSetUI();saveSettings();playS('click');};
  const pf=$('s_perf');if(pf&&typeof pf.querySelectorAll==='function')for(const el of pf.querySelectorAll('[data-perf]')){
    el.onclick=()=>{PERF_MODE=+el.getAttribute('data-perf')|0;syncSetUI();saveSettings();playS('click');};
  }
  const xh=$('s_xhair');if(xh&&typeof xh.querySelectorAll==='function')for(const el of xh.querySelectorAll('[data-xh]')){
    el.onclick=()=>{A11Y.xh=+el.getAttribute('data-xh')||1;applyA11y();syncSetUI();saveSettings();playS('click');};
  }
  try{if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches){A11Y.rm=true;applyA11y();}}catch(e){}
}

