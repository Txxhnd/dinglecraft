/* ----- boot + main loop ----- */
let autoT=0,lastT=0,_lastVig=-1,_lastWov=-1,_pausedRendered=false;
let vegSway=false,RES_SCALE=1;
const _vegU={uVegT:{value:0},uVegOn:{value:0},uDecStart:{value:52.0},uDecEnd:{value:84.0}};
function setVegSway(on){vegSway=!!on;_vegU.uVegOn.value=vegSway?1.0:0.0;}
function setResScale(v){
  RES_SCALE=clamp(+v||1,0.5,1);
  if(renderer&&typeof renderer.setPixelRatio==='function'){
    const pr=Math.min(window.devicePixelRatio||1,2)*RES_SCALE;
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth,window.innerHeight);
    if(SHD.rt){SHD.rt.setSize(Math.round(window.innerWidth*RES_SCALE),Math.round(window.innerHeight*RES_SCALE));}
  }
}
function boot(){
  let wantMsaa=true;
  try{
    const raw=typeof localStorage!=='undefined'?localStorage.getItem('vx_vox_settings'):null;
    const saved=raw?JSON.parse(raw):null;
    if(saved&&saved.gfx&&saved.gfx.msaa!==undefined)wantMsaa=!!saved.gfx.msaa;
    else if(typeof isLowPowerGPU==='function'&&typeof uiLive==='function'&&uiLive())wantMsaa=!isLowPowerGPU();
  }catch(e){}
  renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:wantMsaa,stencil:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(window.innerWidth,window.innerHeight);
  camera=new THREE.PerspectiveCamera(75,window.innerWidth/window.innerHeight,0.08,1200);
  camera.rotation.order='YXZ';
  scene=new THREE.Scene();
  scene.add(camera);
  if(typeof installSoftShadowShader==='function')installSoftShadowShader();
  buildAtlas();
  matOp=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true});
  if(typeof voEnhanceBlockMat==='function'){
    voEnhanceBlockMat(matOp,'opaque');
  }else{
    matOp.customProgramCacheKey=()=>'dc_op_greedy_v1';
    matOp.onBeforeCompile=(sh)=>{
      sh.vertexShader='attribute vec2 aTile;\nvarying vec2 vTile;\n'+sh.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvTile=aTile;'
      );
      sh.fragmentShader='varying vec2 vTile;\n'+sh.fragmentShader.replace(
        '#include <map_fragment>',
        '#ifdef USE_MAP\n'+
        '\tvec2 dcUv = vTile.x > 0.5 ? vec2( floor( vTile.x - 0.5 ) * 0.03125, 1.0 - floor( vTile.y + 0.5 ) * 0.03125 ) + 0.00048828125 + fract( vUv ) * 0.0302734375 : vUv;\n'+
        '\tvec4 texelColor = texture2D( map, dcUv );\n'+
        '\ttexelColor = mapTexelToLinear( texelColor );\n'+
        '\tdiffuseColor *= texelColor;\n'+
        '#endif'
      );
    };
  }
  matCut=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,alphaTest:0.5,side:THREE.DoubleSide});
  if(typeof voEnhanceBlockMat==='function'){
    voEnhanceBlockMat(matCut,'cutout');
  }else{
    matCut.customProgramCacheKey=()=>'dc_cut_v2';
    matCut.onBeforeCompile=(sh)=>{
      sh.uniforms.uVegT=_vegU.uVegT;
      sh.uniforms.uVegOn=_vegU.uVegOn;
      sh.vertexShader='attribute float aVeg;uniform float uVegT;uniform float uVegOn;\n'+sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nif(uVegOn>0.5&&aVeg>0.0){vec4 wp=modelMatrix*vec4(transformed,1.0);float vLod=1.0-smoothstep(32.0,64.0,length(cameraPosition-wp.xyz));float sw=sin(uVegT*1.9+wp.x*1.3+wp.z*1.1)*0.048*aVeg*vLod;transformed.x+=sw;transformed.z+=sw*0.6;}'
      );
    };
  }
  matDec=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,alphaTest:0.5,side:THREE.DoubleSide});
  if(typeof voEnhanceBlockMat==='function'){
    voEnhanceBlockMat(matDec,'decor');
  }else{
    matDec.customProgramCacheKey=()=>'dc_dec_v2';
    matDec.onBeforeCompile=(sh)=>{
      sh.uniforms.uVegT=_vegU.uVegT;
      sh.uniforms.uVegOn=_vegU.uVegOn;
      sh.uniforms.uDecStart=_vegU.uDecStart;
      sh.uniforms.uDecEnd=_vegU.uDecEnd;
      sh.vertexShader='attribute float aVeg;uniform float uVegT;uniform float uVegOn;uniform float uDecStart;uniform float uDecEnd;\n'+sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvec4 wpDec=modelMatrix*vec4(transformed,1.0);float cDist=length(cameraPosition-wpDec.xyz);float d0=max(uDecStart,24.0);float d1=max(uDecEnd,d0+18.0);float decFade=cDist>d0?(1.0-smoothstep(d0,d1,cDist)):1.0;if(decFade<0.999){transformed.y-=(1.0-decFade)*1.05;}if(uVegOn>0.5&&aVeg>0.0){float vLod=1.0-smoothstep(32.0,64.0,cDist);float sw=sin(uVegT*1.9+wpDec.x*1.3+wpDec.z*1.1)*0.048*aVeg*vLod*decFade;transformed.x+=sw;transformed.z+=sw*0.6;}'
      );
    };
  }
  matWat=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,transparent:true,opacity:0.72,depthWrite:false});
  if(typeof voEnhanceWaterMat==='function')voEnhanceWaterMat(matWat);
  setupSky();setupTorchLights();
  if(renderer&&typeof renderer.compile==='function'&&typeof uiLive==='function'&&uiLive()){
    try{renderer.compile(scene,camera);}catch(e){}
  }
  buildHotbar();setupInput();wireMenus();
  if(typeof voWireShowcaseBtn==='function')voWireShowcaseBtn();
  addEventListener('resize',()=>{
    _pausedRendered=false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)*RES_SCALE);
    renderer.setSize(window.innerWidth,window.innerHeight);
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    if(SHD.rt){const rw=Math.max(1,Math.round(window.innerWidth*RES_SCALE)),rh=Math.max(1,Math.round(window.innerHeight*RES_SCALE));
      SHD.rt.setSize(rw,rh);SHD.mat.uniforms.uR.value.set(rw,rh);}
  });
  $('title').style.display='flex';
  refreshWorldList();
  mgBoot();
  if(typeof DC_RT!=='undefined'){
    DC_RT.errors.installGlobalGuards();
    DC_RT.state.bind({
      getPlaying:()=>playing,getPaused:()=>paused,getDim:()=>DIM,getSeed:()=>SEED,
      getWorldName:()=>WORLD.name,getChunkCount:()=>chunks.size,getEntityCount:()=>entities.length
    });
  }
  if(typeof document!=='undefined'&&document.addEventListener){
    const flushSave=()=>{if(playing&&P&&!paused)saveToStorage(WORLD.name,true);};
    document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave();});
    if(typeof addEventListener==='function'){
      addEventListener('pagehide',flushSave);
      addEventListener('beforeunload',flushSave);
    }
  }
  setInterval(()=>{if(paused||(typeof document!=='undefined'&&document.hidden))return;musicTick();},300);
  requestAnimationFrame(frame);
}
function stepSimulation(dt){
  if(!playing||!P)return;
  if(typeof photoOpen!=='undefined'&&photoOpen){photoTick(dt);return;}
  pollGamepad(dt);
  if(!paused){
    if(GR.dayCycle)timeOfDay+=dt/DAY_LEN;
    drainLook(dt);
    updatePlayer(dt);
    updateEntities(dt);
    mobsTick(dt);
    furnaceTick(dt);
    updateChunks();
    /* footsteps */
    const hv=Math.hypot(P.vx,P.vz);
    if(P.onGround&&hv>1.5){stepAcc+=dt*hv;if(stepAcc>2.4){stepAcc=0;playSStep();}}
    autoT+=dt;
    if(autoT>60){autoT=0;saveToStorage(WORLD.name,true);}
    if(MODAL.kind==='furnace'&&frameCount%10===0)redrawModal();
  }
  updateDisaster(paused?0:dt);
  if(playing&&!paused)updateStocks(dt);
  trickFrame(paused?0:dt);
  if(playing&&!paused){if(DIM==='over'){processVillages(dt);processParks(dt);processWD(dt);processCells(dt);tickTitans(dt);processRoosts(dt);tickMalg(dt);tickCompass(dt);}tickSpawners(dt);updateBossBar();updateXPHud();tickFlow(dt);tickLeafDecay(dt);updateArmorHud();tickDragons(dt);tickTrail(dt);tickBPass(dt);updateCut(dt);tickWin(dt);tickNuke(dt);tickMega(dt);tickTerr(dt);tickXray(dt);tickGadgets(dt);tickBig(dt);tickDisp(dt);tickLawns(dt);tickCine(dt);tickSnail(dt);tickScare(dt);tickHorror(dt);processNether(dt);processAether(dt);processPuppet(dt);tickPortal(dt);tickBots(dt);tickPCompass(dt);processCrea(dt);}
}
function renderFrame(dt){
  if(!playing||!P)return;
  if(typeof photoOpen!=='undefined'&&photoOpen)return;
  if(!paused){
    _pausedRendered=false;
    updateSky(dt);
    if(vegSway)_vegU.uVegT.value+=dt;
    if(typeof voFrame==='function')voFrame(dt);
    updateTorchLights();
    updateHand(dt);
    updateCamera();applyShake();
  }else if(_pausedRendered){
    return;
  }
  updatePlayerMesh(dt);
  const hideCur=playing&&!paused&&P&&!P.dead&&!modalOpen();
  if(hideCur!==curHidden){curHidden=hideCur;$('gl').style.cursor=hideCur?'none':'default';}
  engineSnd(!paused&&!!P.ride&&(P.ride.t==='car'||P.ride.t==='plane'),P.ride?P.ride.spd:0);
  drawRing();
  drawDebug(dt);
  tickAgHud(dt);
  hudLayout();   /* toasts clear of menus, F3 and the player list clear of the HUD (p06e) */
  const vigMul=REDUCED_MOTION?0.45:1;
  const vig=(clamp(hurtFlash*2,0,0.55)+(P.hp<=4&&P.mode==='s'?0.12:0))*vigMul;
  if(vig!==_lastVig){_lastVig=vig;$('vignette').style.opacity=vig;}
  const camUW=P.eyeWater||!!(camera&&getBlock(Math.floor(camera.position.x),Math.floor(camera.position.y),Math.floor(camera.position.z))===B.WATER);
  const wl=(typeof voComputeWaterline==='function')?voComputeWaterline():null;
  const anyUW=camUW||!!(wl&&wl.active);
  if(typeof updateUnderwaterPost==='function')updateUnderwaterPost(paused?0:dt,anyUW,wl);
  const useDomWat=anyUW&&!(SHD.on&&SHD.rt);
  const wov=useDomWat?(wl&&wl.active&&wl.lineY<1.15?Math.max(0.42,wl.sub*0.78):0.78):0;
  const wEl=$('waterov');
  if(wov!==_lastWov){_lastWov=wov;wEl.style.opacity=wov;}
  if(useDomWat&&wEl&&wEl.style){
    if(wl&&wl.active&&wl.lineY<1.12&&wl.lineY>-0.08){
      const wt=REDUCED_MOTION?0:(typeof VO!=='undefined'?VO._time:0);
      let poly='polygon(0% 100%,';
      for(let i=0;i<=8;i++){
        const u=i/8;
        const wv=(Math.sin(u*11.0+wt*2.8)*0.6+Math.cos(u*23.0-wt*1.9)*0.4)*wl.waveAmp;
        const topPct=Math.max(0,Math.min(100,(1-(wl.lineY+wv))*100));
        poly+=(u*100).toFixed(1)+'% '+topPct.toFixed(1)+'%,';
      }
      poly+='100% 100%)';
      wEl.style.clipPath=poly;
    }else if(wEl.style.clipPath){wEl.style.clipPath='';}
  }else if(wEl&&wEl.style&&wEl.style.clipPath){wEl.style.clipPath='';}
  if(SHD.on&&SHD.rt){
    renderer.setRenderTarget(SHD.rt);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(SHD.scn,SHD.cam);
  }else renderer.render(scene,camera);
  if(paused)_pausedRendered=true;
  frameCount++;
}
const DC_LOOP=typeof DC_RT!=='undefined'?DC_RT.createFrameLoop({
  simulate:stepSimulation,
  render:renderFrame,
  onError:(phase,err)=>DC_RT.errors.report(phase,err,{silent:true})
}):null;
let _fpsLast=0;
function frame(t){
  requestAnimationFrame(frame);
  if(typeof document!=='undefined'&&document.hidden){lastT=t;return;}
  if(typeof GFX!=='undefined'&&GFX.fps>0&&t>0&&_fpsLast>0){
    const minMs=1000/GFX.fps;
    if(t-_fpsLast<minMs-0.5)return;
  }
  _fpsLast=t;
  if(DC_LOOP){DC_LOOP.tick(t,GAMESPD);return;}
  const dt=Math.min(0.05,Math.max(0,t-lastT)/1000||0.016)*GAMESPD;lastT=t;
  stepSimulation(dt);
  renderFrame(dt);
}

