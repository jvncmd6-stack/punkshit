const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const window={};
vm.runInNewContext(fs.readFileSync('js/snow-roll56.js','utf8'),{window});
const {create}=window.SnowRoll56;
for(const stage of [0,1,2]){
 const g=create(stage);
 assert.equal(g.state().status,'small');
 assert.equal(g.place(),false);
 assert.equal(g.roll(-1000).size,8);
 assert.equal(g.roll(Infinity).size,8);
 assert(g.roll(5000).size<=13);
 while(g.state().size<100)g.roll(80);
 assert.equal(g.state().status,'large');assert.equal(g.place(),false);
 while(g.state().status==='large')g.trim();
 assert.equal(g.state().status,'fit');
 assert.equal(g.place(),true);assert.equal(g.place(),false);
 const placed=g.state().size;
 assert.equal(g.add().size,placed);assert.equal(g.reset().size,placed);
}
const g=create(2);
for(let i=0;i<3;i++)g.add();
assert.equal(g.state().size,23);
assert.equal(g.reset().size,8);
assert.throws(()=>create(3),/tidak tersedia/);
const idx=fs.readFileSync('index.html','utf8');
assert(idx.indexOf('snow-roll56.js')<idx.indexOf('snow52.js'));
assert(idx.includes('snow-roll56.css'));
assert(fs.readFileSync('js/snow52.js','utf8').includes('Rakit langsung tanpa gulir'));
console.log('OK V5.6 Snowman: bounded hold, stage targets, overshoot correction, no double place and optional quick build');
