const test=require('node:test');
const assert=require('node:assert/strict');
const {challenges,captains,start,recruit,buy,battle,encounter,formation,nextWave,specialistAt,stalkers}=require('./fleet');
const simulate=require('./fleet-sim');
const {challengePlans}=simulate;
const at=(id,wave)=>Object.assign(start(0,0,1,id),{wave,routes:[1,null]});
const find=name=>challenges.findIndex(c=>c.name===name);
test('a challenge fixes the captain, the danger and the seed',()=>{
  challenges.forEach(({captain,danger,seed},id)=>{
    const run=start(99,3,5,id);
    assert.deepEqual([run.seed,run.captain,run.danger,run.challenge],[seed,captain,danger,id]);
    assert.deepEqual(run.fleet.map(s=>s.type),captains[captain].fleet);
  });
  assert.equal(start(99,3,5).challenge,null);
});
test('pairs only leaves single ships behind, but hired and escort ships join',()=>{
  const run=start(0,0,1,find('Pairs only')),size=()=>run.fleet.reduce((n,s)=>n+3**(s.rank-1),0),before=size();
  assert.equal(recruit(run,[0,1,2,3],0).count,0);
  assert.equal(size(),before);
  recruit(run,[3,3,1,2],0);
  assert.equal(size(),before+2);
  recruit(run,[1,1,0,2],0,true);
  assert.deepEqual([size(),run.escort],[before+3,1]);
  run.credits=20;assert.ok(buy(run,0));
  assert.equal(size(),before+4);
});
test('arsenal starts with four pieces and stronger enemies',()=>{
  const id=find('Arsenal'),run=start(0,0,1,id);
  assert.equal(run.perks.length,4);
  run.perks.push(5);
  assert.equal(start(0,0,1,id).perks.length,4);
  const plain={...at(id,4),challenge:null};
  const hull=r=>encounter(r).reduce((n,e)=>n+e.hp,0);
  assert.ok(Math.abs(hull(at(id,4))/hull(plain)-1.75)<.02);
});
test('swarm season, ghost fleet and most wanted change the waves they name',()=>{
  const waves=[1,2,3,4,5,6,7,8,9],per=(name,fn)=>waves.map(wave=>fn(at(find(name),wave)));
  assert.deepEqual(per('Swarm season',formation),waves.map(w=>w%3?'swarm':'armor'));
  assert.ok(!battle(at(find('Swarm season'),5)).pod);
  assert.deepEqual(per('Ghost fleet',stalkers),[0,1,1,1,1,1,1,1,2]);
  assert.deepEqual(per('Most wanted',run=>specialistAt(run)!==null),waves.map(w=>w%3>0));
  assert.deepEqual(per('Pairs only',stalkers),[0,0,0,1,0,0,0,0,2]);
});
test('short supply brings one spin per wave',()=>{
  const run=start(0,0,1,find('Short supply'));
  assert.deepEqual([run.spins,run.credits],[1,30]);
  run.spins=0;nextWave(run);
  assert.equal(run.spins,1);
});
test('every challenge can be won and can be lost',()=>{
  challenges.forEach(({name},id)=>{
    const plans=challengePlans(id),wins=plans.filter(plan=>simulate(0,'manage',null,plan).run.hull).length/plans.length;
    assert.ok(wins>.25&&wins<.7,name+' '+wins);
  });
});
