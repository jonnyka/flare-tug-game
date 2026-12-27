const test=require('node:test');
const assert=require('node:assert/strict');
const {start,battle,tick,needed,afterPod}=require('./fleet');
const comms=11;
function setup(fleet,over={}){
  const run=Object.assign(start(5),{wave:1,...over});
  run.fleet=fleet.map(([type,rank])=>({type,rank}));
  const b=battle(run);
  for(const e of b.enemies)Object.assign(e,{hp:1e6,max:1e6,speed:0});
  return {run,b};
}
test('the second bonus needs 10 points, or 9 with a Comms array',()=>{
  assert.deepEqual([needed(start(1)),needed(start(1),2)],[3,10]);
  const run=Object.assign(start(1),{perks:[comms]});
  assert.deepEqual([needed(run),needed(run,2)],[2,9]);
});
test('Swarm ships fire up to 15% faster at 10 points',()=>{
  const wait=rank=>{const {run,b}=setup([[0,rank],[1,1]]);tick(run,b);return b.units[0].cool};
  assert.deepEqual([wait(9),wait(10)],[13,12]);
  // It still counts on top of an Ace with Overdrive.
  const ace=rank=>{const {run,b}=setup([[0,rank]],{perks:[7],branches:{0:0}});tick(run,b);return b.units[0].cool};
  assert.deepEqual([ace(9),ace(10)],[6,5]);
  const other=rank=>{const {run,b}=setup([[1,1],[0,rank]]);b.units[0].cool=0;tick(run,b);return b.units[0].cool};
  assert.equal(other(9),other(10));
});
test('leftover Battery damage hits the next enemies at 10 points',()=>{
  const hurt=(rank,type=2)=>{
    const {run,b}=setup([[2,rank]]);b.units[0].cool=900;
    b.enemies.forEach((e,i)=>Object.assign(e,{hp:i<2?10:1000,x:900+i*200,y:200}));
    const [target]=b.enemies;
    b.shots.push({x:target.x,y:target.y,target,type,damage:35,age:0,source:{path:1}});tick(run,b);
    return [b.enemies[1].hp<=0,1000-b.enemies[2].hp,run.kills];
  };
  assert.deepEqual(hurt(9),[false,0,1]);
  assert.deepEqual(hurt(10),[true,15,2]);
  // Bomb splash carries over too. Drones do not.
  assert.equal(hurt(10,1)[2]>hurt(9,1)[2],true);
  assert.deepEqual(hurt(10,4),[false,0,1]);
});
test('a disabled ship returns once with half armor at 10 Guild points',()=>{
  const back=rank=>{
    const {run,b}=setup([[2,1],[3,rank]],{hull:12}),ship=b.units[0],seen=[];
    for(const at of [90,180]){while(b.tick<at-1)tick(run,b);ship.armor=0;tick(run,b);seen.push(ship.armor)}
    return seen;
  };
  assert.deepEqual(back(9),[0,0]);
  assert.deepEqual(back(10),[5,0]);
});
test('the forecast after a boarding pod includes a returning ship',()=>{
  const run=start(5),pod={victim:0,engineer:-1,screen:-1};
  const left=rank=>{run.fleet=[{type:2,rank:1},{type:3,rank}];return afterPod(run,run.fleet,pod)[0].armor};
  assert.deepEqual([left(9),left(10)],[0,5]);
});
