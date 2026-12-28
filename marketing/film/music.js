// Generates the film's music with ElevenLabs. Section lengths come from the film's timeline.
//   ELEVENLABS_API_KEY=... node marketing/film/music.js take-a
const fs=require('node:fs'),path=require('node:path');
const outDir=process.env.FILM_OUT||path.join(__dirname,'..','..','dist','film');
const line=JSON.parse(fs.readFileSync(path.join(outDir,'timeline.json')));
const at=Object.fromEntries(line.marks);
const base=['instrumental','retro space synthwave','analog arpeggio','warm analog bass','120 BPM','A minor'];
const sections=[
  ['Intro','open',['sparse','single soft arpeggio','low drone','curious','no drums']],
  ['Groove','jackpot',['drums enter','steady driving bassline','confident','bright synth lead']],
  ['Tension','fork',['darker','muted kick','pulsing low bass','suspense','sparse lead']],
  ['Drive','blackout',['full drums','urgent arpeggio','rising energy']],
  ['Breakdown','final',['drums drop out','held low note','quiet clock-like pulse','high stakes']],
  ['Build','keep',['fast drums','rising synth riser','danger','ends abruptly']],
  ['Break','lost',['near silence','single low pulse','no drums']],
  ['Climax','send',['biggest section','full drums','soaring synth lead','heroic']],
  ['Outro','outro',['triumphant resolve','major lift','drums stop','long final chord ringing out']]
];
const chunks=sections.map(([name,from,styles],i)=>{
  const end=i+1<sections.length?at[sections[i+1][1]]:at.end+1;
  return {text:`[${name}]`,duration_ms:Math.round((end-at[from])*1000),
    positive_styles:[...base,...styles],negative_styles:['vocals','lyrics','spoken word','lo-fi noise'],context_adherence:'high'};
});
(async()=>{
  const key=process.env.ELEVENLABS_API_KEY;
  if(!key)throw Error('Set ELEVENLABS_API_KEY');
  const response=await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192',{
    method:'POST',headers:{'xi-api-key':key,'content-type':'application/json'},
    body:JSON.stringify({model_id:'music_v2',composition_plan:{chunks}})});
  if(!response.ok)throw Error(response.status+' '+(await response.text()).slice(0,600));
  const file=path.join(outDir,'music-'+(process.argv[2]||'take')+'.mp3');
  fs.writeFileSync(file,Buffer.from(await response.arrayBuffer()));
  console.log(file,chunks.map(c=>c.text+' '+c.duration_ms).join(', '));
})().catch(e=>{console.error(e.message);process.exitCode=1});
