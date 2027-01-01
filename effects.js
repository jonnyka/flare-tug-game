// Explosions, boss introductions and transitions. The simulation reads nothing from here.
const INTRO=2900, NEVER=-1e6;
let JUMP=reduced?0:900;
const BLAST=22;
let clock=0,jumpAt=NEVER,introAt=NEVER,launchAt=NEVER,endedAt=NEVER,alarmed=true;
const ease=t=>1-(1-Math.max(0,Math.min(1,t)))**3;
const wave01=t=>t>0&&t<1?Math.sin(Math.PI*t):0;
const grid=n=>Math.round(n/3)*3;
const chance=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const heat=['#ffffff','#fff0cd','#ffdf8a','#ffbf45','#ff8a3d','#ff5566','#8a2f5e','#43265a'];

function still(){jumpAt=introAt=NEVER;alarmed=true}
// The convoy travels to the next wave. A boss introduces itself on arrival.
function arrive(note=''){
  ready();news=note;
  jumpAt=clock;sound.jump();
  if(bossOrder(run)){introAt=clock+JUMP;alarmed=false}
  update();
}
const frozen=()=>panel.open||menu.open||mixer.open||home.open;
function passTime(ms){
  if(!frozen())clock+=ms;
  // A spin or launch ends the introduction.
  if(phase!=='ready')introAt=NEVER;
}
const jumping=()=>(clock-jumpAt)/(JUMP||1);
const surge=()=>reduced?0:Math.max(wave01(jumping()),wave01((clock-launchAt)/420));
const introducing=()=>phase==='ready'&&clock>=introAt&&clock<introAt+INTRO;
const arriving=()=>clock<jumpAt+JUMP||clock<introAt+INTRO;
// The forecast slides in once the convoy has arrived.
function settling(){
  const from=introAt>NEVER?introAt+INTRO:jumpAt+JUMP;
  return reduced?1:ease((clock-from)/260);
}
// The result waits until the last explosion is over.
function resultShown(){
  if(reduced)return 1;
  return ease((clock-endedAt-(b.finale?2400:450))/240);
}
// A dying boss or a warhead slows the battle for a moment.
const pace=()=>!reduced&&b.fx.some(f=>f.size===3&&f.age>BLAST-7&&f.age<BLAST+5||f.reach&&f.age<9)?.4:1;
function shake(now){
  if(reduced||!b)return [0,0];
  let force=0;
  for(const f of b.fx){
    if(f.size===3)force=Math.max(force,f.age<BLAST?2:15*(1-(f.age-BLAST)/18));
    else if(f.reach)force=Math.max(force,7*(1-f.age/9));
    else if(f.size===2&&f.x<700)force=Math.max(force,8*(1-f.age/9));
  }
  return [Math.round(Math.sin(now/15)*force),Math.round(Math.cos(now/11)*force*.6)];
}

