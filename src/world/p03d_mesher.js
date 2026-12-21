/* ----- mesher ----- */
function buildFaces(){
  const defs=[
    {n:[0,1,0], u:[0,0,1],  v:[1,0,0], o:[0,1,0], sh:1.0},
    {n:[0,-1,0],u:[1,0,0],  v:[0,0,1], o:[0,0,0], sh:0.55},
    {n:[1,0,0], u:[0,0,-1], v:[0,1,0], o:[1,0,1], sh:0.8},
    {n:[-1,0,0],u:[0,0,1],  v:[0,1,0], o:[0,0,0], sh:0.8},
    {n:[0,0,1], u:[1,0,0],  v:[0,1,0], o:[0,0,1], sh:0.65},
    {n:[0,0,-1],u:[-1,0,0], v:[0,1,0], o:[1,0,0], sh:0.65}];
  return defs.map(d=>{
    const verts=[],ao=[],uvc=[[0,0],[1,0],[1,1],[0,1]];
    const na=d.n[0]!==0?0:(d.n[1]!==0?1:2);
    const t=[0,1,2].filter(a=>a!==na);
    for(const c of uvc){
      const p=[d.o[0]+d.u[0]*c[0]+d.v[0]*c[1],
               d.o[1]+d.u[1]*c[0]+d.v[1]*c[1],
               d.o[2]+d.u[2]*c[0]+d.v[2]*c[1]];
      verts.push(p);
      const s1=[0,0,0],s2=[0,0,0],cc=[0,0,0];
      s1[na]=s2[na]=cc[na]=d.n[na];
      s1[t[0]]=p[t[0]]===1?1:-1;
      s2[t[1]]=p[t[1]]===1?1:-1;
      cc[t[0]]=s1[t[0]];cc[t[1]]=s2[t[1]];
      ao.push([s1,s2,cc]);
    }
    return {n:d.n,verts,ao,sh:d.sh};
  });
}
const FACES=buildFaces();
function faceVisible(id,nid){
  const d=DEFS[id],nd=DEFS[nid];
  if(id===nid&&d.cullSame)return false;
  if(nd.opq)return false;
  if(d.bucket==='wat'&&nid===B.WATER)return false;
  return true;
}
function newBuf(){return {p:[],n:[],u:[],c:[],ix:[],vc:0};}
function addQuad(b,x,y,z,F,uvr,br,lower){
  const u0=uvr[0],v0=uvr[1],u1=uvr[2],v1=uvr[3];
  const V0=F.verts[0],V1=F.verts[1],V2=F.verts[2],V3=F.verts[3];
  const nx=F.n[0],ny=F.n[1],nz=F.n[2];
  const b0=br[0],b1=br[1],b2=br[2],b3=br[3];
  const p=b.p,n=b.n,u=b.u,c=b.c,ix=b.ix;
  p.push(
    x+V0[0],y+V0[1]-(V0[1]===1?lower:0),z+V0[2],
    x+V1[0],y+V1[1]-(V1[1]===1?lower:0),z+V1[2],
    x+V2[0],y+V2[1]-(V2[1]===1?lower:0),z+V2[2],
    x+V3[0],y+V3[1]-(V3[1]===1?lower:0),z+V3[2]);
  n.push(nx,ny,nz,nx,ny,nz,nx,ny,nz,nx,ny,nz);
  u.push(u0,v0,u1,v0,u1,v1,u0,v1);
  c.push(b0,b0,b0,b1,b1,b1,b2,b2,b2,b3,b3,b3);
  const s=b.vc;
  if(b0+b2<=b1+b3)ix.push(s,s+1,s+2,s,s+2,s+3);
  else ix.push(s+1,s+2,s+3,s+1,s+3,s);
  b.vc+=4;
}
function addQuadFast(b,x,y,z,F,uvr,b0,b1,b2,b3,lower){
  const u0=uvr[0],v0=uvr[1],u1=uvr[2],v1=uvr[3];
  const V0=F.verts[0],V1=F.verts[1],V2=F.verts[2],V3=F.verts[3];
  const nx=F.n[0],ny=F.n[1],nz=F.n[2];
  const p=b.p,n=b.n,u=b.u,c=b.c,ix=b.ix;
  p.push(
    x+V0[0],y+V0[1]-(V0[1]===1?lower:0),z+V0[2],
    x+V1[0],y+V1[1]-(V1[1]===1?lower:0),z+V1[2],
    x+V2[0],y+V2[1]-(V2[1]===1?lower:0),z+V2[2],
    x+V3[0],y+V3[1]-(V3[1]===1?lower:0),z+V3[2]);
  n.push(nx,ny,nz,nx,ny,nz,nx,ny,nz,nx,ny,nz);
  u.push(u0,v0,u1,v0,u1,v1,u0,v1);
  c.push(b0,b0,b0,b1,b1,b1,b2,b2,b2,b3,b3,b3);
  const s=b.vc;
  if(b0+b2<=b1+b3)ix.push(s,s+1,s+2,s,s+2,s+3);
  else ix.push(s+1,s+2,s+3,s+1,s+3,s);
  b.vc+=4;
}
function addCross(b,x,y,z,d){
  const uvr=tileUV(d._t.side);
  const u0=uvr[0],v0=uvr[1],u1=uvr[2],v1=uvr[3];
  const p=b.p,n=b.n,u=b.u,c=b.c,ix=b.ix;
  let s=b.vc;
  const br=d.light?1.0:.92;
  const vw=d.light?0.0:1.0;
  p.push(x+.12,y,z+.12,x+.88,y,z+.88,x+.88,y+1,z+.88,x+.12,y+1,z+.12);
  n.push(0,1,0,0,1,0,0,1,0,0,1,0);
  u.push(u0,v0,u1,v0,u1,v1,u0,v1);
  c.push(br,br,br,br,br,br,br,br,br,br,br,br);
  ix.push(s,s+1,s+2,s,s+2,s+3);
  if(b.vg)b.vg.push(0,0,vw,vw);
  s+=4;
  p.push(x+.88,y,z+.12,x+.12,y,z+.88,x+.12,y+1,z+.88,x+.88,y+1,z+.12);
  n.push(0,1,0,0,1,0,0,1,0,0,1,0);
  u.push(u0,v0,u1,v0,u1,v1,u0,v1);
  c.push(br,br,br,br,br,br,br,br,br,br,br,br);
  ix.push(s,s+1,s+2,s,s+2,s+3);
  if(b.vg)b.vg.push(0,0,vw,vw);
  b.vc=s+4;
}
/* fast typed-array scratch buffer for opaque/water chunk faces (reused across meshChunk calls) */
function makeTBuf(cap){return {p:new Float32Array(cap*12),n:new Float32Array(cap*12),u:new Float32Array(cap*8),c:new Float32Array(cap*12),ix:new Uint32Array(cap*6),vc:0,cap};}
function growTBuf(b){
  const nc=b.cap*2;
  const np=new Float32Array(nc*12),nn=new Float32Array(nc*12),nu=new Float32Array(nc*8),nco=new Float32Array(nc*12),nix=new Uint32Array(nc*6);
  np.set(b.p);nn.set(b.n);nu.set(b.u);nco.set(b.c);nix.set(b.ix);
  b.p=np;b.n=nn;b.u=nu;b.c=nco;b.ix=nix;b.cap=nc;
}
let _tOp=null,_tWat=null;
function ensureTBuf(){if(!_tOp){_tOp=makeTBuf(4096);_tWat=makeTBuf(1024);}}
function addQuadT(b,x,y,z,F,uvr,b0,b1,b2,b3,lower){
  if((b.vc>>2)>=b.cap)growTBuf(b);
  const s=b.vc,p3=s*3,u2=s*2,i6=(s>>2)*6;
  const u0=uvr[0],v0=uvr[1],u1=uvr[2],v1=uvr[3];
  const V=F.verts,V0=V[0],V1=V[1],V2=V[2],V3=V[3];
  const nx=F.n[0],ny=F.n[1],nz=F.n[2];
  const p=b.p,n=b.n,u=b.u,c=b.c,ix=b.ix;
  p[p3]=x+V0[0];p[p3+1]=y+V0[1]-(V0[1]===1?lower:0);p[p3+2]=z+V0[2];
  p[p3+3]=x+V1[0];p[p3+4]=y+V1[1]-(V1[1]===1?lower:0);p[p3+5]=z+V1[2];
  p[p3+6]=x+V2[0];p[p3+7]=y+V2[1]-(V2[1]===1?lower:0);p[p3+8]=z+V2[2];
  p[p3+9]=x+V3[0];p[p3+10]=y+V3[1]-(V3[1]===1?lower:0);p[p3+11]=z+V3[2];
  n[p3]=nx;n[p3+1]=ny;n[p3+2]=nz;n[p3+3]=nx;n[p3+4]=ny;n[p3+5]=nz;
  n[p3+6]=nx;n[p3+7]=ny;n[p3+8]=nz;n[p3+9]=nx;n[p3+10]=ny;n[p3+11]=nz;
  u[u2]=u0;u[u2+1]=v0;u[u2+2]=u1;u[u2+3]=v0;u[u2+4]=u1;u[u2+5]=v1;u[u2+6]=u0;u[u2+7]=v1;
  c[p3]=b0;c[p3+1]=b0;c[p3+2]=b0;c[p3+3]=b1;c[p3+4]=b1;c[p3+5]=b1;
  c[p3+6]=b2;c[p3+7]=b2;c[p3+8]=b2;c[p3+9]=b3;c[p3+10]=b3;c[p3+11]=b3;
  if(b0+b2<=b1+b3){ix[i6]=s;ix[i6+1]=s+1;ix[i6+2]=s+2;ix[i6+3]=s;ix[i6+4]=s+2;ix[i6+5]=s+3;}
  else{ix[i6]=s+1;ix[i6+1]=s+2;ix[i6+2]=s+3;ix[i6+3]=s+1;ix[i6+4]=s+3;ix[i6+5]=s;}
  b.vc=s+4;
}
function sliceTBuf(t){
  const v=t.vc;
  if(!v)return {p:[],n:[],u:[],c:[],ix:[],vc:0};
  return {p:t.p.slice(0,v*3),n:t.n.slice(0,v*3),u:t.u.slice(0,v*2),c:t.c.slice(0,v*3),ix:t.ix.slice(0,(v>>2)*6),vc:v};
}
const AO_CURVES=[[1,1,1,1],[0.55,0.72,0.86,1.0],[0.42,0.64,0.82,1.0]];
let AO_CURVE=AO_CURVES[2];
function setAOMode(mode){
  const m=clamp(mode|0,0,2);
  AO_CURVE=AO_CURVES[m];
  if(typeof chunks!=='undefined'&&chunks){
    for(const ch of chunks.values())ch.dirty=true;
    _ucPending=true;
  }
}
function meshChunk(ch){
  const bl=ch.bl,cx=ch.cx,cz=ch.cz,x0=cx*CH,z0=cz*CH;
  const chN=chunks.get(ckey(cx,cz-1)),blN=chN?chN.bl:null;
  const chS=chunks.get(ckey(cx,cz+1)),blS=chS?chS.bl:null;
  const chW=chunks.get(ckey(cx-1,cz)),blW=chW?chW.bl:null;
  const chE=chunks.get(ckey(cx+1,cz)),blE=chE?chE.bl:null;
  ensureTBuf();
  _tOp.vc=0;_tWat.vc=0;
  const opJ=newBuf(),cutJ=newBuf();
  cutJ.vg=[];
  const bufs={op:opJ,cut:cutJ,wat:null};
  const gb=(x,y,z)=>{
    if(y<0)return B.BEDROCK;
    if(y>=WH)return B.AIR;
    if(x>=0&&x<CH&&z>=0&&z<CH)return bl[(x*WH+y)*CH+z];
    if(x<0&&z>=0&&z<CH)return blW?blW[((x+CH)*WH+y)*CH+z]:0;
    if(x>=CH&&z>=0&&z<CH)return blE?blE[((x-CH)*WH+y)*CH+z]:0;
    if(z<0&&x>=0&&x<CH)return blN?blN[(x*WH+y)*CH+(z+CH)]:0;
    if(z>=CH&&x>=0&&x<CH)return blS?blS[(x*WH+y)*CH+(z-CH)]:0;
    return getBlock(x0+x,y,z0+z);
  };
  const STR_X=WH*CH;
  for(let lx=0;lx<CH;lx++){
    const lxOff=lx*STR_X,inX=lx>0&&lx<CH-1;
    for(let lz=0;lz<CH;lz++){
      const colBase=lxOff+lz,inXZ=inX&&lz>0&&lz<CH-1;
      for(let y=0;y<WH;y++){
        const idx=colBase+y*CH,id=bl[idx];
        if(id===0)continue;
        const d=DEFS[id];
        if(d.bed){addBed(cutJ,lx,y,lz);continue;}
        if(d.crm&&crMesh(bufs,lx,y,lz,d,gb,ch))continue;
        if(d.pcord){piCordMesh(cutJ,lx,y,lz,gb,d);continue;}
        if(d.rail){addRail(cutJ,lx,y,lz,gb);continue;}
        if(d.railup){addRailUp(cutJ,lx,y,lz,d);continue;}
        if(d.ramp){addRamp(cutJ,lx,y,lz,d);continue;}
        if(d.door){addDoor(cutJ,lx,y,lz,d);continue;}
        if(d.wt){addWallTorch(cutJ,lx,y,lz,d);continue;}
        if(typeof voMeshCustomBlock==='function'&&voMeshCustomBlock(cutJ,lx,y,lz,id,d))continue;
        if(d.cross){addCross(cutJ,lx,y,lz,d);continue;}
        const bkt=d.bucket,isOp=bkt==='op',isWat=bkt==='wat',interior=inXZ&&y>0&&y<WH-1;
        for(let f=0;f<6;f++){
          const F=FACES[f],fn=F.n;
          const nid=interior?bl[idx+fn[0]*STR_X+fn[1]*CH+fn[2]]:gb(lx+fn[0],y+fn[1],lz+fn[2]);
          if(nid===id&&d.cullSame)continue;
          if(DEFS[nid].opq)continue;
          if(isWat&&nid===B.WATER)continue;
          const ti=f===0?d._t.top:(f===1?d._t.bot:d._t.side);
          const isEmit=!!(d.light||id===B.LAVA);
          const sh=isEmit?1.0:F.sh;
          let b0=sh,b1=sh,b2=sh,b3=sh;
          if(isOp&&!isEmit){
            const ao=F.ao,ac=AO_CURVE;
            let A=ao[0],a0,a1,a2;
            if(interior){
              a0=DEFS[bl[idx+A[0][0]*STR_X+A[0][1]*CH+A[0][2]]].opq?1:0;
              a1=DEFS[bl[idx+A[1][0]*STR_X+A[1][1]*CH+A[1][2]]].opq?1:0;
              a2=DEFS[bl[idx+A[2][0]*STR_X+A[2][1]*CH+A[2][2]]].opq?1:0;
              b0=sh*ac[(a0&&a1)?0:3-(a0+a1+a2)];
              A=ao[1];a0=DEFS[bl[idx+A[0][0]*STR_X+A[0][1]*CH+A[0][2]]].opq?1:0;a1=DEFS[bl[idx+A[1][0]*STR_X+A[1][1]*CH+A[1][2]]].opq?1:0;a2=DEFS[bl[idx+A[2][0]*STR_X+A[2][1]*CH+A[2][2]]].opq?1:0;
              b1=sh*ac[(a0&&a1)?0:3-(a0+a1+a2)];
              A=ao[2];a0=DEFS[bl[idx+A[0][0]*STR_X+A[0][1]*CH+A[0][2]]].opq?1:0;a1=DEFS[bl[idx+A[1][0]*STR_X+A[1][1]*CH+A[1][2]]].opq?1:0;a2=DEFS[bl[idx+A[2][0]*STR_X+A[2][1]*CH+A[2][2]]].opq?1:0;
              b2=sh*ac[(a0&&a1)?0:3-(a0+a1+a2)];
              A=ao[3];a0=DEFS[bl[idx+A[0][0]*STR_X+A[0][1]*CH+A[0][2]]].opq?1:0;a1=DEFS[bl[idx+A[1][0]*STR_X+A[1][1]*CH+A[1][2]]].opq?1:0;a2=DEFS[bl[idx+A[2][0]*STR_X+A[2][1]*CH+A[2][2]]].opq?1:0;
              b3=sh*ac[(a0&&a1)?0:3-(a0+a1+a2)];
            }else{
              a0=DEFS[gb(lx+A[0][0],y+A[0][1],lz+A[0][2])].opq?1:0;a1=DEFS[gb(lx+A[1][0],y+A[1][1],lz+A[1][2])].opq?1:0;a2=DEFS[gb(lx+A[2][0],y+A[2][1],lz+A[2][2])].opq?1:0;
              b0=sh*ac[(a0&&a1)?0:3-(a0+a1+a2)];
              A=ao[1];a0=DEFS[gb(lx+A[0][0],y+A[0][1],lz+A[0][2])].opq?1:0;a1=DEFS[gb(lx+A[1][0],y+A[1][1],lz+A[1][2])].opq?1:0;a2=DEFS[gb(lx+A[2][0],y+A[2][1],lz+A[2][2])].opq?1:0;
              b1=sh*ac[(a0&&a1)?0:3-(a0+a1+a2)];
              A=ao[2];a0=DEFS[gb(lx+A[0][0],y+A[0][1],lz+A[0][2])].opq?1:0;a1=DEFS[gb(lx+A[1][0],y+A[1][1],lz+A[1][2])].opq?1:0;a2=DEFS[gb(lx+A[2][0],y+A[2][1],lz+A[2][2])].opq?1:0;
              b2=sh*ac[(a0&&a1)?0:3-(a0+a1+a2)];
              A=ao[3];a0=DEFS[gb(lx+A[0][0],y+A[0][1],lz+A[0][2])].opq?1:0;a1=DEFS[gb(lx+A[1][0],y+A[1][1],lz+A[1][2])].opq?1:0;a2=DEFS[gb(lx+A[2][0],y+A[2][1],lz+A[2][2])].opq?1:0;
              b3=sh*ac[(a0&&a1)?0:3-(a0+a1+a2)];
            }
          }
          const lower=(isWat&&f===0&&(y+1<WH?bl[idx+CH]:0)!==B.WATER)?.12:0;
          if(isOp)addQuadT(_tOp,lx,y,lz,F,tileUV(ti),b0,b1,b2,b3,lower);
          else if(isWat)addQuadT(_tWat,lx,y,lz,F,tileUV(ti),b0,b1,b2,b3,lower);
          else{
            const vc0=cutJ.vc;
            addQuadFast(cutJ,lx,y,lz,F,tileUV(ti),b0,b1,b2,b3,lower);
            const lw=(id===B.LEAF_O||id===B.LEAF_B||id===B.LEAF_S)?0.35:0.0;
            while(cutJ.vg.length<vc0)cutJ.vg.push(0);
            cutJ.vg.push(lw,lw,lw,lw);
          }
        }
      }
    }
  }
  const opOut=sliceTBuf(_tOp);
  if(opJ.vc){
    /* merge any rare crMesh opaque geometry appended to opJ */
    const mp=new Float32Array(opOut.p.length+opJ.p.length);mp.set(opOut.p);mp.set(opJ.p,opOut.p.length);
    const mn=new Float32Array(opOut.n.length+opJ.n.length);mn.set(opOut.n);mn.set(opJ.n,opOut.n.length);
    const mu=new Float32Array(opOut.u.length+opJ.u.length);mu.set(opOut.u);mu.set(opJ.u,opOut.u.length);
    const mc=new Float32Array(opOut.c.length+opJ.c.length);mc.set(opOut.c);mc.set(opJ.c,opOut.c.length);
    const off=opOut.vc,mix=new Uint32Array(opOut.ix.length+opJ.ix.length);mix.set(opOut.ix);
    for(let i=0;i<opJ.ix.length;i++)mix[opOut.ix.length+i]=opJ.ix[i]+off;
    opOut.p=mp;opOut.n=mn;opOut.u=mu;opOut.c=mc;opOut.ix=mix;opOut.vc=off+opJ.vc;
  }
  bufs.op=opOut;bufs.wat=sliceTBuf(_tWat);
  return bufs;
}
function disposeChunkMeshes(ch){
  if(ch.meshes)for(const m of ch.meshes){scene.remove(m);m.geometry.dispose();}
  ch.meshes=null;
}
function applyMesh(ch,bufs){
  disposeChunkMeshes(ch);
  ch.meshes=[];
  const mats={op:matOp,cut:matCut,wat:matWat};
  for(const k in bufs){
    const b=bufs[k];
    if(!b.vc)continue;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));
    if(k==='cut'){
      const vg=new Float32Array(b.vc);
      if(b.vg)for(let i=0;i<b.vg.length&&i<b.vc;i++)vg[i]=b.vg[i];
      g.setAttribute('aVeg',new THREE.Float32BufferAttribute(vg,1));
    }
    g.setIndex(Array.isArray(b.ix)?b.ix:new THREE.BufferAttribute(b.ix,1));
    if(g.computeBoundingSphere)g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mats[k]);
    if(shadowsOn()&&k!=='wat'){m.castShadow=true;m.receiveShadow=true;}
    else if(shadowsOn())m.receiveShadow=true;
    if(TP.hr&&k==='cut'&&HRW.on&&HRW.cutDepth)m.customDepthMaterial=HRW.cutDepth;
    m.position.set(ch.cx*CH,0,ch.cz*CH);
    if(k==='cut')m.renderOrder=1;
    if(k==='wat')m.renderOrder=2;
    scene.add(m);
    ch.meshes.push(m);
  }
  ch.dirty=false;
  if(TP.hr)tpEmit('mesh',ch);
}
let RD=8;
const _need=[];
let _ucPcx=1e9,_ucPcz=1e9,_ucRD=-1,_ucDim='',_ucPending=true;
function updateChunks(){
  const pcx=Math.floor(P.x/CH),pcz=Math.floor(P.z/CH);
  const moved=pcx!==_ucPcx||pcz!==_ucPcz||RD!==_ucRD||DIM!==_ucDim;
  if(moved||_ucPending){
    const t0=performance.now();
    _ucPcx=pcx;_ucPcz=pcz;_ucRD=RD;_ucDim=DIM;
    _need.length=0;
    for(let dx=-RD;dx<=RD;dx++){
      const cx=pcx+dx,dx2=dx*dx;
      for(let dz=-RD;dz<=RD;dz++){
        const cz=pcz+dz;
        const ch=chunks.get(ckey(cx,cz));
        if(!ch||ch.dirty)_need.push([dx2+dz*dz,cx,cz]);
      }
    }
    if(_need.length>1)_need.sort((a,b)=>a[0]-b[0]);
    const eco=typeof GFX!=='undefined'&&(GFX.preset==='laptop'||GFX.preset==='fast');
    const budget=eco?5:8;
    let builtAll=true;
    for(let i=0;i<_need.length;i++){
      if(performance.now()-t0>budget){builtAll=false;break;}
      const nd=_need[i];
      let ch=chunks.get(ckey(nd[1],nd[2]));
      if(!ch)ch=createChunk(nd[1],nd[2]);
      if(ch.dirty)applyMesh(ch,meshChunk(ch));
    }
    _ucPending=!builtAll;
  }
  if(frameCount%180===0){
    const unloadMargin=(typeof GFX!=='undefined'&&(GFX.preset==='laptop'||GFX.preset==='fast'))?1:2;
    for(const [k,ch] of chunks){
      if(Math.max(Math.abs(ch.cx-pcx),Math.abs(ch.cz-pcz))>RD+unloadMargin){
        if(AG_ACTIVE&&ticketHeld(k)){if(ch.meshes){disposeChunkMeshes(ch);}ch.dirty=true;_ucPending=true;continue;}
        disposeChunkMeshes(ch);
        chunks.delete(k);
      }
    }
  }
}

