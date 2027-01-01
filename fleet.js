const waveCount=9,lessonSeed=5154,lessonWaves=3;
// The rolls of the tutorial for each spin of waves 1 and 2. A second row is what the respin brings.
const lessonRolls=[[[[1,1,0,2]],[[3,0,2,4]]],[[[2,3,2,0],[2,2,2,1]],[[3,1,3,0]]]];
// Simulation runs at 30 Hz. Reel draws are independent of frame rate and battle length.
// Type 5 is a wild on the reels and the raider hull in battle. Hull 6 is the tug.
const types=['Fighter','Bomber','Frigate','Engineer','Carrier',,,'Warden','Snare','Prospector'];
const evolved=['Interceptor','Siege wing','Dreadnought','Foundry','Mothership',,,'Bastion','Grappler','Excavator'];
const jobs=['Rapid laser fire','Missiles hit whole groups','Slow, heavy shots','Repairs hull after battle','Sends small drones to attack',,,
  'Enemy shots deal 2 less damage','Slows the nearest enemy by 40%','Earns 1 CR after each win'];
const guns=[
  {cool:13,damage:2,speed:45},{cool:48,damage:6,speed:22},{cool:30,damage:6,speed:55},{cool:38,damage:2,speed:36},{cool:51,damage:8,speed:17},,,
  {cool:30,damage:8,speed:40},{cool:30,damage:5,speed:40},{cool:15,damage:3,speed:45}
];
const plating=[3,4,9,3,5,,,8,4,4];
// One design per run. It takes the place of a standard family on the reels, in the shop and in events.
const designs=[7,8,9];
function random(seed){
  let x=seed|0;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};
}
const paths=[
  [['Ace','Nearly 2× fire rate.'],['Wing leader','+1 drone per shot.']],
  [['Demolition','Explosions are 2× wider.'],['Torpedo','Missiles deal 2× damage.']],
  [['Lancer','Shots also hit the ship behind. 2× damage against bosses.'],['Barrage','+50% fire rate.']],
  [['Medic','+2 hull after battle. While it flies, enemies that get through cost 1 less hull.'],['Armorer','While it flies, all ships deal +25% damage.']],
  [['Hive','+3 drones per launch.'],['Reactor','Every drone hit brings the next launch 0.17s closer.']],,,
  [['Rampart','Blocks the boarding pod and loses 2 armor.'],['Reflector','Fires back at 4× damage after each enemy shot.']],
  [['Net','Holds 1 more enemy.'],['Crusher','Held enemies take +25% damage.']],
  [['Broker','+2 CR after each win.'],['Privateer','+5% damage per CR held at launch, up to +100%.']]
];
const equipment=[
  ['Drone mines','Drones drop a mine on every hit. Mines hurt all enemies nearby.'],
  ['Quick launch','Mines and missiles that hit make carriers launch faster.'],
  ['Wild ship','In every wave, the 4th ship of your first spin counts as any kind.'],
  ['Extra respin','2 respins per spin instead of 1.'],
  ['Frigate drones','Frigates launch 1 drone with every shot.'],
  ['More Carriers','Carriers turn up more often in your spins.'],
  ['Repair crew','+1 hull after each wave.'],
  ['Overdrive','All ships fire about 20% faster.'],
  ['Armor breakers','Bombers and frigates ignore armor and break shields twice as fast.'],
  ['Chain lasers','Fighter shots jump to a second enemy for half damage.'],
  ['Bounties','+3 CR for each boss and special enemy you destroy.'],
  ['Better pay','+2 CR after each win.']
];
// The first offers of a run hold only equipment that needs no other knowledge.
const plainGear=[2,3,5,6,7,11];
// Waves 4-6 and 7-9 each have one danger and one reward, picked by the player.
const routes=[
  ['Boarding pods','A pod switches off 1 ship in every fight','+1 spin every wave'],
  ['Shielded raiders','Shields absorb the first hits on every enemy','A free ship after every wave'],
  ['Stalkers','1 comes every wave. Only an escort stops it','+2 CR every wave']
];
// A captain's own ship takes the place of every carrier: on the reels, in the shop and as the jackpot bonus.
const captains=[
  {name:'Tug captain',fleet:[0,0,2],star:4,power:1,rule:'3 of a kind adds a carrier'},
  {name:'Squadron leader',fleet:[0,0,3],star:0,power:1,rule:'Fighters replace carriers'},
  {name:'Bombardier',fleet:[1,1,2],star:1,power:2,rule:'Bombers replace carriers · Bomber damage 2×'},
  {name:'Commodore',fleet:[2,2,1],star:2,power:1.15,rule:'Frigates replace carriers · Frigate damage +15%'}
];
// Each danger level keeps the rules of the levels below it.
const dangers=['Standard rules','Enemy hull +10%','Shop prices +1 CR','Enemy speed +10%','Start hull 8'];
// A challenge fixes the captain, the danger and the seed, and changes one rule.
const challenges=[
  {name:'Pairs only',rule:'Only 2 or more of a kind join',captain:0,danger:1,seed:10,pairs:true},
  {name:'Arsenal',rule:'4 pieces of equipment. Enemy hull +75%',captain:1,danger:1,seed:22,perks:[9,0,7,8],toughness:1.75},
  {name:'Swarm season',rule:'Every wave without a boss is a swarm',captain:2,danger:3,seed:36,swarms:true},
  {name:'Ghost fleet',rule:'Stalkers in every wave from wave 2',captain:1,danger:2,seed:3,ghosts:true},
  {name:'Short supply',rule:'Each wave adds 1 spin. Start with 20 CR',captain:3,danger:1,seed:45,spins:1,credits:20},
  {name:'Most wanted',rule:'A special enemy in every wave without a boss',captain:0,danger:3,seed:7,wanted:true}
];
const law=run=>challenges[run.challenge]||{};
const starOf=run=>captains[run.captain].star;
// The family that a design replaces. A captain's own ship always stays.
function retired(run,id){
  const [first,second]={7:[1,2],8:[2,1],9:[0,1]}[id];
  return first===starOf(run)?second:first;
}
const enlist=(run,type)=>type===4?starOf(run):run.design!==null&&retired(run,run.design)===type?run.design:type;
// The choice opens after wave 1.
function draftOpen(run){return run.wave===1&&run.design===null&&!run.lesson}
function draft(run,id){
  if(!draftOpen(run)||!designs.includes(id))return false;
  if(run.bias===retired(run,id))run.bias=id;
  run.design=id;
  return true;
}
function gear(run,id){
  const [name,effect]=equipment[id];
  const star=types[starOf(run)].toLowerCase();
  return [name.replace('Carriers',types[starOf(run)]+'s'),effect.replace(/(c)arriers/i,(_,c)=>(c==='C'?types[starOf(run)]:star)+'s')];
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
  // Quick launch needs carriers, Frigate drones need frigates and Chain lasers need fighters
  const met=type=>type===4?starOf(run)===4:run.design===null||retired(run,run.design)!==type||run.fleet.some(s=>s.type===type);
  const user={1:4,4:2,9:0};
  const pool=equipment.map((_,i)=>i).filter(i=>!run.perks.includes(i)&&(run.wave>3||plainGear.includes(i))&&(!(i in user)||met(user[i])));
  const rand=random((run.seed+17)*503+run.wave*293);
  const picks=[];
  while(pool.length&&picks.length<3)picks.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);
  return picks;
}
// Waves 5 and 7 end with an event. A run meets two of the three, in an order set by its seed.
const events=['Drifting wreck','Distress signal','Shipyard'];
const raiders=3;
function eventAt(run){
  if(run.wave!==5&&run.wave!==7)return null;
  const rand=random(run.seed*131+7),first=Math.floor(rand()*3);
  return run.wave===5?first:(first+1+Math.floor(rand()*2))%3;
}
function might(ship){return 4**(ship.rank-1)+.55*(ship.xp||0)}
// Every deal names its exact cost and gain. A deal that cannot be paid or would change nothing is not available.
function deals(run){
  const id=eventAt(run),part=options(run)[0],crew=enlist(run,(run.seed*3+run.wave)%5);
  const ships=run.fleet.slice(0,berths).map((s,slot)=>({s,slot,name:title(s)+' #'+(slot+1)})).sort((a,b)=>might(b.s)-might(a.s));
  if(id===null)return [];
  const [first,second]=ships;
  const gained=part===undefined?'No equipment left':'Gain '+gear(run,part)[0]+'. '+gear(run,part)[1];
  if(id===0)return [
    {name:'Board the wreck',cost:'−4 hull',gain:gained,available:run.hull>4&&part!==undefined,
      apply(){run.hull-=4;run.perks.push(part)}},
    {name:'Hire the crew',cost:'−4 CR',gain:'Gain 2 '+types[crew]+'s',available:run.credits>=4,
      apply(){run.credits-=4;recruit(run,[crew],0);recruit(run,[crew],0)}}
  ];
  if(id===1)return [
    {name:'Answer the signal',cost:'+'+raiders+' enemies next wave',gain:'+7 CR',available:true,
      apply(){run.raid=run.wave+1;run.credits+=7}},
    {name:'Lend a ship',cost:second?'Lose '+second.name:'No second ship',gain:'+3 spins next wave',available:!!second,
      apply(){vacate(run,second.slot)},arrive(){run.spins+=3}}
  ];
  const best=first.s,xp=Math.round(might(best)/1.4),lost=run.perks[Math.floor(random(run.seed*53+run.wave)()*run.perks.length)];
  return [
    {name:'Overhaul',cost:'−6 CR',gain:first.name+' +'+Math.round(55*xp/might(best))+'% damage',available:run.credits>=6,
      apply(){run.credits-=6;best.xp=(best.xp||0)+xp}},
    {name:'Swap equipment',cost:lost===undefined?'No equipment to swap':'Lose '+gear(run,lost)[0],gain:gained,available:lost!==undefined&&part!==undefined,
      apply(){run.perks.splice(run.perks.indexOf(lost),1,part)}}
  ];
}
// Takes one deal, or none, and starts the next wave.
function settle(run,index){
  const deal=deals(run)[index],taken=!!deal?.available;
  if(taken)deal.apply();
  nextWave(run);
  if(taken)deal.arrive?.();
  return taken;
}
function start(seed,captain=0,danger=1,challenge=null){
  if(challenge!==null)({seed,captain,danger}=challenges[challenge]);
  const {perks=[],credits=5,spins=2}=law({challenge});
  return {seed,captain,danger,challenge,escorts:[],credits,spins,draws:0,rerolls:0,stock:[],bias:null,wave:1,hull:danger>4?8:12,kills:0,jackpots:0,feats:{},perks:[...perks],branches:{},routes:[null,null],raid:0,design:null,fleet:captains[captain].fleet.map(type=>({type,rank:1}))};
}
// Equipment that changed a reel is noted in signs under the number of that reel.
function drawReels(run,old=[],held=[],attempt=1,signs={}){
  const script=run.lesson&&lessonRolls[run.wave-1]?.[run.draws-1]?.[old.length?1:0];
  if(script)return [...script];
  const rand=random((run.seed*7919+run.wave*1013+Math.max(0,run.draws-1)*8191+old.length*3433*attempt)>>>0);
  // 4 stands for the captain's ship
  const bag=[0,0,0,1,1,2,2,3,3,4],symbol=type=>type===run.bias?type:enlist(run,type);
  if(run.perks.includes(5))bag.push(4,4);
  if(run.bias!==null)bag.push(run.bias,run.bias,run.bias,run.bias);
  const row=Array.from({length:4},(_,i)=>{
    if(held[i])return old[i];
    const at=Math.floor(rand()*bag.length);
    if(!i&&!old.length&&run.tow!=null){signs[0]='tow';return run.tow}
    if(attempt>1)signs[i]=3;
    else if(run.perks.includes(5)&&at>9&&at<12)signs[i]=5;
    return symbol(bag[at]);
  });
  if(!old.length&&run.draws<=1&&run.perks.includes(2)){row[3]=5;signs[3]=2}
  return row;
}
const respins=run=>1+Number(run.perks.includes(3));
// Prototype behind ?tow=1. Spends the respin and puts one symbol that TAKE leaves behind on the first reel of the next spin.
function tow(run,row,index,type){
  if(!run.spins||run.rerolls>=respins(run)||row[index]===5||row[index]===type)return false;
  run.tow=row[index];run.rerolls=respins(run);
  return true;
}
function spinCost(run,old=[],held=[],signs){
  if(old.length){
    if(held.filter(Boolean).length===4||run.rerolls>=respins(run))return null;
    run.rerolls++;
  }else{
    if(!run.spins)return null;
    run.spins--;run.draws++;run.rerolls=0;
  }
  const row=drawReels(run,old,held,run.rerolls,signs);
  if(!old.length)run.tow=null;
  return row;
}
function nextWave(run){
  run.escorts=[];run.wave++;
  for(const s of run.fleet)delete s.stand;
  // The pod route pays 1 spin in each of its waves.
  run.spins=Math.min(4,run.spins+(law(run).spins||2))+Number(routeOf(run)===0);
  run.draws=run.rerolls=0;run.stock=[];run.tow=null;
}
function hireType(run){return enlist(run,(run.seed+run.wave)%5)}
function offers(run){
  // A bought upgrade keeps its row until the next wave.
  const id=run.stock.includes(4)?run.perks.at(-1):options(run)[0],type=hireType(run);
  const list=[
    ['Hire '+types[type],4,jobs[type]],
    ['More '+types[type]+'s',5,'More of them in your spins this run.'+(run.bias===null||run.bias===type?'':' '+types[run.bias]+'s go back to normal.')],
    ['Repair',3,'+3 hull.'],
    ['Buy spin',4,'+1 spin.']
  ];
  if(id!==undefined){
    const [name,effect]=gear(run,id);
    list.push([name,7,effect]);
  }
  const extra=Number(run.danger>2);
  return list.map(([name,cost,desc],i)=>{
    const price=cost+extra,bought=run.stock.includes(i);
    const why=i===2&&run.hull===12?'Your hull is full':i===1&&run.bias===type?'You have this':'';
    return {name,cost:price,desc,bought,why,available:!bought&&!why&&run.credits>=price};
  });
}
function earnings(run){
  const bank=Math.min(2,run.spins);
  return {bank,pay:3+bank*2+Number(run.wave%3===0)*2+(routeOf(run)===2?2:0)+(run.perks.includes(11)?2:0)};
}
// Credits from the Prospectors that are still active when the battle is won
function mining(units){return units.reduce((n,s)=>n+(s.type===9&&s.armor?1+(s.path===0?2:0):0),0)}
function dockPreview(run){
  if(run.wave>=waveCount)return null;
  const {bank,pay}=earnings(run);
  const item=offers({...run,wave:run.wave+1,stock:[]})[0];
  // A promotion still to be chosen at launch may be the Broker
  const front=run.fleet.slice(0,berths).map(s=>({...s,armor:armor(s),path:upgrade({branches:{9:0,...run.branches}},s)}));
  const bounty=run.perks.includes(10)&&(run.wave%3===0||specialistAt(run)!==null)?3:0;
  const most=pay+mining(front)+bounty,stolen=threat(run,front)?.take||0;
  // The design choice can still change the ship for hire
  return {name:draftOpen(run)?'Hire':item.name,cost:item.cost,bank,pay,most,least:Math.max(0,item.cost-run.credits-most),short:Math.max(0,item.cost-run.credits+stolen-pay)};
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
function prize(row,index){
  const type=row[index]===5?row.find(v=>v!==5):row[index];
  const count=row.filter(v=>v===type||v===5).length;
  return {type,count,bonus:count>=3};
}
function title(ship){return (ship.rank===1?types:evolved)[ship.type]+(ship.rank>2?' Mk '+ship.rank:'')}
const berths=6;
// Name, members, bonus at 3 levels and bonus at 10 levels
const factions=[
  ['Swarm','Fighters & carriers','+1 drone per shot','They fire about 10% faster'],
  ['Battery','Bombers & frigates','They deal +40% damage','Leftover damage hits the next enemy'],
  ['Guild','Engineers','All ships regain 2 armor every 3s','Lost ships return once with half armor']
];
const allegiance=[0,1,1,2,0,,,2,1,0];
function members(run,i){
  return run.design!==null&&allegiance[run.design]===i?factions[i][1].replace(' & ',', ')+', '+types[run.design].toLowerCase()+'s':factions[i][1];
}
// Ship levels a faction needs for its first and second bonus
const needed=(level=1)=>level>1?10:3;
const active=(run,faction,points=cohesion(run),level=1)=>points[faction]>=needed(level);
function cohesion(run){
  const points=[0,0,0];
  for(const s of run.fleet.slice(0,berths))points[allegiance[s.type]]+=s.rank;
  return points;
}
// The first reserve ship fills an empty place in the fight. Without a reserve the last ship does. Nobody else moves.
function closeRanks(places){
  for(let i=0;i<Math.min(berths,places.length);i++)if(!places[i]){
    const reserve=places.findIndex((s,n)=>s&&n>=berths),from=reserve<0?places.findLastIndex(Boolean):reserve;
    if(from>i)[places[i],places[from]]=[places[from],undefined];
  }
  return places.filter(Boolean);
}
// Takes a ship out of the fleet.
function vacate(run,slot){
  const places=[...run.fleet],[ship]=places.splice(slot,1,undefined);
  run.fleet=closeRanks(places);
  return ship;
}
function swapShips(run,a,b){
  if(!run.fleet[a]||!run.fleet[b]||a===b)return false;
  [run.fleet[a],run.fleet[b]]=[run.fleet[b],run.fleet[a]];
  return true;
}
// Ship a goes into ship b, or the other way round. The weaker one is always used up, and the later one of two equals.
const parts=[,{name:'warhead',effect:'Its first shot hits a group'},{name:'shield plate',effect:'It stops the first hit and shoots back'}];
// Bombers and Prospectors bring a warhead. Frigates, Wardens and Snares bring a plate.
const donated={1:1,9:1,2:2,7:2,8:2};
const partOf=ship=>donated[ship?.type];
const warheadReach=155,warheadPower=6;
function pairUp(run,a,b){
  const [x,y]=[a,b].map(i=>run.fleet[i]);
  if(!x||!y||a===b)return null;
  const [donor,target]=might(x)<might(y)||might(x)===might(y)&&a>b?[a,b]:[b,a];
  const ship=run.fleet[target],before=might(ship);
  return {donor,target,damage:Math.round(55*gain(run.fleet[donor])/before),part:ship.part?undefined:partOf(run.fleet[donor])};
}
function gain(ship){return 3**(ship.rank-1)+(ship.xp||0)}
function absorb(run,donor,target){
  const ship=run.fleet[target],part=run.fleet[donor];
  if(!ship||!part||ship===part)return false;
  ship.xp=(ship.xp||0)+gain(part);
  if(!ship.part&&partOf(part))ship.part=partOf(part);
  vacate(run,donor);
  return true;
}
function armor(ship){return plating[ship.type]+(ship.rank-1)*2}
// A trace receives one entry per arrival: the fleet before and after, and the ships that merged.
function recruit(run,row,index,trace=[]){
  const {type,count,bonus}=prize(row,index);
  // A single from the reels stays behind in a pairs challenge. Hired ships still join.
  if(law(run).pairs&&row.length===4&&count<2)return {type,count:0,bonus,upgrades:[]};
  const arrivals=Array(count).fill(type);
  if(bonus){arrivals.push(starOf(run));run.jackpots++}
  const upgrades=arrivals.map(type=>join(run,{type,rank:1},trace)).filter(s=>s.rank>1).map(title);
  return {type,count,bonus,upgrades};
}
// Puts one ship into the fleet. Three equal ships become one of the next rank, which can set off the next merge.
// The merged ship stands where the first of them stood. The new ship itself comes last, or into a free place.
function join(run,{type,rank,xp=0,part,stand},trace=[],places=[...run.fleet],first=places.length){
  const before=[...run.fleet];
  while(true){
    const peers=places.filter(s=>s?.type===type&&s.rank===rank);
    if(peers.length<2)break;
    first=Math.min(first,places.indexOf(peers[0]));
    xp+=peers.reduce((sum,s)=>sum+(s.xp||0),0);
    part??=peers.find(s=>s.part)?.part;
    for(const peer of peers)places[places.indexOf(peer)]=undefined;
    rank++;
  }
  const ship={type,rank};
  if(xp)ship.xp=xp;
  if(part)ship.part=part;
  if(stand)ship.stand=stand;
  places[first]=ship;run.fleet=closeRanks(places);
  trace.push({ship,before,after:[...run.fleet],peers:before.filter(s=>!run.fleet.includes(s))});
  return ship;
}
// The screen shows this many ships. The others wait behind a number.
const shownShips=berths+5;
// The ship that leaves as an escort is the weakest one. Among equals a reserve ship goes first, then one without a twin.
function spare(run){
  const {fleet}=run,twin=s=>fleet.some(o=>o!==s&&o.type===s.type&&o.rank===s.rank);
  const cost=(s,i)=>might(s)*4-2*(i>=berths)+Number(twin(s));
  return fleet.slice(0,shownShips).reduce((best,s,i)=>best<0||cost(s,i)<=cost(fleet[best],best)?i:best,-1);
}
// One escort for each stalker of this wave. The ship is used up unless it is called back before the fight.
function sendEscort(run,slot=spare(run)){
  if(!run.fleet[slot]||run.fleet.length<2||run.escorts.length>=stalkers(run))return false;
  const before=run.fleet,ship=vacate(run,slot),next=slot<berths&&run.fleet[slot],number=run.escorts.length+1;
  // The ship that takes the place carries the number of the escort, and from is the place it came from.
  for(const s of run.fleet)if(s.stand>=number)delete s.stand;
  if(next)next.stand=number;
  run.escorts.push({...ship,slot,...next&&{from:before.indexOf(next)}});
  return true;
}
function recallEscort(run){
  const last=run.escorts.pop();
  if(!last)return false;
  const {slot,from,...ship}=last,places=[...run.fleet],at=places.findIndex(s=>s.stand===run.escorts.length+1);
  if(at>=0){
    // The two change places again, wherever the other ship stands now.
    const [filler]=places.splice(at,1,undefined);
    delete filler.stand;places.splice(from,0,filler);
  }
  // Without that ship the escort comes last when the fight is full.
  else places.splice(slot<berths&&places.length>=berths?places.length:slot,0,undefined);
  join(run,ship,[],places,places.indexOf(undefined));
  return true;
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
// Waves 5, 7 and 8 each bring a different specialist, in an order set by the seed.
const specialists=['Flak','Shielder','Sniper','Thief'];
function specialistAt(run){
  const turn=(law(run).wanted?[1,2,4,5,7,8]:[5,7,8]).indexOf(run.wave);
  if(turn<0)return null;
  const rand=random(run.seed*197+61),pool=[0,1,2,3],order=[];
  while(pool.length)order.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);
  return order[turn%4];
}
// A carrier launches drones before a pod can disable it, so armor does not matter here
const launchesDrones=(run,units)=>units.some(s=>s.type===4||s.type===0&&s.path===1||s.type===2&&run.perks.includes(4))||active(run,0);
// The active fleet at the first enemy volley, after the pod and the first Guild repair
function afterPod(run,ships,pod){
  const left=ships.slice(0,berths).map(s=>({...s,armor:armor(s),path:upgrade(run,s),plate:s.part===2}));
  if(pod?.screen>=0)left[pod.screen].armor-=2;
  else if(pod&&pod.engineer<0)left[pod.victim].armor=0;
  const guild=level=>active({...run,fleet:left},2,undefined,level);
  if(guild(1))for(const s of left)if(s.armor)s.armor=Math.min(armor(s),s.armor+2);
  if(guild(2))for(const s of left)if(!s.armor)s.armor=Math.ceil(armor(s)/2);
  return left;
}
// What a specialist will do to these ships, and whether they are ready for it.
function threat(run,units,id=specialistAt(run)){
  if(id===null)return null;
  const name=specialists[id],heavy=run.wave>6;
  if(id<2){
    return {name,safe:id===0&&!launchesDrones(run,units)};
  }
  if(id===2){
    const target=units.slice(3).filter(s=>s.armor>0).sort((a,b)=>might(b)-might(a))[0];
    const damage=(heavy?8:6)-(units.some(s=>s.armor>0&&s.type===7)?2:0);
    // Just after the first volley
    return {name,target,damage,tick:110,safe:!target||target.plate||target.armor>damage};
  }
  const take=Math.min(heavy?8:5,run.credits);
  return {name,take,tick:90,safe:!take};
}
// The one line the end of a run shows about a ship. A rescue counts more than a part.
function highlight(run){
  const part=run.feats[0]?0:[1,2].find(id=>run.feats[id]);
  return part===undefined?null:{...run.feats[part],part};
}
// Keeps the best result of each part for the end of the run.
function recordPart(run,b,ship,part,count){
  b.part={ship,part,count,tick:b.tick};
  const best=run.feats[part];
  if(part===2)count+=best?.count||0;
  if(part===2||!(best?.count>=count))run.feats[part]={type:ship.type,rank:ship.rank,count};
}
function holdPlate(run,b,ship,damage){
  // A blocked shot makes the ship fire at once, also while its guns are jammed.
  ship.plate=false;ship.cool=0;ship.counter=true;
  b.fx.push({x:ship.x+58,y:ship.y,color:'#6adaff',size:1,age:0,life:14});
  recordPart(run,b,ship,2,damage);
}
// The Sniper and the Thief act once. The Flak and the Shielder work until they are destroyed.
function resolveThreat(run,b,explode){
  const source=b.enemies.find(e=>e.special!==undefined&&e.hp>0);
  if(!source)return;
  const {target,damage,take,tick}=threat(run,b.units,source.special);
  if(b.tick!==tick)return;
  if(target){
    target.hits=(target.hits||0)+1;
    b.tracers.push({from:source,to:target,life:18});
    if(target.plate)return holdPlate(run,b,target,damage);
    target.armor=Math.max(0,target.armor-damage);
    explode(target,'#ff5566',target.armor?1:2,target.armor?undefined:target.type);
    b.events.push(target.armor?'Sniper hit '+title(target)+'. −'+damage+' armor.':'Sniper disabled '+title(target)+'.');
  }
  if(take){
    run.credits-=take;b.stolen=take;
    b.tracers.push({from:{x:142,y:277},to:source,life:18});
    b.events.push('Thief took '+take+' CR.');
  }
}
const formation=run=>run.lesson?'raid':law(run).swarms&&run.wave%3?'swarm':pattern(run.wave);
// Specialists take the place of the skiff that boards a ship, except in the Relay Belt.
const skiffDue=(run,kind=formation(run))=>!run.lesson&&(routeOf(run)===0||kind==='boarding'&&specialistAt(run)===null);
function encounter(run,kind=formation(run)){
  const wave=run.wave;
  const rand=random(run.seed+wave*719),route=routeOf(run),bossWave=wave%3===0,specialist=specialistAt(run);
  // Every second column stands half a row lower, so no enemy hides another. A boss takes the middle row.
  const spot=i=>{
    const row=bossWave?[2,1,0][i]??i%5:i%5;
    const gap=bossWave&&i<5?[0,-10,0,10,0][row]:0;
    return {x:1190+Math.floor(i/5)*178,y:99+row*77+gap+(Math.floor(i/5)%2?38:0)};
  };
  const list=Array.from({length:4+wave+(kind==='swarm'?4:0)+(run.raid===wave?raiders:0)},(_,i)=>{
    const boss=i===0&&bossWave;
    const armored=kind==='armor'&&(boss||i%3===0);
    const special=i===2&&specialist!==null?specialist:undefined;
    const swarm=kind==='swarm'&&special===undefined;
    // From wave 4, light scouts run ahead of slow heavy ships, so breaches come one at a time.
    const pace=wave>3&&!boss?(i*7%10)/9-.5:0;
    const ramp=[1.5,1.7,1.5,1.85,2.06,1.86][wave-4]||1;
    const hp=Math.round((15+wave*wave*15)*(law(run).toughness||(run.lesson&&[2.2,2][wave-1])||1)*(run.danger>1?1.1:1)*ramp*(boss?({6:2.5,9:10}[wave]||4):1)*(swarm ? .55 : armored ? .85 : special===undefined ? 1 : 1.8)*(1-.8*pace));
    // A specialist flies ahead of the formation
    const jitter=rand()*36,{x:column,y}=spot(i),x=special===undefined?column+jitter:1130;
    const skiff=skiffDue(run,kind)&&i===Number(route===0&&bossWave);
    const hull=boss?13+Math.min(3,wave/3):skiff?17:special===undefined?5:10+special;
    // A boss starts ahead of its column and two ships ahead of the boss, in the picture only.
    const ahead=bossWave&&[30,240,0,240][i],at=ahead&&{x:column-ahead,y,dx:column-ahead-x,dy:0};
    return {hull,...at&&{at},armored,swarm,skiff,special,plates:route===1?(wave>6?5:3):0,x,y:y+rand()*8,speed:(run.danger>3?1.1:1)*(boss?2.45:(1.55+rand()*.65+wave*.32)*(swarm?1.25:1)*(1+.9*pace)),hp,max:hp,boss,flash:0};
  });
  for(let i=0;i<stalkers(run);i++){
    // Take the next free place in the formation. A full formation leaves the gaps between columns.
    const n=list.length,free=n<15;
    const x=free?spot(n).x+18:1297+i*178,y=free?spot(n).y+4:238+i*154;
    const speed=(x-185)/(263+i*30);
    list.push({hull:18,stalker:true,armored:false,swarm:false,skiff:false,plates:0,boss:false,x,y,speed,hp:1,max:1,flash:0});
  }
  return list;
}
// Stalkers cannot be shot. They reach the tug in about nine seconds unless an escort meets them.
function stalkers(run){
  // Wave 4 introduces one and the last wave brings two. Silent Reach has at least one in every wave.
  // The tutorial has one in its last wave.
  const base=run.wave===waveCount?2:Number(run.wave===4||!!run.lesson&&run.wave===lessonWaves||!!law(run).ghosts&&run.wave>1);
  return Math.max(base,Number(routeOf(run)===2));
}
// One entry per stalker in this wave
function stalkerCover(run,b){
  const sent=(b||run).escorts.length;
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
  // An active Warden weakens every shot. Several do not add up.
  const guarded=units.some(s=>s.armor>0&&s.type===7);
  return {attacker,target,damage:(attacker?.boss?4:3)-(guarded?2:0)};
}
function boarding(run,units,enemies){
  const source=enemies.findIndex(e=>e.skiff);
  if(source<0)return null;
  let victim=units.findIndex(s=>s.type===4);
  if(victim<0)victim=units.length>3?3:0;
  const lane=victim%3;
  const rampart=units.findIndex(s=>s.type===7&&s.path===0);
  const screen=rampart>=0?rampart:victim>=3&&units[lane].type===2?lane:-1;
  const engineer=units.findIndex((s,i)=>s.type===3&&i!==victim);
  return {source,victim,lane,screen,engineer,impact:55};
}
// Lock each order at launch. A destroyed flagship cannot resolve its order.
function bossOrder(run){
  if(run.lesson)return null;
  return {3:{name:'Rammer',tick:120,target:0},6:{name:'Jammer',tick:120,duration:150},9:{name:'Fortress',tick:60,duration:90}}[run.wave]||null;
}
// An engineer or a Warden in the back row keeps the jam off all of it.
const grounded=ship=>allegiance[ship.type]===2;
function resolveOrder(b){
  const order=b.order, boss=b.enemies[0];
  if(!order||order.result)return;
  if(!boss||boss.hp<=0){
    order.result='Boss destroyed first.';
    return;
  }
  if(b.tick!==order.tick)return;
  const target=b.units[order.target];
  if(order.name==='Fortress'){
    b.shieldUntil=b.tick+order.duration;
    order.result='Shield up. Enemies take half damage for 3s.';
  }
  if(order.name==='Jammer'){
    const rear=b.units.slice(3),guard=rear.find(s=>grounded(s)&&s.armor);
    if(!rear.length)order.result='No ships in 4–6 to jam.';
    else if(guard){
      order.result=types[guard.type]+' stopped the jam.';
      b.tracers.push({from:guard,to:boss,life:14,repair:true});
    }else{
      order.result='Ships 4–6 jammed for 5s.';b.jammed=true;
      for(const s of rear){
        s.jammedUntil=b.tick+order.duration;
        b.tracers.push({from:boss,to:s,life:16});
      }
    }
  }
  if(order.name==='Rammer'){
    if(target?.armor){
      order.result='Ship 1 held. No charge.';
      b.tracers.push({from:target,to:boss,life:14,repair:true});
    }else{
      boss.speed*=1.8;
      order.result='Ship 1 is down. The boss charges.';b.rammed=true;
    }
  }
}
// The rules move every enemy in a straight line to the tug. The picture keeps its own positions in .at:
// enemies wait ahead of your ships, keep apart from each other and dive between two rows at the end.
const spot=o=>{const {x,y}=o.at||o;return {x,y}};
const holdAt=e=>e.boss?850:745,DIVE=340,FAR=1190,TUGSIDE=185;
function spread(b){
  const live=b.enemies.filter(e=>e.hp>0),rows=b.units.flatMap((s,i)=>s.armor?[position(i,b.units.length).y]:[]);
  const waiting=e=>!e.stalker&&e.x>=DIVE;
  for(const e of live){e.at??={x:e.x,y:e.y,dx:0,dy:0};e.at.dx*=waiting(e)?.985:.8;e.at.dy*=.985}
  for(const [i,e] of live.entries())for(const o of live.slice(i+1))if(waiting(e)&&(waiting(o)||o.stalker)){
    const big=e.boss||o.boss,x=e.at.x-o.at.x,y=e.at.y-o.at.y,wide=(big?225:122)-Math.abs(x),tall=(big?125:66)-Math.abs(y);
    if(wide<=0||tall<=0)continue;
    const px=wide*.2*(x<0?-1:1),py=tall*.3*(y<0?-1:1);
    e.at.dx+=px;o.at.dx-=px;e.at.dy+=py;o.at.dy-=py;
  }
  const limit=(v,low,high)=>Math.max(low,Math.min(high,v)),top=live.some(e=>e.boss)?145:100;
  for(const e of live){
    const {at}=e,hold=holdAt(e),dive=e.stalker?e.x<760:!waiting(e);
    const line=e.stalker||e.x>FAR?e.x:dive?TUGSIDE+(e.x-TUGSIDE)*(hold-TUGSIDE)/(DIVE-TUGSIDE):hold+(e.x-DIVE)*(FAR-hold)/(FAR-DIVE);
    // No enemy waits closer than its line.
    at.dx=e.stalker?0:limit(at.dx,dive?-280:Math.max(-280,hold-15-line),330);at.dy=limit(at.dy,-260,260);
    at.x=line+at.dx;
    let goal=e.boss?limit(e.y+at.dy,top+70,385):limit(e.y+(e.stalker?0:at.dy),top,455);
    if(dive){
      // Each one picks a near lane between two rows that few others use.
      const used=lane=>live.filter(o=>o!==e&&o.at.lane===lane).length*90+Math.abs(lane-at.y);
      const lanes=[100,159,218,277,336,395,454].filter(y=>y>=top&&rows.every(row=>Math.abs(row-y)>54));
      if(line<290)at.lane=undefined;
      else if(!lanes.includes(at.lane))at.lane=lanes.sort((a,c)=>used(a)-used(c))[0];
      goal=at.lane??(e.stalker?e.y:277);
    }
    at.y+=(goal-at.y)*.2;
  }
  // A shot reaches its target on the screen in the tick in which it hits.
  for(const s of b.shots){
    s.at??={x:s.x,y:s.y};
    const goal=spot(s.target),ticks=Math.max(1,Math.hypot(s.target.x-s.x,s.target.y-s.y)/guns[s.type].speed);
    s.at.x+=(goal.x-s.at.x)/ticks;s.at.y+=(goal.y-s.at.y)/ticks+(s.type===4&&s.age<12?s.offset/12:0);
  }
}
// An active medic softens every breach.
function breachLoss(units,e){
  return (e.boss?4:e.stalker?3:2)-Number(units.some(s=>s.armor&&s.type===3&&s.path===0));
}
function battle(run,kind=formation(run)){
  const units=run.fleet.slice(0,berths).map((s,i)=>({...s,armor:armor(s),...position(i,Math.min(berths,run.fleet.length)),cool:i*2,path:upgrade(run,s),warhead:s.part===1,plate:s.part===2}));
  const enemies=encounter(run,kind);
  return {order:bossOrder(run),escorts:[...run.escorts],prevented:0,units,enemies,pod:boarding(run,units,enemies),events:[],breaches:{Boss:0,Skiff:0,Stalker:0,Raider:0},stalkerHits:0,triggers:[0,0,0],points:cohesion(run),tracers:[],shots:[],fx:[],mines:[],tick:0,coil:0,held:[],credits:run.credits,mined:0,bounty:0,done:false,damage:0,repaired:0};
}
function tick(run,b){
  if(b.done)return;
  b.tick++;
  const {units,enemies,shots,fx}=b,{star,power}=captains[run.captain];
  const [on,strong]=[1,2].map(level=>[0,1,2].map(i=>active(run,i,b.points,level)));
  const working=s=>s.armor>0&&!(b.tick<s.jammedUntil);
  // Damage multiplier of one ship right now
  function strengthOf(s){
    let strength=might(s)*(s.type===star?power:1);
    if(on[1]&&allegiance[s.type]===1)strength*=1.4;
    if(units.some(u=>u.armor&&u.type===3&&u.path===1))strength*=1.25;
    if(s.type===1&&s.path===1)strength*=2;
    if(s.type===9&&s.path===1)strength*=1+.05*Math.min(20,b.credits);
    return strength;
  }
  // Size 0 is a hit, 1 a bomb or mine, 2 a lost ship and 3 a lost boss. body is the hull that breaks up.
  const [flak,shielder]=[0,1].map(id=>enemies.find(e=>e.special===id)||{hp:0});
  function nearest(e,wanted=()=>true){
    const away=o=>Math.hypot(o.x-e.x,o.y-e.y);
    return enemies.filter(o=>o!==e&&o.hp>0&&!o.stalker&&wanted(o)).sort((a,b)=>away(a)-away(b))[0];
  }
  function explode(e,color,size=1,body){fx.push({...spot(e),color,size,body,age:0,life:[8,14,24,66][size]})}
  // Breaching hits ignore armor and break two glass plates. Carrying hits pass leftover damage on.
  function hit(e,damage,breach,carry){
    if(e.hp<=0||e.stalker)return;
    if(e.plates){e.plates=Math.max(0,e.plates-(breach?2:1));e.flash=3;return}
    if(e.armored&&!breach)damage=Math.max(damage*.25,damage-3);
    if(b.tick<b.shieldUntil)damage*=.5;
    if(shielder.hp>0)damage*=.75;
    if(b.held.some(h=>h.enemy===e&&h.ship.path===1&&working(h.ship)))damage*=1.25;
    e.hp-=damage;e.flash=3;
    if(e.hp<=0){
      if(run.perks.includes(10)&&(e.boss||e.special!==undefined))b.bounty+=3;
      run.kills++;explode(e,'#ffb83d',e.boss?3:2,e.hull);
      const next=carry&&e.hp<0&&nearest(e);
      if(next){b.tracers.push({from:e,to:spot(next),life:5,hue:1});hit(next,-e.hp,breach,true)}
    }
  }
  const pod=b.pod;
  if(pod&&b.tick===pod.impact){
    const screened=pod.screen>=0;
    const target=units[screened?pod.screen:pod.victim];
    target.hits=(target.hits||0)+1;
    target.armor=screened?target.armor-2:0;
    explode(target,screened?'#65f7ff':'#ff4767');
    b.events.push(screened?title(target)+' blocked the pod. −2 armor.':'The pod switched off '+title(target)+'.');
  }
  if(pod&&b.tick===pod.impact+24&&pod.screen<0&&pod.engineer>=0){
    const engineer=units[pod.engineer],ship=units[pod.victim];
    if(engineer.armor){
      ship.armor=armor(ship);
      b.tracers.push({from:engineer,to:ship,life:18,repair:true});
      b.events.push('Engineer restarted '+title(ship)+'.');
    }
  }
  b.tracers=b.tracers.filter(t=>--t.life>0);
  if(b.tick%90===0&&on[2]){
    for(const s of units)if(s.armor>0&&s.armor<armor(s)){
      b.triggers[2]+=Math.min(2,armor(s)-s.armor);
      s.armor=Math.min(armor(s),s.armor+2);
    }
  }
  if(b.tick%90===0&&strong[2])for(const s of units)if(!s.armor&&!s.returned){
    s.returned=true;s.armor=Math.ceil(armor(s)/2);
    b.tracers.push({from:{x:142,y:277},to:s,life:18,repair:true});
    b.events.push(title(s)+' returned. +'+s.armor+' armor.');
  }
  if(b.tick%100===0){
    const {attacker,target,damage}=volley(units,enemies,b.tick/100);
    if(attacker&&target){
      b.volley=b.tick;
      b.tracers.push({from:attacker,to:target,life:10});
      target.hits=(target.hits||0)+1;
      if(target.plate)holdPlate(run,b,target,damage);
      else{
        target.armor=Math.max(0,target.armor-damage);
        if(target.armor)explode(target,'#ff5566',0);
        else explode(target,'#6adaff',2,target.type);
      }
      for(const s of units)if(working(s)&&s.type===7&&s.path===1){
        b.tracers.push({from:s,to:attacker,life:10,repair:true});
        hit(attacker,4*guns[7].damage*strengthOf(s));
      }
    }
  }
  resolveOrder(b);resolveThreat(run,b,explode);
  const closest=()=>enemies.filter(e=>e.hp>0&&!e.stalker).sort((a,b)=>a.x-b.x)[0];
  const inReach=e=>enemies.filter(o=>o.hp>0&&!o.stalker&&Math.hypot(e.x-o.x,e.y-o.y)<warheadReach);
  // A warhead goes for the enemy with the most others around it.
  const crowd=()=>enemies.filter(e=>e.hp>0&&!e.stalker).sort((a,b)=>inReach(b).length-inReach(a).length||a.x-b.x)[0];
  for(const [i,s] of units.entries()){
    if(!s.armor)continue;
    const home=position(i,units.length);
    s.y=home.y+12*Math.sin(b.tick*.054+i);
    s.x=home.x+Math.sin(b.tick*.065+i)*24;
    if(b.tick<s.jammedUntil&&!s.counter)continue;
    if(--s.cool>0)continue;
    const target=s.warhead?crowd():closest();
    if(!target)break;
    s.counter=false;
    const strength=strengthOf(s);
    if(on[1]&&allegiance[s.type]===1)b.triggers[1]++;
    // Round once at the end, so every bonus counts
    s.cool=Math.ceil((s.type===2&&s.path===1?20:guns[s.type].cool)*(s.type===0&&s.path===0?.5:1)*
      (run.perks.includes(7)?.8:1)*(strong[0]&&allegiance[s.type]===0?.85:1));
    if((s.type===0&&s.path===1)||(s.type===2&&run.perks.includes(4))){
      shots.push({x:s.x,y:s.y,target,type:4,damage:2*strength,offset:50,age:0});
    }
    if(on[0]&&allegiance[s.type]===0){
      b.triggers[0]++;
      shots.push({x:s.x,y:s.y,target,type:4,damage:strength,offset:-30,age:0});
    }
    const burst=s.type===4?(s.path===0?7:4):1;
    for(let j=0;j<burst;j++)shots.push({x:s.x+30,y:s.y+(j-1)*9,source:s,target,type:s.type,
      damage:guns[s.type].damage*strength,offset:(j-1.5)*50,age:0,warhead:!j&&s.warhead&&warheadPower*strength});
    s.warhead=false;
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
    const d=Math.hypot(dx,dy),speed=guns[shot.type].speed;
    shot.age++;
    if(d<=speed){
      shot.spent=true;
      const lancer=shot.type===2&&shot.source.path===0;
      const damage=shot.damage*(shot.type===4&&flak.hp>0?.5:1);
      const breach=run.perks.includes(8)&&(shot.type===1||shot.type===2);
      const carry=strong[1]&&allegiance[shot.type]===1;
      if(shot.warhead){
        const group=inReach(e);
        for(const other of group)hit(other,shot.warhead);
        // The ring covers every enemy that it hits, also where the picture moved them apart.
        const mid=spot(e),wide=group.map(o=>Math.hypot(spot(o).x-mid.x,spot(o).y-mid.y));
        fx.push({...mid,color:'#ff8950',size:2,reach:Math.min(330,Math.max(warheadReach,...wide)),age:0,life:30});
        recordPart(run,b,shot.source,1,group.length);
        Object.assign(b.part,spot(e));
        shot.warhead=0;
      }
      hit(e,damage*(lancer&&e.boss?2:1),breach,carry);
      if(shot.type===0&&run.perks.includes(9)){
        const next=nearest(e);
        if(next){
          b.tracers.push({from:e,to:spot(next),life:5,hue:0});
          hit(next,damage/2);
        }
      }
      if(lancer&&!shot.pierced){
        const next=nearest(e,o=>o.x>=e.x);
        if(next)Object.assign(shot,{spent:false,pierced:true,target:next,x:e.x,y:e.y});
      }
      if(shot.type===4){
        if(shot.source?.path===1)shot.source.cool-=5;
        if(run.perks.includes(0))b.mines.push({x:e.x,y:e.y,at:spot(e),fuse:9,damage:damage/4});
      }
      if(shot.type===1){
        recharge();explode(e,'#ff8950');
        for(const other of enemies)if(other!==e&&Math.hypot(e.x-other.x,e.y-other.y)<(shot.source.path===0?310:155))hit(other,shot.damage/2,breach,carry);
      }
    }else{
      shot.x+=dx*speed/d;
      shot.y+=dy*speed/d+(shot.type===4&&shot.age<12?shot.offset/12:0);
    }
  }
  b.shots=shots.filter(s=>!s.spent&&s.target);
  // Each Snare holds the nearest enemy that no other Snare holds. A stalker cannot be held.
  const loose=units.some(s=>s.type===8)?enemies.filter(e=>e.hp>0&&!e.stalker).sort((a,b)=>a.x-b.x):[];
  b.held=units.filter(s=>s.type===8&&working(s))
    .flatMap(ship=>loose.splice(0,ship.path===0?2:1).map(enemy=>({ship,enemy})));
  for(const e of enemies){
    if(e.hp<=0)continue;
    e.x-=e.speed*(b.held.some(h=>h.enemy===e)?.6:1);e.flash--;
    // Stalkers curve in to the escort, or to the tug without one. Nothing aims at them, so this changes only the picture.
    if(e.stalker&&e.x<470)e.y+=((b.escorts.length?147:277)-e.y)*.09;
    if(e.x<185){
      const loss=breachLoss(units,e);
      if(e.stalker&&b.escorts.length){
        b.prevented+=loss;
        b.guard??=b.escorts[0].type;
        b.tracers.push({from:{x:142,y:147},to:e,life:10,repair:true});
        b.escorts.shift();
        explode(e,'#65ffbb',e.boss?3:2,e.hull);e.hp=0;
        continue;
      }
      b.breaches[e.boss?'Boss':e.skiff?'Skiff':e.stalker?'Stalker':'Raider']+=loss;
      b.damage+=loss;b.stalkerHits+=Number(!!e.stalker);
      run.hull=Math.max(run.lesson?1:0,run.hull-loss);
      explode(e,'#ff486d',e.boss?3:2,e.hull);e.hp=0;
    }
  }
  b.fx=fx.filter(f=>++f.age<f.life);
  if(!run.hull||!enemies.some(e=>e.hp>0)){
    b.done=true;
    if(b.order&&!b.order.result)b.order.result='Boss destroyed first.';
    if(run.hull){
      // Without its escorts the tug was lost in this wave.
      if(b.prevented>=run.hull)run.feats[0]={type:b.guard,rank:1,count:run.wave};
      const {bank,pay}=earnings(run);
      b.mined=mining(units);
      b.pay=pay+b.mined+b.bounty;
      // Hull repairs cannot undo a breach. Credits are earned either way.
      b.banked=bank;
      if(b.damage)run.spins=0;
      run.credits+=b.pay;
      const repair=Number(run.perks.includes(6))+units.filter(s=>s.armor&&s.type===3).reduce((a,s)=>a+s.rank+(s.path===0?2:0),0);
      b.repaired=Math.min(12-run.hull,repair);run.hull+=b.repaired;
      if(routeOf(run)===1){
        b.salvage=salvaged(run);recruit(run,[b.salvage],0);
      }
    }
  }
}
if(typeof module!=='undefined')module.exports={shownShips,spread,spot,types,designs,retired,enlist,draftOpen,draft,members,captains,dangers,challenges,law,formation,skiffDue,sendEscort,recallEscort,spare,starOf,gear,routes,plainGear,routeOf,routeChoices,pickRoute,events,eventAt,deals,settle,stalkers,stalkerCover,specialists,specialistAt,needed,active,threat,afterPod,bossOrder,pattern,earnings,dockPreview,encounter,breachLoss,volley,lessonSeed,lessonWaves,berths,swapShips,absorb,pairUp,parts,partOf,highlight,cohesion,armor,spinCost,nextWave,offers,buy,equipment,paths,options,start,drawReels,tow,recruit,prize,battle,tick,title};
