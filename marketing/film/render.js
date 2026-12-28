// Renders the film frame by frame from the built game.
//   node marketing/film/render.js dry            timeline and sound events only
//   node marketing/film/render.js stills 3 9.5   single frames as JPEG
//   node marketing/film/render.js video          all frames, in parallel, to an H.264 file without sound
// Needs Playwright on NODE_PATH, FFmpeg and a Chromium path in CHROMIUM_BIN. Output goes to FILM_OUT.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const pw=require('playwright');
const root=path.join(__dirname,'..','..'),outDir=process.env.FILM_OUT||path.join(root,'dist','film');
const files={
  '/film.html':[path.join(__dirname,'film.html'),'text/html'],
  '/film.js':[path.join(__dirname,'film.js'),'text/javascript'],
  '/logo.png':[path.join(__dirname,'logo.png'),'image/png'],
  '/game':[path.join(root,'dist','Flare Tug.html'),'text/html']
};
const story=require('./story')();
async function open(){
  const browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_BIN});
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  page.on('pageerror',e=>console.error('page',e.message));
  await page.addInitScript({path:path.join(__dirname,'hooks.js')});
  await page.route('**/*',route=>{
    const file=files[new URL(route.request().url()).pathname];
    if(!file)return route.fulfill({status:404,body:''});
    route.fulfill({contentType:file[1],body:fs.readFileSync(file[0])});
  });
  await page.goto('http://film.test/film.html');
  await page.evaluate(s=>window.prepare(s),story);
  return {browser,page};
}
const advance=(page,count,draw)=>page.evaluate(([n,d])=>window.advance(n,d),[count,draw]);
async function dry(){
  const {browser,page}=await open();
  let state;
  do state=await advance(page,600,false);while(!state.finished);
  await browser.close();
  // A fast launch can cut a pilot line after one syllable. Leave those out.
  const sounds=state.sounds.filter(s=>s.bus!=='voice'||s.end===undefined||s.end-s.at>.5);
  fs.writeFileSync(path.join(outDir,'timeline.json'),JSON.stringify({frames:state.frame,marks:state.marks,battles:state.battles,sounds}));
  return state;
}
// The tape for the rewind must be drawn from its first frame, so no part may start inside it.
async function part(from,to,tapeFrom,tapeTo,frameDone){
  const {browser,page}=await open();
  const warm=from>tapeFrom&&from<tapeTo?tapeFrom-5:from-2;
  if(warm>0)await advance(page,warm,false);
  if(from-Math.max(0,warm)>0)await advance(page,from-Math.max(0,warm),true);
  for(let f=from;f<to;f++){
    await advance(page,1,true);
    await frameDone(f,await page.screenshot({type:'jpeg',quality:96}));
  }
  await browser.close();
}
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const [mode,...args]=process.argv.slice(2);
  const line=mode==='dry'?await dry():JSON.parse(fs.readFileSync(path.join(outDir,'timeline.json')));
  const total=line.frames||line.frame,at=name=>Math.round(line.marks.find(m=>m[0]===name)[1]*60);
  if(mode==='dry'){
    console.log('length',(total/60).toFixed(1)+'s',line.marks.map(([n,t])=>n+' '+t).join(', '));
    return;
  }
  const tape=[at('tape')-3,at('break')];
  if(mode==='stills'){
    const times=args.map(Number).sort((a,b)=>a-b),lanes=Array.from({length:Math.min(Number(process.env.WORKERS||5),times.length)},()=>[]);
    times.forEach((t,i)=>lanes[Math.floor(i*lanes.length/times.length)].push(t));
    await Promise.all(lanes.map(async lane=>{
      const {browser,page}=await open();let done=0;
      for(const t of lane){
        const f=Math.min(total-2,Math.round(t*60)),near=f>tape[0]&&f<tape[1]?tape[0]:f-2;
        if(near>done){await advance(page,near-done,false);done=near}
        await advance(page,f-done,true);done=f;
        await page.screenshot({path:path.join(outDir,'still-'+t.toFixed(2).padStart(6,'0')+'.jpg'),type:'jpeg',quality:92});
      }
      await browser.close();
    }));
    return;
  }
  const workers=Number(process.env.WORKERS||6),parts=[];
  for(let i=0;i<workers;i++)parts.push([Math.floor(total*i/workers),Math.floor(total*(i+1)/workers)]);
  await Promise.all(parts.map(async([from,to],i)=>{
    const enc=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','60','-c:v','mjpeg','-i','-',
      '-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-vf','scale=in_range=pc:out_range=tv','-color_range','tv',path.join(outDir,'part'+i+'.mp4')],{stdio:['pipe','inherit','inherit']});
    await part(from,to,...tape,(f,jpg)=>new Promise(r=>enc.stdin.write(jpg)?r():enc.stdin.once('drain',r)));
    enc.stdin.end();await new Promise(r=>enc.on('close',r));
    console.log('part',i,'done');
  }));
  fs.writeFileSync(path.join(outDir,'parts.txt'),parts.map((_,i)=>`file 'part${i}.mp4'`).join('\n'));
  spawn('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',path.join(outDir,'parts.txt'),'-c','copy',path.join(outDir,'picture.mp4')],{stdio:'inherit'});
})().catch(e=>{console.error(e);process.exit(1)});
