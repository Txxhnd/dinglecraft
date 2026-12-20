/* ----- touch controls ----- */
const TOUCH={f:0,s:0};
let TOUCH_MODE='auto',_touchWired=false;
function applyTouchMode(){
  if(typeof document==='undefined'||!document.body||!document.body.classList||typeof document.body.classList.toggle!=='function')return;
  const on=TOUCH_MODE==='on'||(TOUCH_MODE==='auto'&&('ontouchstart' in window||navigator.maxTouchPoints>0));
  document.body.classList.toggle('touch',on);
  if(on&&!_touchWired)setupTouch(true);
}
function setupTouch(force){
  if(_touchWired)return;
  const autoOn=TOUCH_MODE==='on'||(TOUCH_MODE==='auto'&&('ontouchstart' in window));
  if(!force&&!autoOn)return;
  _touchWired=true;
  document.body.classList.add('touch');
  const joy=$('joy'),nub=$('joynub');
  let jid=null,jx=0,jy=0;
  joy.addEventListener('touchstart',e=>{
    const t=e.changedTouches[0];jid=t.identifier;
    const r=joy.getBoundingClientRect();jx=r.left+r.width/2;jy=r.top+r.height/2;
    e.preventDefault();
  },{passive:false});
  addEventListener('touchmove',e=>{
    for(const t of e.changedTouches){
      if(t.identifier===jid){
        const dx=clamp((t.clientX-jx)/45,-1,1),dy=clamp((t.clientY-jy)/45,-1,1);
        TOUCH.s=Math.abs(dx)>0.2?dx:0;
        TOUCH.f=Math.abs(dy)>0.2?-dy:0;
        KEY.Sprint=dy<-0.88;
        nub.style.transform='translate('+dx*32+'px,'+dy*32+'px)';
      }else if(t.identifier===lid){
        const sy=INVERT_Y?-1:1,ts=0.006*MSENS;
        P.yaw-=(t.clientX-lx)*ts;
        P.pitch=clamp(P.pitch-(t.clientY-ly)*ts*sy,-1.55,1.55);
        if(Math.abs(t.clientX-lsx)+Math.abs(t.clientY-lsy)>14)lmoved=true;
        lx=t.clientX;ly=t.clientY;
      }
    }
  },{passive:true});
  const endJoy=e=>{
    for(const t of e.changedTouches)if(t.identifier===jid){
      jid=null;TOUCH.f=TOUCH.s=0;KEY.Sprint=false;nub.style.transform='';
    }
  };
  addEventListener('touchend',endJoy);
  addEventListener('touchcancel',endJoy);
  /* look + tap-place + hold-mine on the canvas area */
  let lid=null,lx=0,ly=0,lsx=0,lsy=0,lt0=0,lmoved=false,holdTimer=null;
  $('gl').addEventListener('touchstart',e=>{
    if(!playing||paused||modalOpen()||P.dead)return;
    const t=e.changedTouches[0];
    if(lid!==null)return;
    lid=t.identifier;lx=lsx=t.clientX;ly=lsy=t.clientY;lt0=performance.now();lmoved=false;
    holdTimer=setTimeout(()=>{if(!lmoved&&lid!==null)MB.l=true;},260);
    e.preventDefault();
  },{passive:false});
  const endLook=e=>{
    for(const t of e.changedTouches)if(t.identifier===lid){
      clearTimeout(holdTimer);
      const dur=performance.now()-lt0;
      if(!lmoved&&dur<260&&!MB.l){MB.r=true;setTimeout(()=>MB.r=false,60);}
      MB.l=false;lid=null;
    }
  };
  addEventListener('touchend',endLook);
  addEventListener('touchcancel',endLook);
  const bindBtn=(id,down,up)=>{
    const el=$(id);if(!el)return;
    el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();el.classList.add('on');down();},{passive:false});
    const end=e=>{e.preventDefault();if(id!=='btnsneak')el.classList.remove('on');up&&up();};
    el.addEventListener('touchend',end,{passive:false});
    el.addEventListener('touchcancel',end,{passive:false});
  };
  let lastJump=0;
  bindBtn('btnjump',()=>{
    KEY.Space=true;
    if(P&&P.mode==='c'&&performance.now()-lastJump<300){P.flying=!P.flying;P.vy=0;}
    lastJump=performance.now();
  },()=>KEY.Space=false);
  bindBtn('btnmine',()=>{MB.l=true;},()=>{MB.l=false;});
  bindBtn('btnplace',()=>{MB.r=true;},()=>{MB.r=false;});
  bindBtn('btnsneak',()=>{KEY.ShiftLeft=!KEY.ShiftLeft;_sneakTog=KEY.ShiftLeft;$('btnsneak').classList.toggle('on',KEY.ShiftLeft);});
  bindBtn('btninv',()=>{if(modalOpen())closeModal();else openModal(P.mode==='c'?'creative':'inv');});
  bindBtn('btndrop',()=>dropSel(false));
  bindBtn('btnpause',()=>{if(paused)resumeGame();else pauseGame();});
}

