// Practice uses the same spins, promotions and combat as an ordinary run.
const guideKey='flare-tug.flight-school.v1';
let suspended=null,drill=null;
const tutor=button('Skip tutorial',1391,842,236,64,leaveLesson);
function firstVisit(){
  try{return localStorage.getItem(guideKey)!=='seen'}catch{return true}
}
const canLearn=()=>['ready','pick','report','end'].includes(phase);
function beginLesson(escort=false){
  if(suspended||panel.open||!canLearn())return;
  suspended={run,row,held,preferred,turn,phase,b,used,news,speed};
  if(escort)return startPractice();
  // One spin, so the red button leads through the whole round
  turn=false;run=start(lessonSeed);run.spins=1;
  row=[0,1,2,4];preferred=0;used=false;speed=1;
  ready();
}
function leaveLesson(){
  sound.reset();
  if(!suspended)return;
  if(panel.open)panel.close();
  ({run,row,held,preferred,turn,phase,b,used,news,speed}=suspended);
  suspended=drill=joins=null;
  try{localStorage.setItem(guideKey,'seen')}catch{}
  update();
}
function startPractice(){
  sound.reset();
  panel.close();
  drill??={};
  ({run,row}=escortPractice());
  turn=false;preferred=null;held=[];used=true;speed=2;
  b=joins=null;news='';phase='pick';update();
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
    if(phase==='pick')return [action,turn?'2 escorts stop 2 hits. Undo with G.':'Take all 4 ships, or send 2 as escorts with G.'];
    if(phase==='battle')return [null,run.escort==null?'1 hit sinks the tug.':'Each escort stops 1 hit.'];
    return [null,'Compare both orders on the same roll.'];
  }
  if(phase==='ready'&&!run.draws)return [action,'Your convoy needs ships. Spin the reels.'];
  if(phase==='spin')return [null,'Matching ships join together.'];
  if(phase==='pick'){
    if(run.rerolls)return [action,'3 fighters merge into 1 Interceptor. Take them.'];
    if(!held[1])return [locks[1],'You have 2 fighters. Hold this one.'];
    if(!held[2])return [locks[2],'Hold this fighter too.'];
    return [action,'Respin the other reels.'];
  }
  if(phase==='ready')return [action,'No spins left. Fight.'];
  if(phase==='choice')return [null,'Pick an upgrade.'];
  if(phase==='battle')return [null,'Enemies that reach the tug damage its hull.'];
  return [action,'You won credits. The next round starts with new spins.'];
}
function guideControls(){
  tutor.disabled=tutor.hidden=!suspended;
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
  if(!suspended)return;
  box(1391,842,236,64,p.shade);text('SKIP [T]',1509,883,26,p.paper);
  if(joining()||phase==='choice')return;
  const message=lessonStep()[1];
  box(300,66,790,56,'#090d24f0');box(300,118,790,4,'#ff99dc');
  fit(message,695,102,25,760,p.paper);
  if(phase==='report'){
    box(1415,660,188,109,'#ac2124');text('DONE',1509,731,42);
  }
}
function lessonSummary(){
  const returning=suspended.run.draws||suspended.run.wave>1||suspended.run.stock.length;
  panel.ariaLabel='Training complete';
  panel.innerHTML='<h2>TRAINING COMPLETE</h2>'+
    '<p>Survive '+waveCount+' waves with hull left.</p>'+
    '<p><small>MERGE</small> &nbsp; 3 of the same ship become 1 stronger ship.</p>'+
    '<p><small>FLEET</small> &nbsp; 6 ships fight. The front row takes fire first.</p>'+
    '<p><small>SHOP</small> &nbsp; Spend credits on ships, gear, repairs and spins.</p>';
  const exit=document.createElement('button');
  exit.textContent=returning?'Resume run':'Start my run';
  const extra=document.createElement('button');
  extra.textContent='Escort drill';extra.onclick=startPractice;
  exit.onclick=leaveLesson;panel.append(exit,' ',extra);panel.showModal();exit.focus();
}
