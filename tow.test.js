const test=require('node:test');
const assert=require('node:assert/strict');
const {start,tow,spinCost,nextWave}=require('./fleet');
test('a tow spends the respin and fills the first reel of the next spin',()=>{
  const run=start(5);
  spinCost(run);
  const row=[1,0,3,0];
  assert.ok(!tow(run,row,1,0),'the taken kind cannot be towed');
  assert.ok(!tow(run,[1,0,5,0],2,0),'a wild always joins the taken kind');
  assert.ok(tow(run,row,2,0));
  assert.ok(!tow(run,row,0,0),'one tow per spin');
  assert.equal(spinCost(run,row,[true,false,false,false]),null);
  const signs={},next=spinCost(run,[],[],signs);
  assert.deepEqual([next[0],signs[0],run.tow,run.rerolls],[3,'tow',null,0]);
  assert.ok(spinCost(run,next,[true,false,false,false]),'the towed ship can be held');
});
test('the other reels roll as they would without a tow, and a tow never leaves its wave',()=>{
  const plain=start(9),towing=start(9);
  for(const run of [plain,towing])spinCost(run);
  towing.tow=2;
  assert.deepEqual(spinCost(towing).slice(1),spinCost(plain).slice(1));
  const run=start(9);
  spinCost(run);run.spins=0;
  assert.ok(!tow(run,[1,0,3,0],2,0),'there is no next spin');
  run.tow=2;nextWave(run);
  assert.equal(run.tow,null);
});
