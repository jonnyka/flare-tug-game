const {types,designs,draft,captains,challenges,equipment,paths,start,spinCost,nextWave,recruit,options,prize,battle,tick,absorb,partOf,fitPart,tow,buy,swapShips,stalkers,specialists,specialistAt,threat,afterPod,routeChoices,pickRoute,events,eventAt,deals,settle}=require('./fleet');
// Ground a blackout with an engineer, screen boarding pods with a frigate and lead with armor.
function arrange(run,plan={}){
  const active=()=>run.fleet.slice(0,6);
  const lead=active().findIndex(s=>s.type===2);
  if(lead>0)swapShips(run,lead,0);
  const guild=s=>s.type===3||s.type===7;
  if(run.wave===6&&run.fleet.length>3&&!guild(run.fleet[3])){
    const medic=active().findIndex(guild);
    if(medic>=0)swapShips(run,medic,3);
  }
  const pod=battle(run).pod;
  if(pod&&pod.screen<0&&run.fleet[0].type===2&&run.fleet.length>3&&!(run.wave===6&&pod.victim!==3)){
    // Slot 1 already holds the frigate, so bring the target in behind it.
    if(pod.victim!==3)swapShips(run,pod.victim,3);
  }
  if(plan.ignore!==2&&specialistAt(run)===2){
    // Put a ship that survives the Sniper behind the front row, or keep the strongest ship ahead of it. A ship lost to the pod counts too.
    const worth=s=>4**s.rank+(s.xp||0);
    const value=()=>{
      const {pod}=battle(run),saved=!pod||pod.screen>=0||pod.engineer>=0;
      const t=threat(run,afterPod(run,run.fleet,pod&&{...pod,rescue:pod.engineer>=0}));
      return -(t.safe?0:worth(t.target))-(saved?0:worth(run.fleet[pod.victim]));
    };
    let best=value(),pick;
    for(let a=0;a<3;a++)for(let z=3;z<Math.min(6,run.fleet.length);z++){
      swapShips(run,a,z);
      if(value()>best){best=value();pick=[a,z]}
      swapShips(run,a,z);
    }
    if(pick)swapShips(run,...pick);
  }
  run.rescue=battle(run).pod?.engineer>=0;
}
function resolveWave(run,strategy,plan={}){
  if(strategy!=='idle'){
    while(run.fleet.length>6){
      // Fit the wanted part to the strongest active ship before spares turn into XP.
      const spare=plan.part&&!run.fleet.some(s=>s.part)?run.fleet.findIndex((s,i)=>i>=6&&s.rank===1&&partOf(s)===plan.part):-1;
      if(spare>=0){
        const power=run.fleet.slice(0,6).map((s,i)=>i===spare?-1:4**s.rank+(s.xp||0));
        fitPart(run,spare,power.indexOf(Math.max(...power)));
        continue;
      }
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
  for(const s of run.fleet.slice(0,6))if(s.rank>1)run.branches[s.type]=plan.branches?.[s.type]??(s.type===plan.focus?plan.path:undefined)??run.seed%2;
  if(strategy!=='idle')arrange(run,plan);
  const b=battle(run);
  while(!b.done&&b.tick<1100)tick(run,b);
  if(!b.done)throw Error('stalled');
  return b;
}
// plan.routes lists route ids in the order the bot prefers them. plan.escort turns a ship back when stalkers come.
// plan.focus is a ship type that wins ties on the reels and gets all spare XP. plan.path is its promotion.
// plan.branches fixes promotions by ship type. plan.gift is an equipment id owned from wave 4 on.
// plan.deals maps an event to the deal the bot takes. The bot moves on from every other event.
// plan.design is the design the bot picks after wave 1. Without it the bot keeps the standard reels.
// plan.challenge plays a challenge, which sets its own captain, danger and seed.
// plan.part is the part the bot fits once: 1 for a warhead and 2 for a shield plate.
// plan.tow is the size of a match from which the bot tows a ship instead of using its respin.
// plan.spend makes the bot buy a spin and a ship with spare credits from wave 6 on.
// Equipment ids for each captain, from the largest to the smallest win rate gain in the equipment report
const taste=[[0,5,2,10,7,3,9,1,11,8,6,4],[5,0,9,10,3,7,2,11,8,6,4,1],[5,10,2,7,3,9,11,8,0,4,6,1],[5,4,10,7,2,3,0,11,8,9,6,1]];
function simulate(seed,strategy='manage',observe,plan={}){
  const run=start(seed,plan.captain,plan.danger,plan.challenge);
  const wanted=plan.routes||[run.seed%3,(run.seed+1+(run.seed>>2)%2)%3];
  let ticks=0,settled=0;
  while(true){
    if(strategy==='manage'||strategy==='bank'){
      if(!buy(run,4)&&run.hull<=8)buy(run,2);
      if(plan.spend)for(const i of [3,0])if(run.wave>5)buy(run,i);
    }
    // Spend what a Thief would take
    if(strategy==='manage'&&plan.ignore!==3&&specialistAt(run)===3)for(const i of [3,0,4,2])buy(run,i);
    const bank=strategy==='bank'&&run.wave<9?Math.min(2,run.spins-1):0;
    while(run.spins>bank){
      let row=spinCost(run);
      const value=pick=>pick.count+.25*(pick.type===plan.focus);
      const best=()=>row.map((v,i)=>prize(row,i)).sort((a,b)=>value(b)-value(a))[0].type;
      // Use every respin
      for(let next=row;next;){
        row=next;
        const keep=best();
        // Tow a ship that brings a pair of its kind closer to a merge once the roll already holds enough.
        if(plan.tow&&prize(row,row.indexOf(keep)).count>=plan.tow){
          const own=type=>run.fleet.filter(s=>s.type===type&&s.rank===1).length;
          const loose=row.map((v,i)=>i).filter(i=>row[i]!==5&&row[i]!==keep).sort((a,b)=>own(row[b])%3-own(row[a])%3);
          if(loose.length&&tow(run,row,loose[0],keep))break;
        }
        next=spinCost(run,row,row.map(v=>v===keep||v===5));
      }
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
    if(plan.design)draft(run,plan.design);
    // Take the most useful of the three pieces on offer
    if(run.wave%2===0&&options(run).length)run.perks.push(options(run).sort((a,b)=>taste[run.captain].indexOf(a)-taste[run.captain].indexOf(b))[0]);
    if(routeChoices(run).length)pickRoute(run,wanted.find(i=>!run.routes.includes(i)));
    settled+=Number(settle(run,plan.deals?.[eventAt(run)]));
    if(run.wave===4&&plan.gift!==undefined&&!run.perks.includes(plan.gift))run.perks.push(plan.gift);
  }
  return {run,ticks,settled};
}
function challengePlans(challenge){
  const plans=[];
  for(const focus of new Set([undefined,0,1,2,3,captains[challenges[challenge].captain].star]))
    for(const routes of [[0,1],[1,2],[2,0],[0,2]])for(const path of [0,1])plans.push({focus,path,routes,spend:true,challenge});
  return plans;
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
  // Same seeds with every spare turned into XP and with one spare fitted as a part
  if(!only||only==='parts')for(const captain of [0,1,2,3])for(const danger of [1,3]){
    const cells=[undefined,1,2].map(part=>{
      const runs=Array.from({length:seeds},(_,seed)=>simulate(seed,'manage',null,{captain,danger,part}).run);
      return (100*runs.filter(r=>r.hull).length/seeds).toFixed(0)+'% wins, hull '+(runs.reduce((n,r)=>n+r.hull,0)/seeds).toFixed(1);
    });
    console.log((captains[captain].name+', danger '+danger).padEnd(28),'XP only',cells[0],' warhead',cells[1],' plate',cells[2]);
  }
  // The tow prototype against a bot that only respins. The number is the match size from which the bot tows.
  if(!only||only==='tow')for(const captain of [0,1,2,3]){
    const cells=[undefined,2,3].map(size=>{
      const runs=Array.from({length:seeds},(_,seed)=>simulate(seed,'manage',null,{captain,danger:3,tow:size}).run);
      return (100*runs.filter(r=>r.hull).length/seeds).toFixed(0)+'% wins, hull '+(runs.reduce((n,r)=>n+r.hull,0)/seeds).toFixed(1);
    });
    console.log((captains[captain].name+', danger 3').padEnd(28),'respin only',cells[0],' tow from a pair',cells[1],' tow from a triple',cells[2]);
  }
  if(!only||only==='routes')for(const first of [0,1,2])for(const second of [0,1,2])if(first!==second){
    report('routes '+first+' then '+second,'manage',{routes:[first,second]});
  }
  // Share of different fleets, routes and promotions that win each challenge on its fixed seed
  if(!only||only==='challenges')challenges.forEach(({name},challenge)=>{
    const plans=challengePlans(challenge),wins=plans.filter(plan=>simulate(0,'manage',null,plan).run.hull).length;
    console.log(name.padEnd(26),'won by',wins,'of',plans.length,'plans');
  });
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
    // Win rate of runs that meet a Sniper or a Thief, with and without preparing for it
    if(!only||only==='specialists'||only==='specialists'+id)specialists.forEach((name,kind)=>{
      if(kind<2)return;
      const cells=[{},{focus:captain.star}].map(plan=>[-1,kind].map(ignore=>{
        let wins=0,n=0;
        for(let seed=0;seed<seeds;seed++){
          if(![5,7,8].some(wave=>specialistAt({seed,wave})===kind))continue;
          n++;wins+=Number(simulate(seed,'manage',null,{captain:id,danger:3,spend:true,ignore,...plan}).run.hull>0);
        }
        return (100*wins/n).toFixed(0)+'%';
      }).join(' / '));
      console.log((captain.name+', '+name).padEnd(26),'countered / ignored',cells.join('  built '));
    });
    // Win rate with each design, in a mixed fleet and in a fleet built around it with either promotion
    if(!only||only==='designs'||only==='designs'+id)[null,...designs].forEach(design=>{
      const cells=[1,3,5].map(danger=>{
        const plan={captain:id,danger,spend:true,design};
        const built=design===null?[rate({...plan,focus:captain.star})]:[0,1].map(path=>rate({...plan,focus:design,path}));
        return [rate(plan),...built].map(n=>n.toFixed(0)).join('/').padEnd(10);
      });
      console.log((captain.name+', '+(types[design]||'standard')).padEnd(30),'danger 1, 3, 5 mixed/built',cells.join('  '));
    });
    // Win rate gained by one deal, counting only the runs that could take it
    if(!only||only==='events'||only==='events'+id)events.forEach((name,event)=>[0,1].forEach(deal=>{
      const plans=[1,3,5].flatMap(danger=>[{},{focus:captain.star}].map(plan=>({captain:id,danger,spend:true,...plan})));
      const cells=plans.map(plan=>{
        let runs=0,gained=0;
        for(let seed=0;seed<seeds;seed++){
          const taken=simulate(seed,'manage',null,{...plan,deals:{[event]:deal}});
          if(!taken.settled)continue;
          runs++;gained+=Number(taken.run.hull>0)-Number(simulate(seed,'manage',null,plan).run.hull>0);
        }
        return (100*gained/Math.max(1,runs)).toFixed(0).replace(/^(?=\d)/,'+')+' ('+runs+')';
      });
      console.log((captain.name+', '+name+' '+(deal+1)).padEnd(36),'danger 1, 3, 5 mixed / built',cells.join('  '));
    }));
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
module.exports.challengePlans=challengePlans;
