const test=require('node:test');
const assert=require('node:assert/strict');
const {start,recruit,battle,tick,nextWave,prize}=require('./fleet');
test('turning a triple costs the carrier and one recruit, even with wild',()=>{
  const r=start(7);
  const row=[1,1,5,0];
  assert.equal(prize(row,0).bonus,true);
  const result=recruit(r,row,0,true);
  assert.equal(result.count,2);
  assert.equal(result.bonus,false);
  assert.equal(r.escort,1);
  assert.equal(r.jackpots,0);
  assert.equal(r.fleet.length,5);
  assert.equal(recruit(r,[0,0],0,true).count,2);
  assert.equal(r.escort,1);
  nextWave(r);
  assert.equal(r.escort,null);
});
test('singletons cannot divert, four matches preserve a jackpot',()=>{
  const r=start(8);
  assert.equal(recruit(r,[0],0,true).count,1);
  assert.equal(r.escort,null);
  assert.equal(recruit(r,[0,0,0,0],0,true).bonus,true);
  assert.equal(r.escort,0);
});
test('escort takes the first breach only, including bosses, without a kill',()=>{
  for(const wave of [1,3]){
    const r=start(7);r.wave=wave;r.escort=0;
    const b=battle(r);
    b.enemies[0].x=b.enemies[1].x=185;
    tick(r,b);
    assert.equal(b.prevented,wave===3?4:2);
    assert.equal(b.damage,2);
    assert.equal(r.hull,10);
    assert.equal(r.kills,0);
    assert.equal(b.escort,null);
  }
});
const compare=require('./escort-sim');
test('breaking a fighter jackpot can save a convoy at 2 hull',()=>{
  const {row,keep,escort}=compare(410);
  assert.deepEqual(row,[0,3,0,0]);
  assert.equal(keep,0);
  assert.ok(escort>0);
});
test('keeping two carriers can save a convoy that an escort loses',()=>{
  const {row,keep,escort}=compare(153);
  assert.deepEqual(row,[4,0,4,1]);
  assert.ok(keep>0);
  assert.equal(escort,0);
});
test('breaking a wild triple sends the carrier second and expires next wave',()=>{
  const r=start(4);
  recruit(r,[0,0,5,2],0,true);
  const b=battle(r);
  b.enemies[0].x=185;
  tick(r,b);
  assert.equal(b.escort,4);
  assert.equal(b.escortCarrier,false);
  b.enemies[1].x=b.enemies[2].x=185;
  tick(r,b);
  assert.equal(b.prevented,4);
  assert.equal(b.damage,2);
  assert.equal(b.escort,null);
  nextWave(r);
  assert.equal(battle(r).escortCarrier,false);
});
test('a four of a kind keeps the bonus carrier in the fleet',()=>{
  const r=start(5);
  recruit(r,[1,1,1,1],0,true);
  assert.equal(r.escort,1);
  assert.equal(r.escortCarrier,false);
  assert.ok(r.fleet.some(s=>s.type===4));
});
