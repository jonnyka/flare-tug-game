const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,lessonSeed,spinCost,recruit,battle,tick,berths,types}=require('./fleet');

test('the tutorial spin turns a pair into three, and every choice after it wins the wave',()=>{
  const run=start(lessonSeed);
  assert.equal(run.spins,2);
  const pair=spinCost(run);
  assert.deepEqual(pair,[3,4,0,0]);
  const row=spinCost(run,pair,[false,false,true,true]);
  assert.deepEqual(row,[0,1,0,0]);
  const reward=recruit(run,row,0);
  assert.ok(reward.bonus);
  assert.deepEqual(reward.upgrades,['Interceptor']);
  assert.equal(run.fleet.length,5);
  const last=spinCost(run);
  assert.deepEqual(last,[3,3,2,1]);
  assert.equal(run.spins,0);
  // The player may take any kind and pick either upgrade.
  let reserves=0;
  for(let index=0;index<4;index++)for(const branch of [0,1]){
    const trial=structuredClone(run);
    recruit(trial,last,index);
    reserves+=Number(trial.fleet.length>berths);
    for(const type of types.keys())trial.branches[type]=branch;
    const wave=battle(trial);
    while(!wave.done&&wave.tick<1000)tick(trial,wave);
    assert.ok(wave.done&&trial.hull>0);
  }
  assert.ok(reserves);
});
test('the escort drill replays a real roll and both outcomes',()=>{
  const {escortPractice}=require('./fleet');
  for(const turn of [false,true]){
    const {run,row}=escortPractice();
    assert.deepEqual(row,[4,0,0,0]);
    assert.equal(run.hull,2);
    recruit(run,row,1,turn);
    const b=battle(run);
    while(!b.done&&b.tick<1000)tick(run,b);
    assert.ok(b.done);
    assert.equal(b.prevented,turn?3:0);
    assert.equal(b.breaches.Stalker,turn?0:3);
    assert.equal(run.hull,turn?2:0);
  }
});
