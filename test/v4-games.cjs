const assert=require('assert/strict'),vm=require('vm'),fs=require('fs');
const clicks=[],calls=[],frames=[],waits=[];
function el(){let nodes={};return {querySelectorAll(){return this.toys??=Array.from({length:4},()=>el())},after(){},style:{setProperty(){}},isConnected:true,classList:{contains:()=>true,add(){},remove(){}},children:[],append(x){this.children.push(x)},setAttribute(){},querySelector(q){return nodes[q]??=el()}}}
let root;
global.window=global;
global.PunkCore={S:{},esc:String,sheet(){root=el()}};
global.PunkAPI={post:async(url,data)=>{calls.push({url,data});return {sessionId:'ses',resultText:'OK'}}};
global.document={getElementById:()=>root,addEventListener:(type,f)=>{if(type==='click')clicks.push(f)},createElement:el};
global.requestAnimationFrame=f=>frames.push(f);
for(const f of ['state','lobby','games-core','games-extra','yard36'])vm.runInThisContext(fs.readFileSync('js/arena/'+f+'.js','utf8'));
const A=PunkArena;
A.regTimeout=(f,t)=>waits.push(f);
A.loadArenaState=()=>{};
const click=selector=>clicks.forEach(fn=>fn({target:{closest:q=>selector===q}}));
const panel=()=>root.querySelector('.a35play');
(async()=>{
click('[data-act="mem-tier"]');await Promise.resolve();
const cards=panel().querySelector('.a35cards').children;assert.equal(cards.length,12);
while(waits.length)waits.shift()();
let other=cards.find(c=>c.innerHTML!==cards[0].innerHTML);cards[0].onclick();other.onclick();waits.shift()();
for(const c of cards.sort((a,b)=>a.innerHTML.localeCompare(b.innerHTML)))c.onclick();
waits.shift()();await Promise.resolve();
assert.equal(calls.length,2);assert.equal(calls[1].data.result.score,207);
for(const success of [true,false]){
await A.startFishingCast('pinggir');waits.shift()();
let t=performance.now(),n=0;
const btn=panel().querySelector('button');btn.setPointerCapture=()=>{};
while(frames.length&&n++<1500){
 const x=parseFloat(panel().querySelector('.a35meter b').style.left)||50;
 const target=parseFloat(panel().querySelector('.a35meter i').style.left)+19;
 if(success&&x<=target)btn.onpointerdown({pointerId:1});else btn.onpointerup();
 frames.shift()(t+=30);
}
assert.equal(calls.at(-1).data.result.caught,success);await Promise.resolve();
}
click('[data-reaction]');for(let j=0;j<5;j++){waits.shift()();panel().querySelector('.react36').onclick()}
assert.match(panel().querySelector('h2').textContent,/Rata-rata/);
console.log('OK Memory, fishing win/loss, reaction 5 rounds');
})();
