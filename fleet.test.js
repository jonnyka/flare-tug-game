const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,drawReels,recruit,battle,tick}=require('./fleet');
test('ships merge and the jackpot carrier launches again next wave',()=>{
  const r=start(7);
  const a=recruit(r,[0,0,3,0],0);
  assert.ok(a.bonus);
  assert.deepEqual(a.upgrades,['Interceptor']);
  for(let i=1;i<=2;i++){
    r.wave=i;
    const b=battle(r);
    for(let j=0;j<14;j++)tick(r,b);
    assert.ok(b.shots.some(s=>s.type===4));
    while(!b.done&&b.tick<900)tick(r,b);
    assert.ok(b.done);
  }
});
test('held symbols survive a respin and misses still recruit',()=>{
  const r=start(22),row=drawReels(r);
  assert.equal(drawReels(r,row,[true])[0],row[0]);
  recruit(r,[0,1,2,3],1);
  assert.ok(r.fleet.some(s=>s.type===1));
});
test('seeded simulations finish and repeat',()=>{
  const simulate=require('./fleet-sim');
  assert.deepEqual(simulate(42),simulate(42));
});
test('a held wild can finish a triple and cards never repeat',()=>{
  const {options,prize}=require('./fleet');
  const r=start(32);r.perks=[2,3];
  const a=drawReels(r);
  assert.equal(a[3],5);
  assert.equal(drawReels(r,a,[false,false,false,true])[3],5);
  assert.ok(prize([1,0,1,5],2).bonus);
  assert.ok(options(r).every(i=>!r.perks.includes(i)));
});
test('wing leader drones leave mines that recharge the carrier',()=>{
  const r=start(33);r.wave=9;r.perks=[0,1];r.branches[0]=1;
  r.fleet=[{type:0,rank:2},{type:4,rank:1}];
  const b=battle(r);
  b.units[1].cool=500;
  let mine=false;
  for(let n=0;n<150;n++){tick(r,b);if(b.mines.length)mine=true}
  assert.ok(mine);
  assert.ok(b.units[1].cool<350);
});

const {spinCost,nextWave,offers,buy}=require('./fleet');
test('spins carry over, draws vary, and rerolls share a wave limit',()=>{
  const r=start(7),first=spinCost(r);
  assert.equal(r.spins,1);
  const retry=spinCost(r,first,[true]);
  assert.equal(retry[0],first[0]);
  assert.equal(spinCost(r,retry),null);
  const b=battle(r);b.enemies=[];tick(r,b);
  assert.equal(b.pay,5);assert.equal(r.credits,10);
  nextWave(r);assert.equal(r.spins,3);
  assert.notDeepEqual(spinCost(r),spinCost(r));
  spinCost(r);assert.equal(spinCost(r),null);
});
test('shop enforces stock, money and tuning',()=>{
  const r=start(4);
  assert.equal(buy(r,4),false);
  assert.ok(buy(r,1));assert.equal(r.bias,0);
  assert.equal(r.credits,0);
  r.credits=50;
  assert.equal(buy(r,1),false);
  assert.ok(buy(r,3));assert.equal(r.spins,3);
  assert.equal(buy(r,3),false);
  assert.ok(buy(r,4));assert.equal(r.perks.length,1);
  nextWave(r);assert.equal(r.spins,4);
  assert.ok(offers(r)[3].available);
});
const {swapShips,absorb,cohesion}=require('./fleet');
test('only active ships contribute to factions and deployments',()=>{
  const r=start(7);
  r.fleet.push(...[2,3,3,4].map(type=>({type,rank:1})));
  assert.deepEqual(cohesion(r),[2,2,2]);
  assert.equal(battle(r).units.length,6);
  assert.ok(swapShips(r,6,2));
  assert.deepEqual(cohesion(r),[3,1,2]);
  assert.equal(battle(r).units[2].type,4);
  assert.ok(!absorb(r,0,0));
  assert.ok(absorb(r,6,0));
  assert.equal(r.fleet[0].xp,1);
  recruit(r,[0],0);
  assert.equal(r.fleet[0].xp,1);
  assert.equal(r.fleet[0].rank,2);
});
test('a frigate in front withstands a volley and armor resets after battle',()=>{
  const r=start(7);
  r.fleet.push({type:4,rank:1});
  for(const first of [0,2]){
    if(first)swapShips(r,0,2);
    const b=battle(r);b.tick=99;tick(r,b);
    assert.equal(b.units[0].armor,first?6:0);
    assert.equal(b.units[3].armor,5);
    assert.ok(battle(r).units[0].armor>0);
  }
});
test('a breach costs carried spins even after repairs, but never victory credits',()=>{
  for(const guarded of [true,false]){
    const r=start(7);
    r.fleet=[{type:3,rank:2}];
    if(guarded)r.escort=0;
    const b=battle(r);
    b.enemies.length=1;
    b.enemies[0].x=185;
    tick(r,b);
    assert.ok(b.done);
    assert.equal(b.damage,guarded?0:2);
    assert.equal(r.hull,12);
    assert.equal(b.pay,7);
    assert.equal(b.banked,2);
    nextWave(r);
    assert.equal(r.spins,guarded?4:2);
  }
});
