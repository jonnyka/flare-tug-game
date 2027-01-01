const {test}=require('node:test');
const assert=require('node:assert/strict');
const {start,drawReels,recruit,battle,tick,breachLoss,sendEscort,recallEscort,spread,spot}=require('./fleet');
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
test('spins carry over, draws vary, and every spin has one respin',()=>{
  const r=start(7),first=spinCost(r);
  assert.equal(r.spins,1);
  const retry=spinCost(r,first,[true]);
  assert.equal(retry[0],first[0]);
  assert.equal(spinCost(r,retry),null);
  const second=spinCost(structuredClone({...r,spins:1}));
  const next={...structuredClone(r),spins:1};
  assert.deepEqual(spinCost(next),second);
  assert.ok(spinCost(next,second,[true]));
  assert.equal(spinCost(next,second,[true]),null);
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
  for(const breached of [false,true]){
    const r=start(7);
    r.fleet=[{type:3,rank:2}];
    const b=battle(r);
    b.enemies.length=1;
    if(breached)b.enemies[0].x=185;else b.enemies[0].hp=0;
    tick(r,b);
    assert.ok(b.done);
    assert.equal(b.damage,breached?2:0);
    assert.equal(r.hull,12);
    assert.equal(b.pay,7);
    assert.equal(b.banked,2);
    nextWave(r);
    assert.equal(r.spins,breached?2:4);
  }
});
// A battle with fixed targets, no other guns and one ship that is about to fire.
function range(type,path,targets,others=[]){
  const r=start(5);r.wave=3;r.branches[type]=path;for(const [t,p] of others)r.branches[t]=p;
  r.fleet=[{type,rank:2},...others.map(([t])=>({type:t,rank:2}))];
  const b=battle(r);
  for(const u of b.units.slice(1))u.cool=1e9;
  const model=b.enemies[0];
  b.enemies.splice(0,b.enemies.length,...targets.map(t=>({...model,armored:false,skiff:false,boss:false,plates:0,speed:0,hp:1e6,max:1e6,...t})));
  return {r,b,lost:()=>b.enemies.map(e=>1e6-e.hp)};
}
test('a Lancer shot also hits one ship behind and hits bosses twice as hard',()=>{
  const {r,b,lost}=range(2,0,[{x:700,y:277},{x:800,y:277},{x:900,y:277}]);
  for(let n=0;n<34;n++)tick(r,b);
  const [first,second,third]=lost();
  assert.ok(first>0);assert.equal(second,first);assert.equal(third,0);
  const boss=range(2,0,[{x:700,y:277,boss:true}]);
  for(let n=0;n<34;n++)tick(boss.r,boss.b);
  assert.equal(boss.lost()[0],2*first);
});
test('an Armorer adds a quarter to the damage of every ship while active',()=>{
  const total=others=>{const {r,b,lost}=range(1,0,[{x:700,y:277}],others);for(let n=0;n<70;n++)tick(r,b);return lost()[0]};
  const medic=total([[3,0]]),armorer=total([[3,1]]);
  assert.ok(medic>0);assert.ok(Math.abs(armorer/medic-1.25)<.01);
});
test('an active Medic takes 1 off every breach, a fallen one does not',()=>{
  const medic={type:3,path:0,armor:9};
  for(const [e,loss] of [[{},2],[{stalker:true},3],[{boss:true},4]]){
    assert.equal(breachLoss([],e),loss);
    assert.equal(breachLoss([medic,medic],e),loss-1);
    assert.equal(breachLoss([{...medic,armor:0},{...medic,path:1}],e),loss);
  }
});
test('Quick launch speeds carriers up at most once every 10 ticks',()=>{
  const r=start(33);r.wave=9;r.perks=[0,1];r.fleet=[{type:4,rank:4},{type:4,rank:4},{type:4,rank:4}];
  const b=battle(r);
  let last=-10,pulses=0;
  while(!b.done&&b.tick<400){
    const before=b.coil;tick(r,b);
    if(b.coil!==before){assert.ok(b.tick-last>=10);last=b.tick;pulses++}
  }
  assert.ok(pulses>3);
});
test('a lost boss makes the largest explosion and a lost raider a medium one',()=>{
  const {start,battle,tick}=require('./fleet');
  const r=start(5);r.wave=3;r.hull=12;
  r.fleet=Array.from({length:6},()=>({type:0,rank:3}));r.branches={0:0};
  const b=battle(r),seen=[];
  while(!b.done&&b.tick<1100){
    const alive=b.enemies.filter(e=>e.hp>0),kills=r.kills;
    tick(r,b);
    if(r.kills===kills)continue;
    const lost=alive.filter(e=>e.hp<=0),fresh=b.fx.filter(f=>f.age===1&&f.size>1&&f.color==='#ffb83d');
    assert.deepEqual(fresh.map(f=>f.size).sort(),lost.map(e=>e.boss?3:2).sort());
    seen.push(...fresh.map(f=>f.size));
  }
  assert.ok(seen.includes(3)&&seen.includes(2));
  assert.ok(b.fx.every(f=>f.age<f.life));
});
const ships=(...list)=>list.map(([type,rank=1])=>({type,rank}));
const order=run=>run.fleet.map(s=>s.type+(s.rank>1?'*':'')).join(' ');
test('a merged ship stands where the first one stood, and nobody else moves',()=>{
  const run=start(3);
  run.fleet=ships([2],[0],[3],[0],[4],[1]);
  recruit(run,[0,1,3,4],0);
  assert.equal(order(run),'2 0* 3 1 4');
  // The first reserve ship takes the empty place.
  run.fleet=ships([2],[0],[3],[0],[4],[1],[9],[8]);
  recruit(run,[0,1,3,4],0);
  assert.equal(order(run),'2 0* 3 9 4 1 8');
});
test('any ship can leave as escort, and its return restores every place',()=>{
  for(const size of [2,4,6,8])for(let slot=0;slot<size;slot++){
    const run=Object.assign(start(3),{wave:4});
    run.fleet=ships([2],[0],[3],[1],[4],[9],[8],[7]).slice(0,size);
    const before=order(run),name=run.fleet[slot].type;
    assert.ok(sendEscort(run,slot));
    assert.equal(run.escorts[0].type,name);assert.equal(run.fleet.length,size-1);
    assert.ok(recallEscort(run));assert.equal(order(run),before);
  }
  assert.equal(sendEscort(Object.assign(start(3),{wave:4,fleet:ships([2],[0])}),5),false);
});
test('the picture keeps enemies apart and off the ships, and changes no result',()=>{
  const fight=drawn=>{
    const run=Object.assign(start(7),{wave:8,routes:[2,1]});
    run.fleet=ships([0,2],[1,2],[2,2],[3],[1],[0]);
    const b=battle(run);let rule=0,seen=0;
    while(!b.done&&b.tick<4000){
      tick(run,b);
      if(!drawn)continue;
      spread(b);
      for(const e of b.enemies)if(e.hp>0)for(const s of b.units)if(s.armor){
        const over=o=>Math.abs(o.x-s.x)<90&&Math.abs(o.y-s.y)<40;
        rule+=over(e);seen+=over(spot(e));
      }
    }
    if(drawn)assert.ok(rule>50&&seen<rule/10,rule+' '+seen);
    return JSON.stringify([run.hull,run.kills,run.credits,b.tick,b.damage]);
  };
  assert.equal(fight(true),fight(false));
});
test('an escort that comes back finds its place after a swap or a merge',()=>{
  const run=Object.assign(start(3),{wave:4,fleet:ships([0],[1],[2],[3],[4],[9],[7])});
  sendEscort(run,0);assert.equal(order(run),'7 1 2 3 4 9');
  swapShips(run,0,1);recallEscort(run);
  assert.equal(order(run),'1 0 2 3 4 9 7');
  run.fleet=ships([0],[1],[2],[3],[4],[9],[7]);
  sendEscort(run,0);run.fleet.push(...ships([0],[0]));recallEscort(run);
  assert.equal(order(run),'0* 1 2 3 4 9 7');
  // The ship that took the place moved to the reserve and back again through a combine.
  run.fleet=ships([0],[1],[2],[3],[4],[9],[7],[8]);
  sendEscort(run,0);assert.equal(order(run),'7 1 2 3 4 9 8');
  swapShips(run,0,6);absorb(run,5,2);assert.equal(order(run),'8 1 2 3 4 7');
  recallEscort(run);assert.equal(order(run),'8 1 2 3 4 0 7');
  // A reserve ship that left comes back to the reserve.
  run.fleet=ships([0],[1],[2],[3],[4],[9],[7],[8]);
  sendEscort(run,6);swapShips(run,6,0);recallEscort(run);
  assert.equal(order(run),'8 1 2 3 4 9 7 0');
  assert.ok(run.fleet.every(s=>!('stand' in s)));
});
test('two escorts come back in turn, also when the second one stood in for the first',()=>{
  const run=Object.assign(start(3),{wave:9,fleet:ships([0],[1],[2],[3],[4],[9],[7],[8])}),before=order(run);
  assert.ok(sendEscort(run,0)&&sendEscort(run,0));
  assert.ok(recallEscort(run)&&recallEscort(run));assert.equal(order(run),before);
});

