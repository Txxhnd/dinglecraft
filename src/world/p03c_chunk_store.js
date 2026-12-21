/* ----- chunk store ----- */
const chunks=new Map();        /* ckey -> {bl,cx,cz,dirty,meshes,edits} */
const chunkEdits=new Map();    /* ckey -> Map("lx,y,lz" -> id)  (persists across unload) */
const blockEnts=new Map();     /* bkey -> {t:'furnace'|'chest',...} */
const torches=new Set();       /* bkey of placed torches */
const LEAF_DECAY=new Map();    /* bkey -> {x,y,z,t} */
const PLACED_LEAVES=new Set(); /* bkey of player-placed leaves */
let frameCount=0;

function createChunk(cx,cz){
  const k=ckey(cx,cz);
  const bl=genChunk(cx,cz);
  let ed=chunkEdits.get(k);
  if(!ed){ed=new Map();chunkEdits.set(k,ed);}
  if(ed.size){
    for(const [lk,id] of ed){
      const p=lk.split(',');
      const lx=+p[0],y=+p[1],lz=+p[2];
      bl[bidx(lx,y,lz)]=id;
    }
    for(const [lk,id] of ed){
      if(id!==B.FLOWER_R&&id!==B.FLOWER_Y&&id!==B.TALLGRASS&&id!==B.CACTUS)continue;
      const p=lk.split(',');
      if(+p[1]>0&&bl[bidx(+p[0],+p[1]-1,+p[2])]===B.LAWN)
        LWN.set(bkey(cx*CH+ +p[0],+p[1],cz*CH+ +p[2]),{p:id,cd:0});
    }
  }
  applyCraters(bl,ed,cx,cz);
  const ch={bl,cx,cz,dirty:true,meshes:null,edits:ed};
  chunks.set(k,ch);
  _ucPending=true;
  markDirty(cx-1,cz);markDirty(cx+1,cz);markDirty(cx,cz-1);markDirty(cx,cz+1);
  return ch;
}
function markDirty(cx,cz){
  const ch=chunks.get(ckey(cx,cz));
  if(ch&&!ch.dirty){ch.dirty=true;_ucPending=true;}
}
function chunkAt(x,z){
  return chunks.get(ckey(Math.floor(x/CH),Math.floor(z/CH)));
}
function getBlock(x,y,z){
  if(y<0)return B.BEDROCK;
  if(y>=WH)return B.AIR;
  const cx=Math.floor(x/CH),cz=Math.floor(z/CH);
  const ch=chunks.get(ckey(cx,cz));
  if(!ch)return B.AIR;
  return ch.bl[bidx(x-cx*CH,y,z-cz*CH)];
}
function setBlock(x,y,z,id){
  if(y<0||y>=WH)return;
  if(MGP_ON&&mgProtect(x,y,z,id))return;
  const cx=Math.floor(x/CH),cz=Math.floor(z/CH);
  const ch=chunks.get(ckey(cx,cz));
  if(!ch)return;
  const lx=x-cx*CH,lz=z-cz*CH;
  const i=bidx(lx,y,lz);
  const old=ch.bl[i];
  if(old===id)return;
  ch.bl[i]=id;
  ch.edits.set(lx+','+y+','+lz,id);
  if(AG_ACTIVE)ownTrack(x,y,z,old,id);
  const k=bkey(x,y,z);
  if(isTorch(old))torches.delete(k);
  if(isTorch(id))torches.add(k);
  if(isLeafId(old)&&!isLeafId(id))PLACED_LEAVES.delete(k);
  if(isDoorId(old)&&!isDoorId(id)){
    const py=DEFS[old].door.half?y-1:y+1;
    if(isDoorId(getBlock(x,py,z)))setBlock(x,py,z,B.AIR);
  }
  ch.dirty=true;_ucPending=true;
  if(id===B.WATER)flowAround(x,y,z);
  else if(id===B.AIR&&old!==B.AIR)flowPush(x,y,z);
  if(id===B.TCORE)TITQ.push({x,y,z,t:2.2,pT:0});
  if(lx===0)markDirty(cx-1,cz);
  if(lx===CH-1)markDirty(cx+1,cz);
  if(lz===0)markDirty(cx,cz-1);
  if(lz===CH-1)markDirty(cx,cz+1);
  checkFalling(x,y+1,z);
  if(id!==B.AIR&&DEFS[id].gravity)checkFalling(x,y,z);
  if(DEFS[id].solid===false)checkTorchPop(x,y,z);
  if((isLogId(old)||isLeafId(old))&&!isLogId(id)&&!isLeafId(id))queueLeafDecay(x,y,z);
}
function queueLeafDecay(x,y,z){
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
    if(!dx&&!dy&&!dz)continue;
    const nx=x+dx,ny=y+dy,nz=z+dz;
    if(ny<0||ny>=WH||!chunkAt(nx,nz))continue;
    if(!isLeafId(getBlock(nx,ny,nz)))continue;
    const k=bkey(nx,ny,nz);
    if(PLACED_LEAVES.has(k))continue;
    if(!LEAF_DECAY.has(k))LEAF_DECAY.set(k,{x:nx,y:ny,z:nz,t:0.8+Math.random()*2.5});
  }
}
function leafHasLog(x,y,z,maxD){
  const seen=new Set([x+','+y+','+z]);
  const q=[[x,y,z,0]];
  let qi=0;
  const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  while(qi<q.length){
    const [cx,cy,cz,d]=q[qi++];
    if(d>=maxD)continue;
    for(const [dx,dy,dz] of dirs){
      const nx=cx+dx,ny=cy+dy,nz=cz+dz;
      if(ny<0||ny>=WH||!chunkAt(nx,nz))continue;
      const sk=nx+','+ny+','+nz;
      if(seen.has(sk))continue;
      seen.add(sk);
      const id=getBlock(nx,ny,nz);
      if(isLogId(id))return true;
      if(isLeafId(id))q.push([nx,ny,nz,d+1]);
    }
  }
  return false;
}
function tickLeafDecay(dt){
  if(!LEAF_DECAY.size)return;
  for(const [k,e] of LEAF_DECAY){
    e.t-=dt;
    if(e.t>0)continue;
    LEAF_DECAY.delete(k);
    if(PLACED_LEAVES.has(k))continue;
    if(keyDim(k)!==DIM||!chunkAt(e.x,e.z))continue;
    const id=getBlock(e.x,e.y,e.z);
    if(!isLeafId(id))continue;
    if(!leafHasLog(e.x,e.y,e.z,4)){
      setBlock(e.x,e.y,e.z,B.AIR);
      if(typeof burstParticles==='function')burstParticles(e.x+0.5,e.y+0.5,e.z+0.5,id,4,0.45);
    }
  }
}
function surfaceTop(x,z){
  const ch=chunkAt(x,z);
  if(!ch)return DIM==='puppet'?mpSurf(x,z):colInfo(x,z).h;
  const lx=x-ch.cx*CH,lz=z-ch.cz*CH;
  for(let y=WH-1;y>=0;y--){
    const id=ch.bl[bidx(lx,y,lz)];
    if(id!==B.AIR&&DEFS[id].solid!==false)return y;
  }
  return 0;
}
function skyOpen(x,y,z){
  const ch=chunkAt(x,z);
  if(!ch)return true;
  const lx=x-ch.cx*CH,lz=z-ch.cz*CH;
  for(let yy=y+1;yy<WH;yy++){
    if(DEFS[ch.bl[bidx(lx,yy,lz)]].opq)return false;
  }
  return true;
}

