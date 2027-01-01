const menu=document.getElementById('pause');
const menuButton=button('Pause game',0,0,240,61,()=>pauseGame());
const saves=params.has('seed')?null:runStore({
  getItem:k=>localStorage.getItem(k),
  setItem:(k,v)=>localStorage.setItem(k,v),
  removeItem:k=>localStorage.removeItem(k)
});
let launchState=null,started=false;
function checkpoint(){
  menuButton.disabled=phase==='choice'||phase==='end'&&!saves;
  if(!saves)return;
  if(phase==='end'){saves.write(null);started=false;return}
  if(!started)return;
  const stage=phase==='choice'?(b?.done?'equipment':'ready'):phase==='spin'?'pick':phase;
  if(stage==='battle'&&!b.tick)launchState=structuredClone(run);
  const state=['battle','report','equipment'].includes(stage)?launchState:run;
  if(!state)return;
  saves.write({phase:stage,run:state,row,preferred,speed,news,dock:docked?.note});
}
function boot(){
  let motion=null;
  try{motion=localStorage.getItem('flare-tug.motion')}catch{}
  setMotion(motion?motion==='less':reduced);
  if(!saves)return resumeGame();
  recallLessons();openTitle();
}
function resumeGame(){
  const data=saves?.load();
  if(!data){
    if(!saves)return update();
    return schooled?newRun():firstRun();
  }
  started=true;
  ({run,row,preferred,speed,news,phase}=data);
  if(data.dock!==undefined)return dock(data.dock);
  // Older saves stop at the upgrade choice before a launch
  if(phase==='launch')phase='ready';
  if(['battle','report','equipment'].includes(phase)){
    launchState=structuredClone(run);
    b=battle(run);
    if(phase==='battle')return update();
    // Replay into a new run object so credits and repairs apply exactly once.
    while(!b.done&&b.tick<1100)tick(run,b);
    if(phase==='equipment')return between();
  }
  update();
}
function pauseGame(){
  if(menuButton.disabled||panel.open||mixer.open||menu.open||home.open)return;
  if(phase==='end')return openTitle();
  menu.querySelector('#summary').textContent=(run.challenge===null?'':law(run).name+' · '+law(run).rule+'\n')+(run.lesson?'Tutorial':captains[run.captain].name+' · Danger '+run.danger+' of 5')+
    ' · Wave '+run.wave+' / '+(run.lesson?lessonWaves:waveCount)+(routeOf(run)==null?'':' · '+routes[routeOf(run)][0]);
  menu.querySelector('#saveStatus').textContent=!saves?'Seeded practice. This run is not saved.':/^(Autosave on|Saved)/.test(saves.status)?'Your progress is saved after every step.':saves.status;
  menu.querySelector('#restart').textContent='New run';
  menu.querySelector('#captain').hidden=!fresh();
  menu.querySelector('#leave').hidden=!saves;
  menu.querySelector('#learn').hidden=!run.lesson;
  menu.querySelector('#restart').hidden=!!run.lesson;
  menu.classList.toggle('learning',!!run.lesson);
  sound.hush();root.classList.add('parked');menu.showModal();
  menu.querySelector('#resume').focus();
}
menu.querySelector('#resume').onclick=()=>menu.close();
menu.onclose=()=>{previous=performance.now();if(phase==='battle'&&b.tick===0&&!home.open)sound.launch()};
for(const [id,open] of [['#captain',pickCaptain],['#learn',skipLessons]])
  menu.querySelector(id).onclick=()=>{menu.close();open()};
menu.querySelector('#tune').onclick=openSettings;
menu.querySelector('#leave').onclick=()=>{menu.close();openTitle()};
menu.querySelector('#restart').onclick=e=>{
  if(e.target.textContent==='New run'){
    e.target.textContent='Discard run?';
    menu.querySelector('#resume').focus();return;
  }
  saves?.write(null);started=false;menu.close();
  newRun();
};
