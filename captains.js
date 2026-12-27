// The picker changes a run only before its first spin or purchase. Seeded links always use the first captain.
const career=saves&&careerStore({
  getItem:k=>localStorage.getItem(k),
  setItem:(k,v)=>localStorage.setItem(k,v)
},params.get('unlock')==='all');
let unlocked='';
const fresh=()=>!!career&&!suspended&&phase==='ready'&&run.wave===1&&!run.draws&&!run.stock.length;
const captainButton=button('Captain',16,128,232,92,pickCaptain);
function newRun(){
  run=start(seedOf(),...(career?career.last:[]));
  row=[0,1,2,starOf(run)];preferred=0;turn=false;used=false;
  ready();
  if(career?.options>1)pickCaptain();
}
function recordWin(){
  if(!career||suspended||!run.hull)return;
  const {captain,danger}=career.win(run);
  unlocked=[
    captain===null?'':captains[captain].name,
    danger===null?'':'danger '+danger+' for '+captains[run.captain].name
  ].filter(Boolean).join(', and ');
}
function pickCaptain(){
  if(!fresh()||panel.open)return;
  panel.ariaLabel='Captain';
  function set(captain,danger,focus){
    if(career.choose(captain,danger)&&(captain!==run.captain||danger!==run.danger)){
      run=start(run.seed,captain,danger);
      row=[0,1,2,starOf(run)];
      update();
    }
    refresh();panel.querySelector(focus).focus();
  }
  function refresh(){
    const {open}=career,top=open[run.captain];
    panel.innerHTML='<div id="captains"><h2>CAPTAIN</h2>'+
      captains.map(({name,rule},i)=>'<button class="option" data-captain="'+i+'" aria-pressed="'+(i===run.captain)+'"'+(open[i]?'':' disabled')+'>'+
        '<i></i><b>'+name+'</b><small>'+(open[i]?rule:'Win a run to unlock')+'</small></button>').join('')+
      '<div class="line"><span>DANGER</span>'+
      dangers.map((_,i)=>'<button data-danger="'+(i+1)+'" aria-label="Danger '+(i+1)+'" aria-pressed="'+(i+1===run.danger)+'"'+(i<top?'':' disabled')+'>'+(i+1)+'</button>').join('')+'</div>'+
      '<p>'+(run.danger>1?dangers.slice(1,run.danger):dangers.slice(0,1)).join(' · ')+'</p>'+
      '<footer><small>'+(top<dangers.length?'Win danger '+top+' to unlock danger '+(top+1):'')+'</small><button id="begin">Start</button></footer></div>';
    panel.querySelectorAll('[data-captain]').forEach(el=>{
      const id=+el.dataset.captain;
      for(const type of captains[id].fleet){
        const icon=document.createElement('img');
        icon.src=hullTexture(type).toDataURL();icon.alt='';
        el.querySelector('i').append(icon);
      }
      el.onclick=()=>set(id,Math.min(run.danger,open[id]),'[data-captain="'+id+'"]');
    });
    panel.querySelectorAll('[data-danger]').forEach(el=>{
      el.onclick=()=>set(run.captain,+el.dataset.danger,'[data-danger="'+el.dataset.danger+'"]');
    });
    panel.querySelector('#begin').onclick=()=>panel.close();
  }
  refresh();
  panel.showModal();
  panel.querySelector('#begin').focus();
}
function paintCaptain(){
  if(captainButton.disabled)return;
  box(16,128,232,92,p.ice);
  box(20,132,224,84,p.shade);
  text('CAPTAIN [C]',132,158,22,p.ice);
  text(captains[run.captain].name,132,184,21,p.paper);
  text('Danger '+run.danger,132,209,21,p.amber);
}
