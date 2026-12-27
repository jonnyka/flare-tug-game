// Optional release checks. Install Playwright separately from the game build.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const pw=require('playwright');
const url=pathToFileURL(path.join(__dirname,'dist','Flare Tug.html')).href;
async function check(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(10000);
 const key=k=>page.keyboard.press(k);


 await page.goto(url);
 await page.getByRole('button',{name:'Skip tutorial'}).click();
 await key('m');assert.ok(await page.locator('dialog[open]').count());
 assert.ok(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1));
 await key('Escape');await key('s');await page.locator('dialog[open]').waitFor();await key('Escape');
 assert.equal(await page.locator('dialog[open]').count(),0);
 await key('Space');await page.getByRole('button',{name:'Recruit',exact:true}).waitFor();await key('1');
 const snapshot=()=>page.evaluate(()=>JSON.stringify([run,row,!!held[0]]));
 const before=await snapshot();await page.reload();await page.getByRole('button',{name:'Resume run'}).click();assert.equal(await snapshot(),before);
 await page.goto(url+'?seed=2');await key('Space');await page.getByRole('button',{name:'Recruit',exact:true}).waitFor();
 await key('ArrowRight');assert.equal(await page.evaluate(()=>selection().type),1);
 await key('ArrowLeft');assert.equal(await page.evaluate(()=>selection().type),3);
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
async function captainCheck(browser){
 const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(10000);
 const key=k=>page.keyboard.press(k);
 const picker=page.locator('#captains'),state=()=>page.evaluate(()=>[run.captain,run.danger,run.fleet.map(s=>s.type).join('')]);
 const fits=()=>page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1);
 await page.goto(url);await page.getByRole('button',{name:'Skip tutorial'}).click();
 // A new player sees one open captain.
 await key('c');await picker.waitFor();
 assert.equal(await page.locator('[data-captain]:enabled').count(),1);
 assert.equal(await page.locator('[data-danger]:enabled').count(),1);
 assert.ok(await fits());
 await key('Escape');assert.equal(await page.locator('dialog[open]').count(),0);
 await winRun(page);await page.waitForFunction(()=>phase==='end');
 assert.equal(await page.evaluate(()=>unlocked),'Squadron leader, and danger 2 for Tug captain');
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
 await key('Space');await page.getByRole('button',{name:'Recruit',exact:true}).waitFor();
 assert.ok(await page.getByRole('button',{name:'Captain',exact:true}).isHidden());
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
 assert.ok(await page.evaluate(()=>captainButton.hidden&&run.captain===0&&run.danger===1));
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
  if(p==='report'){
   await page.clock.runFor(1500);
   assert.equal(await page.evaluate(()=>b.shots.length+b.tracers.length+b.mines.length+b.fx.length),0);
  }
  if(input==='pad'&&p==='ready'&&name!=='Spin'&&name!=='Launch'){console.log(p,wave,name);break}
  if(p==='pick'&&await page.evaluate(()=>stalkers(run)>0&&canTurn()&&!turn)){
   if(input==='pad')await tap(3);
   else if(input==='keyboard')await page.keyboard.press('g');
   else{
    const box=await page.getByRole('button',{name:'Turn back',exact:true}).boundingBox();
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
   }
   await page.clock.runFor(50);
   assert.ok(await page.evaluate(()=>turn));turned++;
  }
  if(input==='pad')await tap(0);
  else if(input==='keyboard')await page.keyboard.press(p==='choice'?'Enter':'Space');
  else{
   const target=p==='choice'?page.locator('dialog[open] .option').first():page.getByRole('button',{name:p==='pick'?'Recruit':p==='report'?'Next':await page.evaluate(()=>action.ariaLabel),exact:true});
   const box=await target.boundingBox();
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  }
  await page.clock.runFor(50);
 }
 console.log(await page.locator('output').textContent(),errors);

 assert.deepEqual(errors,[]);assert.equal(turned,2);
 assert.ok(await page.evaluate(()=>phase==='end'&&run.wave===9&&run.hull>0&&!run.routes.includes(null)));
 if(input==='pad')await tap(2);
 else await page.keyboard.press('r');
 assert.ok(await page.evaluate(()=>run.wave===1&&phase==='ready'));
 console.log('PASS',input,'nine waves, victory and retry');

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
 for(const engine of engines.filter(name=>!process.argv[2]||name===process.argv[2])){
   const browser=await pw[engine].launch({executablePath:process.env[engine.toUpperCase()+'_BIN']});
   silence(browser);
   try{
     await check(browser);
     console.log('PASS',engine,'offline save, demo isolation, keyboard and dialogs');
     await captainCheck(browser);
     console.log('PASS',engine,'captains, danger levels and unlocks');
     await campaign(browser,{chromium:'pad',firefox:'keyboard',webkit:'pointer'}[engine]);
   }finally{await browser.close()}
 }
})().catch(err=>{console.error(err);process.exitCode=1});
