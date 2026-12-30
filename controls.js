// The pad drives the same focusable controls as keyboard and pointer input.
let padMode=false,buttonsDown=new Set(),padPhase='';
function usePointer(){
  padMode=false;
  document.documentElement.classList.remove('pad');
}
document.addEventListener('pointerdown',usePointer);
document.addEventListener('keydown',usePointer);
function controls(){
  const dialog=document.querySelector('dialog[open]');
  return [...(dialog||main).querySelectorAll('button:enabled,input:enabled')]
    .filter(el=>el.getClientRects().length&&(!el.closest('dialog')||dialog));
}
function moveFocus(dx,dy,cycle=0){
  const list=controls(),current=document.activeElement;
  if(!list.length)return;
  const index=list.indexOf(current);
  if(index<0){list[0].focus();return}
  if(cycle){list[(index+list.length+cycle)%list.length].focus();return}
  if(current.type==='range'&&dx){
    current.value=+current.value+dx*5;
    current.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  const a=current.getBoundingClientRect();
  let best=null,score=Infinity;
  for(const el of list){
    const rect=el.getBoundingClientRect();
    const x=rect.x+rect.width/2-a.x-a.width/2;
    const y=rect.y+rect.height/2-a.y-a.height/2;
    const ahead=dx*x+dy*y;
    if(ahead<1)continue;
    const cost=ahead+2*Math.abs(dx*y-dy*x);
    if(cost<score){score=cost;best=el}
  }
  best?.focus();
}
function padAction(id){
  const dialog=document.querySelector('dialog[open]');
  if(id===1||id===9){
    if(dialog===menu||dialog===mixer)dialog.close();
    else if(suspended&&!(panel.open&&touring()))leaveLesson();
    else if(panel.open&&phase!=='choice')panel.close();
    else if(!dialog)menuButton.click();
    return;
  }
  if(id===0){
    const focus=document.activeElement;
    if(controls().includes(focus))focus.click();
    return;
  }
  if(id===4||id===5)return moveFocus(0,0,id===4?-1:1);
  if(id>=12&&id<=15)return moveFocus(...[[0,-1],[0,1],[-1,0],[1,0]][id-12]);
  if(dialog)return;
  if(id===2)phase==='pick'?respin():radar.click();
  if(id===3)guard.click();
  if(id===8)fast.click();
}
function readPad(){
  if(!navigator.getGamepads||document.hidden)return;
  let pad;
  try{pad=Array.from(navigator.getGamepads()).find(p=>p?.mapping==='standard')}catch{return}
  if(!pad){buttonsDown.clear();return}
  const down=new Set();
  pad.buttons.forEach((v,i)=>{if(v.pressed)down.add(i)});
  const [x,y]=pad.axes;
  if(Math.abs(x)>.65||Math.abs(y)>.65)down.add(Math.abs(x)>Math.abs(y)?(x<0?14:15):(y<0?12:13));
  const edge=[...down].find(i=>!buttonsDown.has(i));
  buttonsDown=down;
  if(edge!==undefined&&!padMode){
    padMode=true;padPhase='';document.documentElement.classList.add('pad');
  }
  if(!padMode)return;
  if(!document.querySelector('dialog[open]')&&(padPhase!==phase||document.activeElement===document.body)){
    padPhase=phase;
    const primary=main.querySelector('button.target:enabled')||action;
    if(!primary.disabled)primary.focus();
    else if(!menuButton.disabled)menuButton.focus();
  }
  if(edge!==undefined)padAction(edge);
}
