/* ----- mobs ----- */
const MOBT={
  pig:   {hp:10,hw:0.45,h:0.9, spd:1.0, quad:true, body:'#ec9d9d',legc:'#e08c8c',
          drop:{id:IT.PORK,min:1,max:2}},
  cow:   {hp:10,hw:0.45,h:1.35,spd:0.85,quad:true, body:'#6b4a33',legc:'#5a3d2a',
          drop:{id:IT.BEEF,min:1,max:2}},
  sheep: {hp:8, hw:0.45,h:1.25,spd:0.85,quad:true, body:'#e9e9e9',legc:'#cbb89a',
          drop:{id:B.WOOL,min:1,max:1}},
  zombie:{hp:20,hw:0.3, h:1.9, spd:1.0, hostile:true,burns:true,dmg:3,sight:16,fov:0.42,hear:4.5,mem:6,body:'#5d7a45',legc:'#4a3b2c',
          drop:{id:IT.FLESH,min:0,max:2}},
  skel:  {hp:20,hw:0.3, h:1.9, spd:1.05,hostile:true,burns:true,ranged:true,sight:18,fov:0.42,hear:4.5,mem:7,body:'#cfcfcf',legc:'#bdbdbd',
          drop:{id:IT.ARROW,min:0,max:2}},
  boomer:{hp:20,hw:0.3, h:1.62,spd:1.1, hostile:true,boom:true,sight:16,fov:0.42,hear:4.5,mem:6,body:'#58a84e',legc:'#4c9344',
          drop:{id:IT.GUNPOWDER,min:2,max:4}},
  spider:{hp:16,hw:0.65,h:0.9, spd:1.35,hostile:true,nightOnly:true,dmg:2,sight:16,fov:-0.17,hear:5.5,mem:6,body:'#2e2a2a',legc:'#221f1f',
          drop:{id:IT.STRING,min:0,max:2}},
  alien: {hp:16,hw:0.3, h:1.8, spd:1.0, dmg:3,sight:16,fov:0.34,hear:5.0,mem:8,body:'#7ec850',legc:'#4a4f63',
          drop:{id:IT.IRON,min:0,max:1}},
};
const MOBFACE={};
function mobFace(mt){
  if(MOBFACE[mt])return MOBFACE[mt];
  const c=document.createElement('canvas');c.width=c.height=16;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const T=MOBT[mt];
  g.fillStyle=T.body;g.fillRect(0,0,16,16);
  const e=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  if(mt==='alien'){
    e(1,4,5,6,'#101018');e(10,4,5,6,'#101018');           /* almond eyes */
    e(2,5,2,2,'#9fe8ff');e(11,5,2,2,'#9fe8ff');           /* glints */
    e(7,12,2,1,'#2c5b21');                                 /* tiny mouth */
  }else if(mt==='pig'){
    e(2,4,3,2,'#fff');e(3,4,1,2,'#1a1a2e');e(11,4,3,2,'#fff');e(12,4,1,2,'#1a1a2e');
    e(5,9,6,4,'#d97f7f');e(6,10,1,2,'#7e3b3b');e(9,10,1,2,'#7e3b3b');
  }else if(mt==='cow'){
    e(0,10,16,6,'#d8c6b0');
    e(2,4,3,2,'#fff');e(3,4,1,2,'#1a1a2e');e(11,4,3,2,'#fff');e(12,4,1,2,'#1a1a2e');
    e(5,11,2,3,'#b59a7c');e(9,11,2,3,'#b59a7c');
    e(0,0,3,3,'#9c9c9c');e(13,0,3,3,'#9c9c9c');
  }else if(mt==='sheep'){
    e(3,6,10,10,'#cbb89a');
    e(4,8,2,2,'#1a1a2e');e(10,8,2,2,'#1a1a2e');e(7,12,2,2,'#8a755a');
  }else if(mt==='zombie'){
    e(2,5,3,3,'#16161f');e(11,5,3,3,'#16161f');
    e(3,3,10,1,'#46603a');e(5,10,6,2,'#2c4022');e(6,12,1,1,'#2c4022');e(9,12,1,1,'#2c4022');
  }else if(mt==='skel'){
    e(2,5,4,3,'#3a3a3a');e(10,5,4,3,'#3a3a3a');e(7,8,2,2,'#5c5c5c');
    for(let i=0;i<5;i++)e(3+i*2,12,1,2,'#7a7a7a');
    e(2,12,12,1,'#8c8c8c');
  }else if(mt==='boomer'){
    for(let i=0;i<26;i++){g.fillStyle=['#4c9344','#69bd5e','#3e7f39'][i%3];
      g.fillRect((i*7)%16,(i*5)%16,2,2);}
    e(2,4,4,3,'#101418');e(10,4,4,3,'#101418');e(3,5,1,1,'#e8f6e2');e(11,5,1,1,'#e8f6e2');
    e(4,9,2,2,'#101418');e(6,11,2,2,'#101418');e(8,9,2,2,'#101418');e(10,11,2,2,'#101418');e(12,9,1,2,'#101418');e(3,11,1,2,'#101418');
  }else if(mt==='spider'){
    e(1,6,2,2,'#c43c3c');e(5,5,2,2,'#e05050');e(9,5,2,2,'#e05050');e(13,6,2,2,'#c43c3c');
    e(4,11,2,3,'#15100f');e(10,11,2,3,'#15100f');
  }
  MOBFACE[mt]=c;return c;
}
const MOBBOXGEO=new Map();
const MOBFACETEX=new WeakMap();
function boxMesh(w,h,d,col,face){
  const gk=w+'_'+h+'_'+d;
  let g=MOBBOXGEO.get(gk);
  if(!g){g=new THREE.BoxGeometry(w,h,d);MOBBOXGEO.set(gk,g);}
  const m=new THREE.MeshLambertMaterial({color:col});
  if(!face)return new THREE.Mesh(g,m);
  let tx=MOBFACETEX.get(face);
  if(!tx){
    tx=new THREE.CanvasTexture(face);
    tx.magFilter=THREE.NearestFilter;tx.minFilter=THREE.NearestFilter;
    MOBFACETEX.set(face,tx);
  }
  const fm=new THREE.MeshLambertMaterial({map:tx});
  /* +z face gets the face texture */
  return new THREE.Mesh(g,[m,m,m,m,fm,m]);
}
function makeMobMesh(mt,opts){
  const T=MOBT[mt];
  const G=new THREE.Group();
  const mats=[];
  if(mt==='blockling')return mkBlocklingMesh(G,mats);
  if(T&&T.pmob&&PREG.mesh[mt]){
    if((mt==='pgbomber'||mt==='pgbigpig'||mt==='pgbigfrog')&&typeof voBlenderPurgBoss==='function'){const br=voBlenderPurgBoss(mt);if(br)return br;}
    if(typeof voBlenderPurgProp==='function'){const pp=voBlenderPurgProp(mt);if(pp)return pp;}
    if(typeof voBlenderPurgCast==='function'){const pc=voBlenderPurgCast(mt);if(pc)return pc;}
    const r=mpMobMesh(mt,G,mats,arguments[1]);if(typeof voPolishPurgMesh==='function')voPolishPurgMesh(mt,r&&r.G);return r;
  }
  if(mt==='snake')return mkSnakeMesh(G,mats);
  const reg=o=>{(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.push(m));return o;};
  const legs=[];
  if(mt==='demon'||(T&&T.mg)){
    if(mt==='demon'&&typeof MGF_FIG!=='undefined'&&MGF_FIG&&typeof voBlenderMalgHero==='function'){MGF_FIG=0;const mh=voBlenderMalgHero();if(mh)return mh;}
    if((mt==='mgmorsel'||mt==='mghusk'||mt==='mgbloat'||mt==='mgeye'||mt==='mgpart')&&typeof voBlenderMalgAdd==='function'){const br=voBlenderMalgAdd(mt);if(br)return br;}
    const r=mgMobMesh(mt,G,mats,arguments[1]);if(typeof voPolishMalgMesh==='function')voPolishMalgMesh(mt,r&&r.G);return r;
  }
  if(typeof voBossMobMesh==='function'){const vb=voBossMobMesh(mt);if(vb)return vb;}
  if(typeof voCoreMobMesh==='function'){const vr=voCoreMobMesh(mt);if(vr)return vr;}
  if(mt==='creep'||mt==='nuker')return mkCreepMesh(mt);
  if(mt==='dragon'||mt==='dking'){
    const k=mt==='dking'?1.8:1;
    const bodyC=mt==='dking'?'#d4a017':T.body;
    const body=reg(boxMesh(0.9*k,0.7*k,1.7*k,bodyC));body.position.y=1.1*k;G.add(body);
    const neck=reg(boxMesh(0.4*k,0.4*k,0.7*k,bodyC));neck.position.set(0,1.45*k,-1.0*k);neck.rotation.x=0.4;G.add(neck);
    const head=reg(boxMesh(0.55*k,0.45*k,0.7*k,bodyC,mobFace(mt==='dking'?'dragon':mt)));head.position.set(0,1.7*k,-1.5*k);G.add(head);
    const jaw=reg(boxMesh(0.4*k,0.15*k,0.5*k,'#5e1414'));jaw.position.set(0,1.5*k,-1.6*k);G.add(jaw);
    for(let i=0;i<3;i++){
      const t=reg(boxMesh((0.5-i*0.13)*k,(0.3-i*0.07)*k,0.6*k,bodyC));
      t.position.set(0,(1.0-i*0.1)*k,(1.1+i*0.55)*k);G.add(t);
    }
    for(const s of[-1,1]){
      const wing=new THREE.Group();
      const w1=reg(boxMesh(1.5*k,0.09*k,1.0*k,mt==='dking'?'#8a6a0a':T.legc));
      w1.position.x=s*0.85*k;wing.add(w1);
      const w2=reg(boxMesh(0.9*k,0.07*k,0.7*k,mt==='dking'?'#8a6a0a':T.legc));
      w2.position.x=s*1.85*k;wing.add(w2);
      wing.position.set(0,1.4*k,0.1*k);
      G.add(wing);legs.push(wing);
    }
    for(const s of[-1,1]){
      const lg=reg(boxMesh(0.18*k,0.5*k,0.18*k,T.legc));
      lg.position.set(s*0.3*k,0.55*k,0.4*k);G.add(lg);
    }
    return {G,legs,mats};
  }
  if(mt==='spider'){
    const body=reg(boxMesh(1.1,0.5,1.2,T.body));body.position.y=0.45;G.add(body);
    const head=reg(boxMesh(0.62,0.55,0.6,T.body,mobFace(mt)));head.position.set(0,0.5,0.85);G.add(head);
    for(let i=0;i<4;i++)for(const s of[-1,1]){
      const lg=new THREE.Group();
      const seg=reg(boxMesh(0.9,0.12,0.12,T.legc));seg.position.x=s*0.45;lg.add(seg);
      lg.position.set(0,0.5,-0.42+i*0.3);lg.rotation.z=s*0.5;
      G.add(lg);legs.push({g:lg,ph:i*1.5,ax:'z',base:s*0.5,amp:0.25});
    }
  }else if(T.quad){
    const bh=mt==='cow'?0.75:(mt==='sheep'?0.72:0.55);
    const by=T.h-bh*0.5-(mt==='pig'?0.02:0.05);
    const body=reg(boxMesh(0.8,bh,1.2,T.body));body.position.y=by;G.add(body);
    const head=reg(boxMesh(0.55,0.55,0.5,mt==='sheep'?'#cbb89a':T.body,mobFace(mt)));
    head.position.set(0,by+bh*0.35,0.78);G.add(head);
    if(mt==='sheep'){const wf=reg(boxMesh(0.62,0.6,0.55,T.body));wf.position.set(0,by+bh*0.33,0.74);G.add(wf);}
    const ly=by-bh*0.5;
    for(const sx of[-1,1])for(const sz of[-1,1]){
      const lg=new THREE.Group();
      const seg=reg(boxMesh(0.22,ly,0.22,T.legc));seg.position.y=-ly*0.5;lg.add(seg);
      lg.position.set(sx*0.26,ly,sz*0.4);
      G.add(lg);legs.push({g:lg,ph:(sx*sz>0?0:Math.PI),ax:'x',base:0,amp:0.6});
    }
  }else{
    const legH=0.75,bodyH=0.72;
    for(const s of[-1,1]){
      const lg=new THREE.Group();
      const seg=reg(boxMesh(0.24,legH,0.26,T.legc));seg.position.y=-legH*0.5;lg.add(seg);
      lg.position.set(s*0.13,legH,0);
      G.add(lg);legs.push({g:lg,ph:s>0?0:Math.PI,ax:'x',base:0,amp:0.55});
    }
    const body=reg(boxMesh(0.52,bodyH,0.3,T.body));body.position.y=legH+bodyH*0.5;G.add(body);
    const armY=legH+bodyH-0.08;
    for(const s of[-1,1]){
      const ar=new THREE.Group();
      const seg=reg(boxMesh(0.2,0.7,0.24,mt==='skel'?T.body:T.legc===''?T.body:T.body));
      seg.position.y=-0.27;ar.add(seg);
      ar.position.set(s*0.37,armY,0);
      if(mt==='zombie'||mt==='boomer'){ar.rotation.x=-Math.PI/2;}
      G.add(ar);
      if(mt==='skel')legs.push({g:ar,ph:s>0?Math.PI:0,ax:'x',base:0,amp:0.35});
    }
    const head=reg(boxMesh(0.5,0.5,0.5,T.body,mobFace(mt)));
    head.position.y=legH+bodyH+0.27;G.add(head);
    if(mt==='alien'){
      for(const s of[-1,1]){
        const st=reg(boxMesh(0.05,0.32,0.05,T.body));
        st.position.set(s*0.14,legH+bodyH+0.66,0);G.add(st);
        const tip=reg(boxMesh(0.11,0.11,0.11,'#9fe8ff'));
        tip.position.set(s*0.14,legH+bodyH+0.86,0);G.add(tip);
      }
    }
  }
  return {G,legs,mats};
}
function spawnMob(mt,x,y,z){
  const T=MOBT[mt];
  const {G,legs,mats}=makeMobMesh(mt);
  if(T.boss&&mt!=='demon')G.scale.set(1.5,1.4,1.5);
  shadowify(G);
  scene.add(G);
  entities.push({t:'mob',mob:true,mt,hp:T.hp,hw:T.hw,h:T.h,hostile:!!T.hostile,
    x,y,z,vx:0,vy:0,vz:0,onGround:false,yaw:Math.random()*6.28,
    mode:'idle',tT:Math.random()*3,dir:0,atkT:0,hurtT:0,burnAcc:0,fuse:0,hissed:false,
    alert:0,memT:0,lastX:x,lastY:y,lastZ:z,losT:0,canSee:false,alertSndT:0,
    mesh:G,legs,mats,anim:0});
  if(mt==='alien'){
    const a=entities[entities.length-1];
    a.name=alienName();a.rel=0;a.rom=0;a.mood='c';
    a.hx=x;a.hz=z;a.insults=0;a.calmT=0;
  }
  if(T.fly){
    const a=entities[entities.length-1];
    a.hx=x;a.hy=y+10;a.hz=z;a.angry=!!T.boss;a.tame=false;a.fed=0;
    a.fT=2;a.orb=Math.random()*6.28;a.cool=0;a.flap=Math.random()*6;
    a.seatY=1.05;a.eyeH=1.7;
  }
}
function hurtMob(e,dmg,kx,kz){
  if(e.bot){agHurt(e.A,dmg,HIT_BY||'Dan',kx,kz,HIT_HOW||'melee');return;}
  if(MOBT[e.mt].mg){dmg=mgPreHurt(e,dmg,kx,kz);if(dmg<0)return;}
  if(MOBT[e.mt].pmob){dmg=mpPreHurt(e,dmg,kx,kz);if(dmg<0)return;}
  if(e.mt==='alien'&&e.hp>0&&dmg>0)alienAggro(e);
  if((e.mt==='dragon'||e.mt==='dking')&&dmg>0){e.angry=true;e.tame=false;}
  if(e.dead||e.hurtT>0.25)return;
  if(GR.instaKill&&dmg>0)dmg=(e.hp||1)+99999; /* debug: one hit, any weapon, one kill */
  e.hp-=dmg;e.hurtT=0.5;
  if(e.pfloor!=null&&e.hp<e.pfloor)e.hp=e.pfloor;
  for(const m of e.mats)m.emissive&&m.emissive.setRGB(0.45,0,0);
  const l=Math.hypot(kx,kz)||1;
  {const _kr=MOBT[e.mt].kbRes?1-MOBT[e.mt].kbRes:1;e.vx+=kx/l*6*_kr;e.vz+=kz/l*6*_kr;e.vy=Math.max(e.vy,5*_kr);}
  playS('hit');
  if(!MOBT[e.mt].hostile&&e.mt!=='alien'){e.mode='flee';e.tT=4;e.dir=Math.atan2(e.x-P.x,e.z-P.z);}
  else{
    const cfg=mobSenseCfg(MOBT[e.mt]);
    e.alert=1;e.memT=cfg.mem;e.canSee=true;
    if(P){e.lastX=P.x;e.lastY=P.y;e.lastZ=P.z;}
    e.mode='chase';
  }
  if(e.hp<=0)killMob(e);
}
function killMob(e){
  const T=MOBT[e.mt];
  if(e.blockId)spawnDrop(e.x,e.y+0.4,e.z,{id:e.blockId,count:1},0,2,0);
  if(e.mt==='snake'&&e.segs&&e.segs.length)
    spawnDrop(e.x,e.y+0.4,e.z,{id:IT.APPLE,count:Math.min(8,e.segs.length)},0,2,0);
  if(DIM!=='puppet'&&Math.random()<FIG_CHANCE)
    spawnDrop(e.x,e.y+0.6,e.z,{id:IT.FIGURINE,count:1,mob:{t:e.mt}},(Math.random()-0.5)*2,2.5,(Math.random()-0.5)*2);
  if(GR.ghosts&&DIM!=='puppet'&&Math.random()<GHOST_CHANCE)spawnGhost(e.mt,e.x,e.y+0.5,e.z);
  if(T.drop){
    const n=T.drop.min+Math.floor(Math.random()*(T.drop.max-T.drop.min+1));
    if(n>0)spawnDrop(e.x,e.y+0.4,e.z,{id:T.drop.id,count:n},(Math.random()-0.5)*2,2,(Math.random()-0.5)*2);
  }
  spawnXP(e.x,e.y+0.5,e.z,T.xp||(T.hostile?5:2));
  if(T.pmob)mpOnKill(e);
  if(T.boss)bossLoot(e);
  burstParticles(e.x,e.y+e.h*0.5,e.z,B.TNT,8,0.5);if(e.mesh&&e.mesh.userData&&e.mesh.userData.voRig&&typeof voStartDeath==='function')voStartDeath(e);removeEnt(e);
}
function mobSenseCfg(T){
  return {
    sight:T.sight||(T.boss?26:(T.nuke?22:16)),
    fov:T.fov!=null?T.fov:(T.boss?-1:0.42),
    hear:T.hear||(T.boss?10:(T.nuke?8:4.5)),
    mem:T.mem||(T.boss?12:6)
  };
}
function mobSeesTarget(e,tx,ty,tz){
  const a=[e.x,e.y+e.h*0.85,e.z];
  const dx=tx-a[0],dy=ty-a[1],dz=tz-a[2];
  const ds=Math.hypot(dx,dy,dz);
  if(ds<0.05)return true;
  const hit=raycastB(a[0],a[1],a[2],dx/ds,dy/ds,dz/ds,ds);
  return !hit;
}
function mobSees(e,target=P){
  if(target!==P)return mobSeesTarget(e,target.x,target.y+1.4,target.z);
  const b=eyePos();
  return mobSeesTarget(e,b[0],b[1],b[2]);
}
function emitNoise(x,y,z,radius,byPlayer){
  if(!entities||!radius||radius<=0)return;
  for(const e of entities){
    if(!e||e.t!=='mob'||e.dead)continue;
    const T=MOBT[e.mt];if(!T)continue;
    const hostileNow=e.mt==='alien'?e.mood==='h':(T.fly?!!e.angry:!!T.hostile);
    if(!hostileNow)continue;
    if(byPlayer&&P&&P.mode==='c'&&!T.nuke)continue;
    const d=Math.hypot(x-e.x,y-e.y,z-e.z);
    if(d>radius)continue;
    const cfg=mobSenseCfg(T);
    const loud=1-d/radius;
    e.alert=Math.min(1,(e.alert||0)+Math.max(0.35,loud*0.9));
    e.lastX=x;e.lastY=y;e.lastZ=z;
    e.memT=Math.max(e.memT||0,cfg.mem*0.85);
    if(e.alert>=1)e.mode='chase';
    else if(e.mode==='idle'||e.mode==='wander'){e.mode='suspicious';e.tT=2.5;}
  }
}
function mobDetect(e,T,dt,target,isBot){
  const cfg=mobSenseCfg(T);
  e.alertSndT=Math.max(0,(e.alertSndT||0)-dt);
  const valid=!!target&&(isBot||(!P.dead&&(P.mode!=='c'||T.nuke)));
  if(e.focus!==target){
    if(e.focus)e.memT=0;
    e.focus=target;
    e.losT=0;e.canSee=false;e.route=null;e.routeT=0;
  }
  if(!valid){
    e.focus=null;e.canSee=false;e.alert=0;e.memT=0;
    if(e.mode==='chase'||e.mode==='suspicious')e.mode='idle';
    return {aggro:false,searching:false,seen:false};
  }
  const tdx=target.x-e.x,tdy=target.y-e.y,tdz=target.z-e.z;
  const td=Math.hypot(tdx,tdz),d3=Math.hypot(tdx,tdy,tdz);
  const sneak=!isBot&&!!P.sneak;
  const sprint=!isBot&&!!P.sprint;
  const stHeld=!isBot&&typeof heldStack==='function'?heldStack():null;
  const lit=!isBot&&stHeld&&stHeld.id===B.TORCH;
  let sightMult=sneak?0.55:(sprint?1.35:1.0);
  if(!isBot&&!sunUp()&&!lit&&!T.boss)sightMult*=0.85;
  const hearMult=sneak?0.45:(sprint?1.75:1.0);
  const effSight=cfg.sight*sightMult;
  const effHear=cfg.hear*hearMult;
  const nightBlocked=T.nightOnly&&sunUp()&&e.mode!=='chase'&&(e.alert||0)<0.5;
  const heard=nightBlocked?(d3<2.6):(d3<effHear);
  const vertOK=Math.abs(tdy)<=(T.boss?16:10)||e.mode==='chase';
  const fx=Math.sin(e.yaw),fz=Math.cos(e.yaw);
  const dot=td>0.01?(tdx*fx+tdz*fz)/td:1;
  const inCone=e.mode==='chase'||(e.alert||0)>=0.5||cfg.fov<=-1||dot>=cfg.fov;
  e.losT=(e.losT||0)-dt;
  if(!nightBlocked&&vertOK&&d3<=effSight&&inCone){
    if(e.losT<=0){
      e.losT=0.2+Math.random()*0.05;
      e.canSee=mobSees(e,target);
    }
  }else{
    e.canSee=false;
  }
  const prevMode=e.mode;
  const seenNow=!!(e.canSee||heard);
  if(seenNow){
    e.lastX=target.x;e.lastY=target.y;e.lastZ=target.z;
    e.memT=cfg.mem;
    if(heard||td<=8.5||T.boss||e.mode==='chase'){
      e.alert=1;
    }else{
      const rate=(1.5-0.75*(d3/Math.max(1,effSight)))*(sneak?0.65:1.15);
      e.alert=Math.min(1,(e.alert||0)+dt*Math.max(0.35,rate));
    }
  }else{
    e.memT=Math.max(0,(e.memT||0)-dt);
    if(e.memT<=0)e.alert=Math.max(0,(e.alert||0)-dt*0.55);
  }
  if((e.alert||0)>=1&&(seenNow||e.memT>0)){
    if(prevMode!=='chase'&&e.alertSndT<=0&&!T.boom){
      e.alertSndT=6;
      if(typeof playS==='function')playS(e.mt==='skel'?'click':'growl');
    }
    e.mode='chase';
  }else if((e.alert||0)>0.05){
    e.mode='suspicious';
  }else if(e.mode==='chase'||e.mode==='suspicious'){
    e.mode='idle';e.tT=1+Math.random()*2;
  }
  const searching=e.mode==='chase'&&!seenNow&&e.memT>0;
  return {aggro:e.mode==='chase',searching,seen:seenNow};
}
function updateMob(e,dt){
  const T=MOBT[e.mt];
  e.hurtT=Math.max(0,e.hurtT-dt);
  if(e.hurtT<0.2)for(const m of e.mats)m.emissive&&m.emissive.setRGB(0,0,0);
  e.atkT=Math.max(0,e.atkT-dt);
  if(GR.freezeMobs){e.vx=e.vy=e.vz=0;e.mesh.position.set(e.x,e.y,e.z);return;} /* held in place until the rule is off */
  if(T.pmob&&PREG.brain[e.mt])return mpBrain(e,dt,T);
  if(T.mg)return mgBrain(e,dt,T);
  if(e.mt==='blockling')return blocklingBrain(e,dt,T);
  if(e.mt==='snake')return snakeBrain(e,dt,T);
  if(T.fly)return dragonBrain(e,dt,T);
  const pdx=P.x-e.x,pdz=P.z-e.z;
  const pd=Math.hypot(pdx,pdz);
  /* daylight burn (the aether's light is kinder — the undead endure it) */
  if(T.burns&&DIM!=='aether'&&sunUp()&&skyOpen(Math.floor(e.x),Math.floor(e.y+0.5),Math.floor(e.z))
     &&getBlock(Math.floor(e.x),Math.floor(e.y+0.5),Math.floor(e.z))!==B.WATER){
    e.burnAcc+=dt;
    if(e.burnAcc>1){e.burnAcc=0;e.hp-=2;e.hurtT=0.4;
      for(const m of e.mats)m.emissive&&m.emissive.setRGB(0.5,0.2,0);
      burstParticles(e.x,e.y+e.h,e.z,B.TORCH,3,0.3);
      if(e.hp<=0){killMob(e);return;}}
  }
  /* AI state */
  if(e.mt==='alien')alienBrain(e,dt,pd,pdx,pdz);
  const hostileNow=e.mt==='alien'?e.mood==='h':T.hostile;
  const _tb=hostileNow?mobBotTarget(e,T,pd):null;
  const tdx=_tb?_tb.x-e.x:pdx,tdz=_tb?_tb.z-e.z:pdz,td=_tb?Math.hypot(tdx,tdz):pd,tty=_tb?_tb.y:P.y;
  const det=hostileNow?mobDetect(e,T,dt,_tb||P,!!_tb):{aggro:false,searching:false,seen:false};
  const aggro=det.aggro;
  e.tT-=dt;
  if(e.mode==='idle'&&e.tT<=0){
    e.mode='wander';e.tT=2+Math.random()*4;e.dir=Math.random()*6.28;
    if(e.mt==='pig')e.tT*=.4;
    if(e.mt==='cow')e.dir=e.yaw+(Math.random()-.5)*Math.PI;
    if(T.quad){
      let nearest=e.mt==='sheep'?8:1.4;
      for(const other of entities){
        if(other===e||other.dead||!MOBT[other.mt]||!MOBT[other.mt].quad||Math.abs(e.y-other.y)>1.5)continue;
        const dx=other.x-e.x,dz=other.z-e.z,d=Math.hypot(dx,dz);
        if(d>=nearest||d===0||(d>=1.4&&other.mt!==e.mt))continue;
        nearest=d;
        if(d<1.4)e.dir=Math.atan2(-dx,-dz);
        else if(d>3)e.dir=Math.atan2(dx,dz);
      }
    }
  }
  else if(e.mode==='wander'&&e.tT<=0){e.mode='idle';e.tT=1+Math.random()*3;}
  else if(e.mode==='flee'&&e.tT<=0)e.mode='idle';
  let mvx=0,mvz=0,spd=T.spd*2.2;
  let lookX=tdx,lookZ=tdz;
  if(e.mode==='wander'){mvx=Math.sin(e.dir);mvz=Math.cos(e.dir);spd*=0.55;}
  else if(e.mode==='flee'){mvx=Math.sin(e.dir);mvz=Math.cos(e.dir);spd*=1.25;}
  else if(e.mode==='suspicious'){
    lookX=(e.lastX!=null?e.lastX:e.x+tdx)-e.x;
    lookZ=(e.lastZ!=null?e.lastZ:e.z+tdz)-e.z;
  }else if(e.mode==='chase'){
    if(det.searching){
      const lx=(e.lastX!=null?e.lastX:e.x)-e.x,lz=(e.lastZ!=null?e.lastZ:e.z)-e.z;
      const ld=Math.hypot(lx,lz);
      lookX=lx;lookZ=lz;
      if(ld>1.2){mvx=lx/ld;mvz=lz/ld;spd*=0.85;}
      else{e.memT=Math.min(e.memT||0,1.0);}
    }else if(td>0.01){
      let to=1;
      if(T.ranged){to=td>10?1:(td<7?-1:0);}
      if(T.boom&&td<2.8)to=0;
      mvx=tdx/td*to;mvz=tdz/td*to;
    }
  }
  if(aggro&&!det.searching&&td>0){
    if(e.mt==='imp'&&e.atkT>.55){mvx=-tdx/td;mvz=-tdz/td;}
    if(e.mt==='cherub'&&td>1.5){
      const side=e.flank||1;
      mvx=(tdx*.8-tdz*.6*side)/td;mvz=(tdz*.8+tdx*.6*side)/td;
    }
  }
  if(T.quad&&e.onGround&&(mvx||mvz)){
    const x=e.x+mvx*(e.hw+.55),z=e.z+mvz*(e.hw+.55);
    if(!nStand(Math.floor(x),Math.floor(e.y+.05),Math.floor(z))){
      mvx=mvz=0;e.dir+=Math.PI*.5;
    }
  }
  if(e.mt==='titan'){
    if(aggro)titanExtra(e,dt,_tb||P,td);
    else e.titanMove=null;
    if(e.titanMove){
      lookX=e.titanMove.x-e.x;lookZ=e.titanMove.z-e.z;
      mvx=mvz=0;
    }
  }
  const undead=e.mt==='zombie'||e.mt==='skel';
  if(undead&&aggro&&e.onGround){
    e.routeT=(e.routeT||0)-dt;
    const retreat=T.ranged&&mvx*lookX+mvz*lookZ<0;
    const nx=e.x+mvx*.65,nz=e.z+mvz*.65;
    const blocked=boxCollides(nx,e.y,nz,e.hw,e.h)||
      !boxCollides(nx,e.y-1.1,nz,e.hw,1.1);
    if(retreat){
      if(blocked||!boxCollides(nx,e.y-.1,nz,e.hw,.1))mvx=mvz=0;
      e.route=null;
    }else if(e.route||blocked){
      if(blocked&&!e.route&&e.routeT<=0){
        const nav={e};
        navStart(nav,e.lastX,e.lastY,e.lastZ,.5,{noDig:true,noBuild:true,max:64});
        navStep(nav,64);
        e.route=nav.pf.full?nav.pf.path:null;
        e.routeT=.6+Math.random()*.3;
      }
      const step=e.route&&e.route[0],goal=e.route&&e.route[e.route.length-1];
      if(step&&step.y>=e.y-1.1&&nStand(step.x,step.y,step.z)&&
         Math.hypot(e.lastX-goal.x-.5,e.lastZ-goal.z-.5)<2){
        const dx=step.x+.5-e.x,dz=step.z+.5-e.z,d=Math.hypot(dx,dz);
        if(d<.18)e.route.shift();
        mvx=dx/Math.max(.18,d);mvz=dz/Math.max(.18,d);
      }else{
        e.route=null;
        if(blocked)mvx=mvz=0;
      }
    }
  }else if(!aggro)e.route=null;
  const rush=e.mt==='infernis'||e.mt==='spider';
  const heavy=e.mt==='boss';
  const warned=undead||heavy||rush;
  const target=_tb||P;
  const windupTime=T.ranged ? .5 : heavy ? .6 : rush ? .45 : .3;
  let strike=false;
  if(warned){
    const reach=T.ranged?15:rush?7:heavy?2.4:1.7;
    const ready=aggro&&td<reach&&(T.ranged||Math.abs(tty-e.y)<(T.boss?3:2))&&
      e.atkT<=0&&mobSees(e,target);
    if(e.rush){
      e.rush-=dt;
      if(!aggro||target!==e.attackTarget||e.rush<=0||!mobSees(e,target)){
        e.rush=0;e.attackTarget=null;e.atkT=.85;
      }else strike=true;
    }else if(!ready||e.attackTarget!==target){
      if((heavy||rush)&&e.attackTarget)e.atkT=.85;
      e.attackTarget=ready&&e.atkT<=0?target:null;
      e.windup=0;
      if(e.attackTarget&&(heavy||rush)){
        e.aimX=tdx/(td||1);e.aimZ=tdz/(td||1);
        playS('growl');
      }
    }else{
      e.windup+=dt/windupTime;
      if(e.windup>=1){
        e.windup=0;
        if(rush)e.rush=.65;
        else{
          strike=!heavy||tdx*e.aimX+tdz*e.aimZ>td*.65;
          if(!strike)e.atkT=.85;
          e.attackTarget=null;
          e.recover=1;
        }
      }
    }
    if(!strike)e.recover=Math.max(0,(e.recover||0)-dt/.25);
    if((rush||heavy)&&e.attackTarget){
      lookX=e.aimX;lookZ=e.aimZ;
      mvx=e.rush?lookX:0;mvz=e.rush?lookZ:0;
      spd=T.boss?11:8;
    }else if((rush||heavy)&&e.atkT>.3)mvx=mvz=0;
  }
  /* melee / ranged / boom */
  if(e.mode==='chase'){
    if(T.dmg&&!e.titanMove&&(!warned||strike)&&td<(T.boss?2.4:1.7)&&Math.abs(tty-e.y)<(T.boss?3:2)&&e.atkT<=0){
      if(rush){e.rush=0;e.attackTarget=null;mvx=mvz=0;}
      e.atkT=T.boss?1.4:1.1-(undead?windupTime:0);
      if(e.mt==='cherub')e.flank=-(e.flank||1);
      if(_tb)mobHitBot(_tb,e,T,T.dmg,tdx,tdz);
      else{LASTDMG={by:mobNameOf(e.mt),how:'mob',t:AG_T};damagePlayer(T.dmg,pdx,pdz);
      if(T.boss&&!P.dead){P.vy=Math.max(P.vy,9.5);playS('thud');}}
    }
    if(T.ranged&&strike){
      e.atkT=1.9-windupTime;
      const a=[e.x,e.y+e.h*0.8,e.z],b=_tb?[_tb.x,_tb.y+1.4,_tb.z]:eyePos();
      const dx=b[0]-a[0],dy=b[1]-a[1]+td*0.06,dz=b[2]-a[2];
      const dl=Math.hypot(dx,dy,dz);
      spawnArrow(a[0],a[1],a[2],dx/dl*18,dy/dl*18,dz/dl*18,'m',3);
      playS('bow');
    }
  }
  if(T.boom){
    const trig=T.nuke?3.6:3;
    const cap=T.nuke?1.0:1.5;
    if(aggro&&td<trig){
      if(!e.hissed){e.hissed=true;playS('fuse');if(T.nuke)playS('rumble');if(e.mt==='nuker')playS('click');}
      e.fuse+=dt;
      const rate=e.mt==='nuker'?9:(T.nuke?3:6);
      const fl=(e.fuse*rate|0)%2===0;
      const w=T.nuke?1:0.7;
      for(const m of e.mats)m.emissive&&m.emissive.setRGB(fl?w:0,fl?w:0,fl?w:0);
      if(T.nuke&&e.fuse>cap-0.4){const sw=1+(e.fuse-cap+0.4)*0.6;e.mesh.scale.set(sw,sw,sw);}
      if(e.fuse>cap){
        removeEnt(e);
        if(T.nuke){nukeExplode(e.x,e.y+e.h*0.5,e.z);return;}
        spawnDrop(e.x,e.y+0.6,e.z,{id:IT.GUNPOWDER,count:1+(Math.random()<0.5?1:0)},
          (Math.random()-0.5)*3,4,(Math.random()-0.5)*3);
        explode(e.x,e.y+e.h*0.5,e.z,3,true);return;
      }
    }else if(e.fuse>0){e.fuse=aggro?Math.max(0,e.fuse-dt*1.5):0;if(e.fuse===0){e.hissed=false;
      e.mesh.scale.set(1,1,1);
      for(const m of e.mats)m.emissive&&m.emissive.setRGB(0,0,0);}}
  }
  /* physics */
  const mfb=getBlock(Math.floor(e.x),Math.floor(e.y+0.3),Math.floor(e.z));
  const inW=mfb===B.WATER;
  if(mfb===B.LAVA)hurtMob(e,2,0,0);
  if(e.onGround&&getBlock(Math.floor(e.x),Math.floor(e.y)-1,Math.floor(e.z))===B.TRAMP){e.vy=7;e.onGround=false;}
  if(inW){e.vy=lerp(e.vy,2.2,0.08);}else e.vy-=GRAV*dt;
  if(e.vy<-45)e.vy=-45;
  const k=1-Math.exp(-dt*(e.onGround?12:3));
  e.vx=lerp(e.vx,mvx*spd,k);e.vz=lerp(e.vz,mvz*spd,k);
  const prevX=e.x,prevZ=e.z;
  const wall=moveBody(e,e.vx*dt,e.vy*dt,e.vz*dt,false);
  if(wall&&e.rush){
    e.rush=0;e.attackTarget=null;e.atkT=.85;e.vx=e.vz=0;
  }else if(wall&&e.onGround&&!inW)e.vy=7.6;
  if(e.y<-40){removeEnt(e);return;}
  /* visuals */
  if(e.mode!=='idle'){
    const want=(e.mode==='suspicious'||(undead&&aggro))?Math.atan2(lookX,lookZ):Math.atan2(mvx!==0||mvz!==0?mvx:lookX, mvx!==0||mvz!==0?mvz:lookZ);
    e.yaw+=(((want-e.yaw+Math.PI*3)%(Math.PI*2))-Math.PI)*Math.min(1,dt*8);
  }
  e.mesh.position.set(e.x,e.y,e.z);
  e.mesh.rotation.y=e.yaw;
  if(e.mesh&&e.mesh.userData&&e.mesh.userData.voRig&&typeof voAnimMob==='function'){voAnimMob(e,dt,T,Math.hypot(e.x-prevX,e.z-prevZ));return;}
  const hv=Math.hypot(e.vx,e.vz);
  e.anim+=dt*hv*3.2;
  for(const L of e.legs){
    const sw=Math.sin(e.anim+L.ph)*L.amp*Math.min(1,hv);
    if(L.ax==='x')L.g.rotation.x=sw;
    else L.g.rotation.z=L.base+sw*0.6;
  }
}

