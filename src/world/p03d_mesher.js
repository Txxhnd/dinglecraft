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
function makeTBuf(cap,withW,withTl){return {p:new Float32Array(cap*12),n:new Int8Array(cap*12),u:new Float32Array(cap*8),c:new Uint8Array(cap*12),w:withW?new Float32Array(cap*8):null,tl:withTl?new Uint8Array(cap*8):null,ix:new Uint32Array(cap*6),vc:0,cap};}
function growTBuf(b){
  const nc=b.cap*2;
  const np=new Float32Array(nc*12),nn=new Int8Array(nc*12),nu=new Float32Array(nc*8),nco=new Uint8Array(nc*12),nix=new Uint32Array(nc*6);
  np.set(b.p);nn.set(b.n);nu.set(b.u);nco.set(b.c);nix.set(b.ix);
  if(b.w){const nw=new Float32Array(nc*8);nw.set(b.w);b.w=nw;}
  if(b.tl){const ntl=new Uint8Array(nc*8);ntl.set(b.tl);b.tl=ntl;}
  b.p=np;b.n=nn;b.u=nu;b.c=nco;b.ix=nix;b.cap=nc;
}
let _tOp=null,_tWat=null,_gMask=null,_OPQ_FAST=null,_GREEDY_OK=null;
function ensureTBuf(){
  if(!_tOp){_tOp=makeTBuf(4096,false,true);_tWat=makeTBuf(1024,true,false);_gMask=new Int32Array(CH*WH);}
  if(!_OPQ_FAST){
    _OPQ_FAST=new Uint8Array(256);_GREEDY_OK=new Uint8Array(256);
    const hasVo=typeof voMeshCustomBlock==='function';
    for(let id=1;id<256;id++){
      const d=DEFS[id];if(!d)continue;
      if(d.opq)_OPQ_FAST[id]=1;
      if(d.bucket==='op'&&!d.bed&&!d.crm&&!d.pcord&&!d.rail&&!d.railup&&!d.ramp&&!d.door&&!d.wt&&!d.cross&&!(hasVo&&(id===B.JAR||id===B.SHELF||id===B.ENCH||id===B.TORCH)))_GREEDY_OK[id]=1;
    }
  }
}
function addQuadT(b,x,y,z,F,uvr,b0,b1,b2,b3,lower){
  if((b.vc>>2)>=b.cap)growTBuf(b);
  const s=b.vc,p3=s*3,u2=s*2,i6=(s>>2)*6;
  const u0=uvr[0],v0=uvr[1],u1=uvr[2],v1=uvr[3];
  const V=F.verts,V0=V[0],V1=V[1],V2=V[2],V3=V[3];
  const nx=(F.n[0]*127)|0,ny=(F.n[1]*127)|0,nz=(F.n[2]*127)|0;
  const c0=b0>=1?255:(b0<=0?0:(b0*255+0.5)|0),c1=b1>=1?255:(b1<=0?0:(b1*255+0.5)|0);
  const c2=b2>=1?255:(b2<=0?0:(b2*255+0.5)|0),c3=b3>=1?255:(b3<=0?0:(b3*255+0.5)|0);
  const p=b.p,n=b.n,u=b.u,c=b.c,ix=b.ix;
  p[p3]=x+V0[0];p[p3+1]=y+V0[1]-(V0[1]===1?lower:0);p[p3+2]=z+V0[2];
  p[p3+3]=x+V1[0];p[p3+4]=y+V1[1]-(V1[1]===1?lower:0);p[p3+5]=z+V1[2];
  p[p3+6]=x+V2[0];p[p3+7]=y+V2[1]-(V2[1]===1?lower:0);p[p3+8]=z+V2[2];
  p[p3+9]=x+V3[0];p[p3+10]=y+V3[1]-(V3[1]===1?lower:0);p[p3+11]=z+V3[2];
  n[p3]=nx;n[p3+1]=ny;n[p3+2]=nz;n[p3+3]=nx;n[p3+4]=ny;n[p3+5]=nz;
  n[p3+6]=nx;n[p3+7]=ny;n[p3+8]=nz;n[p3+9]=nx;n[p3+10]=ny;n[p3+11]=nz;
  u[u2]=u0;u[u2+1]=v0;u[u2+2]=u1;u[u2+3]=v0;u[u2+4]=u1;u[u2+5]=v1;u[u2+6]=u0;u[u2+7]=v1;
  if(b.tl){const tl=b.tl;tl[u2]=0;tl[u2+1]=0;tl[u2+2]=0;tl[u2+3]=0;tl[u2+4]=0;tl[u2+5]=0;tl[u2+6]=0;tl[u2+7]=0;}
  c[p3]=c0;c[p3+1]=c0;c[p3+2]=c0;c[p3+3]=c1;c[p3+4]=c1;c[p3+5]=c1;
  c[p3+6]=c2;c[p3+7]=c2;c[p3+8]=c2;c[p3+9]=c3;c[p3+10]=c3;c[p3+11]=c3;
  if(b0+b2<=b1+b3){ix[i6]=s;ix[i6+1]=s+1;ix[i6+2]=s+2;ix[i6+3]=s;ix[i6+4]=s+2;ix[i6+5]=s+3;}
  else{ix[i6]=s+1;ix[i6+1]=s+2;ix[i6+2]=s+3;ix[i6+3]=s+1;ix[i6+4]=s+3;ix[i6+5]=s;}
  b.vc=s+4;
}
function addQuadGreedy(b,x,y,z,F,ti,c0,w,h){
  if((b.vc>>2)>=b.cap)growTBuf(b);
  const s=b.vc,p3=s*3,u2=s*2,i6=(s>>2)*6;
  const o=F.verts[0],V1=F.verts[1],V3=F.verts[3];
  const ux=(V1[0]-o[0])*w,uy=(V1[1]-o[1])*w,uz=(V1[2]-o[2])*w;
  const vx=(V3[0]-o[0])*h,vy=(V3[1]-o[1])*h,vz=(V3[2]-o[2])*h;
  const x0=x+o[0],y0=y+o[1],z0=z+o[2];
  const nx=(F.n[0]*127)|0,ny=(F.n[1]*127)|0,nz=(F.n[2]*127)|0;
  const tx=(ti%ATLAS)+1,ty=((ti/ATLAS)|0)+1;
  const p=b.p,n=b.n,u=b.u,c=b.c,tl=b.tl,ix=b.ix;
  p[p3]=x0;p[p3+1]=y0;p[p3+2]=z0;
  p[p3+3]=x0+ux;p[p3+4]=y0+uy;p[p3+5]=z0+uz;
  p[p3+6]=x0+ux+vx;p[p3+7]=y0+uy+vy;p[p3+8]=z0+uz+vz;
  p[p3+9]=x0+vx;p[p3+10]=y0+vy;p[p3+11]=z0+vz;
  n[p3]=nx;n[p3+1]=ny;n[p3+2]=nz;n[p3+3]=nx;n[p3+4]=ny;n[p3+5]=nz;
  n[p3+6]=nx;n[p3+7]=ny;n[p3+8]=nz;n[p3+9]=nx;n[p3+10]=ny;n[p3+11]=nz;
  u[u2]=0;u[u2+1]=0;u[u2+2]=w;u[u2+3]=0;u[u2+4]=w;u[u2+5]=h;u[u2+6]=0;u[u2+7]=h;
  tl[u2]=tx;tl[u2+1]=ty;tl[u2+2]=tx;tl[u2+3]=ty;tl[u2+4]=tx;tl[u2+5]=ty;tl[u2+6]=tx;tl[u2+7]=ty;
  c[p3]=c0;c[p3+1]=c0;c[p3+2]=c0;c[p3+3]=c0;c[p3+4]=c0;c[p3+5]=c0;
  c[p3+6]=c0;c[p3+7]=c0;c[p3+8]=c0;c[p3+9]=c0;c[p3+10]=c0;c[p3+11]=c0;
  ix[i6]=s;ix[i6+1]=s+1;ix[i6+2]=s+2;ix[i6+3]=s;ix[i6+4]=s+2;ix[i6+5]=s+3;
  b.vc=s+4;
}
function addQuadWat(b,x,y,z,F,uvr,b0,b1,b2,b3,lower,d0,d1,d2,d3,isW){
  addQuadT(b,x,y,z,F,uvr,b0,b1,b2,b3,lower);
  if(b.w){
    const w2=(b.vc-4)*2,w=b.w;
    w[w2]=d0;w[w2+1]=isW;w[w2+2]=d1;w[w2+3]=isW;w[w2+4]=d2;w[w2+5]=isW;w[w2+6]=d3;w[w2+7]=isW;
  }
}
function sliceTBuf(t){
  const v=t.vc;
  if(!v)return {p:[],n:[],u:[],c:[],w:t.w?[]:null,tl:t.tl?[]:null,ix:[],vc:0};
  const iLen=(v>>2)*6;
  let ix;
  if(v<=65535){
    ix=new Uint16Array(iLen);
    const src=t.ix;
    for(let i=0;i<iLen;i++)ix[i]=src[i];
  }else ix=t.ix.slice(0,iLen);
  return {p:t.p.slice(0,v*3),n:t.n.slice(0,v*3),u:t.u.slice(0,v*2),c:t.c.slice(0,v*3),w:t.w?t.w.slice(0,v*2):null,tl:t.tl?t.tl.slice(0,v*2):null,ix,vc:v};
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
  const opJ=newBuf(),cutJ=newBuf(),decJ=newBuf();
  cutJ.vg=[];decJ.vg=[];
  const bufs={op:opJ,cut:cutJ,dec:decJ,wat:null};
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
  const watColDepth=(x,y,z)=>{
    let d=0;
    if(x>=0&&x<CH&&z>=0&&z<CH){
      const base=x*STR_X+z;
      for(let yy=y;yy>=0&&d<16;yy--){if(bl[base+yy*CH]===B.WATER)d++;else break;}
      return d;
    }
    for(let yy=y;yy>=0&&d<16;yy--){if(gb(x,yy,z)===B.WATER)d++;else break;}
    return d;
  };
  const watCorner=(vx,y,vz,cd)=>{
    let sum=0;
    for(let ox=-1;ox<=0;ox++){
      for(let oz=-1;oz<=0;oz++){
        const nx=vx+ox,nz=vz+oz,nb=gb(nx,y,nz);
        if(nb===B.WATER)sum+=watColDepth(nx,y,nz);
        else if(!(DEFS[nb]&&DEFS[nb].opq))sum+=cd*0.5;
      }
    }
    return sum*0.25;
  };
  let maxY=0;
  for(let lx=0;lx<CH;lx++){
    const lxOff=lx*STR_X,inX=lx>0&&lx<CH-1;
    for(let lz=0;lz<CH;lz++){
      const colBase=lxOff+lz,inXZ=inX&&lz>0&&lz<CH-1;
      let colTop=-1;
      for(let yy=WH-1;yy>=0;yy--){if(bl[colBase+yy*CH]!==0){colTop=yy;break;}}
      if(colTop<0)continue;
      if(colTop>maxY)maxY=colTop;
      for(let y=0;y<=colTop;y++){
        const idx=colBase+y*CH,id=bl[idx];
        if(id===0)continue;
        const d=DEFS[id];
        const padVg=()=>{while(cutJ.vg.length<cutJ.vc)cutJ.vg.push(0);};
        if(d.bed){addBed(cutJ,lx,y,lz);padVg();continue;}
        if(d.crm&&crMesh(bufs,lx,y,lz,d,gb,ch)){padVg();continue;}
        if(d.pcord){piCordMesh(cutJ,lx,y,lz,gb,d);padVg();continue;}
        if(d.rail){addRail(cutJ,lx,y,lz,gb);padVg();continue;}
        if(d.railup){addRailUp(cutJ,lx,y,lz,d);padVg();continue;}
        if(d.ramp){addRamp(cutJ,lx,y,lz,d);padVg();continue;}
        if(d.door){addDoor(cutJ,lx,y,lz,d);padVg();continue;}
        if(typeof voMeshCustomBlock==='function'&&voMeshCustomBlock(cutJ,lx,y,lz,id,d)){padVg();continue;}
        if(d.wt){addWallTorch(cutJ,lx,y,lz,d);padVg();continue;}
        if(d.cross){addCross(d.light?cutJ:decJ,lx,y,lz,d);continue;}
        const bkt=d.bucket;
        if(bkt==='op')continue;
        const isWat=bkt==='wat',interior=inXZ&&y>0&&y<WH-1;
        for(let f=0;f<6;f++){
          const F=FACES[f],fn=F.n;
          const nid=interior?bl[idx+fn[0]*STR_X+fn[1]*CH+fn[2]]:gb(lx+fn[0],y+fn[1],lz+fn[2]);
          if(nid===id&&d.cullSame)continue;
          if(DEFS[nid].opq)continue;
          if(isWat&&nid===B.WATER)continue;
          const ti=f===0?d._t.top:(f===1?d._t.bot:d._t.side);
          const isEmit=!!(d.light||id===B.LAVA);
          const sh=isEmit?1.0:F.sh;
          const lower=(isWat&&f===0&&(y+1<WH?bl[idx+CH]:0)!==B.WATER)?.12:0;
          if(isWat){
            if(id===B.WATER){
              const cd=watColDepth(lx,y,lz);
              if(f===0){
                const V=F.verts;
                addQuadWat(_tWat,lx,y,lz,F,tileUV(ti),sh,sh,sh,sh,lower,
                  watCorner(lx+V[0][0],y,lz+V[0][2],cd),
                  watCorner(lx+V[1][0],y,lz+V[1][2],cd),
                  watCorner(lx+V[2][0],y,lz+V[2][2],cd),
                  watCorner(lx+V[3][0],y,lz+V[3][2],cd),1.0);
              }else{
                addQuadWat(_tWat,lx,y,lz,F,tileUV(ti),sh,sh,sh,sh,lower,cd,cd,cd,cd,1.0);
              }
            }else{
              addQuadWat(_tWat,lx,y,lz,F,tileUV(ti),sh,sh,sh,sh,lower,0,0,0,0,0.0);
            }
          }else{
            const vc0=cutJ.vc;
            addQuadFast(cutJ,lx,y,lz,F,tileUV(ti),sh,sh,sh,sh,lower);
            const lw=(id===B.LEAF_O||id===B.LEAF_B||id===B.LEAF_S)?0.35:0.0;
            while(cutJ.vg.length<vc0)cutJ.vg.push(0);
            cutJ.vg.push(lw,lw,lw,lw);
          }
        }
      }
    }
  }
  /* Tier 3 Fast Greedy Mesher for opaque blocks (byte LUTs + hoisted slice strides + zero-work empty-slice skip) */
  const ac=AO_CURVE,mask=_gMask,opqF=_OPQ_FAST,gOk=_GREEDY_OK;
  const maxY1=maxY+1;
  const SL_CFG=[
    [16,  STR_X, 1,     0],          /* f=0 +Y: sl=y, iv=lx, iu=lz */
    [16,  1,     STR_X, 0],          /* f=1 -Y: sl=y, iv=lz, iu=lx */
    [STR_X, 16, -1,     15],         /* f=2 +X: sl=lx, iv=y, iu=15-lz */
    [STR_X, 16,  1,     0],          /* f=3 -X: sl=lx, iv=y, iu=lz */
    [1,   16,    STR_X, 0],          /* f=4 +Z: sl=lz, iv=y, iu=lx */
    [1,   16,   -STR_X, 15*STR_X]    /* f=5 -Z: sl=lz, iv=y, iu=15-lx */
  ];
  for(let f=0;f<6;f++){
    const F=FACES[f],fn=F.n,ao=F.ao,cfg=SL_CFG[f];
    const fnx=fn[0],fny=fn[1],fnz=fn[2];
    const fnOff=fnx*STR_X+fny*CH+fnz;
    const a00=ao[0][0][0]*STR_X+ao[0][0][1]*CH+ao[0][0][2],a01=ao[0][1][0]*STR_X+ao[0][1][1]*CH+ao[0][1][2],a02=ao[0][2][0]*STR_X+ao[0][2][1]*CH+ao[0][2][2];
    const a10=ao[1][0][0]*STR_X+ao[1][0][1]*CH+ao[1][0][2],a11=ao[1][1][0]*STR_X+ao[1][1][1]*CH+ao[1][1][2],a12=ao[1][2][0]*STR_X+ao[1][2][1]*CH+ao[1][2][2];
    const a20=ao[2][0][0]*STR_X+ao[2][0][1]*CH+ao[2][0][2],a21=ao[2][1][0]*STR_X+ao[2][1][1]*CH+ao[2][1][2],a22=ao[2][2][0]*STR_X+ao[2][2][1]*CH+ao[2][2][2];
    const a30=ao[3][0][0]*STR_X+ao[3][0][1]*CH+ao[3][0][2],a31=ao[3][1][0]*STR_X+ao[3][1][1]*CH+ao[3][1][2],a32=ao[3][2][0]*STR_X+ao[3][2][1]*CH+ao[3][2][2];
    const sStr=cfg[0],vStr=cfg[1],uStr=cfg[2],bOff=cfg[3];
    const isY=f<2,SMAX=isY?maxY1:CH,VMAX=isY?CH:maxY1,mLen=CH*VMAX;
    for(let sl=0;sl<SMAX;sl++){
      const slBase=sl*sStr+bOff;
      const slInt=isY?(sl>0&&sl<WH-1):(sl>0&&sl<CH-1);
      let anyMask=0;
      for(let iv=0;iv<VMAX;iv++){
        const row=iv*CH,rowBase=slBase+iv*vStr;
        const ivInt=isY?(iv>0&&iv<CH-1):(iv>0&&iv<WH-1);
        const rowInt=slInt&&ivInt;
        for(let iu=0;iu<CH;iu++){
          const idx=rowBase+iu*uStr,id=bl[idx];
          if(id===0||gOk[id]===0){mask[row+iu]=0;continue;}
          const interior=rowInt&&iu>0&&iu<CH-1;
          let lx,y,lz,nid;
          if(interior){
            nid=bl[idx+fnOff];
            if(opqF[nid]){mask[row+iu]=0;continue;}
            if(f===0){lx=iv;y=sl;lz=iu;}
            else if(f===1){lx=iu;y=sl;lz=iv;}
            else if(f===2){lx=sl;y=iv;lz=15-iu;}
            else if(f===3){lx=sl;y=iv;lz=iu;}
            else if(f===4){lx=iu;y=iv;lz=sl;}
            else{lx=15-iu;y=iv;lz=sl;}
          }else{
            if(f===0){lx=iv;y=sl;lz=iu;}
            else if(f===1){lx=iu;y=sl;lz=iv;}
            else if(f===2){lx=sl;y=iv;lz=15-iu;}
            else if(f===3){lx=sl;y=iv;lz=iu;}
            else if(f===4){lx=iu;y=iv;lz=sl;}
            else{lx=15-iu;y=iv;lz=sl;}
            nid=gb(lx+fnx,y+fny,lz+fnz);
            if(opqF[nid]){mask[row+iu]=0;continue;}
          }
          const d=DEFS[id];
          if(nid===id&&d.cullSame){mask[row+iu]=0;continue;}
          const ti=f===0?d._t.top:(f===1?d._t.bot:d._t.side);
          const isEmit=!!(d.light||id===B.LAVA);
          const sh=isEmit?1.0:F.sh;
          let b0=sh,b1=sh,b2=sh,b3=sh;
          if(!isEmit){
            let q0,q1,q2;
            if(interior){
              q0=opqF[bl[idx+a00]];q1=opqF[bl[idx+a01]];q2=opqF[bl[idx+a02]];b0=sh*ac[(q0&&q1)?0:3-(q0+q1+q2)];
              q0=opqF[bl[idx+a10]];q1=opqF[bl[idx+a11]];q2=opqF[bl[idx+a12]];b1=sh*ac[(q0&&q1)?0:3-(q0+q1+q2)];
              q0=opqF[bl[idx+a20]];q1=opqF[bl[idx+a21]];q2=opqF[bl[idx+a22]];b2=sh*ac[(q0&&q1)?0:3-(q0+q1+q2)];
              q0=opqF[bl[idx+a30]];q1=opqF[bl[idx+a31]];q2=opqF[bl[idx+a32]];b3=sh*ac[(q0&&q1)?0:3-(q0+q1+q2)];
            }else{
              let A=ao[0];
              q0=opqF[gb(lx+A[0][0],y+A[0][1],lz+A[0][2])];q1=opqF[gb(lx+A[1][0],y+A[1][1],lz+A[1][2])];q2=opqF[gb(lx+A[2][0],y+A[2][1],lz+A[2][2])];b0=sh*ac[(q0&&q1)?0:3-(q0+q1+q2)];
              A=ao[1];q0=opqF[gb(lx+A[0][0],y+A[0][1],lz+A[0][2])];q1=opqF[gb(lx+A[1][0],y+A[1][1],lz+A[1][2])];q2=opqF[gb(lx+A[2][0],y+A[2][1],lz+A[2][2])];b1=sh*ac[(q0&&q1)?0:3-(q0+q1+q2)];
              A=ao[2];q0=opqF[gb(lx+A[0][0],y+A[0][1],lz+A[0][2])];q1=opqF[gb(lx+A[1][0],y+A[1][1],lz+A[1][2])];q2=opqF[gb(lx+A[2][0],y+A[2][1],lz+A[2][2])];b2=sh*ac[(q0&&q1)?0:3-(q0+q1+q2)];
              A=ao[3];q0=opqF[gb(lx+A[0][0],y+A[0][1],lz+A[0][2])];q1=opqF[gb(lx+A[1][0],y+A[1][1],lz+A[1][2])];q2=opqF[gb(lx+A[2][0],y+A[2][1],lz+A[2][2])];b3=sh*ac[(q0&&q1)?0:3-(q0+q1+q2)];
            }
          }
          if(b0===b1&&b1===b2&&b2===b3){
            const c0=b0>=1?255:(b0<=0?0:(b0*255+0.5)|0);
            mask[row+iu]=((ti+1)<<8)|c0;
            anyMask=1;
          }else{
            mask[row+iu]=0;
            addQuadT(_tOp,lx,y,lz,F,tileUV(ti),b0,b1,b2,b3,0);
          }
        }
      }
      if(!anyMask)continue;
      for(let iv=0;iv<VMAX;iv++){
        const row=iv*CH;
        for(let iu=0;iu<CH;){
          const key=mask[row+iu];
          if(key===0){iu++;continue;}
          let w=1;
          while(iu+w<CH&&mask[row+iu+w]===key)w++;
          let h=1;
          outerH:for(;iv+h<VMAX;h++){
            const r2=(iv+h)*CH+iu;
            for(let k=0;k<w;k++)if(mask[r2+k]!==key)break outerH;
          }
          for(let dy=0;dy<h;dy++){
            const r2=(iv+dy)*CH+iu;
            for(let dx=0;dx<w;dx++)mask[r2+dx]=0;
          }
          let lx,y,lz;
          if(f===0){lx=iv;y=sl;lz=iu;}
          else if(f===1){lx=iu;y=sl;lz=iv;}
          else if(f===2){lx=sl;y=iv;lz=15-iu;}
          else if(f===3){lx=sl;y=iv;lz=iu;}
          else if(f===4){lx=iu;y=iv;lz=sl;}
          else{lx=15-iu;y=iv;lz=sl;}
          addQuadGreedy(_tOp,lx,y,lz,F,(key>>8)-1,key&255,w,h);
          iu+=w;
        }
      }
    }
  }
  const opOut=sliceTBuf(_tOp);
  if(opJ.vc){
    /* merge any rare crMesh opaque geometry appended to opJ */
    const mp=new Float32Array(opOut.p.length+opJ.p.length);mp.set(opOut.p);mp.set(opJ.p,opOut.p.length);
    const mn=new Int8Array(opOut.n.length+opJ.n.length);mn.set(opOut.n);
    for(let i=0;i<opJ.n.length;i++){const v=opJ.n[i]*127;mn[opOut.n.length+i]=v>127?127:(v<-127?-127:v|0);}
    const mu=new Float32Array(opOut.u.length+opJ.u.length);mu.set(opOut.u);mu.set(opJ.u,opOut.u.length);
    const mc=new Uint8Array(opOut.c.length+opJ.c.length);mc.set(opOut.c);
    for(let i=0;i<opJ.c.length;i++){const v=opJ.c[i];mc[opOut.c.length+i]=v>=1?255:(v<=0?0:(v*255+0.5)|0);}
    const off=opOut.vc,totVc=off+opJ.vc,mix=totVc<=65535?new Uint16Array(opOut.ix.length+opJ.ix.length):new Uint32Array(opOut.ix.length+opJ.ix.length);
    mix.set(opOut.ix);
    for(let i=0;i<opJ.ix.length;i++)mix[opOut.ix.length+i]=opJ.ix[i]+off;
    const mtl=new Uint8Array(totVc*2);if(opOut.tl&&opOut.tl.length)mtl.set(opOut.tl);
    opOut.p=mp;opOut.n=mn;opOut.u=mu;opOut.c=mc;opOut.tl=mtl;opOut.ix=mix;opOut.vc=totVc;
  }
  bufs.op=opOut;bufs.wat=sliceTBuf(_tWat);
  return bufs;
}
const _REGIONS=new Map(),_DIRTY_REGIONS=new Set();
let _batchRegions=false;
function _rkey(cx,cz){return (cx>>1)+','+(cz>>1);}
function _useRegionBatch(ch){
  if(typeof DIM!=='undefined'&&DIM==='puppet')return false;
  return typeof chunks!=='undefined'&&chunks&&chunks.get(ckey(ch.cx,ch.cz))===ch;
}
function _disposeRegionMeshes(reg){
  if(reg.meshes)for(const m of reg.meshes){scene.remove(m);m.geometry.dispose();}
  reg.meshes=[];
  if(reg.owner){reg.owner.meshes=[];reg.owner=null;}
}
function _rebuildRegion(rk){
  const reg=_REGIONS.get(rk);
  if(!reg)return;
  _disposeRegionMeshes(reg);
  if(!reg.chunks.size){_REGIONS.delete(rk);return;}
  const mats={op:matOp,cut:matCut,dec:(typeof matDec!=='undefined'&&matDec)?matDec:matCut,wat:matWat};
  const pcx=typeof P!=='undefined'&&P?Math.floor(P.x/CH):(reg.rx*2);
  const pcz=typeof P!=='undefined'&&P?Math.floor(P.z/CH):(reg.rz*2);
  const rcx=reg.rx*2+0.5,rcz=reg.rz*2+0.5;
  const cDist=Math.max(Math.abs(rcx-pcx),Math.abs(rcz-pcz));
  const decMax=Math.max(3,Math.floor(RD*0.72));
  _syncDecFade(decMax);
  const decVis=cDist<=decMax+0.6;
  const shOn=shadowsOn();
  const shVis=shOn&&cDist<=_shadowChunkRadius()+0.6;
  const rx0=reg.rx*2,rz0=reg.rz*2;
  const keys=['op','cut','dec','wat'];
  for(let ki=0;ki<4;ki++){
    const k=keys[ki];
    let totVc=0,totIx=0;
    for(const ch of reg.chunks.values()){
      const b=ch._bufs&&ch._bufs[k];
      if(b&&b.vc){totVc+=b.vc;totIx+=b.ix.length;}
    }
    if(!totVc)continue;
    const isPacked=k==='op'||k==='wat';
    const p=new Float32Array(totVc*3);
    const n=isPacked?new Int8Array(totVc*3):new Float32Array(totVc*3);
    const u=new Float32Array(totVc*2);
    const c=isPacked?new Uint8Array(totVc*3):new Float32Array(totVc*3);
    const vg=(k==='cut'||k==='dec')?new Float32Array(totVc):null;
    const tl=(k==='op')?new Uint8Array(totVc*2):null;
    const w=(k==='wat')?new Float32Array(totVc*2):null;
    const ix=totVc<=65535?new Uint16Array(totIx):new Uint32Array(totIx);
    let vOff=0,iOff=0;
    for(const ch of reg.chunks.values()){
      const b=ch._bufs&&ch._bufs[k];
      if(!b||!b.vc)continue;
      const ox=(ch.cx-rx0)*CH,oz=(ch.cz-rz0)*CH;
      const bp=b.p,pLen=b.vc*3,pDst=vOff*3;
      if(ox===0&&oz===0){p.set(bp,pDst);}
      else{
        for(let i=0;i<pLen;i+=3){p[pDst+i]=bp[i]+ox;p[pDst+i+1]=bp[i+1];p[pDst+i+2]=bp[i+2]+oz;}
      }
      n.set(b.n,pDst);
      u.set(b.u,vOff*2);
      c.set(b.c,pDst);
      if(vg&&b.vg){const vlen=Math.min(b.vg.length,b.vc);for(let i=0;i<vlen;i++)vg[vOff+i]=b.vg[i];}
      if(tl&&b.tl&&b.tl.length)tl.set(b.tl,vOff*2);
      if(w&&b.w&&b.w.length)w.set(b.w,vOff*2);
      const bix=b.ix,ilen=bix.length;
      if(vOff===0){ix.set(bix,iOff);}
      else{for(let i=0;i<ilen;i++)ix[iOff+i]=bix[i]+vOff;}
      vOff+=b.vc;iOff+=ilen;
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('normal',isPacked?new THREE.BufferAttribute(n,3,true):new THREE.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
    g.setAttribute('color',isPacked?new THREE.BufferAttribute(c,3,true):new THREE.Float32BufferAttribute(c,3));
    if(vg)g.setAttribute('aVeg',new THREE.Float32BufferAttribute(vg,1));
    if(tl)g.setAttribute('aTile',new THREE.BufferAttribute(tl,2,false));
    if(w)g.setAttribute('aWData',new THREE.Float32BufferAttribute(w,2));
    g.setIndex(new THREE.BufferAttribute(ix,1));
    if(g.computeBoundingSphere)g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mats[k]);
    if(k!=='wat'&&k!=='dec'){
      m.castShadow=shVis;m.receiveShadow=shOn;
      m.userData.chunkShadow=true;m.userData.cx=rcx;m.userData.cz=rcz;
    }else if(shOn)m.receiveShadow=true;
    m.position.set(rx0*CH,0,rz0*CH);
    m.matrixAutoUpdate=false;
    if(typeof m.updateMatrix==='function')m.updateMatrix();
    if(k==='cut'||k==='dec')m.renderOrder=1;
    if(k==='dec'){m.userData.isDeco=true;m.userData.cx=rcx;m.userData.cz=rcz;m.userData.noCastShadow=true;m.visible=decVis;}
    if(k==='wat'){m.renderOrder=2;m.userData.noCastShadow=true;}
    scene.add(m);
    reg.meshes.push(m);
  }
  let first=null;
  for(const ch of reg.chunks.values()){
    if(!first){first=ch;ch.meshes=reg.meshes;}
    else ch.meshes=[];
  }
  reg.owner=first;
  if(typeof renderer!=='undefined'&&renderer&&renderer.shadowMap&&renderer.shadowMap.enabled&&!renderer.shadowMap.autoUpdate){
    renderer.shadowMap.needsUpdate=true;
  }
}
function flushDirtyRegions(t0,budget){
  if(!_DIRTY_REGIONS.size)return;
  let n=0;
  for(const rk of _DIRTY_REGIONS){
    _DIRTY_REGIONS.delete(rk);
    _rebuildRegion(rk);
    n++;
    if(t0&&n>=1&&performance.now()-t0>budget){_ucPending=true;break;}
  }
}
function disposeChunkMeshes(ch){
  if(ch._regKey){
    const rk=ch._regKey,reg=_REGIONS.get(rk);
    ch._regKey=null;ch._bufs=null;ch.meshes=null;
    if(reg){
      reg.chunks.delete(ckey(ch.cx,ch.cz));
      if(reg.owner===ch)reg.owner=null;
      if(!reg.chunks.size){
        _disposeRegionMeshes(reg);
        _REGIONS.delete(rk);
        _DIRTY_REGIONS.delete(rk);
      }else{
        _DIRTY_REGIONS.add(rk);
        _ucPending=true;
      }
    }
    return;
  }
  if(ch.meshes)for(const m of ch.meshes){scene.remove(m);m.geometry.dispose();}
  ch.meshes=null;ch._bufs=null;
}
function _shadowChunkRadius(){
  const shRes=typeof shadowMapRes==='function'?shadowMapRes():1024;
  const sr=clamp(RD*CH*(shRes<=512?0.42:0.55),30,shRes<=512?48:72);
  return Math.ceil(sr/CH)+1;
}
function _syncDecFade(decMax){
  if(typeof _vegU!=='undefined'&&_vegU.uDecStart&&_vegU.uDecEnd){
    _vegU.uDecStart.value=Math.max(18,(decMax-1.4)*CH);
    _vegU.uDecEnd.value=(decMax+0.35)*CH;
  }
}
function applyMesh(ch,bufs){
  if(_useRegionBatch(ch)){
    const rk=_rkey(ch.cx,ch.cz);
    if(ch._regKey&&ch._regKey!==rk)disposeChunkMeshes(ch);
    else if(!ch._regKey&&ch.meshes)disposeChunkMeshes(ch);
    let reg=_REGIONS.get(rk);
    if(!reg){reg={rx:ch.cx>>1,rz:ch.cz>>1,chunks:new Map(),meshes:[],owner:null};_REGIONS.set(rk,reg);}
    ch._bufs=bufs;ch._regKey=rk;
    reg.chunks.set(ckey(ch.cx,ch.cz),ch);
    ch.dirty=false;
    if(_batchRegions)_DIRTY_REGIONS.add(rk);
    else _rebuildRegion(rk);
    return;
  }
  disposeChunkMeshes(ch);
  ch.meshes=[];
  const mats={op:matOp,cut:matCut,dec:(typeof matDec!=='undefined'&&matDec)?matDec:matCut,wat:matWat};
  const pcx=typeof P!=='undefined'&&P?Math.floor(P.x/CH):ch.cx;
  const pcz=typeof P!=='undefined'&&P?Math.floor(P.z/CH):ch.cz;
  const cDist=Math.max(Math.abs(ch.cx-pcx),Math.abs(ch.cz-pcz));
  const decMax=Math.max(3,Math.floor(RD*0.72));
  _syncDecFade(decMax);
  const decVis=cDist<=decMax;
  const shOn=shadowsOn();
  const shVis=shOn&&cDist<=_shadowChunkRadius();
  for(const k in bufs){
    const b=bufs[k];
    if(!b.vc)continue;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
    g.setAttribute('normal',b.n instanceof Int8Array?new THREE.BufferAttribute(b.n,3,true):new THREE.Float32BufferAttribute(b.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));
    g.setAttribute('color',b.c instanceof Uint8Array?new THREE.BufferAttribute(b.c,3,true):new THREE.Float32BufferAttribute(b.c,3));
    if(k==='cut'||k==='dec'){
      const vg=new Float32Array(b.vc);
      if(b.vg)for(let i=0;i<b.vg.length&&i<b.vc;i++)vg[i]=b.vg[i];
      g.setAttribute('aVeg',new THREE.Float32BufferAttribute(vg,1));
    }
    if(k==='op'&&b.tl&&b.tl.length){
      g.setAttribute('aTile',new THREE.BufferAttribute(b.tl,2,false));
    }
    if(k==='wat'&&b.w){
      g.setAttribute('aWData',new THREE.Float32BufferAttribute(b.w,2));
    }
    g.setIndex(Array.isArray(b.ix)?(b.vc<=65535?new THREE.BufferAttribute(new Uint16Array(b.ix),1):b.ix):new THREE.BufferAttribute(b.ix,1));
    if(g.computeBoundingSphere)g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mats[k]);
    if(k!=='wat'&&k!=='dec'){
      m.castShadow=shVis;m.receiveShadow=shOn;
      m.userData.chunkShadow=true;m.userData.cx=ch.cx;m.userData.cz=ch.cz;
    }else if(shOn)m.receiveShadow=true;
    m.position.set(ch.cx*CH,0,ch.cz*CH);
    m.matrixAutoUpdate=false;
    if(typeof m.updateMatrix==='function')m.updateMatrix();
    if(k==='cut'||k==='dec')m.renderOrder=1;
    if(k==='dec'){m.userData.isDeco=true;m.userData.noCastShadow=true;m.visible=decVis;}
    if(k==='wat'){m.renderOrder=2;m.userData.noCastShadow=true;}
    scene.add(m);
    ch.meshes.push(m);
  }
  ch.dirty=false;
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
    const rMax2=(RD+0.5)*(RD+0.5);
    const yaw=P.yaw||0,fwdX=-Math.sin(yaw),fwdZ=-Math.cos(yaw);
    for(let dx=-RD;dx<=RD;dx++){
      const cx=pcx+dx,dx2=dx*dx;
      for(let dz=-RD;dz<=RD;dz++){
        const d2=dx2+dz*dz;
        if(d2>rMax2)continue;
        const cz=pcz+dz;
        const ch=chunks.get(ckey(cx,cz));
        if(!ch||ch.dirty){
          const prio=d2>0?d2*(1-0.35*((dx*fwdX+dz*fwdZ)/Math.sqrt(d2))):0;
          _need.push([prio,cx,cz]);
        }
      }
    }
    if(_need.length>1)_need.sort((a,b)=>a[0]-b[0]);
    const eco=typeof GFX!=='undefined'&&(GFX.preset==='laptop'||GFX.preset==='fast');
    const budget=eco?5:8;
    let builtAll=true;
    _batchRegions=true;
    for(let i=0;i<_need.length;i++){
      if(performance.now()-t0>budget){builtAll=false;break;}
      const nd=_need[i];
      let ch=chunks.get(ckey(nd[1],nd[2]));
      if(!ch)ch=createChunk(nd[1],nd[2]);
      if(ch.dirty)applyMesh(ch,meshChunk(ch));
    }
    _batchRegions=false;
    flushDirtyRegions(t0,budget+2);
    _ucPending=!builtAll||_DIRTY_REGIONS.size>0;
    if(moved){
      const decMax=Math.max(3,Math.floor(RD*0.72));
      _syncDecFade(decMax);
      const shOn=shadowsOn(),shMax=_shadowChunkRadius();
      for(const ch of chunks.values()){
        if(!ch.meshes||!ch.meshes.length)continue;
        for(let j=0;j<ch.meshes.length;j++){
          const m=ch.meshes[j];
          if(!m||!m.userData)continue;
          const mcx=m.userData.cx!==undefined?m.userData.cx:ch.cx;
          const mcz=m.userData.cz!==undefined?m.userData.cz:ch.cz;
          const pad=m.userData.cx!==undefined&&Math.abs(mcx%1)>0.1?0.6:0;
          const cDist=Math.max(Math.abs(mcx-pcx),Math.abs(mcz-pcz));
          if(m.userData.isDeco)m.visible=cDist<=decMax+pad;
          else if(m.userData.chunkShadow)m.castShadow=shOn&&cDist<=shMax+pad;
        }
      }
    }
  }
  if(frameCount%180===0){
    const unloadMargin=(typeof GFX!=='undefined'&&(GFX.preset==='laptop'||GFX.preset==='fast'))?1:2;
    const uMax2=(RD+unloadMargin+0.6)*(RD+unloadMargin+0.6);
    for(const [k,ch] of chunks){
      const dx=ch.cx-pcx,dz=ch.cz-pcz;
      if(dx*dx+dz*dz>uMax2){
        if(AG_ACTIVE&&ticketHeld(k)){if(ch.meshes||ch._regKey){disposeChunkMeshes(ch);}ch.dirty=true;_ucPending=true;continue;}
        disposeChunkMeshes(ch);
        chunks.delete(k);
      }
    }
    flushDirtyRegions();
  }
}

