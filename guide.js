// The tutorial is a run of 3 waves with fixed rolls. Every step names one move and refuses all others.
const guideKey='flare-tug.flight-school.v3';
// A refused move changes the message for this long.
const refusal=1800;
let schooled=false,aimed=null,refusedAt=NEVER;
const tutor=button('Skip tutorial',8,68,160,56,skipLessons);
function recallLessons(){
  try{schooled=!!localStorage.getItem(guideKey)}catch{}
}
function finishLessons(){
  schooled=true;
  if(saves)try{localStorage.setItem(guideKey,'done')}catch{}
}
function firstRun(){
  assign(start(lessonSeed));
  // Counts the steps that the state of the run cannot tell: 1 and 2 are the opening cards, 4 is a combined ship, 5 a sent escort.
  run.lesson=1;
  speed=1;ready();
}
function skipLessons(){
  finishLessons();
  if(panel.open)panel.close();
  docked=null;
  newRun();
}
const TUG=[0,214,232,184],HULL=[1240,6,420,52],THREAT=[8,392,232,88];
// A step has a text and the controls that it accepts. The red button makes the marked pick too, without a mark of its own. A free step gives advice and accepts everything.
function guideStep(){
  if(!run.lesson)return null;
  const {wave,draws,spins,rerolls,lesson,fleet}=run,step=(words,aims,more)=>({words,aims,...more});
  if(phase==='choice'){
    return upgradable()?step('Your 3 ships merged. Choose an upgrade.','.option'):
      step('Every 2nd wave gives a reward. Take 1.','.option');
  }
  if(docked){
    // The browser reports a closed dialog a moment later.
    if(!panel.open)return null;
    if(wave===3)return step('Buy what you like, then go to the next wave.','button',{free:true});
    return run.stock.length?step('Your 3 Bombers merge. Go to the next wave.','[data-close]'):
      step('You have '+run.credits+' CR. Hire 1 more Bomber.','.option:first-of-type');
  }
  if(phase==='report')return wave===1?step('You won. A win pays credits (CR).',action):null;
  if(phase==='battle')return step(['','Your ships shoot on their own.','Ships 1–3 take the hits.','Now beat the boss.'][wave],null);
  if(phase==='ready'){
    if(wave===1){
      if(lesson===1)return step('This is YOUR TUG. Enemies attack in waves. Keep it alive.',action,{next:true,show:[TUG]});
      if(lesson===2)return step('Each enemy that reaches your tug costs HULL. At 0 you lose.',action,{next:true,show:[TUG,HULL]});
      return spins?step(draws?'You have 1 more spin.':'SPIN to get ships.',action):step('No spins left. FIGHT.',action);
    }
    if(wave===2){
      if(spins)return step(draws?'You have 1 more spin.':'Every wave gives you 2 new spins.',action);
      if(lesson<4&&fleet.length>berths){
        if(!panel.open)return step('6 ships fight. The others wait in RESERVE. Open FLEET.',manifest);
        const {source,target}=roster;
        return source===null?step('Pick a ship in RESERVE.','.reserves [data-slot]'):
          target===null?step('Now pick a ship that fights.','.slots:not(.reserves) [data-slot]'):
          step('COMBINE them. You lose one, and the other gets stronger.','#combine');
      }
      return panel.open?step('One ship is stronger now. Return to the fight.','[data-close]'):step('FIGHT.',action);
    }
    if(leaving)return step('This ship leaves. CONFIRM.',guard);
    if(!run.escorts.length&&lesson<5&&spins)return step('A STALKER. Your guns can’t hit it. Send 1 ship. You lose it, but it stops the stalker.',guard,{show:[THREAT]});
    return draws||panel.open?null:step('Your escort stops it. Now SPIN and beat the BOSS.',action,{free:true});
  }
  if(phase!=='pick'||wave===3)return null;
  if(wave===1&&draws===1)return preferred===null?step('Pick the BOMBERS. You get all ships of 1 kind.',[picks[0],picks[1]],{also:[action]}):
    step('TAKE both. The other 2 are lost.',action);
  if(wave===1)return preferred===null?step('Pick the FIGHTER. You have 2 already.',picks[1],{also:[action]}):
    step('TAKE it. 3 Fighters merge into a stronger ship.',action);
  if(draws===1&&!rerolls)return preferred===null?step('Pick the FRIGATES. They are hard to destroy.',[picks[0],picks[2]],{also:[action]}):
    step('RESPIN the others. The ships that you picked stay.',again);
  if(draws===1)return step('You have 3 of a kind. That adds a free CARRIER.',action);
  return preferred===null?step('Pick the ENGINEERS. They repair your HULL.',[picks[0],picks[2]],{also:[action]}):step('TAKE them.',action);
}
// The controls of a step: buttons of the cockpit, or a selector inside the open dialog
const aimsOf=step=>typeof step.aims==='string'?[...panel.querySelectorAll(step.aims)].filter(el=>el.id!=='skip'):[step.aims||[]].flat();
// The step that refuses other moves right now
function lessonLock(){
  if(menu.open||mixer.open||home.open)return null;
  const step=guideStep();
  return step?.aims&&!step.free&&!joining()&&!arriving()?step:null;
}
function refuse(){
  refusedAt=performance.now();sound.deny();
  if(!panel.open)return;
  panel.classList.remove('refuse');void panel.offsetWidth;panel.classList.add('refuse');
  setTimeout(()=>{if(performance.now()-refusedAt>=refusal)panel.classList.remove('refuse')},refusal+20);
}
main.addEventListener('pointerdown',e=>{
  if(!lessonLock()||e.target.closest('button:enabled'))return;
  refuse();
},true);
// The dialog shows the step above its own text.
function guidePanel(){
  const step=guideStep();
  panel.querySelector('.guide')?.remove();
  if(!step||!panel.open)return;
  const line=document.createElement('p'),words=document.createElement('span'),skip=document.createElement('button');
  line.className='guide';words.textContent=step.words;
  skip.id='skip';skip.textContent='SKIP [T]';skip.onclick=skipLessons;
  line.append(words,skip);panel.prepend(line);
  if(step.free)return;
  const aims=aimsOf(step);
  for(const el of panel.querySelectorAll('button'))if(el!==skip){
    if(aims.includes(el))el.classList.add('target');else el.disabled=true;
  }
  panel.querySelector('button.target:enabled')?.focus();
}
// Dialogs that change nothing leave the next step to the cockpit.
panel.addEventListener('close',()=>{if(run.lesson&&!docked&&phase==='ready'&&!panel.open)update()});
function guideControls(){
  const all=[action,radar,manifest,reserve,shop,scan,guard,recall,again,...tows,...picks];
  for(const el of all)el.classList.remove('target');
  tutor.disabled=tutor.hidden=!run.lesson||graduated();
  const step=guideStep();
  if(!step?.aims||typeof step.aims==='string')return;
  const aims=aimsOf(step);
  if(!step.free)for(const el of all)if(!aims.includes(el)&&!step.also?.includes(el))el.disabled=true;
  for(const el of aims)el.classList.add('target');
  // The pad follows to the control of the next step.
  if(aims[0]!==aimed){aimed=aims[0];padPhase=''}
  output.textContent=step.words+' '+output.textContent;
}
// Everything except the controls of the current step fades to a darker shade.
const dimmest=.6;
let dim=0,dimAt=0,lit=[];
function spotlight(now,areas){
  const goal=areas.length?dimmest:0,step=reduced?1:(now-dimAt)/200;
  dimAt=now;
  dim=goal>dim?Math.min(goal,dim+step):Math.max(goal,dim-step);
  if(areas.length)lit=areas;
  if(!dim)return;
  c.save();c.globalAlpha=dim;c.fillStyle='#050419';
  c.beginPath();c.rect(0,0,1672,941);
  for(const area of lit)c.roundRect(...area,15);
  c.fill('evenodd');c.restore();
}
function guidePaint(now){
  const step=guideStep();
  const waiting=!step||joining()||arriving()||panel.open||phase==='choice'||phase==='report'&&resultShown()<1;
  // The roll stays bright while the player decides what to do with it.
  spotlight(now,waiting||!step.aims||step.free?[]:[...new Set([...aimsOf(step),...step.also||[],...phase==='pick'?picks:[]].map(el=>el.area)),...step.show||[],
    ...phase==='pick'&&offer?[offerArea()]:[],...phase==='report'?[[680,245,760,154]]:[]]);
  if(!tutor.hidden){box(8,68,160,56,p.amber);box(11,71,154,50,p.shade);text('SKIP [T]',88,104,25,p.amber)}
  if(waiting)return;
  // A refused move shakes the message and turns its frame red.
  const since=now-refusedAt,no=since<420,dx=no&&!reduced?Math.round(Math.sin(since/17)*11*(1-since/420)):0,frame=no?p.danger:'#ff99dc';
  // The message stands above the reels. A battle needs that space, so it moves to the top.
  if(phase==='battle'){
    metal(216,66,466,60,frame);
    return fit(step.words,449,104,25,420,p.paper);
  }
  c.save();c.translate(dx,0);
  if(no){for(const el of aimsOf(step)){const [x,y,w,h]=el.area;c.strokeStyle=p.amber;c.lineWidth=7;c.beginPath();c.roundRect(x+3,y+3,w-6,h-6,15);c.stroke()}}
  const words=(since<refusal?step.next?'Press NEXT. ':'Not yet. ':'')+step.words,tall=34+34*linesOf(words,25,468).length;
  metal(640,536-tall,510,tall+36,frame);
  wrap(words,895,592-tall,25,468,p.paper);
  c.restore();
}
// The last battle of the tutorial opens the way to a full run.
const graduated=()=>!!run.lesson&&phase==='end';
function graduate(){
  panel.ariaLabel='Tutorial done';panel.className='graduate';
  panel.innerHTML='<h2>TUTORIAL DONE</h2><p>A full run has '+waveCount+' waves. Every new enemy comes with a card that says what stops it.</p>'+
    '<footer><button id="play">Play</button><button id="home">Main menu</button></footer>';
  panel.querySelector('#play').onclick=()=>{panel.close();newRun()};
  panel.querySelector('#home').onclick=()=>{panel.close();started=false;assign(start(seedOf(),...(career?career.last:[])));ready();openTitle()};
  panel.showModal();panel.querySelector('#play').focus();
}
