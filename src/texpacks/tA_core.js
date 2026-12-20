/* ---- PART 54: tA_core.js ---- */
/* tA_core.js (Package A): module 'world' (order 10, required), A's tier fields, the Settings UI, tpCubeDrop, exports.
   Settings -> Texture pack: OG | Hyperreal, Hyperreal quality: Auto/Low/Medium/High/Ultra. Persisted as tp/tq in
   vox_settings (client settings, never per-world, never in snapshot()). */
tpTierFields({tex:[256,512,512,1024],aniso:[4,8,16,16],cutDepthHR:[0,0,1,1]});
tpRegister({name:'world',order:10,required:true,
  supported:()=>hrWWhy()==='',why:()=>hrWWhy(),
  prepare:(q,progress)=>hrWPrepare(q,progress),
  enable:q=>hrWEnable(q),
  disable:()=>hrWDisable(),
  setQuality:(q,prev)=>hrWSetQuality(q,prev),
  frame:dt=>{if(HRW.U)HRW.U.hrTime.value=(HRW.U.hrTime.value+dt)%1000;}});
/* Hyperreal block items: real cubes, not cross/door/bed/rail/ramp/wall-torch shapes */
function tpCubeDrop(id){const d=DEFS[id];
  return !!(d&&!d.item&&d._t&&!d.cross&&!d.wt&&!d.door&&!d.bed&&!d.rail&&!d.railup&&!d.ramp);}
/* exports (tA_assets/tA_world load after this file: their vars are read lazily) */
Object.assign(TPEX,{getTPA:()=>TPA,tpAssetURL,tpAssetMeta,tpImage,tpCoverage,tpLutRow,tpLutBytes,tpPackLayer,hrRotJS,hrHashJS,tpDebugRot,
  tpCubeDrop,hrWWhy,tpWorldMats:()=>HRW.mat,
  getHRW:()=>({on:HRW.on,key:HRW.key,cache:Object.keys(HRW.cache),cd:HRW.cdKind,dbg:HRW.dbg,
    layers:HRW.cache[HRW.key]?HRW.cache[HRW.key].layers:0,lut:!!TPA.lut,built:TPA.built}),
  /* test seams */
  tpMats:()=>({cur:{op:matOp,cut:matCut,wat:matWat},og:TP.og,hr:HRW.mat,cutDepth:HRW.cutDepth,U:HRW.U}),
  hrWPatch,hrWPatchDepth});
