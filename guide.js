// The tutorial plays one whole wave with the same spins, promotions and combat as an ordinary run.
const guideKey='flare-tug.flight-school.v2';
let suspended=null,drill=null,toured=false;
const tutor=button('Skip tutorial',970,66,160,56,leaveLesson);
function firstVisit(){
  try{return localStorage.getItem(guideKey)!=='seen'}catch{return true}
}
const canLearn=()=>['ready','pick','report','end'].includes(phase);
function beginLesson(escort=false){
  if(suspended||panel.open||!canLearn())return;
  suspended={run,row,held,preferred,turn,phase,b,used,news,speed};
  if(escort)return startPractice();
  turn=toured=false;run=start(lessonSeed);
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
// The first spin teaches HOLD and RESPIN. The second one teaches the choice of a kind, so it has neither.
const lastPick=()=>!!suspended&&!drill&&phase==='pick'&&!run.spins;
const choosing=()=>lastPick()&&preferred===null;
let aimed=null;
function lessonStep(){
  if(drill){
    if(phase==='pick')return [action,turn?'2 escorts stop 2 hits. Undo with G.':'Take all 4 ships, or send 2 as escorts with G.'];
    if(phase==='battle')return [null,run.escort==null?'1 hit sinks the tug.':'Each escort stops 1 hit.'];
    return [null,'Compare both orders on the same roll.'];
  }
  if(run.wave>1)return [shop,'Wave 2. Spend credits in the SHOP before you spin.'];
  if(phase==='ready'){
    if(run.spins===2)return [action,'Each wave starts with 2 spins. Press SPIN.'];
    if(run.spins)return [action,'3 Fighters merged into 1 Interceptor. SPIN again.'];
    if(!toured&&run.fleet.length>berths)return [manifest,'6 ships fight. The rest wait in RESERVE. Open FLEET.'];
    return [action,'No spins left. Press FIGHT.'];
  }
  if(choosing())return [picks,'You can skip HOLD. Click the ship you want.'];
  if(lastPick())return [action,'TAKE the '+groupName(selection()).replace(/^1 /,'')+'. The other ships are lost.'];
  if(phase==='pick'){
    if(run.rerolls)return [action,'TAKE adds 1 kind of ship. 3 matching add a Carrier.'];
    const loose=row.findIndex((type,i)=>type===0&&!held[i]);
    if(loose<0)return [action,'Once per spin, RESPIN turns the other 2 reels.'];
    return [locks[loose],held.some(Boolean)?'HOLD this Fighter too.':'HOLD keeps a ship in place. HOLD this Fighter.'];
  }
  if(phase==='battle')return [null,b.tick<45?'Ships fight on their own. The front row takes the hits.':'Enemies that reach your tug cost HULL.'];
  if(phase==='report')return [action,'Every win pays credits. Press NEXT.'];
  return [null,''];
}
// The fleet and shop screens are steps of the tutorial. Closing one leads to the next step.
const touring=()=>!!suspended&&!drill&&['Fleet','Shop'].includes(panel.ariaLabel);
panel.addEventListener('close',()=>{
  if(!suspended||drill||panel.open)return;
  if(panel.ariaLabel==='Fleet'){toured=true;update()}
  if(panel.ariaLabel==='Shop')lessonSummary();
  else if(panel.ariaLabel==='Training complete')leaveLesson();
});
function guideControls(){
  tutor.disabled=tutor.hidden=!suspended;
  fast.disabled=false;
  for(const el of [action,manifest,shop,...locks,...picks])el.classList.remove('target');
  if(!suspended)return;
  const [target,message]=lessonStep();
  const aims=[target||[]].flat(),free=lastPick()?picks:[];
  for(const el of [action,radar,manifest,shop,fast,...locks,...picks])if(!free.includes(el))el.disabled=!aims.includes(el);
  if(drill&&phase==='pick')guard.disabled=false;
  for(const el of aims)el.classList.add('target');
  // The pad follows to the control of the next step.
  if(aims[0]!==aimed){aimed=aims[0];padPhase=''}
  output.textContent=message;
}
// Everything except the controls of the current step fades to a darker shade.
const dimmest=.6;
let dim=0,dimAt=0,lit=[];
function spotlight(now,controls){
  const goal=controls.length?dimmest:0,step=reduced?1:(now-dimAt)/200;
  dimAt=now;
  dim=goal>dim?Math.min(goal,dim+step):Math.max(goal,dim-step);
  if(controls.length)lit=controls;
  if(!dim)return;
  c.save();c.globalAlpha=dim;c.fillStyle='#050419';
  c.beginPath();c.rect(0,0,1672,941);
  for(const el of lit)c.roundRect(...el.area,15);
  c.fill('evenodd');c.restore();
}
function guidePaint(now){
  if(!suspended){dim=0;return}
  const [target,message]=lessonStep();
  const waiting=joining()||arriving()||phase==='choice'||phase==='report'&&resultShown()<1;
  // The reels stay bright while the player decides what to do with the roll.
  const bright=[target,drill?guard:[],phase==='pick'?picks:[]].flat();
  spotlight(now,!target||waiting||panel.open?[]:[...new Set(bright)]);
  box(970,66,160,56,p.amber);box(973,69,154,50,p.shade);text('SKIP [T]',1050,102,25,p.amber);
  if(!message||waiting)return;
  // The message stands above the reels. A battle needs that space, so it moves to the top.
  if(phase==='battle'){
    box(250,64,710,46,'#090d24f0');box(250,106,710,4,'#ff99dc');
    return fit(message,605,95,25,690,p.paper);
  }
  box(684,456,446,100,'#090d24f0');box(684,552,446,4,'#ff99dc');
  wrap(message,907,message.length>28?495:512,25,428,p.paper);
}
function lessonSummary(){
  const returning=suspended.run.draws||suspended.run.wave>1||suspended.run.stock.length;
  panel.ariaLabel='Training complete';
  panel.innerHTML='<h2>THAT WAS 1 WAVE</h2>'+
    '<p><small>1 GET SHIPS</small> &nbsp; 2 spins. Each has 1 optional RESPIN, then TAKE 1 kind.</p>'+
    '<p><small>2 FIGHT</small> &nbsp; FIGHT NOW trades a spin for 2 credits.</p>'+
    '<p><small>3 REWARD</small> &nbsp; Credits. Some waves add a ship, gear or a route.</p>'+
    '<p>Survive '+waveCount+' waves. The run ends at 0 hull.</p>';
  const exit=document.createElement('button');
  exit.textContent=returning?'Resume run':'Start my run';
  const extra=document.createElement('button');
  extra.textContent='Escort drill';extra.onclick=startPractice;
  exit.onclick=leaveLesson;panel.append(exit,' ',extra);panel.showModal();exit.focus();
}
