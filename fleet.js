const waveCount=9,lessonSeed=3;
// Simulation runs at 30 Hz. Reel draws are independent of frame rate and battle length.
const types=['Fighter','Bomber','Frigate','Engineer','Carrier'];
const evolved=['Interceptor','Siege wing','Dreadnought','Foundry','Mothership'];
const jobs=['Rapid laser fire','Missiles deal splash damage','Heavy railgun','Repairs hull after battle','Launches drones'];
function random(seed){
  let x=seed|0;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};
}
const paths=[
  [['Ace','Nearly 2× fire rate.'],['Wing leader','+1 drone per shot.']],
  [['Demolition','2× blast radius.'],['Torpedo','2× direct and splash damage.']],
  [['Lancer','Railgun also hits the ship behind. 2× damage against bosses.'],['Barrage','+50% fire rate.']],
  [['Medic','+2 hull after battle. While active, breaches cost 1 less hull.'],['Armorer','While active, all ships deal +25% damage.']],
  [['Hive','+3 drones per salvo.'],['Reactor','Drone hits cut launch cooldown by 0.17s.']]
];
const equipment=[
  ['Mine racks','Drone hits drop mines that deal 25% damage to nearby enemies.'],
  ['Salvage coil','Mine hits and missile impacts speed up carrier launches by up to 70%.'],
  ['Beacon','Last reel wild on each wave’s first spin.'],
  ['Afterburner','+1 respin per wave.'],
  ['Hangar','Frigates launch 1 drone per shot.'],
  ['Distress call','More carriers on the reels.'],
  ['Repair crew','+1 hull after each wave.'],
  ['Overdrive','All ships fire up to 25% faster.']
];
// Waves 4-6 and 7-9 each follow a chosen route. Every route has one threat and one reward.
const routes=[
  ['Relay Belt','Boarding pods every wave','+1 spin per wave'],
  ['Glass Shoals','Glass plates absorb the first hits on every enemy','A salvaged ship joins each wave'],
  ['Silent Reach','A stalker every wave. Only an escort stops it','+2 CR per wave']
];
// A captain's own ship takes the place of every carrier: on the reels, in the shop and as the jackpot bonus.
const captains=[
  {name:'Tug captain',fleet:[0,0,2],star:4,power:1,rule:'Jackpots add a carrier'},
  {name:'Squadron leader',fleet:[0,0,3],star:0,power:1,rule:'Fighters replace carriers'},
  {name:'Bombardier',fleet:[1,1,2],star:1,power:2,rule:'Bombers replace carriers · Bomber damage 2×'},
  {name:'Commodore',fleet:[2,2,1],star:2,power:1,rule:'Frigates replace carriers'}
];
// Each danger level keeps the rules of the levels below it.
const dangers=['Standard rules','Enemy hull +10%','Shop prices +1 CR','Enemy speed +10%','Start hull 8'];
const starOf=run=>captains[run.captain].star;
const enlist=(run,type)=>type===4?starOf(run):type;
function gear(run,id){
  const [name,effect]=equipment[id];
  return [name,effect.replace('carrier',types[starOf(run)].toLowerCase())];
}
function routeOf(run){return run.wave>3?run.routes[Math.floor((run.wave-4)/3)]:null}
function routeChoices(run){
  const open=(run.wave===3||run.wave===6)&&run.routes[run.wave/3-1]===null;
  return open?[0,1,2].filter(i=>!run.routes.includes(i)):[];
}
function pickRoute(run,id){
  if(!routeChoices(run).includes(id))return false;
  run.routes[run.wave/3-1]=id;
  return true;
}
function salvaged(run){return enlist(run,Math.floor(random(run.seed*31+run.wave*977)()*5))}
function options(run){
  // Salvage coil only helps carriers
  const pool=equipment.map((_,i)=>i).filter(i=>!run.perks.includes(i)&&(i!==1||starOf(run)===4));
  const rand=random((run.seed+17)*503+run.wave*293);
  const picks=[];
  while(pool.length&&picks.length<3)picks.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);
  return picks;
}
function start(seed,captain=0,danger=1){
  return {seed,captain,danger,escort:null,escortCarrier:false,rescue:false,credits:5,spins:2,draws:0,rerolls:0,stock:[],bias:null,wave:1,hull:danger>4?8:12,kills:0,jackpots:0,perks:[],branches:{},routes:[null,null],fleet:captains[captain].fleet.map(type=>({type,rank:1}))};
}
// Fixed mid-run position with one stalker on the way. Both choices use ordinary recruitment and combat.
function escortPractice(){
  const run=start(132);
  run.wave=4;run.hull=2;run.spins=1;run.rerolls=1;
  run.fleet=[2,1,0,4].map((type,i)=>({type,rank:i===0?2:1}));
  run.branches={0:0,2:0};
  return {run,row:spinCost(run)};
}
function drawReels(run,old=[],held=[],attempt=1){
  const rand=random((run.seed*7919+run.wave*1013+Math.max(0,run.draws-1)*8191+old.length*3433*attempt)>>>0);
  const star=starOf(run),bag=[0,0,0,1,1,2,2,3,3,star];
  if(run.perks.includes(5))bag.push(star,star);
  if(run.bias!==null)bag.push(run.bias,run.bias,run.bias,run.bias);
  const row=Array.from({length:4},(_,i)=>held[i]?old[i]:bag[Math.floor(rand()*bag.length)]);
  if(!old.length&&run.draws<=1&&run.perks.includes(2))row[3]=5;
  return row;
}
function spinCost(run,old=[],held=[]){
  if(old.length){
    if(held.filter(Boolean).length===4||run.rerolls>=1+Number(run.perks.includes(3)))return null;
    run.rerolls++;
  }else{
    if(!run.spins)return null;
    run.spins--;run.draws++;
  }
  return drawReels(run,old,held,run.rerolls);
}
function nextWave(run){
  const relay=Number(routeOf(run)===0);
  run.escort=null;run.escortCarrier=false;run.wave++;run.spins=Math.min(4,run.spins+2)+relay;
  run.draws=run.rerolls=0;run.stock=[];
}
function hireType(run){return enlist(run,(run.seed+run.wave)%5)}
function offers(run){
  const id=options(run)[0],type=hireType(run);
  const list=[
    ['Hire '+types[type],4,jobs[type]],
    ['Tune reels',5,'More '+types[type]+' symbols this run. Replaces previous tuning.'],
    ['Repair',3,'+3 hull.'],
    ['Buy spin',4,'+1 spin.']
  ];
  if(id!==undefined){
    const [name,effect]=gear(run,id);
    list.push([name,7,effect]);
  }
  const extra=Number(run.danger>2);
  return list.map(([name,cost,desc],i)=>({name,cost:cost+extra,desc,available:
    run.credits>=cost+extra&&!run.stock.includes(i)&&!(i===2&&run.hull===12)&&!(i===1&&run.bias===type)}));
}
function earnings(run){
  const bank=Math.min(2,run.spins);
  return {bank,pay:3+bank*2+Number(run.wave%3===0)*2+(routeOf(run)===2?2:0)};
}
function dockPreview(run){
  if(run.wave>=waveCount)return null;
  const {bank,pay}=earnings(run);
  const item=offers({...run,wave:run.wave+1,stock:[]})[0];
  return {name:item.name,cost:item.cost,bank,pay,short:Math.max(0,item.cost-run.credits-pay)};
}
function buy(run,i){
  const item=offers(run)[i];
  if(!item?.available)return false;
  const type=hireType(run);
  run.credits-=item.cost;run.stock.push(i);
  if(i===0)recruit(run,[type],0);
  if(i===1)run.bias=type;
  if(i===2)run.hull=Math.min(12,run.hull+3);
  if(i===3)run.spins++;
  if(i===4)run.perks.push(options(run)[0]);
  return true;
}
function prize(row,index,turn=false){
  const type=row[index]===5?row.find(v=>v!==5):row[index];
  const matches=row.filter(v=>v===type||v===5).length;
  const count=turn&&matches>=2?matches-1:matches;
  return {type,count,bonus:count>=3};
}
function title(ship){return (ship.rank===1?types:evolved)[ship.type]+(ship.rank>2?' Mk '+ship.rank:'')}
const berths=6;
const factions=[
  ['Swarm','Fighters & carriers','+1 drone per salvo'],
  ['Battery','Bombers & frigates','+40% damage'],
  ['Guild','Engineers','Restore 2 armor per active ship every 3s']
];
const allegiance=[0,1,1,2,0];
function cohesion(run){
  const points=[0,0,0];
  for(const s of run.fleet.slice(0,berths))points[allegiance[s.type]]+=s.rank;
  return points;
}
function swapShips(run,a,b){
  if(!run.fleet[a]||!run.fleet[b]||a===b)return false;
  [run.fleet[a],run.fleet[b]]=[run.fleet[b],run.fleet[a]];
  return true;
}
function gain(ship){return 3**(ship.rank-1)+(ship.xp||0)}
function absorb(run,donor,target){
  const ship=run.fleet[target],part=run.fleet[donor];
  if(!ship||!part||ship===part)return false;
  ship.xp=(ship.xp||0)+gain(part);
  run.fleet.splice(donor,1);
  return true;
}
function armor(ship){return [3,4,9,3,5][ship.type]+(ship.rank-1)*2}
function recruit(run,row,index,turn=false){
  const divert=turn&&run.escort==null&&prize(row,index).count>=2;
  const {type,count,bonus}=prize(row,index,divert);
  if(divert){
    run.escort=type;
    // A broken triple sends its bonus ship to defend the convoy too.
    run.escortCarrier=count===2;
  }
  const arrivals=Array(count).fill(type);
  if(bonus){arrivals.push(starOf(run));run.jackpots++}
  const upgrades=[];
  for(const id of arrivals){
    let rank=1,xp=0,slot=run.fleet.length;
    while(true){
      const peers=run.fleet.filter(s=>s.type===id&&s.rank===rank);
      if(peers.length<2)break;
      slot=Math.min(slot,run.fleet.indexOf(peers[0]));
      xp+=peers.reduce((sum,s)=>sum+(s.xp||0),0);
      run.fleet=run.fleet.filter(s=>!peers.includes(s));
      rank++;
    }
    const ship={type:id,rank};
    if(xp)ship.xp=xp;
    run.fleet.splice(slot,0,ship);
    if(rank>1)upgrades.push(title(ship));
  }
  return {type,count,bonus,upgrades};
}
function position(i,n){
  const rows=Math.min(3,n);
  return {x:i<3?570:338,y:277+(i%3-(rows-1)/2)*119};
}
function upgrade(run,ship){
  return ship.rank>1?run.branches[ship.type]:undefined;
}
function pattern(wave){
  if(wave===1)return 'raid';
  if(wave%3===2)return 'boarding';
  return wave%3===1?'swarm':'armor';
}
function encounter(run,kind=pattern(run.wave)){
  const wave=run.wave;
  const rand=random(run.seed+wave*719),route=routeOf(run),bossWave=wave%3===0;
  const list=Array.from({length:4+wave+(kind==='swarm'?4:0)},(_,i)=>{
    const boss=i===0&&bossWave;
    const armored=kind==='armor'&&(boss||i%3===0);
    const swarm=kind==='swarm';
    // From wave 4, light scouts run ahead of slow heavy ships, so breaches come one at a time.
    const pace=wave>3&&!boss?(i*7%10)/9-.5:0;
    const ramp=wave===waveCount?1.4:wave>3?1+.2*(wave-3):1;
    const hp=Math.round((15+wave*wave*16)*(run.danger>1?1.1:1)*ramp*(boss?(wave===waveCount?10:4):1)*(swarm ? .55 : armored ? .85 : 1)*(1-.8*pace));
    const x=1190+Math.floor(i/5)*178+rand()*36;
    const skiff=route===0?i===Number(bossWave):i===0&&kind==='boarding';
    return {armored,swarm,skiff,plates:route===1?(wave>6?5:3):0,x,y:123+i%5*77+rand()*8,speed:(run.danger>3?1.1:1)*(boss?2.45:(1.55+rand()*.65+wave*.32)*(swarm?1.25:1)*(1+.9*pace)),hp,max:hp,boss,flash:0};
  });
  for(let i=0;i<stalkers(run);i++){
    // Take the next free place in the formation. A full formation leaves the gaps between columns.
    const n=list.length,free=n<15;
    const x=free?1208+Math.floor(n/5)*178:1297+i*178,y=free?127+n%5*77:238+i*154;
    const speed=(x-185)/(263+i*30);
    list.push({stalker:true,armored:false,swarm:false,skiff:false,plates:0,boss:false,x,y,speed,hp:1,max:1,flash:0});
  }
  return list;
}
// Stalkers cannot be shot. They reach the tug in about nine seconds unless an escort meets them.
function stalkers(run){
  // Wave 4 introduces one and the last wave brings two. Silent Reach has at least one in every wave.
  const base=run.wave===waveCount?2:Number(run.wave===4);
  return Math.max(base,Number(routeOf(run)===2));
}
// One entry per stalker in this wave. Ships sent back this turn count before launch.
function stalkerCover(run,b,turning=0){
  const sent=b?Number(b.escort!=null)+Number(b.escortCarrier):
    run.escort!=null?1+Number(run.escortCarrier):turning;
  const gone=b?b.enemies.filter(e=>e.stalker&&e.hp<=0).length:0;
  const stopped=b?gone-b.stalkerHits:0;
  return Array.from({length:stalkers(run)},(_,i)=>
    i<stopped?'stopped':i<gone?'hit':i-gone<sent?'covered':'open');
}
function volley(units,enemies,number){
  const attacker=enemies.find(e=>e.hp>0&&!e.stalker);
  const front=units.slice(0,3).filter(s=>s.armor>0);
  const targets=front.length?front:units.filter(s=>s.armor>0);
  const target=targets[(number-1)%targets.length];
  return {attacker,target,damage:attacker?.boss?4:3};
}
function boarding(run,units,enemies){
  const source=enemies.findIndex(e=>e.skiff);
  if(source<0)return null;
  let victim=units.findIndex(s=>s.type===4);
  if(victim<0)victim=units.length>3?3:0;
  const lane=victim%3;
  const screen=victim>=3&&units[lane].type===2?lane:-1;
  const engineer=units.findIndex((s,i)=>s.type===3&&i!==victim);
  return {source,victim,lane,screen,engineer,rescue:run.rescue&&engineer>=0,impact:55};
}
// Lock each order at launch. A destroyed flagship cannot resolve its order.
function bossOrder(run){
  if(run.wave===9)return {name:'Aegis',tick:60,duration:90,countered:run.spins>0,canBuy:offers(run)[3].available};
  if(run.wave===6)return {name:'Blackout',tick:120,target:3,duration:150};
  if(run.wave===3)return {name:'Ram',tick:120,target:0};
  return null;
}
function resolveOrder(b){
  const order=b.order, boss=b.enemies[0];
  if(!order||order.result)return;
  if(!boss||boss.hp<=0){
    order.result='Flagship destroyed before '+order.name;
    return;
  }
  if(b.tick!==order.tick)return;
  const target=b.units[order.target];
  if(order.name==='Aegis'){
    if(order.countered)order.result='Saved spin blocked the shield.';
    else{
      b.shieldUntil=b.tick+order.duration;
      order.result='Enemy damage taken halved for 3s.';
    }
  }
  if(order.name==='Blackout'){
    if(!target)order.result='No rear ships to jam.';
    else if(target.type===3&&target.armor){
      order.result='Engineer blocked the jam.';
      b.tracers.push({from:target,to:boss,life:14,repair:true});
    }else{
      order.result='Rear guns jammed for 5s.';
      for(const s of b.units.slice(3)){
        s.jammedUntil=b.tick+order.duration;
        b.tracers.push({from:boss,to:s,life:16});
      }
    }
  }
  if(order.name==='Ram'){
    if(target?.armor){
      order.result='Slot 1 held. Ram stopped.';
      b.tracers.push({from:target,to:boss,life:14,repair:true});
    }else{
      boss.speed*=1.8;
      order.result='Slot 1 down. Boss speed +80%.';
    }
  }
}
// An active medic softens every breach.
function breachLoss(units,e){
  return (e.boss?4:e.stalker?3:2)-Number(units.some(s=>s.armor&&s.type===3&&s.path===0));
}
function battle(run,kind=pattern(run.wave)){
  const units=run.fleet.slice(0,berths).map((s,i)=>({...s,armor:armor(s),...position(i,Math.min(berths,run.fleet.length)),cool:i*2,path:upgrade(run,s)}));
  const enemies=encounter(run,kind);
  return {order:bossOrder(run),escort:run.escort,escortCarrier:run.escortCarrier,prevented:0,units,enemies,pod:boarding(run,units,enemies),events:[],breaches:{Boss:0,Skiff:0,Stalker:0,Raider:0},stalkerHits:0,triggers:[0,0,0],points:cohesion(run),tracers:[],shots:[],fx:[],mines:[],tick:0,coil:0,done:false,damage:0,repaired:0};
}
function tick(run,b){
  if(b.done)return;
  b.tick++;
  const {units,enemies,shots,fx}=b,{star,power}=captains[run.captain];
  function explode(e,color){fx.push({x:e.x,y:e.y,color,age:0})}
  function hit(e,damage){
    if(e.hp<=0||e.stalker)return;
    if(e.plates){e.plates--;e.flash=3;return}
    if(e.armored)damage=Math.max(damage*.25,damage-3);
    if(b.tick<b.shieldUntil)damage*=.5;
    e.hp-=damage;e.flash=3;
    if(e.hp<=0){run.kills++;explode(e,'#ffb83d')}
  }
  const pod=b.pod;
  if(pod&&b.tick===pod.impact){
    const screened=pod.screen>=0;
    const target=units[screened?pod.screen:pod.victim];
    target.hits=(target.hits||0)+1;
    target.armor=screened?target.armor-2:0;
    explode(target,screened?'#65f7ff':'#ff4767');
    b.events.push(screened?title(target)+' blocked the pod. −2 armor.':title(target)+' boarded. Systems offline.');
  }
  if(pod&&b.tick===pod.impact+24&&pod.screen<0&&pod.rescue){
    const engineer=units[pod.engineer],ship=units[pod.victim];
    if(engineer.armor){
      ship.armor=armor(ship);
      engineer.spentRepair=true;
      b.tracers.push({from:engineer,to:ship,life:18,repair:true});
      b.events.push(title(ship)+' restored. Engineer skips hull repair.');
    }
  }
  b.tracers=b.tracers.filter(t=>--t.life>0);
  if(b.tick%90===0&&b.points[2]>=3){
    for(const s of units)if(s.armor>0&&s.armor<armor(s)){
      b.triggers[2]+=Math.min(2,armor(s)-s.armor);
      s.armor=Math.min(armor(s),s.armor+2);
    }
  }
  if(b.tick%100===0){
    const {attacker,target,damage}=volley(units,enemies,b.tick/100);
    if(attacker&&target){
      b.tracers.push({from:attacker,to:target,life:10});
      target.hits=(target.hits||0)+1;
      target.armor=Math.max(0,target.armor-damage);
      if(!target.armor)explode(target,'#6adaff');
    }
  }
  resolveOrder(b);
  const closest=()=>enemies.filter(e=>e.hp>0&&!e.stalker).sort((a,b)=>a.x-b.x)[0];
  const armorer=units.some(s=>s.armor&&s.type===3&&s.path===1);
  for(const [i,s] of units.entries()){
    if(!s.armor)continue;
    const home=position(i,units.length);
    s.y=home.y+12*Math.sin(b.tick*.054+i);
    s.x=home.x+Math.sin(b.tick*.065+i)*24;
    if(b.tick<s.jammedUntil)continue;
    if(--s.cool>0)continue;
    const target=closest();
    if(!target)break;
    let strength=(4**(s.rank-1)+.55*(s.xp||0))*(s.type===star?power:1);
    if(b.points[1]>=3&&allegiance[s.type]===1){strength*=1.4;b.triggers[1]++}
    if(armorer)strength*=1.25;
    if(s.type===1&&s.path===1)strength*=2;
    s.cool=[13,48,30,38,51][s.type];
    if(s.type===0&&s.path===0)s.cool=Math.ceil(s.cool/2);
    if(s.type===2&&s.path===1)s.cool=20;
    if(run.perks.includes(7))s.cool=Math.ceil(s.cool*.8);
    if((s.type===0&&s.path===1)||(s.type===2&&run.perks.includes(4))){
      shots.push({x:s.x,y:s.y,target,type:4,damage:2*strength,offset:50,age:0});
    }
    if(b.points[0]>=3&&allegiance[s.type]===0){
      b.triggers[0]++;
      shots.push({x:s.x,y:s.y,target,type:4,damage:strength,offset:-30,age:0});
    }
    const burst=s.type===4?(s.path===0?7:4):1;
    for(let j=0;j<burst;j++)shots.push({x:s.x+30,y:s.y+(j-1)*9,source:s,target,type:s.type,
      damage:[2,6,6,2,8][s.type]*strength,offset:(j-1.5)*50,age:0});
  }
  function recharge(){
    // At most once every 10 ticks, so carriers cannot recharge each other without end
    if(!run.perks.includes(1)||b.tick<b.coil)return;
    b.coil=b.tick+10;
    for(const u of units)if(u.type===4)u.cool-=7;
  }
  for(const mine of b.mines){
    if(--mine.fuse===0){
      explode(mine,'#ff84df');
      for(const e of enemies)if(e.hp>0&&Math.hypot(mine.x-e.x,mine.y-e.y)<175){
        hit(e,mine.damage);recharge();
      }
    }
  }
  b.mines=b.mines.filter(m=>m.fuse>0);
  for(const shot of shots){
    if(shot.target.hp<=0)shot.target=closest();
    if(!shot.target)continue;
    const e=shot.target, dx=e.x-shot.x,dy=e.y-shot.y;
    const d=Math.hypot(dx,dy),speed=[45,22,55,36,17][shot.type];
    shot.age++;
    if(d<=speed){
      shot.spent=true;
      const lancer=shot.type===2&&shot.source.path===0;
      hit(e,shot.damage*(lancer&&e.boss?2:1));
      if(lancer&&!shot.pierced){
        const away=o=>Math.hypot(o.x-e.x,o.y-e.y);
        const next=enemies.filter(o=>o!==e&&o.hp>0&&!o.stalker&&o.x>=e.x).sort((a,b)=>away(a)-away(b))[0];
        if(next)Object.assign(shot,{spent:false,pierced:true,target:next,x:e.x,y:e.y});
      }
      if(shot.type===4){
        if(shot.source?.path===1)shot.source.cool-=5;
        if(run.perks.includes(0))b.mines.push({x:e.x,y:e.y,fuse:9,damage:shot.damage/4});
      }
      if(shot.type===1){
        recharge();explode(e,'#ff8950');
        for(const other of enemies)if(other!==e&&Math.hypot(e.x-other.x,e.y-other.y)<(shot.source.path===0?310:155))hit(other,shot.damage/2);
      }
    }else{
      shot.x+=dx*speed/d;
      shot.y+=dy*speed/d+(shot.type===4&&shot.age<12?shot.offset/12:0);
    }
  }
  b.shots=shots.filter(s=>!s.spent&&s.target);
  for(const e of enemies){
    if(e.hp<=0)continue;
    e.x-=e.speed;e.flash--;
    // Stalkers curve in to the escort, or to the tug without one. Nothing aims at them, so this changes only the picture.
    if(e.stalker&&e.x<470)e.y+=((b.escort!=null?147:277)-e.y)*.09;
    if(e.x<185){
      const loss=breachLoss(units,e);
      if(b.escort!=null){
        b.prevented+=loss;
        b.tracers.push({from:{x:142,y:147},to:e,life:10,repair:true});
        b.escort=b.escortCarrier?star:null;
        b.escortCarrier=false;
        explode(e,'#65ffbb');e.hp=0;
        continue;
      }
      b.breaches[e.boss?'Boss':e.skiff?'Skiff':e.stalker?'Stalker':'Raider']+=loss;
      b.damage+=loss;b.stalkerHits+=Number(e.stalker);
      run.hull=Math.max(0,run.hull-loss);
      explode(e,'#ff486d');e.hp=0;
    }
  }
  b.fx=fx.filter(f=>++f.age<19);
  if(!run.hull||!enemies.some(e=>e.hp>0)){
    b.done=true;
    if(b.order&&!b.order.result)b.order.result=b.order.name+' cancelled';
    if(run.hull){
      const {bank,pay}=earnings(run);
      b.pay=pay;
      // Hull repairs cannot undo a breach. Credits are earned either way.
      b.banked=bank;
      if(b.damage)run.spins=0;
      run.credits+=b.pay;
      const repair=Number(run.perks.includes(6))+units.filter(s=>s.armor&&s.type===3&&!s.spentRepair).reduce((a,s)=>a+s.rank+(s.path===0?2:0),0);
      b.repaired=Math.min(12-run.hull,repair);run.hull+=b.repaired;
      if(routeOf(run)===1){
        b.salvage=salvaged(run);recruit(run,[b.salvage],0);
      }
    }
  }
}
if(typeof module!=='undefined')module.exports={captains,dangers,starOf,gear,routes,routeOf,routeChoices,pickRoute,stalkers,stalkerCover,bossOrder,escortPractice,pattern,earnings,dockPreview,encounter,breachLoss,volley,lessonSeed,berths,swapShips,absorb,cohesion,armor,spinCost,nextWave,offers,buy,equipment,paths,options,start,drawReels,recruit,prize,battle,tick};
