const art=new Image(), canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const main=document.querySelector('main'), output=document.querySelector('output');
const p=look.palette, centers=[575,793,1009,1221];
// The cockpit starts at DECK. The steps stand above it, and the field fills the rest.
const DECK=636,STEPS=DECK-59;
// The rules place ships around y 277. The screen spreads them over the taller field.
const MIDDLE=322,rise=y=>MIDDLE+(y-277)*1.22,lift=o=>({...o,y:rise(o.y)});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const seedOf=()=>crypto.getRandomValues(new Uint32Array(1))[0]%100000;
const params=new URLSearchParams(location.search);
let run=start(params.has('seed')?Number(params.get('seed'))>>>0:seedOf());
let preferred=0,turn=false,towed=null;
const towing=params.get('tow')==='1';
const panel=document.querySelector('dialog');
const left=()=>respins(run)-run.rerolls;
// Small pictures for dialogs. A number is a hull and a name is a glyph.
function picture(icon,elite=false,color=p.amber){
  if(typeof icon==='number')return hullTexture(icon,elite).toDataURL();
  const el=document.createElement('canvas'),g=el.getContext('2d');
  el.width=el.height=7;
  symbols[icon].forEach((bits,y)=>{for(let x=0;x<7;x++)if(bits&(64>>x)){g.fillStyle=color;g.fillRect(x,y,1,1)}});
  return el.toDataURL();
}
function choose(title,items,apply,scene){
  phase='choice';update();
  panel.replaceChildren();
  panel.ariaLabel=title;
  const heading=document.createElement('h2');
  heading.textContent=title;panel.append(heading);
  const fresh=strip;strip=null;
  if(fresh)panel.prepend(fresh);
  if(scene)panel.append(scene);
  for(const [name,desc,id,locked,icon,extra] of items){
    const button=document.createElement('button');
    button.className='option';button.ariaLabel=name;button.disabled=!!locked;
    button.textContent=name;
    const sub=document.createElement('small');
    for(const line of desc.split('\n')){
      const span=document.createElement('span');span.textContent=line;sub.append(span);
    }
    if(extra)sub.append(extra);
    if(items.some(item=>item[4]!==undefined)){
      const image=document.createElement(icon===undefined?'i':'img');
      if(icon!==undefined){image.src=picture(icon);image.alt=''}
      button.classList.add('hulls');button.prepend(image);
    }
    button.append(sub);button.ariaDescription=desc.replaceAll('\n','. ');
    button.onclick=()=>{panel.close();apply(id)};
    panel.append(button);
  }
  if(suspended){
    const skip=document.createElement('button');skip.textContent='Skip tutorial';skip.onclick=leaveLesson;panel.append(skip);
  }
  panel.showModal();
  if(!fresh)return;
  // This screen opens by itself, so a press meant for the battle must not pick anything.
  const open=[...panel.querySelectorAll('button:enabled')];
  for(const el of open)el.disabled=true;
  setTimeout(()=>{for(const el of open)el.disabled=false;if(panel.open&&open[0]?.isConnected)open[0].focus()},350);
}
panel.oncancel=e=>{if(phase==='choice')e.preventDefault()};
// The first merge of each type asks how every ship of that type fights.
function promote(then=()=>{phase='ready';update()}){
  const next=run.fleet.find(s=>s.rank>1&&upgrade(run,s)===undefined);
  if(!next)return false;
  const id=next.type;
  choose('PICK 1 UPGRADE FOR ALL YOUR '+evolved[id].toUpperCase()+'S',paths[id].map((pair,i)=>[...pair,i]),i=>{
    run.branches[id]=i;then();
  },mergeScene(id));
  return true;
}
function deploy(){
  joins=null;
  if(promote(deploy))return;
  sound.launch();b=battle(run);struck=blocked=null;phase='battle';elapsed=0;launchAt=clock;endedAt=NEVER;update();
}
const emblems=['mine',4,'star','spin',2,4,'heart','bolt',1,0,'coin','signal'];
// The result of the battle, shown above the choice that follows it
let strip=null,lastWave='';
function reportStrip(){
  const {stats,rows}=report(),units={coin:' CR',spin:' spin'};
  const el=document.createElement('div'),name=document.createElement('b');
  el.className='report';name.textContent='WAVE '+run.wave+' CLEAR';el.append(name);
  const words=stats.map(([icon,value,color])=>{
    const stat=document.createElement('span'),image=document.createElement('img');
    image.src=picture(icon,false,color);image.alt='';stat.style.color=color;
    const line=value+(units[icon]||(b.damage?' hull':''))+(icon==='spin'&&b.banked>1?'s':'');
    stat.append(image,line);el.append(stat);
    return line;
  });
  for(const [line] of rows){const note=document.createElement('small');note.textContent=line;el.append(note)}
  if(!suspended)lastWave='Wave '+run.wave+' · '+[...words,...rows.map(([line])=>line)].join(' · ');
  return el;
}
const choiceNext=()=>run.wave%2===0&&options(run).length>0||draftOpen(run)||eventAt(run)!==null||routeChoices(run).length>0;
function between(){
  strip=reportStrip();
  if(run.wave%2===0&&options(run).length){
    return choose('REWARD   /   PICK 1 FOR THE WHOLE RUN',options(run).map(id=>[...gear(run,id),id,false,emblems[id]===4?starOf(run):emblems[id]]),id=>{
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
  if(!ids.length){strip=null;nextWave(run);return arrive()}
  sound.speak('fork');
  choose('PICK A ROUTE FOR WAVES '+(run.wave+1)+'–'+(run.wave+3),ids.map(id=>[routes[id][0],routes[id][1]+'\n'+routes[id][2],id,false,['pod','shield','ghost'][id]]),id=>{
    pickRoute(run,id);nextWave(run);arrive();
    news=routes[id][0]+'   /   '+routes[id][2];update();
  });
}
function pickDesign(){
  const leaves=id=>'Replaces '+types[retired(run,id)].toLowerCase()+'s';
  const best=run.fleet.slice(0,berths).reduce((a,s)=>might(s)>might(a)?s:a);
  // What a spare of the new ship can do for the best ship of the fleet
  const gives=id=>{
    const part=partOf({type:id}),line=document.createElement('span'),image=(icon,name,elite)=>Object.assign(document.createElement('img'),{src:picture(icon,elite),alt:name});
    line.append('Part for ',image(best.type,title(best),best.rank>1),' ',image(partIcons[part],parts[part].name),' '+parts[part].effect);
    return line;
  };
  choose('REWARD   /   ADD 1 SHIP TO THE REELS',[
    ...designs.map(id=>[types[id],leaves(id)+'\n'+jobs[id],id,false,id,gives(id)]),
    ['Standard reels','No change',null]
  ],id=>{
    const changed=draft(run,id);
    nextWave(run);arrive();
    if(changed){news=types[id]+'s join the reels   /   '+types[retired(run,id)]+'s leave';update()}
  });
}
function ready(){
  sound.reset();sound.forecast(run);still();
  phase='ready';b=null;struck=blocked=joins=null;held=[];signs={};news=award='';update();
}
// A press during a merge ends the animation. The upgrade choice comes before any other screen.
function finishMerge(){
  const merging=!!joins&&phase==='ready';
  joins=null;
  return merging&&promote();
}
const shop=button('Shop',492,0,300,60,openShop);
function openShop(){
  if(phase!=='ready'||finishMerge())return;
  panel.ariaLabel='Shop';
  function refresh(){
    panel.innerHTML='<h2>SHOP   /   '+run.credits+' CR   ·   '+run.spins+' SPINS</h2>';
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
const manifest=button('Fleet',246,0,240,60,manage);
const reserve=button('Reserve',250,66,450,48,manage);
function manage(){
  if(!['ready','pick'].includes(phase)||finishMerge())return;
  panel.ariaLabel='Fleet';
  let source=null,target=null,reservePage=0;
  function refresh(){
    const ships=run.fleet;
    const points=cohesion(run);
    const view=battle(run),{pod,order}=view,marks=forecastNotes(view).filter(note=>!note.safe);
    const chosen=ships[source],other=ships[target];
    const slots=(from,to)=>ships.slice(from,to).map((ship,n)=>{
      const i=n+from;
      return '<button data-slot="'+i+'" aria-pressed="'+(source===i||target===i)+'">'+
        '<span>'+(i+1)+' '+title(ship)+'</span><small><img class="stat" src="'+picture('shield')+'" alt="Armor">'+armor(ship)+
        marks.filter(note=>note.slot===i).map(note=>' <img class="stat" src="'+picture(note.icon)+'" alt="'+note.title+'">').join('')+
        (ship.part?' <img class="stat" src="'+picture(partIcons[ship.part])+'" alt="">'+parts[ship.part].name:'')+
        (twins(ship)===2?' <span class="pair">2/3 to merge</span>':'')+'</small></button>';
    }).join('');
    const part=other&&target<berths?partOf(chosen):0,worn=part&&ships.find(s=>s.part&&s!==chosen);
    const description=other?'':chosen?(upgrade(run,chosen)===undefined?jobs[chosen.type]:paths[chosen.type][upgrade(run,chosen)][1]):'Pick 2 ships to swap places.';
    const pages=Math.ceil((ships.length-6)/3);
    reservePage=Math.min(reservePage,Math.max(0,pages-1));
    const from=6+3*reservePage;
    const urgent=marks.find(note=>note.fix==='fleet');
    const hint=urgent?urgent.title+' · '+urgent.hint:'';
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
      '<footer><small>'+(other?'Spend '+title(chosen)+' #'+(source+1)+' on '+title(other)+' #'+(target+1):
        (chosen?.xp?'+'+chosen.xp+' XP · ':'')+description)+'</small>'+
      (other?'<button id="feed" title="Damage multiplier +0.55 per XP before bonuses">Absorb<small>+'+gain(chosen)+' XP</small></button>':'')+
      (part?'<button id="fit">Fit '+parts[part].name+'<small>'+parts[part].effect+(worn?'<br>'+title(worn)+' loses its '+parts[worn.part].name:'')+'</small></button>':'')+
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
    function apply(fn,done='Fleet updated'){
      if(fn(run,source,target)){
        source=null;target=null;news=done;refresh();update();panel.querySelector('[data-slot]').focus();
      }
    }
    panel.querySelector('#swap').onclick=()=>apply(swapShips);
    if(other)panel.querySelector('#feed').onclick=()=>apply(absorb);
    if(part)panel.querySelector('#fit').onclick=()=>apply(fitPart,title(other)+' gets the '+parts[part].name+'   /   '+parts[part].effect);
  }
  refresh();
  panel.showModal();
}
let signs={},joins=null,escortFrom=0,escortAt=-1e6,turnedAt=-1e6;
let row=[0,1,2,4], held=[], phase='ready',used=false,spun=0, b=null, speed=1, elapsed=0, previous=0, news='', struck=null, blocked=null, feat=null;
// Shrinks a line that is wider than its place.
function fit(str,x,y,size,max,color){text(str,x,y,Math.min(size,Math.floor(max/str.length/.601)),color)}
function label(str,x,y,size,color,max){
  c.font='bold '+Math.min(size,Math.floor(max/str.length/.601))+'px monospace';c.textAlign='left';c.fillStyle=color;c.fillText(str,x,y);
}
// Centered lines of whole words
function wrap(str,x,y,size,max,color){
  const lines=[''],room=Math.floor(max/size/.601);
  for(const word of str.split(' ')){
    if(lines.at(-1)&&(lines.at(-1)+' '+word).length>room)lines.push('');
    lines.push((lines.pop()+' '+word).trim());
  }
  lines.forEach((line,i)=>text(line,x,y+i*size*1.35,size,color));
  return y+lines.length*size*1.35;
}
const colors=[p.ice,p.amber,p.purple,p.mint,'#ff84df','#ff4965',,'#86a9ff','#c3f04f','#ffe14d'];
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function text(str,x,y,size,color=p.paper){
  c.font='bold '+size+'px monospace';c.textAlign='center';c.fillStyle=color;c.fillText(str,x,y);
}
const sky=document.createElement('canvas');
sky.width=836;sky.height=290;
function makeSky(){
  const g=sky.getContext('2d'),rand=random(321);
  g.fillStyle='#09072c';g.fillRect(0,0,836,290);
  for(let i=0;i<24000;i++){
    const x=rand()*836,y=145+115*Math.sin(x*.009)+50*(rand()+rand()+rand()-1.5);
    g.fillStyle=i%4?'#38177950':'#a642ec55';g.fillRect(x|0,y|0,2,2);
  }
  for(let j=0;j<960;j++){
    g.fillStyle=j%4?'#9186dc':'#ffe6ff';g.fillRect(rand()*836|0,rand()*290|0,1,1);
  }
  g.save();g.translate(612,84);g.rotate(-.27);g.scale(1.2,1.2);
  for(let i=-83;i<=83;i++){
    const w=Math.sqrt(83*83-i*i);
    g.fillStyle=['#7b54dc','#7245c6','#b68aff','#865ada'][Math.floor(rand()*4)];
    g.fillRect(-w,i,2*w,1.4);
    g.fillStyle='#25165caa';g.fillRect(-w,i,w*.85+i*.42,1.2);
  }
  for(const radius of [108,114,118,128,134]){
    g.strokeStyle='#c599fd99';g.lineWidth=2;g.beginPath();g.ellipse(0,0,radius,15,0,-.8,Math.PI+.8);g.stroke();
  }
  g.restore();
}
function button(name,x,y,w,h,action){
  const el=document.createElement('button');el.ariaLabel=name;el.area=[x,y,w,h];
  Object.assign(el.style,{left:x/16.72+'%',top:y/9.41+'%',width:w/16.72+'%',height:h/9.41+'%'});
  el.onclick=action;main.append(el);return el;
}
const picks=centers.map((x,i)=>button('Recruit '+(i+1),x-97,DECK+60,194,127,()=>{turn=false;turnedAt=NEVER;preferred=i;if(towed!==null&&!canTow(towed)){towed=null;used=left()===0}update()}));
const locks=centers.map((x,i)=>button('Hold '+(i+1),x-97,832,194,99,()=>hold(i)));
// One symbol that TAKE leaves behind can wait for the next spin. The choice stays open until TAKE.
const tows=centers.map((x,i)=>button('Tow '+(i+1),x-97,DECK+22,194,37,()=>{
  towed=towed===i?null:i;used=towed!==null||left()===0;held=[];
  sound.notes(towed===null?[440,294]:[294,440]);update();
}));
const canTow=i=>towing&&!suspended&&phase==='pick'&&run.spins>0&&left()>0&&!held.some(Boolean)&&row[i]!==5&&row[i]!==selection().type;
// The red button always holds the next step.
const action=button('Spin',1395,DECK+92,231,160,advance);
// The FIGHT step fights early and keeps unused spins. After a run it retries the same seed.
const chips=[[299,440],[759,294],[1073,294]],[fightX,chipWidth]=chips[1];
const radar=button('Fight now',fightX,STEPS+4,chipWidth,50,aux);
const guard=button('Send escort',8,484,232,86,()=>{turn=!turn;turnedAt=clock;sound.notes(turn?[440,294]:[294,440]);update()});
function canTurn(){
  return (suspended?drill:run.wave>1)&&phase==='pick'&&run.escort==null&&selection().count>=2;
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
// Holding one to three reels turns TAKE into RESPIN.
function respinning(){
  const count=held.filter(Boolean).length;
  return phase==='pick'&&!used&&count>0&&count<4;
}
// The same recruitment on a copy of the run, for the picture above the reels
let offer=null;
function preview(){
  const trace=[],next=structuredClone(run),reward=recruit(next,row,row.indexOf(selection().type),turn,trace);
  return {...reward,merges:trace.filter(t=>t.peers.length).map(t=>t.ship),
    waiting:next.fleet.filter(s=>s.type===reward.type&&s.rank===1).length,benched:benched(next.fleet,trace)};
}
// New ships that found no place among the first six
const benched=(fleet,trace)=>{
  const names=[...new Set(trace.map(t=>t.ship))].filter(s=>fleet.indexOf(s)>=berths).map(title);
  return names.length>1?names.length+' ships':names[0]||'';
};
const twins=ship=>Math.min(3,run.fleet.filter(s=>s.type===ship.type&&s.rank===ship.rank).length);
function selection(){
  const choices=row.map((v,i)=>prize(row,i));
  if(preferred!==null)return choices[preferred];
  return choices.sort((a,b)=>b.count-a.count)[0];
}
function update(){
  const picking=phase==='pick',again=respinning();
  offer=picking&&!again&&!choosing()?preview():null;
  picks.forEach((el,i)=>{el.disabled=!picking||row[i]===5;el.ariaLabel='Choose '+(types[row[i]]||'Wild')+' '+(i+1)});
  locks.forEach((el,i)=>{
    el.disabled=!picking||used;el.ariaLabel='Hold '+(types[row[i]]||'Wild')+' '+(i+1);
    el.setAttribute('aria-pressed',String(!!held[i]));
  });
  tows.forEach((el,i)=>{el.disabled=el.hidden=!canTow(i)||towed!==null&&towed!==i;el.ariaLabel='Tow '+(types[row[i]]||'Wild')+' '+(i+1);el.setAttribute('aria-pressed',String(towed===i))});
  guard.disabled=!canTurn();
  guard.classList.toggle('urge',canTurn()&&stalkerCover(run,null,turning()).includes('open'));
  guard.setAttribute('aria-pressed',String(turn));
  guard.ariaLabel=turn?'Undo escort':'Send escort';
  shop.disabled=phase!=='ready';
  manifest.disabled=!['ready','pick'].includes(phase);
  reserve.disabled=reserve.hidden=manifest.disabled||!!suspended||run.fleet.length<=berths;
  action.disabled=['spin','battle','choice'].includes(phase);
  action.ariaLabel=({choice:'Choose',ready:run.spins?'Spin':'Fight',spin:'Rolling',pick:again?'Respin':alone(selection())?'Skip':'Take',battle:'Fighting',report:'Next',end:'New run'})[phase];
  // A new run starts with one choice only: spin.
  radar.disabled=!(phase==='ready'&&run.spins&&run.draws||phase==='end');
  radar.ariaLabel=phase==='end'?'Retry the same run':'Fight now';
  radar.style.left=(phase==='end'?836-chipWidth/2:fightX)/16.72+'%';
  const lane=routeOf(run);
  output.textContent=(run.challenge===null?'':law(run).name+'. '+law(run).rule+'. ')+'Wave '+run.wave+(lane==null?'':', '+routes[lane][0])+'. Spins '+run.spins+'. Credits '+run.credits+'. Hull '+run.hull+'. '+news+' '+action.ariaLabel;
  if(picking){
    output.textContent+=' '+row.map((id,i)=>(i+1)+' '+(types[id]||'Wild')+(held[i]?' held':'')).join(', ')+'. Selected '+groupName(selection())+'.';
    if(turn)output.textContent+=' Escort selected. '+guardText()+'.';
    if(offer?.merges.length)output.textContent+=' Merges into '+offer.merges.map(title).join(', ')+'.';
  }
  if(canTurn()&&!turn)output.textContent+=' Send escort [G] '+guardText();
  const order=bossOrder(run);
  if(order&&['ready','pick'].includes(phase))output.textContent+=' '+orderLabel(order)+' '+orderInfo(order,run.fleet,battle(run).pod).slice(1,3).join('. ');
  const special=['ready','pick'].includes(phase)&&threatInfo(afterPod(run,run.fleet,battle(run).pod));
  if(special)output.textContent+=' '+special.title+'. '+special.hint+'.';
  if(['ready','pick'].includes(phase)&&stalkers(run))output.textContent+=' Stalkers: '+stalkers(run)+'. Only escorts stop them.';
  if(award)output.textContent+=' '+award+'.';
  if(phase==='end'&&highlight(run))output.textContent+=' '+highlightText(highlight(run))+'.';
  guideControls();checkpoint();
}
function spin(again=false){
  if(!again){held=[];b=null}
  // A held reel keeps the name of the equipment that filled it.
  signs=again?Object.fromEntries(Object.entries(signs).filter(([i])=>held[i])):{};
  const next=spinCost(run,again?row:[],held,signs);
  if(!next)return;
  turn=false;turnedAt=NEVER;preferred=towed=null;
  used=left()===0;
  sound.roll(held,reduced);row=next;phase='spin';spun=performance.now();update();
}
function respin(){
  if(phase==='pick'&&!used&&!action.disabled&&held.filter(Boolean).length<4&&(!suspended||respinning()))spin(true);
}
function aux(){
  if(phase==='ready'){news='Defend the convoy';deploy()}
  else if(phase==='end'){assign(start(run.seed,run.captain,run.danger,run.challenge));ready()}
}
function advance(){
  // The first press after a merge or a battle shows the result at once.
  if(joining()){joins=null;promote();return}
  if(['report','end'].includes(phase)&&resultShown()<1){endedAt=NEVER;return}
  if(phase==='end')newRun();
  else if(phase==='ready'){if(!promote())run.spins?spin():aux()}
  else if(phase==='report')between();
  else if(respinning())spin(true);
  else if(phase==='pick'){
    const sent=turn,trace=[],{type}=selection();
    const reels=row.map((v,i)=>v===type||v===5?i:-1).filter(i=>i>=0);
    if(sent)escortFrom=centers[row.lastIndexOf(type)];
    if(towed!==null)tow(run,row,towed,type);
    towed=null;
    const reward=recruit(run,row,row.indexOf(type),turn,trace);
    turn=false;
    if(sent){escortAt=turnedAt;reels.splice(reels.indexOf(row.lastIndexOf(type)),1);sound.speak('escort')}
    else sound.notes(reward.bonus?[294,370,440,587,880,1175]:[370,494]);
    news=(reward.bonus?'JACKPOT + '+starName().toUpperCase()+'   /   ':'')+(reward.count?'+':'')+groupName(reward,!reward.count)+
      (reward.upgrades.length?'   /   → '+reward.upgrades.join(', '):'');
    const spare=benched(run.fleet,trace);
    if(spare){
      const part=!run.fleet.some(s=>s.part)&&partOf(run.fleet.slice(berths).find(s=>partOf(s)&&trace.some(t=>t.ship===s)));
      news+='   /   '+spare+' in reserve   /   '+(part?'Fit its '+parts[part].name:'Swap')+' under FLEET';
    }
    phase='ready';held=[];
    if(drill)return deploy();
    showJoin(trace.map((t,i)=>({...t,x:centers[reels[i]]??872})));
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
  if(suspended&&(e.code==='KeyT'||e.code==='Escape'&&!(panel.open&&touring()))){e.preventDefault();leaveLesson();return}
  if(panel.open){
    if(e.code==='Escape'&&phase!=='choice'){e.preventDefault();panel.close()}
    return;
  }
  if(phase==='pick'&&(!suspended||lastPick())&&['ArrowLeft','ArrowRight'].includes(e.code)){
    e.preventDefault();
    if(choosing())return picks[e.code==='ArrowRight'?0:3].click();
    let i=preferred??row.indexOf(selection().type);
    for(let n=0;n<4;n++){
      i=(i+(e.code==='ArrowRight'?1:3))%4;
      if(row[i]!==5&&row[i]!==selection().type){picks[i].click();break}
    }
    return;
  }
  if(e.code==='KeyT')beginLesson();
  if(e.code==='KeyE')beginLesson(true);
  if(e.code==='KeyC'){e.preventDefault();pickCaptain()}
  if(e.code==='Space'){
    e.preventDefault();
    const aims=[...main.querySelectorAll('button.target:enabled')];
    (aims.find(el=>el===document.activeElement)||aims[0]||action).click();
  }
  if(e.code==='KeyR')phase==='end'?radar.click():respin();
  if(e.code==='KeyL'&&phase==='ready'&&!suspended)(run.spins?radar:action).click();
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
function drawEnemies(list){
    const enemies=list.map(lift);
    // The specialist goes on top
    for(const e of [...enemies].sort((a,b)=>(a.special!==undefined)-(b.special!==undefined)))if(e.hp>0){
      if(e.stalker){drawStalker(e);continue}
      const size=e.boss?13:e.swarm?5:6;
      if(e.boss)drawBoss(e.x,e.y,e.flash>0,run.wave);
      else ship(hullOf(e),e.x,e.y,5,e.flash>0);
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
      const bar=Math.max(72,e.y-size*5-10);
      box(e.x-34,bar,68,6,p.shade);
      box(e.x-34,bar,68*e.hp/e.max,6,p.danger);
    }
    drawSpecialist(enemies);
}
// The fitted part. A battle hides it once it is spent.
function drawWarhead(x,y){
  box(x-27,y-6,36,12,p.shade);box(x-24,y-3,24,6,p.paper);box(x,y-3,9,6,p.danger);
  box(x-27,y-9,9,18,p.amber);box(x-39,y-3,12,6,p.amber);
}
function drawPart(part,x,y){part===1?drawWarhead(x+12,y+30):drawGlass(x+62,y,1)}
// What the part did, in words above the spot
function drawFeat(now){
  if(!feat||feat.b!==b||now-feat.at>1700)return;
  const {part,ship,count,x,y}=feat,lifted=Math.round(Math.min(1,(now-feat.at)/300)*14);
  if(part===2)return text('PLATE STOPS '+count,ship.x+30,rise(ship.y)-58-lifted,26,p.ice);
  // Between the two fleets, with a line to the blast
  const at=872,top=Math.max(130,Math.min(rise(y),540))-lifted;
  c.strokeStyle=p.amber;c.lineWidth=3;c.beginPath();c.moveTo(at+140,top+14);c.lineTo(Math.max(at+150,x-60),rise(y));c.stroke();
  box(at-140,top-28,280,78,'#090d24e6');box(at-140,top-28,280,3,p.amber);
  fit(title(ship).toUpperCase()+' WARHEAD',at,top+2,22,262,p.amber);
  fit(count+(count===1?' ENEMY HIT':' ENEMIES HIT'),at,top+36,32,262,p.paper);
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
  box(8,392,232,88,cover.every(met)?p.mint:p.danger);
  box(12,396,224,80,p.shade);
  text(cover.length===1?'STALKER':'STALKERS',124,420,21,p.paper);
  const sprite=cloakTexture(5,0),zoom=cover.length>1?2:3,w=sprite.width*zoom,h=sprite.height*zoom;
  cover.forEach((state,i)=>{
    const x=124+(i-(cover.length-1)/2)*108;
    c.save();c.translate(x-(cover.length>1?24:36),450);c.scale(-1,1);
    if(state==='stopped'||state==='hit')c.globalAlpha=.45;
    c.drawImage(sprite,-Math.round(w/2),-Math.round(h/2),w,h);
    c.restore();
    if(met(state))glyph('check',x+34,450,p.mint);
    else{text('−'+loss,x+(cover.length>1?17:34),458,cover.length>1?20:23,p.danger);glyph('heart',x+(cover.length>1?41:64),451,p.danger,cover.length>1?2:3)}
  });
}
// The escort order, or what it still needs while a stalker is on the way.
function escortNote(){
  const cover=stalkerCover(run,b,turning()),open=cover.includes('open');
  if(canTurn())return [turn?'UNDO ESCORT':'SEND ESCORT',
    cover.length?cover.length>1&&selection().count===3?'Stops 2 stalkers':'Stops '+(cover.length>1?'1':'the')+' stalker':
    selection().count===3?'Stops 2 hits':'Stops 1 hit',turn?p.mint:p.amber];
  if(!open||suspended&&!drill)return null;
  if(phase==='battle')return ['NO ESCORT','Guns can’t hit it',p.danger];
  if(run.escort!=null||!['ready','pick','spin'].includes(phase))return null;
  const pair=phase==='pick'&&row.some((_,i)=>prize(row,i).count>1);
  if(pair)return ['SEND ESCORT','Pick the pair first','#8b93b8'];
  if(phase==='pick'&&(run.spins||!used))return ['SEND ESCORT','Needs 2 of a kind','#8b93b8'];
  if(phase!=='pick'&&run.spins||phase==='spin')return ['SEND ESCORT','Spin 2 of a kind','#8b93b8'];
  return ['NO ESCORT',offers(run)[3].available?'Buy a spin in SHOP':'No spins left',p.danger];
}
// The flight of the escort before the order is final. SEND ESCORT and UNDO ESCORT move the ship back and forth.
function drawFlight(){
  const pick=selection(),from={x:centers[row.lastIndexOf(pick.type)],y:DECK},to={x:142,y:rise(147)};
  const open=stalkerCover(run,null,0).includes('open'),gone=reduced?1:Math.min(1,(clock-turnedAt)/520);
  if(open){
    // Corners around the threatened tug
    const safe=turn&&stalkerCover(run,null,turning()).every(s=>s==='covered'),beat=reduced||safe?0:Math.round(4*Math.sin(clock/160));
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const x=122+sx*(126+beat),y=MIDDLE+sy*(66+beat),color=safe?p.mint:p.danger;
      box(sx<0?x:x-27,sy<0?y:y-6,27,6,color);box(sx<0?x:x-6,sy<0?y:y-27,6,27,color);
    }
  }
  if(!canTurn()||!open&&!turn&&gone===1)return;
  const far=Math.hypot(to.x-from.x,to.y-from.y),move=reduced?0:clock/900*42%42;
  for(let d=20+move;d<far-60;d+=42){
    const t=d/far;
    box(grid(from.x+(to.x-from.x)*t),grid(from.y+(to.y-from.y)*t),9,6,turn?p.mint:p.amber);
  }
  const near=turn?ease(gone):1-ease(gone);
  if(!near)return;
  c.save();c.translate(Math.round(from.x+(to.x-from.x)*near),Math.round(from.y+(to.y-from.y)*near));c.scale(-1,1);ship(pick.type,0,0,6);c.restore();
  if(pick.count===3){
    // The bonus ship leaves the offer and joins the escort.
    c.save();c.translate(Math.round(1013+(142-1013)*near),Math.round(214+(101-214)*near));c.scale(-1,1);ship(starOf(run),0,0,5);c.restore();
  }
}
function drawGuard(){
  const note=escortNote();
  if(!note)return;
  const [name,detail,color]=note;
  box(8,484,232,86,color);box(12,488,224,78,p.shade);
  text(name,124,520,24,color);
  fit(detail,124,550,21,214,p.paper);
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
// Whether the order is countered, its effect and the counter
function orderInfo(order,ships,pod){
  if(order.name==='Aegis'){
    return [order.countered,'Enemies take half damage',order.countered?'Spare spin stops it':order.canBuy?'Buy 1 spin':'No spare spin'];
  }
  const left=afterPod(run,ships,pod),marked=left[order.target],lost=marked&&!marked.armor&&'Pod hits slot '+(order.target+1);
  if(order.name==='Blackout'){
    const guild=marked&&grounded(marked),safe=!marked||guild&&!lost;
    return [safe,'Rear guns jam for 5s',safe?marked?types[marked.type]+' stops it':'Rear row empty':jamBlocker(ships,pod)||'Pod hits slot 4'];
  }
  if(order.name==='Ram'){
    // The boss fires once before it rams
    const {damage}=volley(left,[{hp:1,boss:true}],1),safe=marked.plate||marked.armor>damage;
    return [safe,'If #1 falls · +80% speed',safe?'Slot 1 holds':lost||'Slot 1 needs '+(damage+1)+' armor'];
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
  const slot=ships.indexOf(t.target),name=t.name.toUpperCase();
  const crew={0:'Add fighters',1:'Add bombers'}[t.faction];
  const [title,hint]=t.faction!==undefined?[t.name==='Flak'?'DRONES −50%':'DAMAGE −25%',
    t.idle?'No drones in fleet':t.safe?factions[t.faction][0]+' stops it':crew+' '+t.points+'/'+needed(run)]:
    t.name==='Sniper'?t.target?[name+' · SLOT '+(slot+1)+' −'+t.damage,t.safe?'Armor holds':'Needs '+(t.damage+1)+' armor']:[name,'Rear row empty']:
    t.take?[name+' · −'+t.take+' CR','Spend credits first']:[name,'No credits to take'];
  return {...t,title,hint,slot,icon:['hit','shield','target','coin'][specialists.indexOf(t.name)],fix:t.name==='Thief'?'shop':t.name==='Sniper'?'fleet':undefined};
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
  hit:[9,42,28,127,28,42,72],
  warhead:[8,28,28,28,28,62,42],
  plate:[24,12,6,6,6,12,24],
  mine:[8,42,28,127,28,42,8],
  star:[8,8,127,62,28,54,99],
  bolt:[14,28,56,126,28,24,16],
  signal:[62,65,28,34,8,28,28],
  pod:[62,65,93,85,93,65,62],
  ram:[9,18,36,72,36,18,9],
  ghost:[28,62,107,127,127,127,85]
};
function glyph(name,x,y,color,size=4){
  symbols[name].forEach((bits,j)=>{
    for(let i=0;i<7;i++)if(bits&(64>>i))box(x+size*(i-3.5),y+size*(j-3.5),size,size,color);
  });
}
// The radar lists what the next battle brings. A ship in danger carries the same icon.
// New ships fly from the reels to the convoy one by one. The third of a kind pulls the other two in.
const FLY=360,FUSE=820;
function showJoin(list){joins=reduced||!list.length?null:{list,at:clock,rung:-1}}
function joining(){
  if(!joins)return null;
  let t=clock-joins.at;
  for(const [i,join] of joins.list.entries()){
    const span=FLY+(join.peers.length?FUSE:0);
    if(t<span)return {...join,t,i};
    t-=span;
  }
  return joins=null;
}
const partIcons=[,'warhead','plate'];
const bench=i=>392+i*66;
const berth=(ship,fleet)=>{
  const i=fleet.indexOf(ship);
  return i<berths?lift(position(i,Math.min(berths,fleet.length))):{x:bench(Math.min(i-berths,4)),y:90};
};
function drawJoin(join){
  const {ship:made,before,after,peers,t}=join,goal=berth(made,after),gone=ease(t/FLY);
  const x=join.x+(goal.x-join.x)*gone,y=DECK+(goal.y-DECK)*gone,fuse=(t-FLY)/FUSE;
  if(fuse<.4){
    const pull=ease(fuse/.4);
    for(const peer of peers){
      const from=berth(peer,before);
      ship(peer.type,from.x+(goal.x-from.x)*pull,from.y+(goal.y-from.y)*pull,5+peer.rank);
    }
    ship(made.type,x,y,6);
    return;
  }
  if(joins.rung<join.i){
    joins.rung=join.i;
    // A ship of rank 3 has merged twice.
    sound.merge(joins.list.slice(0,join.i).reduce((n,{ship})=>n+ship.rank-1,0),made.rank-1);
  }
  const grow=(fuse-.4)/.6;
  ship(made.type,goal.x,goal.y,5+made.rank+Math.round(3*(1-ease(grow*2))),false,true);
  ring(goal.x,goal.y,50+130*ease(grow),38+96*ease(grow),p.amber,grow);
  text(title(made).toUpperCase(),goal.x,goal.y+(goal.y<120?50:68),26,p.amber);
}
// Ships beyond the first six wait above the fleet and do not fight.
function drawReserve(fleet,join){
  const waiting=fleet.slice(berths);
  if(!waiting.length||drill||arriving())return;
  text('RESERVE',300,97,19,p.amber);
  waiting.slice(0,5).forEach((s,i)=>{if(!join?.peers.includes(s))portrait(s.type,bench(i),90,2,s.rank>1)});
  if(waiting.length>5)text('+'+(waiting.length-5),bench(5)-8,97,19,p.amber);
}
// A picture of a ship without its engine
function portrait(type,x,y,scale,elite=false){
  const sprite=hullTexture(type,elite),w=sprite.width*scale,h=sprite.height*scale;
  c.drawImage(sprite,Math.round(x-w/2),Math.round(y-h/2),w,h);
}
// The middle of the field shows what the red button brings.
function drawOffer(){
  if(phase!=='pick'||!offer)return;
  const x=872,{type,count,bonus,merges,waiting,benched}=offer,low=merges.length>1?492:406;
  box(x-192,174,384,low-174+(benched?30:0),'#090d24d9');
  if(benched)fit('FLEET FULL · '+benched.toUpperCase()+' TO RESERVE',x,low+12,20,380,p.danger);
  if(!count&&!bonus)return text('NO PAIR',x,302,30,p.amber);
  const line=[...Array(count).fill(type),...bonus?[starOf(run)]:[]];
  line.forEach((id,i)=>portrait(id,x+(i-(line.length-1)/2)*94,214,line.length>3?2:3));
  fit('+'+groupName(offer,false).toUpperCase()+(bonus?' +1 '+starName().toUpperCase():''),x,270,27,370,bonus?p.amber:p.paper);
  fit(jobs[type],x,300,20,370,p.ice);
  merges.slice(0,2).forEach((made,i)=>{
    const y=342+i*86;
    for(let n=0;n<3;n++)portrait(made.type,x-150+n*66,y,2,made.rank>2);
    text('→',x+44,y+10,32,p.amber);
    portrait(made.type,x+128,y,3,true);
    fit('3 MERGE INTO 1 '+title(made).toUpperCase(),x,y+50,20,370,p.amber);
  });
  if(!merges.length)text(waiting+'/3 TO MERGE',x,362,22,p.amber);
}
// Notes after a step, one part per line
function drawNews(){
  if(phase!=='ready'||arriving()||suspended)return;
  const words=news||(run.wave===1&&!run.draws&&law(run).rule)||'';
  let y=286;
  words.split('   /   ').filter(Boolean).forEach((part,i)=>{y=wrap(part,872,y,i?21:26,370,i?p.paper:p.amber)+8});
}
function forecast(){
  const view=battle(run),notes=forecastNotes(view);
  drawEnemies(view.enemies);
  const marked={};
  for(const {icon,safe,slot} of notes)if(!safe&&view.units[slot]){
    const {x,y}=lift(view.units[slot]),shift=marked[slot]=(marked[slot]??-1)+1;
    glyph(icon,x+100+shift*40,y-1,p.danger);
  }
}
function drawRadar(){
  const fighting=phase==='battle',foes=fighting?b.enemies.filter(e=>e.hp>0).length:['ready','pick','spin'].includes(phase)?encounter(run).length:0;
  const notes=['ready','pick'].includes(phase)&&!suspended&&!arriving()?forecastNotes(battle(run)):[];
  if(notes.length)box(118,DECK+60,268,150,'#00251bec');
  const pitch=notes.length>2?48:64;
  notes.forEach(({icon,safe,title,hint},i)=>{
    const y=DECK+78+i*pitch;
    glyph(safe?'check':icon,138,y+3,safe?p.mint:p.danger);
    label(title,160,y,20,safe?p.mint:p.paper,222);
    label(hint,160,y+22,20,safe?p.mint:p.amber,222);
  });
  if(fighting&&!suspended)drawAlert();
  box(132,842,235,38,'#00251b');
  if(foes)text(foes+(foes===1?' ENEMY':' ENEMIES'),251,870,26,p.mint);
}
// Most urgent first. The radar has room for three.
function forecastNotes(view){
  const notes=[],{order,pod,units}=view,attacker=view.enemies[0];
  if(order){
    const [safe,,hint]=orderInfo(order,units,pod);
    notes.push({safe,icon:{Ram:'ram',Blackout:'bolt',Aegis:'shield'}[order.name],title:{Ram:'RAM',Blackout:'GUNS JAM',Aegis:'BOSS SHIELD'}[order.name]+' AT '+order.tick/30+'s',hint,slot:order.target,fix:order.name==='Aegis'?'shop':'fleet'});
  }
  if(pod){
    const safe=pod.screen>=0||pod.rescue;
    // A Warden about to be promoted can still become a Rampart
    const pending=units.some(s=>s.type===7&&s.rank>1&&s.path===undefined);
    notes.push({safe,icon:'pod',title:'POD HITS SLOT '+(pod.victim+1),slot:pod.victim,fix:'fleet',
      hint:pod.screen>=0?types[units[pod.screen].type]+' blocks it':pod.rescue?'Engineer repairs it':pending?'Needs a Rampart':
        !frigates()?(pod.engineer>=0?'Turn on rescue':'Ship is disabled'):
        pod.victim>2?'Frigate to slot '+(pod.lane+1):'Put behind a frigate'});
  }
  const special=threatInfo(afterPod(run,units,pod));
  if(special)notes.push(special);
  const breacher=run.perks.includes(8);
  if(attacker.plates)notes.push({safe:breacher,icon:'shield',title:'GLASS · '+attacker.plates+' HITS',hint:breacher?'Breacher breaks 2':'Fighters break it'});
  if(attacker.swarm)notes.push({icon:'ram',title:'FAST SWARM',hint:'Bombers hit groups'});
  else if(attacker.armored&&!order)notes.push({safe:breacher,icon:'shield',title:'ARMORED',hint:breacher?'Breacher helps':'Bombers, frigates'});
  return notes.slice(0,3);
}
function highlightText({type,rank,count,part}){
  const name=title({type,rank});
  return part===0?types[type]+' escort · saved the convoy in wave '+count:
    part===1?name+' · warhead · '+count+(count===1?' enemy':' enemies')+' hit in 1 shot':name+' · shield plate · blocked '+count+' damage';
}
function recap(){
  const {stats,rows}=report(),best=phase==='end'&&highlight(run),low=run.hull?0:-60;
  if(best)rows.unshift([highlightText(best),p.amber]);
  box(790,210,760,154+low+48*rows.length,'#090d24f5');
  box(790,210,760,4,p.ice);
  text(run.hull?run.wave===waveCount?'CONVOY SAVED':'WAVE '+run.wave+' CLEAR':'CONVOY LOST',1170,262,34,run.hull?p.ice:p.danger);
  stats.forEach(([icon,words,color],i)=>{
    const x=1170+(i-(stats.length-1)/2)*(stats.length>2?230:320);
    glyph(icon,x-(words.length>4?86:44),318,color);
    text(words,x+(words.length>4?18:14),328,28,color);
  });
  rows.forEach(([words,color],i)=>{
    const y=384+low+44*i,hero=best&&!i;
    if(hero)portrait(best.type,848,y-8,2,best.rank>1);
    fit(words,hero?1210:1170,y,24,hero?640:725,color);
  });
}
// The numbers and notes of the last battle
function report(){
  const kept=run.hull&&!b.damage&&run.wave<waveCount?b.banked||0:0;
  const stats=run.hull?[
    ['heart',b.damage?'−'+b.damage:'No damage',b.damage?p.danger:p.mint],
    ['coin','+'+b.pay,p.amber]
  ]:[];
  if(kept)stats.push(['spin','+'+kept,p.ice]);
  const details=[];
  if(b.repaired)details.push('Repaired '+b.repaired);
  if(b.salvage!==undefined)details.push(types[b.salvage]+' joins');
  if(b.stolen)details.push('Thief took '+b.stolen+' CR');
  if(phase==='end')details.push('Wave '+run.wave,run.kills+' kills','Seed '+run.seed);
  const rows=[];
  if(details.length)rows.push([details.join(' · '),p.paper]);
  if(b.stalkerHits){
    const many=b.stalkerHits>1;
    rows.push([(many?b.stalkerHits+' stalkers':'A stalker')+' hit for '+b.breaches.Stalker+'. '+
      (b.prevented?'Each escort stops 1 hit.':'SEND ESCORT stops '+(many?'them.':'it.')),p.amber]);
  }
  if(award)rows.push([award,p.amber]);
  return {stats,rows};
}
function field(now){
  const [dx,dy]=shake(now),push=surge(),wrecked=b?.fx.find(f=>f.body===6),lost=b?.done&&!run.hull&&!suspended;
  box(0,60,1672,DECK-60,p.space);
  c.save();c.translate(dx,dy);
  heavens(now);
  // Tug and its illuminated habitation rings. A breach shakes it and shows the hull lost.
  c.save();c.translate(Math.round(push*26),0);
  const since=b&&struck?now-struck.at:Infinity,hurt=since<260;
  c.save();
  if(hurt&&!reduced)c.translate(Math.round(Math.sin(since/16)*7*(1-since/260)),0);
  if(!lost||wrecked?.age<BLAST){
  // Drawn around 0,0 and a fifth larger than its numbers
  c.save();c.translate(24,MIDDLE);c.scale(1.2,1.2);c.translate(-24,-277);
  trail(70,277);
  box(32,240,126,77,p.shade);box(36,250,103,54,hurt?p.danger:p.ice);
  for(let x=45;x<140;x+=22){
    box(x,232,13,91,'#474779');box(x+2,235,7,88,p.paper);
    box(x+13,258,8,31,p.amber);
  }
  c.restore();
  ship(6,188,MIDDLE,8,hurt);
  }
  c.restore();
  if(since<1300)text('−'+struck.loss,142,252-Math.round(Math.min(1,since/300)*14),44,p.danger);
  const escort=b?b.escort:run.escort;
  if(escort!=null){
    const near=reduced?1:ease((clock-escortAt)/520);
    c.save();c.translate(Math.round(escortFrom+(142-escortFrom)*near),Math.round(DECK+(rise(147)-DECK)*near));c.scale(-1,1);ship(escort,0,0,6);c.restore();
    const backup=b?b.escortCarrier:run.escortCarrier;
    if(backup){
      c.save();c.translate(142,101);c.scale(-1,1);ship(starOf(run),0,0,5);c.restore();
    }
    text(backup?'2 ESCORTS':'1 ESCORT',142,226,21,p.mint);
  }
  if(phase==='pick')drawFlight();
  const met=b&&blocked?now-blocked.at:Infinity;
  if(met<1300)text('BLOCKED'+(blocked.count>1?' ×'+blocked.count:''),244,122-Math.round(Math.min(1,met/300)*14),28,p.mint);
  c.restore();
  drawCover();drawGuard();
  c.save();c.translate(Math.round(push*34),0);
  const join=b?null:joining(),fleet=join?join.before:run.fleet;
  const ships=b?b.units:fleet.slice(0,berths);
  ships.forEach((s,i)=>{
    if(b&&!s.armor||join?.peers.includes(s))return;
    const pos=lift(b?s:position(i,ships.length));
    if(b&&b.tick<s.jammedUntil){
      text('JAM '+Math.ceil((s.jammedUntil-b.tick)/30)+'s',pos.x,pos.y-46,20,p.danger);
    }
    trail(pos.x,pos.y,push);
    ship(s.type,pos.x,pos.y,5+s.rank);
    if(b?s.warhead||s.plate:s.part)drawPart(s.part,pos.x,pos.y);
    if(b){
      box(pos.x-40,pos.y+48,80,6,p.shade);
      box(pos.x-40,pos.y+48,80*s.armor/armor(s),6,p.mint);
    }
    if(!b&&!arriving()){
      // A pair waits for its third ship
      const pair=twins(s)===2;
      text(title(s),pos.x-(pair?22:0),pos.y+66,20,p.paper);
      if(pair)text('2/3',pos.x+title(s).length*6+8,pos.y+66,20,p.amber);
    }
    if(s.rank>1&&!(b&&b.tick<s.jammedUntil))text('★'.repeat(s.rank-1),pos.x,pos.y-46,21,p.amber);
  });
  if(!b)drawReserve(fleet,join);
  if(join)drawJoin(join);
  c.restore();
  if(b){
    if(b.pod&&b.tick<b.pod.impact){
      const {source,victim,screen,impact}=b.pod;
      const from=lift(b.enemies[source]),to=lift(b.units[screen>=0?screen:victim]),t=b.tick/impact;
      const x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t;
      box(x-17,y-8,34,16,p.danger);box(x-12,y-4,17,8,p.paper);box(x+17,y-3,26,6,p.amber);
    }
    for(const t of b.tracers){
      c.strokeStyle=t.repair?p.mint:t.hue===undefined?p.danger:colors[t.hue];c.lineWidth=4;c.beginPath();c.moveTo(t.from.x,rise(t.from.y));
      c.lineTo(t.to.x,rise(t.to.y));c.stroke();
    }
    for(const m of b.mines)text('✦',m.x,rise(m.y),26,p.amber);
    drawEnemies(b.enemies);drawDesigns();
    const drones=b.shots.reduce((n,s)=>n+(s.type===4),0);
    crowded=drones>(crowded?45:75);
    for(const s of b.shots){
      if(s.type===4&&!s.warhead){
        // Drones keep the spread of their launch. A big swarm shows one in four, picked by launch time.
        if(crowded&&((b.tick-s.age)*3+Math.round(s.offset/25))%4)continue;
        ship(0,s.x+s.offset*.45+Math.sin(s.age*.4+s.offset)*5,rise(s.y),2);
      }
      else {
        const a=Math.atan2(rise(s.target.y)-rise(s.y),s.target.x-s.x);
        c.save();c.translate(s.x,rise(s.y));c.rotate(a);
        if(s.warhead)drawWarhead(0,0);
        else{box(-30,-3,31,6,colors[s.type]);box(-13,-1,18,3,'white')}
        c.restore();
      }
    }
    for(const f of b.fx)explosion(lift(f));
    drawFeat(now);
    c.restore();
  }else{
    c.restore();
    if(!arriving()){
      c.save();c.translate(Math.round((1-settling())*760),0);forecast();c.restore();
    }
    drawOffer();if(!join)drawNews();
    heading();introduce(now);
  }
  if(b?.done&&!drill&&resultShown()&&(phase==='end'||phase==='report'&&!choiceNext())){
    c.save();c.translate(Math.round((1-resultShown())*980),35);recap();c.restore();
  }
  box(0,0,1672,62,p.space);
  text('WAVE '+run.wave+'/'+waveCount+(menuButton.disabled?'':' ▾'),122,41,24,p.ice);
  text('FLEET '+ships.length+'/'+berths+(run.fleet.length>6?' +'+(run.fleet.length-6):'')+(manifest.disabled?'':' ▾'),366,41,24,run.fleet.length>6?p.amber:p.paper);
  text((shop.disabled?'':'SHOP ')+run.credits+' CR'+(shop.disabled?'':' ▾'),642,41,24,p.amber);
  paintSpeaker();
  text('▶ '+speed+'×',1134,41,25,p.mint);
  text('HULL',1280,41,23);
  for(let i=0;i<12;i++)box(1340+i*26,20,21,23,i<run.hull?p.mint:p.shade);
}
// During a battle the radar reports what happens.
function drawAlert(){
  let lines=[];
  if(b.events.length&&b.tick<160)lines=[b.events.at(-1)];
  if(b.prevented)lines=['Escort stopped '+b.prevented+' damage'];
  if(b.order&&b.tick<b.order.tick+65)lines=b.order.result?[b.order.result]:[b.order.name+' in '+((b.order.tick-b.tick)/30).toFixed(1)+'s',orderInfo(b.order,b.units)[1]];
  if(!lines.length)return;
  box(118,DECK+60,268,150,'#00251bec');
  let y=DECK+(lines.length>1?92:108);
  lines.forEach((line,i)=>{y=wrap(line,251,y,21,262,i?p.amber:p.paper)+10});
}
// The three steps of a round. Every spin belongs to the first one, so the light never moves back.
function drawSteps(){
  box(0,STEPS,1672,59,p.space);
  if(phase==='end'){
    const x=836-chipWidth/2;
    box(x,STEPS+4,chipWidth,50,p.amber);box(x+3,STEPS+7,chipWidth-6,44,p.shade);
    return text('RETRY [R]',836,STEPS+38,25,p.amber);
  }
  const now=phase==='choice'?b?2:0:{ready:run.spins?0:1,spin:0,pick:0,battle:1,report:2}[phase];
  const early=!radar.disabled,bonus=2*Math.min(2,run.spins);
  const left=now?'':' · '+(run.spins?run.spins+(run.spins>1?' SPINS':' SPIN')+' LEFT':phase==='choice'?'NO SPINS LEFT':'LAST SPIN');
  ['GET SHIPS'+left,'FIGHT','REWARD'].forEach((name,i)=>{
    const [x,wide]=chips[i],on=i===now,open=i===1&&early;
    if(i)text('›',x-10,STEPS+40,34,'#48627e');
    if(on)box(x,STEPS+4,wide,50,p.amber);
    else if(open){box(x,STEPS+4,wide,50,p.amber);box(x+3,STEPS+7,wide-6,44,p.shade)}
    text((i+1)+' '+(open?name+' NOW +'+bonus+' CR':name),x+wide/2,STEPS+38,25,on?p.space:open?p.amber:'#8b93b8');
  });
}
// The cable runs from the towed symbol to the first reel, where the ship waits for the next spin.
function drawTow(){
  const y=DECK+43,first=centers[0];
  if(phase==='pick')centers.forEach((x,i)=>{
    if(!canTow(i)||towed!==null&&towed!==i)return;
    const on=towed===i;
    box(x-60,y-15,120,29,on?p.mint:p.shade);if(!on)box(x-60,y+12,120,3,p.mint);
    text(on?'UNDO':'TOW',x,y+7,21,on?p.space:p.mint);
  });
  const waiting=phase==='pick'?towed===null?null:row[towed]:phase==='ready'?run.tow:null;
  if(waiting==null)return;
  if(phase==='pick'&&towed)for(let x=first+100,end=centers[towed]-66;x<end;x+=21){
    const step=reduced?0:clock/50%21;
    if(x+step<end)box(grid(x+step),y-3,12,6,p.mint);
  }
  const wide=towed===0?0:196;
  if(!wide)return;
  box(first-98,y-17,wide,33,p.shade);box(first-98,y+13,wide,3,p.mint);
  portrait(waiting,first-66,y-2,1);text('NEXT SPIN',first+26,y+6,21,p.mint);
}
// The reel window shows one ship at a time.
function reels(now){
  const top=DECK+61,tall=125;
  const reward=selection(),picking=phase==='pick';
  const diverted=turn?row.lastIndexOf(reward.type):-1;
  box(533,DECK+32,530,21,'#221e23');
  centers.forEach((x,i)=>{
    const moving=phase==='spin'&&!held[i]&&signs[i]!=='tow';
    const shift=moving&&!reduced?Math.max(0,1-(now-spun)/(440+i*155))**2*9:0;
    c.save();c.beginPath();c.roundRect(x-96,top,192,tall,16);c.clip();
    for(let j=Math.floor(shift)-1;j<=Math.floor(shift)+2;j++){
      const id=j===0?row[i]:enlist(run,(row[i]+j+15)%5),y=top+63+Math.round((j-shift)*126);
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
    const shade=c.createLinearGradient(0,top,0,top+tall);
    for(const [a,col] of [[0,'#2b170cb0'],[.2,'#67300400'],[.88,'#67300400'],[1,'#241205b0']])shade.addColorStop(a,col);
    c.fillStyle=shade;c.fillRect(x-96,top,192,tall);c.restore();
    // The reels that TAKE leaves behind go dark.
    const open=choosing(),chosen=open||!alone(reward)&&(reward.type===row[i]||row[i]===5),again=respinning();
    const idle=phase==='ready'&&!run.spins||['battle','report','end','choice'].includes(phase);
    if(idle||picking&&(again?!held[i]:!chosen)){
      c.save();c.beginPath();c.roundRect(x-96,top,192,tall,16);c.clip();box(x-96,top,192,tall,'#1b0f0a8c');c.restore();
    }
    const sign=picking&&signs[i],lights=picking&&!again&&!open&&chosen&&signs[3]===2;
    if(lights){c.strokeStyle=p.amber;c.lineWidth=7;c.beginPath();c.roundRect(x-94,top+2,188,tall-4,14);c.stroke()}
    if(sign){box(x-92,DECK+31,184,24,p.shade);fit(sign==='tow'?'TOWED':gear(run,sign)[0].toUpperCase(),x,DECK+50,21,176,p.amber)}
    else if(picking&&!again&&!open&&chosen&&i!==diverted){box(x-53,DECK+35,106,14,p.amber);box(x-45,DECK+39,90,4,'white')}
    const locked=held[i]&&(picking||phase==='spin');
    box(x-63,866,126,39,locked?p.amber:'#f6deb7');
    text(locked?'HELD':picking&&!used&&!lastPick()?'HOLD '+(i+1):'—',x,894,22,p.space);
  });
  drawTow();
  drawRadar();
  box(1415,DECK+130,188,70,'#ac2124');
  fit({choice:'PICK',ready:run.spins?'SPIN':'FIGHT',pick:respinning()?'RESPIN':alone(reward)?'SKIP':'TAKE',spin:'···',battle:'···',report:'NEXT',end:'NEW RUN'}[phase],1509,DECK+180,42,184);
  drawSteps();
}
function draw(now){
  readPad();
  passTime(Math.min(150,now-previous));
  if(phase==='spin'&&!menu.open&&now-spun>(reduced?40:915)){phase='pick';held=[];update()}
  if(phase==='ready'&&!frozen()&&!joining()&&!arriving())promote();
  if(phase==='battle'&&!mixer.open&&!menu.open){
    const before={tick:b.tick,damage:b.damage,prevented:b.prevented,resolved:!!b.order?.result,part:b.part};
    elapsed+=Math.min(150,now-previous)*speed*pace();
    while(elapsed>=1000/30&&!b.done){tick(run,b);elapsed-=1000/30}
    // Hits or blocks that land close together show their total
    if(b.damage>before.damage)struck={at:now,loss:b.damage-before.damage+(struck&&now-struck.at<1300?struck.loss:0)};
    if(b.prevented>before.prevented)blocked={at:now,count:blocked&&now-blocked.at<1300?blocked.count+1:1};
    if(b.part!==before.part)feat={...b.part,b,at:now};
    if(b.tick!==before.tick)sound.combatFrame(b,before);
    if(b.done){
      endedAt=clock;
      if(!run.hull&&!drill){
        b.fx.push({x:188,y:277,color:p.danger,size:3,body:6,age:0,life:66});
        sound.rupture();
      }
      b.finale=b.fx.some(f=>f.size===3);
      sound.finish(run);
      phase=run.hull&&run.wave<waveCount?'report':'end';
      news=phase==='report'?'Wave '+run.wave+' clear.':(run.hull?'Convoy escaped. ':'Convoy lost. ')+run.kills+' kills.';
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
  if(phase==='report'&&choiceNext()&&!frozen()&&resultShown()===1)between();
  previous=now;
  c.drawImage(art,0,DECK);
  c.save();c.beginPath();c.rect(0,0,1672,DECK);c.clip();field(now);c.restore();
  reels(now);guidePaint(now);
  requestAnimationFrame(draw);
}
main.addEventListener('click',e=>{
  const el=e.target.closest('button');
  if(el&&!suspended&&!menu.open&&!mixer.open&&![menuButton,speakerButton].includes(el)&&!el.closest('#captains'))started=true;
  if(el&&!locks.includes(el)&&![guard,radar,action].includes(el))sound.notes([520],.03,.065);
},true);
art.onload=()=>{c.imageSmoothingEnabled=false;makeSky();resumeGame();requestAnimationFrame(draw)};
