// Optional release checks. Install Playwright separately from the game build.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const pw=require('playwright');
const url=pathToFileURL(path.join(__dirname,'dist','Flare Tug.html')).href;
async function check(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 const key=k=>page.keyboard.press(k);


 await page.goto(url);
 await page.getByRole('button',{name:'Skip tutorial'}).click();
 await key('m');assert.ok(await page.locator('dialog[open]').count());
 assert.ok(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1));
 await key('Escape');await key('s');await page.locator('dialog[open]').waitFor();await key('Escape');
 assert.equal(await page.locator('dialog[open]').count(),0);
 await key('Space');await page.getByRole('button',{name:'Take',exact:true}).waitFor();await key('1');
 const snapshot=()=>page.evaluate(()=>JSON.stringify([run,row,!!held[0]]));
 const before=await snapshot();await page.reload();await page.getByRole('button',{name:'Resume run'}).click();assert.equal(await snapshot(),before);
 await page.goto(url+'?seed=2');await key('Space');await page.getByRole('button',{name:'Take',exact:true}).waitFor();
 await key('ArrowRight');assert.equal(await page.evaluate(()=>selection().type),1);
 await key('ArrowLeft');assert.equal(await page.evaluate(()=>selection().type),3);
 // Escorts start in wave 2.
 assert.ok(!await page.evaluate(()=>canTurn()));
 await page.evaluate(()=>{run.wave=2;update()});
 await key('g');await key('Space');assert.ok(await page.evaluate(()=>run.escortCarrier));
 await page.goto(url);await page.getByRole('button',{name:'Resume run'}).click();assert.equal(await snapshot(),before);
 assert.deepEqual(errors,[]);
}
// Finishes the final wave with a fleet that cannot lose.
const winRun=page=>page.evaluate(()=>{
 run.wave=9;run.spins=1;run.branches={0:0,1:0,2:0,3:0,4:0};
 run.fleet=[2,0,0,1,1,0].map(type=>({type,rank:7}));run.escort=0;run.escortCarrier=true;
 deploy();while(!b.done)tick(run,b);
});
async function challengeCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 const key=k=>page.keyboard.press(k),picker=page.locator('#captains');
 const named=name=>page.getByRole('button',{name,exact:true});
 const state=()=>page.evaluate(()=>[run.challenge,run.captain,run.danger,run.seed]);
 await page.goto(url);
 const rules=await page.evaluate(()=>challenges.map(({captain,danger,seed},i)=>[i,captain,danger,seed]));
 await page.evaluate(()=>localStorage.setItem('flare-tug.captains',JSON.stringify({version:1,open:[2,1,0,0],last:[1,1]})));
 await page.reload();await page.getByRole('button',{name:'Skip tutorial'}).click();await key('c');await picker.waitFor();
 await page.locator('#swap').click();
 for(let i=0;i<rules.length;i++){
  await page.locator('[data-challenge="'+i+'"]').click();
  assert.deepEqual(await state(),rules[i]);
  assert.ok(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1));
 }
 // Back to the captains means an ordinary run with the last captain.
 await page.locator('#swap').click();
 assert.deepEqual((await state()).slice(0,3),[null,1,1]);
 await page.locator('#swap').click();await named('Start').click();
 assert.deepEqual(await state(),rules[0]);
 // A row without a pair adds no ship. A pair that turns back sends one ship to each side.
 const before=await page.evaluate(()=>run.fleet.length);
 await key('Space');await page.waitForFunction(()=>phase==='pick');
 await page.evaluate(()=>{row=[0,1,2,3];preferred=null;update()});
 await named('Skip').click();
 assert.deepEqual(await page.evaluate(()=>[run.fleet.length,phase,news]),[before,'ready','No pair']);
 await key('Space');await page.waitForFunction(()=>phase==='pick');
 await page.evaluate(()=>{run.wave=2;row=[3,3,1,2];preferred=null;update()});
 assert.match(await page.locator('output').textContent(),/Send escort \[G\] 1 Engineer · block 1 breach/);
 await key('g');await named('Take').click();
 assert.deepEqual(await page.evaluate(()=>[run.fleet.length,run.escort,news]),[before+1,3,'+1 Engineer']);
 await page.reload();await page.getByRole('button',{name:'Resume run'}).click();
 assert.deepEqual(await state(),rules[0]);
 // A loss keeps the best wave, and a retry repeats the challenge.
 await page.evaluate(()=>{run.wave=5;run.hull=1;run.spins=0;run.fleet=[{type:0,rank:1}];run.routes=[1,null];deploy();while(!b.done)tick(run,b)});
 await page.waitForFunction(()=>phase==='end');
 await key('r');assert.deepEqual(await state(),rules[0]);
 await key('c');await page.getByText('Best wave 5').waitFor();
 await key('Escape');
 await winRun(page);await page.waitForFunction(()=>phase==='end');
 assert.equal(await page.evaluate(()=>award),'Challenge won · Pairs only · 1/'+rules.length);
 assert.deepEqual(await page.evaluate(()=>career.open),[2,1,0,0]);
 await key('Space');await picker.waitFor();
 assert.equal((await state())[0],null);
 // The next challenge without a win comes first.
 await page.locator('#swap').click();
 assert.deepEqual(await state(),rules[1]);
 assert.equal(await page.getByText('Won',{exact:true}).count(),1);
 assert.deepEqual(errors,[]);
}
async function captainCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 const key=k=>page.keyboard.press(k);
 const picker=page.locator('#captains'),state=()=>page.evaluate(()=>[run.captain,run.danger,run.fleet.map(s=>s.type).join('')]);
 const fits=()=>page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1);
 await page.goto(url);await page.getByRole('button',{name:'Skip tutorial'}).click();
 // A new player sees one open captain.
 await key('c');await picker.waitFor();
 assert.equal(await page.locator('[data-captain]:enabled').count(),1);
 assert.equal(await page.locator('[data-danger]:enabled').count(),1);
 assert.ok(await fits());assert.ok(await page.locator('#swap').isDisabled());
 await key('Escape');assert.equal(await page.locator('dialog[open]').count(),0);
 await winRun(page);await page.waitForFunction(()=>phase==='end');
 assert.equal(await page.evaluate(()=>award),'Unlocked Squadron leader, danger 2 for Tug captain and challenges');
 await key('Space');await picker.waitFor();
 assert.equal(await page.locator('[data-captain]:enabled').count(),2);
 await page.locator('[data-captain="1"]').click();
 assert.deepEqual(await state(),[1,1,'003']);
 await page.locator('[data-captain="0"]').click();await page.locator('[data-danger="2"]').click();
 assert.deepEqual(await state(),[0,2,'002']);
 await page.locator('[data-captain="1"]').click();
 assert.deepEqual(await state(),[1,1,'003']);
 await page.getByRole('button',{name:'Start',exact:true}).click();
 // The first spin commits to the captain, and a reload keeps it.
 await key('Space');await page.getByRole('button',{name:'Take',exact:true}).waitFor();
 assert.ok(!await page.evaluate(()=>fresh()));
 await page.reload();await page.getByRole('button',{name:'Resume run'}).click();
 assert.deepEqual((await state()).slice(0,2),[1,1]);
 await key('p');await key('Tab');await key('Enter');
 await page.getByRole('button',{name:'Discard run and restart'}).click();
 await picker.waitFor();assert.deepEqual(await state(),[1,1,'003']);
 // The unlock link opens everything and leaves saved progress alone.
 const saved=()=>page.evaluate(()=>localStorage.getItem('flare-tug.captains')),before=await saved();
 await page.goto(url+'?unlock=all');await picker.waitFor();
 for(let i=0;i<4;i++){
  await page.locator('[data-captain="'+i+'"]').click();await page.locator('[data-danger="5"]').click();
  assert.deepEqual((await state()).slice(0,2),[i,5]);assert.ok(await fits());
 }
 assert.equal(await page.evaluate(()=>run.hull),8);
 assert.equal(await saved(),before);
 await page.goto(url+'?seed=2');
 assert.ok(await page.evaluate(()=>!fresh()&&run.captain===0&&run.danger===1));
 assert.deepEqual(errors,[]);
}
async function eventCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 const offer=()=>page.locator('dialog[open]').first().innerText();
 await page.goto(url);await page.getByRole('button',{name:'Skip tutorial'}).click();
 for(const event of [0,1,2]){
  await page.evaluate(event=>{
   let seed=0;while(eventAt({seed,wave:5})!==event)seed++;
   if(menu.open)menu.close();
   run=Object.assign(start(seed),{wave:5,spins:0,credits:4,perks:[0,7],routes:[2,null],branches:{0:0,1:0,2:0,3:0,4:0},
    fleet:[2,4,1,0].map(type=>({type,rank:5}))});
   started=true;ready();deploy();while(!b.done)tick(run,b);
  },event);
  await page.locator('.scene').waitFor();
  assert.ok(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1));
  // A reload on the event brings the same offer back.
  const before=await offer();
  await page.reload();await page.locator('.scene').waitFor();
  assert.equal(await offer(),before);
  await page.locator('dialog[open] .option:enabled').first().click();
  const kept=await page.evaluate(()=>JSON.stringify(run));
  assert.ok(await page.evaluate(()=>run.wave===6&&phase==='ready'&&news.length>0));
  await page.reload();await page.locator('#pause[open]').waitFor();
  assert.equal(await page.evaluate(()=>JSON.stringify(run)),kept);
 }
 assert.deepEqual(errors,[]);
}
async function designCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 await page.goto(url);await page.getByRole('button',{name:'Skip tutorial'}).click();
 for(const [name,id] of [['Warden',7],['Snare',8],['Prospector',9],['Standard reels',null]]){
  await page.evaluate(()=>{
   if(menu.open)menu.close();
   run=start(8);run.fleet=[0,2,4].map(type=>({type,rank:3}));run.branches={0:0,2:0,4:0};
   started=true;ready();deploy();while(!b.done)tick(run,b);
  });
  const option=page.getByRole('button',{name,exact:true});
  await option.waitFor();
  assert.ok(await page.evaluate(()=>panel.scrollHeight<=panel.clientHeight+1));
  await option.click();
  assert.deepEqual(await page.evaluate(()=>[run.wave,run.design,phase]),[2,id,'ready']);
  // The new ship fights, and the run survives a reload.
  if(id)await page.evaluate(id=>{run.fleet.push({type:id,rank:2});run.branches[id]=0;ready();update()},id);
  const kept=await page.evaluate(()=>JSON.stringify(run));
  await page.reload();await page.locator('#pause[open]').waitFor();
  assert.equal(await page.evaluate(()=>JSON.stringify(run)),kept);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>deploy());await page.waitForTimeout(400);
  assert.ok(await page.evaluate(()=>b.tick>0));
 }
 // The forecast of a boss order must match what happens in the battle.
 const wrong=await page.evaluate(()=>{
  const wrong=[],live=run;let swaps=0;
  for(const wave of [3,6])for(let seed=1;seed<40;seed++)for(const fleet of [[0,0,0,7],[0,0,0,3],[2,0,0,7],[7,0,2,3],[0,1],[3,7,0],[7],[4,4,3,3],[0,0,0,1],[0,0,1,1,0,0,7],[7,0,0,1],[0,3,4,1],[2,7,0,1],[0,3,0,4],[0,0,1,1,0,0,7,7],[3,3,3,3,3,7],[2,3,7,0,3,3]]){
   const r=Object.assign(start(seed),{wave,perks:seed%2?[]:[11],routes:[seed%3,seed%3],hull:12,branches:{7:seed%2}});
   r.fleet=fleet.map((type,i)=>({type,rank:1+(seed+i)%2}));
   run=r;let f=battle(r),[safe,,hint]=orderInfo(f.order,r.fleet,f.pod);
   const at=/Swap slots (\d+) and 4/.exec(hint)?.[1]-1;
   // Following the hint has to stop the jam.
   if(at>=0){swapShips(r,at,3);f=battle(r);safe=true;swaps++}
   while(!f.order.result&&!f.done){for(const e of f.enemies)if(e.boss)e.hp=e.max;tick(r,f)}
   if(/^Slot 1|jam/.test(f.order.result)&&safe!==/held|blocked|No rear/.test(f.order.result))wrong.push([wave,seed,fleet.join(),safe,f.order.result].join(' '));
  }
  run=live;
  return swaps>20?wrong:['only '+swaps+' swaps'];
 });
 assert.deepEqual(wrong,[]);
 // A specialist's forecast must match the battle too, and a ready fleet must lose nothing to it.
 const missed=await page.evaluate(()=>{
  const missed=[],seen={},live=run;
  for(const wave of [5,7,8])for(let seed=1;seed<60;seed++)for(const fleet of [[2,0,1,4,3,0],[4,0,0,4],[2,2,1,1,0,3],[7,0,2,2,4,1],[0,1],[3,3,7,3,3,3]]){
   const id=specialistAt({seed,wave}),r=Object.assign(start(seed),{wave,perks:seed%2?[]:[11],credits:seed%4*3,routes:[seed%3,(seed+1)%3],hull:12,rescue:seed%2>0,branches:{0:1,1:0,2:0,3:0,4:0,7:seed%2}});
   r.fleet=fleet.map((type,i)=>({type,rank:1+(seed+i)%2}));run=r;
   const f=battle(r),t=threatInfo(afterPod(r,r.fleet,f.pod)),credits=r.credits,slot=t.target&&+/SLOT (\d)/.exec(t.title)[1]-1;
   for(const e of f.enemies)e.hp=e.max=1e6;
   while(f.tick<109)tick(r,f);
   const before=f.units.map(s=>s.armor);tick(r,f);
   const lost=before.map((n,i)=>n-f.units[i].armor),key=t.name+(t.safe?' ready':' open');
   seen[key]=(seen[key]||0)+1;
   if(id===3&&credits-r.credits!==t.take)missed.push('took '+[seed,wave,credits-r.credits,t.take]);
   if(id===2&&lost.some((n,i)=>n!==(i===slot?Math.min(before[i],t.damage):0)))missed.push('hit '+[seed,wave,fleet,lost,slot,t.damage]);
   if(id===2&&t.target&&(f.units[slot].armor>0)!==t.safe)missed.push('fell '+[seed,wave,fleet]);
  }
  run=live;
  return Object.keys(seen).length===8?missed:[JSON.stringify(seen)];
 });
 assert.deepEqual(missed,[]);
 assert.deepEqual(errors,[]);
}
// The first round with animations on: the red button leads, three ships merge, and the upgrade choice follows at once.
async function roundCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 await page.clock.install();
 await page.goto(url+'?seed=540');await page.clock.runFor(300);
 const red=()=>page.evaluate(()=>action.ariaLabel),fleet=()=>page.evaluate(()=>run.fleet.map(s=>s.type+'/'+s.rank).join(' '));
 const press=async()=>{await page.locator('button[aria-label="'+await red()+'"]').click();await page.clock.runFor(50)};
 assert.equal(await red(),'Spin');await press();await page.clock.runFor(1200);
 assert.equal(await red(),'Take');
 // The picture shows the merge before the choice is made and changes nothing.
 const before=await fleet();
 assert.deepEqual(await page.evaluate(()=>[offer.count,offer.merges.map(title)]),[2,['Interceptor']]);
 assert.equal(await fleet(),before);
 await page.keyboard.press('2');assert.equal(await red(),'Respin');
 await page.keyboard.press('2');assert.equal(await red(),'Take');
 await press();
 assert.ok(await page.evaluate(()=>!!joining()&&!panel.open));
 await page.clock.runFor(2500);
 assert.equal(await page.evaluate(()=>panel.ariaLabel),'PICK 1 UPGRADE FOR ALL YOUR INTERCEPTORS');
 assert.ok(await page.evaluate(()=>panel.scrollHeight<=panel.clientHeight+1&&panel.scrollWidth<=panel.clientWidth+1));
 await page.locator('dialog[open] .option').first().click();await page.clock.runFor(50);
 // The choice does not start the battle, so the last spin is still there.
 assert.deepEqual(await page.evaluate(()=>[phase,run.spins,run.branches[0]]),['ready',1,0]);
 assert.equal(await red(),'Spin');await press();await page.clock.runFor(1200);await press();await page.clock.runFor(6000);
 while(await page.evaluate(()=>panel.open)){await page.locator('dialog[open] .option').first().click();await page.clock.runFor(100)}
 assert.equal(await red(),'Fight');await press();
 assert.equal(await page.evaluate(()=>phase),'battle');
 assert.deepEqual(errors,[]);
}
// A reload during the upgrade choice asks again and keeps the spins.
async function promotionCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 await page.goto(url);await page.getByRole('button',{name:'Skip tutorial'}).click();
 await page.evaluate(()=>{started=true;run.fleet=[{type:2,rank:2},{type:0,rank:1}];update()});
 const asked=()=>page.waitForFunction(()=>panel.open&&panel.ariaLabel.includes('DREADNOUGHTS'));
 await asked();const spins=await page.evaluate(()=>run.spins);
 await page.reload();await page.getByRole('button',{name:'Resume run'}).click();await asked();
 await page.locator('dialog[open] .option').first().click();
 assert.deepEqual(await page.evaluate(()=>[phase,run.spins,run.branches[2]]),['ready',spins,0]);
 // The first step of a run is a spin. Later an early fight survives a reload.
 await page.evaluate(()=>{started=false;b=null;assign(start(5));ready()});
 await page.keyboard.press('l');assert.deepEqual(await page.evaluate(()=>[phase,run.spins,radar.disabled]),['ready',2,true]);
 await page.evaluate(()=>{run.draws=1;update()});
 await page.keyboard.press('l');assert.equal(await page.evaluate(()=>phase),'battle');
 await page.reload();await page.getByRole('button',{name:'Replay battle'}).click();assert.equal(await page.evaluate(()=>run.seed),5);
 // Holds end with the respin, also when the page reloads while the reels turn.
 await page.evaluate(()=>{b=null;assign(start(5));run.perks=[3];ready();spin()});await page.waitForFunction(()=>phase==='pick');
 // A held reel keeps its equipment name.
 assert.deepEqual(await page.evaluate(()=>{held=[true];signs={0:5,2:5};spin(true);return signs}),{0:5});
 await page.reload();await page.getByRole('button',{name:'Resume run'}).click();
 assert.deepEqual(await page.evaluate(()=>[action.ariaLabel,held.some(Boolean)]),['Take',false]);
 await page.evaluate(()=>{assign(start(5));ready()});
 // The tutorial plays one whole wave. Each step has one marked control, and Space or a click works it.
 await page.keyboard.press('t');
 const step=async(name,message,bright=/Hold|Respin|Take/.test(name)?5:1)=>{
  // Browsers report a closed dialog a moment later, so the next step can take a moment to appear.
  await page.waitForFunction(name=>!joining()&&!arriving()&&!panel.open&&main.querySelector('button.target:enabled')?.ariaLabel===name,name);
  const marked=page.locator('main>button.target:enabled');
  assert.equal(await marked.count(),1);assert.equal(await marked.getAttribute('aria-label'),name);
  assert.match(await page.evaluate(()=>lessonStep()[1]),message);
  // Only the marked control keeps its full brightness.
  await page.waitForFunction(name=>dim===dimmest&&lit[0]?.ariaLabel===name,name);
  assert.deepEqual(await page.evaluate(()=>[lit[0].ariaLabel,lit.length]),[name,bright]);
 };
 await step('Spin',/2 spins/);await page.keyboard.press('Space');await page.waitForFunction(()=>phase==='pick');
 await step('Hold Fighter 3',/keeps a ship/);
 await page.keyboard.press('r');assert.deepEqual(await page.evaluate(()=>[phase,run.rerolls]),['pick',0]);
 await page.keyboard.press('Space');await step('Hold Fighter 4',/too/);await page.keyboard.press('Space');
 await step('Respin',/Once per spin/);await page.keyboard.press('Space');await page.waitForFunction(()=>phase==='pick');
 await step('Take',/1 kind of ship/);await page.keyboard.press('Space');
 await page.getByText('PICK 1 UPGRADE FOR ALL YOUR INTERCEPTORS').waitFor();await page.locator('dialog[open] .option').first().click();
 // The second spin only asks for a kind. HOLD, RESPIN and TAKE do nothing before the choice.
 await step('Spin',/merged/);await page.keyboard.press('Space');await page.waitForFunction(()=>phase==='pick');
 const enabled=()=>page.evaluate(()=>[action,radar,manifest,shop,fast,guard,...locks,...picks].filter(el=>!el.disabled).map(el=>el.ariaLabel));
 await page.waitForFunction(()=>dim===dimmest);
 const kinds=['Choose Engineer 1','Choose Engineer 2','Choose Frigate 3','Choose Bomber 4'];
 assert.deepEqual(await enabled(),kinds);
 assert.deepEqual(await page.evaluate(()=>[lessonStep()[1],offer,lit.length,main.querySelectorAll('button.target').length]),['You can skip HOLD. Click the ship you want.',null,4,4]);
 for(const key of ['1','r','g'])await page.keyboard.press(key);
 assert.deepEqual(await page.evaluate(()=>[phase,held.some(Boolean),run.rerolls,preferred]),['pick',false,0,null]);
 await page.getByRole('button',{name:'Choose Frigate 3'}).focus();await page.keyboard.press('Space');
 await step('Take',/^TAKE the Frigate\./);assert.deepEqual(await enabled(),['Take',...kinds]);
 await page.keyboard.press('1');await page.keyboard.press('r');assert.deepEqual(await page.evaluate(()=>[held.some(Boolean),run.rerolls]),[false,0]);
 await page.getByRole('button',{name:'Choose Engineer 1'}).click();await step('Take',/^TAKE the 2 Engineers\./);await page.keyboard.press('Space');
 await step('Fleet',/RESERVE/);await page.keyboard.press('Space');await page.locator('.reserves').getByText('Engineer').waitFor();await page.keyboard.press('Escape');
 await step('Fight',/FIGHT/);await page.keyboard.press('Space');
 await page.getByText('ADD 1 SHIP TO THE REELS').waitFor();await page.locator('dialog[open] .option').first().click();
 await step('Shop',/SHOP/);await page.keyboard.press('Space');await page.getByRole('button',{name:'Return'}).click();
 await page.getByText('THAT WAS 1 WAVE').waitFor();
 await page.evaluate(()=>{window.summaryClosed=new Promise(done=>panel.addEventListener('close',done,{once:true}))});
 await page.locator('dialog[open] button').first().click();await page.evaluate(()=>summaryClosed.then(()=>1));
 assert.deepEqual(await page.evaluate(()=>[!!suspended,phase,run.seed,run.wave,run.spins]),[false,'ready',5,1,2]);
 // T leaves at any step, also from a dialog.
 await page.keyboard.press('t');await page.evaluate(()=>{toured=false;run.spins=0;run.fleet=Array.from({length:7},(_,i)=>({type:i%5,rank:1}));update()});await page.keyboard.press('Space');
 assert.ok(await page.evaluate(()=>panel.open));await page.keyboard.press('t');assert.deepEqual(await page.evaluate(()=>[!!suspended,panel.open,run.seed]),[false,false,5]);
 await page.keyboard.press('e');assert.ok(await page.evaluate(()=>!!drill));await page.keyboard.press('Escape');
 // A full fleet sends a bonus carrier to the reserve, and the screen says so before and after.
 await page.evaluate(()=>{assign(start(5));run.wave=2;run.fleet=[0,2,1,3,7,8].map(type=>({type,rank:1}));ready();row=[3,3,3,0];held=[];preferred=null;phase='pick';update()});
 assert.deepEqual(await page.evaluate(()=>[offer.benched,reserve.disabled]),['2 ships',true]);
 await page.evaluate(()=>{run.branches[3]=0});await page.keyboard.press('Space');
 assert.deepEqual(await page.evaluate(()=>[run.fleet.slice(6).map(title),reserve.disabled,/2 ships in reserve/.test(news)]),[['Engineer','Carrier'],false,true]);
 await page.getByRole('button',{name:'Reserve',exact:true}).click();
 await page.locator('.reserves').getByText('Carrier').waitFor();await page.keyboard.press('Escape');
 // A stalker always shows its counter, and the button lights up as soon as a pair can stop it.
 const counter=()=>page.evaluate(()=>[...(escortNote()||[]).slice(0,2),guard.disabled,guard.classList.contains('urge')]);
 await page.evaluate(()=>{assign(start(5));run.wave=4;run.fleet=[0,2].map(type=>({type,rank:1}));ready()});
 assert.deepEqual(await counter(),['SEND ESCORT','Spin 2 of a kind',true,false]);
 await page.evaluate(()=>{run.spins=1;row=[0,1,2,3];held=[];preferred=null;phase='pick';update()});
 assert.deepEqual(await counter(),['SEND ESCORT','Needs 2 of a kind',true,false]);
 await page.evaluate(()=>{run.spins=0;used=true;update()});
 assert.deepEqual(await counter(),['NO ESCORT',await page.evaluate(()=>offers(run)[3].available)?'Buy a spin in SHOP':'No spins left',true,false]);
 await page.evaluate(()=>{row=[0,0,2,3];preferred=2;update()});
 assert.deepEqual(await counter(),['SEND ESCORT','Pick the pair first',true,false]);
 await page.evaluate(()=>{preferred=null;update()});
 assert.deepEqual(await counter(),['SEND ESCORT','Stops the stalker',false,true]);
 await page.getByRole('button',{name:'Send escort',exact:true}).click();
 assert.deepEqual(await counter(),['UNDO ESCORT','Stops the stalker',false,false]);
 // The escort already stands beside the tug, so TAKE does not repeat its flight.
 const sentAt=await page.evaluate(()=>turnedAt);
 await page.keyboard.press('Space');assert.deepEqual(await counter(),[true,false]);
 assert.deepEqual(await page.evaluate(()=>[escortAt,run.escort]),[sentAt,0]);
 await page.evaluate(()=>{assign(start(5));run.wave=4;run.spins=0;run.credits=0;ready()});
 assert.deepEqual(await counter(),['NO ESCORT','No spins left',true,false]);
 await page.evaluate(()=>{assign(start(5));ready()});
 // Two quick presses after a merge still ask for the upgrade.
 assert.ok(await page.evaluate(()=>{run.fleet=[{type:1,rank:2}];run.spins=2;update();advance();advance();return panel.open&&run.spins===2}));
 await page.locator('dialog[open] .option').first().click();await page.evaluate(()=>{assign(start(5));ready()});
 // The tow prototype stays off without its link.
 assert.ok(await page.evaluate(()=>{run.spins=1;run.draws=1;row=[0,2,0,1];held=[];preferred=null;used=false;phase='pick';update();return tows.every(el=>el.disabled&&el.hidden)}));
 await page.evaluate(()=>{assign(start(5));ready()});
 // The pause menu opens the tutorial, the drill and the captains.
 for(const [id,opened] of [['#learn',()=>suspended&&!drill],['#drill',()=>!!drill],['#captain',()=>!!document.querySelector('#captains')&&panel.open]]){
  await page.keyboard.press('p');await page.locator(id).click();
  assert.ok(await page.evaluate(opened),id);
  await page.keyboard.press('Escape');
 }
 assert.deepEqual(errors,[]);
}
async function towCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 await page.goto(url+'?seed=2&tow=1');await page.evaluate(()=>{ready();spin()});await page.waitForFunction(()=>phase==='pick');
 await page.evaluate(()=>{row=[0,2,0,1];preferred=null;run.branches={0:0,1:0,2:0,3:0,4:0};update()});
 const offered=()=>page.evaluate(()=>tows.filter(el=>!el.disabled).map(el=>el.ariaLabel));
 assert.deepEqual(await offered(),['Tow Frigate 2','Tow Bomber 4']);
 await page.getByRole('button',{name:'Tow Bomber 4'}).click();
 assert.deepEqual(await page.evaluate(()=>[towed,action.ariaLabel,locks[0].disabled]),[3,'Take',true]);
 assert.deepEqual(await offered(),['Tow Bomber 4']);
 // The tutorial gives the open tow back.
 await page.keyboard.press('t');assert.deepEqual(await page.evaluate(()=>[!!suspended,towed]),[true,null]);
 await page.keyboard.press('t');assert.deepEqual(await page.evaluate(()=>[!!suspended,towed,used]),[false,3,true]);
 // Taking the towed ship ends the tow and returns the respin.
 await page.getByRole('button',{name:'Choose Bomber 4'}).click();
 assert.deepEqual(await page.evaluate(()=>[towed,used]),[null,false]);
 await page.getByRole('button',{name:'Choose Fighter 1'}).click();await page.getByRole('button',{name:'Tow Bomber 4'}).click();
 await page.getByRole('button',{name:'Take',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>[run.tow,phase]),[1,'ready']);
 await page.evaluate(()=>advance());await page.waitForFunction(()=>phase==='pick');
 assert.deepEqual(await page.evaluate(()=>[row[0],signs[0],run.tow,used]),[1,'tow',null,false]);
 // Without another spin there is nothing to tow to.
 await page.evaluate(()=>{run.spins=0;row=[0,2,0,1];preferred=null;update()});
 assert.deepEqual(await offered(),[]);assert.deepEqual(errors,[]);
}
async function effectCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 await page.clock.install();
 await page.goto(url);await page.getByRole('button',{name:'Skip tutorial'}).click();
 // Only runFor moves the clock from here, so a slow machine cannot skip a step.
 await page.clock.pauseAt(new Date(Date.now()+3000));
 await page.evaluate(()=>{
  if(menu.open)menu.close();
  run=Object.assign(start(21),{wave:3,spins:2,hull:12,branches:{0:0},fleet:Array.from({length:6},()=>({type:0,rank:3}))});
  started=true;arrive();
 });
 await page.clock.runFor(1500);
 assert.ok(await page.evaluate(()=>introducing()));
 // A spin works during the introduction and ends it.
 await page.keyboard.press('Space');await page.clock.runFor(100);
 assert.ok(await page.evaluate(()=>phase==='spin'&&run.spins===1&&!introducing()));
 await page.clock.runFor(2500);
 await page.evaluate(()=>{ready();deploy()});
 for(let i=0;i<400&&!await page.evaluate(()=>b.done);i++)await page.clock.runFor(100);
 assert.ok(await page.evaluate(()=>phase==='report'&&resultShown()===0));
 // A press skips the last explosion. The choice opens with the result, and a second quick press picks nothing.
 await page.keyboard.press('Space');await page.clock.runFor(50);
 assert.ok(await page.evaluate(()=>phase==='choice'&&/WAVE 3 CLEAR.*CR/s.test(panel.innerText)));
 await page.keyboard.press('Enter');await page.clock.runFor(50);
 assert.ok(await page.evaluate(()=>phase==='choice'&&run.wave===3&&run.routes[0]===null));
 await page.clock.runFor(400);
 assert.ok(await page.evaluate(()=>document.activeElement.matches('.option:enabled')));
 // Fleet and Shop end a running merge and open its upgrade choice first.
 for(const key of ['m','s']){
  await page.evaluate(()=>{
   if(panel.open)panel.close();
   assign(start(5));run.fleet=[0,0,2].map(type=>({type,rank:1}));ready();
   row=[0,0,0,2];held=[];preferred=null;phase='pick';update();
  });
  await page.keyboard.press('Space');await page.clock.runFor(100);
  assert.ok(await page.evaluate(()=>!!joining()&&!panel.open));
  await page.keyboard.press(key);
  assert.deepEqual(await page.evaluate(()=>[phase,panel.open,joins]),['choice',true,null]);
 }
 // One Fighter merges twice, then the bonus Carrier merges. Each merge sounds once and continues the climb.
 await page.evaluate(()=>{
  if(panel.open)panel.close();
  assign(start(5));run.branches={0:0,4:0};run.fleet=[[0,1],[0,1],[0,2],[0,2],[4,1],[4,1]].map(([type,rank])=>({type,rank}));ready();
  row=[0,0,0,2];held=[];preferred=null;phase='pick';update();
  window.chimes=[];const merge=sound.merge;sound.merge=(...args)=>{chimes.push(args);merge(...args)};
 });
 await page.keyboard.press('Space');await page.clock.runFor(4500);
 assert.deepEqual(await page.evaluate(()=>[chimes,joining()]),[[[0,2],[2,1]],null]);
 assert.deepEqual(errors,[]);
}
async function campaign(browser,input){
 const page=await browser.newPage({viewport:{width:800,height:450}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.clock.install();
 await page.addInitScript(()=>{
  window.pad={mapping:'standard',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(url+'?seed=15');
 await page.clock.pauseAt(new Date(Date.now()+3000));
 const tap=async i=>{
  for(const pressed of [true,false]){
  await page.evaluate(([i,v])=>window.pad.buttons[i].pressed=v,[i,pressed]);
  await page.clock.runFor(36);
  }
 };
 if(input==='pad'){
 await tap(9);assert.ok(await page.locator('#pause[open]').count());await tap(1);
 await tap(8);
 }else await page.keyboard.press('f');

 // Default picks lose on wave 6 or later, so a strong fleet carries this input check to the end.
 await page.evaluate(()=>{for(const s of run.fleet)s.rank=6;update()});
 let turned=0;
 for(let n=0;n<140;n++){
  const [p,wave,name]=await page.evaluate(()=>[phase,run.wave,document.activeElement.ariaLabel]);
  if(p==='end')break;
  if(p==='battle'||p==='spin'){for(let i=0;i<100&&await page.evaluate(()=>['battle','spin'].includes(phase));i++)await page.clock.fastForward(145);await page.clock.runFor(50);continue}
  if(p==='choice')await page.clock.runFor(400);
  if(input==='pad'&&p==='ready'&&name!=='Spin'&&name!=='Fight'){console.log(p,wave,name);break}
  if(p==='pick'&&await page.evaluate(()=>stalkers(run)>0&&canTurn()&&!turn)){
   if(input==='pad')await tap(3);
   else if(input==='keyboard')await page.keyboard.press('g');
   else{
    const box=await page.getByRole('button',{name:'Send escort',exact:true}).boundingBox();
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
   }
   await page.clock.runFor(50);
   assert.ok(await page.evaluate(()=>turn));turned++;
  }
  if(input==='pad')await tap(0);
  else if(input==='keyboard')await page.keyboard.press(p==='choice'?'Enter':'Space');
  else{
   const target=p==='choice'?page.locator('dialog[open] .option:enabled').first():page.getByRole('button',{name:p==='pick'?'Take':await page.evaluate(()=>action.ariaLabel),exact:true});
   const box=await target.boundingBox();
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  }
  await page.clock.runFor(50);
 }
 await page.clock.runFor(4000);
 assert.equal(await page.evaluate(()=>b.shots.length+b.tracers.length+b.mines.length+b.fx.length),0);
 console.log(await page.locator('output').textContent(),errors);

 assert.deepEqual(errors,[]);assert.equal(turned,2);
 assert.ok(await page.evaluate(()=>phase==='end'&&run.wave===9&&run.hull>0&&!run.routes.includes(null)));
 if(input==='pad')await tap(2);
 else await page.keyboard.press('r');
 assert.ok(await page.evaluate(()=>run.wave===1&&phase==='ready'));
}
// Headless Firefox and WebKit play through the speakers, so every page gets a silent audio output.
function silence(browser){
 const open=browser.newContext.bind(browser);
 browser.newContext=async options=>{
   const context=await open(options);
   await context.addInitScript(()=>{
     const real=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'destination').get,outputs=new WeakMap();
     Object.defineProperty(AudioContext.prototype,'destination',{get(){
       if(!outputs.has(this)){const mute=this.createGain();mute.gain.value=0;mute.connect(real.call(this));outputs.set(this,mute)}
       return outputs.get(this);
     }});
   });
   return context;
 };
}
(async()=>{
 const engines=['chromium','firefox','webkit'];
 let checked=0;
 for(const engine of engines.filter(name=>!process.argv[2]||name===process.argv[2])){
   // Pages of one browser take keyboard focus from each other, so every part gets its own browser
   const parts=[
     ['offline save, demo isolation, keyboard and dialogs',check],
     ['captains, danger levels and unlocks',captainCheck],
     ['challenges, results and retries',challengeCheck],
     ['events, costs and reloads',eventCheck],
     ['designs, reels and reloads',designCheck],
     ['introduction, result and skips',effectCheck],
     ['first round, merge and upgrade',roundCheck],
     ['upgrade choice, reload and menu',promotionCheck],
     ['tow prototype',towCheck],
     ['nine waves by '+{chromium:'pad',firefox:'keyboard',webkit:'pointer'}[engine],browser=>campaign(browser,{chromium:'pad',firefox:'keyboard',webkit:'pointer'}[engine])]
   ].filter(([name])=>name.includes(process.argv[3]||''));
   const next=async()=>{
     for(let part;part=parts.shift();){
       const browser=await pw[engine].launch({executablePath:process.env[engine.toUpperCase()+'_BIN']});
       silence(browser);
       checked++;
       try{await part[1](browser);console.log('PASS',engine,part[0])}
       catch(err){console.error('FAIL',engine,part[0],err);process.exitCode=1}
       finally{await browser.close()}
     }
   };
   await Promise.all([next(),next(),next()]);
 }
 if(!checked)throw Error('No browser or part matches '+process.argv.slice(2).join(' '));
})().catch(err=>{console.error(err);process.exitCode=1});
