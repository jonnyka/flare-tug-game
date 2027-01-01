// Hand-drawn pixel hulls. Each character is one source pixel.
// W / H / S = ceramic, A / B / D = faction paint, C / G = glass, Y / V = lamps, K = outline.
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
  [
    '         HWWWH',
    '    R   HWCCGGH',
    '    H   WWCCCGGH',
    '  WWWWWHHAAAAAAAHH',
    ' SAAAABBAAAAAAAAAHH   WH',
    'DSBBBBSAAWWWWAAAAAAHHHHHS',
    'DHOOSSSAAAAAAAAAAAAAAHOHHS',
    'DSSSSSSBBBBBBBBBBBBBBBHHOHS',
    'DHOOSSSBAHHAHHAHHABBBBHOHHS',
    'DSAAAASBBBBBBBBBBBBBSSHHHS',
    ' SBBBBBDSSSSSSSSSSSS  HHS',
    '  DDDDDSHHHHHHHHSSD   SS',
    '       DSSSSSSSSD'
  ],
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
  // Thief with its loot behind the cockpit.
  [
    '        DWWD',
    '        WYWWD',
    '      DBWWWWWWWW      DDDD',
    '      DBAAAAAAAAWDD  DWWWWD',
    '  DWWWWDAAADDDDDAWWDDAAADDHD',
    'DADAAAADAADDDDDDDABBAAAD',
    'DBKBYYBDADDDDYDDDAAADDK',
    'DBDAYYADADDDYYYDDAAADDD',
    'DDDDAAADBBDYYYYYDBAAAAA',
    ' DDDDDDKBBDYYYYYBBDDDAAWDDWD',
    '  DDDDDDBBBDDDDBBBDDDDAWWWW',
    '      DDDDDBDDDBD     DDDD',
    '       DDDDDDDD'
  ],
  // Rammer, one armored wedge with two engines.
  [
    '          DDDDDDDKD',
    '         DDWWWWWWWWD',
    '         DBSWWWWWWWWDD',
    '         DDDDWWWWWWWWD',
    '         DDDDBBDDDAAAKWWWWWWWWWWWWWD',
    '         DDDKADYYDAAADHWWWWWWWWWWWWWD',
    '   DDDDDDKDDDBBBBBBBBHHWWWWWWWWWWHHHDDD',
    '  DDWWWWWWDDDBBBBBBBBKBBBBDAAAAAABDDDWWDDDD',
    ' DDDDWWWWWWSDDDDDDDDDDDDDDDBAAAAAAADDHHDWWW',
    'DAADKAAAAAASDAAAADDAAAAAAAADBAAAAAAADDSDHHHDDDD',
    'DBBDDBDDDDBDDAAAADDAAAAAAAAABBAAAAAAAAADSHHDWWWD D',
    'DBBDDBYYYYBDKAAAADDAAAAAAAAAABBAAAAAAAAABDDDHHDDWWD',
    'DDBDDBYYYBBDDAAAADDAAAAAAAAAAADBAAAAAAAAAAAADDDDHWDDDD',
    'DDDDDBBBBBBDDBBBBDDABBBBBBBBBBBDBAAAAAAAAAAAAAASHHDDWWD',
    ' DDDDDDDDDDDKDDDDDDDDDDDDDDDDDDDDBAAAAAAAAAAAAAADDKHHHD',
    ' DDDDDDDDDDDKAAAAAAAAAAAAAAAAAABBBBAAAAAAAAAAAAAAAAADDDDK',
    '   DDDDDDDDDDAAAAABBYYDYDDYYDAAAABBBBBBBBBBBABBBAAAAAAAADD',
    '   DWWWWWWDKKAAAAABBBBBRBBBBBAAABBAAAAAAAAAAAAAAABBAADBBDD',
    ' DDDWWWWWWWDDAAAAAAAAAAAAAAAAAABBAAAAAAAAAABBBBBBBBDHHDDD',
    'DDADKAAAAAADDBBBBBBBBBBBBBBBBBDBAAAAAAAABBBBBBBBDDDDHWD',
    'DBBDDBDDDDBDDDDDDDDDDDDDDDDDDDBAAAAAAABBBBBBDDDHHWKKHHK',
    'DBBDDBYYYYBDDAAAAABDDAAAAAAAABAAAAAABBBBBBBBHHDDHWDDDD',
    'DBBDDAYYYYBDDAAAAAADDAAAAAAABAAAAABBBBBBDDDDHWWDDSK',
    'DDDDKBBBBBBDDAAAAAADDAAAAABBAAAABBBBBDDDHHHDHHHDDD',
    'DDDDDDDDDDDDDBBDDDDDDBBBBBDBBBBBBBBBHHHDHWWDDDD',
    ' DDDDDDDDDDDDDDDDDDDDBDDDDDBBBBBBDDDHWWDDHH',
    '   DDDDDDDDDDDDDDDDDKBYRRBDDBBBBDDDDHHWD DD',
    '               DDDDDDBAAABBDDDDDDDDDDDD',
    '               DDDDDDBBBBBBDDDDDDDDD',
    '                DDDDDBBBBBDDDDDDDDD',
    '                  DDDDDDDDDDDDDD'
  ],
  // Jammer under a mast and a dish.
  [
    '                Y',
    '                Y',
    '                S',
    '                S',
    '                K',
    '                S',
    '                WK              KWWK',
    '                WK             WWSHHS',
    '                WK            KWWHHHHH',
    '                WK           KSWWHHHHHH',
    '                WK    K      SSWSHHHHHHK',
    '                AK    KK     SSWSHHHHHHH',
    '                AK    KK    KSSWWHHHHHHHK',
    '                AK    KK    KSSWWHHHHHHHHKHHW',
    '                AK    KK    KSSSWHSSHHHHHHHHH',
    '                AK    KK     SSSWWSSHHSHHK K',
    '                AK    WK     KSDDWSSSHHHHK',
    '               KKK    WK     KDDDWWSHHHHHH',
    '               WWWK   AK     SKDDDWHHHHHHH',
    '               SSSK   AK     SSDDDDWHHHHHH',
    '       K      KSSSK  KWK    KSSDDDDWWHHHHH',
    '       WWWWWWWWKSSK  SBWK   KDDDDDDDWWWHHK',
    '     KKAAAAAAWWWWWKWWKWWK  SSSASSKKDDKWWK',
    '     AAAAAAAAAWWWWWWWWWWWKKKSHHHSK',
    '  KHHSSAAAAAAAAAAAABAAAAWWWWWKSHHSK',
    ' KHHHDSDDSDSSSAAAAAAAAAAAAASWWWWWWWWW',
    'KHHHHDSSSSSSSSBBBBBBAAAAAAAAAAAADDBBWKKKKKKKKKKK',
    'KHHHHDSSSSSSSSBBBBBBBBAAAAAAAAAAAAAAAWWWWWWWWWWWK',
    'KSHHHDSSSSSSSSBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAK',
    'KSHHHDSSSSSSSSBBBBDDSSSSSSSSSSSSSSSSSAAAAAAAAAAAAAWWWWW',
    'KSHHHDSSSYRYSSBBBBDDVVVVDDVVVSSVVVVSSBBBBBBBBBDDBKDKKDDK',
    'KSHHHDSSSYRYSSBBBBDDSVVSDDVVVDDDVVSDDBBBBBBBBBYYDYYBBBD',
    'KSHHHDDDDDDDDDBBBKDDDDDDDDDDDDDDDDDDBBBBBBBBBBBDDDKDBK',
    ' KHHHDDDDDDDDDBBBBBBBBBBBBBBBBBBBBBBBBBBDDDDDDDKDK',
    '  KKKDDDDDDDDDBBBBBBBBBBBDKDDDDDDDDDDDDDDDDDDDK',
    '     KDDDDDDDDKKKBBBBBBKDDDDDDDDDKDDDDDDDDDDD',
    '        KDDDSSSSSDBBBBBDDDDDDDDDD',
    '        KDDDSSSSSSDDDDDDDDK  D',
    '        KDDDSSSSSSDDDDDDDK',
    '             SSSSSKDDDDDK'
  ],
  // Fortress, two decks of guns behind a blunt bow.
  [
    '              KKKK',
    '             KAAAWWHHHHK    KWWK',
    '             KAAABHK       ABBWHHHHK   KWWWSKHH',
    '             KBBBKKK       KBDHK       KBHHK',
    '        KK KKDDSSSSSK      KSSSSK      KKSSKK',
    '       KHHAWWWWWWWWWWWK   AAAAAAAK    KAAAAAAK',
    '       AAAAAAAAAAAAWWWWWWWWWWWWWWWWWWWWWWWWWWWWK',
    '    KKKDRBBBBBBBAAABWWWWWWWWWWWWWWWWWWWWWWWWWWWWKKKKKK',
    '   KHAAARBBBBBBBBAAABDWWWWWWWWWWWWWWWWWWWWWWWWWWSSHWWWK',
    '   SDAAAABBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASSWWWWWW',
    ' HHSSSSSSBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASSWWWDSSWW',
    'SHHDSSSSSBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASSWWWSSSDW',
    'SHHDSSSSSDSDDDDDDDDDDDDDDDDDAAAAAAAAAAAAAAAAADSWWWSSSYDWK',
    'SHHDSSSSSDSSYYDYDYYSSSSSSSSSDAAAAADKDDDDDDDDDSSWWWSYSSDDW',
    'DDHDSSSSSDSSDDDDDDDSSSSSSSSSSDABAKDYYYYDYYSSDSSWWWSSSSSDW',
    ' KHDDDDDKADDDDDDDDDDDDAADSSSSSAAAADDDDDDDDSSDSSWWWSSSSDKK',
    '  KDDDDAAAAAAAAAAAAAAAAAAASSSSAAAAAAAAAAAAAASSWWWSYSSHHWH',
    '    DDDAAAAAAAAAAAAAAAAAAAADSSAAAAAAAAAAAAAAKSWWWSSSSHHWWK',
    '     DDDADDDAAADADAADDAAAAADDDAAAAAAAAAAAAAAKSHHWSSSSHHHWK',
    '    KDKSSSSSSSSSSSSSSSSAAWWWWWWWWWWWWWWWWWWWSSHHHSYSSHHHWK',
    ' KKKSSSDSSSSSSSSSSDSSSSSDWWWWWWWWWWWWWWWWWWWKSHHHSYSSHHHWK',
    'KHHSSSSSSSSSSSYYDYYYYSSDBBBBBBBBBBBBBBBBBBBBKSHHHSSSSHHHHK',
    'SHHDSSSSSSSSSSSSSSSSSSSBBBBBBBBBBBDDDDDDDDDDKSHHHSYSSHHHH',
    'SHHDSSSSSSSSSSSSSSSSSSDBBBBBBBBBBBDYYDYDYYSSDSHHHDYDSDKKK',
    'SHHDSSSSSAAAAAAAAAAAAAABBBBBBBAAAADDDDKDDDDSDSSHHWSSSSSDW',
    'DDHDSSSSSAAAAAAAAAAAAAABBBBBBBAAAAAAAAAAAAAAASSHHWSYSDDDW',
    ' KHDSSSSSAAAAAAAAAAAAAABBBBBBBAAAAAAAAAAAAAAASSHHWKSDYDW',
    '  KKDDAAAAAAAAAAAAAAAAABBWWWWWWWWWWWWWWWWWWWWDSDHHWSSDDW',
    '    DDAAAAAAAAAAAAAAAAABBWWWWWWWWWWWWWWWWWWWWWKDHHWKSSSW',
    '    KDBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBDDHHWWWWK',
    '    DDBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBDDHHHWWW',
    '    DDDDKSDDSSDBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBDDHHWW',
    '    DDDDDSSSSSDDDDDDDDDDDDDDDDDBBBBBDDDDDDDDDBBBBBDSK',
    '     KDDDSSSSSDDDDDDDDDDDDDDDDDKBBKDDDDDDDDDDKBBKKDSK',
    '      DDDSSSSSDDDD DDDDDDDDDDKDDKKKDDDKDDDDDK',
    '         K             DDDDD'
  ],
  // Boarding pod with open claws.
  [
    ' WWH          WHH',
    '  HABH      WHABS',
    '   HBBSWWWWHWHAAS',
    '   SBBWWWHAAHAHHSS',
    '  WHWAAAAAAHHHHHH',
    ' WHAHHHAAHHSSWHWWH',
    'DSAHOOOHAHSSWWHWWHHH',
    'DRASOOOSABSSSHHSHHSS',
    ' SHABSSSABBBBSSSD',
    '  SHBBBBBBDDSSD',
    '   HABSDDDDDSSHH',
    '  HBBS SSSSS SHBBH',
    ' HBBS         SHBBS',
    ' SSD            SSD'
  ],
  // Stalker, a dark blade. A red edge lifts it off the night.
  [
    '        HHH',
    '       HSSSH',
    '      HSSSSSHHH',
    '    HHSSSDDDSSSHHHHH    HHH',
    '  HHSSSDDDDDSSSSSSSSHHHHHHH',
    'DSSSDDDDDDSSSSDDDDDSSSSRSHHSSS',
    ' SDDDDDDDDDDDDDDDDDDDSSSSSSDD',
    '   SSDDDDDDDDDDSSSSSSSSSDDD',
    '     SSSSDDDDSSSSDDDDD',
    '       SDDDSSSSD',
    '       DDDD'
  ],
  // Drone of a carrier.
  [
    'RHH',
    ' SAAAH',
    'DAAAACCW',
    ' SBBBH',
    'RHH'
  ]
];
const paints=[
  ['#29eaff','#118bb6'],['#ffb226','#c7551f'],['#b28bff','#6753c4'],
  ['#41f1b3','#118c81'],['#ff8bdf','#ab4393'],['#ff465b','#99243f'],['#ffa048','#aa4b34'],
  ['#86a9ff','#3f5cc0'],['#c3f04f','#5c9a34'],['#d9a271','#8c5a3e'],
  ['#ff7a3d','#a8401f'],['#ff6fae','#a03368'],['#ff465b','#99243f'],['#ff465b','#99243f'],
  ['#ff465b','#99243f'],['#ff465b','#99243f'],['#ff465b','#99243f'],['#ff9a3d','#a34a1c'],['#ff465b','#99243f'],
  ['#ff8bdf','#ab4393']
];
const textures=new Map();
// A hit lights the hull up, and its lines stay visible.
const paler=color=>'#'+(color.length>4?color.slice(1):[...color.slice(1)].map(d=>d+d).join('')).match(/../g)
  .map(v=>Math.round(parseInt(v,16)*.35+255*.65).toString(16).padStart(2,'0')).join('');
