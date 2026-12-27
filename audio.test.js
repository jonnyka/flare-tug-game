const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {stalkers,skiffDue}=require('./fleet');

function harness(){
  const handlers={},storage=new Map(),plays=[];
  const param=()=>({setTargetAtTime(v){this.value=v}});
  function node(){
    return {gain:param(),frequency:param(),threshold:param(),ratio:param(),knee:param(),
      connect(to){return to}};
  }
  class Context {
    currentTime=1;
    createGain=node;
    createBiquadFilter=node;
    createDynamicsCompressor=node;
    decodeAudioData(data){return Promise.resolve(Buffer.from(data).toString())}
    createBufferSource(){
      return {...node(),playbackRate:param(),start(){plays.push(this.buffer)},stop(){}};
    }
  }
  const clips={};
  for(const file of fs.readdirSync('audio')){
    if(!file.endsWith('.mp3'))continue;
    const id=file.slice(0,-4);
    clips[id]=Buffer.from(id).toString('base64');
  }
  const env={window:{AudioContext:Context},AudioContext:Context,atob,audioClips:clips,stalkers,skiffDue,
    document:{addEventListener(key,fn){handlers[key]=fn}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  const sound=vm.runInNewContext(fs.readFileSync('audio.js','utf8')+'\nsound',env);
  return {sound,plays,unlock:handlers.click};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('one offline music loop, with tactical warnings on the relevant waves',async()=>{
  const {sound,plays,unlock}=harness();
  assert.deepEqual(plays,[]);
  unlock();unlock();
  for(let wave=1;wave<=9;wave++){sound.forecast({wave,routes:[null,null]});await flush()}
  assert.deepEqual(plays,['orbit','pod','ram','stalker','jam','shield']);
  plays.length=0;
  for(const [wave,route] of [[5,2],[4,0],[6,2]]){sound.forecast({wave,routes:[route,null]});await flush()}
  assert.deepEqual(plays,['stalker','stalker','jam']);
  plays.length=0;
  // The Relay Belt sends a skiff in every wave.
  sound.forecast({wave:5,routes:[0,null]});await flush();
  assert.deepEqual(plays,['pod']);
});
test('launch cancels a stale warning and mute suppresses speech',async()=>{
  const {sound,plays,unlock}=harness();
  unlock();
  sound.forecast({wave:6});sound.launch();
  await flush();
  assert.deepEqual(plays,['orbit']);
  sound.set('muted',true);
  sound.speak('escort');
  sound.set('muted',false);
  sound.speak('breach');
  assert.deepEqual(plays,['orbit','breach']);
});
