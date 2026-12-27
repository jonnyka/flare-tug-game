const art=new Image(), canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const main=document.querySelector('main'), output=document.querySelector('output');
const p=look.palette, centers=[575,793,1009,1221];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const seedOf=()=>crypto.getRandomValues(new Uint32Array(1))[0]%100000;
const params=new URLSearchParams(location.search);
let run=start(params.has('seed')?Number(params.get('seed'))>>>0:seedOf());
let preferred=0,turn=false;
const panel=document.querySelector('dialog');
const left=()=>1+Number(run.perks.includes(3))-run.rerolls;
function choose(title,items,apply,scene){
  phase='choice';update();
  panel.replaceChildren();
  panel.ariaLabel=title;
  const heading=document.createElement('h2');
  heading.textContent=title;panel.append(heading);
  if(scene)panel.append(scene);
  for(const [name,desc,id,locked,hull] of items){
    const button=document.createElement('button');
    button.className='option';button.ariaLabel=name;button.disabled=!!locked;
    button.textContent=name;
    const sub=document.createElement('small');
    for(const line of desc.split('\n')){
      const span=document.createElement('span');span.textContent=line;sub.append(span);
    }
    if(items.some(item=>item[4]!==undefined)){
      const icon=document.createElement(hull===undefined?'i':'img');
      if(hull!==undefined){icon.src=hullTexture(hull).toDataURL();icon.alt=''}
      button.classList.add('hulls');button.prepend(icon);
    }
    button.append(sub);button.ariaDescription=desc.replace('\n','. ');
    button.onclick=()=>{panel.close();apply(id)};
    panel.append(button);
  }
  if(suspended){
    const skip=document.createElement('button');skip.textContent='Skip tutorial';skip.onclick=leaveLesson;panel.append(skip);
  }
  panel.showModal();
}
panel.oncancel=e=>{if(phase==='choice')e.preventDefault()};
function deploy(){
  const next=run.fleet.slice(0,berths).find(s=>s.rank>1&&upgrade(run,s)===undefined);
  if(next){
    const id=next.type;
    return choose('PROMOTE   /   '+title(next).toUpperCase(),paths[id].map((pair,i)=>[...pair,i]),i=>{
      run.branches[id]=i;deploy();
    });
  }
  sound.launch();b=battle(run);struck=blocked=null;phase='battle';elapsed=0;launchAt=clock;endedAt=NEVER;update();
}
function between(){
  if(run.wave%2===0&&options(run).length){
    return choose('WAVE '+run.wave+' CLEAR   /   PICK EQUIPMENT',options(run).map(id=>[...gear(run,id),id]),id=>{
      run.perks.push(id);chart();
    });
  }
  chart();
}
function chart(){
  if(draftOpen(run))return pickDesign();
  const met=eventAt(run);
  if(met!==null)return meet(met);
  const ids=routeChoices(run);
  if(!ids.length){nextWave(run);return arrive()}
  sound.speak('fork');
  choose('CHOOSE A ROUTE   /   WAVES '+(run.wave+1)+'–'+(run.wave+3),ids.map(id=>[routes[id][0],routes[id][1]+'\n'+routes[id][2],id]),id=>{
    pickRoute(run,id);nextWave(run);arrive();
    news=routes[id][0]+'   /   '+routes[id][2];update();
  });
}
function pickDesign(){
  const leaves=id=>types[retired(run,id)]+'s leave the reels';
  choose('ADD A DESIGN   /   WAVES 2–'+waveCount,[
    ...designs.map(id=>[types[id],leaves(id)+'\n'+jobs[id],id,false,id]),
    ['Standard reels','No change',null]
  ],id=>{
    const changed=draft(run,id);
    nextWave(run);arrive();
    if(changed){news=types[id]+'s join the reels   /   '+types[retired(run,id)]+'s leave';update()}
  });
}
function ready(){
  sound.reset();sound.forecast(run);still();
  phase='ready';b=null;struck=blocked=null;held=[];news=award='';update();
}
const shop=button('Shop',740,0,265,60,openShop);
function openShop(){
  if(phase!=='ready')return;
  panel.ariaLabel='Shop';
  function refresh(){
    panel.innerHTML='<h2>SHOP   /   '+run.credits+' CR   ·   '+run.spins+' SPINS</h2>';
    const dock=dockPreview(run);
    if(dock){
      const next=document.createElement('small');
      next.textContent='Next shop · '+dock.name+' '+dock.cost+' CR'+(dock.short?' · Short '+(dock.least<dock.short?dock.least+'–':'')+dock.short:'');
      panel.append(next);
    }
    offers(run).forEach(({name,cost,desc,available},i)=>{
      const el=document.createElement('button');
      el.className='option';el.disabled=!available;el.ariaLabel=name;el.ariaDescription=cost+' credits. '+desc;
      el.textContent=name+'   '+cost+' CR';
      const detail=document.createElement('small');detail.textContent=desc;el.append(detail);
      el.onclick=()=>{if(buy(run,i)){news=name+'   /   '+cost+' CR spent';refresh();update();panel.querySelector('button:enabled').focus()}};
      panel.append(el);
    });
    const close=document.createElement('button');close.textContent='Return';close.onclick=()=>panel.close();panel.append(close);
  }
  refresh();
  panel.showModal();
}
const manifest=button('Fleet manifest',470,0,257,60,manage);
function manage(){
  if(!['ready','pick'].includes(phase))return;
  panel.ariaLabel='Fleet';
  let source=null,target=null,reservePage=0;
  function refresh(){
    const ships=run.fleet;
    const points=cohesion(run);
    const {pod,order}=battle(run);
    const chosen=ships[source],other=ships[target];
    const slots=(from,to)=>ships.slice(from,to).map((ship,n)=>{
      const i=n+from;
      return '<button data-slot="'+i+'" aria-pressed="'+(source===i||target===i)+'">'+
        '<span>'+(i+1)+' '+title(ship)+'</span><small>'+factions[allegiance[ship.type]][0]+
        ' · '+armor(ship)+' armor</small></button>';
    }).join('');
    const description=other?'':chosen?(upgrade(run,chosen)===undefined?jobs[chosen.type]:paths[chosen.type][upgrade(run,chosen)][1]):'Pick two ships.';
    const pages=Math.ceil((ships.length-6)/3);
    reservePage=Math.min(reservePage,Math.max(0,pages-1));
    const from=6+3*reservePage;
    const special=threatInfo(afterPod(run,ships,pod));
    const hint=order?order.name+' · '+orderInfo(order,ships,pod)[2].replace('Fleet [M] · ',''):special?special.title+' · '+special.hint.replace(' [M]',''):'';
    panel.innerHTML='<header><h2>FLEET · '+Math.min(ships.length,6)+'/6</h2>'+
      '<small>'+hint+'</small>'+
      '<button id="info" aria-expanded="false">Details</button><button id="leave">Return</button></header>'+
      '<div id="roster">'+
      (pod?'<div class="line"><small>'+podInfo(pod,ships)+'</small>'+
      (pod.engineer>=0&&pod.screen<0?'<button id="rescue" aria-pressed="'+run.rescue+'">'+(run.rescue?'Rescue on':'Rescue off')+'</button>':'')+'</div>':'')+
      '<div class="slots"><b>FRONT</b>'+slots(0,3)+'</div>'+
      '<div class="slots"><b>REAR</b>'+slots(3,6)+'</div>'+
      (pages>0?'<div class="slots reserves"><b>RESERVE'+
        (pages>1?'<button id="more" aria-label="Next reserves, page '+(reservePage+1)+' of '+pages+'">'+(reservePage+1)+'/'+pages+' ›</button>':'')+
        '</b>'+slots(from,from+3)+'</div>':'')+
      '<footer><small>'+(other?'Lose #'+(source+1)+' '+title(chosen)+' → #'+(target+1)+' +'+gain(chosen)+' XP':
        (chosen?.xp?'+'+chosen.xp+' XP · ':'')+description)+'</small>'+
      (other?'<button id="feed" title="Damage multiplier +0.55 per XP before bonuses">Absorb</button>':'')+
      '<button id="swap" '+(!other?'disabled':'')+'>Swap</button></footer></div>'+
      '<section id="bonuses" hidden><p>Front takes fire first. Ships return next wave.</p>'+
      (order?'<p>'+orderLabel(order)+' · '+orderInfo(order,ships)[1]+'</p>':'')+
      factions.map(([name,,...effects],i)=>effects.map((effect,j)=>'<small class="'+(points[i]>=needed(run,j+1)?'active':'')+'">'+name+' '+points[i]+'/'+needed(run,j+1)+' · '+(j?'':members(run,i)+' · ')+effect+'</small>').join('')).join('')+
      '<br>'+run.perks.map(i=>'<small>'+gear(run,i).join(' · ')+'</small>').join('')+'</section>';
    const info=panel.querySelector('#info'),roster=panel.querySelector('#roster');
    info.onclick=()=>{
      roster.hidden=!roster.hidden;
      panel.querySelector('#bonuses').hidden=!roster.hidden;
      info.setAttribute('aria-expanded',String(roster.hidden));
      info.textContent=roster.hidden?'Ships':'Details';
    };
    if(pages>1)panel.querySelector('#more').onclick=()=>{
      reservePage=(reservePage+1)%pages;
      refresh();panel.querySelector('#more').focus();
    };
    const rescue=panel.querySelector('#rescue');
    if(rescue)rescue.onclick=()=>{run.rescue=!run.rescue;refresh();update();panel.querySelector('#rescue')?.focus()};
    panel.querySelector('#leave').onclick=()=>panel.close();
    panel.querySelectorAll('[data-slot]').forEach(el=>{
      const s=ships[+el.dataset.slot];
      const icon=document.createElement('img');
      icon.src=hullTexture(s.type,s.rank>1).toDataURL();icon.alt='';
      el.prepend(icon);
      if(s.xp){
        el.title='+'+s.xp+' XP';
        el.ariaDescription=el.title;
      }
      el.onclick=()=>{
      const i=+el.dataset.slot;
      if(source===i){source=null;target=null}
      else if(source===null)source=i;
      else target=i;
      refresh();panel.querySelector('[data-slot="'+i+'"]').focus();
      };
    });
    function apply(fn){
      if(fn(run,source,target)){
        source=null;target=null;news='Fleet updated';refresh();update();panel.querySelector('[data-slot]').focus();
      }
    }
    panel.querySelector('#swap').onclick=()=>apply(swapShips);
    if(other)panel.querySelector('#feed').onclick=()=>apply(absorb);
  }
  refresh();
  panel.showModal();
}
let row=[0,1,2,4], held=[], phase='ready',used=false,spun=0, b=null, speed=1, elapsed=0, previous=0, news='', struck=null, blocked=null;
const colors=[p.ice,p.amber,p.purple,p.mint,'#ff84df','#ff4965',,'#86a9ff','#c3f04f','#ffe14d'];
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function text(str,x,y,size,color=p.paper){
  c.font='bold '+size+'px monospace';c.textAlign='center';c.fillStyle=color;c.fillText(str,x,y);
}
const sky=document.createElement('canvas');
sky.width=836;sky.height=240;
function makeSky(){
  const g=sky.getContext('2d'),rand=random(321);
  g.fillStyle='#09072c';g.fillRect(0,0,836,240);
  for(let i=0;i<20000;i++){
    const x=rand()*836,y=120+95*Math.sin(x*.009)+42*(rand()+rand()+rand()-1.5);
    g.fillStyle=i%4?'#38177950':'#a642ec55';g.fillRect(x|0,y|0,2,2);
  }
  for(let j=0;j<800;j++){
    g.fillStyle=j%4?'#9186dc':'#ffe6ff';g.fillRect(rand()*836|0,rand()*240|0,1,1);
  }
  g.save();g.translate(612,66);g.rotate(-.27);
  for(let i=-83;i<=83;i++){
    const w=Math.sqrt(83*83-i*i);
    g.fillStyle=['#7b54dc','#7245c6','#b68aff','#865ada'][Math.floor(rand()*4)];
    g.fillRect(-w,i,2*w,1.3);
    g.fillStyle='#25165caa';g.fillRect(-w,i,w*.85+i*.42,1.2);
  }
  for(const radius of [108,114,118,128,134]){
    g.strokeStyle='#c599fd99';g.lineWidth=2;g.beginPath();g.ellipse(0,0,radius,15,0,-.8,Math.PI+.8);g.stroke();
  }
  g.restore();
}
function button(name,x,y,w,h,action){
  const el=document.createElement('button');el.ariaLabel=name;
  Object.assign(el.style,{left:x/16.72+'%',top:y/9.41+'%',width:w/16.72+'%',height:h/9.41+'%'});
  el.onclick=action;main.append(el);return el;
}
const picks=centers.map((x,i)=>button('Recruit '+(i+1),x-97,595,194,225,()=>{turn=false;preferred=i;update()}));
const locks=centers.map((x,i)=>button('Hold '+(i+1),x-97,832,194,99,()=>hold(i)));
const action=button('Spin',1395,625,231,205,advance);
const radar=button('Radar',100,595,300,285,aux);
const guard=button('Turn back',16,128,232,92,()=>{turn=!turn;sound.notes(turn?[440,294]:[294,440]);update()});
function canTurn(){
  return (!suspended||drill)&&phase==='pick'&&run.escort==null&&selection().count>=2;
}
// Single ships stay behind in a pairs challenge.
const alone=pick=>!turn&&!!law(run).pairs&&pick.count<2;
function groupName(pick,none=alone(pick)){
  if(none)return 'No pair';
  return pick.count+' '+types[pick.type]+(pick.count===1?'':'s');
}
const starName=()=>types[starOf(run)];
function guardText(){
  const pick=selection();
  const after=prize(row,row.indexOf(pick.type),true);
  if(pick.count===3)return groupName(after,false)+' · '+types[pick.type]+' + '+starName()+' escort · block 2 breaches';
  return groupName(after,false)+(after.bonus?' + '+starName():'')+' · block 1 breach';
}
const mixer=document.getElementById('mixer');
const speakerButton=button('Audio settings',1006,0,62,60,()=>{
  for(const slider of mixer.querySelectorAll('input'))slider.value=sound.levels[slider.name];
  mixer.showModal();
});
const muteButton=mixer.querySelector('#mute');
function showMute(){
  muteButton.textContent=sound.levels.muted?'Unmute [V]':'Mute [V]';
  muteButton.setAttribute('aria-pressed',String(sound.levels.muted));
}
function mute(){
  sound.set('muted',!sound.levels.muted);showMute();
}
showMute();
muteButton.onclick=mute;
mixer.querySelector('#closeMixer').onclick=()=>mixer.close();
mixer.addEventListener('input',e=>sound.set(e.target.name,+e.target.value));
function paintSpeaker(){
  const ink=sound.levels.muted?p.danger:p.ice;
  box(1017,26,9,13,ink);
  for(let i=0;i<5;i++)box(1026+2*i,25-i*2,2,15+4*i,ink);
  if(sound.levels.muted){
    for(let i=0;i<6;i++){
      box(1042+i*2,25+i*2,3,3,ink);
      box(1042+i*2,35-i*2,3,3,ink);
    }
  }else{
    for(const r of [9,16]){
      c.strokeStyle=ink;c.lineWidth=3;c.beginPath();c.arc(1038,32,r,-.85,.85);c.stroke();
    }
  }
}
const fast=button('Change speed',1070,4,130,54,()=>{speed=speed===1?2:1;checkpoint()});
function hold(i){
  if(phase!=='pick'||used)return;
  held[i]=!held[i];sound.notes([held[i]?740:370],.05,.11);update();
}
function selection(){
  const choices=row.map((v,i)=>prize(row,i));
  if(preferred!==null)return choices[preferred];
  return choices.sort((a,b)=>b.count-a.count)[0];
}
function update(){
  const picking=phase==='pick';
  picks.forEach((el,i)=>{el.disabled=!picking||row[i]===5;el.ariaLabel='Recruit '+(types[row[i]]||'Wild')+' '+(i+1)});
  locks.forEach((el,i)=>{
    el.disabled=!picking||used;el.ariaLabel='Hold '+(types[row[i]]||'Wild')+' '+(i+1);
    el.setAttribute('aria-pressed',String(!!held[i]));
  });
  guard.disabled=!canTurn();
  guard.setAttribute('aria-pressed',String(turn));
  guard.ariaLabel=turn?'Undo turn':'Turn back';
  shop.disabled=phase!=='ready';
  manifest.disabled=!['ready','pick'].includes(phase);
  action.disabled=['spin','battle','choice'].includes(phase);
  action.ariaLabel=({choice:'Choose',ready:run.spins?'Spin':'Launch',spin:'Rolling',pick:alone(selection())?'Skip':'Recruit',battle:'Fighting',report:'Next',end:'New run'})[phase];
  radar.disabled=!(phase==='ready'||phase==='end'||(picking&&!used&&held.filter(Boolean).length<4));
  radar.ariaLabel=phase==='ready'?'Launch fleet':phase==='end'?'Retry seed':'Respin';
  const lane=routeOf(run);
  output.textContent=(run.challenge===null?'':law(run).name+'. '+law(run).rule+'. ')+'Wave '+run.wave+(lane==null?'':', '+routes[lane][0])+'. Spins '+run.spins+'. Credits '+run.credits+'. Hull '+run.hull+'. '+news+' '+action.ariaLabel;
  if(picking){
    output.textContent+=' '+row.map((id,i)=>(i+1)+' '+(types[id]||'Wild')+(held[i]?' held':'')).join(', ')+'. Selected '+groupName(selection())+'.';
    if(turn)output.textContent+=' Escort selected. '+guardText()+'.';
  }
  if(canTurn()&&!turn)output.textContent+=' Turn back [G] '+guardText();
  const order=bossOrder(run);
  if(order&&['ready','pick'].includes(phase))output.textContent+=' '+orderLabel(order)+' '+orderInfo(order,run.fleet,battle(run).pod).slice(1,3).join('. ');
  const special=['ready','pick'].includes(phase)&&threatInfo(afterPod(run,run.fleet,battle(run).pod));
  if(special)output.textContent+=' '+special.title+'. '+special.hint+'.';
  if(['ready','pick'].includes(phase)&&stalkers(run))output.textContent+=' Stalkers: '+stalkers(run)+'. Only escorts stop them.';
  captainButton.disabled=captainButton.hidden=!fresh();
  if(award)output.textContent+=' '+award+'.';
  guideControls();checkpoint();
}
function spin(again=false){
  if(!again){held=[];b=null}
  const next=spinCost(run,again?row:[],held);
  if(!next)return;
  turn=false;preferred=null;
  used=left()===0;
  sound.roll(held,reduced);row=next;phase='spin';spun=performance.now();update();
}
function aux(){
  if(phase==='ready'){news='Defend the convoy';deploy()}
  else if(phase==='end'){run=start(run.seed,run.captain,run.danger,run.challenge);ready()}
  else if(!radar.disabled)spin(true);
}
function advance(){
  if(suspended&&phase==='report')return lessonSummary();
  // The first press after a battle shows the result at once.
  if(['report','end'].includes(phase)&&resultShown()<1){endedAt=NEVER;return}
  if(phase==='end')newRun();
  else if(phase==='ready')run.spins?spin():aux();
  else if(phase==='report')between();
  else if(phase==='pick'){
    const sent=turn;
    const reward=recruit(run,row,row.indexOf(selection().type),turn);
    turn=false;
    if(sent)sound.speak('escort');
    else sound.notes(reward.bonus?[294,370,440,587,880,1175]:[370,494]);
    news=(reward.bonus?'JACKPOT + '+starName().toUpperCase()+'   /   ':'')+(reward.count?'+':'')+groupName(reward,!reward.count)+
      (reward.upgrades.length?'   /   → '+reward.upgrades.join(', '):'');
    phase='ready';held=[];
    if(drill)return deploy();
    update();
  }
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='KeyV'){e.preventDefault();mute();return}
  if(mixer.open)return;
  if(menu.open){if(e.code==='KeyP')menu.close();return}
  if(!suspended&&!panel.open&&['KeyP','Escape'].includes(e.code)){
    e.preventDefault();menuButton.click();return;
  }
  if(suspended&&(e.code==='KeyT'||e.code==='Escape')){e.preventDefault();leaveLesson();return}
  if(panel.open){
    if(e.code==='Escape'&&phase!=='choice'){e.preventDefault();panel.close()}
    return;
  }
  if(phase==='pick'&&!suspended&&['ArrowLeft','ArrowRight'].includes(e.code)){
    e.preventDefault();
    let i=preferred??row.indexOf(selection().type);
    for(let n=0;n<4;n++){
      i=(i+(e.code==='ArrowRight'?1:3))%4;
      if(row[i]!==5&&row[i]!==selection().type){picks[i].click();break}
    }
    return;
  }
  if(e.code==='KeyT')tutor.click();
  if(e.code==='KeyE')practice.click();
  if(e.code==='KeyC'){e.preventDefault();captainButton.click()}
  if(e.code==='Space'){e.preventDefault();action.click()}
  if(e.code==='KeyR'&&phase!=='ready')radar.click();
  if(e.code==='KeyL'&&phase==='ready')radar.click();
  if(e.code==='KeyM')manifest.click();
  if(e.code==='KeyS')shop.click();
  if(e.code==='KeyG')guard.click();
  if(e.code==='KeyF')fast.click();
  if(/^[1-4]$/.test(e.key))locks[+e.key-1].click();
});

