/* stubs_A.js (Package A): only ADDS what the world module needs on top of the root stubs.js (never edit stubs.js).
   A WebGL2-capable renderer (capabilities, extensions, getContext with MAX_ARRAY_TEXTURE_LAYERS), texture-array /
   data-texture / depth-material stand-ins. */
'use strict';
const T=global.THREE;
class DataTex{constructor(data,w,h,d){this.image={data,width:w,height:h,depth:d};this.needsUpdate=false;this.disposed=0;}
  dispose(){this.disposed++;}}
T.DataArrayTexture=T.DataArrayTexture||class DataArrayTexture extends DataTex{};
T.DataTexture=T.DataTexture||class DataTexture extends DataTex{constructor(d,w,h){super(d,w,h,1);}};
for(const [k,v] of Object.entries({RGBAFormat:1023,UnsignedByteType:1009,LinearMipmapLinearFilter:1008,RGBADepthPacking:3201,
  ClampToEdgeWrapping:1001,LinearSRGBColorSpace:'srgb-linear'}))if(T[k]===undefined)T[k]=v;
T.MeshDepthMaterial=T.MeshDepthMaterial||class MeshDepthMaterial extends T.MeshLambertMaterial{};
const Base=T.WebGLRenderer;
T.WebGLRenderer=class WebGLRenderer extends Base{constructor(...a){super(...a);
  if(!this.capabilities)this.capabilities={isWebGL2:true,maxTextureSize:16384,getMaxAnisotropy:()=>16,precision:'highp'};
  if(!this.extensions)this.extensions={has:()=>true,get:()=>({})};
  if(this.toneMappingExposure===undefined)this.toneMappingExposure=1;
  if(this.autoClear===undefined)this.autoClear=true;}
  getContext(){return {getParameter:p=>p===35071?2048:0,MAX_ARRAY_TEXTURE_LAYERS:35071,getError:()=>0};}
  getPixelRatio(){return 1;}compile(){}};
module.exports={};
