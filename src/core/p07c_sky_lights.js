/* ----- sky: sun, moon, stars, clouds, fog, lights, voxel weather ----- */
let ambL=null,sunL=null,sunSpr=null,moonSpr=null,stars=null,cloudG=null,cloudMat=null,ugT=0;
let _wthPts=null,_wthPos=null,_wthVel=null,_wthT=0,_wthKind=0,_wthAmt=0,_wthSeed=0;
let _tCache=[],_tSeed=0,_tClock=0,_tVer=-1,_tDim='';
let _cloudInst=null,_cloudData=null,_cloudDummy=null,_cloudAcc=0,_cloudMode=-1;
function discSprite(col,glow){
  const c=document.createElement('canvas');c.width=c.height=32;
  const g=c.getContext('2d');
  g.fillStyle=col;g.fillRect(6,6,20,20);
  if(glow){g.globalAlpha=0.38;g.fillStyle=glow;g.fillRect(3,3,26,26);}
  const tx=new THREE.CanvasTexture(c);tx.magFilter=THREE.NearestFilter;tx.minFilter=THREE.NearestFilter;
  const m=new THREE.SpriteMaterial({map:tx,transparent:true,fog:false,depthWrite:false});
  return new THREE.Sprite(m);
}
function setupWeather(){
  const N=280;
  _wthPos=new Float32Array(N*3);
  _wthVel=new Float32Array(N);
  for(let i=0;i<N;i++){
    _wthPos[i*3]=(Math.random()-0.5)*44;
    _wthPos[i*3+1]=Math.random()*28;
    _wthPos[i*3+2]=(Math.random()-0.5)*44;
    _wthVel[i]=0.75+Math.random()*0.5;
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(_wthPos,3));
  const m=new THREE.PointsMaterial({color:0xc8dcff,size:2.0,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false});
  _wthPts=new THREE.Points(g,m);
  _wthPts.frustumCulled=false;
  scene.add(_wthPts);
}
function updateWeather(dt,biome,inOver){
  if(!_wthPts||!P||!camera)return;
  _wthT+=dt;
  let kind=0,targetAmt=0;
  if(DIM==='nether'){kind=3;targetAmt=0.45;}
  else if(inOver&&ugT<0.85){
    /* gentle ambient weather cycle: ~35% chance of soft rain/snow episodes */
    const cyc=Math.sin(_wthT*0.011+1.2);
    if(biome===BIOME.SNOWY){kind=2;targetAmt=cyc>0.15?clamp((cyc-0.15)*1.4,0,0.65):0.18;}
    else if(biome===BIOME.DESERT){kind=3;targetAmt=0.14;}
    else if(cyc>0.35){kind=1;targetAmt=clamp((cyc-0.35)*1.6,0,0.55);}
  }
  const vis=inOver?(1-ugT):1;
  const wthMode=typeof GFX!=='undefined'?GFX.wth:2;
  _wthAmt=lerp(_wthAmt,wthMode>0?targetAmt*vis:0,1-Math.exp(-dt*1.2));
  const mat=_wthPts.material;
  if(wthMode===0||_wthAmt<0.02){_wthPts.visible=false;return;}
  _wthPts.visible=true;
  const activeN=wthMode===1?120:_wthVel.length;
  if(_wthPts.geometry&&typeof _wthPts.geometry.setDrawRange==='function')_wthPts.geometry.setDrawRange(0,activeN);
  if(kind!==_wthKind){
    _wthKind=kind;
    if(kind===1){if(mat.color&&mat.color.setHex)mat.color.setHex(0xb8d4f4);mat.size=2.0;}
    else if(kind===2){if(mat.color&&mat.color.setHex)mat.color.setHex(0xf2f7ff);mat.size=2.6;}
    else{if(mat.color&&mat.color.setHex)mat.color.setHex(DIM==='nether'?0xffb36b:0xf0dcb4);mat.size=1.8;}
  }
  mat.opacity=_wthAmt*(kind===1?0.58:(kind===2?0.78:0.42));
  const spd=kind===1?22:(kind===2?2.8:1.1);
  const drift=kind===2?Math.sin(_wthT*0.7)*1.1:(kind===3?0.6:0.3);
  const px=camera.position.x,py=camera.position.y,pz=camera.position.z;
  const N=activeN,pos=_wthPos,vel=_wthVel;
  for(let i=0;i<N;i++){
    const i3=i*3;
    let x=pos[i3]+drift*dt*vel[i];
    let y=pos[i3+1]-spd*dt*vel[i];
    let z=pos[i3+2]+drift*0.5*dt;
    if(y<py-8){y=py+18+Math.random()*8;x=px+(Math.random()-0.5)*42;z=pz+(Math.random()-0.5)*42;}
    else if(y>py+28){y=py-6;}
    if(x<px-24)x+=48;else if(x>px+24)x-=48;
    if(z<pz-24)z+=48;else if(z>pz+24)z-=48;
    pos[i3]=x;pos[i3+1]=y;pos[i3+2]=z;
  }
  const attr=_wthPts.geometry.getAttribute&&_wthPts.geometry.getAttribute('position');
  if(attr)attr.needsUpdate=true;
}
function setupSky(){
  ambL=new THREE.AmbientLight(0xffffff,0.7);scene.add(ambL);
  sunL=new THREE.DirectionalLight(0xffffff,0.7);scene.add(sunL);
  sunSpr=discSprite('#ffe87a','#ffd24d');sunSpr.scale.set(42,42,1);scene.add(sunSpr);
  moonSpr=discSprite('#e8ecf4','#aab4cc');moonSpr.scale.set(30,30,1);scene.add(moonSpr);
  const sg=new THREE.BufferGeometry(),sp=[];
  for(let i=0;i<420;i++){
    const a=Math.random()*Math.PI*2,b=Math.acos(Math.random()*2-1);
    sp.push(Math.sin(b)*Math.cos(a)*420,Math.abs(Math.cos(b))*420+10,Math.sin(b)*Math.sin(a)*420);
  }
  sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.5,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));
  scene.add(stars);
  cloudG=new THREE.Group();
  cloudMat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.82});
  const CN=22;
  _cloudData=[];
  for(let i=0;i<CN;i++){
    _cloudData.push({
      x:(Math.random()-0.5)*420,y:96+Math.random()*6,z:(Math.random()-0.5)*420,
      w:10+Math.random()*16,d:8+Math.random()*12
    });
  }
  if(THREE.InstancedMesh&&THREE.Object3D){
    const cg=new THREE.BoxGeometry(1,1.6,1);
    _cloudInst=new THREE.InstancedMesh(cg,cloudMat,CN);
    _cloudDummy=new THREE.Object3D();
    for(let i=0;i<CN;i++){
      const c=_cloudData[i];
      _cloudDummy.position.set(c.x,c.y,c.z);
      _cloudDummy.scale.set(c.w,1,c.d);
      _cloudDummy.updateMatrix();
      _cloudInst.setMatrixAt(i,_cloudDummy.matrix);
    }
    _cloudInst.instanceMatrix.needsUpdate=true;
    _cloudInst.frustumCulled=false;
    cloudG.add(_cloudInst);
  }else{
    for(let i=0;i<CN;i++){
      const c=_cloudData[i];
      const m=new THREE.Mesh(new THREE.BoxGeometry(c.w,1.6,c.d),cloudMat);
      m.position.set(c.x,c.y,c.z);
      cloudG.add(m);
    }
  }
  scene.add(cloudG);
  setupWeather();
  scene.fog=new THREE.Fog(0x87ceeb,10,100);
  scene.background=new THREE.Color(0x87ceeb);
}
const DAYC=[125,198,240],NIGHTC=[10,14,34],DAWNC=[255,168,108],DUSKC=[255,126,74],TWILIGHTC=[38,44,86];
function _tickClouds(dt){
  const cm=typeof GFX!=='undefined'?GFX.cld:2;
  if(!cloudG||!cloudG.visible||cm===0)return;
  _cloudAcc+=dt;
  if(cm===_cloudMode&&_cloudAcc<0.05)return;   /* throttle cloud matrix upload to ~20 Hz */
  const cdt=_cloudAcc;_cloudAcc=0;_cloudMode=cm;
  const sy=cm===1?0.25:1;
  if(_cloudInst&&_cloudData){
    for(let i=0;i<_cloudData.length;i++){
      const c=_cloudData[i];
      c.x+=cdt*1.6;
      if(c.x-P.x>230)c.x-=460;
      if(P.x-c.x>230)c.x+=460;
      if(c.z-P.z>230)c.z-=460;
      if(P.z-c.z>230)c.z+=460;
      _cloudDummy.position.set(c.x,c.y,c.z);
      _cloudDummy.scale.set(c.w,sy,c.d);
      _cloudDummy.updateMatrix();
      _cloudInst.setMatrixAt(i,_cloudDummy.matrix);
    }
    _cloudInst.instanceMatrix.needsUpdate=true;
  }else{
    for(const c of cloudG.children){
      c.position.x+=cdt*1.6;
      if(c.scale)c.scale.y=sy;
      if(c.position.x-P.x>230)c.position.x-=460;
      if(P.x-c.position.x>230)c.position.x+=460;
      if(c.z-P.z>230)c.position.z-=460;
      if(P.z-c.position.z>230)c.position.z+=460;
    }
  }
}
let _shSnapX=1e9,_shSnapY=1e9,_shSnapZ=1e9,_shLastFrame=-999;
function _syncShadowDirty(tx,ty,tz){
  if(!renderer||!renderer.shadowMap||!renderer.shadowMap.enabled||renderer.shadowMap.autoUpdate)return;
  const dx=Math.abs(tx-_shSnapX),dy=Math.abs(ty-_shSnapY),dz=Math.abs(tz-_shSnapZ);
  const moved=dx>0||dy>0||dz>0;
  const age=frameCount-_shLastFrame;
  const jumped=dx>4||dy>4||dz>4;
  if(jumped||(moved&&age>=2)||(!moved&&age>=4)){
    _shSnapX=tx;_shSnapY=ty;_shSnapZ=tz;_shLastFrame=frameCount;
    renderer.shadowMap.needsUpdate=true;
  }
}
function _ss(t){t=clamp(t,0,1);return t*t*(3-2*t);}
function updateSky(dt){
  if(DIM!=='over'){
    if(sunSpr)sunSpr.visible=(DIM==='aether');
    if(moonSpr)moonSpr.visible=false;
    if(stars)stars.material.opacity=0;
    if(cloudG)cloudG.visible=(DIM==='aether'&&ugT<0.92);
    if(DIM==='puppet')mpSky(dt);
    else if(DIM==='nether'){
      scene.background.setRGB(0.14,0.035,0.03);
      scene.fog.color.copy(scene.background);
      scene.fog.near=RD*CH*0.26;scene.fog.far=RD*CH*0.82;
      if(fullbright&&GR.fbOK){ambL.intensity=1.05;sunL.intensity=0.2;}
      else{ambL.intensity=0.52;
        ambL.color&&ambL.color.setRGB&&ambL.color.setRGB(1,0.74,0.6);
        sunL.intensity=0.1;}
      updateWeather(dt,BIOME.DESERT,false);
    }else{
      scene.background.setRGB(0.6,0.78,0.96);
      scene.fog.color.copy(scene.background);
      scene.fog.near=RD*CH*0.5;scene.fog.far=RD*CH*1.05;
      ambL.intensity=(fullbright&&GR.fbOK)?1.05:0.88;
      ambL.color&&ambL.color.setRGB&&ambL.color.setRGB(0.95,0.97,1);
      sunL.color&&sunL.color.setRGB&&sunL.color.setRGB(1,0.99,0.96);
      sunL.intensity=0.52;
      if(cloudMat&&cloudMat.color)cloudMat.color.setRGB(1,1,1);
      const a2=timeOfDay*Math.PI*2-Math.PI*0.5;
      if(shadowsOn()){
        const shRes=typeof shadowMapRes==='function'?shadowMapRes():1024;
        const sr=clamp(RD*CH*(shRes<=512?0.42:0.55),30,shRes<=512?48:72),tex=(sr*2)/shRes;
        const tx=Math.floor(P.x/tex)*tex,tz=Math.floor(P.z/tex)*tex,ty=Math.floor(P.y);
        sunL.position.set(tx+Math.cos(a2)*120,Math.max(ty+Math.sin(a2)*120,ty+24),tz+36);
        if(sunL.target){sunL.target.position.set(tx,ty,tz);
          sunL.target.updateMatrixWorld&&sunL.target.updateMatrixWorld();}
        _syncShadowDirty(tx,ty,tz);
      }else sunL.position.set(Math.cos(a2)*100,Math.sin(a2)*100,35);
      if(sunSpr)sunSpr.position.set(camera.position.x+Math.cos(a2)*380,camera.position.y+Math.sin(a2)*380,camera.position.z+30);
      _tickClouds(dt);
      updateWeather(dt,BIOME.PLAINS,false);
    }
    return;
  }
  if(sunSpr)sunSpr.visible=true;
  if(moonSpr)moonSpr.visible=true;
  const cldMode=typeof GFX!=='undefined'?GFX.cld:2;
  if(cloudG)cloudG.visible=(cldMode>0&&ugT<0.92);
  /* how underground is the camera? caves keep constant light, sun stays out */
  const ci=colInfo(Math.floor(P.x),Math.floor(P.z));
  const under=(P.y+1.4)<(ci.h-1.5)?1:0;
  ugT=lerp(ugT,under,1-Math.exp(-dt*2.5));
  const ang=timeOfDay*Math.PI*2;
  const sh=Math.sin(ang);                            /* 1 noon, -1 midnight */
  const ch2=Math.cos(ang);                           /* >0 dawn, <0 dusk */
  const df=_ss((sh+0.18)/0.55);                      /* smooth day factor */
  const tw=_ss(1-Math.abs(sh+0.12)/0.34)*0.65;       /* deep indigo twilight band */
  const golden=_ss(1-Math.abs(sh-0.06)/0.26)*0.82;   /* sunrise/sunset golden hour */
  const isDawn=ch2>=0;
  const gCol=isDawn?DAWNC:DUSKC;
  let r=lerp(NIGHTC[0],DAYC[0],df),g=lerp(NIGHTC[1],DAYC[1],df),b=lerp(NIGHTC[2],DAYC[2],df);
  r=lerp(r,TWILIGHTC[0],tw*(1-df*0.6));g=lerp(g,TWILIGHTC[1],tw*(1-df*0.6));b=lerp(b,TWILIGHTC[2],tw*(1-df*0.6));
  r=lerp(r,gCol[0],golden);g=lerp(g,gCol[1],golden);b=lerp(b,gCol[2],golden);
  /* subtle atmospheric biome + weather tint */
  const rainDim=_wthKind===1?_wthAmt*0.35:(_wthKind===2?_wthAmt*0.2:0);
  if(ci.b===BIOME.DESERT){r=lerp(r,236,0.14*df);g=lerp(g,210,0.14*df);b=lerp(b,170,0.14*df);}
  else if(ci.b===BIOME.SNOWY){r=lerp(r,214,0.14*df);g=lerp(g,230,0.14*df);b=lerp(b,248,0.14*df);}
  if(rainDim>0){const gr=lerp(r*0.72,145,0.22);r=lerp(r,gr,rainDim);g=lerp(g,gr*1.03,rainDim);b=lerp(b,gr*1.08,rainDim);}
  scene.background.setRGB(r/255,g/255,b/255);
  scene.fog.color.copy(scene.background);
  const fogMode=typeof GFX!=='undefined'?GFX.fog:2;
  if(fogMode===0){
    scene.fog.near=9999;scene.fog.far=99999;
  }else if(fogMode===1){
    scene.fog.near=RD*CH*0.5;scene.fog.far=RD*CH*1.0;
  }else{
    const mist=(golden*0.09)+(rainDim*0.14);
    scene.fog.near=RD*CH*clamp(0.42-mist,0.2,0.5);
    scene.fog.far=RD*CH*clamp(0.96-rainDim*0.12,0.65,1.02);
  }
  /* cloud tinting: warm peach at golden hour, cool silver at night */
  if(cloudMat&&cloudMat.color){
    let cr=lerp(0.42,1,df),cg=lerp(0.46,1,df),cb=lerp(0.62,1,df);
    cr=lerp(cr,1,golden*0.65);cg=lerp(cg,0.74,golden*0.65);cb=lerp(cb,0.56,golden*0.65);
    cloudMat.color.setRGB(cr,cg,cb);
  }
  /* subtle water color & clarity tint by time of day */
  if(typeof matWat!=='undefined'&&matWat&&matWat.color){
    matWat.color.setRGB(
      lerp(lerp(0.42,0.88,df),1.0,golden*0.25),
      lerp(lerp(0.50,0.96,df),0.88,golden*0.2),
      lerp(lerp(0.76,1.0,df),0.85,golden*0.2)
    );
  }
  if(fullbright&&GR.fbOK){
    ambL.intensity=1.05;
    ambL.color&&ambL.color.setRGB&&ambL.color.setRGB(1,1,1);
    sunL.color&&sunL.color.setRGB&&sunL.color.setRGB(1,1,1);
    sunL.intensity=0.3;
  }else{
    const brt=typeof GFX!=='undefined'?GFX.brt:1;
    const sAmb=lerp(0.44,0.72,df)*(1-rainDim*0.2)*brt;
    ambL.intensity=lerp(sAmb,0.38*brt,ugT);
    let ar=lerp(0.74,1,df),ag=lerp(0.80,0.99,df),ab=lerp(0.98,0.98,df);
    ar=lerp(ar,1.0,golden*0.35);ag=lerp(ag,0.82,golden*0.35);ab=lerp(ab,0.68,golden*0.35);
    ambL.color&&ambL.color.setRGB&&ambL.color.setRGB(lerp(ar,0.9,ugT),lerp(ag,0.9,ugT),lerp(ab,0.94,ugT));
    /* smooth sunlight -> moonlight directional handoff */
    const sunPow=lerp(0.24,0.66,df)*(1-rainDim*0.32)*brt;
    sunL.intensity=lerp(sunPow,0.05,ugT);
    if(sunL.color&&sunL.color.setRGB){
      let sr2=lerp(0.66,1.0,df),sg2=lerp(0.76,0.98,df),sb2=lerp(1.0,0.92,df);
      sr2=lerp(sr2,1.0,golden*0.55);sg2=lerp(sg2,0.70,golden*0.55);sb2=lerp(sb2,0.44,golden*0.55);
      sunL.color.setRGB(sr2,sg2,sb2);
    }
  }
  const a=ang-Math.PI*0.5;
  const sx=Math.cos(a),sy=Math.sin(a);
  /* when sun dips below horizon, directional light smoothly tracks the moon for readable nights */
  const useMoon=df<0.25;
  const lx=useMoon?-sx:sx,ly=useMoon?-sy:sy;
  if(shadowsOn()){
    sunL.castShadow=ugT<0.92;
    const shRes=typeof shadowMapRes==='function'?shadowMapRes():1024;
    const sr=clamp(RD*CH*(shRes<=512?0.42:0.55),30,shRes<=512?48:72),tex=(sr*2)/shRes;
    const tx=Math.floor(P.x/tex)*tex,tz=Math.floor(P.z/tex)*tex,ty=Math.floor(P.y);
    sunL.position.set(tx+lx*110,Math.max(ty+ly*110,ty+28),tz+38);
    if(sunL.shadow&&typeof shadowSoftRadius==='function')sunL.shadow.radius=shadowSoftRadius(shRes);
    if(sunL.target){sunL.target.position.set(tx,ty,tz);
      sunL.target.updateMatrixWorld&&sunL.target.updateMatrixWorld();}
    _syncShadowDirty(tx,ty,tz);
  }else sunL.position.set(lx*100,Math.max(ly*100,20),35);
  sunSpr.position.set(camera.position.x+sx*380,camera.position.y+sy*380,camera.position.z+30);
  moonSpr.position.set(camera.position.x-sx*380,camera.position.y-sy*380,camera.position.z-30);
  if(sunSpr.material)sunSpr.material.opacity=_ss((sy+0.12)/0.25);
  if(moonSpr.material)moonSpr.material.opacity=_ss((-sy+0.12)/0.25);
  const twinkle=0.92+Math.sin(frameCount*0.035)*0.08;
  stars.material.opacity=clamp(1-df*1.55,0,1)*0.9*twinkle*(1-rainDim*0.8);
  stars.position.copy(camera.position);
  _tickClouds(dt);
  updateWeather(dt,ci.b,true);
}
/* ----- torch point lights (pooled + smooth organic flicker) ----- */
const TLIGHTS=[];
function setupTorchLights(){
  for(let i=0;i<6;i++){
    const l=new THREE.PointLight(0xffa64d,0,14,1.8);
    scene.add(l);TLIGHTS.push(l);
  }
}
function updateTorchLights(){
  const maxTL=typeof GFX!=='undefined'?Math.min(TLIGHTS.length,GFX.tlit|0):TLIGHTS.length;
  if(maxTL<=0){for(let i=0;i<TLIGHTS.length;i++)TLIGHTS[i].intensity=0;return;}
  _tClock+=0.016;
  if(frameCount%24===0||_tDim!==DIM){
    const near=[];
    _tDim=DIM;
    for(const k of torches){
      const p=dimP(k);
      if(!p)continue;
      const dx=+p[0]+0.5-P.x,dy=+p[1]-P.y,dz=+p[2]+0.5-P.z;
      const d=dx*dx+dy*dy+dz*dz;
      if(d<900)near.push([d,+p[0],+p[1],+p[2]]);
    }
    if(DIM==='puppet')mpLightsNear(near);
    near.sort((q,w)=>q[0]-w[0]);
    _tCache=near;
  }
  // Minecraft-style torch behavior: max(skyLight, blockLight=14).
  // In full daylight outdoors, torches keep their glowing flame without adding
  // an orange spotlight washout; at dusk/night, underground, or in Nether/Purgatory,
  // they illuminate smoothly at full warm strength.
  let torchVis=1;
  if(DIM==='over'){
    const dfT=_ss((Math.sin(timeOfDay*Math.PI*2)+0.18)/0.55);
    torchVis=clamp(1-dfT*(1-ugT),0,1);
  }else if(DIM==='aether'){
    torchVis=clamp(ugT,0,1);
  }
  const st=typeof heldStack==='function'?heldStack():null;
  const holdingTorch=st&&st.id===B.TORCH;
  let slot=0;
  if(holdingTorch&&maxTL>0){
    const fl=1.0+Math.sin(_tClock*7.1)*0.06+Math.sin(_tClock*13.3)*0.04;
    TLIGHTS[0].position.set(P.x,P.y+1.2,P.z);
    TLIGHTS[0].intensity=1.18*fl*torchVis;
    slot=1;
  }
  for(let i=slot;i<TLIGHTS.length;i++){
    const ni=i-slot;
    if(i<maxTL&&ni<_tCache.length){
      const e=_tCache[ni];
      const seed=(e[1]*3.7+e[2]*1.9+e[3]*5.3);
      const fl=1.18+Math.sin(_tClock*7.3+seed)*0.08+Math.sin(_tClock*13.7+seed*1.7)*0.05;
      TLIGHTS[i].position.set(e[1]+0.5,e[2]+0.65,e[3]+0.5);
      TLIGHTS[i].intensity=fl*torchVis;
    }else TLIGHTS[i].intensity=0;
  }
}
