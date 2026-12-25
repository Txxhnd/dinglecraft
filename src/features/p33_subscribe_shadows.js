/* PART 33 — the SUBSCRIBE button (throwable boomerang) */
/* Red, loud, aerodynamically dubious. RMB hurls it; it smacks every mob on the way
   out AND on the way home, then lands back in your inventory minus one durability.
   Enchants: Viral (extra damage), Recoil (faster return + longer throw), Unbreaking. */
IT.SUBBTN=227;
idef(IT.SUBBTN,{name:'Subscribe Button',icon:'i_subbtn',stack:1,dur:64,subbtn:true});
/* not craftable — DINGLE STORE exclusive, obviously */
tile('i_subbtn',c=>{c.clearRect(0,0,16,16);
  c.fillStyle='#7a0000';c.fillRect(1,5,14,7);
  c.fillStyle='#cc0000';c.fillRect(1,4,14,7);
  c.fillStyle='#ff2a2a';c.fillRect(1,4,14,2);
  c.fillStyle='#fff';
  for(let x=3;x<13;x+=2)c.fillRect(x,7,1,1);
  c.fillRect(3,9,3,1);c.fillRect(7,9,2,1);c.fillRect(10,9,3,1);});
let SUBFACE=null;
function mkSubBtnMesh(){
  if(!SUBFACE){
    SUBFACE=document.createElement('canvas');
    SUBFACE.width=64;SUBFACE.height=32;
    const c=SUBFACE.getContext('2d');
    c.fillStyle='#cc0000';c.fillRect(0,0,64,32);
    c.fillStyle='#ff2a2a';c.fillRect(0,0,64,5);
    c.fillStyle='#8f0000';c.fillRect(0,27,64,5);
    c.fillStyle='#ffffff';c.font='bold 10px sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText('SUBSCRIBE',32,16);
  }
  const g=new THREE.Group();
  const m=boxMesh(0.56,0.3,0.09,0xcc0000,SUBFACE);
  g.add(m);
  return g;
}
function throwSubBtn(st){
  const lv=(st.ench&&st.ench.srec)||0;
  P.useT=0.5;P.swing=1;playS('whoosh');
  const g=mkSubBtnMesh();
  shadowify(g);
  scene.add(g);
  const e=eyePos(),l=lookDir();
  const spd=15+lv*3;
  entities.push({t:'subb',x:e[0]+l[0]*0.6,y:e[1]+l[1]*0.6-0.08,z:e[2]+l[2]*0.6,
    vx:l[0]*spd,vy:l[1]*spd,vz:l[2]*spd,hw:0.26,h:0.3,onGround:false,
    st:{id:IT.SUBBTN,count:1,dur:(st.dur===undefined?DEFS[IT.SUBBTN].dur:st.dur),
      ...(st.ench?{ench:{...st.ench}}:{})},
    out:1,age:0,spd,mesh:g});
  P.inv[P.sel]=null;redrawHotbar();
}
function updateSubBtn(e,dt){
  e.age+=dt;
  e.mesh.rotation.y+=dt*15;
  const enc=e.st.ench||{};
  const dmg=6+(enc.viral||0);
  if(e.out){
    if(e.age>0.42+((enc.srec||0)*0.05))e.out=0;
    const nx=e.x+e.vx*dt,ny=e.y+e.vy*dt,nz=e.z+e.vz*dt;
    if(solidAt(Math.floor(nx),Math.floor(ny),Math.floor(nz))){e.out=0;playS('thud');}
    else{e.x=nx;e.y=ny;e.z=nz;}
  }else{
    const dx=P.x-e.x,dy=(P.y+1.1)-e.y,dz=P.z-e.z;
    const ds=Math.hypot(dx,dy,dz)||0.001;
    const rs=e.spd*(1+(enc.srec||0)*0.25);
    e.vx=dx/ds*rs;e.vy=dy/ds*rs;e.vz=dz/ds*rs;
    e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;
    if(ds<1.15){
      removeEnt(e);
      let dur=e.st.dur;
      const unb=enc.unb||0;
      if(!(unb&&Math.random()<unb/(unb+1)))dur--;
      if(dur<=0){playS('break2');showToast('Your Subscribe Button wore out. Smash that craft button!');}
      else{
        const back={id:IT.SUBBTN,count:1,dur,...(e.st.ench?{ench:{...e.st.ench}}:{})};
        if(invAddTo(P.inv,back)>0)spawnDrop(P.x,P.y+0.5,P.z,back,0,1,0);
        redrawHotbar();
      }
      if(e.loot)for(const s of e.loot){if(invAddTo(P.inv,s)>0)spawnDrop(P.x,P.y+0.5,P.z,s,0,1,0);}
      if(e.loot)redrawHotbar();
      playS('pop');
      return;
    }
    if(e.age>6){removeEnt(e);spawnDrop(e.x,e.y,e.z,e.st,0,1,0);
      if(e.loot)for(const s of e.loot)spawnDrop(e.x,e.y,e.z,s,0,1,0);return;}
  }
  for(const m of entities){
    if(m.dead)continue;
    if(m.t==='drop'&&m.age>0.4){
      if(Math.hypot(m.x-e.x,(m.y-e.y)*0.6,m.z-e.z)<1.1){
        (e.loot=e.loot||[]).push(m.st);removeEnt(m);playS('pop');
      }
      continue;
    }
    if(m.t!=='mob'||m.hurtT>0)continue;
    if(Math.hypot(m.x-e.x,((m.y+m.h*0.5)-e.y)*0.6,m.z-e.z)<1.2){
      hurtMob(m,dmg,e.vx,e.vz);playS('hit');
    }
  }
  e.mesh.position.set(e.x,e.y,e.z);
}
/* new meshes cast/receive shadows while shadows are enabled */
function shadowsOn(){return !!(SHD.on||(typeof GFX!=='undefined'&&GFX.shq>0));}
function shadowMapRes(){
  const lv=typeof GFX!=='undefined'&&GFX.shq>0?GFX.shq:(SHD.on?2:0);
  return lv===1?512:(lv===2?1024:(lv>=3?2048:0));
}
function shadowSoftRadius(res){
  return res<=512?2.4:(res<=1024?3.0:3.6);
}
let _softShadowInstalled=false;
function installSoftShadowShader(){
  if(_softShadowInstalled||typeof THREE==='undefined'||!THREE.ShaderChunk||typeof THREE.ShaderChunk.shadowmap_pars_fragment!=='string')return false;
  const src=THREE.ShaderChunk.shadowmap_pars_fragment;
  if(src.indexOf('voSoftShadowVogel12')>=0){_softShadowInstalled=true;return true;}
  const marker='#elif defined( SHADOWMAP_TYPE_PCF_SOFT )';
  const endMarker='#elif defined( SHADOWMAP_TYPE_VSM )';
  const i0=src.indexOf(marker),i1=src.indexOf(endMarker,i0);
  if(i0<0||i1<=i0)return false;
  const vogelBlock=
    '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\n'+
    '\t\t\t/* voSoftShadowVogel12: precomputed rotated Vogel disk directional soft shadow (12-tap -> 4-tap, 4-tap on 512px) + smooth frustum edge fade */\n'+
    '\t\t\tvec2 texelSize = vec2( 1.0 ) / shadowMapSize;\n'+
    '\t\t\tvec2 uv = shadowCoord.xy;\n'+
    '\t\t\tfloat edgeD = min( min( uv.x, 1.0 - uv.x ), min( uv.y, 1.0 - uv.y ) );\n'+
    '\t\t\tfloat edgeFade = smoothstep( 0.0, 0.08, edgeD );\n'+
    '\t\t\tfloat rNorm = length( ( uv - 0.5 ) * 2.0 );\n'+
    '\t\t\tfloat rad = max( shadowRadius, 1.5 ) * ( 1.0 - 0.32 * smoothstep( 0.35, 0.92, rNorm ) );\n'+
    '\t\t\tfloat tapLod = shadowMapSize.x <= 513.0 ? 1.0 : smoothstep( 0.54, 0.72, rNorm );\n'+
    '\t\t\tfloat ang = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853;\n'+
    '\t\t\tfloat ca = cos( ang ), sa = sin( ang );\n'+
    '\t\t\tmat2 vRot = mat2( ca, -sa, sa, ca );\n'+
    '\t\t\tvec2 rStep = texelSize * rad;\n'+
    '\t\t\tfloat s4 = 0.0;\n'+
    '\t\t\ts4 += texture2DCompare( shadowMap, uv + ( vRot * vec2(  0.1282,  0.3295 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\ts4 += texture2DCompare( shadowMap, uv + ( vRot * vec2( -0.5481, -0.2731 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\ts4 += texture2DCompare( shadowMap, uv + ( vRot * vec2(  0.7586, -0.2229 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\ts4 += texture2DCompare( shadowMap, uv + ( vRot * vec2( -0.4832,  0.8009 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\tfloat shVal = s4 * 0.25;\n'+
    '\t\t\tif ( tapLod < 0.999 ) {\n'+
    '\t\t\t\tfloat s8 = 0.0;\n'+
    '\t\t\t\ts8 += texture2DCompare( shadowMap, uv + ( vRot * vec2( -0.1095, -0.6024 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\t\ts8 += texture2DCompare( shadowMap, uv + ( vRot * vec2(  0.5763,  0.3547 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\t\ts8 += texture2DCompare( shadowMap, uv + ( vRot * vec2( -0.7351,  0.0369 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\t\ts8 += texture2DCompare( shadowMap, uv + ( vRot * vec2(  0.4859, -0.6238 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\t\ts8 += texture2DCompare( shadowMap, uv + ( vRot * vec2(  0.0367,  0.8408 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\t\ts8 += texture2DCompare( shadowMap, uv + ( vRot * vec2( -0.5673, -0.6852 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\t\ts8 += texture2DCompare( shadowMap, uv + ( vRot * vec2(  0.9035,  0.2442 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\t\ts8 += texture2DCompare( shadowMap, uv + ( vRot * vec2( -0.7798,  0.5919 ) ) * rStep, shadowCoord.z );\n'+
    '\t\t\t\tshVal = mix( ( s4 + s8 ) * ( 1.0 / 12.0 ), shVal, tapLod );\n'+
    '\t\t\t}\n'+
    '\t\t\tshadow = mix( 1.0, shVal, edgeFade );\n'+
    '\t\t';
  THREE.ShaderChunk.shadowmap_pars_fragment=src.slice(0,i0)+vogelBlock+src.slice(i1);
  _softShadowInstalled=true;
  return true;
}
function _meshNoCastShadow(o){
  if(!o)return true;
  if(typeof matWat!=='undefined'&&matWat&&o.material===matWat)return true;
  if(typeof cloudMat!=='undefined'&&cloudMat&&o.material===cloudMat)return true;
  if(o.name==='vo_skydome'||o.name==='crArt')return true;
  if(o.userData&&(o.userData.noCastShadow||o.userData.voNoShadow))return true;
  if(o.userData&&o.userData.chunkShadow&&typeof P!=='undefined'&&P&&typeof _shadowChunkRadius==='function'){
    const pcx=Math.floor(P.x/CH),pcz=Math.floor(P.z/CH);
    if(Math.max(Math.abs(o.userData.cx-pcx),Math.abs(o.userData.cz-pcz))>_shadowChunkRadius())return true;
  }
  return false;
}
function _meshNoRecvShadow(o){
  if(!o)return true;
  if(typeof cloudMat!=='undefined'&&cloudMat&&o.material===cloudMat)return true;
  if(o.name==='vo_skydome')return true;
  if(o.userData&&o.userData.noReceiveShadow)return true;
  return false;
}
function shadowify(o){
  if(!shadowsOn()||!o||!o.traverse)return;
  o.traverse(q=>{if(q.isMesh&&!q.isSprite){q.castShadow=!_meshNoCastShadow(q);q.receiveShadow=!_meshNoRecvShadow(q);}});
}
function applyShadows(on){
  installSoftShadowShader();
  const active=!!(on||(typeof GFX!=='undefined'&&GFX.shq>0));
  if(typeof renderer==='undefined'||!renderer||!renderer.shadowMap)return;
  renderer.shadowMap.enabled=active;
  renderer.shadowMap.type=(THREE.PCFSoftShadowMap!==undefined?THREE.PCFSoftShadowMap:2);
  if('autoUpdate' in renderer.shadowMap){
    renderer.shadowMap.autoUpdate=!active;
    if(active)renderer.shadowMap.needsUpdate=true;
  }
  const res=shadowMapRes()||1024;
  if(sunL){
    sunL.castShadow=active;
    if(active&&sunL.shadow){
      if(sunL.shadow.mapSize.width!==res){
        sunL.shadow.mapSize.width=res;sunL.shadow.mapSize.height=res;
        if(sunL.shadow.map){sunL.shadow.map.dispose();sunL.shadow.map=null;}
      }
      const sr=clamp(RD*CH*(res<=512?0.42:0.55),30,res<=512?48:72);
      const sc=sunL.shadow.camera;
      if(sc){sc.left=-sr;sc.right=sr;sc.top=sr;sc.bottom=-sr;sc.near=2;sc.far=280;
        sc.updateProjectionMatrix&&sc.updateProjectionMatrix();}
      sunL.shadow.bias=-0.00035;
      sunL.shadow.normalBias=0.042;
      sunL.shadow.radius=shadowSoftRadius(res);
    }
    if(sunL.target&&scene)scene.add(sunL.target);
  }
  if(scene)scene.traverse(o=>{
    if(o.isSprite)return;
    if(o.isMesh){
      o.castShadow=active&&!_meshNoCastShadow(o);
      o.receiveShadow=active&&!_meshNoRecvShadow(o);
      const ms=Array.isArray(o.material)?o.material:[o.material];
      for(const mm of ms)if(mm)mm.needsUpdate=true;
    }
  });
}

