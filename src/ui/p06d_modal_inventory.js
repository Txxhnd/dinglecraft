/* ----- modal / inventory system ----- */
const MODAL={kind:null,slots:[],grid:null,gw:0,be:null,bek:null};
let cursorStack=null,_hovSlot=null,_rDrag=false,_rDragSeen=null,_lastSlotClick=null,_lastSlotTime=0;
function invTipHide(){const el=$('invtip');if(el)el.style.display='none';}
function invTipShow(s,ev){
  const el=$('invtip');if(!el||!s)return;
  if(s.kind==='trash'){
    el.innerHTML='<b>Trash</b>\nClick with item: delete · Shift+Click: clear inventory';
    el.style.display='block';
    const x=Math.min((ev?ev.clientX:0)+14,(typeof innerWidth==='number'?innerWidth:1280)-260);
    const y=Math.min((ev?ev.clientY:0)+14,(typeof innerHeight==='number'?innerHeight:720)-90);
    el.style.left=Math.max(8,x)+'px';el.style.top=Math.max(8,y)+'px';
    return;
  }
  const st=s.get();
  if(!st||!DEFS[st.id]){el.style.display='none';return;}
  const d=DEFS[st.id];
  let txt='<b>'+(d.name||('Item #'+st.id))+'</b>';
  if(st.count>1)txt+=' ×'+st.count;
  const maxDur=d.tool?d.tool.dur:(d.dur||0);
  if(maxDur&&st.dur!=null)txt+='\nDurability: '+Math.max(0,st.dur)+' / '+maxDur;
  if(st.ench){
    const es=Object.entries(st.ench).map(([k,v])=>k+' '+v).join(', ');
    if(es)txt+='\n✦ '+es;
  }
  if(s.kind==='palette'){
    const cat=creativeCatLabel(creativeCatOf(st.id));
    if(cat)txt+='\n'+cat;
    txt+='\nClick: 1 · Right-Click: stack · Shift: to inv · 1–9: hotbar';
  }else if(s.home==='inv'||s.home==='be')txt+='\nShift+Click: move · 1–9: hotbar';
  el.innerHTML=txt;
  el.style.display='block';
  const x=Math.min((ev?ev.clientX:0)+14,(typeof innerWidth==='number'?innerWidth:1280)-260);
  const y=Math.min((ev?ev.clientY:0)+14,(typeof innerHeight==='number'?innerHeight:720)-90);
  el.style.left=Math.max(8,x)+'px';el.style.top=Math.max(8,y)+'px';
}
function invHotbarSwap(hbIdx){
  if(!_hovSlot||!P||hbIdx<0||hbIdx>8)return false;
  if(_hovSlot.kind==='palette'){
    const st=_hovSlot.get();
    if(!st||!DEFS[st.id])return false;
    P.inv[hbIdx]={id:st.id,count:stackMax(st.id)};
    playS('click');redrawHotbar();redrawModal();invTipHide();
    return true;
  }
  if(_hovSlot.kind==='result'||_hovSlot.kind==='trash'||_hovSlot.kind==='armor')return false;
  if(_hovSlot.home==='inv'&&_hovSlot.idx===hbIdx)return true;
  const cur=_hovSlot.get(),hb=P.inv[hbIdx];
  _hovSlot.set(hb||null);
  P.inv[hbIdx]=cur||null;
  playS('click');redrawHotbar();redrawModal();invTipHide();
  return true;
}
function invCollectStack(target){
  if(!target||target.dur!=null)return;
  const max=stackMax(target.id);
  if(target.count>=max)return;
  for(const sl of MODAL.slots){
    if(sl.kind!=='n'||(sl.home!=='inv'&&sl.home!=='be'))continue;
    const st=sl.get();
    if(!st||!sameStack(st,target))continue;
    const mv=Math.min(max-target.count,st.count);
    target.count+=mv;st.count-=mv;
    sl.set(st.count>0?st:null);
    if(target.count>=max)break;
  }
}
if(typeof addEventListener==='function'){
  addEventListener('pointerup',()=>{_rDrag=false;_rDragSeen=null;});
}
function modalOpen(){return !!MODAL.kind||crOn||pcOpen||dlgOpen||casOpen||dselOpen||enchOpen||storeOpen||powOpen||winOpen||cmpOpen||dbgmOpen||patchOpen||setOpen||terrOpen||helpOpen||cineOpen||chatOpen||pguOn||presOn||(typeof photoOpen!=='undefined'&&photoOpen);}

