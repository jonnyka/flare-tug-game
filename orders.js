// Pair tactical orders across the same roster, starting hull and seeds.
const {start,battle,tick,swapShips}=require('./fleet');
function compare(seed,kind,order){
  const run=start(seed);
  run.wave=4;run.hull=8;
  run.fleet=[0,2,3,4,0,1,1].map((type,i)=>({type,rank:i===0||i===3||i===6?2:1}));
  run.branches={0:0,1:1,4:0};
  if(order==='screen')swapShips(run,0,1);
  if(order==='rescue')run.rescue=true;
  if(order==='burst')swapShips(run,0,6);
  const b=battle(run,kind);
  while(!b.done&&b.tick<1100)tick(run,b);
  if(!b.done)throw Error('Stalled encounter');
  return {hull:run.hull,kills:run.kills,ticks:b.tick};
}
for(const kind of ['boarding','swarm','armor']){
  for(const order of ['hold','screen','rescue','burst']){
    const results=Array.from({length:100},(_,seed)=>compare(seed,kind,order));
    const avg=key=>results.reduce((a,r)=>a+r[key],0)/results.length;
    console.log(kind,order,'hull',avg('hull'),'kills',avg('kills'),'ticks',avg('ticks'));
  }
}
