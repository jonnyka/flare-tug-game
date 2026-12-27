const test=require('node:test');
const assert=require('node:assert/strict');
const runStore=require('./save');
const {start,spinCost}=require('./fleet');
function setup(){
  const data=new Map();
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const run=start(2);
  const state={run,row:spinCost(run),phase:'pick',preferred:null,held:[true,false,true,false],speed:1,news:'',turn:true};
  return {state,storage,data};
}
test('reload restores a roll and falls back when the last save is malformed',()=>{
  const {state,storage,data}=setup(),s=runStore(storage);
  s.write(state);
  state.speed=2;s.write(state);
  assert.deepEqual(runStore(storage).load(),{...state,version:1});
  data.set('flare-tug.run','{');
  assert.equal(runStore(storage).load().speed,1);
  data.set('flare-tug.run',JSON.stringify({...state,version:1,row:[5,5,5,5]}));
  assert.equal(runStore(storage).load().speed,1);
  s.write(null);assert.equal(runStore(storage).load(),undefined);
});
test('a newer version survives saves and restarts',()=>{
  const {state,storage,data}=setup(),s=runStore(storage);
  const newer='{"version":2}';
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