// A ragged edge keeps the fire from reading as a plain circle.
function disc(x,y,r,color,ragged=0,step=3){
  for(let j=-grid(r);j<=r;j+=step){
    const w=Math.sqrt(Math.max(0,r*r-j*j))*(1-ragged*chance(j+x));
    box(grid(x-w),grid(y+j),grid(2*w),step,color);
  }
}
function ring(x,y,rx,ry,color,gone=0,dot=3){
  const n=Math.max(10,Math.floor((rx+ry)*.4*3/dot));
  for(let i=0;i<n;i++){
    if(chance(i*3+rx%1)<gone)continue;
    const a=i/n*Math.PI*2;
    box(grid(x+Math.cos(a)*rx),grid(y+Math.sin(a)*ry),dot,dot,color);
  }
}
// White core, coloured halo, one thin ring and sparks that cool as they fly.
function blast(x,y,age,life,r,count,color,seed){
  const t=age/life;
  if(t<0||t>=1)return;
  if(t<.4){c.globalAlpha=(r>100?.15:.28)*(1-t/.4);disc(x,y,r*(.45+t),color,.16,6);c.globalAlpha=1}
  if(t<.3){
    const core=3+Math.min(48,r*.4)*(1-t/.3);
    disc(x,y,core*1.35,heat[4],.55);disc(x,y,core,heat[3],.4);disc(x,y,core*.55,'#ffffff',.2);
  }
  const reach=r*(.3+.95*ease(t));
  ring(x,y,reach,reach*.8,t<.25?p.paper:color,t*1.25);
  for(let i=0;i<count;i++){
    const speed=.35+.85*chance(seed+i*7),own=t/(.5+.5*chance(seed+i*5));
    if(own>=1)continue;
    const a=chance(seed+i*3)*Math.PI*2,far=r*1.7*speed*ease(own),tail=r*.4*speed*(1-own);
    for(let k=0;k<3;k++){
      const d=Math.max(0,far-tail*k/2),dot=k===0&&own<.45&&r>40?6:3;
      box(grid(x+Math.cos(a)*d),grid(y+Math.sin(a)*d*.85),dot,dot,heat[Math.min(7,Math.floor(own*7)+k)]);
    }
  }
}
// The hull breaks into whole-pixel pieces that drift apart.
function shatter(f,age,life,scale,cols,rows,reach){
  const t=age/life;
  if(t<0||t>=1||t>.6&&Math.floor(age)%2)return;
  const sprite=hullTexture(f.body,false,age<3);
  c.save();c.translate(Math.round(f.x),Math.round(f.y));
  if(f.body===5||f.body>9)c.scale(-1,1);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const n=i+j*cols+f.x,x0=Math.floor(sprite.width*i/cols),x1=Math.floor(sprite.width*(i+1)/cols);
    const y0=Math.floor(sprite.height*j/rows),y1=Math.floor(sprite.height*(j+1)/rows);
    const a=Math.atan2(j-(rows-1)/2,i-(cols-1)/2)+(chance(n)-.5)*1.4,d=reach*(.4+chance(n+9))*ease(t);
    c.drawImage(sprite,x0,y0,x1-x0,y1-y0,
      Math.round((x0-sprite.width/2)*scale+Math.cos(a)*d),Math.round((y0-sprite.height/2)*scale+Math.sin(a)*d),
      (x1-x0)*scale,(y1-y0)*scale);
  }
  c.restore();
}
// A beaten boss shakes for a moment before it breaks up.
function dying(f){
  if(f.size!==3||!isBoss(f.body)||f.age>=BLAST)return;
  const jolt=reduced?0:Math.round(Math.sin(f.age*2.4)*3);
  ship(f.body,f.x+jolt,f.y,5,Math.floor(f.age)%6<2);
}
function explosion(f){
  const seed=Math.round(f.x*3+f.y);
  if(f.reach){
    ring(f.x,f.y,f.reach*ease(f.age/9),f.reach*1.1*ease(f.age/9),p.amber,f.age/f.life,6);
    return blast(f.x,f.y,f.age,f.life,f.reach*.8,40,f.color,seed);
  }
  if(f.size===3){
    if(f.age<BLAST){
      for(let k=0;k<6;k++)blast(f.x+(chance(seed+k)-.5)*230,f.y+(chance(seed+k+20)-.5)*130,f.age-k*3.5,12,34,9,p.amber,seed+k*31);
      return;
    }
    const age=f.age-BLAST,life=f.life-BLAST;
    shatter(f,age,life,5,6,4,230);
    blast(f.x,f.y,age,life*.8,150,54,f.color,seed);
    blast(f.x,f.y,age-4,life-4,215,16,p.purple,seed+400);
    return;
  }
  if(f.size===2){
    if(f.body!==undefined)shatter(f,f.age,f.life,f.body>9?5:4,3,2,76);
    return blast(f.x,f.y,f.age,f.life,60,15,f.color,seed);
  }
  blast(f.x,f.y,f.age,f.life,f.size?42:20,f.size?14:7,f.color,seed);
}

// Stars stretch into streaks while the convoy travels. Each star ends where it began.
function heavens(now){
  const t=Math.max(0,Math.min(1,jumping())),rush=reduced?0:wave01(t);
  box(0,60,1672,580,p.space);
  c.globalAlpha=1-Math.min(1,rush*1.25);
  c.drawImage(sky,t<.5?-Math.round(420*(2*t)**2)*(rush?1:0):Math.round(420*(2-2*t)**2)*(rush?1:0),60,1672,580);
  c.globalAlpha=1;
  const travel=reduced?0:1672*(t*t*(3-2*t));
  for(let i=0;i<80;i++){
    const x=1672-((i*127+(reduced?0:now)*.03+travel*(1+i%3))%1672),y=66+i*79%500;
    box(x,y,3,3,p.paper);
    if(rush)box(x+3,y,Math.round(rush*(120+i%3*110)),3,[p.purple,'#4b4680',p.ice][i%3]);
  }
}
function trail(x,y,length=surge()){
  if(!length)return;
  box(x-46-70*length,y-3,70*length,6,p.ice);
  box(x-46-40*length,y,40*length,3,p.paper);
}
function heading(){
  if(clock>=jumpAt+JUMP||b)return;
  const x=1020+Math.round((1-ease(jumping()*3))*900);
  const chosen=run.wave===4||run.wave===7;
  box(x-250,235,500,chosen?156:104,p.space);
  text('WAVE '+run.wave,x,310,76,p.ice);
  if(chosen)text(routes[routeOf(run)][0],x,367,34,p.amber);
}

