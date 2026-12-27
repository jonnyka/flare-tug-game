// Remembers the highest danger open to each captain, where 0 means locked, and the best result in each challenge.
function careerStore(storage,everything=false){
  const key='flare-tug.captains',top=5,marks='flare-tug.challenges',won=10;
  let open=everything?[top,top,top,top]:[1,0,0,0],last=[0,1],blocked=everything,best=[],sealed=everything;
  const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const allowed=(captain,danger)=>int(captain,0,3)&&int(danger,1,open[captain]);
  function read(){
    if(blocked)return;
    try{
      const data=JSON.parse(storage.getItem(key));
      if(data?.version>1){blocked=true;return}
      if(data?.version!==1||!Array.isArray(data.open)||data.open.length!==4||!data.open.every(v=>int(v,0,top)))return;
      // Another tab may have won a run since the last read.
      open=open.map((v,i)=>Math.max(v,data.open[i]));
      if(Array.isArray(data.last)&&allowed(...data.last))last=data.last;
    }catch{}
  }
  function write(){
    if(blocked)return;
    try{storage.setItem(key,JSON.stringify({version:1,open,last}))}catch{}
  }
  function readMarks(){
    if(sealed)return;
    try{
      const data=JSON.parse(storage.getItem(marks));
      if(data?.version>1){sealed=true;return}
      if(data?.version!==1||!Array.isArray(data.best)||!data.best.every(v=>int(v,0,won)))return;
      best=Array.from({length:Math.max(best.length,data.best.length)},(_,i)=>Math.max(best[i]||0,data.best[i]||0));
    }catch{}
  }
  // Keeps the furthest wave, or 10 for a win.
  function attempt({challenge,wave,hull}){
    readMarks();
    best=Array.from({length:Math.max(best.length,challenge+1)},(_,i)=>Math.max(best[i]||0,i===challenge?(hull?won:wave):0));
    if(sealed)return;
    try{storage.setItem(marks,JSON.stringify({version:1,best}))}catch{}
  }
  function choose(captain,danger){
    read();
    if(!allowed(captain,danger))return false;
    last=[captain,danger];write();
    return true;
  }
  // Returns what this win unlocked.
  function win({captain,danger}){
    read();
    const news={captain:null,danger:null};
    if(danger>=open[captain]&&open[captain]<top)news.danger=open[captain]=Math.min(top,danger+1);
    const next=open.indexOf(0);
    if(next>=0){open[next]=1;news.captain=next}
    write();
    return news;
  }
  read();
  return {choose,win,attempt,allowed,get open(){return [...open]},get last(){return [...last]},
    get options(){return open.reduce((a,b)=>a+b)},
    get best(){readMarks();return [...best]},get wins(){return this.best.filter(v=>v===won).length}};
}
if(typeof module!=='undefined')module.exports=careerStore;
