const test=require('node:test');
const assert=require('node:assert/strict');
const {start,battle,tick,nextWave,sendEscort,recallEscort,spare,stalkers,stalkerCover}=require('./fleet');
function at(wave,ships){
  const run=start(7);run.wave=wave;
  run.fleet=ships.map(s=>typeof s==='number'?{type:s,rank:1}:s);
  return run;
}
const types=run=>run.fleet.map(s=>s.type);
test('an escort is the weakest ship, and one leaves per stalker',()=>{
  const run=at(9,[{type:0,rank:2},{type:2,rank:3},1,3]);
  assert.equal(stalkers(run),2);
  assert.ok(sendEscort(run)&&sendEscort(run));
  assert.deepEqual(types(run),[0,2]);
  assert.deepEqual(stalkerCover(run),['covered','covered']);
  assert.equal(sendEscort(run),false);
  // Undo puts both ships back into their places.
  assert.ok(recallEscort(run)&&recallEscort(run));
  assert.equal(recallEscort(run),false);
  assert.deepEqual(types(run),[0,2,1,3]);
  assert.deepEqual(stalkerCover(run),['open','open']);
});
test('a reserve ship leaves before an active one, and a pair stays together',()=>{
  const reserve=at(4,[0,1,2,3,4,0,1]);
  assert.equal(spare(reserve),6);
  assert.equal(spare(at(4,[0,0,2])),2);
});
test('no escort leaves without a stalker, and the last ship stays',()=>{
  assert.equal(sendEscort(at(5,[0,1,2])),false);
  assert.equal(sendEscort(at(4,[0])),false);
});
test('a ship that comes back can complete a merge',()=>{
  const run=at(4,[1,1]);
  assert.ok(sendEscort(run));run.fleet.push({type:1,rank:1});
  assert.ok(recallEscort(run));
  assert.deepEqual(run.fleet,[{type:1,rank:2}]);
});
test('an escort stops a stalker and nothing else, and is used up',()=>{
  for(const sent of [true,false]){
    const run=at(4,[0,2,1]);
    if(sent)assert.ok(sendEscort(run));
    const b=battle(run),foe=b.enemies.find(e=>!e.stalker),stalker=b.enemies.find(e=>e.stalker);
    foe.x=185;tick(run,b);
    assert.equal(b.damage,2);
    assert.equal(b.escorts.length,Number(sent));
    stalker.x=185;tick(run,b);
    assert.deepEqual([b.damage,b.prevented,b.stalkerHits],sent?[2,3,0]:[5,0,1]);
    assert.equal(run.fleet.length,sent?2:3);
    nextWave(run);
    assert.deepEqual(run.escorts,[]);
  }
});