const threats={
  Rammer:'Charges your tug if ship 1 is down after 4s',
  Jammer:'Stops the guns of ships 4–6 for 5s',
  Fortress:'Its shield halves your damage for 3s'
};
function introduce(now){
  if(!introducing())return;
  if(!alarmed){alarmed=true;sound.alarm()}
  const ms=clock-introAt,view=battle(run),{name}=view.order,boss=lift(view.enemies[0]);
  const [note]=forecastNotes(view),leave=reduced?0:ease((ms-INTRO+380)/380),shown=reduced?1:Math.min(1,ms/220)*(1-leave);
  c.globalAlpha=.94*shown;box(0,62,1672,STEPS-62,p.space);c.globalAlpha=1;
  const span=Math.round(1672*(reduced?1:ease(ms/420))*(1-leave));
  for(const y of [62,STEPS-12]){
    box(0,y,span,12,p.shade);
    for(let x=0;x<span-20;x+=48)box(x,y+3,24,6,p.amber);
  }
  const lunge=name==='Rammer'&&!reduced?wave01((ms-1000)/620)*130:0;
  const zoom=2-leave,far=reduced?0:(1-ease(ms/650))*800;
  const x=1230+far-lunge+(boss.x-1230)*leave,y=MIDDLE+(boss.y-MIDDLE)*leave;
  if(name==='Rammer')for(let i=0;i<16;i++){
    const length=(60+chance(i)*150)*(1+lunge/60)*(1-leave),dy=(i-7.5)*17;
    box(grid(x+300+chance(i+40)*60),grid(y+dy),length,3,i%3?p.amber:p.danger);
  }
  if(name==='Jammer')for(let i=0;i<3;i++){
    const t=reduced?(i+1)/4:((ms/1100+i/3)%1);
    if(!leave)ring(x,y,120+t*330,90+t*200,i%2?p.purple:p.ice,t*.9,6);
  }
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(zoom,zoom);ship(boss.hull,0,0,5);c.restore();
  if(name==='Fortress'){
    const grow=reduced?1:ease((ms-800)/500);
    if(ms>800||reduced){
      ring(x,y,345*grow*zoom/2,236*grow*zoom/2,p.mint,0,6);
      ring(x,y,329*grow*zoom/2,222*grow*zoom/2,p.ice,.6,3);
    }
  }
  if(leave)return;
  const slide=reduced?0:(1-ease((ms-250)/380))*-760,at=470+Math.round(slide);
  text(name.toUpperCase(),at,294,104,p.danger);
  text(threats[name],at,358,27,p.paper);
  text(note.hint,at,406,27,note.safe?p.mint:p.amber);
}
// The Warden's shield ahead of the front row, and the beam from each Snare to the enemy it holds.
function drawDesigns(){
  if(b.units.some(s=>s.armor&&s.type===7)){
    const struck=!b.done&&b.tick-b.volley<12;
    for(let y=126;y<430;y+=9){
      const curve=30-30*((y-277)/152)**2;
      if(!struck&&(y/9+(reduced?0:Math.floor(b.tick/5)))%4<1)continue;
      box(grid(660+curve),grid(rise(y)),struck?9:6,8,struck?p.paper:colors[7]);
    }
  }
  for(const held of b.held)if(held.enemy.hp>0&&held.ship.armor){
    const from=lift(held.ship),enemy=lift(held.enemy);
    const dx=enemy.x-from.x-58,dy=enemy.y-from.y,n=Math.max(2,Math.floor(Math.hypot(dx,dy)/15)),step=reduced?0:b.tick%6/6;
    for(let i=0;i<n;i++){
      const t=(i+1-step)/n;
      box(grid(from.x+58+dx*t),grid(from.y+dy*t),i%3?3:6,3,i%3?colors[8]:p.paper);
    }
    const [wide,tall]=enemy.boss?[150,102]:[56,36];
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const x=enemy.x+sx*wide,y=enemy.y+sy*tall;
      box(grid(sx<0?x:x-12),grid(y),15,3,colors[8]);box(grid(x),grid(sy<0?y:y-9),3,12,colors[8]);
    }
  }
}
// Names each special enemy and shows its power.
function drawSpecialist(enemies){
  const e=enemies.find(e=>e.special!==undefined&&e.hp>0);
  if(!e)return;
  const {safe}=threat(run,b?b.units:battle(run).units,e.special),on=e.special<2&&!safe;
  text(specialists[e.special].toUpperCase()+(b?.stolen&&e.special===3?' · '+b.stolen+' CR':''),e.x-(b?0:12),e.y+60,24,e.special<2&&safe?p.mint:p.amber);
  if(!on)return;
  if(e.special===1)for(const o of enemies)if(o!==e&&o.hp>0&&!o.stalker)drawAura(o,'#ff6fae',true);
  if(e.special===0&&b)for(const s of b.shots)if(s.type===4&&s.age>4&&(s.age+Math.round(s.offset))%7<2){
    const at=lift(s),x=grid(at.x+s.offset*.45),y=grid(at.y);
    box(x-9,y-3,18,6,p.amber);box(x-3,y-9,6,18,p.amber);box(x-3,y-3,6,6,p.paper);
  }
}
