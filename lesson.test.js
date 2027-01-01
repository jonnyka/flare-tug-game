const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,lessonSeed,lessonWaves,spinCost,recruit,battle,tick,offers,buy,nextWave,options,stalkers,sendEscort,recallEscort,pairUp,absorb,encounter,bossOrder,title}=require('./fleet');

function fight(run){
  const wave=battle(run);
  while(!wave.done&&wave.tick<1100)tick(run,wave);
  assert.ok(wave.done);
  return wave;
}
function begin(){
  const run=start(lessonSeed);run.lesson=1;
  return run;
}
const fleetOf=run=>run.fleet.map(title);
test('the tutorial rolls the same ships for every step and loses no hull',()=>{
  for(let n=0;n<32;n++){
    const pick=bit=>n>>bit&1,run=begin(),hull=run.hull,branches={};
    // The upgrade of each kind is the choice of the player.
    [0,2,1,4,3].forEach((type,i)=>{branches[type]=pick(i)});
    run.branches=branches;
    assert.deepEqual(fleetOf(run),['Fighter','Fighter','Frigate']);
    let row=spinCost(run);
    assert.deepEqual(row,[1,1,0,2]);
    assert.equal(recruit(run,row,0).count,2);
    row=spinCost(run);
    assert.deepEqual(row,[3,0,2,4]);
    recruit(run,row,1);
    assert.ok(fleetOf(run).includes('Interceptor'));
    assert.equal(fight(run).damage,0);
    // The credits of wave 1 pay for a third Bomber.
    nextWave(run);
    const hire=offers(run)[0];
    assert.ok(hire.available&&/Bomber/.test(hire.name));
    assert.ok(buy(run,0));
    assert.ok(fleetOf(run).includes('Siege wing'));
    row=spinCost(run);
    assert.deepEqual(row,[2,3,2,0]);
    row=spinCost(run,row,[true,false,true,false]);
    assert.deepEqual(row,[2,2,2,1]);
    assert.ok(recruit(run,row,0).bonus);
    assert.ok(fleetOf(run).includes('Dreadnought')&&fleetOf(run).includes('Carrier'));
    row=spinCost(run);
    assert.deepEqual(row,[3,1,3,0]);
    recruit(run,row,0);
    // One Engineer waits in reserve and can be combined.
    assert.equal(run.fleet.length,7);
    const {donor,target}=pairUp(run,6,0);
    assert.ok(absorb(run,donor,target));
    assert.equal(run.fleet.length,6);
    assert.equal(fight(run).damage,0);
    for(const perk of options(run)){
      const next=structuredClone(run);
      next.perks.push(perk);nextWave(next);
      assert.equal(stalkers(next),1);
      // Sent, called back and sent again
      assert.ok(sendEscort(next)&&recallEscort(next)&&sendEscort(next));
      const b=fight(next);
      assert.ok(b.prevented>0);
      assert.equal(b.stalkerHits,0);
      assert.ok(next.hull>0);
      assert.equal(next.wave,lessonWaves);
    }
    assert.equal(run.hull,hull);
  }
});
test('nobody loses the tutorial, not even with an idle fleet',()=>{
  const run=begin();
  for(run.wave=1;run.wave<=lessonWaves;run.wave++){
    run.fleet=[{type:0,rank:1}];
    fight(run);
    assert.ok(run.hull>0,'wave '+run.wave);
  }
});
test('the tutorial shows a stalker and a boss, but no boarding pod and no boss order',()=>{
  const run=begin();
  for(run.wave=1;run.wave<=lessonWaves;run.wave++){
    assert.equal(stalkers(run),Number(run.wave===3));
    assert.equal(encounter(run).some(e=>e.boss),run.wave===3);
    assert.ok(!encounter(run).some(e=>e.skiff));
    assert.ok(!bossOrder(run));
  }
  delete run.lesson;run.wave=3;
  assert.equal(stalkers(run),0);
  assert.equal(bossOrder(run).name,'Rammer');
});
