// Prints the pitch deck to PDF. Shots are frames of the finished film.
//   node marketing/deck/build.js film.mp4 cover.png out.pdf [folder for page previews]
// Needs Playwright on NODE_PATH, FFmpeg and a Chromium path in CHROMIUM_BIN.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const [film,cover,out,previews]=process.argv.slice(2).map(p=>path.resolve(p));
const marks=Object.fromEntries(JSON.parse(fs.readFileSync(path.join(path.dirname(film),'timeline.json'))).marks);
// Seconds after a scene mark in the film
const shots={roll:['jackpot',.7],lost:['lost',-.2],won:['block1',.1],swap:['blackout',5.2],design:['design',2.2],event:['event',2.4],challenges:['title',-.5]};
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-y','-v','error',...args]);
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'flare-deck-'));
  fs.copyFileSync(path.join(__dirname,'deck.html'),path.join(dir,'deck.html'));
  ffmpeg('-i',cover,'-vf','scale=1920:-2','-q:v','2',path.join(dir,'cover.jpg'));
  for(const [name,[mark,after]] of Object.entries(shots))
    ffmpeg('-ss',String(marks[mark]+after),'-i',film,'-frames:v','1','-vf','crop=1920:954:0:0','-q:v','2',path.join(dir,name+'.jpg'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  await page.goto('file://'+path.join(dir,'deck.html'));
  const over=await page.evaluate(()=>[...document.querySelectorAll('section')]
    .map((s,i)=>[i+1,s.scrollHeight,s.scrollWidth]).filter(([,h,w])=>h>1080||w>1920));
  if(over.length)console.log('Too tall or too wide:',over);
  await page.pdf({path:out,width:'1920px',height:'1080px',printBackground:true});
  if(previews){
    fs.mkdirSync(previews,{recursive:true});
    const sections=await page.$$('section');
    for(let i=0;i<sections.length;i++)
      await sections[i].screenshot({path:path.join(previews,'page-'+(i+1)+'.jpg'),type:'jpeg',quality:88});
  }
  await browser.close();
  console.log(out,Math.round(fs.statSync(out).size/1024)+' KB');
})().catch(e=>{console.error(e);process.exitCode=1});
