const test=require('node:test');
const assert=require('node:assert/strict');
const {start,encounter,volley,battle,tick}=require('./fleet');
test('the preview matches every deployment and owns no live state',()=>{
  const run=start(7);
  for(run.wave=1;run.wave<=9;run.wave++){
    const list=encounter(run),b=battle(run);
    assert.deepEqual(list,b.enemies);
    const shot=volley(b.units,list,1);
    assert.equal(shot.target,b.units[0]);
    assert.equal(shot.damage,run.wave%3===0?4:3);
    b.tick=99;tick(run,b);
    assert.equal(b.tracers[0].to,shot.target);
    assert.notEqual(b.enemies[0].x,list[0].x);
  }
});
test('same boarding wave can disable, be screened, or cost one engineer repair',()=>{
  for(const mode of ['exposed','screen','rescue']){
    const r=start(7);
    r.wave=2;r.hull=8;r.rescue=mode==='rescue';
    r.fleet=[mode==='screen'?2:0,3,1,4].map(type=>({type,rank:1}));
    const b=battle(r);
    assert.equal(b.pod.victim,3);
    while(b.tick<55)tick(r,b);
    assert.equal(b.units[3].armor,mode==='screen'?5:0);
    if(mode==='screen')assert.equal(b.units[0].armor,7);
    while(b.tick<80)tick(r,b);
    assert.equal(b.units[3].armor,mode==='exposed'?0:5);
    b.enemies=[];tick(r,b);
    assert.equal(b.repaired,mode==='rescue'?0:1);
  }
});
test('a reserve engineer cannot rescue a boarded ship',()=>{
  const r=start(7);r.wave=2;r.rescue=true;
  r.fleet=[0,0,0,4,0,1,3].map(type=>({type,rank:1}));
  assert.equal(battle(r).pod.rescue,false);
});
const {dockPreview,offers,nextWave}=require('./fleet');
test('the dock forecast matches the next offer, banking and shortfall',()=>{
  const r=start(14);
  assert.equal(dockPreview(r).name,'Hire');
  // Past wave 1 the ship for hire is known.
  r.wave=2;r.credits=0;r.spins=0;
  assert.equal(dockPreview(r).short,1);
  r.spins=1;
  const view=dockPreview(r);
  assert.equal(view.short,0);
  const b=battle(r);b.enemies=[];tick(r,b);
  assert.equal(r.credits,view.pay);
  nextWave(r);
  assert.equal(offers(r)[0].name,view.name);
  assert.equal(offers(r)[0].cost,view.cost);
  r.wave=9;assert.equal(dockPreview(r),null);
});
test('recap records actual faction triggers and the source of hull damage',()=>{
  const r=start(4);r.fleet[2].type=0;
  const b=battle(r);
  b.enemies[0].x=185;
  tick(r,b);
  assert.equal(b.breaches.Raider,2);
  assert.equal(b.damage,2);
  assert.ok(b.triggers[0]>0);
});
test('swarms add attackers and armor reduces small hits',()=>{
  const r=start(9);r.wave=5;
  const swarm=battle(r,'swarm'),raid=battle(r,'raid');
  assert.equal(swarm.enemies.length,raid.enemies.length+4);
  assert.ok(swarm.enemies[0].speed>raid.enemies[0].speed);
  const b=battle(r,'armor'),e=b.enemies[0];
  for(const damage of [2,10])b.shots.push({x:e.x,y:e.y,target:e,type:0,damage,age:0});
  tick(r,b);assert.equal(e.max-e.hp,7.5);
});
