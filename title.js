// The main menu. The run waits behind it, and practice links skip it.
const titlePlate=new Image();
const home=document.getElementById('title');
const [learnItem,playItem,settingsItem,quitItem]=home.querySelectorAll('nav button');
const titleScene=home.querySelector('canvas').getContext('2d');
let live=false,savedRun=null,hovered=null;
const inRun=()=>live?phase!=='end'&&(started||!fresh()):!!savedRun;
// Block letters on the grid of the background, 5 pixels a cell. The lower half is darker.
const letters={
  F:'11111 11111 11000 11110 11000 11000 11000',L:'11000 11000 11000 11000 11000 11111 11111',
  A:'01110 11111 11011 11011 11111 11011 11011',R:'11110 11111 11011 11110 11110 11011 11011',
  E:'11111 11111 11000 11110 11000 11111 11111',T:'11111 11111 01100 01100 01100 01100 01100',
  U:'11011 11011 11011 11011 11011 11111 01110',G:'01111 11111 11000 11011 11011 11111 01111'
};
let logoArt=null;
function logo(g,x,y){
  if(!logoArt){
    logoArt=document.createElement('canvas');logoArt.width=160;logoArt.height=90;
    const ink=logoArt.getContext('2d');
    [['FLARE','#fff0cd','#ffc98a'],['TUG','#ffbf45','#f08a2c']].forEach(([word,color,low],line)=>{
      // The shadow of every letter lies under all of them.
      for(const [shade,drop] of [['#09072c',4],['#5a3bc4',2],[color,0]])[...word].forEach((letter,n)=>
        letters[letter].split(' ').forEach((cells,row)=>[...cells].forEach((on,i)=>{
          if(on==='1'){ink.fillStyle=!drop&&row>3?low:shade;ink.fillRect(n*30+i*5,line*42+row*5+drop,5,5)}
        })));
    });
  }
  g.drawImage(logoArt,x,y);
}
function openTitle(){
  if(!live)savedRun=saves.load()?.run;
  sound.hush();
  const wave=(live?run:savedRun)?.wave;
  playItem.querySelector('small').textContent=inRun()?(live?run:savedRun).lesson?'Tutorial':'Wave '+wave+' / '+waveCount:'';
  home.querySelector('#notice').textContent=/^(Autosave on|Saved)/.test(saves.status)?'':saves.status;
  home.classList.remove('off');
  learnItem.firstChild.data='Tutorial';
  home.showModal();(schooled||inRun()?playItem:learnItem).focus();
}
function enterGame(){
  home.close();previous=performance.now();live=true;
}
playItem.onclick=()=>{
  if(live&&phase!=='end')enterGame();
  else if(live){enterGame();newRun()}
  else{enterGame();resumeGame()}
  if(phase==='battle'&&b.tick===0)sound.launch();
};
// The tutorial is the first run, so it takes the place of a run in progress.
learnItem.onclick=()=>{
  if(inRun()&&learnItem.firstChild.data==='Tutorial'){learnItem.firstChild.data='Discard run?';return}
  saves.write(null);started=false;
  enterGame();firstRun();
};
learnItem.onblur=()=>{learnItem.firstChild.data='Tutorial'};
settingsItem.onclick=openSettings;
// A desktop window closes. A browser tab that a link opened stays, so the screen switches off.
quitItem.onclick=()=>{
  sound.hush();
  if(document.fullscreenElement)document.exitFullscreen();
  home.querySelector('#off p').textContent=(inRun()&&!/failed|off/.test(saves.status)?'Run saved. ':'')+'You can close this tab.';
  home.classList.add('off');
  home.querySelector('#off button').focus();
  window.close();
};
home.querySelector('#off button').onclick=()=>{home.classList.remove('off');quitItem.focus()};
home.addEventListener('cancel',e=>e.preventDefault());
home.addEventListener('focusin',e=>{
  if(!e.target.closest('button'))return;
  if(hovered&&hovered!==e.target)sound.notes([392],.02,.04);
  hovered=e.target;
});
// A press beside the buttons keeps the marked one.
home.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))e.preventDefault()});
home.addEventListener('mousedown',e=>{if(!e.target.closest('button'))e.preventDefault()});
// A menu that closes by itself would leave an empty run, which then takes the place of the saved one.
home.addEventListener('close',()=>{if(!live&&!home.open)openTitle()});
function titleKey(e){
  if(e.code==='Escape')e.preventDefault();
}
