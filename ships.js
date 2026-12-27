// Hand-drawn pixel hulls. Each character is one source pixel.
// W / H / S = ceramic, A / B / D = faction paint, C / G = glass.
const hulls=[
  // Swept stabilizers and a low bubble cockpit.
  [
    '    RRRR',
    '    WRRRHH',
    '     HAAAABH',
    '      SABBBBHH    WWWWWW',
    '    HHHSBBBSSWWWWWS',
    '  WWAAAAAAWWWCCCGGWH',
    ' SAAHHHHAAHHSGGGGGSWWWHHH',
    'DSBBSSSSBBBAAAAAAAAAAAHHHHH',
    'DSDGGCGGDDSSHHHHSSSSSBBBBBB',
    ' SDDDDSSBBBBBBBBBBBBBDDD',
    '  SSBBBBAAASSDDDDDDD',
    '     HAAAABS    SSSSSSS',
    '    WRRHBBD',
    '   RRRHDD',
    '   SS'
  ],
  // Bomber with twin outboard warheads and segmented magazine.
  [
    '   WWWWWWWWH',
    ' SHRAAASSHHHHRR',
    ' DSRBBBSSSSSDR',
    '      BBS   WWHH',
    '    WAAAHHHWAAAAHH',
    '  HHAABBBBAAAAAAACCGH',
    ' SAAHHHAHAWHWWHHSGGGGHH',
    'DDSSBBBSBSSSSSBAAAAAAABH',
    'DDCGBBBBDRWRWRDBBBBBBBBD',
    'SSDDDDSSDRHRHRDSSSSSSDD',
    '  SBBBBSDSDSDSDDBBDD',
    '     BBS D D D  SD',
    '  WWWWWWWHHH',
    ' SHRAAASSHHHHRR',
    ' DSRBBBSSSSSDR'
  ],
  // Frigate with dorsal bridge and projecting paired railguns.
  [
    '          H',
    '        WWWWHH',
    '        ACCCGBS',
    '    HHHHBAAAAAAHH       HHHHHHH',
    '  WWAABBHHHHHHSSSHHHHHHSSSSSSSC',
    ' SAAHSSSAAWWWWWAABBBBBD',
    'DSSSDDDDBAHAHHAABSSSSSWWWWWH',
    'DSACCGGSDAAAAAAAASSAAAAAAAAAHHH',
    'DSBBBBBBSBSBSSSBBDDGCGCGCGBBBS',
    ' SDDDDDDBSSSSSSDBBBBBDDDDDDD',
    '  HHBBBBBDDDDDDDSHHHHHHSSSSSSSC',
    '    SSBBSSSSSBSBBD      DDDDDDD',
    '         BBBDDD',
    '         SS'
  ],
  // Engineer with a rescue cross and open repair claws.
  [
    '   RWWRH            AAHH',
    '  RHHHHS    HHHHHHHHBBBH',
    '   SBBBS   HSSDDDD   SD',
    '     BBB  SS',
    '  WWWWWWWWWWAHH',
    ' HAWWWRRWWWAACCGH',
    'DSAWWWRRWWWAACCGGH',
    'DSAWRRRRRRWAAGGGGS',
    'DSAWRRRRRRWBBBBBBS',
    ' HAHHHRRHHHBBSSSD',
    ' SBBHHRRHHBBS',
    '  SBBSSSSSSDS',
    '     BBS   SHHHHHH   AH',
    '   WWWWH    SSSSSSHHAAAH',
    '  RHHHHS            BBSS',
    '   SSSS'
  ],
  // Carrier with parallel launch bays, lit doors and command island.
  [
    '            WWWWH',
    '        HHHHAACCGH',
    '   WWWWWAAAABBBBBBWWWWWWWHH',
    '  HAAAHHHHHHAHHHHHHHHHHAAAAAH',
    ' DSABBSGCGGDSGCGGDSGCGGDSBBBS',
    ' DDDDDDDDDDDDDDDDDDDDDDDDDDD',
    '     SSSSSSSSSSSSSSSSSSSS',
    '  WHAAAAAAWWWWWWWWWWWWWAAAAHHH',
    'DSBGCGCGGBBBBHBBHBBHBBHBBBAAAAH',
    ' DSSDDDDDDDDDDDDDDDDDDDDSSSSSS',
    '     SSHHHHHHHHHHHHHHHHHH',
    '  WAAAWWAWWWWAWWWWAWWWWAAAAHH',
    ' DSAABSGCGGDSGCGGDSGCGGDSBBBS',
    ' DSBBDDDDDDDDDDDDDDDDDDDBBDS',
    '   SSSSSSSSSSSSSSSSSSSSSSS'
  ],
  // Forked hostile prow.
  [
    '    RR        BRRRRRR',
    '    AAAAHH  BAAAAAB',
    '     BBBAAAADDBB',
    '  HHHHSSBBBAAAHHHH',
    ' SAABBBSSDARWWRAAAAHHH',
    'DSRDRRDBBBBAAAAABBBBBAAH',
    'DSBDBBDBDDDRRRRDBBBBDD',
    ' SDDDDSSSSBBBBSSSDD',
    '    BBBAAAADDDBB',
    '   AAAABS   BAAAABB',
    '   RR         RRRRRR'
  ],
  // Tow engine.
  ['      HHHH','  WWHHAAAHHHH',' SAAABBACCGGGH','DSHSBBSAGGGGGSWH','DSBABBSAAAABBBAR',' SBBDDSBBBBSSSD','  SSBBSSSSDD','    SS'],
  // Warden behind a tall curved shield, held by two arms.
  [
    '                   WWH',
    '    WWWWWH          HACC',
    '   HAAAAABHHHHHHHHH  HACG',
    '    SSSBBBDDDDDDDDSS  ACG',
    '  WWWWAAWWH       SSHHACGG',
    ' HAAHHHHAAAWWH       DHACG',
    'DSBBSSSBBACCCGGH      HACGG',
    'DSGGCGSBBAGGGGGSHHHHHHHACGG',
    'DSBBSSSBBBSSSSSD      HACGG',
    ' SDDDDDBBBBBD        DHACG',
    '  SSSSBBSSH       SSHHACGG',
    '    HHHBBBHHHHHHHHSS  ACG',
    '   SAAAAABDDDDDDDDD  SACG',
    '    SSSSSD          SACC',
    '                   SSS'
  ],
  // Snare with two long prongs around an open emitter.
  [
    '         WWWWWWWWH',
    '     HHHHAAAAAAAAAWWWH',
    '    SAAAABBBBBBBBBAAAAAHH',
    '    HAABSSDDDDDDDSSSBBBBBCC',
    '  WWWAAWH            SSSSCG',
    ' SAAHHAAAWH',
    'DSBSSSBACCGGWHHHHH',
    'DSGCGGSAGGGGGSAACCCCC',
    'DSBSSSBBSSSSDDSSSS',
    ' SDDDDBBBDS',
    '  SSSBBSH            HHHHCG',
    '    HBBBSSHHHHHHHHHHAAAAACC',
    '    SBBBBAAAAAAAAABBBBBSS',
    '     SSSSBBBBBBBBBDDDD',
    '         SSSSSSSSS'
  ],
  // Prospector with ore pods and a banded drill.
  [
    '    HHHHH  HHHHH',
    '   HOOWOOHHOWOOOH',
    '   SOOOWOSSOOOWOS  WWWH',
    '    SSSSS  SSSSS HHACCGH',
    '  WWWWWWWWWWWWWWWAAACGGGH',
    ' HAAAASAAAASAAAASAAAASSSSWH',
    'DSAAHHHSHHHHSHHHAAAAHWWHHWWH',
    'DSGBBSSDSSSSDSSSBBBBSHHSSHHSHHWWW',
    'DSGBBBBDBBBBDBBBBDBBSWWSSWWS',
    ' SDDBBBDBBBBDBBBBDBBDSSSDSS',
    '  SSSDDDDDDDDDDDDDDDDD',
    '    HHHHH  HHHHH',
    '   HOOOOOHHOOOOOH',
    '   SOOOOOSSOOOOOS',
    '    SSSSS  SSSSS'
  ],
  // Flak with four stacked barrels.
  [
    '   WWWH',
    '  HAAAAHH  HHHHHW',
    '  SABBBAAHWSSSSSRR',
    '   SDDDBBAAS',
    ' HHHHWWWAAAAH  HHHHHHHHW',
    'SAAAHHHAAACCHWWSSSSSSSSRR',
    'DRDRSSBAACGGGAABB',
    'DRDRSSBAAGGGGAABB',
    'SBBBHHHBBBGGHWWHHHHHHHHW',
    ' SSSSDDDBBBBS  SSSSSSSSRR',
    '   SDDDBBAAS',
    '  SABBBAAHWHHHHHW',
    '  HBBBBSS  SSSSSRR',
    '   SSSS'
  ],
  // Shielder inside its emitter ring.
  [
    '        HHHHHH',
    '      HHCCCCCCHH',
    '     HCCSSSSSSCCH',
    '    HCS WWWWH SCH',
    '  RR C HAAAAAH SCH',
    ' SAAHHHAABBBAAHHCH',
    'DRDAAAAABCCBBAAAWCCCC',
    'DRDBBBBBBGGBBAAASCGGG',
    ' SBBSSSBBDDDBBSSCH',
    '  RR C SBBBBBS SCH',
    '    HCS SSSSS SCH',
    '     HCCSSSSSSCCH',
    '      HHCCCCCCHH',
    '        HHHHHH'
  ],
  // Sniper built around one long barrel.
  [
    '   RRH',
    '   SAAAH',
    '    SBAAAH',
    '  HHHHBAAAWWH',
    ' SAAAAAAAAACCGH         WR',
    'DRDBBSSBBBAGGGSHHHHHHHHHWR',
    'DRDBBDDBBBBBBBSSSSSSSSSSWR',
    ' SBBBBBBBBBSSSDD         SR',
    '  SSSSSBBDDD  S',
    '    SBBBD     S',
    '   SAABD',
    '   RRS'
  ],
  // Thief with a full hold and two claws.
  [
    '            HHHHH',
    '   DDDDD  HAAAAAAH',
    '  DOOOOODHABBBSSSAAH',
    ' DOOWOOOODBDD    SSAR',
    ' DOWOOOOODAWWH     SR',
    'DRDOOOOODAAACCGH',
    'DRDDDDDDDBBAGGGGW',
    'DRDBBBBBBBBAGGGGW',
    'DRSSSBBBBBBBSGGH',
    ' SBBBBBBBAABBS     SR',
    '  SSSSSSSABDD    SSAR',
    '          SABBBSSSAAH',
    '           SAAAAAAS',
    '            SSSSS'
  ]
];
const paints=[
  ['#29eaff','#118bb6'],['#ffb226','#c7551f'],['#b28bff','#6753c4'],
  ['#41f1b3','#118c81'],['#ff8bdf','#ab4393'],['#ff465b','#99243f'],['#ffa048','#aa4b34'],
  ['#86a9ff','#3f5cc0'],['#c3f04f','#5c9a34'],['#d9a271','#8c5a3e'],
  ['#ff7a3d','#a8401f'],['#ff6fae','#a03368'],['#ff465b','#99243f'],['#e8557a','#8e2a4c']
];
const textures=new Map();
function hullTexture(id,elite=false,flash=false){
  const key=[id,elite,flash].join('/');
  if(textures.has(key))return textures.get(key);
  const rows=hulls[id], surface=document.createElement('canvas');
  surface.width=Math.max(...rows.map(s=>s.length))+2;surface.height=rows.length+2;
  const g=surface.getContext('2d');
  const [A,B]=paints[id];
  const colors={A,B,D:'#191633',S:'#434370',H:'#9daacc',W:'#fff9e9',R:elite?'#ffcd42':'#ff5746',
    C:'#87ffff',G:'#087699',O:'#ffe14d'};
  for(const border of [true,false]){
    rows.forEach((line,y)=>[...line].forEach((ch,x)=>{
      if(ch===' ')return;
      g.fillStyle=border?'#0c0824':flash?'#fff':colors[ch];
      if(border)g.fillRect(x,y,3,3);
      else g.fillRect(x+1,y+1,1,1);
    }));
  }
  if(elite&&!flash){
    g.fillStyle='#ffcb48';
    for(let i=0;i<2;i++)g.fillRect(5+i*3,Math.floor(surface.height/2)-1,1,4);
  }
  textures.set(key,surface);
  return surface;
}
// Dim body with a dashed bright edge. The phase moves the dashes.
function cloakTexture(id,phase){
  const key=['cloak',id,phase].join('/');
  if(textures.has(key))return textures.get(key);
  const rows=hulls[id],surface=document.createElement('canvas');
  surface.width=Math.max(...rows.map(s=>s.length))+2;surface.height=rows.length+2;
  const g=surface.getContext('2d');
  const solid=(x,y)=>(rows[y]?.[x]||' ')!==' ';
  for(let y=-1;y<=rows.length;y++)for(let x=-1;x<surface.width-1;x++){
    if(solid(x,y))g.fillStyle='#c3b4ff66';
    else if(solid(x-1,y)||solid(x+1,y)||solid(x,y-1)||solid(x,y+1)){
      if((x+y+phase+60)%6>3)continue;
      g.fillStyle='#fff0cd';
    }else continue;
    g.fillRect(x+1,y+1,1,1);
  }
  textures.set(key,surface);
  return surface;
}
function ship(id,x,y,z,blink=false,engine=true){
  const elite=engine&&id!==5&&id!==6&&id<10&&z>6;
  const foe=id===5||id>9,sprite=hullTexture(id,elite,blink);
  const scale=!engine?Math.min(5,Math.floor(164/sprite.width)):z===2?1:id===5?(z>5?5:3):id===6?5:foe?4:elite?4:3;
  const w=sprite.width*scale,h=sprite.height*scale;
  c.save();
  c.translate(Math.round(x),Math.round(y));
  if(foe)c.scale(-1,1);
  if(engine){
    const t=reduced?0:performance.now()/72+x*.017;
    const jet=foe?'#ff4164':'#36e7ff';
    const ports=id===4?[-5,0,5]:[0];
    for(const dy of ports){
      const tail=-Math.floor(w/2)+2*scale;
      const length=(5+Math.round(1.7*Math.sin(t+dy)))*scale;
      const cy=dy*scale;
      c.globalAlpha=.38;box(tail-length*1.6,cy-scale,length*1.6,scale*2,jet);
      c.globalAlpha=1;box(tail-length,cy-scale,length,scale*2,jet);
      box(tail-length*.65,cy,length*.65,scale,'#fff');
    }
  }
  c.drawImage(sprite,-Math.floor(w/2),-Math.floor(h/2),w,h);
  c.restore();
}
