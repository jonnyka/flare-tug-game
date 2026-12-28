// One run on one seed. Every scene change happens behind the spinning reels.
const FPS=60,$=id=>document.getElementById(id);
const ink={paper:'#fff0cd',amber:'#ffbf45',mint:'#62ffad',danger:'#ff5566',ice:'#5feaff',dim:'#4b4680',space:'#09072c'};
let frame=0,live=true,story=null;
const marks=[],sounds=[],battles=[],tweens=[],waiters=[];
const now=()=>frame/FPS;
const mark=name=>marks.push([name,+now().toFixed(3)]);

// Timing
const smooth=t=>t*t*(3-2*t),out=t=>1-(1-t)**3,settleIn=t=>smooth(t**.7);
function tween(target,to,sec,ease=smooth){
  const from={};
  for(const k of Object.keys(to)){
    from[k]=target[k];
    for(const t of tweens)if(t.target===target)delete t.to[k];
  }
  tweens.push({target,from,to,start:frame,length:Math.max(1,Math.round(sec*FPS)),ease});
  return wait(sec);
}
function wait(sec){return new Promise(done=>waiters.push({at:frame+Math.max(1,Math.round(sec*FPS)),done}))}
async function until(test,limit=20){
  for(let i=0;i<limit*FPS;i++){if(test())return;await wait(1/FPS)}
  throw Error('Film stalled: '+test);
}

// Games
class Game{
  constructor(id){this.box=$(id);this.frame=this.box.querySelector('iframe');this.rate=1;this.alpha=1;this.panel=1;this.on=false;this.sent=0;this.pending=[];this.last={}}
  async load(query='seed='+story.seed){
    this.frame.src='/game?'+query;
    await new Promise(done=>this.frame.onload=done);
    this.win=this.frame.contentWindow;
    for(let i=0;i<200&&!this.win.film.queue.length;i++)await new Promise(r=>setTimeout(r,20));
    this.win.eval("canvas.width=3344;canvas.height=1882;c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=false;canvas.style.imageRendering='auto';document.body.style.placeItems='start';document.body.style.height='941px'");
    this.names=this.win.eval('Object.keys(audioClips)');
    // A played run has no tutorial or drill buttons.
    this.win.eval('guidePaint=()=>{}');
    // The battle summary shows only when the whole screen is in frame.
    this.win.eval('film.recap=recap;recap=()=>{c.globalAlpha=film.fade??1;film.recap();c.globalAlpha=1}');
    this.veil=this.win.document.head.appendChild(this.win.document.createElement('style'));
    this.win.eval("document.querySelector('main').click()");
  }
  eval(code){return this.win.eval(code)}
  // Load a state that the rules produced. The previous reel row stays on the drums.
  set(run,row,phase='ready'){
    this.win.film.next=JSON.stringify({run,row});
    this.eval(`{const s=JSON.parse(film.next);panel.close();b=null;run=s.run;row=s.row;held=[];phase='${phase}';news='';turn=false;preferred=null;speed=1;used=left()===0;sound.reset();still();launchAt=endedAt=NEVER;struck=blocked=null;update()}`);
  }
  // Launch with the fleet as arranged for this wave.
  launch(run,speed=2){
    this.win.film.next=JSON.stringify(run);
    this.eval(`run=JSON.parse(film.next);news='';speed=${speed};deploy()`);
  }
  click(name){this.eval(name+'.click()')}
  get phase(){return this.eval('phase')}
  get hull(){return this.eval('run?run.hull:12')}
  get tick(){return this.eval('b?b.tick:0')}
  step(){
    if(!this.win)return;
    const f=this.win.film;
    if(this.on||this.warm){
      f.time+=1000/FPS*this.rate;
      const due=f.queue.splice(0);
      for(const fn of due)fn(f.time);
    }
    for(;this.sent<f.sounds.length;this.sent++){
      const s=f.sounds[this.sent];
      if(s.stop){if(s.stop.film)s.stop.film.end=now();continue}
      if(!this.on||s.bus==='music')continue;
      this.pending.push({s,due:f.time+s.delay*1000});
    }
    // Sounds keep game time, so they stay in step when a scene runs fast.
    this.pending=this.pending.filter(({s,due})=>{
      if(due>f.time+.01)return true;
      const log={...s,at:now()-(f.time-due)/1000/this.rate};
      if(s.clip!==undefined){
        log.clip=this.names[s.clip];
        if(this.rate>1.5&&['gun','blast'].includes(log.clip)){
          if(log.at-(this.last[log.clip]??-1)<.1)return false;
          this.last[log.clip]=log.at;
        }
      }
      s.film=log;sounds.push(log);
      return false;
    });
  }
}
// C holds the captain and challenge lists.
const A=new Game('A'),B=new Game('B'),C=new Game('C'),games=[A,B,C];
let hero=A,spare=B;
function show(game){
  for(const g of games){g.on=g===game;g.box.classList.toggle('on',g.on)}
  game.box.classList.remove('top');game.alpha=1;game.step();
  hero=game;spare=game===A?B:A;
}

