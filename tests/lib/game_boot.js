/* game_boot.js: boots the built game headless for the test suites.
   const boot=require('./game_boot.js');
   const V=boot({seed:null|n, clock:false});
   boot.ok(name,cond); ... boot.done();          // prints "N passed, M failed" and exits (the game's setInterval keeps node alive)
   boot.run(async()=>{...});                      // wraps a suite: CRASH line + exit 1 on any throw
   boot.renderer(), boot.scene()                  // the game's renderer and main scene (captured at construction)
   await boot.capture('[TAG] ',async()=>{...})    // console.log lines with that prefix while fn runs
   const step=boot.stepper(500000); step(n,ms);   // frameStep with strictly increasing timestamps (default 40 ms)
   The build under test is $DC_BUILD/game.js when set, else <repo>/build/ (tests/lib/paths.js).
   boot.skip(name,why) records a skipped check ("(k skipped: ...)" before the last line). boot.P is tests/lib/paths.js; boot.SRC,
   boot.FIX, boot.OUT and boot.readSrc come from it. Never edit tests/core/stubs.js / test.js / smoke.js / botsmoke.js. */
'use strict';
const P=require('./paths.js');
const ROOT=P.REPO,BUILD=P.BUILD;   /* the repo root and the build under test, both ending in '/' */
let pass=0,fail=0,booted=false;const SKIPS=[];
const CAP={WebGLRenderer:[],Scene:[]};
const SEEDED=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function boot(o){o=o||{};
  if(booted)throw new Error('game_boot: one boot per process (run each suite as its own node process)');
  booted=true;
  require(P.STUBS);
  if(o.seed!==undefined&&o.seed!==null)Math.random=SEEDED(o.seed|0);
  if(o.clock){let c=0;global.performance.now=()=>(c+=0.5);}
  /* capture the game's renderer and scenes */
  for(const k of ['WebGLRenderer','Scene']){const C=THREE[k];
    THREE[k]={[k]:class extends C{constructor(...a){super(...a);CAP[k].push(this);}}}[k];}
  require(BUILD+'game.js');
  const V=global.__vox;
  if(!V)throw new Error('game_boot: game.js did not export __vox');
  return V;}
function ok(n,c){if(c)pass++;else{fail++;console.log('FAIL '+n);}return !!c;}
function skip(name,why){SKIPS.push(name+(why?' ('+why+')':''));return false;}
function done(){if(SKIPS.length)console.log('  ('+SKIPS.length+' skipped: '+SKIPS.join('; ')+')');console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);}
function run(fn){Promise.resolve().then(fn).then(()=>done(),e=>{console.log('CRASH',e&&e.stack||e);process.exit(1);});}
function stepper(t0){let T=t0||500000;const V=()=>global.__vox;
  const step=(n,ms)=>{for(let i=0;i<(n||1);i++){T+=ms||40;V().frameStep(T);}return T;};
  step.now=()=>T;
  step.tick=async(n,ms)=>{for(let i=0;i<(n||1);i++){T+=ms||40;V().frameStep(T);if(i%10===9)await new Promise(r=>setImmediate(r));}return T;};
  return step;}
/* console.log lines starting with prefix, captured while fn runs (e.g. count '[TP] ' notes) */
async function capture(prefix,fn){const L=[],o=console.log;console.log=(...a)=>{const s=a.map(String).join(' ');if(s.startsWith(prefix))L.push(s);else o(...a);};
  try{await fn();}finally{console.log=o;}return L;}
module.exports=boot;
Object.assign(boot,{ok,skip,done,run,stepper,capture,SEEDED,ROOT,BUILD,P,SRC:P.SRC,FIX:P.FIX,OUT:P.OUT,readSrc:P.readSrc,counts:()=>({pass,fail}),
  renderer:()=>CAP.WebGLRenderer[0],         /* the game's renderer (stub instance) */
  scene:()=>CAP.Scene[0]});                   /* the game's main scene (first Scene built in boot()) */
