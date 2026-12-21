/* PART 31 — pretty shaders (toggleable post-processing) */
const SHD={on:false,rt:null,scn:null,cam:null,mat:null};
function initShaders(){
  if(SHD.rt||typeof renderer==='undefined'||!renderer)return;
  const w=window.innerWidth,h=window.innerHeight;
  SHD.rt=new THREE.WebGLRenderTarget(w,h);
  SHD.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  SHD.scn=new THREE.Scene();
  SHD.mat=new THREE.ShaderMaterial({
    uniforms:{tD:{value:SHD.rt.texture},uR:{value:new THREE.Vector2(w,h)},uAA:{value:(typeof GFX!=='undefined'&&!GFX.aa)?0:1}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:
      'varying vec2 vUv;uniform sampler2D tD;uniform vec2 uR;uniform float uAA;\n'+
      'void main(){\n'+
      ' vec2 uv=vUv;vec2 cc=uv-0.5;float r2=dot(cc,cc);\n'+
      ' vec2 texel=1.0/uR;\n'+
      ' vec3 col=texture2D(tD,uv).rgb;\n'+
      ' vec3 lumW=vec3(0.299,0.587,0.114);\n'+
      ' if(uAA>0.5){\n'+
      '  vec3 cN=texture2D(tD,uv+vec2(0.,texel.y)).rgb;\n'+
      '  vec3 cS=texture2D(tD,uv-vec2(0.,texel.y)).rgb;\n'+
      '  vec3 cE=texture2D(tD,uv+vec2(texel.x,0.)).rgb;\n'+
      '  vec3 cW=texture2D(tD,uv-vec2(texel.x,0.)).rgb;\n'+
      '  float lM=dot(col,lumW),lN=dot(cN,lumW),lS=dot(cS,lumW),lE=dot(cE,lumW),lW=dot(cW,lumW);\n'+
      '  float lMin=min(lM,min(min(lN,lS),min(lE,lW)));\n'+
      '  float lMax=max(lM,max(max(lN,lS),max(lE,lW)));\n'+
      '  if(lMax-lMin>max(0.06,lMax*0.16)){\n'+
      '   vec3 aa=(col*2.0+cN+cS+cE+cW)/6.0;\n'+
      '   col=mix(col,aa,0.65);\n'+
      '  }\n'+
      ' }\n'+
      ' vec2 px=1.6/uR;vec3 blur=vec3(0.);\n'+
      ' blur+=texture2D(tD,uv+vec2(px.x,px.y)).rgb;blur+=texture2D(tD,uv-vec2(px.x,px.y)).rgb;\n'+
      ' blur+=texture2D(tD,uv+vec2(px.x,-px.y)).rgb;blur+=texture2D(tD,uv-vec2(px.x,-px.y)).rgb;\n'+
      ' col+=max(blur*0.25-0.72,0.)*0.7;\n'+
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
function setShaders(on){SHD.on=!!on;if(SHD.on)initShaders();applyShadows(SHD.on);}
function setLock(v){
  usePLock=!!v;
  if(!usePLock)document.exitPointerLock&&document.exitPointerLock();
}