// Dissolve to another game. The old one keeps running underneath, without sound.
async function blend(game,sec){
  const old=hero;
  game.alpha=0;game.on=true;old.on=false;old.warm=true;
  game.box.classList.add('on','top');game.step();
  hero=game;spare=old;
  await tween(game,{alpha:1},sec);
  old.warm=false;show(game);
}

// Camera. x and y are the centre in game pixels.
const cam={x:836,y:418,s:1920/1672};
const WIDE={x:836,y:418,s:1920/1672},CUT={x:898,y:712,s:2.06},REELS={x:950,y:603,s:1.42},SKY={x:1180,y:270,s:2.32};
// Both hold the left edge of the field while the camera travels.
const tugView={x:-400,y:237,s:2.03};
// The tug, its escorts and the stalker count under it
const guardView={x:-400,y:268,s:1.788};
// The notes on the next wave
const FORECAST={x:1167,y:245,s:1.9};
const move=(to,sec,ease)=>tween(cam,{...to},sec,ease);
// Close shots hide the cockpit's message line, which the frame would cut.
const close=(to,sec)=>{tween(grade,{line:1},.2);move(to,sec)};
const wide=sec=>{move(WIDE,sec);wait(sec*.8).then(()=>tween(grade,{line:0},.2))};
const clamp=v=>Math.min(1,Math.max(0,v));
function view(){
  const s=cam.s,w=960/s,h=480/s;
  const x=Math.min(1672-w,Math.max(w,cam.x)),y=Math.min(941-h,Math.max(h,cam.y));
  return {s,left:x-w,top:y-h,bottom:y+h};
}
function place(el){
  const {s,left,top}=view();
  el.style.transform=`translate(${-left*s}px,${-top*s}px) scale(${s})`;
}

// Caption and wave track
const cap={text:'',alpha:0,turn:0};
const hush=()=>{cap.turn++;tween(cap,{alpha:0},.15)};
async function say(text){
  // Longer lines would run into the hull bar.
  if(hull.alpha===1&&text.replace(/<.*?>/g,'').length>45)throw Error('Caption too long: '+text);
  const turn=++cap.turn;
  if(cap.alpha>0)await tween(cap,{alpha:0},.12);
  if(turn===cap.turn){cap.text=text;tween(cap,{alpha:1},.18)}
}
const track={wave:1,glow:0};
const trackX=n=>240+(n-1)*180;
function drawTrack(){
  const c=$('track').getContext('2d');
  c.clearRect(0,0,1920,120);
  c.fillStyle='#1d1a4a';c.fillRect(0,0,1920,4);
  const x=trackX(track.wave);
  c.fillStyle=ink.mint;c.fillRect(0,0,x,4);
  for(let n=1;n<=9;n++){
    const boss=n%3===0,size=boss?22:14,past=n<=track.wave+.01;
    c.fillStyle=past?ink.mint:ink.dim;
    c.fillRect(trackX(n)-size/2,2-size/2+8,size,size);
    c.fillStyle=ink.space;if(boss)c.fillRect(trackX(n)-5,5,10,10);
    if(boss&&past){c.fillStyle=ink.amber;c.fillRect(trackX(n)-5,5,10,10)}
  }
  c.globalAlpha=hull.alpha;c.fillStyle=ink.amber;c.font='bold 34px monospace';c.textAlign='left';
  c.fillText('WAVE '+Math.min(9,Math.floor(track.wave+.5)),60,82);
  c.globalAlpha=1;
  const tug=story.tug;
  if(tug){c.imageSmoothingEnabled=false;c.drawImage(tug,Math.round(x-tug.width*2),0,tug.width*4,tug.height*4)}
}
const progress=(wave,sec=.8)=>tween(track,{wave},sec);

