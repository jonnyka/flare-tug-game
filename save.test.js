const test=require('node:test');
const assert=require('node:assert/strict');
const runStore=require('./save');
const {start,spinCost}=require('./fleet');
function setup(){
  const data=new Map();
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const run=start(2);
  const state={run,row:spinCost(run),phase:'pick',preferred:null,speed:1,news:''};
  return {state,storage,data};
}
test('reload restores a roll and falls back when the last save is malformed',()=>{
  const {state,storage,data}=setup(),s=runStore(storage);
  s.write(state);
  state.speed=2;s.write(state);
  assert.deepEqual(runStore(storage).load(),{...state,version:3});
  data.set('flare-tug.run','{');
  assert.equal(runStore(storage).load().speed,1);
  data.set('flare-tug.run',JSON.stringify({...state,version:1,row:[5,5,5,5]}));
  assert.equal(runStore(storage).load().speed,1);
  s.write(null);assert.equal(runStore(storage).load(),undefined);
});
test('a newer version survives saves and restarts',()=>{
  const {state,storage,data}=setup(),s=runStore(storage);
  const newer='{"version":4}';
  data.set('flare-tug.run',newer);
  assert.equal(s.load(),undefined);
  s.write(state);s.write(null);
  assert.equal(data.get('flare-tug.run'),newer);
});
test('denied browser storage cannot stop play',()=>{
  const s=runStore({getItem(){throw Error()}});
  assert.equal(s.load(),undefined);s.write(null);
  assert.match(s.status,/off/);
});
test('a save from before captains resumes with the first captain',()=>{
  const {state,storage,data}=setup(),s=runStore(storage);
  delete state.run.captain;delete state.run.danger;
  s.write(state);
  const {run}=runStore(storage).load();
  assert.deepEqual([run.captain,run.danger],[0,1]);
  state.run.captain=4;
  data.clear();data.set('flare-tug.run',JSON.stringify({...state,version:1}));
  assert.equal(runStore(storage).load(),undefined);
});
test('a save from before events has no raid, and a raid survives a reload',()=>{
  const {state,storage,data}=setup(),s=runStore(storage);
  delete state.run.raid;s.write(state);
  assert.equal(runStore(storage).load().run.raid,0);
  state.run.raid=6;s.write(state);
  assert.equal(runStore(storage).load().run.raid,6);
  state.run.raid=10;
  data.clear();data.set('flare-tug.run',JSON.stringify({...state,version:1}));
  assert.equal(runStore(storage).load(),undefined);
});
test('a design and its ships survive a reload, and wild or tug hulls are refused',()=>{
  const {state,storage,data}=setup(),s=runStore(storage);
  // A version 1 save from before designs still loads.
  delete state.run.design;data.clear();data.set('flare-tug.run',JSON.stringify({...state,version:1}));
  assert.equal(s.load().run.design,null);
  Object.assign(state.run,{design:8,escorts:[{type:9,rank:2,xp:1,slot:3}],bias:8});
  state.run.fleet=[{type:7,rank:2},{type:8,rank:1},{type:9,rank:1}];state.run.branches={7:1};state.row=[8,9,5,7];
  s.write(state);
  assert.deepEqual(runStore(storage).load().run,state.run);
  for(const change of [r=>{r.design=3},r=>{r.fleet[0].type=6},r=>{r.fleet[0].type=5},r=>{r.branches={5:0}},r=>{r.escorts[0].type=6}]){
    const bad=structuredClone(state);change(bad.run);
    data.clear();data.set('flare-tug.run',JSON.stringify({...bad,version:3}));
    assert.equal(runStore(storage).load(),undefined);
  }
});
test('a save from before challenges is an ordinary run, and a challenge survives a reload',()=>{
  const {state,storage,data}=setup(),s=runStore(storage);
  delete state.run.challenge;s.write(state);
  assert.equal(runStore(storage).load().run.challenge,null);
  data.clear();
  state.run.challenge=5;runStore(storage).write(state);
  assert.equal(runStore(storage).load().run.challenge,5);
  data.clear();
  state.run.challenge=6;runStore(storage).write(state);
  assert.equal(runStore(storage).load(),undefined);
});
test('a save from the pair escorts keeps its fleet, its escort and no lesson',()=>{
  const {state,storage,data}=setup();
  const {escorts,...old}=state.run;
  Object.assign(old,{escort:1,escortCarrier:true,rescue:true,lesson:true});
  data.set('flare-tug.run',JSON.stringify({...state,run:old,held:[true,false,false,false],turn:false,version:2}));
  const {run}=runStore(storage).load();
  assert.deepEqual(run.escorts,[{type:1,rank:1,slot:0},{type:4,rank:1,slot:0}]);
  assert.deepEqual(run.fleet,state.run.fleet);
  assert.ok(!('escort' in run||'escortCarrier' in run||'rescue' in run||'lesson' in run));
});
test('a tab with an older run leaves the save of a newer tab alone',()=>{
  const {state,storage,data}=setup(),first=runStore(storage);
  first.write(state);
  const second=runStore(storage);second.load();
  const later=structuredClone(state);later.run.wave=7;second.write(later);
  first.write(null);first.write({...state,speed:2});
  assert.equal(JSON.parse(data.get('flare-tug.run')).run.wave,7);
  assert.match(first.status,/Another tab/);
  // A tab that ended its run leaves the place free.
  second.write(null);const third=runStore(storage);third.load();third.write(state);
  assert.equal(runStore(storage).load().run.wave,state.run.wave);
});