// Ghost silhouette without a health bar, because guns cannot hit it.
function drawStalker(e){
  const sprite=cloakTexture(5,reduced?0:Math.floor(performance.now()/140)%6);
  const w=sprite.width*5,h=sprite.height*5;
  c.save();
  c.translate(Math.round(e.x),Math.round(e.y));c.scale(-1,1);
  c.drawImage(sprite,-Math.floor(w/2),-Math.floor(h/2),w,h);
  c.restore();
}
function drawBoss(x,y,flash,wave){
  if(wave===9){
    for(const side of [-1,1]){
      box(x-55,y+side*35-5,116,10,p.purple);
      box(x-72,y+side*29-6,32,12,p.paper);
      box(x+41,y+side*30-7,44,14,p.danger);
      box(x+48,y+side*30-3,42,6,p.amber);
    }
  }else if(wave===6){
    for(const side of [-1,1]){
      box(x+41,y+side*25-7,44,14,p.purple);
      box(x+70,y+side*25-4,19,8,p.ice);
      box(x-68,y+side*31-3,131,6,p.ice);
    }
  }else{
    for(const side of [-1,1]){
      box(x-55,y+side*41-6,124,13,'#5d3150');
      box(x-64,y+side*41-5,106,5,p.amber);
      box(x+41,y+side*41-4,38,7,p.danger);
    }
  }
  ship(5,x,y,11,flash);
}
function drawEnemies(enemies){
    // The specialist goes on top
    for(const e of [...enemies].sort((a,b)=>(a.special!==undefined)-(b.special!==undefined)))if(e.hp>0){
      if(e.stalker){drawStalker(e);continue}
      const size=e.boss?11:e.swarm?4:5;
      if(e.boss)drawBoss(e.x,e.y,e.flash>0,run.wave);
      else ship(hullOf(e),e.x,e.y,size,e.flash>0);
      if(b&&b.tick<b.shieldUntil){
        c.strokeStyle=p.mint;c.lineWidth=4;
        c.beginPath();c.ellipse(e.x,e.y,size*9,size*6,0,0,Math.PI*2);c.stroke();
      }
      if(e.armored){
        box(e.x-size*7,e.y-23,9,46,p.ice);
        box(e.x-size*7+9,e.y-27,10,54,p.shade);
      }
      if(e.plates)drawGlass(e.x-size*8-14,e.y,e.plates);
      if(e.skiff){
        for(const y of [-20,14]){
          box(e.x-34,e.y+y,55,7,p.amber);
          box(e.x-38,e.y+y+1,19,4,p.paper);
        }
      }
      const bar=Math.max(72,e.y-size*5-8);
      box(e.x-34,bar,68,6,p.shade);
      box(e.x-34,bar,68*e.hp/e.max,6,p.danger);
    }
    drawSpecialist(enemies);
}
let crowded=false;
const turning=()=>turn?selection().count===3?2:1:0;
// Pods land before the stalkers, so a ship that a pod disables does not count.
const stalkerLoss=({units,pod})=>breachLoss(units.filter((s,i)=>!pod||pod.screen>=0||pod.rescue||i!==pod.victim),{stalker:true});
// Shows every stalker in the wave and whether an escort meets it.
function drawCover(){
  const cover=stalkerCover(run,b,turning());
  if(!cover.length||suspended&&!drill)return;
  const met=s=>s==='covered'||s==='stopped';
  const loss=stalkerLoss(b||battle(run));
  box(16,362,232,92,cover.every(met)?p.mint:p.danger);
  box(20,366,224,84,p.shade);
  text(cover.length===1?'STALKER':'STALKERS',132,391,21,p.paper);
  const sprite=cloakTexture(5,0),w=sprite.width*3,h=sprite.height*3;
  cover.forEach((state,i)=>{
    const x=132+(i-(cover.length-1)/2)*109;
    c.save();c.translate(x-21,422);c.scale(-1,1);
    if(state==='stopped'||state==='hit')c.globalAlpha=.45;
    c.drawImage(sprite,-Math.round(w/2),-Math.round(h/2),w,h);
    c.restore();
    if(met(state))glyph('check',x+35,422,p.mint);else text('−'+loss,x+35,431,26,p.danger);
  });
}
// One curved shield. Each segment is a plate that absorbs one hit.
function drawGlass(x,y,count){
  const step=60/count;
  for(let row=-30;row<30;row+=3){
    const curve=Math.round((row/30)**2*14/3)*3;
    box(x+curve-3,y+row,15,3,p.shade);
    if((row+30)%step<step-3)box(x+curve,y+row,9,3,'#dff8ff');
  }
}
// Whether the fleet has a frigate or can still get one
function frigates(){return run.design===null||retired(run,run.design)!==2||run.fleet.some(s=>s.type===2)}
function podInfo(pod,ships){
  const target=title(ships[pod.victim])+' #'+(pod.victim+1);
  if(pod.screen>=0)return title(ships[pod.screen])+' #'+(pod.screen+1)+' protects '+target+' for 2 armor.';
  if(pod.rescue)return 'Engineer restores '+target+' and skips its hull repair.';
  return target+' exposed.'+(frigates()?' Move it directly behind a frigate.':'')+(pod.engineer>=0?' Rescue uses 1 engineer’s hull repair.':'');
}
// Whether the order is countered, its effect, and the counter in long and short form
function orderInfo(order,ships,pod){
  if(order.name==='Aegis'){
    return [order.countered,'Enemies take half damage',order.countered?'1 spin ready · shield off':order.canBuy?'Save 1 spin to stop shield':'Shield active for 3s',
      order.countered?'Unused spin blocks shield':order.canBuy?'Buy 1 spin [S]':'Shield halves damage'];
  }
  const left=afterPod(run,ships,pod),marked=left[order.target],lost=marked&&!marked.armor&&'Pod takes slot '+(order.target+1)+' first';
  if(order.name==='Blackout'){
    const guild=marked&&grounded(marked),safe=!marked||guild&&!lost;
    if(safe){
      const block=marked&&types[marked.type]+' blocks jam';
      return [safe,'Rear guns jam for 5s',block||'Rear row empty',block||'Rear empty'];
    }
    const fix=jamBlocker(ships,pod),early='Pod takes slot 4 first';
    return [safe,'Rear guns jam for 5s',fix?'Fleet [M] · '+fix:early,fix?fix+' [M]':early];
  }
  if(order.name==='Ram'){
    // The boss fires once before it rams
    const {damage}=volley(left,[{hp:1,boss:true}],1),safe=marked.armor>damage;
    return [safe,'If #1 falls · +80% speed',safe?'Slot 1 holds':lost||'Fleet [M] · #1 needs '+(damage+1)+' armor',
      safe?'Slot 1 stops ram':lost||'Slot 1 needs '+(damage+1)+' armor [M]'];
  }
}
// The move that puts a Guild ship in slot 4 against the jam, or nothing when the pod would disable it there
function jamBlocker(ships,pod){
  const spots=ships.map((s,i)=>i).filter(i=>grounded(ships[i]));
  for(const at of spots.length?spots:[-1]){
    const trial=ships.map(s=>({...s,path:upgrade(run,s)})),mover=trial[at]||{type:3};
    if(at>=0)trial[at]=trial[3];
    trial[3]=mover;
    const next=pod&&boarding(run,trial.slice(0,berths),[{skiff:true}]);
    if(!next||next.victim!==3||next.screen>=0||next.rescue)return at<0?'Engineer → slot 4':'Swap slots '+(at+1)+' and 4';
  }
}
// What the specialist does to this fleet, and what stops it
function threatInfo(ships){
  const t=threat(run,ships);
  if(!t)return null;
  const slot=ships.indexOf(t.target)+1,name=t.name.toUpperCase();
  const [title,hint]=t.faction!==undefined?[name+' · '+(t.name==='Flak'?'DRONES −50%':'DAMAGE −25%'),
    t.idle?'No drones in the fleet':factions[t.faction][0]+(t.safe?' bonus stops it':' bonus stops it · '+t.points+'/'+needed(run))]:
    t.name==='Sniper'?t.target?[name+' · SLOT '+slot+' −'+t.damage+' ARMOR',t.safe?'Survives with '+(t.target.armor-t.damage)+' armor':'Armor '+t.target.armor+' · needs '+(t.damage+1)+' [M]']:[name,'Rear row empty']:
    t.take?[name+' · −'+t.take+' CR','Spend credits first [S]']:[name,'No credits to take'];
  return {...t,title,hint};
}
function orderLabel(order){
  return order.name.toUpperCase()+'   /   '+order.tick/30+'s';
}
const symbols={
  shield:[127,127,119,119,62,28,8],
  target:[8,62,65,107,65,62,8],
  check:[0,1,3,70,108,56,16],
  alert:[8,28,54,54,127,119,127],
  coin:[62,99,93,89,93,99,62],
  spin:[30,33,65,67,71,34,28],
  heart:[54,127,127,127,62,28,8],
  hit:[9,42,28,127,28,42,72]
};
function glyph(name,x,y,color){
  symbols[name].forEach((bits,j)=>{
    for(let i=0;i<7;i++)if(bits&(64>>i))box(x+4*i-14,y+4*j-14,4,4,color);
  });
}
function forecast(){
  const view=battle(run);
  const before=afterPod(run,view.units,view.pod);
  const {attacker,target,damage}=volley(before,view.enemies,1);
  const x=874;
  drawEnemies(view.enemies);
  const dock=dockPreview(run);
  const panelColor='#090d24f5';
  box(681,153,386,108,panelColor);
  box(681,153,386,4,p.danger);
  glyph('target',715,187,p.danger);
  text(view.enemies.length+' enemies · fire in 3.3s',891,195,21);
  if(target){
    const slot=before.indexOf(target);
    text('Slot '+(slot+1),737,242,21,p.amber);
    glyph('hit',811,234,p.danger);
    text((attacker.boss?'≤':'')+damage,852,242,22,p.danger);
    glyph('shield',910,234,p.ice);
    text(target.armor+' armor',994,242,21,p.ice);
    c.strokeStyle=p.amber;c.lineWidth=3;
    if(view.order?.target!==slot)c.strokeRect(target.x-79,target.y-33,158,68);
  }else text('No defenders',x,242,22,p.danger);
  if(dock&&!suspended){
    glyph('coin',710,112,p.amber);
    text('+'+dock.pay+(dock.most>dock.pay?'–'+dock.most:'')+' CR',779,120,dock.most>dock.pay?20:23,p.amber);
    if(dock.bank){
      glyph('spin',853,112,p.ice);
      text('+'+dock.bank+' if no breach',960,119,19,p.ice);
    }
  }
  const notes=forecastNotes(view);
  const tight=notes.length>2;
  notes.slice(0,3).forEach(({safe,title,hint},i)=>{
    const y=269+i*(tight?69:98),color=safe?p.mint:p.amber;
    box(681,y,386,tight?64:90,panelColor);
    glyph(safe?'check':'alert',715,y+(tight?20:30),color);
    text(title,x+14,y+(tight?27:37),22,color);
    text(hint,x,y+(tight?54:73),21);
  });
  const marked=view.order&&view.units[view.order.target];
  if(marked){
    c.strokeStyle=notes[0].safe?p.mint:p.amber;c.lineWidth=4;
    c.strokeRect(marked.x-83,marked.y-37,166,76);
  }
  const aimed=notes.find(n=>n.target);
  if(aimed){
    const {x,y}=aimed.target;
    c.strokeStyle=aimed.safe?p.mint:p.danger;c.lineWidth=4;c.strokeRect(x-83,y-37,166,76);
  }
  if(view.pod){
    const victim=view.units[view.pod.victim];
    c.strokeStyle=view.pod.screen>=0?p.mint:p.danger;c.lineWidth=4;
    c.strokeRect(victim.x-82,victim.y-36,164,72);
  }
}
// Most urgent first. The cockpit has room for three.
function forecastNotes(view){
  const notes=[],{order,pod,units}=view,attacker=view.enemies[0];
  if(order){
    const [safe,,,hint]=orderInfo(order,units,pod);
    notes.push({safe,title:order.name.toUpperCase()+' · '+order.tick/30+'s',hint});
  }
  const count=stalkers(run);
  if(count){
    const sent=stalkerCover(run,null,turning()).filter(s=>s==='covered').length;
    notes.push({safe:sent>=count,title:(count===1?'STALKER':count+' STALKERS')+(sent>=count?' · COVERED':' · −'+stalkerLoss(view)+(count===1?' HULL':' EACH')),
      hint:sent>=count?'Escort will meet '+(count===1?'it':'them'):sent?'1 escort sent · 1 gets through':'Guns miss · turn a ship back'});
  }
  if(pod){
    const safe=pod.screen>=0||pod.rescue;
    // A Warden about to be promoted can still become a Rampart
    const pending=units.some(s=>s.type===7&&s.rank>1&&s.path===undefined);
    notes.push({safe,title:'POD → '+title(units[pod.victim]).toUpperCase(),
      hint:pod.screen>=0?types[units[pod.screen].type]+' blocks it · −2 armor':pod.rescue?'Engineer repairs ship':pending?'A Rampart would block it':
        !frigates()?(pod.engineer>=0?'Turn on rescue [M]':'Ship will be disabled'):
        pod.victim>2?'Frigate → slot '+(pod.lane+1)+' [M]':'Move behind a frigate [M]'});
  }
  const special=threatInfo(afterPod(run,units,pod));
  if(special)notes.push(special);
  const breacher=run.perks.includes(8);
  if(attacker.plates)notes.push(breacher?{title:'GLASS · '+attacker.plates+' PLATES',hint:'Breacher shells break 2'}:
    {title:'GLASS · FIRST '+attacker.plates+' HITS',hint:'Fighters and drones break it'});
  if(attacker.swarm)notes.push({title:'SWARM · +25% SPEED',hint:'Bombers hit groups'});
  else if(attacker.armored&&!order)notes.push({title:'ARMOR · BLUE PLATES',hint:breacher?'Breacher shells ignore it':'Blocks up to 3 per hit'});
  return notes;
}
function recap(){
  const hits=b.units.reduce((n,s)=>n+(s.hits||0),0);
  const stats=[
    ['heart',b.damage?'−'+b.damage+' hull':'No damage',b.damage?p.danger:p.mint],
    ['hit',hits+' hit'+(hits===1?'':'s')+' taken',p.paper],
    ['coin',run.hull?'+'+b.pay+' CR':'0 CR',p.amber]
  ];
  const details=[];
  if(b.prevented)details.push('Saved '+b.prevented+' hull');
  if(b.repaired)details.push('Repaired '+b.repaired);
  if(b.salvage!==undefined)details.push('Salvaged '+types[b.salvage].toLowerCase());
  if(b.mined)details.push('Mined '+b.mined+' CR');
  if(run.hull&&b.bounty)details.push('Bounty '+b.bounty+' CR');
  if(b.stolen)details.push('Thief took '+b.stolen+' CR');
  if(run.hull&&routeOf(run)===0)details.push('Relay +1 spin');
  if(run.hull&&b.banked&&run.wave<waveCount)details.push(b.banked+' spin'+(b.banked===1?'':'s')+(b.damage?' lost':' kept'));
  // One line holds about 70 characters
  const half=details.join(' · ').length>70?Math.ceil(details.length/2):details.length;
  const lines=[details.slice(0,half),details.slice(half)].filter(l=>l.length).map(l=>l.join(' · ')),extra=Math.max(0,lines.length-1)*36;
  box(710,160,905,(award?254:204)+extra,'#090d24f5');
  box(710,160,905,4,p.ice);
  text('WAVE '+run.wave+' · '+(run.hull?'CLEAR':'LOST'),1162,211,26,p.ice);
  stats.forEach(([icon,label,color],i)=>{
    const x=760+299*i;
    glyph(icon,x,details.length?261:280,color);
    text(label,x+132,details.length?270:289,24,color);
  });
  lines.forEach((line,i)=>text(line,1162,329+i*36,21));
  if(award)text(award,1162,382+extra,22,p.amber);
}
function field(now){
  const [dx,dy]=shake(now),push=surge(),wrecked=b?.fx.find(f=>f.body===6),lost=b?.done&&!run.hull&&!suspended;
  box(0,60,1672,480,p.space);
  c.save();c.translate(dx,dy);
  heavens(now);
  // Tug and its illuminated habitation rings. A breach shakes it and shows the hull lost.
  c.save();c.translate(Math.round(push*26),0);
  const since=b&&struck?now-struck.at:Infinity,hurt=since<260;
  c.save();
  if(hurt&&!reduced)c.translate(Math.round(Math.sin(since/16)*7*(1-since/260)),0);
  if(!lost||wrecked?.age<BLAST){
  trail(70,277);
  box(32,240,126,77,p.shade);box(36,250,103,54,hurt?p.danger:p.ice);
  for(let x=45;x<140;x+=22){
    box(x,232,13,91,'#474779');box(x+2,235,7,88,p.paper);
    box(x+13,258,8,31,p.amber);
  }
  ship(6,161,277,8,hurt);
  }
  c.restore();
  if(since<1300)text('−'+struck.loss,142,214-Math.round(Math.min(1,since/300)*14),44,p.danger);
  const escort=b?b.escort:run.escort;
  if(escort!=null){
    c.save();c.translate(142,147);c.scale(-1,1);ship(escort,0,0,6);c.restore();
    const backup=b?b.escortCarrier:run.escortCarrier;
    if(backup){
      c.save();c.translate(142,91);c.scale(-1,1);ship(starOf(run),0,0,5);c.restore();
    }
    text(backup?'2 ESCORTS':'1 ESCORT',142,203,21,p.mint);
  }
  const met=b&&blocked?now-blocked.at:Infinity;
  if(met<1300)text('BLOCKED'+(blocked.count>1?' ×'+blocked.count:''),244,122-Math.round(Math.min(1,met/300)*14),28,p.mint);
  if(canTurn()){
    box(16,128,232,92,turn?p.mint:p.amber);
    box(20,132,224,84,p.shade);
    text(turn?'UNDO [G]':'TURN BACK [G]',132,165,24,turn?p.mint:p.amber);
    const triple=selection().count===3;
    text(turn?(triple?'Keep '+starName().toLowerCase():'+1 recruit'):(triple?'Send '+starName().toLowerCase():'−1 recruit'),132,198,21,p.paper);
  }
  c.restore();
  paintCaptain();drawCover();
  c.save();c.translate(Math.round(push*34),0);
  const ships=b?b.units:run.fleet.slice(0,berths);
  ships.forEach((s,i)=>{
    if(b&&!s.armor)return;
    const pos=b?s:position(i,ships.length);
    if(b&&b.tick<s.jammedUntil){
      text('JAM '+Math.ceil((s.jammedUntil-b.tick)/30)+'s',pos.x,pos.y-40,20,p.danger);
    }
    trail(pos.x,pos.y,push);
    ship(s.type,pos.x,pos.y,5+s.rank);
    if(b){
      box(pos.x-33,pos.y+39,66,5,p.shade);
      box(pos.x-33,pos.y+39,66*s.armor/armor(s),5,p.mint);
    }
    if(!b&&!arriving())text(title(s),pos.x,pos.y+51,16,p.paper);
    if(s.rank>1&&!(b&&b.tick<s.jammedUntil))text('★'.repeat(s.rank-1),pos.x,pos.y-40,21,p.amber);
  });
  c.restore();
  if(b){
    if(b.pod&&b.tick<b.pod.impact){
      const {source,victim,screen,impact}=b.pod;
      const from=b.enemies[source],to=b.units[screen>=0?screen:victim],t=b.tick/impact;
      const x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t;
      box(x-17,y-8,34,16,p.danger);box(x-12,y-4,17,8,p.paper);box(x+17,y-3,26,6,p.amber);
    }
    for(const t of b.tracers){
      c.strokeStyle=t.repair?p.mint:t.hue===undefined?p.danger:colors[t.hue];c.lineWidth=4;c.beginPath();c.moveTo(t.from.x,t.from.y);
      c.lineTo(t.to.x,t.to.y);c.stroke();
    }
    for(const m of b.mines)text('✦',m.x,m.y,26,p.amber);
    drawEnemies(b.enemies);drawDesigns();
    const drones=b.shots.reduce((n,s)=>n+(s.type===4),0);
    crowded=drones>(crowded?45:75);
    for(const s of b.shots){
      if(s.type===4){
        // Drones keep the spread of their launch. A big swarm shows one in four, picked by launch time.
        if(crowded&&((b.tick-s.age)*3+Math.round(s.offset/25))%4)continue;
        ship(0,s.x+s.offset*.45+Math.sin(s.age*.4+s.offset)*5,s.y,2);
      }
      else {
        const a=Math.atan2(s.target.y-s.y,s.target.x-s.x);
        c.save();c.translate(s.x,s.y);c.rotate(a);
        box(-30,-3,31,6,colors[s.type]);box(-13,-1,18,3,'white');c.restore();
      }
    }
    b.fx.forEach(explosion);
    c.restore();
  }else{
    c.restore();
    if(!arriving()){
      c.save();c.translate(Math.round((1-settling())*760),0);forecast();c.restore();
    }
    heading();introduce(now);
  }
  if(b?.done&&!suspended&&resultShown()){
    c.save();c.translate(Math.round((1-resultShown())*980),0);recap();c.restore();
  }
  box(0,0,1672,62,p.space);
  text(phase==='end'?'SEED '+run.seed:'SPINS '+run.spins,125,42,26,p.amber);
  text('WAVE '+run.wave+'/'+waveCount+(menuButton.disabled?'':' ▾'),366,41,24,p.ice);
  text('FLEET '+ships.length+(run.fleet.length>6?'+'+(run.fleet.length-6):'')+' ▾',600,41,24,run.fleet.length>6?p.amber:p.paper);
  text((phase==='ready'?'SHOP  ':'')+run.credits+' CR',892,41,24,p.amber);
  paintSpeaker();
  text('▶ '+speed+'×',1134,41,25,p.mint);
  text('HULL',1280,41,23);
  for(let i=0;i<12;i++)box(1340+i*26,20,21,23,i<run.hull?p.mint:p.shade);
}
function reels(now){
  const reward=selection(),picking=phase==='pick';
  const diverted=turn?row.lastIndexOf(reward.type):-1;
  box(533,567,530,21,'#221e23');
  centers.forEach((x,i)=>{
    const moving=phase==='spin'&&!held[i];
    const shift=moving&&!reduced?Math.max(0,1-(now-spun)/(440+i*155))**2*9:0;
    c.save();c.beginPath();c.roundRect(x-96,596,192,226,20);c.clip();
    for(let j=Math.floor(shift)-1;j<=Math.floor(shift)+2;j++){
      const id=j===0?row[i]:enlist(run,(row[i]+j+15)%5),y=708+Math.round((j-shift)*126);
      box(x-97,y-63,194,126,'#ffe5bc');box(x-97,y+59,194,4,'#ad845c');
      if(j===0&&i===diverted){
        box(x-97,y-63,194,122,p.mint);
        c.save();c.translate(x,y-12);c.scale(-1,1);ship(id,0,0,id===4?7:9,false,false);c.restore();
        text('ESCORT',x,y+50,21,p.space);continue;
      }
      if(id===5)text('★',x,y+12,71,'#a85b19');else ship(id,x,y-12,id===4?7:9,false,false);
      // Only the ship on the line is named. A neighbour's name would sit above it.
      if(Math.abs(j-shift)<.6)text((types[id]||'Wild').toUpperCase(),x,y+50,21,p.space);
    }
    const shade=c.createLinearGradient(0,596,0,822);
    for(const [a,col] of [[0,'#2b170cc7'],[.29,'#67300400'],[.7,'#67300400'],[1,'#241205cf']])shade.addColorStop(a,col);
    c.fillStyle=shade;c.fillRect(x-96,596,192,226);c.restore();
    if(i!==diverted&&phase!=='ready'&&!shift&&!alone(reward)&&(reward.type===row[i]||row[i]===5)){
      box(x-53,570,106,14,p.amber);box(x-45,574,90,4,'white');
    }
    const locked=held[i]&&(picking||phase==='spin');
    box(x-63,866,126,39,locked?p.amber:'#f6deb7');
    text(locked?'HELD':picking&&!used?'HOLD '+(i+1):'—',x,894,22,p.space);
  });
  box(132,842,235,38,'#00251b');
  text(phase==='ready'?'LAUNCH [L]':phase==='end'?'RETRY [R]':picking&&!used?'RESPIN '+left()+' [R]':'KILLS '+run.kills,251,870,26,p.mint);
  box(1415,660,188,109,'#ac2124');
  text(({choice:'PICK',ready:run.spins?'SPIN':'LAUNCH',pick:alone(reward)?'SKIP':'TAKE',spin:'···',battle:'LIVE',report:'NEXT',end:'NEW'})[phase],1509,731,42);
  let line=news;
  const foes=b?b.enemies.filter(e=>e.hp>0).length:0;
  if(phase==='ready')line=news||(run.wave===1&&law(run).rule)||'Win · +2 CR per unused spin (max 4 CR)';
  if(phase==='ready'&&run.fleet.length>6&&!news.includes('JACKPOT'))line='Fleet [M] · '+(run.fleet.length-6)+' in reserve';
  if(phase==='ready'&&run.wave===waveCount&&!news)line=run.spins?'Save 1 spin to block Aegis':'Aegis ready   /   Shield lasts from 2s to 5s';
  if(phase==='report'&&run.wave%2===0&&options(run).length)line+='   /   Equipment';
  if(phase==='battle')line=run.fleet.slice(0,6).filter((s,i)=>b.units[i].armor).length+' active   /   '+foes+(foes===1?' hostile':' hostiles')+factions.map((f,i)=>active(run,i,b.points)?'   /   '+f[0]+(active(run,i,b.points,2)?' II':''):'').join('');
  if(phase==='battle'&&b.events.length&&b.tick<160)line=b.events.at(-1);
  if(phase==='spin')line='';
  if(picking)line='+'+groupName(reward)+(reward.bonus?'  +  '+starName().toUpperCase():'')+
    '   /   '+jobs[reward.type]+'   /   '+(used?'TAKE':'Hold + respin [R]');
  if(picking&&alone(reward))line='No pair   /   No ship joins   /   '+(used?'SKIP':'Hold + respin [R]');
  if(canTurn())line=turn?'TAKE   /   '+guardText():groupName(reward)+(reward.bonus?' + '+starName():'')+'   /   [G] Block '+(reward.count===3?'2 breaches':'1 breach');
  if(phase==='battle'&&b.prevented)line='Escort intercepted   /   '+b.prevented+' hull saved';
  if(phase==='battle'&&b.order&&b.tick<b.order.tick+65){
    line=b.order.result||b.order.name+' in '+((b.order.tick-b.tick)/30).toFixed(1)+'s   /   '+orderInfo(b.order,b.units)[1];
  }
  box(0,476,1672,59,p.space);text(line,836,515,25,reward.bonus&&picking?p.amber:p.paper);
}
function draw(now){
  readPad();
  passTime(Math.min(150,now-previous));
  if(phase==='spin'&&!menu.open&&now-spun>(reduced?40:915)){phase='pick';update()}
  if(phase==='battle'&&!mixer.open&&!menu.open){
    const before={tick:b.tick,damage:b.damage,prevented:b.prevented,resolved:!!b.order?.result};
    elapsed+=Math.min(150,now-previous)*speed*pace();
    while(elapsed>=1000/30&&!b.done){tick(run,b);elapsed-=1000/30}
    // Hits or blocks that land close together show their total
    if(b.damage>before.damage)struck={at:now,loss:b.damage-before.damage+(struck&&now-struck.at<1300?struck.loss:0)};
    if(b.prevented>before.prevented)blocked={at:now,count:blocked&&now-blocked.at<1300?blocked.count+1:1};
    if(b.tick!==before.tick)sound.combatFrame(b,before);
    if(b.done){
      endedAt=clock;
      if(!run.hull&&!drill){
        b.fx.push({x:161,y:277,color:p.danger,size:3,body:6,age:0,life:66});
        sound.rupture();
      }
      b.finale=b.fx.some(f=>f.size===3);
      sound.finish(run);
      phase=run.hull&&run.wave<waveCount?'report':'end';
      news=phase==='report'?'Next · Wave '+(run.wave+1):
        (run.hull?'Convoy escaped':'Convoy lost')+'   /   '+run.kills+' kills   /   '+run.jackpots+' jackpots';
      if(phase==='end')recordRun();
      if(drill)finishPractice();
      else update();
    }
  }
  // Let the last shots, beams and explosions play out behind the result.
  else if(b?.done&&!frozen()){
    const step=Math.min(150,now-previous)*.03*pace();
    b.fx=b.fx.filter(f=>(f.age+=step)<f.life);
    b.tracers=b.tracers.filter(t=>(t.life-=step)>0);
    b.mines=b.mines.filter(m=>(m.fuse-=step)>0);
    b.shots=b.shots.filter(s=>{
      const dx=s.target.x-s.x,dy=s.target.y-s.y,left=Math.hypot(dx,dy),go=24*step;
      if(left<=go)return false;
      s.x+=dx/left*go;s.y+=dy/left*go;
      return true;
    });
  }
  previous=now;
  c.drawImage(art,0,0);
  c.save();c.beginPath();c.rect(0,0,1672,535);c.clip();field(now);c.restore();
  reels(now);guidePaint();
  requestAnimationFrame(draw);
}
main.addEventListener('click',e=>{
  const el=e.target.closest('button');
  if(el&&!suspended&&!menu.open&&!mixer.open&&![tutor,practice,menuButton,speakerButton,captainButton].includes(el)&&!el.closest('#captains'))started=true;
  if(el&&!locks.includes(el)&&![guard,radar,action].includes(el))sound.notes([520],.03,.065);
},true);
art.onload=()=>{c.imageSmoothingEnabled=false;makeSky();resumeGame();requestAnimationFrame(draw)};
