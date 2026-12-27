// Writes English subtitles for the spoken lines and key sounds.
//   node marketing/film/subtitles.js out.srt
const fs=require('node:fs'),path=require('node:path');
const outDir=process.env.FILM_OUT||path.join(__dirname,'..','..','dist','film');
const line=JSON.parse(fs.readFileSync(path.join(outDir,'timeline.json')));
const at=Object.fromEntries(line.marks);
const spoken={
  fork:'Fork ahead. Choose our route.',stalker:"Stalker inbound. Guns can't track it. Send an escort.",
  escort:'Escort deployed.',jam:'Blackout incoming.\nEngineer to slot four.',breach:'Hull breached.',
  loss:'Convoy lost.',escape:'Convoy clear. We made it.'
};
const length={fork:2,stalker:3.2,escort:1.2,jam:2.5,breach:1.2,loss:1.2,escape:1.6};
const cues=[[.3,2.8,'[Soft synth arpeggio]'],[at.jackpot,at.jackpot+1.3,'[Jackpot chime]'],
  [at.rewind,at.break-.2,'[Tape rewinds]'],[at.send,at.send+2,'[Music returns at full strength]'],
  [at.block0,at.block0+1.2,'[Interception]'],[at.block1,at.block2+.8,'[Two interceptions]']];
for(const s of line.sounds)if(spoken[s.clip])
  cues.push([s.at,Math.max(s.at+.6,Math.min(s.end??Infinity,s.at+length[s.clip])),spoken[s.clip]]);
cues.sort((a,b)=>a[0]-b[0]);
const stamp=t=>{
  const ms=Math.round(t*1000),pad=(n,w=2)=>String(n).padStart(w,'0');
  return `${pad(Math.floor(ms/3600000))}:${pad(Math.floor(ms/60000)%60)}:${pad(Math.floor(ms/1000)%60)},${pad(ms%1000,3)}`;
};
fs.writeFileSync(process.argv[2],cues.map(([a,b,text],i)=>
  `${i+1}\n${stamp(a)} --> ${stamp(Math.min(b,cues[i+1]?.[0]??at.end))}\n${text}\n`).join('\n'));
