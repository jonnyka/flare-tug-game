const {captains,equipment,paths,start,spinCost,nextWave,recruit,options,prize,battle,tick,absorb,buy,swapShips,stalkers,routeChoices,pickRoute}=require('./fleet');
// Ground a blackout with an engineer, screen boarding pods with a frigate and lead with armor.
function arrange(run){
  const active=()=>run.fleet.slice(0,6);
  const lead=active().findIndex(s=>s.type===2);
  if(lead>0)swapShips(run,lead,0);
  if(run.wave===6&&run.fleet.length>3&&run.fleet[3].type!==3){
    const medic=active().findIndex(s=>s.type===3);
    if(medic>=0)swapShips(run,medic,3);
  }
  const pod=battle(run).pod;
  if(!pod||pod.screen>=0)return;
  run.rescue=pod.engineer>=0;
  if(run.fleet[0].type===2&&run.fleet.length>3&&!(run.wave===6&&pod.victim!==3)){
    // Slot 1 already holds the frigate, so bring the target in behind it.
    if(pod.victim!==3)swapShips(run,pod.victim,3);
  }
}
function resolveWave(run,strategy,plan={}){
  if(strategy!=='idle'){
    while(run.fleet.length>6){
      if(run.fleet.some(s=>s.type===plan.focus)){
        // Feed the least useful ship to the best ship of the chosen type.
        const worth=run.fleet.map(s=>100*(s.type===plan.focus)+5*(s.type===4)+10*s.rank+(s.xp||0));
        const target=worth.indexOf(Math.max(...worth));
        absorb(run,worth.indexOf(Math.min(...worth)),target);
        continue;
      }
      const weak=run.fleet.findIndex(s=>s.rank===1&&s.type!==4);
      const donor=weak<0?run.fleet.length-1:weak;
      absorb(run,donor,donor===0?1:0);
    }
  }
  if(strategy!=='idle')arrange(run);
  for(const s of run.fleet.slice(0,6))if(s.rank>1)run.branches[s.type]=plan.branches?.[s.type]??(s.type===plan.focus?plan.path:undefined)??run.seed%2;
  const b=battle(run);
  while(!b.done&&b.tick<1100)tick(run,b);
  if(!b.done)throw Error('stalled');
  return b;
}
// plan.routes lists route ids in the order the bot prefers them. plan.escort turns a ship back when stalkers come.
// plan.focus is a ship type that wins ties on the reels and gets all spare XP. plan.path is its promotion.
// plan.branches fixes promotions by ship type. plan.gift is an equipment id owned from wave 4 on.
function simulate(seed,strategy='manage',observe,plan={}){
  const wanted=plan.routes||[seed%3,(seed+1+(seed>>2)%2)%3];
  const run=start(seed,plan.captain,plan.danger);
  let ticks=0;
  while(true){
    if(strategy==='manage'||strategy==='bank'){
      if(!buy(run,4)&&run.hull<=8)buy(run,2);
    }
    const bank=strategy==='bank'&&run.wave<9?Math.min(2,run.spins-1):0;
    while(run.spins>bank){
      let row=spinCost(run);
      const value=pick=>pick.count+.25*(pick.type===plan.focus);
      const best=()=>row.map((v,i)=>prize(row,i)).sort((a,b)=>value(b)-value(a))[0].type;
      const keep=best();
      row=spinCost(run,row,row.map(v=>v===keep||v===5))||row;
      const index=row.indexOf(best());
      if(observe&&run.spins===bank&&prize(row,index).count>=2){
        observe(structuredClone(run),row,index);
      }
      const divert=plan.escort!==false&&run.spins===bank&&stalkers(run)>0&&prize(row,index).count>=2;
      recruit(run,row,index,divert);
    }
    const b=resolveWave(run,strategy,plan);
    ticks+=b.tick;
    if(!run.hull||run.wave===9)break;
    if(run.wave%2===0&&options(run).length)run.perks.push(options(run)[0]);
    if(routeChoices(run).length)pickRoute(run,wanted.find(i=>!run.routes.includes(i)));
    nextWave(run);
    if(run.wave===4&&plan.gift!==undefined&&!run.perks.includes(plan.gift))run.perks.push(plan.gift);
  }
  return {run,ticks};
}
if(require.main===module){
  const seeds=300;
  const rate=plan=>{
    let wins=0;
    for(let seed=0;seed<seeds;seed++)wins+=Number(simulate(seed,'manage',null,plan).run.hull>0);
    return 100*wins/seeds;
  };
  // The better of both promotions
  const commit=(captain,danger,focus)=>Math.max(...[0,1].map(path=>rate({captain,danger,focus,path})));
  const report=(label,strategy,plan)=>{
    const runs=Array.from({length:seeds},(_,seed)=>simulate(seed,strategy,null,plan).run);
    const lost=Array(10).fill(0);
    for(const r of runs)if(!r.hull)lost[r.wave]++;
    console.log(label.padEnd(26),'wins',(100*runs.filter(r=>r.hull).length/seeds).toFixed(0)+'%','lost on wave 1-9',lost.slice(1).join(' '));
  };
  // Pass one mode to run it alone, for example: node fleet-sim.js routes
  const only=process.argv[2];
  if(!only||only==='modes')for(const mode of ['idle','manage','bank'])report(mode,mode);
  if(!only||only==='escort')report('manage, never escorts','manage',{escort:false});
  if(!only||only==='routes')for(const first of [0,1,2])for(const second of [0,1,2])if(first!==second){
    report('routes '+first+' then '+second,'manage',{routes:[first,second]});
  }
  // Win rate when the bot commits to one ship type, for each captain
  const names=['fighter','bomber','frigate','engineer','carrier'];
  captains.forEach((captain,id)=>{
    if(!only||only==='captains'||only==='captain'+id)console.log(captain.name.padEnd(26),names
      .map((name,type)=>type===4&&id?'':name+' '+commit(id,1,type).toFixed(0)+'%').join('  '));
    if(!only||only==='danger'||only==='danger'+id)console.log((captain.name+', danger 1-5').padEnd(26),
      [1,2,3,4,5].map(level=>commit(id,level,captain.star).toFixed(0)+'%').join('  '));
    // Both promotions of each ship type, in a mixed fleet and in a fleet built around that type
    if(!only||only==='promotions'||only==='promotions'+id)names.forEach((name,type)=>{
      if(type===4&&id)return;
      const pair=plan=>[0,1].map(path=>rate({captain:id,danger:3,...plan,branches:{[type]:path}}).toFixed(0)+'%').join(' / ');
      console.log((captain.name+', '+name).padEnd(26),paths[type].map(p=>p[0]).join(' / ').padEnd(24),'mixed',pair({}),'  built around it',pair({focus:type}));
    });
    // Win rate gained by owning one more piece from wave 4 on, in a mixed fleet and around the captain's ship
    if(!only||only==='equipment'||only==='equipment'+id){
      const plans=[{},{focus:captain.star}].map(plan=>({captain:id,danger:3,...plan}));
      const base=plans.map(rate);
      equipment.forEach(([name],gift)=>{
        if(gift!==1||captain.star===4)console.log((captain.name+', '+name).padEnd(34),'mixed / built',
          plans.map((plan,i)=>(rate({...plan,gift})-base[i]).toFixed(0).replace(/^(?=\d)/,'+')).join(' / '));
      });
    }
  });
}
module.exports=simulate;
module.exports.resolveWave=resolveWave;
