// The picker changes a run only before its first spin or purchase. Seeded links always use the first captain.
const career=saves&&careerStore({
  getItem:k=>localStorage.getItem(k),
  setItem:(k,v)=>localStorage.setItem(k,v)
},params.get('unlock')==='all');
let award='';
const fresh=()=>!!career&&!suspended&&phase==='ready'&&run.wave===1&&!run.draws&&!run.stock.length;
const captainButton=button('Captain',16,128,232,92,pickCaptain);
function assign(next){
  run=next;row=[0,1,2,starOf(run)];
}
function newRun(){
  assign(start(seedOf(),...(career?career.last:[])));
  preferred=0;turn=false;used=false;
  ready();
  if(career?.options>1)pickCaptain();
}
function recordRun(){
  if(!career||suspended)return;
  if(run.challenge!==null){
    career.attempt(run);
    if(run.hull)award='Challenge won · '+law(run).name+' · '+career.wins+'/'+challenges.length;
    return;
  }
  if(!run.hull)return;
  const first=career.options===1,{captain,danger}=career.win(run);
  const list=[
    captain===null?'':captains[captain].name,
    danger===null?'':'danger '+danger+' for '+captains[run.captain].name
  ].filter(Boolean).join(first?', ':', and ');
  award=list&&'Unlocked '+list+(first?' and challenges':'');
}
function pickCaptain(){
  if(!fresh()||panel.open)return;
  const show=(title,swap,body,note)=>{
    panel.ariaLabel=title;
    panel.innerHTML='<div id="captains"><header><h2>'+title.toUpperCase()+'</h2>'+swap+'</header>'+body+
      '<footer><small>'+note+'</small><button id="begin">Start</button></footer></div>';
    panel.querySelector('#begin').onclick=()=>panel.close();
  };
  const focus=selector=>panel.querySelector(selector).focus();
  function set(captain,danger,selector){
    if(career.choose(captain,danger)&&(captain!==run.captain||danger!==run.danger)){
      assign(start(run.seed,captain,danger));
      update();
    }
    listCaptains();focus(selector);
  }
  function listCaptains(){
    const {open}=career,top=open[run.captain],locked=career.options===1;
    show('Captain',
      '<button id="swap"'+(locked?' disabled':'')+'>Challenges '+(locked?'· Win a run to unlock':career.wins+'/'+challenges.length)+'</button>',
      captains.map(({name,rule},i)=>'<button class="option" data-captain="'+i+'" aria-pressed="'+(i===run.captain)+'"'+(open[i]?'':' disabled')+'>'+
        '<i></i><b>'+name+'</b><small>'+(open[i]?rule:'Win a run to unlock')+'</small></button>').join('')+
      '<div class="line"><span>DANGER</span>'+
      dangers.map((_,i)=>'<button data-danger="'+(i+1)+'" aria-label="Danger '+(i+1)+'" aria-pressed="'+(i+1===run.danger)+'"'+(i<top?'':' disabled')+'>'+(i+1)+'</button>').join('')+'</div>'+
      '<p>'+(run.danger>1?dangers.slice(1,run.danger):dangers.slice(0,1)).join(' · ')+'</p>',
      top<dangers.length?'Win danger '+top+' to unlock danger '+(top+1):'');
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
    panel.querySelector('#swap').onclick=()=>challenge(Math.max(0,challenges.findIndex((_,i)=>!(career.best[i]>waveCount))));
  }
  function challenge(id){
    assign(start(0,0,1,id));update();
    listChallenges();focus('[data-challenge="'+id+'"]');
  }
  function listChallenges(){
    const {best}=career;
    const mark=wave=>wave>waveCount?'Won':wave?'Best wave '+wave:'';
    show('Challenges','<button id="swap">Captains</button>',
      challenges.map(({name,rule,captain,danger},i)=>'<button class="option" data-challenge="'+i+'" aria-pressed="'+(i===run.challenge)+'">'+
        '<b>'+name+'</b><small>'+rule+'<br>'+captains[captain].name+' · Danger '+danger+'</small><em>'+mark(best[i])+'</em></button>').join(''),
      'Seed '+run.seed);
    panel.querySelectorAll('[data-challenge]').forEach(el=>{
      el.onclick=()=>challenge(+el.dataset.challenge);
    });
    panel.querySelector('#swap').onclick=()=>{
      assign(start(seedOf(),...career.last));update();
      listCaptains();focus('#swap');
    };
  }
  if(run.challenge===null)listCaptains();else listChallenges();
  panel.showModal();
  focus('#begin');
}
function paintCaptain(){
  if(captainButton.disabled)return;
  box(16,128,232,92,p.ice);
  box(20,132,224,84,p.shade);
  text(run.challenge===null?'CAPTAIN [C]':'CHALLENGE [C]',132,158,22,p.ice);
  text(law(run).name||captains[run.captain].name,132,184,21,p.paper);
  text('Danger '+run.danger,132,209,21,p.amber);
}
