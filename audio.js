// The offline build supplies audioClips. No network or simulation RNG is used.
const sound=(()=>{
  const key='flare-tug.mix.v1';
  const levels={music:65,effects:80,voice:100,muted:false};
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved){
      for(const name of ['music','effects','voice']){
        if(Number.isFinite(saved[name]))levels[name]=Math.max(0,Math.min(100,saved[name]));
      }
      levels.muted=saved.muted===true;
    }
  }catch{}
  const buffers={},bus={},last={};
  let ctx,master,filter,duck,speaker,loading,combat=false,warning=null,away=false;
  function fade(param,value,time=.025){
    param.setTargetAtTime(value,ctx.currentTime,time);
  }
  function apply(){
    if(!ctx)return;
    fade(master.gain,levels.muted||away?0:.85,.008);
    for(const name of Object.keys(bus))fade(bus[name].gain,(levels[name]/100)**2);
    fade(duck.gain,speaker&&levels.voice ? .35 : 1,.07);
  }
  function set(name,value){
    levels[name]=value;apply();
    try{localStorage.setItem(key,JSON.stringify(levels))}catch{}
  }
  function play(name,channel,gain=1,rate=1,delay=0){
    if(!ctx||!buffers[name])return;
    const source=ctx.createBufferSource(),amp=ctx.createGain();
    source.buffer=buffers[name];source.playbackRate.value=rate;
    amp.gain.value=gain;
    source.connect(amp).connect(bus[channel]);
    source.loop=channel==='music';
    source.start(ctx.currentTime+delay);
    return source;
  }
  function unlock(){
    if(!window.AudioContext||document.hidden)return;
    if(away)leave(false);
    if(!ctx){
      try{ctx=new AudioContext()}catch{return}
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-6;limiter.ratio.value=12;limiter.knee.value=4;
      master=ctx.createGain();master.gain.value=0;
      master.connect(limiter).connect(ctx.destination);
      for(const name of ['music','effects','voice'])bus[name]=ctx.createGain();
      filter=ctx.createBiquadFilter();filter.frequency.value=combat?16000:2000;
      duck=ctx.createGain();
      bus.music.connect(filter).connect(duck).connect(master);
      bus.voice.connect(master);bus.effects.connect(master);apply();
      loading=Promise.all(Object.entries(audioClips).map(async ([name,data])=>{
        try{
          const bytes=Uint8Array.from(atob(data),n=>n.charCodeAt(0));
          buffers[name]=await ctx.decodeAudioData(bytes.buffer);
        }catch{console.warn('Cannot decode sound',name)}
      })).then(()=>play('orbit','music',.63));
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function mode(battle){
    combat=battle;
    if(ctx)fade(filter.frequency,battle?16000:2000,battle ? .35 : 1.2);
  }
  function stopVoice(){
    if(speaker){speaker.stop();speaker=null;apply()}
  }
  function speak(name){
    if(!ctx||levels.muted||!levels.voice||document.hidden)return;
    stopVoice();
    speaker=play(name,'voice');
    if(!speaker)return;
    const current=speaker;
    apply();
    speaker.onended=()=>{if(current===speaker){speaker=null;apply()}};
  }
  function forecast(r){
    const cue={Rammer:'ram',Jammer:'jam',Fortress:'shield'}[bossOrder(r)?.name]||(stalkers(r)?'stalker':skiffDue(r)?'pod':null);
    if(!cue||!loading)return;
    const token=warning={};
    loading.then(()=>{if(warning===token)speak(cue)});
  }
  let echoes=[];
  function quiet(){
    warning=null;stopVoice();mode(false);
  }
  function hush(){
    for(const source of echoes)source?.stop();
    echoes=[];
  }
  function reset(){
    quiet();hush();
  }
  function effect(name,gain=1,spacing=0,delay=0,rate=1){
    if(!ctx||levels.muted||document.hidden)return;
    const now=ctx.currentTime;
    if(now-(last[name]??-1)<spacing)return;
    last[name]=now;
    return play(name,'effects',gain,rate*(.95+Math.random()*.1),delay);
  }
  function notes(pitches,step=.075,length=.18){
    if(!ctx||levels.muted||document.hidden)return;
    pitches.forEach((hz,i)=>{
      const osc=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime+i*step;
      osc.type='triangle';osc.frequency.value=hz;
      amp.gain.setValueAtTime(0,t);
      amp.gain.linearRampToValueAtTime(.26,t+.006);
      amp.gain.exponentialRampToValueAtTime(.0001,t+length);
      osc.connect(amp).connect(bus.effects);osc.start(t);osc.stop(t+length+.005);
    });
  }
  function deny(){notes([196,165],.07,.12)}
  // Every merge in a TAKE sounds higher than the one before it. After six the pitch stays.
  const climb=[0,2,4,7,9,12];
  function merge(before,count){
    const steps=Array.from({length:count},(_,i)=>2**(climb[Math.min(before+i,climb.length-1)]/12));
    notes(steps.flatMap(up=>[587,880,1175].map(hz=>hz*up)),.06,.2);
  }
  function roll(held,fast){
    notes([147,220],.04,.09);
    if(!loading)return;
    const at=performance.now();
    loading.then(()=>{
      const elapsed=(performance.now()-at)/1000;
      if(elapsed>.4)return;
      if(fast)effect('reel',.6);
      else for(let i=0;i<4;i++)if(!held[i])echoes.push(effect('reel',.72,0,Math.max(0,.44+.155*i-elapsed)));
    });
  }
  function launch(){
    warning=null;stopVoice();mode(true);effect('launch',.88);
  }
  function jump(){effect('launch',.5,0,0,.7)}
  function alarm(){notes([196,147,196,147],.17,.24)}
  // Small blasts run along the hull before it goes up.
  function rupture(){
    hush();
    [[.4,0,1.3],[.45,.2,1.15],[.5,.42,1],[1,.95,.62],[.6,1.2,.45]].forEach(([gain,delay,rate])=>echoes.push(effect('blast',gain,0,delay,rate)));
  }
  function combatFrame(state,before){
    if(state.shots.some(s=>s.age<=state.tick-before.tick))effect('gun',.36,.135);
    const fresh=state.fx.filter(f=>f.size&&f.age<=state.tick-before.tick);
    if(fresh.some(f=>f.size===3))rupture();
    else if(fresh.length)effect('blast',fresh.some(f=>f.size===2)?.62:.42,.16);
    if(state.prevented>before.prevented)effect('save',.88);
    if(state.damage>before.damage&&!before.damage&&!state.done)speak('breach');
    if(state.order?.result&&!before.resolved)notes([294,147],.09);
  }
  function finish(r){
    quiet();
    if(!r.hull)speak('loss');
    else if(r.wave===waveCount)speak('escape');
    else notes([440,587,880]);
  }
  // Another window has the focus. The clock keeps running, so no sounds pile up for the return.
  function leave(gone){away=gone;apply()}
  addEventListener('blur',()=>leave(true));
  addEventListener('focus',()=>leave(false));
  document.addEventListener('keydown',unlock,true);
  document.addEventListener('click',unlock,true);
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return;
    if(document.hidden)ctx.suspend().catch(()=>{});
    else unlock();
  });
  return {levels,set,forecast,launch,roll,notes,deny,merge,combatFrame,jump,alarm,rupture,hush,finish,reset,speak};
})();
