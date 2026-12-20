/* tB_real.js (Package B): checks against the real three r187 (plan B10), from assets/vendor/three.r187.min.js (bundled
   since Release 1.0; the gate skips this suite only in a checkout without it). It needs no game boot: tB_post.js and
   tB_light.js are evaluated standalone against the real THREE with the few contract symbols they touch stubbed. */
'use strict';
const fs=require('fs'),path=require('path');
const real3=require('../lib/real3.js'),boot=require('../lib/hr_boot.js'),{ok}=boot;
if(!real3.available()){console.log('SKIP tB_real: '+path.relative(boot.ROOT,real3.VENDOR)+' is not vendored');console.log('0 passed, 0 failed');process.exit(0);}
const T3=real3.three(),C=T3.ShaderChunk,L=T3.ShaderLib,GD=boot.SRC.tex;
boot.run(async()=>{
  ok('three is r187',T3.REVISION==='187');
  /* hrLin tokens exist in the real shader sources */
  for(const k of ['basic','lambert','phong','standard','sprite','points'])
    ok('ShaderLib.'+k+' has the diffuse token',L[k].fragmentShader.includes('vec4 diffuseColor = vec4( diffuse, opacity );'));
  for(const k of ['lambert','phong','standard'])
    ok('ShaderLib.'+k+' has the emissive + map + emissive-map tokens',['vec3 totalEmissiveRadiance = emissive;','#include <map_fragment>','#include <emissivemap_fragment>'].every(t=>L[k].fragmentShader.includes(t)));
  ok('sRGB decode and tone mapping chunks',!!C.tonemapping_fragment&&!!C.colorspace_fragment&&C.colorspace_pars_fragment.includes('sRGBTransferEOTF'));
  ok('Lambert uses per-light shadowing in the fragment shader',L.lambert.fragmentShader.includes('#include <lights_fragment_begin>')&&C.lights_fragment_begin.includes('getShadow('));
  /* tB_post.js standalone */
  const post=boot.readSrc(GD+'tB_post.js',{legacy:true}),light=boot.readSrc(GD+'tB_light.js',{legacy:true});
  const M=new Function('THREE','TPEX','HRL','TP','tpQ','hrTag','camera','renderer',
    post+'\nreturn {hrLin,hrFXEnable,hrFXRT,HRFX,src:{vs:HRFX_VS,ao:HRFX_AO,blur:HRFX_BLUR,pre:HRFX_PRE,down:HRFX_DOWN,up:HRFX_UP,comp:HRFX_COMP,fxaa:HRFX_FXAA}};')(
    T3,{},{on:false},{},()=>({}),m=>{m.userData=m.userData||{};m.userData.hr=1;return m;},null,null);
  M.HRFX.post=false;M.hrFXEnable({});
  for(const k of ['basic','lambert','phong','standard','sprite','points']){const sh={fragmentShader:L[k].fragmentShader};M.hrLin(sh);const f=sh.fragmentShader;
    ok('hrLin on ShaderLib.'+k,f.includes('pow( diffuse, vec3( 2.2 ) )')&&!f.includes('#include <map_fragment>')&&(!L[k].fragmentShader.includes('vec3 totalEmissiveRadiance = emissive;')||f.includes('pow( emissive, vec3( 2.2 ) )')));}
  const sh={...L.lambert};M.hrLin(sh);
  ok('Hyperreal Lambert keeps physical lighting and uses per-map UVs',sh.fragmentShader.startsWith('#define HR_LINEAR')&&['vMapUv','vEmissiveMapUv','#include <lights_fragment_begin>'].every(t=>sh.fragmentShader.includes(t)));
  const lt=new Function('THREE','TPEX','tpTierFields','tpRegister','tpOn',light+'\nreturn {dome:HRL_DOME_FS,vs:HRL_DOME_VS};')(T3,{},()=>{},()=>{},()=>{});
  const all=Object.assign({},M.src,{dome:lt.dome,domevs:lt.vs});
  ok('no texture( calls in any pass or dome shader',Object.values(all).every(s=>!/\btexture\s*\(/.test(s)));
  /* render targets as B builds them */
  const rt=M.hrFXRT(64,32,true,true);
  ok('sceneRT: half float, linear filtering, no mipmaps, depth texture of UnsignedIntType',rt.texture.type===T3.HalfFloatType&&rt.texture.minFilter===T3.LinearFilter&&
    rt.texture.generateMipmaps===false&&rt.depthBuffer===true&&rt.depthTexture&&rt.depthTexture.isDepthTexture&&rt.depthTexture.type===T3.UnsignedIntType);
  rt.dispose();
});
