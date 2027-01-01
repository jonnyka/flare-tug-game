const test=require('node:test');
const assert=require('node:assert/strict');
const {start,battle,tick,encounter,nextWave,routeChoices,pickRoute,routeOf,stalkers,stalkerCover,earnings}=require('./fleet');
const runStore=require('./save');
function at(wave,id=null){
  const r=start(11);r.wave=wave;
  if(id!==null)r.routes=[id,id];
  return r;
}
function finish(r){
  const b=battle(r);
  while(!b.done&&b.tick<1100)tick(r,b);
  return b;
}
test('routes open after waves 3 and 6 and never repeat',()=>{
  const r=at(3);
  assert.deepEqual(routeChoices(r),[0,1,2]);
  assert.ok(pickRoute(r,2));assert.equal(pickRoute(r,1),false);
  assert.equal(routeOf(r),null);
  nextWave(r);assert.equal(routeOf(r),2);
  r.wave=6;assert.deepEqual(routeChoices(r),[0,1]);
  assert.equal(pickRoute(r,2),false);assert.ok(pickRoute(r,0));
  nextWave(r);assert.equal(routeOf(r),0);
  assert.deepEqual(routeChoices(at(9)),[]);
});
test('guns never hit a stalker and each escort stops one',()=>{
  for(const [escorts,damage] of [[0,6],[1,3],[2,0]]){
    const r=at(9,1);
    assert.equal(stalkers(r),2);
    r.fleet=Array.from({length:6},()=>({type:0,rank:5}));
    r.escorts=Array.from({length:escorts},()=>({type:0,rank:1,slot:0}));
    const b=finish(r);
    assert.equal(b.breaches.Stalker,damage);assert.equal(b.damage,damage);
  }
});
test('stalkers come on waves 4 and 9, and on every wave of their route',()=>{
  const count=id=>[1,2,3,4,5,6,7,8,9].map(wave=>stalkers(at(wave,id)));
  assert.deepEqual(count(0),[0,0,0,1,0,0,0,0,2]);
  assert.deepEqual(count(2),[0,0,0,1,1,1,1,1,2]);
});
test('the stalker count follows escorts before launch and in battle',()=>{
  const r=at(9);
  assert.deepEqual(stalkerCover(r),['open','open']);
  r.escorts=[{type:0,rank:1,slot:0}];
  assert.deepEqual(stalkerCover(r),['covered','open']);
  r.fleet=Array.from({length:6},()=>({type:0,rank:5}));
  const b=battle(r),seen=[];
  while(!b.done){
    const now=stalkerCover(r,b).join();
    if(seen.at(-1)!==now)seen.push(now);
    tick(r,b);
  }
  assert.deepEqual([...seen,stalkerCover(r,b).join()],['covered,open','stopped,open','stopped,hit']);
  assert.deepEqual(stalkerCover(at(5)),[]);
});
test('glass absorbs whole hits, whatever their size',()=>{
  const r=at(5,1),b=battle(r),e=b.enemies[1];
  assert.equal(e.plates,3);
  for(let i=0;i<4;i++)b.shots.push({x:e.x,y:e.y,target:e,type:0,damage:7,age:0});
  tick(r,b);
  assert.equal(e.plates,0);assert.equal(e.max-e.hp,7);
});
test('the pod route sends one pod on every wave, boss waves included',()=>{
  for(let wave=4;wave<=9;wave++){
    const list=encounter(at(wave,0));
    assert.equal(list.filter(e=>e.skiff).length,1);
    assert.equal(list[0].boss&&list[0].skiff,false);
  }
});
test('each route pays its reward once',()=>{
  const spins=id=>{const r=at(5,id);r.spins=0;nextWave(r);return r.spins};
  assert.equal(spins(0),spins(1)+1);
  assert.equal(earnings(at(5,2)).pay,earnings(at(5,1)).pay+2);
  const r=at(5,1),b=battle(r);b.enemies=[];
  const xp=()=>r.fleet.reduce((n,s)=>n+3**(s.rank-1)+(s.xp||0),0),before=xp();
  tick(r,b);tick(r,b);
  assert.ok(Number.isInteger(b.salvage));assert.equal(xp(),before+1);
});
test('a save from before routes still loads and can pick one at wave 6',()=>{
  const run=at(5);delete run.routes;delete run.escorts;run.escort=null;
  const raw=JSON.stringify({version:1,run,row:[0,1,2,4],phase:'ready',preferred:0,held:[false,false,false,false],speed:1,news:'',turn:false});
  const load=text=>runStore({getItem:k=>k==='flare-tug.run'?text:null}).load();
  const old=load(raw).run;
  assert.deepEqual(old.routes,[null,null]);
  old.wave=6;assert.ok(pickRoute(old,1));
  assert.equal(load(raw.replace('"wave":5','"wave":5,"routes":[7,null]')),undefined);
});
const {eventAt,deals,settle}=require('./fleet');
// A run that has just cleared wave 5 or 7 with the given event.
function met(event,wave=5,over={}){
  let seed=0;while(eventAt({seed,wave})!==event)seed++;
  const r=start(seed);
  return Object.assign(r,{wave,hull:9,credits:7,spins:0,perks:[0,7],routes:[0,1],fleet:[{type:2,rank:3},{type:4,rank:2},{type:0,rank:1}]},over);
}
test('waves 5 and 7 bring two different events, and no other wave has one',()=>{
  const seen=new Set();
  for(let seed=0;seed<200;seed++){
    const [a,b]=[5,7].map(wave=>eventAt({seed,wave}));
    assert.notEqual(a,b);seen.add(a+'-'+b);
    for(const wave of [1,2,3,4,6,8,9])assert.equal(eventAt({seed,wave}),null);
  }
  assert.equal(seen.size,6);
});
test('each deal charges its cost, pays its gain and starts the next wave',()=>{
  // The pod route adds 1 to the 2 spins of a wave.
  const take=(event,index,over)=>{const r=met(event,5,over),before=structuredClone(r),list=deals(r);assert.ok(settle(r,index));assert.equal(r.wave,6);return {r,before,deal:list[index]}};
  let {r}=take(0,0);
  assert.equal(r.hull,5);assert.equal(r.perks.length,3);
  ({r}=take(0,1));
  assert.equal(r.credits,3);assert.equal(r.jackpots,0);
  assert.equal(r.fleet.reduce((n,s)=>n+3**(s.rank-1),0),9+3+1+2);
  ({r}=take(1,0));
  const size=run=>battle(run).enemies.filter(e=>!e.stalker).length;
  assert.equal(r.credits,14);assert.equal(size(r),size({...r,raid:0})+3);
  nextWave(r);assert.equal(size(r),size({...r,raid:0}));
  ({r}=take(1,1));
  assert.deepEqual(r.fleet.map(s=>s.type),[2,0]);assert.equal(r.spins,6);
  let deal;({r,deal}=take(2,0));
  assert.equal(r.credits,1);assert.equal(r.fleet[0].xp,11);assert.match(deal.gain,/Dreadnought Mk 3 #1 \+38% damage/);
  let before;({r,before}=take(2,1));
  assert.equal(r.perks.length,2);assert.equal(before.perks.filter(id=>r.perks.includes(id)).length,1);
});
test('a deal without the means changes nothing, and moving on is always free',()=>{
  for(const [event,index,over] of [[0,0,{hull:4}],[0,0,{perks:[0,1,2,3,4,5,6,7,8,9,10,11]}],[0,1,{credits:3}],[1,1,{fleet:[{type:0,rank:1}]}],[2,0,{credits:5}],[2,1,{perks:[]}]]){
    const r=met(event,5,over),free=structuredClone(r);
    assert.equal(deals(r)[index].available,false);
    assert.equal(settle(r,index),false);nextWave(free);assert.deepEqual(r,free);
  }
  const r=met(1),free=structuredClone(r);
  assert.equal(settle(r),false);nextWave(free);assert.deepEqual(r,free);
});
test('the pod route gives its spin in its own three waves',()=>{
  const r=at(3);r.routes=[0,null];
  const spins=[4,5,6,7].map(()=>{r.spins=0;nextWave(r);return r.spins});
  assert.deepEqual(spins,[3,3,3,2]);
});