// The convoy's hull stays in the band, because close-ups leave the cockpit's own bar out of frame.
const hull={shown:null,was:0,hit:-999,alpha:1};
function drawHull(){
  const c=$('track').getContext('2d'),value=playing?playing[rewind.index].hull:hero.hull;
  if(hull.shown!==null&&value<hull.shown&&!playing){hull.was=hull.shown;hull.hit=frame}
  // Repairs come after the battle, one bar at a time.
  if(hull.shown!==null&&value>hull.shown&&!playing&&hero.phase!=='ready'){
    hull.wait=(hull.wait||0)+1;
    if(hull.wait>FPS&&hull.wait%8===0)hull.shown++;
  }else{hull.shown=value;hull.wait=0}
  const age=(frame-hull.hit)/FPS,flash=age<.9&&Math.floor(age*8)%2===0;
  c.globalAlpha=hull.alpha;
  const heart=[54,127,127,127,62,28,8];
  c.fillStyle=value>4?ink.mint:ink.danger;
  heart.forEach((bits,y)=>{for(let x=0;x<7;x++)if(bits&(64>>x))c.fillRect(1516+x*4,55+y*4,4,4)});
  for(let i=0;i<12;i++){
    c.fillStyle=i<hull.shown?(value>4?ink.mint:ink.danger):flash&&i<hull.was?ink.paper:'#26225a';
    c.fillRect(1562+i*25,55,19,28);
  }
  c.globalAlpha=1;
}

// Full-frame colour. Only the loss and the rewind use it.
const grade={red:0,lines:0,black:0,line:0,mark:0};
function drawGrade(){
  const c=$('grade').getContext('2d');c.clearRect(0,0,1920,960);
  const {s,left,top,bottom}=view();
  // The battlefield darkens when the frame cuts through it to show the reels.
  const focus=clamp((top-60)/140)*clamp((bottom-840)/60),edge=(476-top)*s;
  if(focus>0&&edge>0){
    const g=c.createLinearGradient(0,0,0,edge);
    g.addColorStop(0,`rgba(9,7,44,${focus})`);g.addColorStop(.55,`rgba(9,7,44,${.94*focus})`);g.addColorStop(1,`rgba(9,7,44,${.55*focus})`);
    c.fillStyle=g;c.fillRect(0,0,1920,edge);
  }
  // The cockpit's message line is empty while one wave replaces another or the frame cuts through it.
  if(grade.line>0){
    c.fillStyle=`rgba(9,7,44,${grade.line})`;c.fillRect(0,edge,1920,59*s);
    // The preview shot starts in the middle of the fleet label
    if(left>600)c.fillRect(0,0,(700-left)*s,62*s);
  }
  if(grade.red>0){c.fillStyle=`rgba(120,8,36,${grade.red})`;c.fillRect(0,0,1920,960)}
  if(grade.lines>0){
    c.fillStyle=`rgba(98,255,173,${.1*grade.lines})`;
    for(let y=(frame*37)%24-24;y<960;y+=24)c.fillRect(0,y,1920,7);
    c.fillStyle=`rgba(255,240,205,${.32*grade.lines})`;
    for(let i=0;i<4;i++)c.fillRect(0,(frame*61+i*263)%960,1920,5);
  }
  if(grade.mark>0){
    // Two pixel arrows for the rewind
    for(const [dx,dy,color] of [[8,8,'9,7,44'],[0,0,'255,240,205']]){
      c.fillStyle=`rgba(${color},${grade.mark})`;
      for(const x of [820,960])for(let i=0;i<8;i++)c.fillRect(x+i*16+dx,400-i*12+dy,16,24+i*24);
    }
  }
  if(grade.black>0){c.fillStyle=`rgba(9,7,44,${grade.black})`;c.fillRect(0,0,1920,960)}
}

// Rewind tape. The lost battle is recorded as it plays and then shown backwards.
const tape=[];let taping=false,playing=null;
function recordTape(){
  if(!taping||frame%5)return;
  const shot=document.createElement('canvas');shot.width=1115;shot.height=627;
  const c=shot.getContext('2d');c.imageSmoothingEnabled=true;
  if(live)c.drawImage(hero.win.document.querySelector('canvas'),0,0,1115,627);
  tape.push({shot,hull:hero.hull});
}

