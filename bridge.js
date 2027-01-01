const art=new Image(), canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const main=document.querySelector('main'), output=document.querySelector('output');
const p=look.palette, centers=[575,793,1009,1221];
// The cockpit starts at DECK. The steps stand above it, and the field fills the rest.
const DECK=636,STEPS=DECK-59;
// The rules place ships around y 277. The screen spreads them over the taller field.
const MIDDLE=322,rise=y=>MIDDLE+(y-277)*1.22,lift=o=>({...o,...o.at,y:rise((o.at||o).y)});
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const seedOf=()=>crypto.getRandomValues(new Uint32Array(1))[0]%100000;
const params=new URLSearchParams(location.search);
let run=start(params.has('seed')?Number(params.get('seed'))>>>0:seedOf());
let preferred=null,towed=null;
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
// Painted icons for rewards and the shop, in the colors and the outline of the ships
const badgeInk={W:'#fff9e9',H:'#9daacc',S:'#434370',D:'#191633',R:'#ff5746',P:'#99243f',O:'#ffe14d',A:'#ffb52e',B:'#a85a1c',C:'#87ffff',G:'#1b95b8',V:'#7d4df0'};
const badges={
  mine:['      H','H    HWH    H',' HH SSSSS HH','  SSWWHHSSS','  SWWHHHSSD',' SWWHRRRHSSD','HWWHHROPHSSWH',' SHHHRPPSSSD','  SHHHSSSDD','  SSSSSSDDD',' HH DDDDD HH','H    HWH    H','      H'],
  star:[' WWWWWWWWWWW','WWWWWWWWWWWWH','WWWWWWVWWWWWH','WWWWWVVVWWWWH','WWWWWVVVWWWWH','WVVVVVVVVVVVH','WWVVVVVVVVVWH','WWWVVVVVVVWWH','WWWVVVVVVVWWH','WWVVVVWVVVVWH','WWVVWWWWWVVWH','WWWWWWWWWWWWH',' HHHHHHHHHHH'],
  again:['    CCCCC  C','  CCCCCCCCCC',' CCCC   CCCC',' CCC   CCCCC','CCC','CCC','','          GGG','          GGG',' GGGGG   GGG',' GGGG   GGGG',' GGGGGGGGGG',' G  GGGGG'],
  spin:['  SSSSSSSSS   RR',' SHHHHHHHHHS  RP','SHHHHHHHHHHHS H','SWWWSWWWSWWWS H','SWAWSWAWSWAWS H','SAAASAAASAAAS H','SWAWSWAWSWAWS H','SWWWSWWWSWWWSHH','SHHHHHHHHHHHSS','SHOOOOOOOOOHS','SHHHHHHHHHHHS','SSSSSSSSSSSSS','DDDDDDDDDDDDD'],
  heart:['  RRR   RRR','RRRRRR RRRRRR','RWWRRRRRRRRRP','RWRRRWWWRRRRP','RRRRRWWWRRRRP','RRRWWWWWWWRRP','RRRWWWWWWWRRP',' RRRRWWWRRRP',' RRRRWWWRRRP','  RRRRRRRRP','   RRRRRRP','    RRRRP','     RRP'],
  bolt:['      OOOOO','     OOOOA','    OOOOA','    OOOA','   OOOOOOO','  OOOOOOOA','     OOOA','    OOOA','    OOA','   OOA','   OA','  OA','  A'],
  target:['      W','    RRWRR','  RRR   RRP','  R       P',' RR  RRR  RP',' R  RRRRP  P','WWW RRWRP WWW',' R  RRRRP  P',' RR  RPP  RP','  R       P','  RRR   RPP','    RPWPP','      W'],
  coin:['    OOOOO','  OOOAAAOOO',' OOAAAAAAABB',' OAAAOOOOABB','OOAAOOAAAAABB','OAAAOAAAAAABB','OAAAOAAAAAABB','OAAAOAAAAAABB','OAAAOOAAAAABB',' OAAAOOOOABB',' BAAAAAAAABB','  BBAAAAABB','    BBBBB']
};
function badge(name){
  const rows=badges[name],el=document.createElement('canvas'),g=el.getContext('2d');
  el.width=Math.max(...rows.map(row=>row.length))+2;el.height=rows.length+2;
  for(const line of [true,false])rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
    if(ch===' ')return;
    g.fillStyle=line?'#0c0824':badgeInk[ch];
    if(line)g.fillRect(x,y,3,3);else g.fillRect(x+1,y+1,1,1);
  }));
  return el.toDataURL();
}
// The picture of a choice: a hull, an enemy or a painted icon
const artwork=icon=>badges[icon]?badge(icon):foePicture(icon)||picture(icon);
// The name of the third step while a choice is open
let asking='';
// A description reads 'cost|gain' and then, on a new line, what only the selected choice shows.
function choose(title,items,apply,scene,step='REWARD'){
  phase='choice';asking=step;update();
  panel.replaceChildren();
  panel.ariaLabel=title;panel.className='';
  const heading=document.createElement('h2');
  heading.textContent=title;panel.append(heading);
  const recent=strip;strip=null;
  if(recent)panel.prepend(recent);
  if(scene)panel.append(scene);
  for(const [name,desc,id,locked,icon] of items){
    const button=document.createElement('button');
    button.className='option';button.ariaLabel=name;button.disabled=!!locked;
    button.textContent=name;
    const sub=document.createElement('small');
    const [first,...more]=(desc.includes('\n')?desc:desc.replace(/\. /,'.\n')).split('\n');
    const say=(words,name)=>{
      const span=document.createElement('span');span.textContent=words.replace(/\.$/,'');span.className=name;sub.append(span);
    };
    const [cost,gain]=first.split('|');
    if(gain===undefined)say(first,'');
    else{if(cost)say(cost,'bad');say(gain,'good')}
    if(more.length)say(more.join(' '),'more');
    if(items.some(item=>item[4]!==undefined)){
      const image=document.createElement(icon===undefined?'i':'img');
      if(icon!==undefined){image.src=artwork(icon);image.alt='';if(['pod','plates','stalker'].includes(icon))image.className='foe'}
      button.classList.add('hulls');button.prepend(image);
    }
    button.append(sub);button.ariaDescription=desc.replace(/^\|/,'').replace(/[|\n]/g,'. ');
    button.onclick=()=>{panel.close();apply(id)};
    panel.append(button);
  }
  present();guidePanel();
  if(recent)pressGuard();
}
// This screen opened by itself, so a press meant for the battle must not pick anything.
function pressGuard(){
  const open=[...panel.querySelectorAll('button:enabled')];
  for(const el of open)el.disabled=true;
  setTimeout(()=>{for(const el of open)el.disabled=false;if(panel.open&&open[0]?.isConnected)focusNext()},350);
}
// The control that the next press should reach. SKIP is never it.
function focusNext(or='button:enabled:not(#skip)'){
  (panel.querySelector('button.target:enabled')||panel.querySelector(or))?.focus();
}
// A row under a resting mouse stays unlit until the mouse moves.
function present(){root.classList.add('parked');panel.showModal()}
// Escape and the B button press the close button of a dialog. A choice has none.
function dismiss(){panel.querySelector('[data-close]')?.click()}
// The mouse selects the choice under it, so one choice at a time shows its second line.
panel.addEventListener('pointermove',e=>{
  const row=e.pointerType==='mouse'&&e.target.closest('.option:enabled');
  if(row&&row!==document.activeElement&&panel.querySelector('.more'))row.focus();
});
panel.oncancel=e=>{e.preventDefault();dismiss()};
// The first merge of each type asks how every ship of that type fights.
const upgradable=()=>run.fleet.find(s=>s.rank>1&&upgrade(run,s)===undefined);
function promote(then=()=>{phase='ready';update()}){
  const next=upgradable();
  if(!next)return false;
  const id=next.type;
  choose('PICK 1 UPGRADE   /   ALL YOUR '+evolved[id].toUpperCase()+'S',paths[id].map((pair,i)=>[...pair,i]),i=>{
    run.branches[id]=i;then();
  },mergeScene(id));
  return true;
}
function deploy(){
  joins=null;
  if(promote(deploy))return;
  sound.launch();b=battle(run);struck=blocked=null;phase='battle';elapsed=0;launchAt=clock;endedAt=NEVER;update();
}
const emblems=['mine',4,'star','again',2,4,'heart','bolt',1,0,'target','coin'];
// The result of the battle, shown above the choice that follows it
let strip=null;
function reportStrip(){
  const {stats,rows}=report(),units={coin:' CR',spin:' spin'};
  const el=document.createElement('div'),name=document.createElement('b');
  el.className='report';name.textContent='WAVE '+run.wave+' CLEAR';el.append(name);
  for(const [icon,value,color] of stats){
    const stat=document.createElement('span'),image=document.createElement('img');
    image.src=picture(icon,false,color);image.alt='';stat.style.color=color;
    const line=value+(units[icon]||(b.damage?' hull':''))+(icon==='spin'&&b.banked>1?'s':'');
    stat.append(image,line);el.append(stat);
  }
  el.append(document.createElement('i'));
  for(const [line,,hull] of rows){
    const note=document.createElement('small');
    if(hull!==undefined){const image=document.createElement('img');image.src=picture(hull);image.alt='';image.className='hull';note.append(image)}
    note.append(line);el.append(note);
  }
  return el;
}
const choiceNext=()=>run.wave%2===0&&options(run).length>0||draftOpen(run)||eventAt(run)!==null||routeChoices(run).length>0;
function between(){
  strip=reportStrip();
  if(run.wave%2===0&&options(run).length){
    return choose('PICK 1 REWARD   /   IT LASTS THE WHOLE RUN',options(run).map(id=>[...gear(run,id),id,false,emblems[id]===4?starOf(run):emblems[id]]),id=>{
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
  if(!ids.length){strip=null;nextWave(run);return dock()}
  sound.speak('fork');
  let lesson;
  if(!metEnemies.has('threat')){
    meetEnemy('threat');
    lesson=document.createElement('p');lesson.textContent='The next 3 waves bring 1 extra threat. You pick it, and it pays you.';
  }
  choose('WAVES '+(run.wave+1)+'–'+(run.wave+3)+'   /   PICK A THREAT AND ITS PAY',ids.map(id=>[routes[id][0],'|'+routes[id][2]+'\n'+routes[id][1],id,false,['pod','plates','stalker'][id]]),id=>{
    pickRoute(run,id);nextWave(run);
    dock(routes[id][0]+'   /   '+routes[id][2]);
  },lesson,'THREAT');
}
function pickDesign(){
  choose('NEW SHIP FOR YOUR SPINS   /   PICK 1',[
    ...designs.map(id=>[types[id],jobs[id]+'\nReplaces '+types[retired(run,id)]+'s in your spins. You keep yours',id,false,id]),
    ['No new ship','Your spins stay as they are',null,false,'spin']
  ],id=>{
    const changed=draft(run,id);
    nextWave(run);
    dock(changed?types[id]+'s   /   They come up in your spins now. '+types[retired(run,id)]+'s no longer do.':'');
  },undefined,'NEW SHIP');
}
// The shop is the last step of a round. The convoy travels on when it closes.
let docked=null;
function dock(note=''){
  b=null;held=[];phase='ready';
  if(!offers(run).some(offer=>offer.available))return arrive(note);
  docked={note};news='';sound.reset();update();
  openShop();pressGuard();
}
panel.addEventListener('close',()=>{
  if(!docked||panel.open)return;
  const {note}=docked;docked=null;arrive(note);
});
function ready(){
  sound.reset();sound.forecast(run);still();
  phase='ready';b=null;struck=blocked=joins=docked=preferred=null;held=[];signs={};news=award='';update();
}
// A press during a merge ends the animation. The upgrade choice comes before any other screen.
function finishMerge(){
  const merging=!!joins&&phase==='ready';
  joins=null;
  return merging&&promote();
}
// Says where a hired ship goes when the six places are full
function hireNote(){
  if(run.stock.includes(0))return '';
  const next=structuredClone(run);
  recruit(next,[hireType(run)],0);
  return next.fleet.length>Math.max(berths,run.fleet.length)?'. Goes to your reserve':'';
}
const shop=button('Shop',492,0,300,60,()=>openShop());
function openShop(){
  if(phase!=='ready'||finishMerge())return;
  panel.ariaLabel='Shop';panel.className='shop';
  function refresh(){
    const purse=[['coin',run.credits+' CR',p.amber],['spin',run.spins+(run.spins===1?' spin':' spins')+(docked?' next wave':' left'),p.ice]];
    panel.innerHTML='<h2 class="purse">SHOP'+purse.map(([icon,words,color])=>'<span style="color:'+color+'"><img src="'+picture(icon,false,color)+'" alt="">'+words+'</span>').join('')+'</h2>';
    offers(run).forEach(({name,cost,desc,available,bought,why},i)=>{
      const el=document.createElement('button');
      el.className='option';el.disabled=!available;el.ariaLabel=name;el.ariaDescription=cost+' credits. '+desc;
      const price=document.createElement('em'),detail=document.createElement('small');
      price.textContent=cost+' CR';price.className=bought||cost<=run.credits?'':'short';
      detail.textContent=(bought?'✓ Bought':why||(i?desc:desc+hireNote())).replace(/\.$/,'');detail.className=bought?'active':'';
      const image=document.createElement('img'),perk=emblems[run.stock.includes(4)?run.perks.at(-1):options(run)[0]];
      image.src=artwork([hireType(run),hireType(run),'heart','spin',perk===4?starOf(run):perk][i]);image.alt='';
      el.textContent=name;el.prepend(image);el.append(price,detail);
      el.onclick=()=>{
        if(!buy(run,i))return;
        news=name+'   /   '+cost+' CR spent';sound.notes([880,1175],.06,.16);
        refresh();update();panel.querySelectorAll('.option')[i].classList.add('gain');focusNext();
      };
      panel.append(el);
    });
    const foot=document.createElement('footer'),close=document.createElement('button');
    close.textContent=docked?'Next wave':'Return';close.dataset.close='';close.onclick=()=>panel.close();
    foot.append(close);panel.append(foot);
    if(panel.open)guidePanel();
  }
  refresh();
  present();guidePanel();
}
const manifest=button('Fleet',246,0,240,60,manage);
const reserve=button('Reserve',250,66,450,48,manage);
// The ships picked in the FLEET dialog
let roster={source:null,target:null};
function manage(){
  if(!['ready','pick'].includes(phase)||finishMerge())return;
  panel.ariaLabel='Fleet';panel.className='';
  roster={source:null,target:null};
  let page=0,undo=null,said='';
  function refresh(){
    const ships=run.fleet,points=cohesion(run),{source,target}=roster;
    const marks=forecastNotes(battle(run)).filter(note=>!note.safe);
    const chosen=ships[source],other=ships[target],pair=other&&pairUp(run,source,target);
    const slots=(from,to)=>ships.slice(from,to).map((ship,n)=>{
      const i=n+from;
      return '<button data-slot="'+i+'" aria-pressed="'+(source===i||target===i)+'">'+
        '<span>'+(i+1)+' '+title(ship)+'</span><small><img class="stat" src="'+picture('shield')+'" alt="Armor">'+armor(ship)+
        marks.filter(note=>note.slots?.includes(i)).map(note=>' <img class="stat" src="'+picture(note.icon)+'" alt="'+note.title+'">').join('')+
        (ship.part?' <img class="stat" src="'+picture(partIcons[ship.part])+'" alt="'+parts[ship.part].name+'">':'')+
        (ship.xp?' <img class="stat" src="'+picture('target')+'" alt="Extra damage">+'+Math.round(55*ship.xp/4**(ship.rank-1))+'%':'')+
        (twins(ship)===2?' <span class="pair">2/3 to merge</span>':'')+'</small></button>';
    }).join('')+'<i></i>'.repeat(Math.max(0,to-Math.max(from,ships.length)));
    const pages=Math.ceil((ships.length-berths)/3);
    page=Math.min(page,Math.max(0,pages-1));
    const from=berths+3*page,urgent=marks.find(note=>note.fix==='fleet');
    const number=i=>title(ships[i])+' '+(i+1),fitted=chosen?.part&&parts[chosen.part];
    const about=run.lesson&&!pair?'':pair?'You lose '+number(pair.donor)+'. '+number(pair.target)+' gets +'+pair.damage+'% damage'+(pair.part?' and a '+parts[pair.part].name+'. '+parts[pair.part].effect:'')+'.':
      chosen?(upgrade(run,chosen)===undefined?jobs[chosen.type]:paths[chosen.type][upgrade(run,chosen)][1])+(fitted?' · '+fitted.name+': '+fitted.effect.toLowerCase():''):said||'Pick 2 ships.';
    const back=undo&&source===null;
    panel.innerHTML='<header><h2>FLEET · '+Math.min(ships.length,berths)+'/'+berths+'</h2>'+
      '<small>'+(urgent?urgent.title+' · '+urgent.hint:'')+'</small>'+
      '<button id="info" aria-expanded="false"'+(run.lesson?' hidden':'')+'>Bonuses</button><button id="leave" data-close>Return</button></header>'+
      '<div id="roster">'+
      '<div class="slots"><b>1–3<small>get hit first</small></b>'+slots(0,3)+'</div>'+
      '<div class="slots"><b>4–6<small>behind them</small></b>'+slots(3,berths)+'</div>'+
      (pages>0?'<div class="slots reserves"><b>RESERVE'+
        (pages>1?'<button id="more" aria-label="Next reserves, page '+(page+1)+' of '+pages+'">'+(page+1)+'/'+pages+' ›</button>':'')+
        '<small>not in the fight</small></b>'+slots(from,Math.min(from+3,ships.length))+'</div>':'')+
      '<footer><small>'+about+'</small>'+
      (back?'<button id="undo">Undo<small>Split again</small></button>':
        '<button id="combine"'+(pair?'':' disabled')+'>Combine<small>'+(pair?'+'+pair.damage+'% damage':'2 ships into 1')+'</small></button>')+
      '<button id="swap"'+(run.lesson?' hidden':'')+(pair?'':' disabled')+'>Swap<small>Trade places</small></button></footer></div>'+
      '<section id="bonuses" hidden>'+factions.map(([,,...effects],i)=>
        '<div><span>'+allegiance.map((group,type)=>group===i&&type!==5&&obtainable(type)?'<img src="'+picture(type)+'" alt="'+types[type]+'">':'').join('')+'</span><p>'+
        effects.map((effect,j)=>{
          const missing=needed(j+1)-points[i];
          return missing<=0?'<span class="active">✓ '+effect+'</span>':j&&points[i]<needed()?'':'<span>'+missing+(missing>1?' more ships: ':' more ship: ')+effect+'</span>';
        }).join('')+'</p></div>').join('')+
      (run.perks.length?'<ul>'+run.perks.map(i=>{const [name,effect]=gear(run,i),icon=emblems[i]===4?starOf(run):emblems[i];return '<li><img src="'+artwork(icon)+'" alt=""><span><b>'+name+'</b> '+effect+'</span></li>'}).join('')+'</ul>':'')+'</section>';
    const info=panel.querySelector('#info'),body=panel.querySelector('#roster');
    info.onclick=()=>{
      const sheet=panel.querySelector('#bonuses');
      if(!body.hidden)sheet.style.minHeight=body.offsetHeight+'px';
      body.hidden=!body.hidden;
      sheet.hidden=!body.hidden;
      info.setAttribute('aria-expanded',String(body.hidden));
      info.textContent=body.hidden?'Ships':'Bonuses';
      panel.querySelector('h2').textContent=body.hidden?'BONUSES':'FLEET · '+Math.min(ships.length,berths)+'/'+berths;
    };
    if(pages>1)panel.querySelector('#more').onclick=()=>{
      page=(page+1)%pages;
      refresh();panel.querySelector('#more').focus();
    };
    panel.querySelector('#leave').onclick=()=>panel.close();
    panel.querySelectorAll('[data-slot]').forEach(el=>{
      const i=+el.dataset.slot,ship=ships[i],icon=document.createElement('img');
      icon.src=hullTexture(ship.type,ship.rank>1).toDataURL();icon.alt='';
      el.prepend(icon);
      el.onclick=()=>{
        if(source===i)roster={source:target,target:null};
        else if(target===i)roster.target=null;
        else roster=source===null?{source:i,target:null}:{source,target:i};
        refresh();focusNext('[data-slot="'+i+'"]');
      };
    });
    function done(words,before,changed){
      roster={source:null,target:null};news=said=words;undo=before;refresh();update();
      for(const ship of changed)panel.querySelector('[data-slot="'+run.fleet.indexOf(ship)+'"]')?.classList.add('gain');
      focusNext('[data-slot]');
    }
    panel.querySelector('#swap').onclick=()=>{
      const moved=[chosen,other];
      if(swapShips(run,source,target))done('Ships swapped',null,moved);
    };
    if(back)panel.querySelector('#undo').onclick=()=>{run.fleet=undo;done('Ships split again',null,[])};
    else panel.querySelector('#combine').onclick=()=>{
      const before=structuredClone(ships),ship=ships[pair.target],damage=pair.damage;
      if(!absorb(run,pair.donor,pair.target))return;
      if(run.lesson)run.lesson=Math.max(run.lesson,4);
      sound.merge(0,1);
      done(title(ship)+' '+(run.fleet.indexOf(ship)+1)+' has +'+damage+'% damage',run.lesson?null:before,[ship]);
    };
    if(panel.open)guidePanel();
  }
  refresh();
  present();guidePanel();
}
let signs={},joins=null,escortFrom=null,escortAt=-1e6;
let row=[0,1,2,4], held=[], phase='ready',spun=0, b=null, speed=1, elapsed=0, previous=0, news='', struck=null, blocked=null, feat=null;
// Shrinks a line that is wider than its place.
function fit(str,x,y,size,max,color){text(str,x,y,Math.min(size,Math.floor(max/str.length/.601)),color)}
function label(str,x,y,size,color,max){
  c.font='bold '+Math.min(size,Math.floor(max/str.length/.601))+'px monospace';c.textAlign='left';c.fillStyle=color;c.fillText(str,x,y);
}
const asleep='#6d6896';
// One centered line in several colors
function entry(parts,x){
  let at=x-parts.reduce((n,[words])=>n+words.length,0)*24*.601/2;
  for(const [words,color] of parts){label(words,at,41,24,color||asleep,400);at+=words.length*24*.601}
}
// Centered lines of whole words
function linesOf(str,size,max){
  const lines=[''],room=Math.floor(max/size/.601);
  for(const word of str.split(' ')){
    if(lines.at(-1)&&(lines.at(-1)+' '+word).length>room)lines.push('');
    lines.push((lines.pop()+' '+word).trim());
  }
  return lines;
}
function wrap(str,x,y,size,max,color){
  const lines=linesOf(str,size,max);
  lines.forEach((line,i)=>text(line,x,y+i*size*1.35,size,color));
  return y+lines.length*size*1.35;
}
const colors=[p.ice,p.amber,p.purple,p.mint,'#ff84df','#ff4965',,'#86a9ff','#c3f04f','#ffe14d'];
// A plate in the metal of the cockpit, in steps of 3 pixels. The inner line shows the state.
function metal(x,y,w,h,line,fill='#0b1528'){
  x=Math.round(x);y=Math.round(y);
  const cut=(inset,corner,color)=>{
    c.fillStyle=color;
    for(let i=0;i<corner;i+=3){
      const side=inset+corner-i;
      c.fillRect(x+side,y+inset+i,w-2*side,3);c.fillRect(x+side,y+h-inset-i-3,w-2*side,3);
    }
    c.fillRect(x+inset,y+inset+corner,w-2*inset,h-2*inset-2*corner);
  };
  cut(0,12,'#1d1420');cut(3,12,'#bd9a80');
  box(x+15,y+3,w-30,3,'#f6dfc4');box(x+15,y+h-6,w-30,3,'#7d6455');
  cut(12,6,'#1d1420');if(line)cut(15,6,line);cut(line?18:15,6,fill);
}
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
    // The cloud thins out before it reaches an edge of the field.
    if(rand()*70>Math.min(y,290-y))continue;
    g.fillStyle=i%4?'#38177950':'#a642ec55';g.fillRect(x|0,y|0,2,2);
  }
  for(let j=0;j<960;j++){
    g.fillStyle=j%4?'#9186dc':'#ffe6ff';g.fillRect(rand()*836|0,rand()*290|0,1,1);
  }
  drawPlanet(g,306,71);
}
// A banded planet with a ring, in the pixel size of the ships. The light comes from the upper right.
function drawPlanet(g,left,top){
  const R=49,cell=(x,y,color)=>{g.fillStyle=color;g.fillRect((left+x)*2,(top+y)*2,2,2)};
  const bands=[['#7a5cba','#513c94','#251a5a'],['#6650a8','#433484','#201751'],['#8a69c4','#5b429e','#2a1d62'],['#6f54b0','#4a398c','#231955']];
  const order=[1,0,3,2,2,0,1,3,0,2,1,3];
  for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){
    const far=x*x+y*y;
    if(far>R*R)continue;
    const across=x*.96-y*.27,down=y*.96+x*.27,wave=1.6*Math.sin(across*.11+down*.2);
    const light=(across*.62-down*.42+Math.sqrt(R*R-far)*.66)/R+((x+y)%2?.05:-.05);
    cell(x,y,bands[order[Math.floor((down+wave+R+2)/9)]||0][light>.62?0:light>.12?1:2]);
  }
  for(const [wide,color] of [[64,'#5a4a9c'],[66,'#7463b8'],[72,'#4c3f8a'],[74,'#5a4a9c']])for(let i=0;i<720;i++){
    const turn=i*Math.PI/360,x=wide*Math.cos(turn),y=wide*.13*Math.sin(turn),a=Math.round(x*.96+y*.27),d=Math.round(y*.96-x*.27);
    if(y<0&&a*a+d*d<=R*R)continue;
    cell(a,d,color);
  }
}
function button(name,x,y,w,h,action){
  const el=document.createElement('button');el.ariaLabel=name;el.area=[x,y,w,h];
  Object.assign(el.style,{left:x/16.72+'%',top:y/9.41+'%',width:w/16.72+'%',height:h/9.41+'%'});
  el.onclick=action;main.append(el);return el;
}
const picks=centers.map((x,i)=>button('Recruit '+(i+1),x-97,DECK+60,194,127,()=>pick(i)));
// The picked kind stays for a respin. A second press on it clears the pick.
function pick(i){
  preferred=preferred!==null&&selection().type===row[i]?null:i;
  if(towed!==null&&!canTow(towed))towed=null;
  update();
}
// The ships that a respin leaves alone
const keeps=()=>row.map(type=>preferred!==null&&(type===5||type===selection().type));
const canRespin=()=>phase==='pick'&&left()>0&&towed===null&&keeps().includes(false);
const RESPIN=[centers[0]-66,858,centers[3]-centers[0]+132,55];
const again=button('Respin',...RESPIN,()=>{if(canRespin())spin(true)});
// One symbol that TAKE leaves behind can wait for the next spin. The choice stays open until TAKE.
const tows=centers.map((x,i)=>button('Tow '+(i+1),x-97,DECK+22,194,37,()=>{
  towed=towed===i?null:i;
  sound.notes(towed===null?[440,294]:[294,440]);update();
}));
const canTow=i=>towing&&phase==='pick'&&preferred!==null&&run.spins>0&&left()>0&&row[i]!==5&&row[i]!==selection().type;
// The red button always holds the next step.
const action=button('Spin',1395,DECK+132,228,114,advance);
action.className='press';
// FIGHT NOW fights early and keeps unused spins. After a run this button starts the same seed again.
const chips=[[221,440],[681,300],[1001,230],[1251,200]];
// The place of FIGHT NOW above the red button, and of TRY THIS RUN AGAIN
const EARLY=[1395,DECK+18,233,50],RERUN=[606,STEPS+4,460,50];
const radar=button('Fight now',...EARLY,aux);
const scan=button('Enemies of this wave',112,DECK+50,290,198,()=>brief(intel()));
// In a wave with stalkers any ship can leave the fleet and guard the tug.
// The first press marks the ship that would leave, and the second press sends it.
let leaving=null;
const guard=button('Send escort',8,484,232,86,()=>{
  padPhase='';
  if(!leaving){
    leaving=run.fleet[spare(run)];joins=facts=null;still();
    sound.notes([392,523]);return update();
  }
  const place=berth(leaving,run.fleet);
  if(!sendEscort(run,run.fleet.indexOf(leaving)))return;
  leaving=null;escortFrom=place;escortAt=clock;
  if(run.lesson)run.lesson=Math.max(run.lesson,5);
  sound.speak('escort');update();
});
const recall=button('Undo escort',8,484,232,86,()=>{
  padPhase='';
  if(leaving)leaving=null;
  else if(!recallEscort(run))return;
  joins=null;sound.notes([440,294]);update();
});
// While a ship is marked, a press on another one marks that one instead.
const posts=Array.from({length:shownShips},(_,i)=>button('Ship '+(i+1),0,0,1,1,()=>{
  leaving=run.fleet[i];sound.notes([392,523]);update();
}));
function placePosts(){
  if(leaving&&(!commanding()||!canSend()||!run.fleet.includes(leaving)))leaving=null;
  posts.forEach((el,i)=>{
    const ship=run.fleet[i];
    el.hidden=el.disabled=!leaving||!!run.lesson||!ship;
    if(el.hidden)return;
    const {x,y}=berth(ship,run.fleet),[w,h]=i<berths?[150,120]:[62,48];
    el.ariaLabel='Escort: '+(i+1)+' '+title(ship);el.setAttribute('aria-pressed',String(ship===leaving));
    el.area=[x-w/2,y-h/2+(i<berths?10:0),w,h];
    Object.assign(el.style,{left:el.area[0]/16.72+'%',top:el.area[1]/9.41+'%',width:w/16.72+'%',height:h/9.41+'%'});
  });
}
// An amber frame around the marked ship
function drawLeaving(){
  if(!leaving)return;
  const {x,y}=berth(leaving,run.fleet),small=y<120,w=small?31:78,h=small?24:46,s=small?12:21;
  for(const sx of [-1,1])for(const sy of [-1,1]){
    box(sx<0?x-w:x+w-s,sy<0?y-h:y+h-6,s,6,p.amber);box(sx<0?x-w:x+w-6,sy<0?y-h:y+h-s,6,s,p.amber);
  }
}
const commanding=()=>['ready','pick'].includes(phase)&&!docked;
const canSend=()=>run.fleet.length>1&&run.escorts.length<stalkers(run);
// Single ships stay behind in a pairs challenge.
const alone=pick=>!!law(run).pairs&&pick.count<2;
function groupName(pick,none=alone(pick)){
  if(none)return 'No pair';
  return pick.count+' '+types[pick.type]+(pick.count===1?'':'s');
}
const starName=()=>types[starOf(run)];
const mixer=document.getElementById('mixer');
const speakerButton=button('Settings',1006,0,62,60,openSettings);
function openSettings(){
  for(const slider of mixer.querySelectorAll('input')){slider.value=sound.levels[slider.name];showLevel(slider)}
  showScreen();root.classList.add('parked');mixer.showModal();
}
function showLevel(slider){
  slider.style.setProperty('--v',slider.value+'%');slider.nextSibling.textContent=slider.value;
}
function showSwitch(el,on){
  el.querySelector('b').textContent=on?'On':'Off';el.setAttribute('aria-pressed',String(on));
}
const screenButton=mixer.querySelector('#screen'),motionButton=mixer.querySelector('#motion');
function showScreen(){
  screenButton.hidden=!document.fullscreenEnabled;
  showSwitch(screenButton,!!document.fullscreenElement);
}
screenButton.onclick=()=>(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});
document.addEventListener('fullscreenchange',showScreen);
// The choice in the settings wins over the system preference.
function setMotion(less){
  reduced=less;JUMP=less?0:900;
  document.documentElement.classList.toggle('still',less);
  showSwitch(motionButton,less);
}
motionButton.onclick=()=>{
  setMotion(!reduced);
  try{localStorage.setItem('flare-tug.motion',reduced?'less':'full')}catch{}
};
const muteButton=mixer.querySelector('#mute');
function showMute(){
  showSwitch(muteButton,!sound.levels.muted);
  mixer.classList.toggle('muted',sound.levels.muted);
}
function mute(){
  sound.set('muted',!sound.levels.muted);showMute();
}
showMute();
muteButton.onclick=mute;
mixer.querySelector('#closeMixer').onclick=()=>mixer.close();
mixer.addEventListener('input',e=>{sound.set(e.target.name,+e.target.value);showLevel(e.target)});
mixer.addEventListener('change',e=>{if(e.target.name==='effects')sound.notes([587,880])});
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
// The same recruitment on a copy of the run, for the picture above the reels
let offer=null;
function preview(){
  const trace=[],next=structuredClone(run),reward=recruit(next,row,preferred,trace);
  return {...reward,merges:trace.filter(t=>t.peers.length).map(t=>t.ship),
    waiting:next.fleet.filter(s=>s.type===reward.type&&s.rank===1).length,benched:benched(next.fleet,trace)};
}
// New ships that found no place among the first six
const benched=(fleet,trace)=>{
  const names=[...new Set(trace.map(t=>t.ship))].filter(s=>fleet.indexOf(s)>=berths).map(title);
  return names.length>1?names.length+' ships':names[0]||'';
};
const twins=ship=>Math.min(3,run.fleet.filter(s=>s.type===ship.type&&s.rank===ship.rank).length);
// The kind that the player picked, or null before the pick
function selection(){return preferred===null?null:prize(row,preferred)}
// The biggest group of the roll
function favorite(){
  return row.map((type,i)=>i).filter(i=>row[i]!==5).sort((a,b)=>prize(row,b).count-prize(row,a).count)[0];
}
function update(){
  const picking=phase==='pick',chosen=picking?selection():null,step=picking&&!chosen?'Pick':chosen&&alone(chosen)?'Skip':'Take';
  offer=chosen?preview():null;
  picks.forEach((el,i)=>{
    el.disabled=!picking||row[i]===5;el.ariaLabel='Pick '+(types[row[i]]||'Wild')+' '+(i+1);
    el.setAttribute('aria-pressed',String(picking&&keeps()[i]));
  });
  again.disabled=!canRespin();again.ariaLabel=respinText().toLowerCase();
  tows.forEach((el,i)=>{el.disabled=el.hidden=!canTow(i)||towed!==null&&towed!==i;el.ariaLabel='Tow '+(types[row[i]]||'Wild')+' '+(i+1);el.setAttribute('aria-pressed',String(towed===i))});
  placePosts();
  const sent=run.escorts.length>0,both=leaving&&!run.lesson||sent&&canSend();
  guard.hidden=!canSend();guard.disabled=guard.hidden||!commanding();
  guard.ariaLabel=leaving?'Confirm escort':'Send escort';recall.ariaLabel=leaving?'Back':'Undo escort';
  recall.hidden=!sent&&!(leaving&&!run.lesson)||!!b;recall.disabled=recall.hidden||!commanding();
  guard.style.width=(both?146:232)/16.72+'%';
  recall.style.left=(both?160:8)/16.72+'%';recall.style.width=(both?80:232)/16.72+'%';
  shop.disabled=phase!=='ready';
  manifest.disabled=!['ready','pick'].includes(phase);
  scan.disabled=scan.hidden=!commanding()||!intel().length;
  reserve.disabled=reserve.hidden=manifest.disabled||run.fleet.length<=berths;
  // While a ship is marked, the red button waits for CONFIRM or BACK.
  action.disabled=['spin','battle','choice'].includes(phase)||!!leaving;
  action.ariaLabel=({choice:'Choose',ready:run.spins?'Spin':'Fight',spin:'Rolling',pick:step,battle:'Fighting',report:'Next',end:'New run'})[phase];
  // A new run starts with one choice only: spin.
  radar.disabled=!(phase==='ready'&&!leaving&&run.spins&&run.draws&&!run.lesson||phase==='end'&&!run.lesson);
  radar.ariaLabel=phase==='end'?'Try this run again':'Fight now';
  const [x,y,wide]=phase==='end'?RERUN:EARLY;
  Object.assign(radar.style,{left:x/16.72+'%',top:y/9.41+'%',width:wide/16.72+'%'});
  const lane=routeOf(run);
  output.textContent=(run.challenge===null?'':law(run).name+'. '+law(run).rule+'. ')+'Wave '+run.wave+(lane==null?'':', '+routes[lane][0])+'. Spins '+run.spins+'. Credits '+run.credits+'. Hull '+run.hull+'. '+news+' '+action.ariaLabel;
  if(picking){
    output.textContent+=' '+row.map((id,i)=>(i+1)+' '+(types[id]||'Wild')).join(', ')+'.'+(chosen?' Picked '+groupName(chosen)+'.':'');
    if(offer?.merges.length)output.textContent+=' Merges into '+offer.merges.map(title).join(', ')+'.';
  }
  if(['ready','pick'].includes(phase)){
    for(const note of forecastNotes(battle(run)))output.textContent+=' '+note.title+'. '+note.hint+'.';
    if(stalkers(run))output.textContent+=' Stalkers: '+stalkers(run)+'. Escorts: '+run.escorts.length+'.';
  }
  if(award)output.textContent+=' '+award+'.';
  if(phase==='end'&&highlight(run))output.textContent+=' '+highlightText(highlight(run))+'.';
  guideControls();checkpoint();
}
function respinText(){
  const turned=keeps().filter(kept=>!kept).length,more=left();
  if(phase!=='pick')return 'RESPIN';
  if(more<1)return 'NO RESPIN LEFT';
  if(!turned)return 'NOTHING TO RESPIN';
  return 'RESPIN '+(preferred===null?'ALL 4':turned===1?'THE OTHER SHIP':'THE OTHER '+turned)+' · '+more+' LEFT';
}
function spin(respun=false){
  held=respun?keeps():[];
  if(!respun)b=null;
  // A reel that stays keeps the name of the equipment that filled it.
  signs=respun?Object.fromEntries(Object.entries(signs).filter(([i])=>held[i])):{};
  const next=spinCost(run,respun?row:[],held,signs);
  if(!next)return;
  if(!respun)preferred=null;
  towed=null;
  sound.roll(held,reduced);row=next;phase='spin';spun=performance.now();update();
}
function aux(){
  if(phase==='ready'){news='';deploy()}
  else if(phase==='end'&&!run.lesson){assign(start(run.seed,run.captain,run.danger,run.challenge));ready()}
}
function advance(){
  // The first press after a merge or a battle shows the result at once.
  if(joining()){joins=null;promote();return}
  if(['report','end'].includes(phase)&&resultShown()<1){endedAt=NEVER;return}
  if(guideStep()?.next){run.lesson++;update();return}
  if(phase==='end'){if(!run.lesson)newRun()}
  else if(phase==='ready'){if(!promote())run.spins?spin():aux()}
  else if(phase==='report')between();
  else if(phase==='pick'&&preferred===null)pick(lessonLock()?picks.indexOf(aimsOf(lessonLock())[0]):favorite());
  else if(phase==='pick'){
    const trace=[],before=cohesion(run),{type}=selection();
    const reels=row.map((v,i)=>v===type||v===5?i:-1).filter(i=>i>=0);
    if(towed!==null)tow(run,row,towed,type);
    towed=null;
    const reward=recruit(run,row,preferred,trace),after=cohesion(run);
    sound.notes(reward.bonus?[294,370,440,587,880,1175]:[370,494]);
    news=(reward.bonus?'3 OF A KIND: +1 '+starName().toUpperCase()+'   /   ':'')+(reward.count?'+':'')+groupName(reward,!reward.count)+
      (reward.upgrades.length?'   /   → '+reward.upgrades.join(', '):'');
    factions.forEach(([name,,effect],i)=>{
      if(before[i]<needed()&&after[i]>=needed())news+='   /   '+name.toUpperCase()+' BONUS: '+effect;
    });
    const waiting=benched(run.fleet,trace);
    if(waiting)news+='   /   '+waiting+' in reserve';
    phase='ready';held=[];preferred=null;
    showJoin(trace.map((t,i)=>({...t,x:centers[reels[i]]??872})));
    update();
  }
}
// The cockpit controls of the tutorial step. A closed dialog keeps its buttons, so they do not count.
const marked=()=>[...main.querySelectorAll('button.target:enabled')].filter(el=>!el.closest('dialog'));
// Counts the presses that a control accepted
let presses=0;
function buzz(){if(['ready','pick'].includes(phase)&&!panel.open)sound.deny()}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  const before=presses,strict=lessonLock();
  const own=keyPress(e);
  // A key of the game that did nothing buzzes. The tutorial shakes too.
  if(own&&presses===before)strict?refuse():e.code.startsWith('Arrow')||buzz();
});
// Returns whether the key belongs to a move of the game
function keyPress(e){
  if(e.code==='KeyV'){e.preventDefault();mute();return}
  if(e.code.startsWith('Arrow')&&document.querySelector('dialog[open]'))return arrowKey(e);
  if(mixer.open)return;
  if(home.open)return titleKey(e);
  if(menu.open){if(e.code==='KeyP')menu.close();return}
  if(e.code==='KeyT'&&!tutor.disabled)return skipLessons();
  if(leaving&&!panel.open){
    if(e.code==='Escape'){e.preventDefault();recall.click();return true}
    if(/^[1-6]$/.test(e.key)){posts[+e.key-1].click();return true}
  }
  if(!panel.open&&['KeyP','Escape'].includes(e.code)){
    e.preventDefault();menuButton.click();return;
  }
  if(panel.open){
    if(e.code!=='Escape')return;
    e.preventDefault();dismiss();return true;
  }
  if(['ArrowLeft','ArrowRight'].includes(e.code)){
    e.preventDefault();
    if(phase!=='pick')return true;
    const forward=e.code==='ArrowRight';
    let i=preferred??(forward?3:0);
    for(let n=0;n<4;n++){
      i=(i+(forward?1:3))%4;
      if(!picks[i].disabled&&row[i]!==selection()?.type){picks[i].click();break}
    }
    return true;
  }
  if(e.code==='KeyC'){e.preventDefault();pickCaptain()}
  if(e.code==='KeyF')fast.click();
  if(e.code==='Space'){
    e.preventDefault();
    if(leaving)return guard.click(),true;
    const aims=marked();
    (aims.find(el=>el===document.activeElement)||aims[0]||action).click();
  }
  else if(e.code==='KeyR')(phase==='end'?radar:again).click();
  else if(e.code==='KeyL'){if(phase==='ready')(run.spins?radar:action).click()}
  else if(e.code==='KeyM')manifest.click();
  else if(e.code==='KeyS')shop.click();
  else if(e.code==='KeyG')(canSend()?guard:recall).click();
  else if(/^[1-4]$/.test(e.key))picks[+e.key-1].click();
  else return;
  return true;
}

