const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,lessonSeed,spinCost,recruit,battle,tick}=require('./fleet');

test('both practice promotions clear the wave after holding reels 2 and 3',()=>{
  for(const branch of [0,1]){
    const run=start(lessonSeed);
    const first=spinCost(run);
    assert.deepEqual(first,[3,0,0,2]);
    const row=spinCost(run,first,[false,true,true,false]);
    assert.deepEqual(row,[0,0,0,2]);
    const reward=recruit(run,row,0);
    assert.ok(reward.bonus);
    assert.deepEqual(reward.upgrades,['Interceptor']);
    assert.ok(run.fleet.some(s=>s.type===4));
    assert.equal(run.spins,1);
    run.branches[0]=branch;
    const wave=battle(run);
    while(!wave.done&&wave.tick<1000)tick(run,wave);
    assert.ok(wave.done&&run.hull>0);
  }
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
