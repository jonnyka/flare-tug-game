const fs=require('node:fs');
const read=name=>fs.readFileSync(name,'utf8');
const picture=name=>'"data:image/png;base64,'+fs.readFileSync(name).toString('base64')+'"';
const clips=Object.fromEntries(fs.readdirSync('audio').filter(file=>file.endsWith('.mp3')).sort()
  .map(file=>[file.slice(0,-4),fs.readFileSync('audio/'+file).toString('base64')]));
const html=read('fleet.html').replace('menu.woff2','data:font/woff2;base64,'+fs.readFileSync('menu.woff2').toString('base64')).replace('url("frame.png")','url('+picture('frame.png')+')').replace('/* game */',()=>
  'const audioClips='+JSON.stringify(clips)+';\n'+read('audio.js')+'\nconst look='+read('look.json')+';\n'+read('fleet.js')+'\n'+read('ships.js')+'\n'+read('save.js')+'\n'+read('career.js')+'\n'+read('bridge.js')+'\n'+read('effects.js')+'\n'+read('scenes.js')+'\n'+read('pause.js')+'\n'+read('captains.js')+'\n'+read('guide.js')+'\n'+read('controls.js')+'\n'+read('titlescene.js')+'\n'+read('title.js')+
  '\ntitlePlate.onload=()=>{art.src='+picture('cockpit.png')+'};\ntitlePlate.src='+picture('menu.png')+';');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/Flare Tug.html',html);