function drawAura(e,color,dashed=false){
  const sprite=auraTexture(e.hull,color,dashed),scale=hullScale(e.hull),w=sprite.width*scale,h=sprite.height*scale;
  c.save();c.translate(Math.round(e.x),Math.round(e.y));c.scale(-1,1);
  c.drawImage(sprite,-Math.floor(w/2),-Math.floor(h/2),w,h);
  c.restore();
}
const bossName=()=>(bossOrder(run)?.name||'Boss').toUpperCase();
function drawEnemies(list){
    const enemies=list.map(lift);
    // The shield of the boss lies behind every hull.
    if(b&&b.tick<b.shieldUntil)for(const e of enemies)if(e.hp>0&&!e.stalker)drawAura(e,'#ff6fae');
    // The specialist goes on top
    for(const e of [...enemies].sort((a,b)=>(a.special!==undefined)-(b.special!==undefined)))if(e.hp>0){
      const scale=hullScale(e.hull),{width,height}=hullTexture(e.hull),bow=e.x-width*scale/2;
      ship(e.hull,e.x,e.y,5,e.flash>0);
      // Guns cannot hit a stalker, so it has no health bar.
      if(e.stalker){if(!b)text('STALKER',e.x,e.y+56,20,p.amber);continue}
      // The bow of the Jammer lies low.
      if(e.armored)prow((x,y,color)=>box(bow+x*scale,e.y+(e.hull===15?50:0)+(y-.5)*scale,scale,scale,color),e.hull===16?16:7);
      if(e.plates)drawGlass(bow-(e.armored?30:12),e.y,e.plates);
      if(e.boss||e.hp===e.max)continue;
      const bar=Math.max(72,e.y-height*scale/2-6);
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
// The name and the hull of the boss, clear of every ship
function drawBossBar(){
  const boss=(b||['ready','pick','spin'].includes(phase)&&!docked&&!arriving()&&battle(run))?.enemies?.find(e=>e.boss&&e.hp>0);
  if(!boss)return;
  metal(686,66,372,60,null);
  label(bossName(),710,104,22,p.paper,150);
  box(830,88,204,16,p.shade);box(830,88,Math.ceil(204*boss.hp/boss.max/3)*3,16,p.danger);
}
// A click on a ship, an enemy or the tug opens a small card about it. The next click closes it.
let facts=null;
const onField=()=>['ready','pick','spin','battle'].includes(phase)&&!docked&&!arriving()&&!joining();
function foeKey(e){
  const {order}=b||battle(run);
  return e.boss?order?.name.toLowerCase()||'boss':e.stalker?'stalker':e.skiff?'pod':e.special!==undefined?specialists[e.special].toLowerCase():
    e.plates?'plates':e.armored?'armored':e.swarm?'swarm':'raider';
}
// The ship or enemy under a point of the field, or nothing
function unitAt(x,y){
  if(!onField()||y<62||y>STEPS)return null;
  const view=b||battle(run),near=(o,wide,tall=wide*.75)=>Math.abs(o.x-x)<wide&&Math.abs(rise(o.y)-y)<tall;
  // The plates ahead of a bow count too.
  const size=e=>[hullTexture(e.hull).width,hullTexture(e.hull).height].map((n,i)=>Math.max([58,44][i],n*hullScale(e.hull)/2+(i?0:20)));
  const own=view.units.find(s=>s.armor&&near(s,82));
  if(own)return {own,x:own.x,y:rise(own.y)};
  const foe=view.enemies.filter(e=>e.hp>0).map(e=>({e,...spot(e)})).filter(o=>near(o,...size(o.e))).sort((a,z)=>Math.hypot(a.x-x,rise(a.y)-y)-Math.hypot(z.x-x,rise(z.y)-y))[0];
  if(foe)return {foe:foe.e,x:foe.x,y:rise(foe.y)};
  return x<TUGX+82&&Math.abs(y-MIDDLE)<70?{x:TUGX,y:MIDDLE}:null;
}
function inspect(e){
  const area=canvas.getBoundingClientRect(),hit=unitAt((e.clientX-area.left)*1672/area.width,(e.clientY-area.top)*941/area.height);
  const again=facts&&hit&&(facts.own||facts.foe)===(hit.own||hit.foe);
  if(facts||hit)sound.notes([hit&&!again?440:330],.02,.04);
  facts=hit&&!again?{...hit,...factsOf(hit),phase,wave:run.wave,at:performance.now()}:null;
}
function factsOf({own,foe}){
  if(own){
    const path=own.rank>1&&paths[own.type][own.path];
    return {hull:own.type,elite:own.rank>1,name:title(own),armor:own.armor,line:path?path[1]:jobs[own.type]+'.'};
  }
  if(!foe)return {hull:6,name:'Your tug',line:'You lose when its HULL is at 0.'};
  const key=foeKey(foe),[,name,does]=dossier[key];
  return {hull:foe.hull,name:name.replace('Boss: ','').replace(/^(Armored ship|Shield|Fast swarm)s?$/,'$1'),
    line:typeof does==='function'?does(b||battle(run)):does};
}
function drawFacts(now){
  if(!facts)return;
  if(!onField()||facts.phase!==phase||facts.wave!==run.wave||now-facts.at>6000)return facts=null;
  const wide=440,lines=linesOf(facts.line,24,wide-76),tall=112+lines.length*32;
  const half=facts.foe?hullTexture(facts.hull).width*hullScale(facts.hull)/2+24:80;
  const x=Math.max(6,Math.min(1666-wide,facts.x>836?facts.x-wide-half:facts.x+half)),y=Math.max(70,Math.min(STEPS-tall-8,facts.y-tall/2));
  metal(x,y,wide,tall,facts.foe?p.danger:p.mint);
  const sprite=hullTexture(facts.hull,!!facts.elite),zoom=Math.min(3,Math.floor(130/sprite.width));
  c.save();c.translate(x+74,y+57);if(facts.foe)c.scale(-1,1);
  c.drawImage(sprite,-Math.round(sprite.width*zoom/2),-Math.round(sprite.height*zoom/2),sprite.width*zoom,sprite.height*zoom);c.restore();
  label(facts.name,x+138,y+62,28,p.amber,facts.armor?wide-250:wide-160);
  if(facts.armor){glyph('shield',x+wide-88,y+53,p.ice,3);label(String(facts.armor),x+wide-68,y+62,28,p.paper,60)}
  wrap(facts.line,x+wide/2,y+116,24,wide-76,p.paper);
}
let crowded=false;
// Pods land before the stalkers, so a ship that a pod switched off for good does not count.
const stalkerLoss=({units,pod})=>breachLoss(units.filter((s,i)=>!pod||pod.screen>=0||pod.engineer>=0||i!==pod.victim),{stalker:true});
// Shows every stalker in the wave and whether an escort meets it.
function drawCover(){
  const cover=docked?[]:stalkerCover(run,b);
  if(!cover.length)return;
  const met=s=>s==='covered'||s==='stopped';
  const loss=stalkerLoss(b||battle(run));
  // In a fight the card takes the free place of the escort button, clear of ship 6.
  c.save();c.translate(0,b?94:0);
  metal(4,384,240,100,cover.every(met)?p.mint:p.danger);
  text(cover.length===1?'STALKER':'STALKERS',124,cover.length===1?420:417,cover.length===1?21:20,p.paper);
  const sprite=hullTexture(18),zoom=cover.length>1?2:3,w=sprite.width*zoom,h=sprite.height*zoom;
  cover.forEach((state,i)=>{
    // Two share the card, each above its own number.
    const two=cover.length>1,x=124+(i-(cover.length-1)/2)*100,at=two?x-8:x+34,low=two?464:458;
    c.save();c.translate(two?x:x-36,two?435:450);c.scale(-1,1);
    if(state==='stopped'||state==='hit')c.globalAlpha=.45;
    c.drawImage(sprite,-Math.round(w/2),-Math.round(h/2),w,h);
    c.restore();
    if(met(state))glyph('check',two?x:at,low-8,p.mint,two?2:3);
    else{text('−'+loss,at,low,two?20:23,p.danger);glyph('heart',at+(two?24:30),low-7,p.danger,two?2:3)}
  });
  c.restore();
}
function drawGuard(){
  if(b||docked||!stalkers(run)||!['ready','pick','spin'].includes(phase))return;
  const plate=(x,wide,color,name,size,detail)=>{
    metal(x-4,482,wide+8,92,color);
    fit(name,x+wide/2,520,size,wide-26,color);
    if(detail)fit(detail,x+wide/2,550,21,wide-16,p.paper);
  };
  const last=run.escorts.at(-1);
  if(canSend()){
    if(leaving&&run.lesson)return plate(8,232,p.amber,'CONFIRM',24,'Lose 1 '+title(leaving));
    if(leaving){plate(8,146,p.amber,'CONFIRM',24,'−1 ship');return plate(160,80,p.paper,'BACK',21)}
    if(!last)return plate(8,232,p.amber,'SEND ESCORT',24,'Lose 1 '+title(run.fleet[spare(run)]));
    plate(8,146,p.amber,'SEND 1 MORE',24,'−1 ship');plate(160,80,p.mint,'UNDO',21);
  }
  else if(last)plate(8,232,p.mint,'UNDO ESCORT',24,'+1 '+title(last));
  else plate(8,232,p.danger,'NO ESCORT',24,'Only 1 ship left');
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
// Whether the fleet has a ship of this type or can still get one
const obtainable=type=>run.fleet.some(s=>s.type===type)||(type>5?run.design===type:(type!==4||starOf(run)===4)&&(run.design===null||retired(run,run.design)!==type));
const helpers=(...types_)=>types_.filter(obtainable).map(type=>types[type]+'s').join(' or ')||'strong ships';
// The place where a Frigate stops this pod, from 1 to 3. Front ships have nobody ahead of them.
const screenPlace=pod=>pod.victim>=3&&obtainable(2)?pod.lane+1:0;
// The swap that brings an Engineer or a Warden to the back row, where no pod switches it off
function jamCure(){
  for(const [from,ship] of run.fleet.entries())if(grounded(ship))for(let to=3;to<Math.min(berths,run.fleet.length);to++){
    const next={...run,fleet:[...run.fleet]};
    if(from!==to)swapShips(next,from,to);
    if(afterPod(next,next.fleet,battle(next).pod).slice(3).some(s=>grounded(s)&&s.armor))return {from,to};
  }
}
// Whether the fleet is ready for the order of the boss, and what helps
function orderInfo(order,ships,pod){
  if(order.name==='Fortress')return [false,'Half damage for 3s'];
  const left=afterPod(run,ships,pod);
  if(order.name==='Jammer'){
    const back=left.slice(3),keeper=back.find(s=>grounded(s)&&s.armor);
    if(!back.length)return [true,'No ships in 4–6'];
    if(keeper)return [true,types[keeper.type]+' stops it'];
    const place=jamCure();
    return [false,place?types[run.fleet[place.from].type]+' to place '+(place.to+1):run.fleet.some(grounded)?'Stop the pod first':'Needs an Engineer'];
  }
  // The boss fires once before it charges
  const lead=left[0],{damage}=volley(left,[{hp:1,boss:true}],1);
  if(lead.plate||lead.armor>damage)return [true,'Ship 1 holds'];
  return [false,lead.armor?'Toughest ship first':'Pod hits ship 1'];
}
// What the special enemy does to this fleet
function threatInfo(ships){
  const t=threat(run,ships);
  if(!t)return null;
  const slot=ships.indexOf(t.target),{name,safe}=t;
  const hint={
    Flak:safe?'You have no drones':'Halves drone damage',
    Shielder:'Enemies take −25%',
    Sniper:!t.target?'No ships in 4–6':safe?'Ship '+(slot+1)+' holds':'Ship '+(slot+1)+': −'+t.damage+' armor',
    Thief:safe?'You have no credits':'Takes '+t.take+' CR'
  }[name];
  return {id:name.toLowerCase(),safe,title:name.toUpperCase(),hint,slots:slot<0?[]:[slot],icon:{Flak:'hit',Shielder:'shield',Sniper:'target',Thief:'coin'}[name],fix:name==='Sniper'?'fleet':undefined};
}
// Every enemy that changes how a wave is played: its picture, what it does and what helps against it.
const dossier={
  raider:[5,'Raider','Shoots your ships and flies at your tug.','Bring any ships that shoot.'],
  boss:[14,'Boss','The biggest enemy. It costs 4 hull if it gets through.','Put strong ships in places 1–3.'],
  stalker:[18,'Stalker',()=>'Flies straight at your tug. Your guns can’t hit it.'+(run.wave===4&&routeOf(run)!==2?' One comes in wave 4 on every path.':''),'SEND ESCORT. You lose 1 ship and it stops 1 stalker.'],
  pod:[17,'Boarding pod',({pod,units})=>'Switches off ship '+(pod.victim+1)+' ('+title(units[pod.victim])+') for this fight.',
    ({pod})=>[screenPlace(pod)&&'A Frigate in place '+screenPlace(pod)+' blocks it.',obtainable(3)&&'An Engineer repairs the ship.'].filter(Boolean).join(' ')||'Put strong ships in the other places.'],
  swarm:['ram','Fast swarm','More enemies. They are small and fast.',()=>obtainable(1)?'Bring Bombers. They hit whole groups.':'Bring as many ships as you can.'],
  armored:['shield','Armored ships','Armor takes up to 3 damage off every shot.',()=>'Bring '+helpers(1,2)+'.'],
  plates:['shield','Shields','A shield eats whole shots, however strong they are.',()=>'Bring '+helpers(0,4)+'. They shoot the most.'],
  rammer:[14,'Boss: Rammer','Charges your tug if ship 1 is down after 4 seconds.','Put your toughest ship in place 1.'],
  jammer:[15,'Boss: Jammer','Stops the guns of ships 4–6 for 5 seconds.','Put an Engineer in place 4, 5 or 6.'],
  fortress:[16,'Boss: Fortress','Its shield halves all your damage for 3 seconds.','Nothing stops the shield. Bring your strongest team.'],
  flak:[10,'Flak','Halves the damage of drones while it flies. Carriers shoot drones.','It flies in front, so your ships hit it first.'],
  shielder:[11,'Shielder','All enemies take a quarter less damage while it flies.','It flies in front, so your ships hit it first.'],
  sniper:[12,'Sniper','Shoots the strongest of ships 4–6 once.','Put a tough ship there, or leave 4–6 empty.'],
  thief:[13,'Thief','Takes some of your credits when the fight starts.','Spend your credits before the fight.']
};
// A curved steel plate ahead of the bow, drawn cell by cell
function prow(cell,half){
  for(let y=-half;y<=half;y++){
    const x=Math.round((y/half)**2*3),end=Math.abs(y)===half;
    cell(x-3,y,p.shade);cell(x+1,y,p.shade);
    cell(x-2,y,end?p.shade:'#fff9e9');cell(x-1,y,end?p.shade:'#9daacc');
    cell(x,y,end?p.shade:y%3?'#434370':p.amber);
  }
}
// The enemy as it looks on the field, with its armor or shield
function foePicture(id){
  if(!['armored','plates'].includes(id))return Number.isInteger(dossier[id]?.[0])?picture(dossier[id][0]):null;
  const sprite=hullTexture(5),el=document.createElement('canvas'),g=el.getContext('2d'),w=sprite.width,h=sprite.height;
  el.width=w+6;el.height=h+2;g.drawImage(sprite,0,1);
  const dot=(x,y,wide,tall,color)=>{g.fillStyle=color;g.fillRect(x,y,wide,tall)};
  // The picture faces right and the page mirrors it.
  if(id==='armored')prow((x,y,color)=>dot(w-x,1+Math.floor(h/2)+y,1,1,color),7);
  else for(let y=0;y<h;y+=4)dot(w+2,y+1,3,3,'#dff8ff');
  return el.toDataURL();
}
// The enemies of this wave that have an entry there
function intel(){
  const {order,pod,enemies}=battle(run),has=key=>enemies.some(e=>e[key]);
  return [order?.name.toLowerCase()||enemies[0].boss&&'boss',stalkers(run)&&'stalker',pod&&'pod',
    specialistAt(run)!==null&&specialists[specialistAt(run)].toLowerCase(),
    has('plates')&&'plates',has('swarm')&&'swarm',has('armored')&&'armored'].filter(Boolean);
}
function brief(ids,first=false){
  const plain=first?0:battle(run).enemies.filter(e=>!e.boss&&!e.stalker&&!e.skiff&&!e.armored&&!e.swarm&&e.special===undefined).length;
  if(plain)ids=[...ids,'raider'];
  if(!commanding()||panel.open||!ids.length)return;
  for(const id of ids)meetEnemy(id);
  panel.ariaLabel=first?'New enemies':'Enemies';panel.className=ids.length>4?'intel many':'intel';
  const view=battle(run),words=line=>typeof line==='function'?line(view):line;
  panel.innerHTML='<h2>'+(first?'NEW IN THIS WAVE':'WAVE '+run.wave+'   /   ENEMIES')+'</h2>'+
    ids.map(id=>{
      const [icon,name,does,helps]=dossier[id];
      const foe=foePicture(id);
      return '<section><img src="'+(foe||picture(icon,false,p.danger))+'" alt=""'+(foe?' class="foe"':'')+'><div><b>'+name+(id==='raider'&&plain>1?'s · '+plain:'')+'</b><p>'+words(does)+'</p><p class="helps"><img src="'+picture('go',false,p.mint)+'" alt="What helps">'+words(helps)+'</p></div></section>';
    }).join('')+'<footer><button data-close>OK</button></footer>';
  panel.querySelector('[data-close]').onclick=()=>panel.close();
  present();
  if(first)pressGuard();
}
// Enemies that the player has read about before
let metEnemies=new Set();
try{metEnemies=new Set(JSON.parse(localStorage.getItem('flare-tug.enemies.v1'))||[])}catch{}
function meetEnemy(id){
  if(metEnemies.has(id))return;
  metEnemies.add(id);
  if(saves)try{localStorage.setItem('flare-tug.enemies.v1',JSON.stringify([...metEnemies]))}catch{}
}
// A new kind of enemy introduces itself once. Practice links and the tutorial do without.
function scout(){
  if(!saves||run.lesson||run.draws||!commanding())return;
  const fresh=intel().filter(id=>!metEnemies.has(id));
  if(fresh.length)brief(fresh,true);
}
const symbols={
  shield:[127,127,119,119,62,28,8],
  target:[8,62,65,107,65,62,8],
  check:[0,1,3,70,108,56,16],
  go:[8,12,126,127,126,12,8],
  alert:[8,28,54,54,127,119,127],
  coin:[28,62,119,119,119,62,28],
  spin:[61,67,71,64,65,34,28],
  again:[61,67,71,0,113,97,94],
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
function showJoin(list){
  leaving=null;
  joins=reduced||!list.length?null:{list,at:clock,rung:-1};
}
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
  if(!waiting.length||arriving())return;
  text('RESERVE',290,99,24,p.amber);
  waiting.slice(0,5).forEach((s,i)=>{if(!join?.peers.includes(s))portrait(s.type,bench(i),90,2,s.rank>1)});
  if(waiting.length>5)text('+'+(waiting.length-5),bench(5)-8,99,24,p.amber);
}
// A picture of a ship without its engine
function portrait(type,x,y,scale,elite=false){
  const sprite=hullTexture(type,elite),w=sprite.width*scale,h=sprite.height*scale;
  c.drawImage(sprite,Math.round(x-w/2),Math.round(y-h/2),w,h);
}
// The tutorial counts to three only after the player has seen a merge.
const merged=()=>!run.lesson||run.fleet.some(s=>s.rank>1);
// The middle of the field shows what the red button brings.
function offerArea(){
  return [680,174,384,(offer.merges.length>1?318:232)+(offer.benched?34:0)];
}
function drawOffer(){
  if(phase!=='pick'||!offer)return;
  const x=872,{type,count,bonus,merges,waiting,benched}=offer,area=offerArea();
  metal(...area,null,'#090d24f0');
  if(benched)fit(benched.toUpperCase()+' TO RESERVE',x,area[1]+area[3]-18,26,370,'#ff9a8d');
  if(!count&&!bonus)return text('NO PAIR',x,302,30,p.amber);
  const line=[...Array(count).fill(type),...bonus?[starOf(run)]:[]];
  line.forEach((id,i)=>portrait(id,x+(i-(line.length-1)/2)*Math.min(94,360/line.length),214,line.length>3?2:3));
  fit('+'+groupName(offer,false).toUpperCase()+(bonus?' +1 '+starName().toUpperCase():''),x,270,27,370,bonus?p.amber:p.paper);
  fit(jobs[type],x,300,20,370,p.ice);
  merges.slice(0,2).forEach((made,i)=>{
    const y=342+i*86;
    for(let n=0;n<3;n++)portrait(made.type,x-150+n*66,y,2,made.rank>2);
    text('→',x+44,y+10,32,p.amber);
    portrait(made.type,x+128,y,3,true);
    fit('3 MERGE INTO 1 '+title(made).toUpperCase(),x,y+50,20,370,p.amber);
  });
  if(!merges.length&&merged())text(waiting+'/3 TO MERGE',x,362,22,p.amber);
}
// Notes after a step, one part per line
function drawNews(){
  if(phase!=='ready'||docked||arriving()||guideStep())return;
  const words=news||(run.wave===1&&!run.draws&&law(run).rule)||'';
  if(!words)return;
  const write=()=>words.split('   /   ').filter(Boolean).reduce((y,part,i)=>wrap(part,872,y,i?22:26,370,i?p.paper:p.amber)+8,286);
  metal(655,234,434,write()-238,null);write();
}
function forecast(){
  const view=battle(run),notes=forecastNotes(view);
  drawEnemies(view.enemies);
  const marked={};
  for(const {icon,safe,slots=[]} of notes)if(!safe)for(const slot of slots)if(view.units[slot]){
    const {x,y}=lift(view.units[slot]),shift=marked[slot]=(marked[slot]??-1)+1;
    glyph(icon,x+100+shift*40,y-1,p.danger);
  }
}
// The first two waves of the tutorial keep the radar dark, because nothing on it matters yet.
const calm=()=>!!run.lesson&&run.wave<3;
// A small map of the field: the tug, your ships and every enemy
function drawScope(){
  const top=DECK+60,left=118;
  box(left,top-6,268,156,'#00251b');
  for(let x=left+44;x<left+268;x+=45)box(x,top,2,146,'#0d4a35');
  for(let y=top+24;y<top+146;y+=33)box(left,y,268,2,'#0d4a35');
  if(docked||arriving()||calm())return;
  if(!reduced)box(left+Math.floor(performance.now()/9)%266,top,2,146,'#2f9e6d');
  const dot=(x,y,size,color)=>box(left+4+x*.153-size/2,top+(y-62)*.27+2-size/2,size,size,color);
  dot(142,MIDDLE,12,p.paper);
  const ships=b?b.units.filter(s=>s.armor):run.fleet.slice(0,berths).map((s,i)=>position(i,Math.min(berths,run.fleet.length)));
  for(const s of ships)dot(s.x,rise(s.y),9,p.mint);
  for(const e of (b||battle(run)).enemies)if(e.hp>0)dot(Math.min(spot(e).x,1650),lift(e).y,e.boss?18:9,e.stalker?'#c9bdff':p.danger);
}
function drawRadar(){
  const fighting=phase==='battle',foes=docked?0:fighting?b.enemies.filter(e=>e.hp>0).length:['ready','pick','spin'].includes(phase)?encounter(run).length:0;
  const notes=commanding()&&!arriving()&&!calm()?forecastNotes(battle(run)):[];
  // The map stays faintly visible behind a warning.
  drawScope();if(notes.length)box(118,DECK+54,268,156,'#00251bd0');
  const pitch=notes.length>2?48:64;
  notes.forEach(({icon,safe,title,hint},i)=>{
    const y=DECK+78+i*pitch;
    glyph(safe?'check':icon,138,y+3,safe?p.mint:p.danger);
    label(title,160,y,20,safe?p.mint:p.paper,222);
    label(hint,160,y+22,20,safe?p.mint:p.amber,222);
  });
  if(fighting)drawAlert();
  box(132,842,235,38,'#00251b');
  if(foes&&!calm())text(foes+(foes===1?' ENEMY':' ENEMIES')+(scan.hidden||arriving()?'':' ▾'),251,870,26,p.mint);
}
// Most urgent first. The radar has room for three.
function forecastNotes(view){
  const notes=[],{order,pod,units}=view,attacker=view.enemies[0];
  if(order){
    const [safe,hint]=orderInfo(order,units,pod);
    notes.push({safe,icon:{Rammer:'ram',Jammer:'bolt',Fortress:'shield'}[order.name],title:order.name.toUpperCase(),hint,
      slots:{Rammer:[0],Jammer:[3,4,5]}[order.name],fix:order.name==='Fortress'?undefined:'fleet'});
  }
  if(pod){
    const blocked=pod.screen>=0,repaired=pod.engineer>=0;
    // A Warden about to be promoted can still become a Rampart
    const pending=units.some(s=>s.type===7&&s.rank>1&&s.path===undefined);
    notes.push({safe:blocked||repaired,icon:'pod',title:'POD HITS '+title(units[pod.victim]).toUpperCase(),slots:[pod.victim],fix:'fleet',
      hint:blocked?types[units[pod.screen].type]+' blocks it':repaired?'Engineer fixes it':pending?'Needs a Rampart':
        screenPlace(pod)?'Frigate in place '+screenPlace(pod):obtainable(3)?'Needs an Engineer':'It switches off'});
  }
  const special=threatInfo(afterPod(run,units,pod));
  if(special)notes.push(special);
  const breacher=run.perks.includes(8);
  if(attacker.plates)notes.push({safe:breacher,icon:'shield',title:'SHIELDS: '+attacker.plates+' SHOTS',hint:breacher?'Armor breakers':helpers(0,4)});
  if(attacker.swarm)notes.push({icon:'ram',title:'FAST SWARM',hint:obtainable(1)?'Bombers hit groups':'Bring many ships'});
  else if(attacker.armored&&!order)notes.push({safe:breacher,icon:'shield',title:'ARMORED SHIPS',hint:breacher?'Armor breakers':helpers(1,2)});
  return notes.slice(0,3);
}
// The one change that would have helped most in the last battle
function tip(){
  if(!b.damage)return;
  if(b.stalkerHits)return 'SEND ESCORT stops '+(b.stalkerHits>1?'stalkers. Each one needs a ship.':'a stalker.');
  if(b.rammed)return 'Ship 1 fell, so the boss charged. Put a tough ship there.';
  if(b.jammed)return 'The boss jammed ships 4–6. An Engineer there stops it.';
  if(b.pod&&b.pod.screen<0&&b.pod.engineer<0)return 'A pod switched off ship '+(b.pod.victim+1)+'. '+(screenPlace(b.pod)?'A Frigate in place '+screenPlace(b.pod):'An Engineer')+' stops that.';
  if(b.credits>=5)return 'You went in with '+b.credits+' CR. The SHOP sells ships.';
  if(run.fleet.length>berths)return 'COMBINE spare ships in FLEET to make others stronger.';
}
function highlightText({type,rank,count,part}){
  const name=title({type,rank});
  return part===0?types[type]+' escort · saved the tug in wave '+count:
    part===1?name+' · warhead · '+count+(count===1?' enemy':' enemies')+' hit in 1 shot':'Shield plates · stopped '+count+' damage';
}
function recap(){
  const {stats,rows}=report(),best=phase==='end'&&highlight(run);
  if(best)rows.unshift([highlightText(best),p.amber]);
  // A long list starts higher, so the last line stays above the bar.
  const low=run.hull?0:-60,tall=186+low+44*rows.length,up=Math.min(194,522-tall)-194;
  c.save();c.translate(0,up);
  metal(664,194,792,tall,null);
  text(run.hull?run.wave===waveCount?'YOU WON':'WAVE '+run.wave+' CLEAR':'YOUR TUG IS LOST',1060,262,34,run.hull?p.ice:p.danger);
  stats.forEach(([icon,words,color],i)=>{
    const x=1060+(i-(stats.length-1)/2)*(stats.length>2?230:320);
    glyph(icon,x-(words.length>4?86:44),318,color);
    text(words,x+(words.length>4?18:14),328,28,color);
  });
  rows.forEach(([words,color,hull],i)=>{
    const y=384+low+44*i,hero=best&&!i,shown=hero?best.type:hull;
    if(shown!==undefined)portrait(shown,738,y-8,2,hero&&best.rank>1);
    fit(words,shown===undefined?1060:1100,y,24,shown===undefined?725:640,color);
  });
  c.restore();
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
  if(b.stolen)details.push('Thief took '+b.stolen+' CR');
  if(phase==='end')details.push('Wave '+run.wave,run.kills+' kills','Seed '+run.seed);
  const rows=[];
  if(details.length)rows.push([details.join(' · '),p.paper]);
  if(b.salvage!==undefined&&phase!=='end')rows.push(['A free '+types[b.salvage]+(run.fleet.length>berths?' joins your reserve':' joins your fleet'),p.paper,b.salvage]);
  if(b.damage)rows.push([Object.entries(b.breaches).filter(([,loss])=>loss).map(([name,loss])=>({Skiff:'Pod ship',Raider:'Raiders'}[name]||name)+' −'+loss).join(' · ')+' hull',p.danger]);
  const advice=tip();
  if(advice&&(!run.hull||run.wave<waveCount))rows.push([advice,p.amber]);
  if(award)rows.push([award,p.amber]);
  return {stats,rows};
}
// Two containers on tow lines. The gap between them leaves room for the engine of the tug.
const TUGX=124;
let crate;
function drawCargo(hurt){
  crate??=titleFleetContainer();
  for(const [y,side] of [[MIDDLE-70,-1],[MIDDLE+18,1]]){
    for(let i=0;i<9;i++){
      const x=40+i*5,at=MIDDLE+side*(46-i*4);
      box(x-3,at-6,11,12,p.shade);box(x,at-3,5,6,i%3===1?p.amber:'#9daacc');
    }
    c.drawImage(crate,-42,y,96,52);
    if(hurt){c.globalAlpha=.55;box(-42,y,96,52,p.danger);c.globalAlpha=1}
  }
}
function field(now){
  const [dx,dy]=shake(now),push=surge(),wrecked=b?.fx.find(f=>f.body===6),lost=b?.done&&!run.hull;
  box(0,60,1672,DECK-60,p.space);
  c.save();c.translate(dx,dy);
  heavens(now);
  // A breach shakes the tug and shows the hull lost.
  c.save();c.translate(Math.round(push*26),0);
  const since=b&&struck?now-struck.at:Infinity,hurt=since<260;
  c.save();
  if(hurt&&!reduced)c.translate(Math.round(Math.sin(since/16)*7*(1-since/260)),0);
  if(!lost||wrecked?.age<BLAST){
  trail(TUGX,MIDDLE);
  drawCargo(hurt);
  ship(6,TUGX,MIDDLE,8,hurt);
  }
  c.restore();
  if(since<1300)text('−'+struck.loss,142,252-Math.round(Math.min(1,since/300)*14),44,p.danger);
  if(!b&&!arriving()&&!run.escorts.length)text('YOUR TUG',TUGX,262,20,p.paper);
  const escorts=(b||run).escorts;
  escorts.forEach((escort,i)=>{
    const near=reduced||b||i<escorts.length-1||!escortFrom?1:ease((clock-escortAt)/520),y=i?101:rise(147),from=escortFrom||{x:142,y};
    c.save();c.translate(Math.round(from.x+(142-from.x)*near),Math.round(from.y+(y-from.y)*near));c.scale(-1,1);ship(escort.type,0,0,Math.min(7,5+escort.rank));c.restore();
  });
  if(escorts.length)text(escorts.length>1?'2 ESCORTS':'ESCORT',142,226,21,p.mint);
  const met=b&&blocked?now-blocked.at:Infinity;
  if(met<1300&&phase==='battle')text('STALKER BLOCKED'+(blocked.count>1?' ×'+blocked.count:''),244,122-Math.round(Math.min(1,met/300)*14),28,p.mint);
  c.restore();
  drawCover();drawGuard();
  c.save();c.translate(Math.round(push*34),0);
  const join=b?null:joining(),fleet=join?join.before:run.fleet;
  const ships=b?b.units:fleet.slice(0,berths);
  // A boss flies behind your ships when it breaks through.
  if(b){drawEnemies(b.enemies.filter(e=>e.boss));for(const f of b.fx)dying(lift(f))}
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
      const pair=twins(s)===2&&merged();
      // The stars show the rank, so the name goes without it.
      const name=i+1+' '+title({type:s.type,rank:Math.min(2,s.rank)});
      text(name,pos.x-(pair?12:0),pos.y+66,20,p.paper);
      if(pair)text('2/3',pos.x+name.length*6+14,pos.y+66,20,p.amber);
    }
    if(s.rank>1&&!(b&&b.tick<s.jammedUntil))text('★'.repeat(s.rank-1),pos.x,pos.y-46,21,p.amber);
  });
  if(!b){drawReserve(fleet,join);drawLeaving()}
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
      c.strokeStyle=t.repair?p.mint:t.hue===undefined?p.danger:colors[t.hue];c.lineWidth=4;c.beginPath();
      const [from,to]=[t.from,t.to].map(lift);
      c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();
    }
    for(const m of b.mines)text('✦',lift(m).x,lift(m).y,26,p.amber);
    drawEnemies(b.enemies.filter(e=>!e.boss));drawDesigns();
    const drones=b.shots.reduce((n,s)=>n+(s.type===4),0);
    crowded=drones>(crowded?45:75);
    for(const s of b.shots){
      const {x,y}=lift(s);
      if(s.type===4&&!s.warhead){
        // Drones keep the spread of their launch. A big swarm shows one in four, picked by launch time.
        if(crowded&&((b.tick-s.age)*3+Math.round(s.offset/25))%4)continue;
        drone(x+s.offset*.45+Math.sin(s.age*.4+s.offset)*5,y);
      }
      else {
        const goal=lift(s.target),a=Math.atan2(goal.y-y,goal.x-x);
        c.save();c.translate(x,y);c.rotate(a);
        if(s.warhead)drawWarhead(0,0);
        else{box(-30,-3,31,6,colors[s.type]);box(-13,-1,18,3,'white')}
        c.restore();
      }
    }
    for(const f of b.fx)explosion(lift(f));
    const fallen=b.fx.find(f=>f.size===3&&f.age>=BLAST);
    if(fallen)text('BOSS DESTROYED',Math.max(1060,Math.min(1420,fallen.x)),130,40,p.amber);
    drawFeat(now);
    c.restore();
  }else{
    c.restore();
    if(!arriving()&&!docked){
      c.save();c.translate(Math.round((1-settling())*760),0);forecast();c.restore();
    }
    drawOffer();if(!join)drawNews();
    heading();introduce(now);
  }
  drawBossBar();drawFacts(now);
  if(b?.done&&!graduated()&&resultShown()&&(phase==='end'||phase==='report'&&!choiceNext())){
    c.save();c.translate(Math.round((1-resultShown())*980),35);recap();c.restore();
  }
  box(0,0,1672,62,p.space);
  // The shop still belongs to the wave before it.
  const wave=run.wave-Number(!!docked);
  const paused=menuButton.disabled?asleep:p.ice;
  box(14,20,7,24,paused);box(26,20,7,24,paused);
  label((run.lesson?'TUTORIAL ':'WAVE ')+wave+'/'+(run.lesson?lessonWaves:waveCount),46,41,24,p.ice,190);
  // A closed menu keeps its place and goes dark.
  entry([['FLEET ',!manifest.disabled&&p.paper],[ships.length+'/'+berths,p.paper],[' ▾',!manifest.disabled&&p.paper]],366);
  entry([['SHOP ',!shop.disabled&&p.amber],[run.credits+' CR',p.amber],[' ▾',!shop.disabled&&p.amber]],642);
  paintSpeaker();
  text('▶ '+speed+'×',1134,41,25,p.mint);
  text('HULL',1280,41,23);
  for(let i=0;i<12;i++)box(1340+i*26,20,21,23,i<run.hull?p.mint:p.shade);
}
// During a battle the radar reports what happens.
function drawAlert(){
  let lines=[];
  if(b.events.length&&b.tick<160)lines=[b.events.at(-1)];
  if(b.prevented)lines=['Escort stopped a stalker'];
  if(b.order&&b.tick<b.order.tick+65)lines=[b.order.result||{Rammer:'It charges if ship 1 is down',Jammer:'It jams ships 4–6',Fortress:'It raises a shield'}[b.order.name]+' in '+Math.ceil((b.order.tick-b.tick)/30)+'s'];
  if(!lines.length)return;
  box(118,DECK+54,268,156,'#00251b');
  let y=DECK+(lines.length>1?92:108);
  lines.forEach((line,i)=>{y=wrap(line,251,y,21,262,i?p.amber:p.paper)+10});
}
// What follows the fight of each wave. After wave 6 a threat follows the reward.
const thirds=[,'NEW SHIP','REWARD','THREAT','REWARD','EVENT','REWARD','EVENT','REWARD'];
// The four steps of a round. Every spin belongs to the first one, so the light never moves back.
function drawSteps(){
  box(0,STEPS,1672,59,p.space);
  if(phase==='end'){
    if(graduated())return;
    const [x,y,wide,tall]=RERUN;
    box(x,y,wide,tall,p.amber);box(x+3,y+3,wide-6,tall-6,p.shade);
    return text('TRY THIS RUN AGAIN [R]',836,STEPS+38,25,p.amber);
  }
  const now=docked?3:phase==='choice'?b?2:0:{ready:run.spins?0:1,spin:0,pick:0,battle:1,report:2}[phase];
  const turn=run.draws+(phase==='ready'?1:0);
  ['GET SHIPS'+(now?'':' · SPIN '+Math.min(turn,run.draws+run.spins)+' OF '+(run.draws+run.spins)),'FIGHT',phase==='choice'&&b?asking:!run.lesson&&thirds[run.wave-Number(!!docked)]||'REWARD','SHOP'].forEach((name,i)=>{
    const [x,wide]=chips[i],on=i===now;
    if(i)text('›',x-10,STEPS+40,34,'#48627e');
    if(on)box(x,STEPS+4,wide,50,p.amber);
    text((i+1)+' '+name,x+wide/2,STEPS+38,25,on?p.space:'#b3bbdc');
  });
}
// Fighting early is the other choice beside the red button.
function drawEarly(){
  if(radar.disabled||phase==='end')return;
  const [x,y,wide,tall]=EARLY;
  box(x-3,y-3,wide+6,tall+6,p.shade);box(x,y,wide,tall,p.amber);
  fit('FIGHT NOW +'+2*Math.min(2,run.spins)+' CR',x+wide/2,y+33,25,wide-14,p.space);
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
// The window shows one ship at a time.
function reels(now){
  const top=DECK+61,tall=125;
  const picking=phase==='pick',reward=picking?selection():null,kept=keeps();
  box(533,DECK+32,530,21,'#221e23');
  centers.forEach((x,i)=>{
    const moving=phase==='spin'&&!held[i]&&signs[i]!=='tow';
    const shift=moving&&!reduced?Math.max(0,1-(now-spun)/(440+i*155))**2*9:0;
    c.save();c.beginPath();c.roundRect(x-96,top,192,tall,16);c.clip();
    for(let j=Math.floor(shift)-1;j<=Math.floor(shift)+2;j++){
      const id=j===0?row[i]:enlist(run,(row[i]+j+15)%5),y=top+63+Math.round((j-shift)*126);
      box(x-97,y-63,194,126,'#ffe5bc');box(x-97,y+59,194,4,'#ad845c');
      if(id===5)text('★',x,y+12,71,'#a85b19');else ship(id,x,y-12,id===4?7:9,false,false);
      // Only the ship on the line is named. A neighbour's name would sit above it.
      if(Math.abs(j-shift)<.6)text((types[id]||'Wild').toUpperCase(),x,y+50,21,p.space);
    }
    const shade=c.createLinearGradient(0,top,0,top+tall);
    for(const [a,col] of [[0,'#2b170cb0'],[.2,'#67300400'],[.88,'#67300400'],[1,'#241205b0']])shade.addColorStop(a,col);
    c.fillStyle=shade;c.fillRect(x-96,top,192,tall);c.restore();
    // The ships that TAKE leaves behind go dark.
    const idle=docked||phase==='ready'&&!run.spins||['battle','report','end','choice'].includes(phase);
    const joins=reward&&!alone(reward)&&kept[i];
    if(idle||reward&&!joins){
      c.save();c.beginPath();c.roundRect(x-96,top,192,tall,16);c.clip();box(x-96,top,192,tall,'#1b0f0a8c');c.restore();
    }
    if(joins){c.strokeStyle=p.amber;c.lineWidth=7;c.beginPath();c.roundRect(x-94,top+2,188,tall-4,14);c.stroke()}
    const sign=picking&&signs[i];
    if(sign){box(x-92,DECK+31,184,24,p.shade);fit(sign==='tow'?'TOWED':gear(run,sign)[0].toUpperCase(),x,DECK+50,21,176,p.amber)}
  });
  // One wide plate covers the four small ones of the cockpit.
  const x=centers[0]-66,wide=centers[3]-centers[0]+132,on=canRespin(),locked=lessonLock(),closed=phase!=='pick'||locked&&!aimsOf(locked).includes(again);
  box(x,858,wide,55,p.shade);
  // The slot keeps its name while there is nothing to respin.
  box(x+3,861,wide-6,49,on?p.amber:closed?'#1b1738':'#2a2350');
  text(closed?'RESPIN':respinText(),(centers[0]+centers[3])/2,895,28,on?p.space:closed?'#575182':'#b3bbdc');
  drawTow();
  drawRadar();
  box(1415,DECK+130,188,70,'#ac2124');
  // The button goes dark while it has nothing to do.
  const dark=action.disabled||!!docked,won=reward&&!alone(reward)&&reward.count+Number(reward.bonus);
  const verb=guideStep()?.next?'NEXT':docked||phase==='choice'||graduated()?'':{ready:run.spins?'SPIN':'FIGHT',pick:!reward?'PICK':won?'TAKE':'SKIP',spin:'SPIN',battle:'FIGHT',report:'NEXT',end:'NEW RUN'}[phase];
  const count=verb==='PICK'?'1 KIND':verb==='TAKE'?won+(won>1?' SHIPS':' SHIP'):'';
  if(dark){c.fillStyle='#1b0f0a9c';c.beginPath();c.roundRect(1397,771,224,108,12);c.fill()}
  fit(verb,1509,DECK+(count?172:180),count?38:42,184,dark?'#b98a84':undefined);
  if(count)text(count,1509,DECK+200,24,p.paper);
  drawSteps();drawEarly();
}
function draw(now){
  readPad();
  if(home.open){
    previous=now;paintTitle(titleScene,reduced?0:now);
    return requestAnimationFrame(draw);
  }
  passTime(Math.min(150,now-previous));
  if(phase==='spin'&&!menu.open&&now-spun>(reduced?40:915)){phase='pick';update()}
  if(phase==='ready'&&!frozen()&&!joining()&&!arriving()&&!promote())scout();
  if(phase==='battle'&&!mixer.open&&!menu.open){
    const before={tick:b.tick,damage:b.damage,prevented:b.prevented,resolved:!!b.order?.result,part:b.part};
    elapsed+=Math.min(150,now-previous)*speed*pace();
    while(elapsed>=1000/30&&!b.done){tick(run,b);spread(b);elapsed-=1000/30}
    // Hits or blocks that land close together show their total
    if(b.damage>before.damage)struck={at:now,loss:b.damage-before.damage+(struck&&now-struck.at<1300?struck.loss:0)};
    if(b.prevented>before.prevented)blocked={at:now,count:blocked&&now-blocked.at<1300?blocked.count+1:1};
    if(b.part!==before.part)feat={...b.part,b,at:now};
    if(b.tick!==before.tick)sound.combatFrame(b,before);
    if(b.done){
      endedAt=clock;
      if(!run.hull){
        b.fx.push({x:TUGX,y:277,color:p.danger,size:3,body:6,age:0,life:66});
        sound.rupture();
      }
      b.finale=b.fx.some(f=>f.size===3);
      sound.finish(run);
      phase=run.hull&&run.wave<(run.lesson?lessonWaves:waveCount)?'report':'end';
      news=phase==='report'?'Wave '+run.wave+' clear.':(run.hull?'You won. ':'Your tug is lost. ')+run.kills+' kills.';
      if(phase==='end')recordRun();
      update();
    }
  }
  // Let the last shots, beams and explosions play out behind the result.
  else if(b?.done&&!frozen()){
    const step=Math.min(150,now-previous)*.03*pace();
    b.fx=b.fx.filter(f=>(f.age+=step)<f.life);
    b.tracers=b.tracers.filter(t=>(t.life-=step)>0);
    b.mines=b.mines.filter(m=>(m.fuse-=step)>0);
    b.shots=b.shots.filter(s=>{
      const at=s.at||s,goal=spot(s.target),dx=goal.x-at.x,dy=goal.y-at.y,left=Math.hypot(dx,dy),go=24*step;
      if(left<=go)return false;
      at.x+=dx/left*go;at.y+=dy/left*go;
      return true;
    });
  }
  if(phase==='report'&&choiceNext()&&!frozen()&&resultShown()===1)between();
  if(graduated()&&!frozen()&&resultShown()===1)graduate();
  previous=now;
  c.drawImage(art,0,DECK);
  c.save();c.beginPath();c.rect(0,0,1672,DECK);c.clip();field(now);c.restore();
  reels(now);guidePaint(now);
  requestAnimationFrame(draw);
}
canvas.addEventListener('click',e=>{if(!lessonLock())inspect(e)});
main.addEventListener('click',e=>{
  const el=e.target.closest('button');
  if(el)presses++;
  if(el&&!menu.open&&!mixer.open&&!home.open&&![menuButton,speakerButton,tutor].includes(el)&&!el.closest('#captains'))started=true;
  if(el&&![guard,recall,radar,action].includes(el))sound.notes([520],.03,.065);
},true);
art.onload=()=>{c.imageSmoothingEnabled=false;makeSky();boot();requestAnimationFrame(draw)};
