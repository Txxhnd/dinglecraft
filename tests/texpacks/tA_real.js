/* tA_real.js (Package A): the world shader patch against the REAL three r187 sources (assets/vendor/three.r187.min.js, the
   file the build inlines since Release 1.0). The browser checks cover the rest (shader compile on real r187, GPU-vs-JS
   rotation readback). Kept deliberately small: the game is booted on the stubs (hr_boot + stubs_A), and only the shader
   strings come from the real three. The minified r187 inlines GL enums as numbers (TEXTURE_2D_ARRAY = 35866). */
'use strict';
const real3=require('../lib/real3.js');
if(!real3.available()){console.log('SKIP tA_real (no vendored three r187)');console.log('0 passed, 0 failed');process.exit(0);}
const boot=require('../lib/hr_boot.js'),{ok}=boot,fs=require('fs');
const T3=real3.three();
const V=boot({stubs:['A'],assets:'fake'});
boot.run(async()=>{
  ok('real three is r187 with DataArrayTexture',T3.REVISION==='187'&&typeof T3.DataArrayTexture==='function');
  for(const lib of ['standard','physical']){const L=T3.ShaderLib[lib],sh={uniforms:{},vertexShader:L.vertexShader,fragmentShader:L.fragmentShader};
    let err='';try{V.hrWPatch(sh);}catch(e){err=e.message;}
    ok('hrWPatch applies to the real ShaderLib.'+lib+(err?' ('+err+')':''),!err);}
  const D=T3.ShaderLib.depth,ds={uniforms:{},vertexShader:D.vertexShader,fragmentShader:D.fragmentShader};
  let err='';try{V.hrWPatchDepth(ds);}catch(e){err=e.message;}
  ok('hrWPatchDepth applies to the real ShaderLib.depth'+(err?' ('+err+')':''),!err);
  const sh={uniforms:{},...T3.ShaderLib.standard};
  V.hrWPatch(sh);
  ok('rotated tangent frame uses tile derivatives and the atlas uses map UVs',
    sh.fragmentShader.includes('dFdx(tileUV)')&&sh.fragmentShader.includes('texture2D(map,vMapUv)')&&T3.ShaderChunk.uv_pars_fragment.includes('vMapUv'));
  const src=fs.readFileSync(real3.VENDOR,'utf8');
  ok('r187 uploads 2D-array textures and generates their mipmaps (TEXTURE_2D_ARRAY 35866 + generateMipmap)',(src.includes('TEXTURE_2D_ARRAY')||/\b35866\b/.test(src))&&src.includes('generateMipmap'));
  ok('r187 binds sampler2DArray uniforms (SAMPLER_2D_ARRAY 36289 / setValueT2DArray1)',src.includes('SAMPLER_2D_ARRAY')||/\b36289\b/.test(src));
});
