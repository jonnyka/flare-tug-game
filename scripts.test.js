const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
// The build joins every script in one scope, where a second function silently replaces the first.
test('no two scripts declare the same function',()=>{
  const files=[...fs.readFileSync('build.js','utf8').matchAll(/read\('([a-z]+\.js)'\)/g)].map(m=>m[1]);
  assert.ok(files.length>10);
  const owner={};
  for(const file of files)for(const [,name] of fs.readFileSync(file,'utf8').matchAll(/^(?:async )?function (\w+)/gm)){
    assert.equal(owner[name],undefined,name+' is in '+owner[name]+' and '+file);
    owner[name]=file;
  }
});
