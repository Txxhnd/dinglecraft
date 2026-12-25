/* PART 31 — pretty shaders (toggleable post-processing + simple underwater post) */
const SHD={on:false,rt:null,scn:null,cam:null,mat:null,uw:0,t:0};
function initShaders(){
  if(SHD.rt||typeof renderer==='undefined'||!renderer)return;
  const rs=typeof RES_SCALE==='number'?RES_SCALE:1;
  const w=Math.max(1,Math.round(window.innerWidth*rs)),h=Math.max(1,Math.round(window.innerHeight*rs));
  SHD.rt=new THREE.WebGLRenderTarget(w,h);
  SHD.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  SHD.scn=new THREE.Scene();
  SHD.mat=new THREE.ShaderMaterial({
    uniforms:{
      tD:{value:SHD.rt.texture},
      uR:{value:new THREE.Vector2(w,h)},
      uAA:{value:(typeof GFX!=='undefined'&&!GFX.aa)?0:1},
      uUW:{value:0},
      uT:{value:0},
      uWLine:{value:new THREE.Vector2(-0.25,0.0)},
      uSun:{value:new THREE.Vector3(0.5,0.92,0.0)}
    },
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:
      'varying vec2 vUv;uniform sampler2D tD;uniform vec2 uR;uniform float uAA;uniform float uUW;uniform float uT;uniform vec2 uWLine;uniform vec3 uSun;\n'+
      'void main(){\n'+
      ' vec2 uv=vUv;\n'+
      ' vec2 cc=uv-0.5;float r2=dot(cc,cc);\n'+
      ' vec2 texel=1.0/uR;\n'+
      ' float wMask=0.0;float meniscus=0.0;\n'+
      ' vec2 suv=uv;\n'+
      ' if(uUW>0.001){\n'+
      '  float wlWave=(sin(uv.x*11.0+uT*2.8)*0.6+cos(uv.x*23.0-uT*1.9)*0.4)*uWLine.y;\n'+
      '  float wlY=uWLine.x+wlWave;\n'+
      '  wMask=uUW*(1.0-smoothstep(wlY-0.008,wlY+0.008,uv.y));\n'+
      '  meniscus=uUW*step(0.001,uWLine.y)*exp(-pow((uv.y-wlY)/0.014,2.0));\n'+
      '  if(wMask>0.001){\n'+
      '   float rAmp=0.0032*wMask;\n'+
      '   suv.x+=sin(uv.y*26.0+uT*2.6)*rAmp;\n'+
      '   suv.y+=cos(uv.x*22.0-uT*2.1)*rAmp*0.65;\n'+
      '  }\n'+
      '  suv.y+=meniscus*0.012*sin(uv.x*14.0+uT*3.0);\n'+
      '  suv=clamp(suv,vec2(0.001),vec2(0.999));\n'+
      ' }\n'+
      ' vec3 col=texture2D(tD,suv).rgb;\n'+
      ' vec3 lumW=vec3(0.299,0.587,0.114);\n'+
      ' if(uAA>0.5){\n'+
      '  vec3 cN=texture2D(tD,suv+vec2(0.,texel.y)).rgb;\n'+
      '  vec3 cS=texture2D(tD,suv-vec2(0.,texel.y)).rgb;\n'+
      '  vec3 cE=texture2D(tD,suv+vec2(texel.x,0.)).rgb;\n'+
      '  vec3 cW=texture2D(tD,suv-vec2(texel.x,0.)).rgb;\n'+
      '  float lM=dot(col,lumW),lN=dot(cN,lumW),lS=dot(cS,lumW),lE=dot(cE,lumW),lW=dot(cW,lumW);\n'+
      '  float lMin=min(lM,min(min(lN,lS),min(lE,lW)));\n'+
      '  float lMax=max(lM,max(max(lN,lS),max(lE,lW)));\n'+
      '  if(lMax-lMin>max(0.06,lMax*0.16)){\n'+
      '   vec3 aa=(col*2.0+cN+cS+cE+cW)/6.0;\n'+
      '   col=mix(col,aa,0.65);\n'+
      '  }\n'+
      ' }\n'+
      ' vec2 px=(1.6+0.8*wMask)/uR;vec3 blur=vec3(0.);\n'+
      ' blur+=texture2D(tD,suv+vec2(px.x,px.y)).rgb;blur+=texture2D(tD,suv-vec2(px.x,px.y)).rgb;\n'+
      ' blur+=texture2D(tD,suv+vec2(px.x,-px.y)).rgb;blur+=texture2D(tD,suv-vec2(px.x,-px.y)).rgb;\n'+
      ' col+=max(blur*0.25-0.72,0.)*0.7*(1.0-0.5*wMask);\n'+
      ' if(wMask>0.001){\n'+
      '  col=mix(col,blur*0.25,0.16*wMask);\n'+
      '  col*=mix(vec3(1.0),vec3(0.64,0.88,1.03),wMask);\n'+
      '  col+=vec3(0.015,0.08,0.11)*wMask*(1.0-r2*1.2);\n'+
      '  if(uSun.z>0.01){\n'+
      '   float aspect=uR.x/max(uR.y,1.0);\n'+
      '   vec2 toSun=(uv-uSun.xy)*vec2(aspect,1.0);\n'+
      '   float dist=length(toSun);\n'+
      '   float sway=sin(dist*7.5-uT*1.35)*0.035;\n'+
      '   float ang=atan(toSun.x,-toSun.y)+sway;\n'+
      '   float r1=pow(0.5+0.5*sin(ang*12.0+uT*0.78+sin(ang*5.0-uT*0.42)*0.85),2.8);\n'+
      '   float r2s=pow(0.5+0.5*sin(ang*22.0-uT*1.08+1.7),3.6);\n'+
      '   float r3=pow(0.5+0.5*cos(ang*7.0+uT*0.48),2.2);\n'+
      '   float rayField=r1*0.54+r2s*0.30+r3*0.26;\n'+
      '   vec2 sunUv=clamp(uSun.xy,vec2(0.02),vec2(0.98));\n'+
      '   float occ=0.0;\n'+
      '   occ+=smoothstep(0.28,0.82,dot(texture2D(tD,mix(suv,sunUv,0.20)).rgb,lumW));\n'+
      '   occ+=smoothstep(0.28,0.82,dot(texture2D(tD,mix(suv,sunUv,0.42)).rgb,lumW));\n'+
      '   occ+=smoothstep(0.28,0.82,dot(texture2D(tD,mix(suv,sunUv,0.64)).rgb,lumW));\n'+
      '   occ+=smoothstep(0.28,0.82,dot(texture2D(tD,mix(suv,sunUv,0.84)).rgb,lumW));\n'+
      '   float rayOcc=mix(0.30,1.0,occ*0.25);\n'+
      '   float atten=exp(-dist*1.18)*smoothstep(0.0,0.36,uv.y)*smoothstep(-0.15,0.85,1.0-dist*0.42);\n'+
      '   float snellGlow=exp(-dist*3.6)*smoothstep(0.18,0.88,uv.y)*0.22;\n'+
      '   vec3 shaftTint=mix(vec3(0.46,0.86,0.90),vec3(0.10,0.46,0.64),clamp(dist*0.75+(1.0-uv.y)*0.35,0.0,1.0));\n'+
      '   col+=shaftTint*(rayField*atten*0.58+snellGlow)*rayOcc*uSun.z*wMask;\n'+
      '  }\n'+
      '  col*=1.0-r2*0.30*wMask;\n'+
      ' }\n'+
      ' if(meniscus>0.002){\n'+
      '  col=mix(col,vec3(0.76,0.96,1.0),clamp(meniscus*0.52,0.0,0.62));\n'+
      ' }\n'+
      ' vec3 voAces=clamp((col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14),0.0,1.0);\n'+
      ' col=mix(col,voAces,0.55);\n'+
      ' float l=dot(col,lumW);\n'+
      ' col=mix(vec3(l),col,1.18);\n'+
      ' col=(col-0.5)*1.05+0.506;\n'+
      ' col*=vec3(1.03,1.006,0.97);\n'+
      ' col*=1.0-r2*0.26;\n'+
      ' gl_FragColor=vec4(col,1.0);}'
  });
  SHD.scn.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),SHD.mat));
}
function updateUnderwaterPost(dt,submerged,wl){
  const tgt=submerged?1:0;
  SHD.uw+=(tgt-SHD.uw)*Math.min(1,(dt||0.016)*8);
  if(Math.abs(SHD.uw-tgt)<0.002)SHD.uw=tgt;
  if(!REDUCED_MOTION)SHD.t+=dt||0;
  if(SHD.mat&&SHD.mat.uniforms){
    if(SHD.mat.uniforms.uUW)SHD.mat.uniforms.uUW.value=SHD.uw;
    if(SHD.mat.uniforms.uT)SHD.mat.uniforms.uT.value=REDUCED_MOTION?0:SHD.t;
    if(SHD.mat.uniforms.uWLine){
      const ly=wl&&wl.active?wl.lineY:(submerged?1.25:-0.25);
      const wa=wl&&wl.active?wl.waveAmp:0;
      SHD.mat.uniforms.uWLine.value.set(ly,wa);
    }
    if(SHD.mat.uniforms.uSun){
      SHD.mat.uniforms.uSun.value.set(wl?wl.sunX:0.5,wl?wl.sunY:0.92,wl?wl.sunVis:0);
    }
  }
}
function setShaders(on){SHD.on=!!on;if(SHD.on)initShaders();applyShadows(SHD.on);}
function setLock(v){
  usePLock=!!v;
  if(!usePLock)document.exitPointerLock&&document.exitPointerLock();
}

