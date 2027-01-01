// Only save decisions. Rebuild combat from its seeded launch state.
function runStore(storage){
  const key='flare-tug.run',backup=key+'.previous';
  const int=(v,max=1000000)=>Number.isInteger(v)&&v>=0&&v<=max;
  // 5 is a wild and 6 is the tug, so neither can join a fleet.
  const ship=v=>int(v,9)&&v!==5&&v!==6;
  const list=(a,max)=>Array.isArray(a)&&a.every(n=>int(n,max));
  function decode(raw){
    try{
      const data=JSON.parse(raw);
      // Version 2 added designs and version 3 sends whole ships as escorts. Older builds leave newer versions alone.
      if(data?.version>3)return 'newer';
      if(![1,2,3].includes(data?.version)||!['ready','pick','launch','battle','report','equipment'].includes(data.phase))return;
      const r=data.run;
      if(!int(r.seed,0xffffffff)||!int(r.hull,12)||!r.hull||!int(r.wave,9)||!r.wave)return;
      if(!['credits','kills','draws','jackpots','spins','rerolls'].every(k=>int(r[k])))return;
      if(!Array.isArray(r.fleet)||!r.fleet.length||r.fleet.length>100)return;
      if(!r.fleet.every(s=>ship(s.type)&&int(s.rank,10)&&s.rank>0&&int(s.xp??0)&&[undefined,1,2].includes(s.part)&&[undefined,1,2].includes(s.stand)))return;
      if(r.tow!=null&&!ship(r.tow))return;
      if(data.version<3){
        // The first run used to be an ordinary run with hints. A second escort was the captain's bonus ship.
        delete r.lesson;delete r.rescue;
        r.escorts=ship(r.escort)?[r.escort,...r.escortCarrier?[[4,0,1,2][r.captain]??4]:[]].map(type=>({type,rank:1,slot:0})):[];
        delete r.escort;delete r.escortCarrier;
      }
      if(!Array.isArray(r.escorts)||r.escorts.length>2||!r.escorts.every(s=>ship(s.type)&&int(s.rank,10)&&s.rank>0&&int(s.xp??0)&&[undefined,1,2].includes(s.part)&&[undefined,1,2].includes(s.stand)&&int(s.slot,100)&&(s.from===undefined||int(s.from,100))))return;
      if(r.lesson!==undefined&&!(int(r.lesson,99)&&r.lesson&&r.wave<4))return;
      // Saves from before parts have no results.
      r.feats??={};
      if(Array.isArray(r.feats)||typeof r.feats!=='object'||!Object.entries(r.feats).every(([k,f])=>/^[012]$/.test(k)&&f&&ship(f.type)&&int(f.rank,10)&&f.rank&&int(f.count)))return;
      if(!list(r.perks,11)||!list(r.stock,4)||!r.branches||typeof r.branches!=='object')return;
      if(!Object.entries(r.branches).every(([k,v])=>/^[0-46-9]$/.test(k)&&ship(+k)&&int(v,1)))return;
      if(r.bias!==null&&!ship(r.bias))return;
      // Saves from before routes have no route list.
      r.routes??=[null,null];
      if(!Array.isArray(r.routes)||r.routes.length!==2||!r.routes.every(v=>v===null||int(v,2)))return;
      // Saves from before captains belong to the first one.
      r.captain??=0;r.danger??=1;
      if(!int(r.captain,3)||!int(r.danger,5)||!r.danger)return;
      // Saves from before events have no raid.
      r.raid??=0;
      if(!int(r.raid,9))return;
      // Saves from before designs have none.
      r.design??=null;
      if(r.design!==null&&!(ship(r.design)&&r.design>6))return;
      // Saves from before challenges are ordinary runs.
      r.challenge??=null;
      if(r.challenge!==null&&!int(r.challenge,5))return;
      if(!Array.isArray(data.row)||data.row.length!==4||!data.row.every(v=>v===5||ship(v))||!data.row.some(v=>v!==5))return;
      if(data.preferred!==null&&!int(data.preferred,3))return;
      if(![1,2].includes(data.speed)||typeof data.news!=='string')return;
      // The shop between two waves is open, with the note that follows it.
      if(data.dock!==undefined&&(typeof data.dock!=='string'||data.phase!=='ready'))return;
      return data;
    }catch{return}
  }
  let status='Autosave on',last=null,seen=null,blocked=false;
  // Another tab has saved a run since this one last looked.
  function taken(){
    const now=storage.getItem(key);
    if(now===null||now===seen||!decode(now))return false;
    blocked=true;status='Another tab has a newer save. Autosave off.';
    return true;
  }
  function load(){
    try{
      const raw=storage.getItem(key),current=decode(raw);
      seen=raw;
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
      if(taken())return;
      if(!snapshot){
        storage.removeItem(backup);storage.removeItem(key);last=seen=null;return;
      }
      const raw=JSON.stringify({...snapshot,version:3});
      if(raw===last)return;
      if(last)storage.setItem(backup,last);
      storage.setItem(key,raw);last=seen=raw;
      status='Saved on this device';
    }catch{status='Save failed. Check browser storage.'}
  }
  return {load,write,get status(){return status}};
}
if(typeof module!=='undefined')module.exports=runStore;
