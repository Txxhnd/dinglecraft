/* ----- boot + main loop ----- */
let autoT=0,lastT=0,glNotice=null;
function boot(){
  // OG colors are authored in display space. Hyperreal converts its inputs explicitly.
  if(THREE.ColorManagement)THREE.ColorManagement.enabled=false;
  try{
    renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false});
  }catch(error){
    const message=document.createElement('p');
    message.setAttribute('role','alert');
    message.style.cssText='color:#fff;padding:1rem;text-align:center';
    message.textContent='Dinglecraft needs WebGL 1 or 2. Enable hardware acceleration or try another browser.';
    document.body.replaceChildren(message);
    console.error(error);
    return;
  }
  if(THREE.LinearSRGBColorSpace)renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
  // OG Lambert lighting used irradiance scaled by PI. Hyperreal uses physical light units.
  if(THREE.REVISION!=='128'&&THREE.ShaderChunk?.lights_lambert_fragment){
    THREE.ShaderChunk.lights_lambert_fragment+='\n#ifndef HR_LINEAR\nmaterial.diffuseColor *= PI;\n#endif\n';
  }
  const canvas=$('gl');
  let restorePack;
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    if(glNotice)glNotice.remove();
    glNotice=document.createElement('p');
    glNotice.setAttribute('role','alert');
    glNotice.style.cssText='position:fixed;inset:0;z-index:99999;margin:0;padding:2rem;color:white;background:black;text-align:center';
    glNotice.textContent='Graphics paused. Waiting for the browser to restore WebGL. If this persists, reopen your last save.';
    document.body.appendChild(glNotice);
    // Release GPU handles before the browser creates a new context.
    const hr=TP.want?TP.want[0]==='hr':TP.hr||TP.busy;
    restorePack=hr?setPack('og'):null;
    scene.traverse(o=>{
      if(o.geometry)o.geometry.dispose();
      if(o.material)for(const m of [].concat(o.material))m.dispose();
    });
  });
  canvas.addEventListener('webglcontextrestored',async()=>{
    const notice=glNotice;
    if(!notice)return;
    try{
      // Rebuild all tiers because texture arrays drop their CPU copies after upload.
      if(restorePack){
        await restorePack;
        if(notice!==glNotice)return;
        await setPack('hr');
      }
      if(notice!==glNotice)return;
      if(playing)tpRenderOnce();
      notice.remove();glNotice=null;
    }catch(error){
      notice.textContent='Graphics could not recover. Reopen your last save.';
      console.error(error);
    }
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(window.innerWidth,window.innerHeight);
  camera=new THREE.PerspectiveCamera(75,window.innerWidth/window.innerHeight,0.08,1200);
  camera.rotation.order='YXZ';
  scene=new THREE.Scene();
  scene.add(camera);
  buildAtlas();
  matOp=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true});
  matCut=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,alphaTest:0.5,side:THREE.DoubleSide});
  matWat=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,transparent:true,opacity:0.78,depthWrite:false});
  TP.og={op:matOp,cut:matCut,wat:matWat};
  setupSky();setupTorchLights();
  buildHotbar();setupInput();wireMenus();
  addEventListener('resize',()=>{
    renderer.setSize(window.innerWidth,window.innerHeight);
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    if(TP.hr&&HRL.on)hrResize();
    if(SHD.rt){SHD.rt.setSize(window.innerWidth,window.innerHeight);
      SHD.mat.uniforms.uR.value.set(window.innerWidth,window.innerHeight);}
  });
  $('title').style.display='flex';
  refreshWorldList();
  mgBoot();
  setInterval(musicTick,300);
  requestAnimationFrame(frame);
}
function frame(t){
  requestAnimationFrame(frame);
  if(glNotice){lastT=t;return;}
  const dt=Math.min(0.05,Math.max(0,t-lastT)/1000||0.016)*GAMESPD;lastT=t;
  if(playing&&P){
    if(!paused){
      if(GR.dayCycle)timeOfDay+=dt/DAY_LEN;
      drainLook();
      updatePlayer(dt);
      updateEntities(dt);
      mobsTick(dt);
      furnaceTick(dt);
      updateChunks();
      updateSky(dt);
      updateTorchLights();
      if(TP.hr)tpFrame(dt);
      updateHand(dt);
      updateCamera();applyShake();
      /* footsteps */
      const hv=Math.hypot(P.vx,P.vz);
      if(P.onGround&&hv>1.5){stepAcc+=dt*hv;if(stepAcc>2.4){stepAcc=0;playSStep();}}
      autoT+=dt;
      if(autoT>60){autoT=0;saveToStorage(WORLD.name,true);}
      if(MODAL.kind==='furnace'&&frameCount%10===0)redrawModal();
    }
    updatePlayerMesh(dt);
    updateDisaster(paused?0:dt);
    if(playing&&!paused)updateStocks(dt);
    trickFrame(paused?0:dt);
    if(playing&&!paused){if(DIM==='over'){processVillages(dt);processParks(dt);processWD(dt);processCells(dt);tickTitans(dt);processRoosts(dt);tickMalg(dt);tickCompass(dt);}tickSpawners(dt);updateBossBar();updateXPHud();tickFlow(dt);updateArmorHud();tickDragons(dt);tickTrail(dt);tickBPass(dt);updateCut(dt);tickWin(dt);tickNuke(dt);tickMega(dt);tickTerr(dt);tickXray(dt);tickGadgets(dt);tickBig(dt);tickDisp(dt);tickLawns(dt);tickCine(dt);tickSnail(dt);tickScare(dt);tickHorror(dt);processNether(dt);processAether(dt);processPuppet(dt);tickPortal(dt);tickBots(dt);tickPCompass(dt);processCrea(dt);}
    const hideCur=playing&&!paused&&P&&!P.dead&&!modalOpen();
    if(hideCur!==curHidden){curHidden=hideCur;$('gl').style.cursor=hideCur?'none':'default';}
    engineSnd(!paused&&!!P.ride&&(P.ride.t==='car'||P.ride.t==='plane'),P.ride?P.ride.spd:0);
    drawRing();
    drawDebug(dt);
    tickAgHud(dt);
    hudLayout();   /* toasts clear of menus, F3 and the player list clear of the HUD (p06e) */
    $('vignette').style.opacity=clamp(hurtFlash*2,0,0.55)+(P.hp<=4&&P.mode==='s'?0.12:0);
    $('waterov').style.opacity=P.eyeWater?(TP.hr&&HRL.on?0.12:0.35):0;
    if(TP.hr&&HRL.on)hrRender();
    else if(SHD.on&&SHD.rt){
      renderer.setRenderTarget(SHD.rt);renderer.render(scene,camera);
      renderer.setRenderTarget(null);renderer.render(SHD.scn,SHD.cam);
    }else renderer.render(scene,camera);
    if(typeof recFrame==='function')recFrame();   /* replays (features/replay.js): grab the frame while the buffer holds it */
    frameCount++;
  }
}