// Title
const recapFade={v:1};
const title={alpha:0,rise:40,line:0,logo:null};
function drawTitle(){
  const c=$('title').getContext('2d');c.clearRect(0,0,1920,1080);
  if(title.alpha<=0)return;
  c.globalAlpha=title.alpha;
  const logo=title.logo,w=1020,h=w*logo.height/logo.width;
  c.imageSmoothingEnabled=true;c.drawImage(logo,960-w/2,170+title.rise,w,h);
  c.globalAlpha=title.line;c.textAlign='center';c.fillStyle=ink.paper;c.font='bold 46px monospace';
  c.fillText('Would you break the jackpot?',960,820);
  c.globalAlpha=1;
}

// Pressing a control in shot
async function press(name){
  hero.eval(`${name}.style.background='#ffdf8a55'`);
  hero.click(name);await wait(.12);
  hero.eval(`${name}.style.background=''`);
}
const settle=()=>until(()=>hero.phase==='pick');
// The reels gather speed. The game starts them at full speed, which reads as a cut on film.
function spinUp(rate=1){hero.rate=.08;tween(hero,{rate},.32)}
async function roll(plan,{fast=1,pull=null,sec=.7,quiet=false}={}){
  hero.click('action');spinUp(fast);
  if(!plan.hold){
    if(pull){await wait(.25);move(pull,sec)}
    await settle();
  }else{
    await settle();hero.rate=1;await wait(.12);
    for(const i of [0,1,2,3])if(plan.hold[i]){await press(`locks[${i}]`);await wait(.04)}
    hero.click('radar');spinUp(fast);
    if(pull){await wait(.25);move(pull,sec)}
    await settle();
  }
  hero.rate=1;
}
// Every new wave starts here. The camera closes on the resting reels, the next wave takes their place
// with the same four ships showing, and the reels spin.
async function cut(wave,run,news=''){
  hush();tween(grade,{line:1},.2);move(CUT,.66,settleIn);await wait(.46);
  spare.set(run,rowNow);spare.rate=1;spare.eval(`news='${news}'`);
  progress(wave,.9);
  await blend(spare,.16);
  tween(grade,{line:0},.3);
}
async function reelCut(wave,n,options={}){
  const shot=story.shots[wave-1];
  await cut(wave,shot.rolls[n].before);
  await roll(shot.rolls[n],{pull:WIDE,...options});
  rowNow=shot.rolls[n].row;
}
let rowNow=[0,1,2,4];
async function fight(run,{speed=2,rate=1,to=null,after=1}={}){
  hero.launch(run,speed);
  tween(hero,{rate},.25);
  await until(()=>hero.phase!=='battle'||(to!==null&&hero.tick>=to));
  hero.rate=1;
  // The deciding moment plays at normal speed.
  if(to!==null)hero.eval('speed='+after);
}
const during=test=>until(()=>test()||hero.phase!=='battle');
// Launch plan of a wave, shown before the start
async function ready(run,news=' '){
  spare.set(run,rowNow);spare.rate=1;spare.eval(`news='${news}'`);
  await blend(spare,.2);
}
// The game's own boss introduction, in full
async function introduce(text){
  hero.eval('jumpAt=NEVER;introAt=clock;alarmed=false');say(text);
  await until(()=>!hero.eval('introducing()'));await wait(.25);
}
// The battle ends, its last explosion plays out and the result slides in.
async function finish(rate=1,rest=.5){
  tween(hero,{rate},.3);await until(()=>hero.phase!=='battle');
  tween(hero,{rate:1},.2);await wait(.35);hush();await until(()=>hero.eval('resultShown()')>=1);await wait(rest);
}
// Open the next dialog, read it, then mark one option.
async function decide(option,intro,choice,{read=1.1,rest=1.5}={}){
  hero.panel=0;hero.click('action');say(intro);
  await tween(hero,{panel:1},.3);await wait(read);
  const button=`panel.querySelectorAll('.option')[${option}]`;
  hero.eval(`${button}.focus()`);say(choice);await wait(rest);
  hero.eval(`${button}.style.background='#6a5a2c'`);await wait(.15);
  await tween(hero,{panel:0},.25);
}
// A wave that passes quickly
async function skim(wave,text){
  const shot=story.shots[wave-1],last=shot.rolls.length-1;
  await reelCut(wave,last,{fast:2.2,sec:.5});
  await press('action');await wait(.1);say(text);
  await fight(shot.launch,{rate:shot.result.ticks<150?1.6:2.4});await finish(1,.35);
}

