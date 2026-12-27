const test=require('node:test');
const assert=require('node:assert/strict');
const {specialists,specialistAt,threat,afterPod,dockPreview,start,encounter,battle,tick}=require('./fleet');
const [flak,shielder,sniper,thief]=[0,1,2,3];
// A run whose wave brings the given specialist
function meet(id,fleet,over={}){
  const wave=over.wave||5;
  let seed=1;while(specialistAt({seed,wave})!==id)seed++;
  const run=Object.assign(start(seed),{wave,routes:[2,1],branches:{0:0,1:0,2:0,3:0,4:0,7:0}},over);
  run.fleet=fleet.map(s=>typeof s==='number'?{type:s,rank:1}:s);
  return run;
}
function until(run,ticks,tough=true){
  const b=battle(run);
  if(tough)for(const e of b.enemies)e.hp=e.max=1e6;
  while(b.tick<ticks&&!b.done)tick(run,b);
  return b;
}
test('waves 5, 7 and 8 bring three different specialists and no other wave has one',()=>{
  const seen=new Set();
  for(let seed=0;seed<200;seed++){
    const order=[5,7,8].map(wave=>specialistAt({seed,wave}));
    assert.equal(new Set(order).size,3);
    order.forEach(id=>seen.add(id));
    for(const wave of [1,2,3,4,6,9])assert.equal(specialistAt({seed,wave}),null);
  }
  assert.equal(seen.size,specialists.length);
  for(const wave of [4,5]){
    const list=encounter(meet(flak,[0],{wave:5}).wave===wave?meet(flak,[0]):Object.assign(start(3),{wave}));
    assert.equal(list.filter(e=>e.special!==undefined).length,Number(wave===5));
  }
  // It takes the place of the usual boarding pod. Relay Belt still brings its own.
  assert.equal(battle(meet(flak,[0,0,0,0])).pod,null);
  assert.ok(battle(meet(flak,[0,0,0,0],{routes:[0,1]})).pod);
});
test('a Flak halves drone damage until it falls, unless the Battery bonus is active',()=>{
  const drone=fleet=>{
    const run=meet(flak,fleet),b=battle(run),e=b.enemies[0];
    b.units.forEach(s=>s.cool=900);e.hp=e.max=1e6;
    const hurt=()=>{const before=e.hp;b.shots.push({x:e.x,y:e.y,target:e,type:4,damage:10,age:0});tick(run,b);return before-e.hp};
    const first=hurt();
    b.enemies.find(e=>e.special===flak).hp=0;
    return [first,hurt()];
  };
  assert.deepEqual(drone([4,1,2]),[5,10]);
  assert.deepEqual(drone([4,1,2,1]),[10,10]);
});
test('a Shielder cuts all damage by a quarter until it falls, unless the Swarm bonus is active',()=>{
  const laser=fleet=>{
    const run=meet(shielder,fleet),b=battle(run),e=b.enemies[0];
    b.units.forEach(s=>s.cool=900);e.hp=e.max=1e6;
    const hurt=()=>{const before=e.hp;b.shots.push({x:e.x,y:e.y,target:e,type:0,damage:8,age:0});tick(run,b);return before-e.hp};
    const first=hurt();
    b.enemies.find(e=>e.special===shielder).hp=0;
    return [first,hurt()];
  };
  assert.deepEqual(laser([0,0,1]),[6,8]);
  assert.deepEqual(laser([0,0,4]),[8,8]);
});
test('a Sniper hits the strongest rear ship once, for less with a Warden',()=>{
  const fleet=[2,2,2,0,{type:4,rank:2},1];
  const run=meet(sniper,fleet),t=threat(run,battle(run).units);
  assert.deepEqual([t.damage,t.safe,t.target.type],[6,true,4]);
  assert.equal(until(run,110).units[4].armor,1);
  assert.equal(until(meet(sniper,fleet,{wave:7}),110).units[4].armor,0);
  assert.equal(until(meet(sniper,[2,7,2,0,{type:4,rank:2},1],{wave:7}),110).units[4].armor,1);
  const front=meet(sniper,[2,2,2]);
  assert.equal(threat(front,battle(front).units).safe,true);
  assert.ok(until(front,110).units.every((s,i)=>s.armor===(i?9:6)));
  // Shot down in time, it never fires.
  const early=battle(run);early.enemies.find(e=>e.special===sniper).hp=0;
  while(early.tick<112)tick(run,early);
  assert.equal(early.units[4].armor,7);
});
test('a Thief takes up to 5 credits, or 8 from wave 7, and nothing from an empty hold',()=>{
  const left=(credits,wave)=>{const run=meet(thief,[2],{credits,wave});until(run,90);return run.credits};
  assert.deepEqual([left(12,5),left(12,7),left(3,5),left(0,5)],[7,4,0,0]);
  const run=meet(thief,[2],{credits:0});
  assert.equal(threat(run,[]).safe,true);
});
test('the dock forecast allows for the credits a Thief can take',()=>{
  const at=credits=>dockPreview(meet(thief,[2],{credits,spins:0}));
  const {cost,pay}=at(0);
  assert.equal(at(5).short,Math.max(0,cost-pay));
  assert.equal(at(5).least,Math.max(0,cost-pay-5));
});
test('a Flak threatens a fleet with drones even when a pod will disable the carrier',()=>{
  const pod={victim:3,engineer:-1,screen:-1},idle=fleet=>{const run=meet(flak,fleet);return threat(run,afterPod(run,run.fleet,pod)).idle};
  assert.deepEqual([idle([2,1,1,4]),idle([2,1,1,2])],[false,true]);
});
test('a Flak also halves the mines that drones leave',()=>{
  const mine=alive=>{
    const run=meet(flak,[4,1,2],{perks:[0]}),b=battle(run),e=b.enemies[0];
    b.units.forEach(s=>s.cool=900);e.hp=e.max=1e6;
    if(!alive)b.enemies.find(e=>e.special===flak).hp=0;
    b.shots.push({x:e.x,y:e.y,target:e,type:4,damage:16,age:0});tick(run,b);
    return b.mines[0].damage;
  };
  assert.deepEqual([mine(true),mine(false)],[2,4]);
});