test('every enemy has its own hull, and a boss never hides the ships of its column at the start',()=>{
  const seen=new Set();
  for(let seed=1;seed<=20;seed++)for(let wave=1;wave<=9;wave++)for(const route of [0,1,2]){
    const run=Object.assign(start(seed),{wave,routes:[route,route]}),{enemies}=battle(run);
    for(const e of enemies){
      seen.add(e.hull);
      assert.equal(e.hull,e.boss?13+wave/3:e.stalker?18:e.skiff?17:e.special===undefined?5:10+e.special);
    }
    const [boss,...others]=enemies;
    if(boss.boss)for(const o of others.slice(0,4))assert.ok(Math.abs(spot(o).x-spot(boss).x)>=200||Math.abs(spot(o).y-spot(boss).y)>=110);
  }
  assert.deepEqual([...seen].sort((a,b)=>a-b),[5,10,11,12,13,14,15,16,17,18]);
});
test('a diving enemy leaves a lane that a returning ship fills',()=>{
  const run=Object.assign(start(4),{wave:5,fleet:ships([0],[1],[2])}),b=battle(run),e=b.enemies[0];
  b.enemies=[e];e.x=330;b.units[1].armor=0;e.at={x:400,y:277,dx:0,dy:0};
  spread(b);assert.equal(e.at.lane,277);
  b.units[1].armor=5;spread(b);assert.notEqual(e.at.lane,277);
});