function hullTexture(id,elite=false,flash=false){
  const key=[id,elite,flash].join('/');
  if(textures.has(key))return textures.get(key);
  const rows=hulls[id], surface=document.createElement('canvas');
  surface.width=Math.max(...rows.map(s=>s.length))+2;surface.height=rows.length+2;
  const g=surface.getContext('2d');
  const [A,B]=paints[id];
  const colors={A,B,D:'#191633',S:'#434370',H:'#9daacc',W:'#fff9e9',R:elite?'#ffcd42':'#ff5746',
    C:'#87ffff',G:'#087699',O:'#ffe14d',Y:'#ffbf45',V:'#9464fd',K:'#0c0824'};
  for(const border of [true,false]){
    rows.forEach((line,y)=>[...line].forEach((ch,x)=>{
      if(ch===' ')return;
      g.fillStyle=border?id===18?'#ff5566':'#0c0824':flash?paler(colors[ch]):colors[ch];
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
// A line of light around a hull, one pixel away from it
function auraTexture(id,color,dashed){
  const key=['aura',id,color,dashed].join('/');
  if(textures.has(key))return textures.get(key);
  const sprite=hullTexture(id),w=sprite.width+6,h=sprite.height+6,surface=document.createElement('canvas');
  surface.width=w;surface.height=h;
  const g=surface.getContext('2d'),pixels=sprite.getContext('2d').getImageData(0,0,sprite.width,sprite.height).data;
  const near=(x,y,far)=>{
    for(let j=-far;j<=far;j++)for(let i=-far;i<=far;i++){
      const u=x-3+i,v=y-3+j;
      if(Math.abs(i)+Math.abs(j)<=far+1&&u>=0&&v>=0&&u<sprite.width&&v<sprite.height&&pixels[(v*sprite.width+u)*4+3])return true;
    }
  };
  g.fillStyle=color;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!near(x,y,2)&&near(x,y,3)&&!(dashed&&(x+y)%6>3))g.fillRect(x,y,1,1);
  textures.set(key,surface);
  return surface;
}
// Where the engines sit, in pixels from the middle of the hull. A stalker shows none.
const nozzles={4:[-5,0,5],14:[-5,5],15:[9],16:[-6,5],18:[]};
const isBoss=id=>id>13&&id<17;
// A raider has the pixels of a new ship, and every special enemy those of an upgraded one.
const hullScale=id=>id===5?4:5;
function drone(x,y){
  const sprite=hullTexture(19),w=sprite.width*3,h=sprite.height*3;
  c.drawImage(sprite,Math.round(x-w/2),Math.round(y-h/2),w,h);
}
function ship(id,x,y,z,blink=false,engine=true){
  const elite=engine&&id!==5&&id!==6&&id<10&&z>6;
  const foe=id===5||id>9,sprite=hullTexture(id,elite,blink);
  const scale=!engine?Math.min(5,Math.floor(164/sprite.width)):foe?hullScale(id):id===6||elite?5:4;
  const w=sprite.width*scale,h=sprite.height*scale;
  c.save();
  c.translate(Math.round(x),Math.round(y));
  if(foe)c.scale(-1,1);
  if(engine){
    const t=reduced?0:performance.now()/72+x*.017;
    const jet=foe?'#ff4164':'#36e7ff';
    const wide=isBoss(id)?4:2;
    for(const dy of nozzles[id]||[0]){
      const tail=-Math.floor(w/2)+2*scale;
      const length=(5+Math.round(1.7*Math.sin(t+dy)))*scale;
      const cy=dy*scale;
      c.globalAlpha=.38;box(tail-length*1.6,cy-scale*wide/2,length*1.6,scale*wide,jet);
      c.globalAlpha=1;box(tail-length,cy-scale*wide/2,length,scale*wide,jet);
      box(tail-length*.65,cy,length*.65,scale*wide/2,'#fff');
    }
  }
  c.drawImage(sprite,-Math.floor(w/2),-Math.floor(h/2),w,h);
  c.restore();
}
