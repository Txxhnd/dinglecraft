/* ----- customizable keybindings + gamepad ----- */
const KEYBINDS_DEF={fwd:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',sneak:'ShiftLeft',sprint:'ControlLeft',inv:'KeyE',drop:'KeyQ',cam:'KeyF',pow:'KeyP',sort:'KeyR',debug:'F3',photo:'F2',zoom:'KeyC'};
const KEYBIND_LABELS=[['fwd','Forward'],['back','Backward'],['left','Strafe Left'],['right','Strafe Right'],['jump','Jump'],['sneak','Sneak'],['sprint','Sprint'],['inv','Inventory'],['drop','Drop Item'],['cam','Camera View'],['pow','Superpowers'],['sort','Sort Inv'],['debug','Debug HUD'],['photo','Photo Mode'],['zoom','Zoom (Hold)']];
let zoomHeld=false,zoomLvl=1.0;
const KEYBINDS={...KEYBINDS_DEF};
const _KB_MOVE=['fwd','back','left','right','jump','sneak','sprint'];
const _RAWKEY={};
let _kbListen=null;
function kbLabel(code){
  if(!code)return '—';
  if(code.startsWith('Key'))return code.slice(3);
  if(code.startsWith('Digit'))return code.slice(5);
  return {Space:'Space',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',AltLeft:'L-Alt',AltRight:'R-Alt',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}[code]||code;
}
function kbSyncMirror(){
  for(const a of _KB_MOVE)KEY[KEYBINDS_DEF[a]]=!!_RAWKEY[KEYBINDS[a]];
}
function kbApply(obj){
  for(const k in KEYBINDS_DEF)KEYBINDS[k]=(obj&&typeof obj[k]==='string'&&obj[k])?obj[k]:KEYBINDS_DEF[k];
}
function kbReset(){
  kbApply(null);_kbListen=null;
  if(typeof syncSetUI==='function')syncSetUI();
  if(typeof saveSettings==='function')saveSettings();
}
function kbStartBind(act,btn){
  _kbListen={act,btn};
  if(btn){btn.textContent='Press key…';btn.classList.add('listen');}
}
/* ----- standard Gamepad API support (zero overhead when disconnected) ----- */
const GP={connected:false,id:'',prevBtn:[],moveX:0,moveY:0,lastA:0,active:false};
function pollGamepad(dt){
  if(typeof navigator==='undefined'||typeof navigator.getGamepads!=='function')return;
  const pads=navigator.getGamepads();
  let pad=null;
  if(pads)for(let i=0;i<pads.length;i++)if(pads[i]&&pads[i].connected){pad=pads[i];break;}
  if(!pad){
    if(GP.active){GP.active=false;GP.moveX=0;GP.moveY=0;TOUCH.f=0;TOUCH.s=0;MB.l=false;MB.r=false;KEY.Space=false;}
    GP.connected=false;return;
  }
  GP.connected=true;GP.id=pad.id||'Gamepad';
  const btn=i=>!!(pad.buttons[i]&&pad.buttons[i].pressed);
  const edge=i=>btn(i)&&!GP.prevBtn[i];
  if(edge(9)&&playing&&P&&!P.dead){if(paused)resumeGame();else if(!modalOpen())pauseGame();}
  if(playing&&!paused&&P&&!P.dead){
    if(edge(3)){if(modalOpen())closeModal();else openModal(P.mode==='c'?'creative':'inv');}
    if(edge(1)&&modalOpen())closeModal();
    if(!modalOpen()){
      let lx=pad.axes[0]||0,ly=pad.axes[1]||0;
      const lm=Math.hypot(lx,ly);
      if(lm<0.18){lx=0;ly=0;}else{const s=(lm-0.18)/0.82/lm;lx*=s;ly*=s;}
      GP.moveX=lx;GP.moveY=-ly;TOUCH.s=lx;TOUCH.f=-ly;GP.active=true;
      let rx=pad.axes[2]||0,ry=pad.axes[3]||0;
      const rm=Math.hypot(rx,ry);
      if(rm>0.16){
        const sc=((rm-0.16)/0.84/rm)*2.6*dt;
        look(rx*sc*420,ry*sc*360,0.0024);
      }
      if(edge(4)){P.sel=(P.sel+8)%9;redrawHotbar();}
      if(edge(5)){P.sel=(P.sel+1)%9;redrawHotbar();}
      if(edge(8))camMode=(camMode+1)%3;
      if(edge(1))_sneakTog=!_sneakTog;
      KEY.Sprint=btn(10)||(-ly>0.92);
      const aNow=btn(0);
      if(aNow&&!GP.prevBtn[0]){
        const tn=performance.now();
        if((P.mode==='c'||powActive('fly'))&&tn-GP.lastA<300){P.flying=!P.flying;P.vy=0;}
        GP.lastA=tn;
      }
      KEY.Space=aNow;
      MB.l=btn(7);MB.r=btn(6);
    }
  }
  for(let i=0;i<16;i++)GP.prevBtn[i]=btn(i);
}
/* ----- input ----- */
let lockWanted=false;
/* pointer lock with graceful drag-look fallback (sandboxed iframes etc.) */
let usePLock=true,plockTold=false,plockWorked=false,relockT=null,curHidden=null;
function plockFail(){
  if(document.pointerLockElement===$('gl'))return;
  if(plockWorked)return; /* lock works here; this was a transient refusal (Esc cooldown) */
  usePLock=false;
  if(!plockTold&&!('ontouchstart' in window)){
    plockTold=true;
    showToast('Pointer lock unavailable here — just move the mouse over the game to look');
  }
}
function lockAttempt(n){
  if(document.pointerLockElement===$('gl'))return;
  if(!playing||paused||modalOpen()||(P&&P.dead))return;
  try{
    const r=$('gl').requestPointerLock();
    if(r&&typeof r.catch==='function')r.catch(()=>{});
  }catch(e){}
  clearTimeout(relockT);
  relockT=setTimeout(()=>{
    if(document.pointerLockElement===$('gl'))return;
    if(!playing||paused||modalOpen()||(P&&P.dead))return;
    if(n>=5){plockFail();return;}
    lockAttempt(n+1);
  },450);
}
function tryLock(){
  if(!usePLock)return;
  if(!$('gl').requestPointerLock){usePLock=false;return;}
  if(!playing||paused||modalOpen()||(P&&P.dead))return;
  lockWanted=true;
  lockAttempt(0);
}
function setupInput(){
  document.addEventListener('pointerdown',kickAudio,true);
  document.addEventListener('touchstart',kickAudio,true);
  addEventListener('keydown',e=>{
    if(_kbListen){
      e.preventDefault();e.stopPropagation();
      const {act}=_kbListen;_kbListen=null;
      if(e.code!=='Escape'){
        const old=KEYBINDS[act];
        for(const k in KEYBINDS)if(k!==act&&KEYBINDS[k]===e.code)KEYBINDS[k]=old;
        KEYBINDS[act]=e.code;
        if(typeof saveSettings==='function')saveSettings();
      }
      if(typeof syncSetUI==='function')syncSetUI();
      return;
    }
    if(e.code===KEYBINDS.photo){
      e.preventDefault();
      if(e.repeat)return;
      if(!playing)showToast('📸 Photo Mode works once you are in a world');
      else if(typeof photoOpen!=='undefined'&&photoOpen)closePhoto();
      else if(typeof openPhoto==='function')openPhoto();
      return;
    }
    if(typeof photoOpen!=='undefined'&&photoOpen&&typeof photoKey==='function'&&e.code!=='Escape'){photoKey(e);return;}
    if(typeof document!=='undefined'&&document.activeElement&&(document.activeElement.id==='rsearch'||document.activeElement.id==='csearch')&&e.code!=='Escape')return;
    if(chatKey(e))return;
    if(crOn&&crKey(e))return;
    if(e.code==='Tab'){tabHeld=true;if(playing&&!paused&&!modalOpen())e.preventDefault();}   /* menus keep Tab for keyboard focus */
    if(e.repeat)return;
    kickAudio();
    _RAWKEY[e.code]=true;
    KEY[e.code]=true;
    kbSyncMirror();
    if(e.code===KEYBINDS.sneak&&TOGGLE_SNEAK&&playing&&!paused&&!modalOpen())_sneakTog=!_sneakTog;
    if(e.code==='KeyH'&&playing&&P&&P.ride)playS('honk');
    if(e.code===KEYBINDS.fwd){
      const tn=performance.now();
      if(tn-DBLW.t<280)DBLW.on=true;
      DBLW.t=tn;
    }
    if(e.code==='KeyX'&&KEY.BracketLeft&&playing&&P&&!P.dead){toggleXray();}
    if(e.code===KEYBINDS.cam&&playing&&!paused&&P&&!P.dead&&!modalOpen()){
      camMode=(camMode+1)%3;
    }
    if(!playing)return;
    if(e.code.startsWith('Digit')){
      const n=+e.code.slice(5);
      if(n>=1&&n<=9){
        if(MODAL.kind&&typeof invHotbarSwap==='function'&&invHotbarSwap(n-1)){e.preventDefault();return;}
        if(!modalOpen()){P.sel=n-1;redrawHotbar();}
      }
    }
    if(e.code===KEYBINDS.inv){
      e.preventDefault();
      if(modalOpen())closeModal();
      else if(!paused&&!P.dead)openModal(P.mode==='c'?'creative':'inv');
    }
    if(e.code===KEYBINDS.drop&&!modalOpen()&&!paused)dropSel(KEY.ControlLeft);
    if(e.code===KEYBINDS.debug){e.preventDefault();debugOn=!debugOn;}
    if(e.code==='Slash'&&MODAL.kind==='creative'){
      const cs=$('csearch');
      if(cs&&cs.focus){e.preventDefault();cs.focus();if(cs.select)cs.select();return;}
    }
    if(e.code===KEYBINDS.sort&&(MODAL.kind==='inv'||MODAL.kind==='creative'))sortInv();
    if(e.code===KEYBINDS.pow&&playing&&!P.dead&&!paused){if(powOpen)closePow();else if(!modalOpen())openPow();}
    if(e.code==='Escape'){
      if(helpOpen){showToast('There is no escape from Controls. Read. Learn. Click Close.');}
      else if(terrOpen)closeTerr();
      else if(cineOpen)closeCine();
      else if(presOn)presClose();
      else if(pguOn)pguClose();
      else if(patchOpen)closePatch();
      else if(dbgmOpen)closeDbgm();
      else if(setOpen)closeSet();
      else if(cmpOpen)closeCmp();
      else if(winOpen)closeWin();
      else if(CUT.on)endCut();
      else if(storeOpen)closeStore();
      else if(powOpen)closePow();
      else if(enchOpen)closeEnch();
      else if(dselOpen)closeDSel();
      else if(casOpen)closeCas();
      else if(dlgOpen)closeDlg();
      else if(pcOpen)closePC();
      else if(typeof photoOpen!=='undefined'&&photoOpen)closePhoto();
      else if(modalOpen())closeModal();
      else if(playing&&!P.dead){if(paused)resumeGame();else pauseGame();}
    }
    if([KEYBINDS.jump,KEYBINDS.fwd,KEYBINDS.left,KEYBINDS.back,KEYBINDS.right,KEYBINDS.sneak,KEYBINDS.sprint,'Space','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ControlLeft'].includes(e.code)||(e.code==='Tab'&&!paused&&!modalOpen()))e.preventDefault();
  });
  addEventListener('keyup',e=>{if(typeof photoKeyUp==='function')photoKeyUp(e);_RAWKEY[e.code]=false;KEY[e.code]=false;kbSyncMirror();if(e.code===KEYBINDS.fwd)DBLW.on=false;if(e.code==='Tab')tabHeld=false;});
  addEventListener('blur',()=>{for(const k in _RAWKEY)_RAWKEY[k]=false;for(const k in KEY)KEY[k]=false;MB.l=MB.r=false;tabHeld=false;_sneakTog=false;});
  addEventListener('gamepadconnected',e=>{GP.connected=true;GP.id=(e.gamepad&&e.gamepad.id)||'Gamepad';showToast('Controller connected');if(typeof syncSetUI==='function')syncSetUI();});
  addEventListener('gamepaddisconnected',()=>{GP.connected=false;GP.id='';showToast('Controller disconnected');if(typeof syncSetUI==='function')syncSetUI();});
  const gl=$('gl');
  gl.addEventListener('pointerdown',e=>{
    if(!playing||paused||P.dead||modalOpen())return;
    if(e.pointerType==='touch')return;
    if(usePLock&&document.pointerLockElement!==gl){tryLock();return;}
    if(e.button===0)MB.l=true;
    if(e.button===2)MB.r=true;
  });
  gl.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    if(document.pointerLockElement===gl)return; /* locked look handled by mousemove below */
    if(!playing||paused||!P||P.dead||modalOpen())return;
    /* hover-look while unlocked: covers the Esc relock gap and no-lock sandboxes */
    const m=mouseFilter(e.movementX||0,e.movementY||0);
    if(m)look(m[0],m[1],0.0045);
  });
  addEventListener('pointerup',e=>{
    if(e.pointerType==='touch')return;
    if(e.button===0)MB.l=false;
    if(e.button===2)MB.r=false;
  });
  addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{
    if(document.pointerLockElement===$('gl')&&P&&!modalOpen()){
      const m=mouseFilter(e.movementX||0,e.movementY||0);
      if(m)look(m[0],m[1],0.0024);
    }
  });
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===$('gl')){
      plockWorked=true;clearTimeout(relockT);MF.lockT=performance.now();MF.prev=0;return;
    }
    MB.l=MB.r=false;
    if(playing&&!modalOpen()&&!P.dead&&lockWanted&&!paused)pauseGame();
  });
  addEventListener('pointermove',e=>{
    if(cursorStack){
      const cc=$('cursor');
      cc.style.left=e.clientX+'px';cc.style.top=e.clientY+'px';
    }
  });
  addEventListener('keydown',e=>{
    if(typeof KEYBINDS!=='undefined'&&e.code===KEYBINDS.zoom&&playing&&!modalOpen()&&!paused){
      if(!zoomHeld){zoomHeld=true;zoomLvl=1.0;}
    }
  });
  addEventListener('keyup',e=>{
    if(typeof KEYBINDS!=='undefined'&&e.code===KEYBINDS.zoom){zoomHeld=false;zoomLvl=1.0;}
  });
  addEventListener('blur',()=>{zoomHeld=false;zoomLvl=1.0;});
  addEventListener('wheel',e=>{
    if(!playing||modalOpen()||paused)return;
    if(zoomHeld){
      zoomLvl=clamp(zoomLvl*(e.deltaY>0?1.15:0.87),0.35,1.8);
      return;
    }
    P.sel=(P.sel+(e.deltaY>0?1:-1)+9)%9;
    redrawHotbar();
  },{passive:true});
  setupTouch();
}

