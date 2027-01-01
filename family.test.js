const test=require('node:test');
const assert=require('node:assert/strict');
const {types,designs,retired,enlist,draftOpen,draft,members,captains,starOf,start,battle,tick,drawReels,nextWave,breachLoss,volley}=require('./fleet');
const [warden,snare,prospector]=designs;
function at(wave,fleet,over={}){
  const run=Object.assign(start(11),{wave,routes:[1,2],branches:{0:0,1:0,2:0,3:0,4:0}},over);
  run.fleet=fleet.map(s=>typeof s==='number'?{type:s,rank:1}:s);
  return run;
}
function finish(run){
  const b=battle(run);
  while(!b.done&&b.tick<1100)tick(run,b);
  return b;
}
test('a design joins once, after wave 1, and never replaces the captain’s ship',()=>{
  for(let captain=0;captain<captains.length;captain++)for(const id of designs){
    const run=start(4,captain);
    assert.ok(draftOpen(run));
    const out=retired(run,id);
    assert.notEqual(out,starOf(run));assert.notEqual(out,3);
    run.bias=out;
    assert.ok(draft(run,id));
    assert.equal(run.bias,id);assert.equal(draft(run,designs[0]),false);
    assert.equal(enlist(run,out),id);assert.equal(enlist(run,4),starOf(run));
    run.bias=null;
    const drawn=new Set();
    for(run.draws=1;run.draws<200;run.draws++)for(const type of drawReels(run))drawn.add(type);
    assert.ok(drawn.has(id)&&!drawn.has(out));assert.equal(drawn.size,captain?4:5);
  }
  const run=start(4);nextWave(run);
  assert.equal(draftOpen(run),false);assert.equal(draft(run,warden),false);
});
test('a Warden takes 2 damage off every enemy shot, once',()=>{
  const damage=fleet=>{const b=battle(at(2,fleet));return volley(b.units,b.enemies,1).damage};
  assert.equal(damage([2,0]),3);
  assert.equal(damage([2,warden]),1);assert.equal(damage([2,warden,warden]),1);
  const run=at(2,[2,warden]),b=battle(run);
  b.units[1].armor=0;
  assert.equal(volley(b.units,b.enemies,1).damage,3);
});
test('a Rampart blocks a pod from any slot and a Reflector hits the shooter',()=>{
  const fleet=[2,{type:warden,rank:2},0,4];
  const pod=path=>battle(at(2,fleet,{branches:{[warden]:path}})).pod.screen;
  assert.equal(pod(0),1);
  const open=at(2,[0,{type:warden,rank:2},0,4],{branches:{[warden]:1}});
  assert.equal(battle(open).pod.screen,-1);
  const hurt=path=>{
    const run=at(4,[{type:warden,rank:2}],{branches:{[warden]:path},routes:[2,null]}),b=battle(run);
    for(const e of b.enemies)e.hp=e.max=1e6;
    while(b.tick<100)tick(run,b);
    return b.enemies.reduce((n,e)=>n+e.max-e.hp,0);
  };
  assert.ok(hurt(1)-hurt(0)>60);
});
test('a Warden in the back row stops the jam',()=>{
  const run=at(6,[2,2,2,{type:warden,rank:3}]),b=battle(run);
  for(const e of b.enemies)e.hp=1e6;
  while(!b.order.result&&!b.done)tick(run,b);
  assert.equal(b.order.result,'Warden stopped the jam.');
  assert.ok(b.units.every(s=>!s.jammedUntil));
});
test('each Snare slows one enemy by 40%, and a Net slows two',()=>{
  const held=(fleet,path)=>{
    const run=at(4,fleet,{branches:{[snare]:path},routes:[2,null]}),b=battle(run);
    for(const e of b.enemies)e.hp=1e6;
    tick(run,b);
    const before=b.enemies.map(e=>e.x),locked=b.held.map(h=>h.enemy);
    tick(run,b);
    b.enemies.forEach((e,i)=>assert.ok(Math.abs(before[i]-e.x-e.speed*(locked.includes(e)?.6:1))<1e-9||e.stalker));
    assert.ok(locked.every(e=>!e.stalker));
    return new Set(locked).size;
  };
  assert.equal(held([0]),0);assert.equal(held([snare]),1);assert.equal(held([snare,snare]),2);
  assert.equal(held([{type:snare,rank:2}],0),2);assert.equal(held([{type:snare,rank:2}],1),1);
});
test('Prospectors pay after a win, and a Privateer hits harder with credits',()=>{
  const pay=fleet=>{const run=at(1,fleet,{branches:{[prospector]:0},hull:12}),b=finish(run);assert.ok(run.hull);return b.pay};
  const guns=[{type:0,rank:4},{type:1,rank:4},{type:2,rank:4}];
  const base=pay(guns);
  assert.equal(pay([...guns,prospector]),base+1);
  assert.equal(pay([...guns,prospector,prospector]),base+2);
  assert.equal(pay([...guns,{type:prospector,rank:2}]),base+3);
  const shot=credits=>{
    const run=at(1,[{type:prospector,rank:2}],{branches:{[prospector]:1},credits}),b=battle(run);
    while(!b.shots.some(s=>s.type===prospector))tick(run,b);
    return b.shots.find(s=>s.type===prospector).damage;
  };
  assert.equal(shot(10)/shot(0),1.5);assert.equal(shot(20)/shot(0),2);assert.equal(shot(90),shot(20));
});
test('faction text names the design',()=>{
  const run=start(1);
  assert.equal(members(run,2),'Engineers');
  draft(run,warden);
  assert.equal(members(run,2),'Engineers, wardens');assert.equal(members(run,0),'Fighters & carriers');
  assert.equal(types[prospector],'Prospector');
});
test('the next shop shows mining income as a range',()=>{
  const {dockPreview}=require('./fleet');
  const run=at(2,[2,prospector,{type:prospector,rank:2}],{branches:{[prospector]:0}}),dock=dockPreview(run);
  assert.equal(dock.most,dock.pay+4);
  run.branches={};
  assert.equal(dockPreview(run).most,dock.pay+4);
  run.fleet=[{type:2,rank:1}];
  assert.equal(dockPreview(run).most,dockPreview(run).pay);
});
