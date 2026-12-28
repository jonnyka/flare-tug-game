// Replays the film's run through the game rules and returns the state before every roll and launch.
// decisions.json holds only choices. Any rule change that breaks the story fails here.
const assert=require('node:assert/strict');
const {start,spinCost,prize,recruit,battle,tick,absorb,swapShips,options,pickRoute,nextWave,draft,settle,eventAt,deals,designs,routeChoices}=require('../../fleet');
const {seed,waves}=require('./decisions.json');
function fight(run){
  const b=battle(run);
  while(!b.done&&b.tick<1100)tick(run,b);
  return b;
}
function apply(run,wave){
  for(const [name,...args] of wave.fleet)assert.ok({absorb,swapShips}[name](run,...args));
  Object.assign(run.branches,wave.branches);
}
function story(){
  const run=start(seed),out=[];
  for(const wave of waves){
    const shot={wave:run.wave,rolls:[]};
    for(const {hold,take,turn} of wave.rolls){
      const before=structuredClone(run),first=spinCost(run),opened=structuredClone(run);
      const row=hold?spinCost(run,first,hold):first;
      shot.rolls.push({before,opened,first,row,hold,take,turn,count:prize(row,row.indexOf(take)).count});
      if(wave.wave===9&&shot.rolls.length===wave.rolls.length)shot.choice={run:structuredClone(run),row};
      recruit(run,row,row.indexOf(take),!!turn);
    }
    shot.ready=structuredClone(run);
    if(wave.wave===6){
      // The last fleet change moves the engineer into slot 4. The film shows it in the fleet panel.
      const before=structuredClone(run);
      apply(before,{...wave,fleet:wave.fleet.slice(0,-1)});
      const [name,from,to]=wave.fleet.at(-1);
      assert.equal(name,'swapShips');assert.equal(before.fleet[from].type,3);assert.equal(to,3);
      shot.swap={before,from,to};
    }
    apply(run,wave);
    if(shot.choice){
      // The same roll without the escort order.
      const kept=structuredClone(shot.choice.run);
      recruit(kept,shot.choice.row,shot.choice.row.indexOf(wave.rolls.at(-1).take),false);
      apply(kept,wave.kept);
      shot.kept=structuredClone(kept);
      const lost=fight(kept);
      assert.equal(kept.hull,0);
      shot.lost={ticks:lost.tick,breaches:lost.breaches};
    }
    shot.launch=structuredClone(run);
    const b=fight(run);
    assert.ok(run.hull>0);
    shot.result={ticks:b.tick,damage:b.damage,prevented:b.prevented,hull:run.hull,order:b.order?.result};
    if(wave.perk!==undefined){
      shot.perk=options(run).indexOf(wave.perk);
      assert.ok(shot.perk>=0);run.perks.push(wave.perk);
    }
    shot.after=structuredClone(run);
    if(wave.design!==undefined){shot.design=designs.indexOf(wave.design);assert.ok(draft(run,wave.design))}
    if(wave.route!==undefined){shot.route=routeChoices(run).indexOf(wave.route);assert.ok(pickRoute(run,wave.route))}
    out.push(shot);
    if(eventAt(run)!==null){
      assert.ok(deals(run)[wave.deal].available);
      shot.deal=wave.deal;settle(run,wave.deal);
    }else if(run.wave<9)nextWave(run);
  }
  return {seed,shots:out};
}
module.exports=story;
if(require.main===module)for(const s of story().shots){
  console.log('wave',s.wave,JSON.stringify(s.result),s.lost?'kept: '+JSON.stringify(s.lost):'');
}
