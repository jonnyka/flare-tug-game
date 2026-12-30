const test=require('node:test');
const assert=require('node:assert/strict');
const {start,spinCost,battle,tick,options,equipment,threat,dockPreview,specialistAt}=require('./fleet');
const [breacher,chain,bounty,comms]=[8,9,10,11];
// A battle whose fleet holds fire, with one shot at the first enemy
function shoot(type,perks,enemy={},over={}){
  const run=Object.assign(start(5),{wave:4,perks,...over});
  run.fleet=[{type:2,rank:1}];
  const b=battle(run);b.units.forEach(s=>s.cool=900);
  b.enemies.forEach((e,i)=>Object.assign(e,{hp:100,max:100,plates:0,armored:false,x:900+i*200,y:200}));
  Object.assign(b.enemies[0],enemy);
  const [target]=b.enemies;
  b.shots.push({x:target.x,y:target.y,target,type,damage:8,age:0,source:{path:1}});
  tick(run,b);
  return b;
}
test('Breacher shells ignore armor and break two plates, for bombers and frigates only',()=>{
  const left=(type,perks)=>shoot(type,perks,{armored:true}).enemies[0].hp;
  assert.deepEqual([left(2,[]),left(2,[breacher]),left(1,[breacher]),left(0,[breacher])],[95,92,92,95]);
  const plates=(type,perks)=>shoot(type,perks,{plates:3}).enemies[0].plates;
  assert.deepEqual([plates(2,[]),plates(2,[breacher]),plates(0,[breacher])],[2,1,2]);
  assert.equal(shoot(2,[breacher],{plates:1}).enemies[0].plates,0);
});
test('Chain lasers hit the nearest second enemy for half, and only from fighters',()=>{
  const hurt=(type,perks)=>shoot(type,perks).enemies.slice(0,3).map(e=>100-e.hp);
  assert.deepEqual(hurt(0,[]),[8,0,0]);
  assert.deepEqual(hurt(0,[chain]),[8,4,0]);
  assert.deepEqual(hurt(2,[chain]),[8,0,0]);
});
test('a Bounty board pays once for a boss or a specialist, and the dock counts it',()=>{
  const paid=(wave,perks)=>{
    const run=Object.assign(start(5),{wave,perks,routes:[1,2]});run.fleet=[{type:2,rank:9},{type:0,rank:9}];
    const before=run.credits,dock=dockPreview(run),b=battle(run);
    while(!b.done)tick(run,b);
    return [b.bounty,b.pay-dock.pay,dock.most-dock.pay];
  };
  assert.deepEqual(paid(3,[bounty]),[3,3,3]);
  assert.deepEqual(paid(4,[bounty]),[0,0,0]);
  assert.deepEqual(paid(5,[bounty]),[3,3,3]);
  assert.deepEqual(paid(3,[]),[0,0,0]);
});
test('a Comms array lowers every faction bonus to 2 points',()=>{
  const drones=perks=>{
    const run=Object.assign(start(5),{perks});run.fleet=[{type:0,rank:2}];
    const b=battle(run);for(let i=0;i<20;i++)tick(run,b);
    return b.triggers[0]>0;
  };
  assert.deepEqual([drones([]),drones([comms])],[false,true]);
  // It also stops a Shielder sooner.
  let seed=1;while(specialistAt({seed,wave:5})!==1)seed++;
  const safe=perks=>{const run=Object.assign(start(seed),{wave:5,perks});run.fleet=[{type:0,rank:2}];return threat(run,battle(run).units).safe};
  assert.deepEqual([safe([]),safe([comms])],[false,true]);
});
test('equipment is offered only when some ship can use it',()=>{
  const seen=over=>{const ids=new Set();for(let seed=0;seed<300;seed++)options(Object.assign(start(seed),{wave:2,...over})).forEach(i=>ids.add(i));return ids};
  assert.equal(seen({}).size,equipment.length);
  // Snares replace frigates and Prospectors replace fighters.
  const fleet=[{type:4,rank:1}];
  assert.ok(!seen({design:8,fleet}).has(4));
  assert.ok(!seen({design:9,fleet}).has(chain));
  assert.ok(seen({design:9,fleet:[{type:0,rank:1}]}).has(chain));
});
test('the first offer of a run always changes the reels',()=>{
  for(const captain of [0,1,2,3])for(let seed=0;seed<200;seed++){
    const run=Object.assign(start(seed,captain),{wave:2}),ids=options(run);
    assert.equal(new Set(ids).size,3);
    assert.ok(ids.some(i=>[2,3,5].includes(i)));
    assert.ok(!ids.some(i=>run.perks.includes(i)));
  }
});
test('a spin names the reels that equipment changed',()=>{
  const run=start(3);run.perks=[2,3];
  let signs={};
  const row=spinCost(run,[],[],signs);
  assert.deepEqual([row[3],signs],[5,{3:2}]);
  spinCost(run,row,[true,false,false,true],signs={});
  assert.deepEqual(signs,{});
  spinCost(run,row,[true,false,false,true],signs={});
  assert.deepEqual(signs,{1:3,2:3});
  let called=0;
  for(let seed=0;seed<60;seed++){
    const next=start(seed);next.perks=[5];
    const drawn=spinCost(next,[],[],signs={});
    for(const i in signs){assert.equal(signs[i],5);assert.equal(drawn[i],4);called++}
  }
  assert.ok(called>20);
});
