const fs=require('node:fs');
const read=name=>fs.readFileSync(name,'utf8');
const clips=Object.fromEntries(fs.readdirSync('audio').filter(file=>file.endsWith('.mp3')).sort()
  .map(file=>[file.slice(0,-4),fs.readFileSync('audio/'+file).toString('base64')]));
const html=read('fleet.html').replace('/* game */',()=>
  'const audioClips='+JSON.stringify(clips)+';\n'+read('audio.js')+'\nconst look='+read('look.json')+';\n'+read('fleet.js')+'\n'+read('ships.js')+'\n'+read('save.js')+'\n'+read('career.js')+'\n'+read('bridge.js')+'\n'+read('effects.js')+'\n'+read('scenes.js')+'\n'+read('pause.js')+'\n'+read('captains.js')+'\n'+read('guide.js')+'\n'+read('controls.js')+
  '\nart.src="data:image/png;base64,'+fs.readFileSync('cockpit.png').toString('base64')+'";');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/Flare Tug.html',html);
