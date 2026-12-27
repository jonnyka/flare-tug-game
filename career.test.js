const test=require('node:test');
const assert=require('node:assert/strict');
const careerStore=require('./career');
const {captains,dangers,start,spinCost,recruit,offers,options,encounter}=require('./fleet');
const memory=()=>{
  const data=new Map();
  return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
};
test('a win opens the next captain and the next danger',()=>{
  const storage=memory(),career=careerStore(storage);
  assert.deepEqual(career.open,[1,0,0,0]);
  assert.equal(career.options,1);
  assert.deepEqual(career.win({captain:0,danger:1}),{captain:1,danger:2});
  assert.deepEqual(career.win({captain:0,danger:1}),{captain:2,danger:null});
  assert.ok(career.choose(1,1));
  assert.equal(career.choose(1,2),false);
  assert.equal(career.choose(3,1),false);
  const again=careerStore(storage);
  assert.deepEqual(again.open,[2,1,1,0]);
  assert.deepEqual(again.last,[1,1]);
});
test('danger stops at 5 and every win counts once',()=>{
  const career=careerStore(memory());
  for(let danger=1;danger<=5;danger++)career.win({captain:0,danger});
  assert.deepEqual(career.open,[5,1,1,1]);
  assert.deepEqual(career.win({captain:0,danger:5}),{captain:null,danger:null});
});
test('two open tabs keep both wins',()=>{
  const storage=memory(),a=careerStore(storage),b=careerStore(storage);
  a.win({captain:0,danger:1});
  b.choose(0,1);
  assert.deepEqual(careerStore(storage).open,[2,1,0,0]);
  b.win({captain:0,danger:2});
  assert.deepEqual(careerStore(storage).open,[3,1,1,0]);
});
test('damaged, newer and denied storage never lock the first captain',()=>{
  for(const raw of ['{','null','{"version":1,"open":[9,0,0,0]}','{"version":1,"open":[0,0,0,0],"last":[3,1]}']){
    const storage=memory();storage.data.set('flare-tug.captains',raw);
    const career=careerStore(storage);
    assert.deepEqual([career.open,career.last],[[1,0,0,0],[0,1]]);
  }
  const storage=memory();storage.data.set('flare-tug.captains','{"version":2}');
  careerStore(storage).win({captain:0,danger:1});
  assert.equal(storage.data.get('flare-tug.captains'),'{"version":2}');
  const denied=careerStore({getItem(){throw Error()},setItem(){throw Error()}});
  assert.deepEqual(denied.win({captain:0,danger:1}),{captain:1,danger:2});
  assert.equal(denied.options,3);
});
test('the unlock link opens everything and writes nothing',()=>{
  const storage=memory(),career=careerStore(storage,true);
  assert.equal(career.options,20);
  assert.ok(career.choose(3,5));
  career.win({captain:3,danger:5});
  assert.equal(storage.data.size,0);
});
test('challenges keep the furthest wave and never open a captain',()=>{
  const storage=memory(),a=careerStore(storage),b=careerStore(storage);
  a.attempt({challenge:2,wave:6,hull:0});
  b.attempt({challenge:0,wave:9,hull:4});
  a.attempt({challenge:2,wave:3,hull:0});
  assert.deepEqual(careerStore(storage).best,[10,0,6]);
  assert.equal(a.wins,1);
  a.attempt({challenge:0,wave:2,hull:0});
  assert.deepEqual([a.best,a.open],[[10,0,6],[1,0,0,0]]);
  assert.equal(storage.data.has('flare-tug.captains'),false);
});
test('damaged, newer and denied challenge results stay harmless',()=>{
  const key='flare-tug.challenges';
  for(const raw of ['{','null','{"version":1,"best":[11]}','{"version":1,"best":"x"}']){
    const storage=memory();storage.data.set(key,raw);
    assert.deepEqual(careerStore(storage).best,[]);
  }
  const newer=memory();newer.data.set(key,'{"version":2}');
  careerStore(newer).attempt({challenge:0,wave:9,hull:1});
  assert.equal(newer.data.get(key),'{"version":2}');
  const open=memory(),career=careerStore(open,true);
  career.attempt({challenge:0,wave:9,hull:1});
  assert.deepEqual([career.wins,open.data.size],[1,0]);
  const denied=careerStore({getItem(){throw Error()},setItem(){throw Error()}});
  denied.attempt({challenge:1,wave:4,hull:0});
  assert.deepEqual(denied.best,[0,4]);
});
test('a captain without carriers never sees one',()=>{
  const simulate=require('./fleet-sim');
  captains.forEach(({star,fleet},captain)=>{
    if(star===4)return;
    for(let seed=0;seed<12;seed++){
      simulate(seed,'manage',run=>{
        assert.ok(run.fleet.every(s=>s.type!==4));
        assert.ok(!options(run).includes(1));
        assert.ok(!offers(run).some(o=>/carrier/i.test(o.name+o.desc)));
      },{captain});
    }
    const run=start(1,captain);
    run.perks=[5];
    for(let i=0;i<40;i++){run.spins=1;assert.ok(!spinCost(run).includes(4))}
    // Three equal ships merge, so count them by what they are worth.
    const worth=()=>run.fleet.filter(s=>s.type===star).reduce((n,s)=>n+3**(s.rank-1),0);
    const before=worth();
    recruit(run,[3,3,3,3],0);
    assert.equal(worth(),before+1);
    recruit(run,[3,3,3,0],0,true);
    assert.ok(run.escortCarrier);
    assert.equal(start(1,captain).fleet.length,fleet.length);
  });
});
test('each danger level adds one rule',()=>{
  const at=danger=>{const run=start(5,0,danger);run.wave=5;run.credits=50;return run};
  const hp=danger=>encounter(at(danger)).reduce((n,e)=>n+e.hp,0);
  const speed=danger=>encounter(at(danger))[0].speed;
  const price=danger=>offers(at(danger))[0].cost;
  assert.equal(dangers.length,5);
  assert.ok(hp(2)>hp(1)*1.08&&hp(2)<hp(1)*1.12);
  assert.deepEqual([1,2,3,5].map(price),[4,4,5,5]);
  assert.equal(speed(3),speed(1));
  assert.ok(Math.abs(speed(4)/speed(1)-1.1)<1e-9);
  assert.deepEqual([1,4,5].map(d=>at(d).hull),[12,12,8]);
});
