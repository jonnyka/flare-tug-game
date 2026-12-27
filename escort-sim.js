const {start,spinCost,prize,recruit,battle,tick}=require('./fleet');

// Stress a nearly lost convoy. Each pair shares the same enemies, fleet and roll.
// This samples constructed states, not the frequency of those states in a run.
function compare(seed){
  const base=start(seed);
  base.hull=2;
  base.wave=2+seed%8;
  const promoted=Math.floor(seed/8)%6;
  base.fleet=[0,2,4,1,3,2].map((type,i)=>({type,rank:i<promoted?2:1}));
  base.branches=[0,0,0,0,0];
  const row=spinCost(base);
  const index=row.findIndex((_,i)=>prize(row,i).count>=2);
  if(index<0)return null;
  function resolve(turn){
    const run=structuredClone(base);
    recruit(run,row,index,turn);
    const b=battle(run);
    while(!b.done&&b.tick<1100)tick(run,b);
    if(!b.done)throw Error('Stalled encounter '+seed);
    return run.hull;
  }
  return {row,keep:resolve(false),escort:resolve(true)};
}
// Branch on each baseline wave's last recruitment. Both sides use the
// same promotion and formation policy. Neither alters subsequent samples.
function reached(strategy,seeds){
  const simulate=require('./fleet-sim');
  const stats=()=>({better:0,same:0,worse:0,saves:0,losses:0});
  const totals={triple:stats(),other:stats()};
  for(let seed=0;seed<seeds;seed++)simulate(seed,strategy,(base,row,index)=>{
    const tally=prize(row,index).count===3?totals.triple:totals.other;
    const [keep,escort]=[false,true].map(turn=>{
      const run=structuredClone(base);
      recruit(run,row,index,turn);
      simulate.resolveWave(run,strategy);
      return run.hull;
    });
    tally[escort>keep?'better':escort===keep?'same':'worse']++;
    if(escort&&!keep)tally.saves++;
    if(keep&&!escort)tally.losses++;
  });
  return totals;
}
if(require.main===module){
  for(const mode of ['idle','manage','bank'])console.log(mode,reached(mode,100));
  const totals={better:0,same:0,worse:0};
  for(let seed=1;seed<=1200;seed++){
    const pair=compare(seed);
    if(!pair)continue;
    totals[pair.escort>pair.keep?'better':pair.escort===pair.keep?'same':'worse']++;
  }
  console.log('Ending hull with escort',totals);
}
module.exports=compare;