function slotDiv(cls){
  const d=document.createElement('div');d.className='slot'+(cls?' '+cls:'');
  const c=document.createElement('canvas');c.width=c.height=48;
  d.appendChild(c);
  return d;
}
function mkSlot(parent,getf,setf,kind){
  const d=slotDiv(kind==='result'?'rslot':'');
  const s={get:getf,set:setf,kind:kind||'n',el:d,cv:d.firstChild};
  d.addEventListener('pointerdown',ev=>{
    ev.preventDefault();ev.stopPropagation();
    const now=typeof performance!=='undefined'?performance.now():Date.now();
    if(ev.button===0&&!ev.shiftKey&&_lastSlotClick===s&&now-_lastSlotTime<320){
      _lastSlotClick=null;
      if(!cursorStack&&s.get()){cursorStack=s.get();s.set(null);}
      if(cursorStack){invCollectStack(cursorStack);redrawHotbar();redrawModal();return;}
    }
    _lastSlotClick=ev.button===0?s:null;_lastSlotTime=now;
    if(ev.button===2&&cursorStack&&s.kind==='n'){
      _rDrag=true;_rDragSeen=new Set([s]);
    }
    slotClick(s,ev.button===2||ev.button===1,ev.shiftKey);
    redrawModal();
    invTipShow(s,ev);
  });
  d.addEventListener('pointerenter',ev=>{
    _hovSlot=s;
    if(_rDrag&&cursorStack&&s.kind==='n'&&_rDragSeen&&!_rDragSeen.has(s)){
      const st=s.get();
      if(!st||(sameStack(cursorStack,st)&&st.count<stackMax(st.id))){
        _rDragSeen.add(s);
        slotClick(s,true,false);
        redrawModal();
      }
    }
    invTipShow(s,ev);
  });
  d.addEventListener('pointermove',ev=>{if(_hovSlot===s)invTipShow(s,ev);});
  d.addEventListener('pointerleave',()=>{if(_hovSlot===s)_hovSlot=null;invTipHide();});
  d.addEventListener('contextmenu',ev=>ev.preventDefault());
  parent.appendChild(d);
  MODAL.slots.push(s);
  return s;
}
function sameStack(a,b){return a&&b&&a.id===b.id&&a.dur==null&&b.dur==null;}
function takeResult(s,shift){
  const r=s.get();
  if(!r)return;
  if(MODAL.grid&&MODAL.rset!==RECIPES&&piTake(r,shift,s)){redrawHotbar();return;}
  if(MODAL.grid){
    if(shift){
      for(let i=0;i<64;i++){
        const out=calcCraft(MODAL.grid,MODAL.gw,MODAL.rset);
        if(!out)break;
        takeCraft(MODAL.grid);
        if(invAddTo(P.inv,out)>0){spawnDrop(P.x,P.y+1,P.z,out,0,2,0);break;}
      }
    }else{
      if(!cursorStack){cursorStack=r;takeCraft(MODAL.grid);}
      else if(sameStack(cursorStack,r)&&cursorStack.count+r.count<=stackMax(r.id)){
        cursorStack.count+=r.count;takeCraft(MODAL.grid);
      }
    }
    playS('place');
  }else{ /* furnace output */
    if(shift){if(invAddTo(P.inv,r)===0)s.set(null);else s.set(r.count>0?r:null);}
    else if(!cursorStack){cursorStack=r;s.set(null);}
    else if(sameStack(cursorStack,r)){
      const mv=Math.min(stackMax(r.id)-cursorStack.count,r.count);
      cursorStack.count+=mv;r.count-=mv;s.set(r.count>0?r:null);
    }
  }
  redrawHotbar();
}
function quickMove(s){
  const st=s.get();
  if(!st)return;
  let dest=null;
  if(s.home==='inv'){
    if(MODAL.kind==='chest')dest=MODAL.be.inv;
    else if(MODAL.kind==='furnace'){
      if(FUELS[st.id]!=null){const left=beAdd(MODAL.be,'fuel',st);s.set(left>0?st:null);redrawHotbar();return;}
      const left=beAdd(MODAL.be,'in',st);s.set(left>0?st:null);redrawHotbar();return;
    }
    else{ /* move hotbar <-> backpack */
      const arr=P.inv;
      const tgt=s.idx<9?arr.slice(9):arr.slice(0,9);
      const left=invAddTo(tgt,st);
      if(s.idx<9)for(let i=0;i<27;i++)arr[9+i]=tgt[i];
      else for(let i=0;i<9;i++)arr[i]=tgt[i];
      s.set(left>0?st:null);redrawHotbar();return;
    }
  }else dest=P.inv;
  if(dest){
    const left=invAddTo(dest,st);
    s.set(left>0?st:null);
  }
  redrawHotbar();
}
function beAdd(be,f,st){
  const cur=be[f];
  if(!cur){be[f]={id:st.id,count:st.count,dur:st.dur};st.count=0;return 0;}
  if(sameStack(cur,st)){
    const mv=Math.min(stackMax(st.id)-cur.count,st.count);
    cur.count+=mv;st.count-=mv;
  }
  return st.count;
}
function slotClick(s,right,shift){
  if(s.kind==='result'){takeResult(s,shift);return;}
  if(s.kind==='palette'){
    const st=s.get();
    if(!st)return;
    const mx=stackMax(st.id);
    if(shift){invAddTo(P.inv,{id:st.id,count:mx});playS('click');redrawHotbar();return;}
    if(right){cursorStack={id:st.id,count:mx};playS('click');return;}
    if(!cursorStack)cursorStack={id:st.id,count:1};
    else if(cursorStack.id===st.id&&cursorStack.count<mx)cursorStack.count++;
    else cursorStack=null;
    playS('click');
    return;
  }
  if(s.kind==='trash'){
    if(shift){clearCreativeInv();return;}
    cursorStack=null;playS('click');return;
  }
  if(s.kind==='armor'){
    const cur=s.get();
    if(cursorStack){
      if(!armorAccepts(s.armSlot,cursorStack)){showToast('That does not go on your '+['head','chest','legs','feet'][s.armSlot]+'.');return;}
      if(cursorStack.count>1){showToast('One piece at a time.');return;}
      s.set(cursorStack);cursorStack=cur||null;
    }else{
      if(!cur)return;
      s.set(null);cursorStack=cur;
    }
    playS('place');updateArmorHud();
    return;
  }
  const st=s.get();
  if(shift&&st&&!cursorStack){quickMove(s);return;}
  if(!right){
    if(cursorStack&&st&&sameStack(cursorStack,st)){
      const mv=Math.min(stackMax(st.id)-st.count,cursorStack.count);
      st.count+=mv;cursorStack.count-=mv;
      if(cursorStack.count<=0)cursorStack=null;
      s.set(st);
    }else{
      s.set(cursorStack);
      cursorStack=st||null;
    }
  }else{
    if(!cursorStack&&st){
      const take=Math.ceil(st.count/2);
      cursorStack={id:st.id,count:take,dur:st.dur};
      st.count-=take;
      s.set(st.count>0?st:null);
    }else if(cursorStack){
      if(!st){s.set({id:cursorStack.id,count:1,dur:cursorStack.dur});cursorStack.count--;}
      else if(sameStack(cursorStack,st)&&st.count<stackMax(st.id)){st.count++;cursorStack.count--;s.set(st);}
      if(cursorStack&&cursorStack.count<=0)cursorStack=null;
    }
  }
  redrawHotbar();
}
function redrawModal(){
  for(const s of MODAL.slots){
    const g=uiCv(s.cv,48,48,uiK());   /* 48 logical px, device-resolution backing (p06e) */
    g.clearRect(0,0,48,48);
    const st=s.get();
    if(st)drawStackIn(g,st,0,0,48);
  }
  const cc=$('cursor');
  if(cursorStack){
    cc.style.display='block';
    const g=uiCv(cc.firstChild,48,48,uiK(),UIS.live?UIS.eff:1);   /* #cursor is not zoomed: its canvas grows with the UI scale */
    g.clearRect(0,0,48,48);
    drawStackIn(g,cursorStack,0,0,48);
  }else cc.style.display='none';
  if(MODAL.kind==='furnace'&&MODAL.be){
    const be=MODAL.be;
    $('flame').style.height=(be.burnMax>0?be.burn/be.burnMax*100:0)+'%';
    $('cookbar').style.width=clamp(be.cook/SMELT_TIME*100,0,100)+'%';
  }
  const rb=$('rbook');
  if(rb&&rb.style&&rb.style.display!=='none'&&typeof refreshRecipeBook==='function')refreshRecipeBook();
}
function gridRow(parent,n){
  const d=document.createElement('div');d.className='grow';
  parent.appendChild(d);return d;
}
function addInvSlots(parent){
  const lab=document.createElement('div');lab.className='mlabel';lab.textContent='Inventory';
  parent.appendChild(lab);
  let row;
  for(let i=9;i<36;i++){
    if((i-9)%9===0)row=gridRow(parent);
    const idx=i;
    const s=mkSlot(row,()=>P.inv[idx],v=>P.inv[idx]=v);
    s.home='inv';s.idx=idx;
  }
  const hr=gridRow(parent);hr.style.marginTop='8px';
  for(let i=0;i<9;i++){
    const idx=i;
    const s=mkSlot(hr,()=>P.inv[idx],v=>P.inv[idx]=v);
    s.home='inv';s.idx=idx;
  }
}
function arrowEl(){const a=document.createElement('div');a.className='marrow';a.textContent='\u2192';return a;}
function openModal(kind,bek){
  closeModal(true);
  MODAL.kind=kind;MODAL.slots=[];MODAL.grid=null;MODAL.gw=0;MODAL.be=null;MODAL.bek=bek||null;
  MODAL.rset=DIM==='puppet'?piRecipeSet(kind):RECIPES;
  if(AG_ACTIVE&&kind==='chest'&&bek)agChestOpen(bek);
  document.exitPointerLock&&document.exitPointerLock();
  const M=$('modal'),body=$('mbody'),panel=M&&M.querySelector?M.querySelector('.panel'):null;
  body.innerHTML='';
  if(body.classList){body.classList.remove('has-rbook');body.classList.remove('has-creative');}
  if(panel&&panel.classList){panel.classList.remove('rbook-open');panel.classList.remove('creative-open');}
  $('mtitle').textContent={inv:'Inventory',craft:'Crafting Table',furnace:'Furnace',chest:'Chest',creative:'Creative',pcan:'The Bin',plab:'Lab Bench',ptrans:'Transmogrifier'}[kind];
  if(kind==='inv'||kind==='craft'||kind==='pcan'||kind==='plab'||kind==='ptrans'){
    const gw=kind==='inv'?2:3;
    MODAL.gw=gw;MODAL.grid=Array(gw*gw).fill(null);
    const hasBook=kind==='craft'||kind==='inv'||MODAL.rset!==RECIPES;
    const main=hasBook?document.createElement('div'):body;
    if(hasBook){main.className='mmain';if(body.classList)body.classList.add('has-rbook');body.appendChild(main);}
    const top=document.createElement('div');top.className='mcraft';
    const gwrap=document.createElement('div');
    for(let r=0;r<gw;r++){
      const row=gridRow(gwrap);
      for(let c=0;c<gw;c++){
        const idx=r*gw+c;
        const s=mkSlot(row,()=>MODAL.grid[idx],v=>MODAL.grid[idx]=v);
        s.home='grid';
      }
    }
    top.appendChild(gwrap);
    top.appendChild(arrowEl());
    mkSlot(top,()=>calcCraft(MODAL.grid,gw,MODAL.rset),()=>{},'result');
    const cacts=document.createElement('div');cacts.className='mcacts';
    const clb=document.createElement('button');clb.className='mc-btn small';clb.textContent='Clear';
    clb.title='Return items in the crafting grid back to your inventory';
    clb.onclick=()=>{
      if(!MODAL.grid)return;
      for(let i=0;i<MODAL.grid.length;i++){
        const st=MODAL.grid[i];
        if(st){if(invAddTo(P.inv,st)>0)spawnDrop(P.x,P.y+1,P.z,st,0,2,0);MODAL.grid[i]=null;}
      }
      redrawModal();redrawHotbar();
    };
    cacts.appendChild(clb);
    if(hasBook){
      const rb=document.createElement('button');rb.className='mc-btn small';rb.textContent='📖 Recipes';
      rb.onclick=()=>{
        const rl=$('rbook')||$('rlist');
        if(!rl||!rl.style)return;
        const show=rl.style.display==='none';
        rl.style.display=show?'block':'none';
        if(panel&&panel.classList)panel.classList.toggle('rbook-open',show);
        if(show&&typeof refreshRecipeBook==='function')refreshRecipeBook();
      };
      cacts.appendChild(rb);
    }
    top.appendChild(cacts);
    main.appendChild(top);
    if(kind==='inv'){
      const lab=document.createElement('div');lab.className='mlabel';
      lab.textContent='Armor \u26e8 (helmet / chest / legs / boots):';
      main.appendChild(lab);
      const arow=gridRow(main);
      for(let as=0;as<4;as++){
        const sl=mkSlot(arow,
          ((i)=>()=>P.armor[i]?{id:P.armor[i].id,count:1,...(P.armor[i].dur!=null?{dur:P.armor[i].dur}:{})}:null)(as),
          ((i)=>v=>{P.armor[i]=v?{id:v.id,...(v.dur!=null?{dur:v.dur}:{})}:null;
            updateArmorHud();if(plModel)syncArmorModel(plModel);})(as),
          'armor');
        sl.armSlot=as;sl.home='armor';
      }
    }
    addInvSlots(main);
    if(hasBook){
      buildRecipeList(body,gw,MODAL.rset);
      const rl=$('rbook')||$('rlist');
      if(rl&&rl.style){
        rl.style.display='block';
        if(panel&&panel.classList)panel.classList.add('rbook-open');
        if(typeof refreshRecipeBook==='function')refreshRecipeBook();
      }
    }
  }else if(kind==='furnace'){
    MODAL.be=blockEnts.get(bek);
    const be=MODAL.be;
    const top=document.createElement('div');top.className='mcraft mfurn';
    const col=document.createElement('div');col.className='fcol';
    mkSlot(col,()=>be.in,v=>be.in=v).home='be';
    const fl=document.createElement('div');fl.className='flamebox';
    fl.innerHTML='<div id="flame"></div>';
    col.appendChild(fl);
    mkSlot(col,()=>be.fuel,v=>be.fuel=v).home='be';
    top.appendChild(col);
    const ar=document.createElement('div');ar.className='cookbox';ar.innerHTML='<div id="cookbar"></div>';
    top.appendChild(ar);
    mkSlot(top,()=>be.out,v=>be.out=v,'result').home='be';
    body.appendChild(top);
    addInvSlots(body);
  }else if(kind==='chest'){
    MODAL.be=blockEnts.get(bek);
    const be=MODAL.be;
    let row;
    for(let i=0;i<be.inv.length;i++){
      if(i%9===0)row=gridRow(body);
      const idx=i;
      const s=mkSlot(row,()=>be.inv[idx],v=>be.inv[idx]=v);
      s.home='be';
    }
    addInvSlots(body);
  }else if(kind==='creative'){
    if(body.classList)body.classList.add('has-creative');
    if(panel&&panel.classList)panel.classList.add('creative-open');
    buildCreativeBody(body);
  }
  M.style.display='flex';
  redrawModal();
}
/* ----- creative inventory categories, ordering & UI ----- */
const CREATIVE_TABS=[
  {id:'all',    label:'All',     icon:'✦', title:'All items and blocks'},
  {id:'build',  label:'Blocks',  icon:'🧱', title:'Building & structural blocks'},
  {id:'nature', label:'Nature',  icon:'🌿', title:'Terrain, ores, foliage & flowers'},
  {id:'func',   label:'Stations',icon:'⚙', title:'Workstations, lighting, rails & decor'},
  {id:'tools',  label:'Tools',   icon:'⛏', title:'Tools, armor & utility gear'},
  {id:'combat', label:'Combat',  icon:'⚔', title:'Weapons, guns, ammo & explosives'},
  {id:'gadgets',label:'Gadgets', icon:'🚀', title:'Vehicles, mobility gadgets & toys'},
  {id:'items',  label:'Items',   icon:'🍖', title:'Food & crafting materials'},
  {id:'eggs',   label:'Eggs',    icon:'🥚', title:'Mob, boss & structure spawn eggs'}
];
const _CREATIVE_CAT_MAP=(()=>{
  const m=Object.create(null);
  const add=(cat,ids)=>{for(const id of ids)m[id]=cat;};
  /* Overworld / Nether / Aether */
  add('build',[5,6,7,10,11,12, 3,4,27,28,73,23,37,16,26,97,98,60, 84,80,81,82,83, 86,87,88,89, 65,66,78,94]);
  add('nature',[1,2,24,8,9,38,22, 17,18,19,20, 13,14,15,25,34, 35,36,140,141,142,143,144,145,146,147,148]);
  add('func',[29,30,31,76,77, 33,197,92,93,213,214,215,279, 32,91,68,69, 64,79,67,95,96,74,75]);
  add('tools',[120,121,122, 124,125,126, 128,129,130, 136,137,138, 132,133,134,
    230,231,232,233, 234,235,236,237, 238,239,240,241, 242,243,244,245,
    228,229,246, 275,276, 226,284]);
  add('combat',[123,127,131,139,135, 116,109,192,
    200,201,202,203, 204,205,206,207, 208,209,210,211, 190,191]);
  add('gadgets',[194,193,198,223,221,283,
    265,266,267,268,269,270,271,272,273,274,281, 362,363,364, 227,195,199,282]);
  add('items',[110,111,112,113,114,277,278,280,115,
    100,101,102,103,104,105,106,107,108,224,225]);
  add('eggs',[250,251,252, 253,254,255,256,257,259,260, 258,261,262,263,264, 220,222]);
  /* Puppet Purgatory */
  add('build',[149,151,152,153,154,155,162,163,164,165,166,167,172,176,178,179,180,181,161]);
  add('nature',[117,118,156,157,158,159,160,168,169,170,171,174,175,182,183]);
  add('func',[99,119,150,173,177,184,185,186,187,188,189,247]);
  add('tools',[310,311,312, 314,315,316, 318,319,320, 322,323,324,
    340,341,342,343, 344,345,346,347, 348,349,350, 285]);
  add('combat',[313,317,321,325,326,335, 333,334, 331,337]);
  add('gadgets',[327,328,329,332,336,338,353]);
  add('items',[290,330,351,352,354,355,356,357,358,359,360,361,
    286,287,288,289,291,292,293,294,295,296,297,298,299,300,301,302,303,304,305,306,307,308]);
  return m;
})();
const _CREATIVE_ORDER=(()=>{
  const m=Object.create(null);
  let k=0;
  const seq=[
    /* build */
    5,6,7,10,11,12, 3,4,27,28,73,23,37,16,26,97,98,60, 84,80,81,82,83, 86,87,88,89, 65,66,78,94,
    149,151,152,153,154,155,162,163,164,165,166,167,172,176,178,179,180,181,161,
    /* nature */
    1,2,24,8,9,38,22, 17,18,19,20, 13,14,15,25,34, 35,36,140,141,142,143,144,145,146,147,148,
    117,118,156,157,158,159,160,168,169,170,171,174,175,182,183,
    /* func */
    29,30,31,76,77, 33,197,92,93,213,214,215,279, 32,91,68,69, 64,79,67,95,96,74,75,
    99,119,150,173,177,184,185,186,187,188,189,247,
    /* tools */
    120,121,122, 124,125,126, 128,129,130, 136,137,138, 132,133,134,
    230,231,232,233, 234,235,236,237, 238,239,240,241, 242,243,244,245,
    228,229,246, 275,276, 226,284,
    310,311,312, 314,315,316, 318,319,320, 322,323,324,
    340,341,342,343, 344,345,346,347, 348,349,350, 285,
    /* combat */
    123,127,131,139,135, 116,109,192,
    200,201,202,203, 204,205,206,207, 208,209,210,211, 190,191,
    313,317,321,325,326,335, 333,334, 331,337,
    /* gadgets */
    194,193,198,223,221,283,
    265,266,267,268,269,270,271,272,273,274,281, 362,363,364, 227,195,199,282,
    327,328,329,332,336,338,353,
    /* items */
    110,111,112,113,114,277,278,280,115,
    100,101,102,103,104,105,106,107,108,224,225,
    290,330,351,352,354,355,356,357,358,359,360,361,
    286,287,288,289,291,292,293,294,295,296,297,298,299,300,301,302,303,304,305,306,307,308,
    /* eggs */
    250,251,252, 253,254,255,256,257,259,260, 258,261,262,263,264, 220,222
  ];
  for(const id of seq)m[id]=k++;
  return m;
})();
const _CREATIVE_CAT_RANK={build:0,nature:1,func:2,tools:3,combat:4,gadgets:5,items:6,eggs:7};
function creativeCatOf(id){
  if(_CREATIVE_CAT_MAP[id])return _CREATIVE_CAT_MAP[id];
  const d=DEFS[id];
  if(!d)return 'items';
  if(d.egg||d.degg)return 'eggs';
  if(d.armor)return 'tools';
  if(d.gun||d.bow||d.grenade)return 'combat';
  if(d.tool)return d.tool.type==='sword'?'combat':'tools';
  if(d.gadget||d.car||d.skate||d.boat||d.cart||d.plane||d.subbtn||d.ball)return 'gadgets';
  if(d.food)return 'items';
  if(d.item)return 'items';
  if(d.interact||d.light||d.rail||d.railup||d.bed)return 'func';
  if(d.cross||d.replace||d.pore||d.pliquid)return 'nature';
  return 'build';
}
function creativeCatLabel(catId){
  for(const t of CREATIVE_TABS)if(t.id===catId)return t.label;
  return '';
}
function creativeAllIds(){
  const wantPg=DIM==='puppet';
  const ids=Object.keys(DEFS).map(Number).filter(id=>id!==B.AIR&&id!==B.BEDROCK&&DEFS[id]&&!DEFS[id].hide&&!!DEFS[id].pg===wantPg);
  ids.sort((a,b)=>{
    const ca=_CREATIVE_CAT_RANK[creativeCatOf(a)]??99;
    const cb=_CREATIVE_CAT_RANK[creativeCatOf(b)]??99;
    if(ca!==cb)return ca-cb;
    const oa=_CREATIVE_ORDER[a]!=null?_CREATIVE_ORDER[a]:10000+a;
    const ob=_CREATIVE_ORDER[b]!=null?_CREATIVE_ORDER[b]:10000+b;
    return oa-ob;
  });
  return ids;
}
function creativeList(tab,query){
  const all=creativeAllIds();
  const q=(query||'').trim().toLowerCase();
  if(q){
    return all.filter(id=>{
      const d=DEFS[id];
      const nm=(d&&d.name?d.name:'').toLowerCase();
      const cl=creativeCatLabel(creativeCatOf(id)).toLowerCase();
      return nm.includes(q)||cl.includes(q);
    });
  }
  if(!tab||tab==='all')return all;
  return all.filter(id=>creativeCatOf(id)===tab);
}
let _cTab='all',_cQuery='',_cPalEl=null,_cBaseSlots=0,_cTabBtns=[],_cShown=0,_cSrEl=null,_cClrEl=null,_cCtEl=null;
function clearCreativeInv(){
  if(!P||!P.inv)return;
  for(let i=0;i<P.inv.length;i++)P.inv[i]=null;
  cursorStack=null;
  playS('click');redrawHotbar();redrawModal();
  showToast('Inventory cleared');
}
function refreshCreativePalette(){
  if(MODAL.kind!=='creative'||!_cPalEl)return;
  /* remove previous palette slots from MODAL.slots, keep armor/trash/inv slots */
  MODAL.slots.length=_cBaseSlots;
  _cPalEl.innerHTML='';
  const q=_cQuery.trim();
  const ids=creativeList(_cTab,q);
  _cShown=ids.length;
  for(const id of ids){
    const s=mkSlot(_cPalEl,()=>({id,count:1}),()=>{},'palette');
    s.el.classList.add('pslot');
  }
  if(!ids.length){
    const emp=document.createElement('div');emp.className='cempty';
    emp.textContent=q?('No items matching "'+q+'"'):'No items in this category';
    _cPalEl.appendChild(emp);
  }
  if(_cCtEl){
    const total=creativeAllIds().length;
    _cCtEl.textContent=q?(ids.length+' / '+total+' matches'):(ids.length+' items');
  }
  if(_cClrEl&&_cClrEl.style)_cClrEl.style.display=q?'inline-flex':'none';
  for(const b of _cTabBtns){
    const on=!q&&b.dataset&&b.dataset.cat===_cTab;
    if(b.classList&&typeof b.classList.toggle==='function')b.classList.toggle('on',on);
  }
  redrawModal();
}
function setCreativeTab(tab){
  _cTab=tab||'all';
  _cQuery='';
  if(_cSrEl)_cSrEl.value='';
  refreshCreativePalette();
}
function buildCreativeBody(body){
  _cTabBtns=[];
  const all=creativeAllIds();
  const counts=Object.create(null);
  counts.all=all.length;
  for(const id of all){const c=creativeCatOf(id);counts[c]=(counts[c]||0)+1;}
  if(!counts[_cTab])_cTab='all';

  /* search + count bar */
  const bar=document.createElement('div');bar.className='cbar';
  const sr=document.createElement('input');sr.id='csearch';sr.className='mc-in csearch';
  sr.placeholder='Search items & blocks… (press /)';sr.value=_cQuery;
  if(sr.addEventListener)sr.addEventListener('input',e=>{_cQuery=(e.target&&e.target.value)||'';refreshCreativePalette();});
  bar.appendChild(sr);
  _cSrEl=sr;
  const clr=document.createElement('button');clr.id='csearch_clr';clr.className='mc-btn small cclr';clr.textContent='✕';
  clr.title='Clear search';
  if(clr.style)clr.style.display=_cQuery.trim()?'inline-flex':'none';
  clr.onclick=()=>{_cQuery='';sr.value='';refreshCreativePalette();if(sr.focus)sr.focus();};
  bar.appendChild(clr);
  _cClrEl=clr;
  const ct=document.createElement('span');ct.id='ccount';ct.className='ccount';
  bar.appendChild(ct);
  _cCtEl=ct;
  body.appendChild(bar);

  /* category tabs */
  const tabs=document.createElement('div');tabs.className='ctabs';tabs.id='ctabs';
  for(const t of CREATIVE_TABS){
    if(t.id!=='all'&&!counts[t.id])continue;
    const b=document.createElement('button');
    b.className='mc-btn small ctab'+(!_cQuery.trim()&&_cTab===t.id?' on':'');
    b.textContent=t.label;
    b.title=t.title+' ('+counts[t.id]+')';
    if(b.dataset)b.dataset.cat=t.id;
    b.onclick=()=>setCreativeTab(t.id);
    tabs.appendChild(b);
    _cTabBtns.push(b);
  }
  body.appendChild(tabs);

  /* scrollable item palette */
  const pal=document.createElement('div');pal.className='palette';pal.id='cpalette';
  body.appendChild(pal);
  _cPalEl=pal;

  /* compact utility strip: Armor + Trash + Sort + Clear */
  const util=document.createElement('div');util.className='cutil';
  const armGrp=document.createElement('div');armGrp.className='cutil-grp';
  const armLbl=document.createElement('span');armLbl.className='cutil-lbl';armLbl.textContent='Armor';
  armGrp.appendChild(armLbl);
  const arow=gridRow(armGrp);
  for(let as=0;as<4;as++){
    const sl=mkSlot(arow,
      ((i)=>()=>P.armor[i]?{id:P.armor[i].id,count:1,...(P.armor[i].dur!=null?{dur:P.armor[i].dur}:{})}:null)(as),
      ((i)=>v=>{P.armor[i]=v?{id:v.id,...(v.dur!=null?{dur:v.dur}:{})}:null;
        updateArmorHud();if(plModel)syncArmorModel(plModel);})(as),
      'armor');
    sl.armSlot=as;sl.home='armor';
  }
  util.appendChild(armGrp);

  const actGrp=document.createElement('div');actGrp.className='cutil-acts';
  const sortB=document.createElement('button');sortB.className='mc-btn small';sortB.textContent='Sort (R)';
  sortB.title='Sort backpack items (R)';
  sortB.onclick=()=>sortInv();
  actGrp.appendChild(sortB);
  const clrInvB=document.createElement('button');clrInvB.className='mc-btn small cclear-btn';clrInvB.textContent='Clear Inv';
  clrInvB.title='Clear all items from your inventory (or Shift+Click Trash)';
  clrInvB.onclick=()=>clearCreativeInv();
  actGrp.appendChild(clrInvB);
  const trSlot=mkSlot(actGrp,()=>null,()=>{},'trash');
  trSlot.el.classList.add('tslot');
  trSlot.el.title='Trash — click with item to delete, Shift+Click to clear inventory';
  const trBadge=document.createElement('span');trBadge.className='tbadge';trBadge.textContent='🗑';
  trSlot.el.appendChild(trBadge);
  util.appendChild(actGrp);
  body.appendChild(util);

  addInvSlots(body);
  _cBaseSlots=MODAL.slots.length;
  refreshCreativePalette();
}
function closeModal(skipLock){
  if(!MODAL.kind)return;
  if(AG_ACTIVE&&MODAL.kind==='chest')agChestClose();
  if(MODAL.grid){
    for(const st of MODAL.grid)if(st){
      if(invAddTo(P.inv,st)>0)spawnDrop(P.x,P.y+1,P.z,st,0,2,0);
    }
  }
  if(cursorStack){
    if(invAddTo(P.inv,cursorStack)>0)spawnDrop(P.x,P.y+1,P.z,cursorStack,0,2,0);
    cursorStack=null;
  }
  if(DIM==='puppet'||(MODAL.be&&MODAL.be.t==='stash'))mpOnModalClose(MODAL.kind,MODAL.be,MODAL.bek);
  MODAL.kind=null;MODAL.slots=[];MODAL.grid=null;MODAL.be=null;
  _hovSlot=null;_rDrag=false;_rDragSeen=null;_rRows=[];_cPalEl=null;_cBaseSlots=0;_cTabBtns=[];_cShown=0;_cSrEl=null;_cClrEl=null;_cCtEl=null;invTipHide();
  $('modal').style.display='none';
  redrawHotbar();
  if(!skipLock)tryLock();
}
/* recipe book */
function recipeIngs(r){
  const m=new Map();
  if(r.s){for(const i of r.s)m.set(i,(m.get(i)||0)+1);}
  else{
    for(const row of r.p)for(const ch of row){
      if(ch===' ')continue;
      let k=r.k[ch];
      if(typeof k==='string')k=GROUPS[k][0];
      m.set(k,(m.get(k)||0)+1);
    }
  }
  return m;
}
let _rQuery='',_rOnly=false,_rRows=[],_rPage=0;
const _R_PAGE_SIZE=20;
function rBookPreview(item){
  const pv=$('rprev');
  if(!pv)return;
  if(!item){pv.innerHTML='<span class="rpv-hint">Hover a recipe to see ingredients · click to fill grid</span>';return;}
  pv.innerHTML='';
  const nm=document.createElement('span');nm.className='rpv-name';
  nm.textContent=DEFS[item.r.o].name+(item.r.n>1?' ×'+item.r.n:'');
  pv.appendChild(nm);
  const igBox=document.createElement('div');igBox.className='rings';
  for(const [id,n] of recipeIngs(item.r)){
    const have=P&&P.inv?invCount(P.inv,id):0;
    const wrap=document.createElement('span');wrap.className='ring '+(have>=n?'ok':'short');
    const ic=document.createElement('canvas');ic.width=ic.height=22;
    uiCv(ic,22,22,uiK()).drawImage(getIcon(id),0,0,22,22);
    ic.title=DEFS[id].name+' ('+have+'/'+n+')';
    wrap.appendChild(ic);
    const ctEl=document.createElement('b');ctEl.className='rct';ctEl.textContent=have+'/'+n;
    wrap.appendChild(ctEl);
    igBox.appendChild(wrap);
  }
  pv.appendChild(igBox);
}
function canCraftRecipe(r){
  if(!P||!P.inv)return false;
  const cells=[];
  if(r.s){r.s.forEach(id=>cells.push([id]));}
  else{
    for(let rr=0;rr<r.p.length;rr++)for(let cc=0;cc<r.p[rr].length;cc++){
      const ch=r.p[rr][cc];
      if(ch===' ')continue;
      const k=r.k[ch];
      cells.push(typeof k==='string'?GROUPS[k]:[k]);
    }
  }
  const used=new Map();
  for(const opts of cells){
    let got=null;
    for(const o of opts){if(invCount(P.inv,o)-(used.get(o)||0)>0){got=o;break;}}
    if(got==null)return false;
    used.set(got,(used.get(got)||0)+1);
  }
  return true;
}
function refreshRecipeBook(){
  if(!_rRows.length)return;
  const q=_rQuery.trim().toLowerCase();
  const matched=[];
  let avail=0;
  for(const item of _rRows){
    const ok=canCraftRecipe(item.r);
    item.ok=ok;
    if(ok)avail++;
    const match=!q||item.name.includes(q);
    if(match&&(!_rOnly||ok))matched.push(item);
    else if(item.el.style)item.el.style.display='none';
    if(item.el.classList&&typeof item.el.classList.toggle==='function'){
      item.el.classList.toggle('can',ok);
      item.el.classList.toggle('miss',!ok);
    }
    if(item.badge)item.badge.textContent=ok?'✓':'';
  }
  const totalPages=Math.max(1,Math.ceil(matched.length/_R_PAGE_SIZE));
  if(_rPage>=totalPages)_rPage=totalPages-1;
  if(_rPage<0)_rPage=0;
  const start=_rPage*_R_PAGE_SIZE,end=start+_R_PAGE_SIZE;
  for(let i=0;i<matched.length;i++){
    const el=matched[i].el;
    if(el.style)el.style.display=(i>=start&&i<end)?'flex':'none';
  }
  const ct=$('rcount');
  if(ct)ct.textContent=avail+' craftable · '+matched.length+' shown';
  const pg=$('rpag'),pl=$('rpag_lbl'),pp=$('rprev_pg'),pn=$('rnext_pg');
  if(pg&&pg.style)pg.style.display=totalPages>1?'flex':'none';
  if(pl)pl.textContent='Page '+(_rPage+1)+' / '+totalPages;
  if(pp)pp.disabled=_rPage<=0;
  if(pn)pn.disabled=_rPage>=totalPages-1;
}
function buildRecipeList(body,gw,list){
  if(list&&list!==RECIPES)return piBuildRecipeList(body,gw,list);
  _rRows=[];_rPage=0;
  const book=document.createElement('div');book.id='rbook';
  if(book.style)book.style.display='none';
  const bar=document.createElement('div');bar.className='rbar';
  const sr=document.createElement('input');sr.id='rsearch';sr.className='mc-in rsearch';
  sr.placeholder='Search recipes…';sr.value=_rQuery;
  if(sr.addEventListener)sr.addEventListener('input',e=>{_rQuery=(e.target&&e.target.value)||'';_rPage=0;refreshRecipeBook();});
  bar.appendChild(sr);
  const flt=document.createElement('button');flt.id='rcraftonly';flt.className='mc-btn small'+(_rOnly?' on':'');
  flt.textContent='Craftable';
  flt.title='Show only recipes you have ingredients for';
  flt.onclick=()=>{
    _rOnly=!_rOnly;_rPage=0;
    if(flt.classList&&typeof flt.classList.toggle==='function')flt.classList.toggle('on',_rOnly);
    refreshRecipeBook();
  };
  bar.appendChild(flt);
  book.appendChild(bar);
  const ct=document.createElement('div');ct.id='rcount';ct.className='rcount';
  book.appendChild(ct);
  const rl=document.createElement('div');rl.id='rlist';rl.className='rgrid';
  for(const r of RECIPES){
    if(r.p&&(r.p.length>gw||r.p[0].length>gw))continue;
    const cell=document.createElement('div');cell.className='rcell';
    const outName=DEFS[r.o].name;
    cell.title=outName+(r.n>1?' ×'+r.n:'');
    const oc=document.createElement('canvas');oc.width=oc.height=32;
    uiCv(oc,32,32,uiK()).drawImage(getIcon(r.o),0,0,32,32);
    cell.appendChild(oc);
    if(r.n>1){const qn=document.createElement('b');qn.className='rqn';qn.textContent='×'+r.n;cell.appendChild(qn);}
    const badge=document.createElement('span');badge.className='rbadge';
    cell.appendChild(badge);
    const item={r,el:cell,name:outName.toLowerCase(),badge,ok:false};
    if(cell.addEventListener)cell.addEventListener('pointerenter',()=>rBookPreview(item));
    cell.onclick=()=>{tryFill(r);redrawModal();refreshRecipeBook();rBookPreview(item);};
    rl.appendChild(cell);
    _rRows.push(item);
  }
  book.appendChild(rl);
  const pv=document.createElement('div');pv.id='rprev';pv.className='rprev';
  book.appendChild(pv);
  const pg=document.createElement('div');pg.id='rpag';pg.className='rpag';
  const pp=document.createElement('button');pp.id='rprev_pg';pp.className='mc-btn small';pp.textContent='◀ Prev';
  pp.onclick=()=>{if(_rPage>0){_rPage--;refreshRecipeBook();}};
  const pl=document.createElement('span');pl.id='rpag_lbl';pl.className='rpag-lbl';
  const pn=document.createElement('button');pn.id='rnext_pg';pn.className='mc-btn small';pn.textContent='Next ▶';
  pn.onclick=()=>{_rPage++;refreshRecipeBook();};
  pg.appendChild(pp);pg.appendChild(pl);pg.appendChild(pn);
  book.appendChild(pg);
  body.appendChild(book);
  rBookPreview(null);
  refreshRecipeBook();
}
function tryFill(r){
  if(!MODAL.grid)return;
  const gw=MODAL.gw;
  /* return current grid */
  for(let i=0;i<MODAL.grid.length;i++){
    const st=MODAL.grid[i];
    if(st){if(invAddTo(P.inv,st)>0)spawnDrop(P.x,P.y+1,P.z,st,0,2,0);MODAL.grid[i]=null;}
  }
  /* gather cells */
  const cells=[];
  if(r.s){r.s.forEach((id,i)=>cells.push({pos:i,opts:[id]}));}
  else{
    for(let rr=0;rr<r.p.length;rr++)for(let cc=0;cc<r.p[rr].length;cc++){
      const ch=r.p[rr][cc];
      if(ch===' ')continue;
      let k=r.k[ch];
      cells.push({pos:rr*gw+cc,opts:typeof k==='string'?GROUPS[k]:[k],g:typeof k==='string'?k:null});
    }
  }
  const used=new Map(),missing=new Map(),picks=[];
  for(const c of cells){
    let got=null;
    for(const o of c.opts){
      if(invCount(P.inv,o)-(used.get(o)||0)>0){got=o;break;}
    }
    if(got==null){
      const lbl=c.g?('any '+c.g):DEFS[c.opts[0]].name;
      missing.set(lbl,(missing.get(lbl)||0)+1);
      continue;
    }
    used.set(got,(used.get(got)||0)+1);
    picks.push({pos:c.pos,id:got});
  }
  if(missing.size){
    const parts=[];
    for(const [nm,ct] of missing)parts.push(ct+'\u00d7 '+nm);
    showToast('Missing: '+parts.join(', '));
    return;
  }
  for(const [id,n] of used)invConsume(P.inv,id,n);
  for(const p of picks)MODAL.grid[p.pos]={id:p.id,count:1};
  redrawHotbar();
}
/* pause / death */
function syncPauseUI(){
  const m=$('p_meta');
  if(m&&P){
    const dimName=DIM==='nether'?'Nether':(DIM==='aether'?'Aether':(DIM==='puppet'?'Purgatory':'Overworld'));
    const modeTxt=P.mode==='c'?'Creative':'Survival';
    const tm=typeof fmtTime==='function'?fmtTime(timeOfDay):'';
    const wname=String((WORLD&&WORLD.name)||'World').replace(/[<>&"]/g,'');
    m.innerHTML='<span>'+wname+'</span><span class="p-badge'+(P.mode==='c'?' c':'')+'">'+modeTxt+'</span><span>'+dimName+'</span>'+(tm?'<span>'+tm+'</span>':'')+'<span>X '+Math.floor(P.x)+' Y '+Math.floor(P.y)+' Z '+Math.floor(P.z)+'</span>';
  }
  const showEx=!!(GR.store||GR.powers);
  const se=$('p_sec_extras'),ex=$('p_extras');
  if(se&&se.style)se.style.display=showEx?'':'none';
  if(ex&&ex.style)ex.style.display=showEx?'':'none';
}
function hidePause(){const p=$('pause');if(p)p.style.display='none';}
function restorePause(){if(paused&&playing&&!P.dead){syncPauseUI();const p=$('pause');if(p)p.style.display='flex';}}
function pauseGame(){
  if(!playing||P.dead)return;
  paused=true;closeModal(true);
  document.exitPointerLock&&document.exitPointerLock();
  $('p_mode').textContent='Mode: '+(P.mode==='c'?'Creative':'Survival');
  $('p_sound').textContent='Sound: '+(soundOn?'On':'Off');
  $('p_music').textContent='World Music: '+(musicOn?'On':'Off');
  $('p_rd').value=RD;$('p_rdv').textContent=RD;
  if(typeof grApplyUI==='function')grApplyUI();
  syncPauseUI();
  if(typeof _pausedRendered!=='undefined')_pausedRendered=false;
  $('pause').style.display='flex';
}
function resumeGame(){
  paused=false;if(typeof _pausedRendered!=='undefined')_pausedRendered=false;$('pause').style.display='none';
  tryLock();
}
function showDeath(){
  document.exitPointerLock&&document.exitPointerLock();
  $('death').style.display='flex';
}

