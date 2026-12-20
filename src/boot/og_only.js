/* ---- PART 54: OG only (Hyperreal removed) ---- */
const TPEX={};
const HRE={on:false,installed:false,broken:false,corpses:[]};
const HRL={on:false};
const HRW={on:false,cutDepth:null};
function shadowsOn(){return !!(SHD.on||(typeof GFX!=='undefined'&&GFX.shq>0));}
function tpSyncUI(){}
function tpFrame(){}
function tpEmit(){}
function tpOn(){}
function tpCubeDrop(){return false;}
function setPack(){return Promise.resolve(false);}
function setQuality(){return Promise.resolve(true);}
function hrClearCorpses(){}
function hrTickCorpses(){}
function hrEntFrame(){}
function hrResize(){}
function hrRender(){}
function hrSky(){return false;}
function hrTorches(){}
function hrFistAttach(){}
function hrFistTick(){return false;}
function hrShadowify(){}
function hrApplyShadows(){}
function hrFree(){}
function hrMobMesh(){return null;}
function hrMobTick(){}
function hrCorpse(){return false;}
function hrPlayerModel(){return null;}
function hrPlayerTick(){}
function hrBotBody(){return null;}
function hrBotTick(){}
