// Runs before the game's own script. Time, frames and sound are driven by the film.
(()=>{
  if(!location.pathname.startsWith('/game'))return;
  const film=window.film={time:0,queue:[],sounds:[],clips:[],bus:[]};
  performance.now=()=>film.time;
  window.requestAnimationFrame=fn=>film.queue.push(fn);
  localStorage.setItem('flare-tug.flight-school.v2','seen');
  let seed=1;
  Math.random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  const param=()=>({value:1,ramps:[],
    setTargetAtTime(){},
    setValueAtTime(v,t){this.ramps.push(['set',v,t])},
    linearRampToValueAtTime(v,t){this.ramps.push(['lin',v,t])},
    exponentialRampToValueAtTime(v,t){this.ramps.push(['exp',v,t])}});
  const node=extra=>({connect(to){this.to=to;return to},...extra});
  window.AudioContext=class{
    state='running';destination=node();
    get currentTime(){return film.time/1000}
    resume(){return Promise.resolve()}
    suspend(){return Promise.resolve()}
    createDynamicsCompressor(){return node({threshold:param(),ratio:param(),knee:param()})}
    createBiquadFilter(){return node({frequency:param()})}
    createGain(){const g=node({gain:param()});film.bus.push(g);return g}
    decodeAudioData(){const id=film.clips.length;film.clips.push(id);return Promise.resolve({id})}
    channel(amp){return ['master','music','effects','voice'][film.bus.indexOf(amp.to)]}
    createBufferSource(){
      const ctx=this,source=node({playbackRate:param(),loop:false});
      source.start=at=>{
        source.log={clip:source.buffer.id,rate:source.playbackRate.value,gain:source.to.gain.value,
          bus:ctx.channel(source.to),delay:at-ctx.currentTime};
        film.sounds.push(source.log);
      };
      source.stop=()=>{if(source.log)film.sounds.push({stop:source.log})};
      return source;
    }
    createOscillator(){
      const ctx=this,osc=node({frequency:param()});
      osc.start=at=>film.sounds.push({hz:osc.frequency.value,delay:at-ctx.currentTime,bus:ctx.channel(osc.to),
        ramps:osc.to.gain.ramps.map(([k,v,t])=>[k,v,t-at])});
      osc.stop=()=>{};
      return osc;
    }
  };
})();
