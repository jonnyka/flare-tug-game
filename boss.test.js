const test=require('node:test');
const assert=require('node:assert/strict');
const {start,battle,tick,bossOrder,swapShips}=require('./fleet');

function atOrder(r){
  const b=battle(r);
  assert.deepEqual(b.order,bossOrder(r));
  while(b.tick<b.order.tick&&!b.done)tick(r,b);
  return b;
}
test('a Rammer charges only after the first slot falls',()=>{
  const r=start(1);r.wave=3;
  const open=atOrder(r);
  assert.equal(open.units[0].armor,0);
  swapShips(r,0,2);
  const held=atOrder(r);
  assert.equal(held.units[0].armor,5);
  assert.equal(open.enemies[0].speed,held.enemies[0].speed*1.8);
  assert.equal(held.order.tick,120);
});
test('a Jammer stops the back row for 150 ticks, or an engineer anywhere in it stops the jam',()=>{
  const r=start(7);r.wave=6;
  r.fleet=[3,0,1,4,2,2].map(type=>({type,rank:1}));
  const b=atOrder(r);
  assert.equal(b.units[2].jammedUntil,undefined);
  assert.equal(b.units[3].jammedUntil,270);
  assert.equal(b.units[5].jammedUntil,270);
  b.units[3].cool=1;
  while(b.tick<269&&!b.done)tick(r,b);
  assert.equal(b.units[3].cool,1);
  tick(r,b);
  assert.equal(b.units[3].cool,51);
  for(const slot of [3,4,5]){
    const ready=structuredClone(r);swapShips(ready,0,slot);
    const safe=atOrder(ready);
    assert.ok(safe.units.every(s=>!s.jammedUntil));
    assert.equal(safe.order.result,'Engineer stopped the jam.');
  }
  r.fleet.length=3;
  assert.match(atOrder(r).order.result,/No ships in 4–6/);
});
test('a Fortress halves damage after armor for 90 ticks, with or without spare spins',()=>{
  for(const spins of [0,1]){
    const r=start(7);r.wave=9;r.spins=spins;
    const b=battle(r),e=b.enemies[0];
    b.units.forEach(s=>s.cool=500);
    function damage(t){
      b.tick=t-1;
      const before=e.hp;
      b.shots.push({x:e.x,y:e.y,target:e,type:0,damage:13,age:0});
      tick(r,b);
      return before-e.hp;
    }
    assert.equal(damage(59),10);
    assert.equal(damage(60),5);
    assert.equal(damage(149),5);
    assert.equal(damage(150),10);
    assert.equal(r.spins,spins);
  }
});
test('orders are cancelled if a boss dies before activation',()=>{
  for(const wave of [3,6,9]){
    const r=start(1);r.wave=wave;r.spins=0;
    const b=battle(r);
    b.enemies[0].hp=0;
    tick(r,b);
    assert.match(b.order.result,/destroyed/);
    b.tick=b.order.tick-1;tick(r,b);
    assert.equal(b.shieldUntil,undefined);
    assert.equal(b.enemies[0].speed,2.45);
    assert.ok(b.units.every(s=>!s.jammedUntil));
  }
});
