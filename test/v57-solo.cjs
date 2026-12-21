const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('js/arena/yard36.js','utf8');
let now=0,frame,peek,root,result,runAgain;
const listeners=new Map(),pending=new Map(),waits=[];
let nextTimer=0,alive=true;
const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]||(()=>{})});
function element(){
 return {style:{},attrs:{},children:[],classList:{add(){},remove(){}},setAttribute(k,v){this.attrs[k]=v},append(...x){this.children.push(...x)},getContext(){return ctx},setPointerCapture(){}};
}
const doc={hidden:false,createElement:element,addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)};
const env={document:doc,Image:class{},Math:Object.create(Math),confirm:()=>true,performance:{now:()=>now},requestAnimationFrame:f=>frame=f,setTimeout:f=>{pending.set(++nextTimer,f);return nextTimer},clearTimeout:id=>pending.delete(id)};
env.Math.random=()=>.5;
env.window=env;
env.PunkArena={panel:(name,html)=>{
 const nodes={},modes=[element(),element()];
 root={live:()=>alive,note:t=>root.noteText=t,html,modes,querySelector:k=>nodes[k]??=element(),querySelectorAll:()=>modes,wait:f=>waits.push(f)};
 return root;
},end:(p,t,again)=>{result=t;runAgain=again}};
vm.runInNewContext(source.replace('reset(1);','reset(1);window.peek=()=>({items,phase,x,y,vx,goal,grip,steady:steadyOn,action,setGoal:(a,b)=>goal={x:a,y:b}});'),env);
const start=key=>listeners.get('click')({target:{closest:q=>q===key}});
function advance(sec){for(let k=0;k<sec*60;k++)frame(now+=1000/60)}
start('[data-vcap]');peek=env.peek;
advance(1);
root.modes[1].onclick();advance(1);
const it=peek().items[0];
peek().setGoal(it.x,it.y);advance(1.6);peek().action();
peek().setGoal(it.x,it.y);advance(1.6);peek().action();advance(1.5);
assert.equal(peek().phase,'carry');
const btn=root.querySelector('.steady57');
btn.onpointerdown({pointerId:6});assert(peek().steady());assert.equal(btn.attrs['aria-pressed'],'true');
peek().setGoal(62,305);advance(.2);assert(Math.abs(peek().vx)<=70);
btn.onpointercancel({pointerId:6});assert(!peek().steady());
root.querySelector('canvas').onkeydown({key:'Shift',preventDefault(){}});assert(peek().steady());
root.querySelector('canvas').onkeyup({key:'Shift'});assert(!peek().steady());
doc.hidden=true;listeners.get('visibilitychange')();const before=peek().x;advance(.4);assert.equal(peek().x,before);doc.hidden=false;
alive=false;frame(now+=17);assert(!listeners.has('visibilitychange'));alive=true;
start('[data-reaction]');
const react=root.querySelector('.react36'),meter=root.querySelector('progress');
react.onclick();assert.equal(meter.value,1);assert.match(root.noteText,/Terlalu awal/);
waits.shift()();assert.equal(react.textContent,'TUNGGU'); // stale first-round callback
waits.shift()();assert.equal(react.textContent,'KETUK');
doc.hidden=true;listeners.get('visibilitychange')();assert.equal(meter.value,1);assert.equal(pending.size,0);
doc.hidden=false;react.onclick();waits.shift()();assert.equal(react.textContent,'KETUK');
now+=200;react.onclick();assert.equal(meter.value,2);
waits.shift()();const timeout=[...pending.values()][0];timeout();assert.equal(meter.value,3);assert.match(root.noteText,/2,5 detik/);
waits.shift()();now+=250;react.onclick();
waits.shift()();now+=350;react.onclick();
assert.match(result,/Rata-rata 267 ms · Median 250 ms · Terbaik 200 ms · 3\/5 sah/);
assert.equal(typeof runAgain,'function');assert.equal(pending.size,0);assert(!listeners.has('visibilitychange'));
console.log('OK V5.7 Claw stabilization, pointer cancellation, hidden pause, Reaction false start, timeout and 5-attempt score');
