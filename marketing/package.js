// Assembles the hackathon package in dist/starfield from the finished film, the deck and the committed source.
//   node marketing/package.js film.mp4 pitch.pdf
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),out=path.join(root,'dist','starfield');
const run=(cmd,args,cwd=root)=>execFileSync(cmd,args,{cwd,stdio:['ignore','pipe','inherit']}).toString();
const [film,pitch]=process.argv.slice(2).map(p=>path.resolve(p));
if(run('git',['status','--porcelain']).trim())throw Error('Commit first. The source archive holds HEAD.');
fs.mkdirSync(out,{recursive:true});

// Entry text with times from the film
const line=JSON.parse(fs.readFileSync(path.join(root,'dist','film','timeline.json')));
const two=n=>String(Math.floor(n)).padStart(2,'0');
const at=Object.fromEntries(line.marks.map(([name,t])=>[name,two(t/60)+':'+two(t%60)]));
const entry=fs.readFileSync(path.join(__dirname,'entry.txt'),'utf8').replace(/\{(\w+)\}/g,(_,name)=>{
  if(!at[name])throw Error('No film mark '+name);
  return at[name];
});
const summary=entry.match(/SUMMARY\n(.*)\n/)[1];
if(summary.length>280)throw Error('Summary has '+summary.length+' characters');
fs.writeFileSync(path.join(out,'flare-tug-entry.txt'),entry);
fs.copyFileSync(film,path.join(out,'flare-tug-demo.mp4'));
fs.copyFileSync(pitch,path.join(out,'flare-tug-pitch.pdf'));
run('node',['marketing/film/subtitles.js',path.join(out,'flare-tug-demo.en.srt')]);

// Archives are built in a temporary folder and then copied over the old ones
run('node',['build.js']);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'flare-package-'));
function zip(target,files,cwd){
  const fresh=path.join(temp,path.basename(target));
  run('zip',['-X','-q','-r',fresh,...files],cwd);
  fs.copyFileSync(fresh,path.join(root,'dist',target));
}
fs.copyFileSync(path.join(root,'dist','Flare Tug.html'),path.join(temp,'index.html'));
zip('starfield/flare-tug-site.zip',['index.html'],temp);
zip('flare-tug-offline.zip',['Flare Tug.html'],path.join(root,'dist'));
run('git',['archive','--format=zip','-o',path.join(out,'flare-tug-source.zip'),'HEAD']);
const files=fs.readdirSync(out).filter(f=>f.startsWith('flare-tug-'));
zip('flare-tug-starfield.zip',files,out);
for(const f of files)console.log(f,Math.round(fs.statSync(path.join(out,f)).size/1024)+' KB');
console.log('Summary',summary.length,'characters');
