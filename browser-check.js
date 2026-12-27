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
(async()=>{
 for(const engine of ['chromium','firefox','webkit']){
   const browser=await pw[engine].launch({executablePath:process.env[engine.toUpperCase()+'_BIN']});
   try{
     await check(browser);
     console.log('PASS',engine,'offline save, demo isolation, keyboard and dialogs');
     await campaign(browser,{chromium:'pad',firefox:'keyboard',webkit:'pointer'}[engine]);
   }finally{await browser.close()}
 }
})().catch(err=>{console.error(err);process.exitCode=1});
