// Practice uses the same spins, promotions and combat as an ordinary run.
const guideKey='flare-tug.flight-school.v1';
let suspended=null,drill=null;
const practice=button('Escort drill',22,379,243,64,()=>beginLesson(true));
const tutor=button('Tutorial',1391,842,236,64,()=>suspended?leaveLesson():beginLesson());
function firstVisit(){
  try{return localStorage.getItem(guideKey)!=='seen'}catch{return true}
}
function beginLesson(escort=false){
  if(suspended||panel.open||!['ready','pick','report','end'].includes(phase))return;
  suspended={run,row,held,preferred,turn,phase,b,used,news,speed};
  if(escort)return startPractice();
  turn=false;run=start(lessonSeed);
  row=[0,1,2,4];preferred=0;used=false;speed=1;
  ready();
}
function leaveLesson(){
  sound.reset();
  if(!suspended)return;
  if(panel.open)panel.close();
  ({run,row,held,preferred,turn,phase,b,used,news,speed}=suspended);
  suspended=null;drill=null;
  try{localStorage.setItem(guideKey,'seen')}catch{}
  update();
}
function startPractice(){
  sound.reset();
  panel.close();
  drill??={};
  ({run,row}=escortPractice());
  turn=false;preferred=null;held=[];used=true;speed=2;
  b=null;news='';phase='pick';update();
}
function finishPractice(){
  const order=run.escort==null?'fleet':'escort';
  drill[order]=run.hull;
  phase='choice';update();
  const result=key=>drill[key]===undefined?'Untried':drill[key]===0?'Convoy lost':drill[key]+' hull left';
  panel.ariaLabel='Escort results';
  panel.innerHTML='<h2>ESCORT DRILL   /   '+(run.hull?'CONVOY SAVED':'CONVOY LOST')+'</h2>'+
    '<p>'+(b.prevented?'The escorts blocked '+b.prevented+' damage.':'The first breach cost '+b.damage+' hull.')+'</p>'+
    '<p><small>KEEP THE TRIPLE</small> &nbsp; '+result('fleet')+'</p>'+
    '<p><small>SEND 2 ESCORTS</small> &nbsp; '+result('escort')+'</p>';
  const again=document.createElement('button');
  again.textContent='Replay the same roll';again.onclick=startPractice;
  const exit=document.createElement('button');
  exit.textContent='Return to run';exit.onclick=leaveLesson;
  panel.append(again,' ',exit);panel.showModal();again.focus();
}
function lessonStep(){
  if(drill){
    if(phase==='pick')return [action,turn?'2 escorts · Block 2 breaches. Undo [G].':'Keep all 4 or send 2 escorts [G].'];
    if(phase==='battle')return [null,run.escort==null?'One breach sinks the tug.':'Each escort stops 1 breach.'];
    return [null,'Compare both orders on the same roll.'];
  }
  if(phase==='ready'&&!run.draws)return [action,'Spin to recruit ships. Survive '+waveCount+' waves.'];
  if(phase==='spin')return [null,'Match ships across the middle.'];
  if(phase==='pick'){
    if(run.rerolls)return [action,'TAKE · 3 fighters + bonus carrier.'];
    if(!held[1])return [locks[1],'HOLD 2 · Keep this fighter.'];
    if(!held[2])return [locks[2],'HOLD 3 · Keep the pair.'];
    return [radar,'Respin [R] for a third fighter.'];
  }
  if(phase==='ready')return [radar,'Interceptor ready. Launch [L] · Win +2 CR.'];
  if(phase==='choice')return [null,'Pick a specialty for your interceptor.'];
  if(phase==='battle')return [null,'Breaches damage your hull.'];
  return [action,'Select DONE for fleet tips.'];
}
function guideControls(){
  practice.disabled=!!suspended||phase!=='ready'||run.wave!==1;
  practice.hidden=practice.disabled;
  tutor.ariaLabel=suspended?'Skip tutorial':'Tutorial';
  tutor.disabled=!suspended&&['choice','battle','spin'].includes(phase);
  fast.disabled=false;
  for(const el of [action,radar,...locks])el.classList.remove('target');
  if(!suspended)return;
  const [target,message]=lessonStep();
  for(const el of [action,radar,manifest,shop,fast,...locks,...picks])el.disabled=el!==target;
  if(drill&&phase==='pick')guard.disabled=false;
  if(target)target.classList.add('target');
  if(phase==='report')action.ariaLabel='Done';
  output.textContent=message;
}
function guidePaint(){
  if(!practice.disabled){
    box(22,379,243,64,p.shade);
    text('ESCORT DRILL [E]',143,419,21,p.ice);
  }
  if(!tutor.disabled){
    box(1391,842,236,64,p.shade);
    text(suspended?'SKIP [T]':'TUTORIAL [T]',1509,883,26,p.paper);
  }
  if(!suspended)return;
  box(0,476,1672,59,p.space);
  text('TRAINING',101,515,24,'#ff99dc');
  const message=lessonStep()[1];
  text(message,925,515,Math.min(27,Math.floor(2300/message.length)));
  if(phase==='report'){
    box(1415,660,188,109,'#ac2124');text('DONE',1509,731,42);
  }
}
function lessonSummary(){
  const returning=suspended.run.draws||suspended.run.wave>1||suspended.run.stock.length;
  panel.ariaLabel='Training complete';
  panel.innerHTML='<h2>TRAINING COMPLETE</h2>'+
    '<p>Survive '+waveCount+' waves. Keep your hull above 0.</p>'+
    '<p><small>SPINS</small> &nbsp; Win +2 CR per unused spin (max 4 CR). No breaches? Keep up to 2.</p>'+
    '<p><small>SHOP [S]</small> &nbsp; Ships, gear, repairs and spins.</p>'+
    '<p><small>FLEET [M]</small> &nbsp; Armor up front. Absorb ships for XP.</p>'+
    '<p><small>FACTIONS</small> &nbsp; Active ranks add up. Bonus at 3.</p>';
  const exit=document.createElement('button');
  exit.textContent=returning?'Resume run':'Start my run';
  const extra=document.createElement('button');
  extra.textContent='Escort drill';extra.onclick=startPractice;
  exit.onclick=leaveLesson;panel.append(exit,' ',extra);panel.showModal();exit.focus();
}
