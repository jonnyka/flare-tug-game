// Compare just one decision at a time. Sample the last draw before launch.
// Both branches use the same seed, roster, promotion policy and enemy lineup.
const simulate=require('./fleet-sim');
const {recruit,swapShips,armor,battle,tick}=require('./fleet');
const totals={};
for(const wave of [3,6,9])totals[wave]={better:0,same:0,worse:0,saves:0,losses:0};
function compare(base,row,index){
  const wave=base.wave;
  if(!totals[wave])return;
  function branch(counter){
    const r=structuredClone(base);
    if(wave===9&&counter)r.spins++; // Restore the last spin and decline its recruits.
    else recruit(r,row,index);
    if(wave!==9){
      const active=r.fleet.slice(0,6);
      if(wave===6&&active.length<4)return null;
      const slot=wave===3?0:3;
      const matches=s=>(wave===3?armor(s)>=5:s.type===3)===counter;
      const i=matches(active[slot])?slot:active.findIndex(matches);
      if(i<0)return null;
      if(slot!==i)swapShips(r,slot,i);
    }
    for(const s of r.fleet.slice(0,6))if(s.rank>1)r.branches[s.type]=r.seed%2;
    const b=battle(r);
    while(!b.done&&b.tick<1100)tick(r,b);
    if(!b.done)throw Error('Stalled encounter');
    return r.hull;
  }
  const open=branch(false),protectedHull=branch(true);
  if(open===null||protectedHull===null)return;
  const stats=totals[wave];
  stats[protectedHull===open?'same':protectedHull>open?'better':'worse']++;
  if(!open&&protectedHull)stats.saves++;
  if(open&&!protectedHull)stats.losses++;
}
for(let seed=0;seed<300;seed++)simulate(seed,'idle',compare);
console.log('Ending hull with boss counter on matched last draws',totals);
