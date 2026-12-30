const menu=document.getElementById('pause');
const menuButton=button('Pause game',0,0,240,61,()=>pauseGame());
const saves=params.has('seed')?null:runStore({
  getItem:k=>localStorage.getItem(k),
  setItem:(k,v)=>localStorage.setItem(k,v),
  removeItem:k=>localStorage.removeItem(k)
});
let launchState=null,started=false;
function checkpoint(){
  menuButton.disabled=!!suspended||phase==='choice'||phase==='end';
  if(!saves||suspended)return;
  if(phase==='end'){saves.write(null);started=false;return}
  if(!started)return;
  const stage=phase==='choice'?(b?.done?'equipment':'ready'):phase==='spin'?'pick':phase;
  if(stage==='battle'&&!b.tick)launchState=structuredClone(run);
  const state=['battle','report','equipment'].includes(stage)?launchState:run;
  if(!state)return;
  saves.write({phase:stage,run:state,row,held:row.map((_,i)=>phase!=='spin'&&!!held[i]),preferred,turn,speed,news});
}
function resumeGame(){
  const data=saves?.load();
  if(!data){
    if(!saves)return update();
    return firstVisit()?beginLesson():newRun();
  }
  started=true;
  ({run,row,held,preferred,turn,speed,news,phase}=data);
  used=left()===0;
  // Older saves stop at the upgrade choice before a launch
  if(phase==='launch')phase='ready';
  if(['battle','report','equipment'].includes(phase)){
    launchState=structuredClone(run);
    b=battle(run);
    if(phase==='battle'){
      update();pauseGame('BATTLE READY');return;
    }
    // Replay into a new run object so credits and repairs apply exactly once.
    while(!b.done&&b.tick<1100)tick(run,b);
    if(phase==='equipment')return between();
  }
  update();
  pauseGame('RUN SAVED');
}
function pauseGame(heading='PAUSED'){
  if(menuButton.disabled||panel.open||mixer.open||menu.open)return;
  menu.querySelector('h2').textContent=heading;
  menu.querySelector('#summary').textContent=(run.challenge===null?'':law(run).name+' · '+law(run).rule+'\n')+captains[run.captain].name+' · Danger '+run.danger+' · Seed '+run.seed+
    '\nWave '+run.wave+' / '+waveCount+(routeOf(run)==null?'':' · '+routes[routeOf(run)][0])+' · Hull '+run.hull+'/12 · '+run.credits+' CR'+(lastWave&&run.wave>1&&!suspended?'\n'+lastWave:'');
  menu.querySelector('#saveStatus').textContent=saves?saves.status:'Seeded practice. Autosave off.';
  menu.querySelector('#restart').textContent='New run';
  menu.querySelector('#captain').hidden=!fresh();
  for(const id of ['#learn','#drill'])menu.querySelector(id).disabled=!canLearn();
  menu.querySelector('#resume').textContent=heading==='BATTLE READY'?'Replay battle':'Resume run';
  sound.hush();menu.showModal();
  menu.querySelector('#resume').focus();
}
menu.querySelector('#resume').onclick=()=>menu.close();
menu.onclose=()=>{previous=performance.now();if(phase==='battle'&&b.tick===0)sound.launch()};
for(const [id,open] of [['#captain',pickCaptain],['#learn',()=>beginLesson()],['#drill',()=>beginLesson(true)]])
  menu.querySelector(id).onclick=()=>{menu.close();open()};
menu.querySelector('#restart').onclick=e=>{
  if(e.target.textContent==='New run'){
    e.target.textContent='Discard run and restart';
    menu.querySelector('#resume').focus();return;
  }
  saves?.write(null);started=false;menu.close();
  newRun();
};
