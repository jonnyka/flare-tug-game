const test=require('node:test');
const assert=require('node:assert/strict');
const {start,recruit,battle,tick,absorb,pairUp,sendEscort,highlight,threat,volley}=require('./fleet');
const runStore=require('./save');
function fleetOf(...types){const run=start(7);run.fleet=types.map(type=>({type,rank:1}));return run}
// Plays until the part has worked
function act(run){const b=battle(run);while(!b.part&&!b.done&&b.tick<400)tick(run,b);return b}

test('combining uses up the weaker ship, whatever the order of the clicks',()=>{
  const run=fleetOf(0,0,2,3,1);run.fleet[1].rank=2;
  for(const [a,b,donor,target] of [[0,1,0,1],[1,0,0,1],[2,3,3,2],[3,2,3,2],[4,1,4,1]]){
    const pair=pairUp(run,a,b);
    assert.deepEqual([pair.donor,pair.target],[donor,target]);
    assert.ok(pair.damage>0);
  }
  assert.equal(pairUp(run,1,1),null);
  assert.equal(pairUp(run,1,9),null);
  // The promised gain is what the ship gets.
  const {donor,target,damage,part}=pairUp(run,1,4);
  assert.equal(part,1);
  const power=ship=>4**(ship.rank-1)+.55*(ship.xp||0),before=power(run.fleet[target]);
  assert.ok(absorb(run,donor,target));
  assert.equal(Math.round(100*(power(run.fleet[target])/before-1)),damage);
  assert.deepEqual(run.fleet[1],{type:0,rank:2,xp:1,part:1});
});
test('a ship keeps its first part',()=>{
  const run=fleetOf(0,1,2);
  assert.ok(absorb(run,1,0));
  assert.equal(pairUp(run,0,1).part,undefined);
  assert.ok(absorb(run,1,0));
  assert.deepEqual(run.fleet,[{type:0,rank:1,xp:2,part:1}]);
});
test('a merge keeps the part',()=>{
  const run=fleetOf(0,0,1);
  assert.ok(absorb(run,2,1));
  recruit(run,[0],0);
  assert.deepEqual(run.fleet,[{type:0,rank:2,xp:1,part:1}]);
});
test('the warhead hits every enemy near the first target once per battle',()=>{
  const run=fleetOf(0,0,2,1);
  absorb(run,3,0);
  const b=act(run);
  assert.equal(b.part.part,1);
  assert.equal(b.part.ship,b.units[0]);
  assert.ok(b.part.count>1&&b.part.count<=b.enemies.length);
  assert.deepEqual(run.feats[1],{type:0,rank:1,count:b.part.count});
  assert.ok(b.enemies.filter(e=>e.hp<e.max).length>=b.part.count);
  const first=b.part;
  while(!b.done)tick(run,b);
  assert.equal(b.part,first);
  assert.ok(battle(run).units[0].warhead,'the next battle has a new warhead');
});
test('the plate stops one shot, also from a Sniper, and returns in the next battle',()=>{
  const run=fleetOf(3,0,0,2);
  absorb(run,3,0);
  const b=battle(run);
  for(const e of b.enemies){e.hp=e.max=9999;e.speed=0}
  const armor=b.units[0].armor;
  while(b.tick<100)tick(run,b);
  assert.equal(b.units[0].armor,armor);
  assert.equal(run.feats[2].count,3);
  assert.equal(b.units[0].plate,false);
  assert.ok(b.shots.some(shot=>shot.source===b.units[0]&&shot.age<2),'the ship fires back');
  assert.equal(volley(b.units,b.enemies,1).damage,3);
  // A jam does not stop the answer to a blocked shot, but it stops the shots after it.
  const jammed=battle(run);
  for(const e of jammed.enemies){e.hp=e.max=9999;e.speed=0}
  jammed.units[0].jammedUntil=999;
  while(jammed.tick<180)tick(run,jammed);
  assert.equal(jammed.units[0].plate,false);assert.equal(jammed.units[0].counter,false);
  assert.ok(battle(run).units[0].plate);
  const rear=fleetOf(0,0,2,1,2);
  absorb(rear,4,3);
  assert.ok(threat(rear,battle(rear).units,2).safe);
  delete rear.fleet[3].part;
  assert.ok(!threat(rear,battle(rear).units,2).safe);
});
test('saves keep parts and results, and refuse wrong ones',()=>{
  const run=fleetOf(0,1);
  absorb(run,1,0);run.feats[1]={type:0,rank:1,count:4};
  const load=change=>{
    const data=structuredClone({run,row:[0,1,2,4],phase:'ready',preferred:0,speed:1,news:''});
    change(data.run);
    const box=new Map(),storage={getItem:k=>box.get(k)??null,setItem:(k,v)=>box.set(k,v),removeItem:k=>box.delete(k)};
    runStore(storage).write(data);
    return runStore(storage).load()?.run;
  };
  assert.deepEqual(load(()=>{}).fleet,[{type:0,rank:1,xp:1,part:1}]);
  assert.deepEqual(load(()=>{}).feats,run.feats);
  assert.deepEqual(load(r=>delete r.feats).feats,{});
  assert.equal(load(r=>{r.fleet[0].part=3}),undefined);
  assert.equal(load(r=>{r.feats[1].count='many'}),undefined);
});
test('the last line names the best part, or the escort that saved the run',()=>{
  const run=fleetOf(0,1,2);
  assert.equal(highlight(run),null);
  run.feats={2:{type:2,rank:1,count:9}};
  assert.equal(highlight(run).part,2);
  run.feats[1]={type:0,rank:1,count:4};
  assert.equal(highlight(run).part,1);
  // The escort blocks 3 damage, and every other enemy at the tug costs 2 hull.
  for(const [hull,breaches,saved] of [[2,0,true],[3,0,true],[4,0,false],[5,1,true],[6,1,false]]){
    const last=fleetOf(0,1,2);last.wave=4;last.hull=hull;
    assert.ok(sendEscort(last));
    const b=battle(last);
    let raiders=0;
    for(const e of b.enemies)if(e.stalker||raiders++<breaches)e.x=185;else e.hp=0;
    tick(last,b);
    assert.ok(b.done);
    assert.deepEqual(highlight(last),saved?{type:2,rank:1,count:4,part:0}:null,hull+' hull, '+breaches+' breaches');
  }
});