async function direct(){
  const W=Object.fromEntries(story.shots.map(s=>[s.wave,s]));

  // Wave 1. One tug, then the first jackpot. The whole cockpit is in frame again within six seconds.
  const first=W[1].rolls[0];
  A.set(first.before,rowNow);show(A);
  Object.assign(cam,{x:240,y:245,s:4});
  mark('open');say('One tug. Nine waves.');
  await wait(.8);tween(grade,{line:1},.15);move(REELS,.8);await wait(.7);tween(grade,{line:0},.2);
  mark('spin');await press('action');spinUp(1.7);await settle();hero.rate=1;
  say('Hold the pair. Spin for a third.');await wait(.15);
  for(const i of [0,1,2,3])if(first.hold[i]){await press(`locks[${i}]`);await wait(.12)}
  await wait(.38);
  hero.click('radar');spinUp(1.5);await settle();hero.rate=1;
  mark('jackpot');say('<b>Jackpot.</b> Three alike bring a carrier.');await wait(1);
  move(WIDE,.6);await press('action');await wait(1.5);
  await roll(W[1].rolls[1],{fast:1.8});rowNow=W[1].rolls[1].row;
  await press('action');say('Three carriers merge into a stronger ship.');await wait(2.3);
  mark('fight');say('Then your fleet fights.');
  await fight(W[1].launch,{speed:1});await finish();
  mark('design');
  await decide(W[1].design,'Add one design to the reels.','A Warden weakens every enemy shot.');

  await skim(2,'The fleet grows every wave.');
  mark('equipment');
  await decide(W[2].perk,'Pick equipment after every second wave.','Drone hits now drop mines.',{read:.9,rest:1.2});

  // Wave 3, first boss
  const ram=W[3].rolls.at(-1);
  await cut(3,ram.before,' ');move(WIDE,.7);await wait(.3);
  mark('ram');await introduce('Every third wave brings a boss.');
  await roll(ram,{fast:1.8});rowNow=ram.row;await wait(.2);
  await press('action');await wait(.35);await ready(W[3].launch);await wait(.1);
  hush();await fight(W[3].launch,{to:70});
  await during(()=>hero.eval('!!b.order.result'));
  say('An armored lead ship stops its ram.');await wait(.6);
  await finish(1.3,.2);

  // Fork
  mark('fork');
  await decide(W[3].route,'Choose the route ahead.','Relay Belt adds a spin every wave.',{read:.9});

  // Wave 4. A stalker, and the escort that stops it.
  const guarded=W[4].rolls.at(-1);
  await cut(4,guarded.before,' ');move(WIDE,.8);
  mark('stalkers');hero.eval(`sound.speak('stalker')`);
  await wait(.5);say('A stalker. Your guns cannot hit it.');await wait(2.2);
  await roll(guarded);rowNow=guarded.row;
  say('Turn one ship back to stop it.');await wait(.6);
  await press('guard');await wait(1.6);
  await press('action');close(guardView,.7);await wait(1.5);
  wide(.6);await wait(.2);
  say('The escort waits for it.');await fight(W[4].launch,{rate:2,to:215});close(tugView,.8);
  await during(()=>hero.eval('b.prevented')>0);
  mark('block0');say('Blocked.');await wait(.7);wide(.6);await wait(.9);

  // Wave 5. A specialist, and a boarding pod that meets the Warden from wave 1.
  await reelCut(5,W[5].rolls.length-1,{fast:2,sec:.5});
  await press('action');await wait(.4);
  mark('specialist');await ready(W[5].launch);
  tween(grade,{line:1},.3);move(FORECAST,.7);say('A boarding pod targets the mothership.');await wait(1.7);
  say('The Warden will block it.');await wait(1.3);
  tween(grade,{line:0},.3);move(WIDE,.6);await wait(.3);
  say('Specialists join from wave 5.');
  await fight(W[5].launch,{speed:1,to:80});await finish(3,.2);
  mark('event');
  await decide(W[5].deal,'A distress signal. Each deal has a price.','Lend a ship. Gain three spins.',{read:1.6,rest:1.4});

  // Wave 6. The pilot's warning can be acted on.
  const swap=W[6].swap;
  await reelCut(6,W[6].rolls.length-1,{fast:2,sec:.5});
  await press('action');await wait(.4);await ready(swap.before);
  mark('blackout');hero.eval(`sound.speak('jam')`);
  await introduce('“Blackout incoming. Engineer to slot four.”');
  hero.panel=0;hero.click('manifest');tween(hero,{panel:1},.25);await wait(.5);say('A foundry is a stronger engineer.');await wait(.7);
  hero.click(`panel.querySelector('[data-slot="${swap.from}"]')`);await wait(.4);
  hero.click(`panel.querySelector('[data-slot="${swap.to}"]')`);await wait(.4);
  hero.click(`panel.querySelector('#swap')`);await wait(.7);
  await tween(hero,{panel:0},.22);hero.eval('panel.close()');hero.panel=1;await wait(.25);
  hush();await fight(W[6].launch,{rate:1.6,to:100});
  await during(()=>hero.eval('!!b.order.result'));
  say('The engineer blocks the jam.');await wait(.9);hero.eval('speed=2');
  await finish(2.4,.2);

  // Wave 7. Credits left on the table.
  await reelCut(7,W[7].rolls.length-1,{fast:2.2,sec:.5});
  await press('action');await wait(.1);
  await fight(W[7].launch,{to:75});
  say('A Thief steals eight credits.');await wait(1.3);hero.eval('speed=2');
  await finish(3,.2);

  // Wave 8. The hull runs down.
  await reelCut(8,W[8].rolls.length-1,{fast:2.2,sec:.5});
  await press('action');await wait(.1);
  await fight(W[8].launch,{to:90});
  say('A Sniper hits the best rear ship.');await wait(1.4);hero.eval('speed=2');
  tween(hero,{rate:3},.3);await until(()=>hero.tick>=215);
  say('Raiders break through.');await finish(1.8,.4);

  // Wave 9. A jackpot like the opening, with the run at stake.
  const last=W[9].rolls[1];
  mark('final');
  await cut(9,last.before,' ');move(WIDE,.8);await wait(.35);
  await introduce('Last wave. Six hull left.');await wait(.2);
  move(REELS,.7);await wait(.6);
  await press('action');spinUp();await settle();hero.rate=1;await wait(.35);
  say('Hold the pair. Spin for a third.');
  for(const i of [0,1,2,3])if(last.hold[i]){await press(`locks[${i}]`);await wait(.16)}
  await wait(.35);hero.click('radar');spinUp();await settle();hero.rate=1;
  mark('jackpot2');say('<b>Jackpot.</b> Keep it?');await wait(1.7);
  mark('tape');taping=true;
  await press('action');say('Keep all four ships.');await wait(1);
  mark('keep');close(guardView,.8);await wait(.8);
  say('Two stalkers. No escort.');await wait(1.2);
  move(WIDE,.5);
  await fight(W[9].kept,{rate:2.4,to:235,after:1});move(tugView,.7);
  await during(()=>hero.eval('b.damage')>=6);
  await until(()=>hero.phase!=='battle');
  mark('lost');say('Convoy lost.');
  await wait(.8);tween(grade,{red:.4},.35);wide(.6);
  await wait(1.3);
  taping=false;

  // Rewind to the roll
  mark('rewind');say('Same roll. One different choice.');
  rewind.at=0;rewind.index=tape.length-1;
  playing=tape;$('R').querySelector('canvas').style.display='block';$('R').classList.add('on');
  tween(grade,{red:0,lines:1,mark:1},.12);
  tween(rewind,{at:1},2);await wait(1.6);tween(grade,{mark:0},.3);
  // The game redraws under the tape, so the old screen never shows.
  hero.set(last.before,last.row);
  hero.eval(`run.spins=0;phase='pick';held=[${last.hold}];preferred=null;used=true;update()`);
  await wait(.4);
  playing=null;$('R').classList.remove('on');tween(grade,{lines:0},.2);
  await wait(.8);
  mark('break');say('<b>Break the jackpot.</b> Turn one fighter back.');
  await wait(.8);await press('guard');await wait(1.7);
  await press('action');close(guardView,.7);
  say('The bonus carrier joins the escort.');await wait(1.8);
  wide(.7);await wait(.2);
  mark('send');say('Two escorts for two stalkers.');
  await fight(W[9].launch,{rate:1.6,to:190});
  close(tugView,1.1);
  await during(()=>hero.eval('b.prevented')>=3);mark('block1');
  await during(()=>hero.eval('b.prevented')>=6);mark('block2');say('Both stopped.');
  await wait(.6);wide(.7);tween(hero,{rate:2},.3);
  await until(()=>hero.tick>=395);tween(hero,{rate:1},.2);
  await during(()=>hero.eval('b.breaches.Boss')>0);
  mark('rammed');say('The flagship hits. Two hull left.');hero.rate=.45;
  await until(()=>hero.phase!=='battle');hero.rate=1;
  mark('won');say('Nine waves. Convoy clear.');
  await until(()=>hero.eval('resultShown()')>=1);await wait(1.5);

  // The next run
  mark('outro');tween(hull,{alpha:0},.2);
  const end=hero;spare=C;
  say('Four captains. Six challenges.');await blend(C,.35);await wait(1.7);
  C.click(`panel.querySelector('#swap')`);await wait(1.8);

  // Title
  mark('title');say('Music, voice and sound by ElevenLabs   ·   Built with Codex and Claude Code');
  end.eval("news=''");spare=end;recapFade.v=0;
  tween(grade,{black:.3},.7);move(SKY,2.6,out);await blend(end,.5);
  await wait(.2);tween(title,{alpha:1,rise:0},.55,out);await wait(.9);
  await tween(title,{line:1},.4);await wait(2.6);
  hush();tween(title,{alpha:0,line:0},.5);await tween(grade,{black:1},.6);
  mark('end');
}
const rewind={at:0,index:0};

