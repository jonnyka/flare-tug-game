// Only save decisions. Rebuild combat from its seeded launch state.
function runStore(storage){
  const key='flare-tug.run',backup=key+'.previous';
  const int=(v,max=1000000)=>Number.isInteger(v)&&v>=0&&v<=max;
  const list=(a,max)=>Array.isArray(a)&&a.every(n=>int(n,max));
  function decode(raw){
    try{
      const data=JSON.parse(raw);
      if(data?.version>1)return 'newer';
      if(data?.version!==1||!['ready','pick','launch','battle','report','equipment'].includes(data.phase))return;
      const r=data.run;
      if(!int(r.seed,0xffffffff)||!int(r.hull,12)||!r.hull||!int(r.wave,9)||!r.wave)return;
      if(!['credits','kills','draws','jackpots','spins','rerolls'].every(k=>int(r[k])))return;
      if(!Array.isArray(r.fleet)||!r.fleet.length||r.fleet.length>100)return;
      if(!r.fleet.every(s=>int(s.type,4)&&int(s.rank,10)&&s.rank>0&&int(s.xp??0)))return;
      if(!list(r.perks,7)||!list(r.stock,4)||!r.branches||typeof r.branches!=='object')return;
      if(!Object.entries(r.branches).every(([k,v])=>/^[0-4]$/.test(k)&&int(v,1)))return;
      if(![r.bias,r.escort].every(v=>v===null||int(v,4)))return;
      // Saves from before routes have no route list.
      r.routes??=[null,null];
      if(!Array.isArray(r.routes)||r.routes.length!==2||!r.routes.every(v=>v===null||int(v,2)))return;
      // Saves from before captains belong to the first one.
      r.captain??=0;r.danger??=1;
      if(!int(r.captain,3)||!int(r.danger,5)||!r.danger)return;
      if(!list(data.row,5)||data.row.length!==4||!data.row.some(v=>v!==5))return;
      if(!Array.isArray(data.held)||data.held.length!==4||!data.held.every(v=>typeof v==='boolean'))return;
      if(data.preferred!==null&&!int(data.preferred,3))return;
      if(![1,2].includes(data.speed)||typeof data.turn!=='boolean'||typeof data.news!=='string')return;
      return data;
    }catch{return}
  }
  let status='Autosave on',last=null,blocked=false;
  function load(){
    try{
      const raw=storage.getItem(key),current=decode(raw);
      const older=storage.getItem(backup),previous=decode(older);
      if(current==='newer'||previous==='newer'){
        blocked=true;status='Newer save protected. Autosave off.';return;
      }
      if(current){last=raw;return current}
      if(previous){status='Recovered previous save.';last=older;return previous}
      if(raw||older)status='Could not read the previous run.';
    }catch{status='Storage unavailable. Autosave off.';blocked=true}
  }
  function write(snapshot){
    if(blocked)return;
    try{
      if(!snapshot){
        storage.removeItem(backup);storage.removeItem(key);last=null;return;
      }
      const raw=JSON.stringify({...snapshot,version:1});
      if(raw===last)return;
      if(last)storage.setItem(backup,last);
      storage.setItem(key,raw);last=raw;
      status='Saved on this device';
    }catch{status='Save failed. Check browser storage.'}
  }
  return {load,write,get status(){return status}};
}
if(typeof module!=='undefined')module.exports=runStore;
