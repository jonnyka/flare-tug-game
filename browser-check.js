// Optional release checks. Install Playwright separately from the game build.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const pw=require('playwright');
const url=pathToFileURL(path.join(__dirname,'dist','Flare Tug.html')).href;
// Practice links skip the main menu.
// The cards of new enemies have their own part.
const enter=async(page,cards=false)=>{
 await page.locator('#title[open]').waitFor();
 if(!cards)await page.evaluate(()=>Object.keys(dossier).forEach(meetEnemy));
 await page.locator('#title[open]').getByRole('button',{name:'Play'}).click();
};
// The shop opens as the last step of a round.
const leaveShop=async page=>{await page.waitForFunction(()=>docked&&panel.open&&!panel.querySelector('[data-close]').disabled);await page.getByRole('button',{name:'Next wave'}).click();await page.waitForFunction(()=>!docked&&!panel.open)};
async function check(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 const key=k=>page.keyboard.press(k);


 await page.goto(url);
 await enter(page);await page.getByRole('button',{name:'Skip tutorial'}).click();
 await key('m');assert.ok(await page.locator('dialog[open]').count());
 assert.ok(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1));
 await key('Escape');await key('s');await page.locator('dialog[open]').waitFor();await key('Escape');
 assert.equal(await page.locator('dialog[open]').count(),0);
 const picking=()=>page.waitForFunction(()=>phase==='pick');
 // Nothing is picked after a roll. The same key picks a kind and takes it back.
 await key('Space');await picking();
 assert.deepEqual(await page.evaluate(()=>[preferred,action.ariaLabel,offer]),[null,'Pick',null]);
 await key('1');assert.equal(await page.evaluate(()=>action.ariaLabel),'Take');
 await key('1');assert.equal(await page.evaluate(()=>preferred),null);
 await key('Space');assert.ok(await page.evaluate(()=>preferred===favorite()&&action.ariaLabel==='Take'));
 const snapshot=()=>page.evaluate(()=>JSON.stringify([run,row,preferred]));
 const before=await snapshot();await page.reload();await enter(page);assert.equal(await snapshot(),before);
 await page.goto(url+'?seed=2');await key('Space');await picking();
 await key('ArrowRight');assert.equal(await page.evaluate(()=>preferred),0);
 await key('ArrowRight');assert.ok(await page.evaluate(()=>row[preferred]!==row[0]));
 await key('ArrowLeft');assert.equal(await page.evaluate(()=>row[preferred]===row[0]),true);
 // A respin keeps the picked kind and turns the others.
 const kept=await page.evaluate(()=>{preferred=0;update();return row.map(type=>type===row[0])}),old=await page.evaluate(()=>row);
 assert.equal(await page.evaluate(()=>again.disabled),false);
 await key('r');await picking();
 assert.ok(await page.evaluate(([old,kept])=>row.every((type,i)=>!kept[i]||type===old[i])&&preferred===0&&run.rerolls===1&&again.disabled,[old,kept]));
 // Without a pick the respin turns all four.
 await page.evaluate(()=>{run.rerolls=0;preferred=null;update()});
 assert.equal(await page.evaluate(()=>again.ariaLabel),'respin all 4 · 1 left');
 // A stalker can be met from wave 4 on, and the escort comes back as long as the fight has not started.
 const fleet=()=>page.evaluate(()=>[run.fleet.map(title).join(),run.escorts.length,guard.disabled,recall.disabled]);
 await page.evaluate(()=>{assign(start(5));ready();update()});assert.deepEqual((await fleet()).slice(2),[true,true]);
 await page.evaluate(()=>{run.wave=4;run.fleet=[0,2,1].map(type=>({type,rank:1}));run.draws=1;ready()});
 const whole=await fleet();assert.deepEqual(whole.slice(1),[0,false,true]);
 await key('g');assert.deepEqual(await fleet(),[whole[0],0,false,false]);
 // The mark moves to another ship, Escape takes it back, and the second press sends the marked one.
 await key('2');assert.equal(await page.evaluate(()=>run.fleet.indexOf(leaving)),1);
 await page.getByRole('button',{name:'Escort: 1 Fighter'}).click();assert.equal(await page.evaluate(()=>run.fleet.indexOf(leaving)),0);
 await key('Escape');assert.ok(await page.evaluate(()=>!leaving&&!menu.open));assert.deepEqual(await fleet(),whole);
 // An unconfirmed escort holds the fight back, and Space confirms it.
 await key('g');await key('l');assert.ok(await page.evaluate(()=>phase==='ready'&&!!leaving&&action.disabled));
 await key('2');await key('Space');assert.equal((await fleet())[0],'Fighter,Bomber');await key('g');assert.deepEqual(await fleet(),whole);
 await key('g');await key('g');const sent=await fleet();assert.deepEqual(sent.slice(1),[1,true,false]);assert.equal(sent[0].split(',').length,2);
 await key('g');assert.deepEqual(await fleet(),whole);
 await key('g');await key('g');await key('l');assert.deepEqual(await page.evaluate(()=>[phase,b.escorts.length,recall.disabled]),['battle',1,true]);
 await page.goto(url);await enter(page);assert.equal(await snapshot(),before);
 assert.deepEqual(errors,[]);
}
// Finishes the final wave with a fleet that cannot lose.
const winRun=page=>page.evaluate(()=>{
 run.wave=9;run.spins=1;run.branches={0:0,1:0,2:0,3:0,4:0};
 run.fleet=[2,0,0,1,1,0].map(type=>({type,rank:7}));run.escorts=Array.from({length:stalkers(run)},(_,slot)=>({type:0,rank:1,slot}));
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
 await page.reload();await enter(page);await page.getByRole('button',{name:'Skip tutorial'}).click();await picker.waitFor();
 await page.locator('#swap').click();
 for(let i=0;i<rules.length;i++){
  await page.locator('[data-challenge="'+i+'"]').click();
  assert.deepEqual(await state(),rules[i]);
  assert.ok(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1));
 }
 // Back to the captains means an ordinary run with the last captain.
 await page.locator('#swap').click();
 assert.deepEqual((await state()).slice(0,3),[null,1,1]);
 // Escape leaves the challenges the way it came and starts none.
 await page.locator('#swap').click();await key('Escape');assert.deepEqual((await state()).slice(0,3),[null,1,1]);assert.ok(await page.evaluate(()=>panel.open));
 await page.locator('#swap').click();await named('Start').click();
 assert.deepEqual(await state(),rules[0]);
 // A row without a pair adds no ship.
 const before=await page.evaluate(()=>run.fleet.length);
 await key('Space');await page.waitForFunction(()=>phase==='pick');
 await page.evaluate(()=>{row=[0,1,2,3];preferred=0;update()});
 await named('Skip').click();
 assert.deepEqual(await page.evaluate(()=>[run.fleet.length,phase,news]),[before,'ready','No pair']);
 await key('Space');await page.waitForFunction(()=>phase==='pick');
 await page.evaluate(()=>{row=[3,3,1,2];preferred=0;update()});await named('Take').click();
 assert.deepEqual(await page.evaluate(()=>[run.fleet.length,news.split('   /   ')[0]]),[before+2,'+2 Engineers']);
 await page.reload();await enter(page);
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
async function menuCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 const press=key=>page.keyboard.press(key),item=name=>page.locator('#title nav').getByRole('button',{name});
 const at=()=>page.evaluate(()=>[home.open,document.activeElement?.firstChild?.data]);
 await page.addInitScript(()=>{
  window.closed_=0;window.close=()=>{window.closed_++};
  window.pad=null;Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});
 });
 const tap=async id=>{
  for(const on of [true,false]){
   await page.evaluate(([id,on])=>{window.pad={mapping:'standard',axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:on&&i===id}))}},[id,on]);
   await page.waitForTimeout(80);
  }
 };
 await page.goto(url);await page.locator('#title[open]').waitFor();
 assert.deepEqual(await page.locator('#title nav button').evaluateAll(list=>list.map(el=>el.firstChild.data)),['Tutorial','Play','Settings','Quit']);
 // Arrows move through the list, and no key closes the menu or reaches the game behind it.
 assert.deepEqual(await at(),[true,'Tutorial']);
 await press('ArrowDown');assert.deepEqual(await at(),[true,'Play']);
 await press('ArrowDown');assert.deepEqual(await at(),[true,'Settings']);
 for(const key of ['Escape','p','t','e','m','s','l'])await press(key);
 assert.deepEqual(await at(),[true,'Settings']);assert.ok(await page.evaluate(()=>!panel.open&&!menu.open&&!schooled));
 // Browsers close a dialog on the second Escape in a row, so the menu must take both.
 for(let i=0;i<3;i++)await press('Escape');
 assert.deepEqual(await at(),[true,'Settings']);
 // The pad visits every item in order, B stays in the menu and leaves the settings.
 await tap(12);assert.deepEqual(await at(),[true,'Play']);await tap(12);assert.deepEqual(await at(),[true,'Tutorial']);
 for(const name of ['Play','Settings','Quit']){await tap(13);assert.deepEqual(await at(),[true,name])}
 await tap(12);await tap(1);assert.deepEqual(await at(),[true,'Settings']);
 await tap(0);assert.ok(await page.evaluate(()=>mixer.open));await tap(1);assert.ok(await page.evaluate(()=>!mixer.open&&home.open));
 await page.evaluate(()=>{window.pad=null});
 // The picture behind the list moves.
 const shot=()=>page.evaluate(()=>titleScene.canvas.toDataURL()),still=await shot();await page.waitForTimeout(400);assert.notEqual(await shot(),still);
 // Less motion holds the picture and survives a reload.
 await press('Enter');await page.locator('#mixer[open]').waitFor();
 await page.locator('#motion').click();assert.ok(await page.evaluate(()=>reduced&&JUMP===0));
 await press('Escape');assert.deepEqual(await at(),[true,'Settings']);
 await page.waitForTimeout(200);const held=await shot();await page.waitForTimeout(300);assert.equal(await shot(),held);
 await page.reload();await page.locator('#title[open]').waitFor();assert.ok(await page.evaluate(()=>reduced));
 // Play starts the first run, and the menu keeps it.
 await item('Play').click();assert.deepEqual(await page.evaluate(()=>[home.open,run.lesson,phase]),[false,1,'ready']);
 for(const lesson of [2,3]){await press('Space');assert.equal(await page.evaluate(()=>run.lesson),lesson)}
 await press('Space');await page.waitForFunction(()=>phase==='pick');
 const kept=()=>page.evaluate(()=>JSON.stringify([run,row,phase])),before=await kept();
 await press('p');await page.locator('#leave').click();
 assert.match(await item('Play').innerText(),/Tutorial/i);await press('Enter');
 assert.equal(await kept(),before);assert.equal(await page.evaluate(()=>home.open),false);
 await page.reload();await enter(page);assert.equal(await kept(),before);
 // A menu that something else closes comes back, because the saved run is not loaded yet.
 await page.reload();await page.locator('#title[open]').waitFor();await page.evaluate(()=>home.close());
 await page.waitForFunction(()=>home.open);await enter(page);assert.equal(await kept(),before);
 // Tutorial asks before it replaces a run. Leaving the item takes the question back.
 await press('p');await page.locator('#leave').click();await press('ArrowUp');await press('Enter');
 assert.deepEqual(await at(),[true,'Discard run?']);await press('ArrowDown');await press('ArrowUp');assert.deepEqual(await at(),[true,'Tutorial']);
 await page.evaluate(()=>finishLessons());await press('Enter');await press('Enter');
 assert.deepEqual(await page.evaluate(()=>[home.open,phase,run.draws,run.lesson]),[false,'ready',0,1]);
 // A finished run goes back to the menu, and Play starts the next one.
 await page.evaluate(()=>{delete run.lesson;started=true;run.wave=9;run.hull=1;phase='end';b=battle(run);b.done=true;update()});
 await press('p');assert.deepEqual(await at(),[true,'Play']);assert.equal(await item('Play').innerText(),'PLAY');
 await press('Enter');assert.deepEqual(await page.evaluate(()=>[home.open,phase,run.wave]),[false,'ready',1]);
 // Quit closes the window. A tab that stays open says so and leads back.
 await press('p');await page.locator('#leave').click();await item('Quit').click();
 await page.getByText('You can close this tab.').waitFor();
 await press('ArrowUp');assert.equal((await at())[1],'Main menu');assert.equal(await page.evaluate(()=>closed_),1);
 for(let i=0;i<3;i++)await press('Escape');
 assert.deepEqual(await at(),[true,'Main menu']);
 await press('Enter');assert.deepEqual(await at(),[true,'Quit']);
 // The page never scrolls.
 for(const [width,height] of [[1366,768],[1920,1080],[1280,720],[800,450]]){
  await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),width+' scrolls');
 }
 // After the tutorial the menu holds no run. The tutorial counts as done as soon as its last battle ends.
 await page.evaluate(()=>{schooled=false;localStorage.removeItem(guideKey);enterGame();firstRun();started=true;run.wave=3;run.spins=0;run.fleet=[0,2,1,3].map(type=>({type,rank:5}));run.branches={0:0,1:0,2:0,3:0,4:0};deploy();while(!b.done)tick(run,b)});
 await page.waitForFunction(()=>phase==='end');assert.ok(await page.evaluate(()=>schooled));
 await page.locator('dialog[open] #home').click();await page.locator('#title[open]').waitFor();
 assert.equal(await item('Play').innerText(),'PLAY');
 // A practice link has no menu to return to.
 await page.goto(url+'?seed=2');await press('p');await page.locator('#pause[open]').waitFor();
 assert.ok(await page.evaluate(()=>!home.open&&document.querySelector('#pause #leave').hidden));
 assert.deepEqual(errors,[]);
}
async function captainCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 const key=k=>page.keyboard.press(k);
 const picker=page.locator('#captains'),state=()=>page.evaluate(()=>[run.captain,run.danger,run.fleet.map(s=>s.type).join('')]);
 const fits=()=>page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1);
 await page.goto(url);await enter(page);await page.getByRole('button',{name:'Skip tutorial'}).click();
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
 await key('Space');await page.waitForFunction(()=>phase==='pick');
 assert.ok(!await page.evaluate(()=>fresh()));
 await page.reload();await enter(page);
 assert.deepEqual((await state()).slice(0,2),[1,1]);
 await key('p');await key('Tab');await key('Tab');await key('Enter');
 await page.getByRole('button',{name:'Discard run?'}).click();
 await picker.waitFor();assert.deepEqual(await state(),[1,1,'003']);
 // The unlock link opens everything and leaves saved progress alone.
 const saved=()=>page.evaluate(()=>localStorage.getItem('flare-tug.captains')),before=await saved();
 await page.goto(url+'?unlock=all');await enter(page);await picker.waitFor();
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
 await page.goto(url);await enter(page);await page.getByRole('button',{name:'Skip tutorial'}).click();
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
  await page.reload();await enter(page);await page.locator('.scene').waitFor();
  assert.equal(await offer(),before);
  await page.locator('dialog[open] .option:enabled').first().click();
  if(await page.evaluate(()=>!!docked))await leaveShop(page);
  const kept=await page.evaluate(()=>JSON.stringify(run));
  assert.ok(await page.evaluate(()=>run.wave===6&&phase==='ready'&&news.length>0));
  await page.reload();await enter(page);
  assert.equal(await page.evaluate(()=>JSON.stringify(run)),kept);
 }
 assert.deepEqual(errors,[]);
}
async function designCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 await page.goto(url);await enter(page);await page.getByRole('button',{name:'Skip tutorial'}).click();
 for(const [name,id] of [['Warden',7],['Snare',8],['Prospector',9],['No new ship',null]]){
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
  if(await page.evaluate(()=>!!docked))await leaveShop(page);
  // The new ship fights, and the run survives a reload.
  if(id)await page.evaluate(id=>{run.fleet.push({type:id,rank:2});run.branches[id]=0;ready();update()},id);
  const kept=await page.evaluate(()=>JSON.stringify(run));
  await page.reload();await enter(page);
  assert.equal(await page.evaluate(()=>JSON.stringify(run)),kept);
  await page.evaluate(()=>deploy());await page.waitForTimeout(400);
  assert.ok(await page.evaluate(()=>b.tick>0));
 }
 // The forecast of a boss order must match what happens in the battle.
 const wrong=await page.evaluate(()=>{
  const wrong=[],live=run;let swaps=0;
  for(const wave of [3,6])for(let seed=1;seed<40;seed++)for(const fleet of [[0,0,0,7],[0,0,0,3],[2,0,0,7],[7,0,2,3],[0,1],[3,7,0],[7],[4,4,3,3],[0,0,0,1],[0,0,1,1,0,0,7],[7,0,0,1],[0,3,4,1],[2,7,0,1],[0,3,0,4],[0,0,1,1,0,0,7,7],[3,3,3,3,3,7],[2,3,7,0,3,3]]){
   const r=Object.assign(start(seed),{wave,perks:seed%2?[]:[11],routes:[seed%3,seed%3],hull:12,branches:{7:seed%2}});
   r.fleet=fleet.map((type,i)=>({type,rank:1+(seed+i)%2}));
   run=r;let f=battle(r),[safe,hint]=orderInfo(f.order,r.fleet,f.pod);
   // Following the hint has to stop the jam.
   const cure=/ to place \d$/.test(hint)&&jamCure();
   if(cure){swapShips(r,cure.from,cure.to);f=battle(r);safe=true;swaps++}
   while(!f.order.result&&!f.done){for(const e of f.enemies)if(e.boss)e.hp=e.max;tick(r,f)}
   if(safe===!!(f.rammed||f.jammed))wrong.push([wave,seed,fleet.join(),safe,f.order.result].join(' '));
  }
  run=live;
  return swaps>20?wrong:['only '+swaps+' swaps'];
 });
 assert.deepEqual(wrong,[]);
 // A specialist's forecast must match the battle too, and a ready fleet must lose nothing to it.
 const missed=await page.evaluate(()=>{
  const missed=[],seen={},live=run;
  for(const wave of [5,7,8])for(let seed=1;seed<60;seed++)for(const fleet of [[2,0,1,4,3,0],[4,0,0,4],[2,2,1,1,0,3],[7,0,2,2,4,1],[0,1],[3,3,7,3,3,3]]){
   const id=specialistAt({seed,wave}),r=Object.assign(start(seed),{wave,perks:seed%2?[]:[11],credits:seed%4*3,routes:[seed%3,(seed+1)%3],hull:12,branches:{0:1,1:0,2:0,3:0,4:0,7:seed%2}});
   r.fleet=fleet.map((type,i)=>({type,rank:1+(seed+i)%2}));run=r;
   const f=battle(r),t=threatInfo(afterPod(r,r.fleet,f.pod)),credits=r.credits,slot=t.slots[0],{damage,take}=threat(r,afterPod(r,r.fleet,f.pod));
   for(const e of f.enemies)e.hp=e.max=1e6;
   while(f.tick<109)tick(r,f);
   const before=f.units.map(s=>s.armor);tick(r,f);
   const lost=before.map((n,i)=>n-f.units[i].armor),key=t.id+(t.safe?' ready':' open');
   seen[key]=(seen[key]||0)+1;
   if(id===3&&credits-r.credits!==take)missed.push('took '+[seed,wave,credits-r.credits,take]);
   if(id===2&&lost.some((n,i)=>n!==(i===slot?Math.min(before[i],damage):0)))missed.push('hit '+[seed,wave,fleet,lost,slot,damage]);
   if(id===2&&slot>=0&&(f.units[slot].armor>0)!==t.safe)missed.push('fell '+[seed,wave,fleet]);
  }
  run=live;
  return Object.keys(seen).length===7?missed:[JSON.stringify(seen)];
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
 assert.equal(await red(),'Pick');
 // The picture shows the merge before the choice is made and changes nothing.
 const before=await fleet();await press();
 assert.equal(await red(),'Take');
 assert.deepEqual(await page.evaluate(()=>[offer.count,offer.merges.map(title)]),[2,['Interceptor']]);
 assert.equal(await fleet(),before);
 await press();
 assert.ok(await page.evaluate(()=>!!joining()&&!panel.open));
 await page.clock.runFor(2500);
 assert.equal(await page.evaluate(()=>panel.ariaLabel),'PICK 1 UPGRADE   /   ALL YOUR INTERCEPTORS');
 assert.ok(await page.evaluate(()=>panel.scrollHeight<=panel.clientHeight+1&&panel.scrollWidth<=panel.clientWidth+1));
 await page.locator('dialog[open] .option').first().click();await page.clock.runFor(50);
 // The choice does not start the battle, so the last spin is still there.
 assert.deepEqual(await page.evaluate(()=>[phase,run.spins,run.branches[0]]),['ready',1,0]);
 assert.equal(await red(),'Spin');await press();await page.clock.runFor(1200);await press();await press();await page.clock.runFor(6000);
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
 await page.goto(url);await enter(page);await page.getByRole('button',{name:'Skip tutorial'}).click();
 await page.evaluate(()=>{started=true;run.fleet=[{type:2,rank:2},{type:0,rank:1}];update()});
 const asked=()=>page.waitForFunction(()=>panel.open&&panel.ariaLabel.includes('DREADNOUGHTS'));
 await asked();const spins=await page.evaluate(()=>run.spins);
 await page.reload();await enter(page);await asked();
 await page.locator('dialog[open] .option').first().click();
 assert.deepEqual(await page.evaluate(()=>[phase,run.spins,run.branches[2]]),['ready',spins,0]);
 // The first step of a run is a spin. Later an early fight survives a reload.
 await page.evaluate(()=>{started=false;b=null;assign(start(5));ready()});
 await page.keyboard.press('l');assert.deepEqual(await page.evaluate(()=>[phase,run.spins,radar.disabled]),['ready',2,true]);
 await page.evaluate(()=>{run.draws=1;update()});
 await page.keyboard.press('l');assert.equal(await page.evaluate(()=>phase),'battle');
 await page.reload();await enter(page);assert.equal(await page.evaluate(()=>run.seed),5);
 // The pick survives the respin and a reload.
 await page.evaluate(()=>{b=null;assign(start(5));run.perks=[3];ready();spin()});await page.waitForFunction(()=>phase==='pick');
 // A reel that stays keeps its equipment name.
 assert.deepEqual(await page.evaluate(()=>{row=[0,1,2,3];preferred=0;signs={0:5,2:5};spin(true);return signs}),{0:5});
 await page.reload();await enter(page);
 assert.deepEqual(await page.evaluate(()=>[action.ariaLabel,preferred]),['Take',0]);
 await page.evaluate(()=>{assign(start(5));ready()});
 // A full fleet sends a bonus carrier to the reserve, and the screen says so before and after.
 await page.evaluate(()=>{assign(start(5));run.wave=2;run.fleet=[0,2,1,3,7,8].map(type=>({type,rank:1}));ready();row=[3,3,3,0];preferred=0;phase='pick';update()});
 assert.deepEqual(await page.evaluate(()=>[offer.benched,reserve.disabled]),['2 ships',true]);
 await page.evaluate(()=>{run.branches[3]=0});await page.keyboard.press('Space');
 assert.deepEqual(await page.evaluate(()=>[run.fleet.slice(6).map(title),reserve.disabled,/2 ships in reserve/.test(news)]),[['Engineer','Carrier'],false,true]);
 await page.getByRole('button',{name:'Reserve',exact:true}).click();
 await page.locator('.reserves').getByText('Carrier').waitFor();await page.keyboard.press('Escape');
 // Two quick presses after a merge still ask for the upgrade.
 assert.ok(await page.evaluate(()=>{run.fleet=[{type:1,rank:2}];run.spins=2;update();advance();advance();return panel.open&&run.spins===2}));
 await page.locator('dialog[open] .option').first().click();await page.evaluate(()=>{assign(start(5));ready()});
 // A combine can be undone until the next change. The shop marks what was bought and says why a row is closed.
 await page.evaluate(()=>{assign(start(5));ready();run.fleet=[{type:1,rank:1},{type:0,rank:1}];manage()});
 await page.locator('[data-slot="0"]').click();await page.locator('[data-slot="1"]').click();await page.locator('#combine').click();
 assert.equal(await page.evaluate(()=>run.fleet.length),1);await page.locator('#undo').click();
 assert.deepEqual(await page.evaluate(()=>run.fleet),[{type:1,rank:1},{type:0,rank:1}]);
 assert.equal(await page.locator('#undo').count(),0);await page.keyboard.press('Escape');
 await page.evaluate(()=>{assign(start(5));ready();run.credits=30;run.hull=12;update();openShop()});
 const lastRow=page.locator('.option').last(),bought=await lastRow.evaluate(el=>el.firstChild.data);
 await lastRow.click();
 assert.deepEqual(await lastRow.evaluate(el=>[el.firstChild.data,el.disabled,el.lastChild.textContent]),[bought,true,'✓ Bought']);
 assert.equal(await page.locator('.option').nth(2).evaluate(el=>el.lastChild.textContent),'Your hull is full');
 await page.keyboard.press('Escape');await page.evaluate(()=>{assign(start(5));ready()});
 // The tow prototype stays off without its link.
 assert.ok(await page.evaluate(()=>{run.spins=1;run.draws=1;row=[0,2,0,1];preferred=0;phase='pick';update();return tows.every(el=>el.disabled&&el.hidden)}));
 await page.evaluate(()=>{assign(start(5));ready()});
 // The reward after an enemy card has the shape of every other choice.
 assert.equal(await page.evaluate(()=>{brief(['rammer']);panel.close();choose('TEST',[['One','Text',0]],()=>{phase='ready';update()});const name=panel.className;panel.querySelector('.option').click();return name}),'');
 // A reload in the shop between two waves opens it again. After it the next wave starts.
 await page.evaluate(()=>{assign(start(5));started=true;run.wave=2;run.credits=9;run.branches={0:0,1:0,2:0,3:0,4:0};nextWave(run);dock('Note')});
 await page.reload();await enter(page);await page.waitForFunction(()=>docked?.note==='Note'&&panel.open&&!panel.querySelector('[data-close]').disabled);
 await page.locator('[data-close]').click();await page.waitForFunction(()=>!docked);
 await page.reload();await enter(page);assert.deepEqual(await page.evaluate(()=>[docked,panel.open,run.wave]),[null,false,3]);
 await page.evaluate(()=>{assign(start(5));ready()});
 // The pause menu opens the captains.
 await page.keyboard.press('p');await page.locator('#captain').click();
 assert.ok(await page.evaluate(()=>!!document.querySelector('#captains')&&panel.open));await page.keyboard.press('Escape');
 // Two spare ships trade places or become one, and the dialog keeps its size.
 await page.evaluate(()=>{assign(start(5));run.fleet=[0,2,1,3,4,7,2].map(type=>({type,rank:1}));ready()});
 await page.keyboard.press('m');const tall=()=>page.evaluate(()=>panel.offsetHeight),size=await tall(),slot=i=>page.locator('[data-slot="'+i+'"]');
 assert.ok(await page.locator('#combine').isDisabled()&&await page.locator('#swap').isDisabled());
 await slot(6).click();assert.equal(await tall(),size);await slot(0).click();assert.equal(await tall(),size);
 await page.locator('#swap').click();assert.deepEqual(await page.evaluate(()=>[run.fleet[0].type,run.fleet[6].type,run.fleet.length]),[2,0,7]);
 // The order of the two presses does not matter: the weaker ship is always the one that goes.
 for(const pair of [[6,0],[0,6]]){
  await page.evaluate(()=>{run.fleet=[0,2,1,3,4,7,2].map((type,i)=>({type,rank:i?1:2}));run.branches[0]=0;update()});
  await page.keyboard.press('Escape');await page.keyboard.press('m');
  for(const i of pair)await slot(i).click();
  assert.match(await page.locator('#roster footer>small').innerText(),/^You lose Frigate 7\. Interceptor 1 gets \+\d+% damage/);
  await page.locator('#combine').click();assert.equal(await tall()<=size,true);
  assert.deepEqual(await page.evaluate(()=>[run.fleet.length,run.fleet[0].type,run.fleet[0].xp>0]),[6,0,true]);
 }
 await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);
}
// The enemies introduce themselves once, before the first spin of a wave. The radar repeats them on request.
async function enemyCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 const fits=()=>page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1);
 const names=()=>page.locator('.intel section b').allInnerTexts();
 await page.goto(url);await enter(page,true);await page.getByRole('button',{name:'Skip tutorial'}).click();
 await page.evaluate(()=>{started=true;run.wave=2;run.branches={0:0,1:0,2:0,3:0,4:0};ready()});
 await page.getByText('NEW IN THIS WAVE').waitFor();assert.deepEqual(await names(),['Boarding pod']);assert.ok(await fits());
 await page.waitForFunction(()=>!panel.querySelector('[data-close]').disabled);await page.keyboard.press('Escape');
 await page.evaluate(()=>{run.wave=5;run.routes=[0,null];ready()});await page.getByText('NEW IN THIS WAVE').waitFor();
 assert.ok(!(await names()).includes('Boarding pod'));
 // A reload does not bring it back.
 await page.reload();await enter(page,true);await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>panel.open),false);
 await page.getByRole('button',{name:'Enemies of this wave'}).click();
 assert.ok((await names()).includes('Boarding pod')&&await fits());
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>panel.open),false);
 // The fullest wave still fits, and every entry has its texts.
 await page.evaluate(()=>{brief(Object.keys(dossier).filter(id=>id!=='raider').slice(0,4))});assert.ok(await fits());await page.keyboard.press('Escape');
 const missing=await page.evaluate(()=>{
  const live=run,bad=new Set();let most=0;
  for(let seed=1;seed<80;seed++)for(let wave=1;wave<10;wave++)for(const route of [0,1,2]){run=Object.assign(start(seed),{wave,routes:[route,route]});const ids=intel();most=Math.max(most,ids.length);for(const id of ids)if(!dossier[id])bad.add(id)}
  run=live;return [...bad,most>4?'too many: '+most:''].filter(Boolean);
 });
 assert.deepEqual(missing,[]);assert.deepEqual(errors,[]);
}
// Plays the tutorial by its marked controls. At every step all other controls must refuse, change nothing and shake.
async function lessonCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 await page.addInitScript(()=>{window.pad=null;Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]})});
 await page.goto(url);await enter(page);
 const state=()=>page.evaluate(()=>JSON.stringify([run,row,phase,preferred,panel.open,roster,!!docked,menu.open,!!leaving]));
 const refused=()=>page.evaluate(()=>refusedAt!==NEVER);
 const tap=id=>page.evaluate(id=>{
  for(const on of [true,false]){window.pad={mapping:'standard',axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:on&&i===id}))};readPad()}
  window.pad=null;
 },id);
 const steps=[],wrong=[];
 // The step is ready for a move when nothing is under way and its controls are awake.
 const settled=()=>page.waitForFunction(()=>graduated()&&panel.open||guideStep()?.free||phase!=='battle'&&!joining()&&!arriving()&&!(phase==='ready'&&!panel.open&&upgradable())&&!(phase==='report'&&resultShown()<1)&&lessonLock()&&aimsOf(lessonLock()).some(el=>!el.disabled));
 for(let n=0;n<60;n++){
  await settled();
  // The second shop is free, so the course goes on behind it.
  if(await page.evaluate(()=>!!docked&&!!guideStep()?.free)){await leaveShop(page);continue}
  // A press in a dialog must reach the marked button and never SKIP.
  if(await page.evaluate(()=>panel.open&&!graduated()))await page.waitForFunction(()=>document.activeElement.matches('.target'));
  const step=await page.evaluate(()=>graduated()||guideStep().free?null:{words:guideStep().words,dialog:panel.open,letters:(()=>{
   const aims=aimsOf(lessonLock()),has=el=>aims.includes(el),any=aims.length&&!panel.open;
   return [any&&'Space',has(action)&&phase==='ready'&&!run.spins&&'l',has(again)&&'r',has(guard)&&'g',has(manifest)&&'m',aims.some(el=>el.matches('[data-close]'))&&'Escape',...picks.map((el,i)=>has(el)&&String(i+1)),picks.some(has)&&'ArrowRight',picks.some(has)&&'ArrowLeft'].filter(Boolean);
  })(),pads:(()=>{
   const aims=aimsOf(lessonLock()),has=el=>aims.includes(el);
   return [has(again)&&2,has(guard)&&3,aims.some(el=>el.matches('[data-close]'))&&1].filter(id=>id!==false);
  })()});
  if(!step)break;
  steps.push(step.words);
  const before=await state();
  const attempt=async(name,move)=>{
   await page.evaluate(()=>{refusedAt=NEVER});await move();
   if(!await refused())wrong.push(name+' gives no sign at: '+step.words);
   if(await state()!==before){wrong.push(name+' works at: '+step.words);return false}
   return true;
  };
  const keys=step.dialog?['Escape']:['1','2','3','4','r','g','l','m','s','Space','ArrowLeft','ArrowRight'];
  for(const key of keys)if(!step.letters.includes(key)&&!await attempt('Key '+key,()=>page.keyboard.press(key)))break;
  for(const id of step.dialog?[1]:[2,3])if(!step.pads.includes(id)&&!await attempt('Pad '+id,()=>tap(id)))break;
  const spots=await page.evaluate(()=>{
   const aims=[...aimsOf(lessonLock()),...lessonLock().also||[]];
   const others=panel.open?[...panel.querySelectorAll('button')].filter(el=>el.id!=='skip'&&!el.hidden):[action,radar,manifest,shop,scan,guard,again,...picks];
   return others.filter(el=>!aims.includes(el)).map(el=>{const saved=el.hidden;el.hidden=false;const {x,y,width,height}=el.getBoundingClientRect();el.hidden=saved;return [el.ariaLabel||el.textContent,x+width/2,y+height/2]});
  });
  for(const [name,x,y] of spots)if(!await attempt('Click on '+name,()=>page.mouse.click(x,y)))break;
  assert.equal(await state(),before);
  if(step.dialog)assert.ok(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1),step.words);
  // A reload in the middle of the course keeps the run and leads on.
  if([5,14,21].includes(n)&&await page.evaluate(()=>!panel.open)){
   const kept=await state();await page.reload();await enter(page);await settled();assert.equal(await state(),kept);
  }
  // The right move, by a different device each time
  const [x,y]=await page.evaluate(()=>{const el=aimsOf(lessonLock()).find(el=>!el.disabled);el.focus();const {x,y,width,height}=el.getBoundingClientRect();return [x+width/2,y+height/2]});
  if(n%3===0)await page.mouse.click(x,y);
  else if(n%3===1)await page.keyboard.press(step.dialog?'Enter':'Space');
  else await tap(0);
  assert.notEqual(await state(),before,'The marked move does nothing at: '+step.words);
 }
 assert.deepEqual(wrong,[]);
 assert.ok(steps.length>=24,steps.join('\n'));
 // The rest of wave 3 is the player's own. The win ends the course.
 for(let n=0;n<40&&!await page.evaluate(()=>graduated()&&panel.open);n++){
  await page.evaluate(()=>{speed=2});
  await page.waitForFunction(()=>graduated()&&panel.open||phase==='ready'||phase==='pick'||panel.open);
  if(await page.evaluate(()=>panel.open&&!graduated()))await page.locator('dialog[open] .option:enabled').first().click();
  else if(!await page.evaluate(()=>graduated()))await page.keyboard.press('Space');
  await page.waitForTimeout(60);
 }
 await page.getByText('TUTORIAL DONE').waitFor();
 // Neither R nor Space starts another run before the course is closed.
 assert.ok(await page.evaluate(()=>{panel.close();const last=run;aux();endedAt=NEVER;advance();return run===last&&radar.disabled}));
 await page.getByText('TUTORIAL DONE').waitFor();
 assert.ok(await page.evaluate(()=>schooled&&run.hull>0&&career.open.join()==='1,0,0,0'));
 await page.locator('dialog[open] #play').click();
 assert.deepEqual(await page.evaluate(()=>[run.lesson,run.wave,phase,tutor.disabled,panel.open]),[undefined,1,'ready',true,false]);
 // T does nothing outside the tutorial. The menu starts it again, and SKIP works inside a dialog too.
 await page.keyboard.press('t');assert.equal(await page.evaluate(()=>run.lesson),undefined);
 await page.evaluate(()=>{firstRun();run.lesson=3;run.fleet.push({type:0,rank:2});update()});
 await page.waitForFunction(()=>panel.open);await page.keyboard.press('t');
 assert.deepEqual(await page.evaluate(()=>[run.lesson,panel.open]),[undefined,false]);
 await page.keyboard.press('p');assert.equal(await page.evaluate(()=>menu.querySelector('#learn').hidden),true);
 assert.deepEqual(errors,[]);
}
// The whole tutorial with one button. Space or the A button must reach the marked move at every step.
async function buttonCheck(browser){
 for(const device of ['Space','Enter','pad']){
  const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',err=>errors.push(String(err)));
  page.setDefaultTimeout(15000);
  await page.addInitScript(()=>{window.pad=null;Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]})});
  await page.goto(url);await enter(page);
  if(device==='pad')await page.evaluate(()=>{for(const on of [true,false]){window.pad={mapping:'standard',axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:on&&i===6}))};readPad()}});
  const state=()=>page.evaluate(()=>JSON.stringify([run,row,phase,preferred,panel.open,roster,!!docked,!!leaving]));
  let last='';
  for(let n=0;n<90;n++){
   await page.waitForFunction(()=>graduated()&&panel.open||!joining()&&!arriving()&&(panel.open?!!panel.querySelector('button:enabled:not(#skip)'):!upgradable()&&['ready','pick','report'].includes(phase)&&(lessonLock()?aimsOf(lessonLock()):[action]).some(el=>!el.disabled)&&!(phase==='report'&&resultShown()<1))).catch(async()=>assert.fail(device+' waits after: '+last+' '+await page.evaluate(()=>[phase,panel.open&&panel.ariaLabel,action.disabled,upgradable()?.type,guideStep()?.words].join())));
   if(await page.evaluate(()=>graduated()))break;
   const before=await state();last=await page.evaluate(()=>guideStep()?.words||phase);
   // Enter presses the focused control, so it only serves the dialogs.
   if(device==='pad')await page.evaluate(()=>{for(const on of [false,true,false]){window.pad={mapping:'standard',axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:on&&i===0}))};readPad()}});
   else await page.keyboard.press(device==='Enter'&&await page.evaluate(()=>panel.open)?'Enter':'Space');
   await page.waitForTimeout(40);
   assert.notEqual(await state(),before,device+' does nothing at: '+last);
  }
  assert.ok(await page.evaluate(()=>graduated()&&run.hull>0),device+' stops at: '+last);
  assert.deepEqual(errors,[]);await page.close();
 }
}
async function towCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(30000);
 await page.goto(url+'?seed=2&tow=1');await page.evaluate(()=>{ready();spin()});await page.waitForFunction(()=>phase==='pick');
 await page.evaluate(()=>{row=[0,2,0,1];preferred=0;run.branches={0:0,1:0,2:0,3:0,4:0};update()});
 const offered=()=>page.evaluate(()=>tows.filter(el=>!el.disabled).map(el=>el.ariaLabel));
 assert.deepEqual(await offered(),['Tow Frigate 2','Tow Bomber 4']);
 await page.getByRole('button',{name:'Tow Bomber 4'}).click();
 assert.deepEqual(await page.evaluate(()=>[towed,action.ariaLabel,again.disabled]),[3,'Take',true]);
 assert.deepEqual(await offered(),['Tow Bomber 4']);
 // Taking the towed ship ends the tow and returns the respin.
 await page.getByRole('button',{name:'Pick Bomber 4'}).click();
 assert.deepEqual(await page.evaluate(()=>[towed,again.disabled]),[null,false]);
 await page.getByRole('button',{name:'Pick Fighter 1'}).click();await page.getByRole('button',{name:'Tow Bomber 4'}).click();
 await page.getByRole('button',{name:'Take',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>[run.tow,phase]),[1,'ready']);
 await page.evaluate(()=>advance());await page.waitForFunction(()=>phase==='pick');
 assert.deepEqual(await page.evaluate(()=>[row[0],signs[0],run.tow]),[1,'tow',null]);
 // Without another spin there is nothing to tow to.
 await page.evaluate(()=>{run.spins=0;row=[0,2,0,1];preferred=0;update()});
 assert.deepEqual(await offered(),[]);assert.deepEqual(errors,[]);
}
async function effectCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 await page.clock.install();
 await page.goto(url);await enter(page);await page.getByRole('button',{name:'Skip tutorial'}).click();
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
   row=[0,0,0,2];preferred=0;phase='pick';update();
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
  row=[0,0,0,2];preferred=0;phase='pick';update();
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
 let sent=0,shops=0;
 for(let n=0;n<140;n++){
  const [p,wave,name]=await page.evaluate(()=>[phase,run.wave,document.activeElement.ariaLabel]);
  if(p==='end')break;
  if(p==='battle'||p==='spin'){for(let i=0;i<100&&await page.evaluate(()=>['battle','spin'].includes(phase));i++)await page.clock.fastForward(145);await page.clock.runFor(50);continue}
  if(p==='choice')await page.clock.runFor(400);
  // The shop of each round closes on its own button. A dialog that opened by itself wakes up after a moment.
  if(await page.evaluate(()=>!!docked)){
   await page.clock.runFor(400);
   if(input==='pad')await tap(1);
   else if(input==='keyboard')await page.keyboard.press('Escape');
   else{const box=await page.getByRole('button',{name:'Next wave'}).boundingBox();await page.mouse.click(box.x+box.width/2,box.y+box.height/2)}
   await page.clock.runFor(50);assert.ok(await page.evaluate(()=>!docked));shops++;continue;
  }
  if(input==='pad'&&p==='ready'&&!['Spin','Fight','Confirm escort'].includes(name)){console.log(p,wave,name);break}
  if(p==='ready'&&await page.evaluate(()=>canSend()&&!guard.disabled)){
   if(input==='pad')await tap(3);
   else if(input==='keyboard')await page.keyboard.press('g');
   else{
    const box=await page.getByRole('button',{name:/^(Send|Confirm) escort$/}).boundingBox();
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
   }
   await page.clock.runFor(50);
   if(await page.evaluate(()=>!!leaving))continue;
   assert.ok(await page.evaluate(()=>run.escorts.length>0));sent++;continue;
  }
  if(input==='pad')await tap(0);
  else if(input==='keyboard')await page.keyboard.press(p==='choice'?'Enter':'Space');
  else{
   const target=p==='choice'?page.locator('dialog[open] .option:enabled').first():page.getByRole('button',{name:await page.evaluate(()=>action.ariaLabel),exact:true});
   const box=await target.boundingBox();
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  }
  await page.clock.runFor(50);
 }
 await page.clock.runFor(4000);
 assert.equal(await page.evaluate(()=>b.shots.length+b.tracers.length+b.mines.length+b.fx.length),0);
 console.log(await page.locator('output').textContent(),errors);

 assert.deepEqual(errors,[]);assert.ok(sent>=2&&shops>=4,sent+' escorts, '+shops+' shops');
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
     ['main menu, settings and quit',menuCheck],
     ['captains, danger levels and unlocks',captainCheck],
     ['challenges, results and retries',challengeCheck],
     ['events, costs and reloads',eventCheck],
     ['designs, reels and reloads',designCheck],
     ['introduction, result and skips',effectCheck],
     ['first round, merge and upgrade',roundCheck],
     ['upgrade choice, reload and menu',promotionCheck],
     ['tutorial, wrong moves and skip',lessonCheck],
     ['tutorial with one button',buttonCheck],
     ['enemy cards',enemyCheck],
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
   await Promise.all(Array.from({length:+process.env.WORKERS||3},next));
 }
 if(!checked)throw Error('No browser or part matches '+process.argv.slice(2).join(' '));
})().catch(err=>{console.error(err);process.exitCode=1});