function paint(){
  for(const g of games)if(g.on||g.warm){
    place(g.box);g.box.style.opacity=g.alpha;
    g.eval(`panel.style.opacity=${g.panel}`);
    g.veil.textContent=`dialog::backdrop{opacity:${g.panel}}`;
  }
  if(playing?.length){
    place($('R'));
    rewind.index=Math.min(playing.length-1,Math.floor((1-rewind.at)*(playing.length-1)));
    const c=$('R').querySelector('canvas').getContext('2d'),shot=playing[rewind.index].shot;
    c.drawImage(shot,0,0);
    // Torn bands, as on a tape
    for(let i=0;i<5;i++){
      const y=(frame*13+i*137)%600,h=10+(i*7+frame)%16,dx=Math.round(Math.sin(frame*1.7+i*2.3)*34);
      c.drawImage(shot,0,y,1115,h,dx,y,1115,h);
    }
  }
  $('caption').innerHTML=cap.text;$('caption').style.opacity=cap.alpha;
  drawTrack();drawHull();drawGrade();drawTitle();
}
const turn=()=>new Promise(done=>{const m=new MessageChannel();m.port1.onmessage=done;m.port2.postMessage(0)});
let finished=false,failed=null;
// Canvas calls are skipped while a render worker runs ahead to its own part.
function setLive(on){
  if(on===live)return;
  live=on;
  for(const g of games)g.win.eval(on?
    `for(const k of ['fillRect','drawImage','stroke','fill','fillText'])delete c[k]`:
    `for(const k of ['fillRect','drawImage','stroke','fill','fillText'])c[k]=()=>{}`);
}
async function step(){
  frame++;
  for(let i=tweens.length-1;i>=0;i--){
    const t=tweens[i],k=Math.min(1,(frame-t.start)/t.length);
    for(const key of Object.keys(t.to))t.target[key]=t.from[key]+(t.to[key]-t.from[key])*t.ease(k);
    if(k===1)tweens.splice(i,1);
  }
  for(const g of games)g.win.film.fade=recapFade.v*clamp((1.5-cam.s)/.25);
  for(const g of games)g.step();
  recordTape();
  const fighting=hero.phase==='battle';
  if(fighting!==battles.at(-1)?.[1])battles.push([+now().toFixed(3),fighting]);
  for(let i=waiters.length-1;i>=0;i--)if(waiters[i].at<=frame)waiters.splice(i,1)[0].done();
  await turn();
  if(live)paint();
  if(failed)throw failed;
}
window.prepare=async data=>{
  story=data;
  await A.load();await B.load();await C.load('unlock=all');
  const sprite=A.win.eval('hullTexture(6)');
  story.tug=sprite;
  const logo=new Image();logo.src='/logo.png';await logo.decode();title.logo=logo;
  direct().then(()=>finished=true,e=>failed=e);
  await turn();
};
// Advance to a frame. Returns true at the end of the film.
window.advance=async(count,draw=true)=>{
  setLive(draw);
  for(let i=0;i<count&&!finished;i++)await step();
  return {frame,finished,marks,battles,sounds:finished?sounds:undefined};
};
