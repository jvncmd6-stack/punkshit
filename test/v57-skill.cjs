const assert=require('assert/strict');
const fs=require('fs');
const vm=require('vm');
const callbacks=[],calls=[],frames=[],waits=[],results=[];
function node(){
 const nodes=new Map();
 return {
  querySelector(key){if(!nodes.has(key))nodes.set(key,node());return nodes.get(key)},
  children:[],append(child){this.children.push(child)},attrs:{},dataset:{},style:{setProperty(){}},
  setAttribute(key,value){this.attrs[key]=value},focus(){this.focused=true},setPointerCapture(){}
 };
}
let panel;
const A={lake:'',fish:'',colors:['a','b','c','d','e','f'],icon:n=>'symbol-'+n,
 panel(title,html){
  panel=node();
  Object.assign(panel,{title,html,live:()=>true,wait:(fn,at)=>waits.push({fn,at}),note(t){this.status=t;}});
  return panel;
 },
 finish(p,id,result){results.push({kind:'api',id,result})},
 end(p,text){results.push({kind:'local',text})}
};
const api={post:async (route,body)=>{calls.push({route,body});return {sessionId:'session',biteDelayMs:1000,tensionDifficulty:0}}};
let now=1;
const fake={window:{PunkArena:A,PunkAPI:api},document:{hidden:false,createElement:node,addEventListener:(e,fn)=>callbacks.push(fn)},performance:{now:()=>now},requestAnimationFrame:fn=>frames.push(fn)};
for(const path of ['games-core','games-extra'])vm.runInNewContext(fs.readFileSync('js/arena/'+path+'.js','utf8'),fake);
const tick=()=>{now+=30;frames.shift()(now)};
const flush=()=>{while(waits.length)waits.shift().fn()};
const click=selector=>callbacks.forEach(fn=>fn({target:{closest:x=>x===selector}}));
(async()=>{
 await A.startFishingCast('pinggir',{practice:true});
 assert.equal(calls.length,0);
 flush();
 const reel=panel.querySelector('button'),meter=panel.querySelector('progress'),pause=panel.querySelector('[data-fish-pause57]'),toggle=panel.querySelector('[data-fish-toggle57]');
 pause.onclick();tick();tick();
 assert.equal(meter.value,undefined);
 assert.equal(reel.disabled,true);
 pause.onclick();
 toggle.onclick();reel.onclick();assert.equal(toggle.attrs['aria-pressed'],'true');tick();
 reel.onclick();
 for(let i=0;frames.length&&i<1600;i++){
   const marker=Number.parseFloat(panel.querySelector('.a35meter b').style.left)||50;
   const target=(Number.parseFloat(panel.querySelector('.a35meter i').style.left)||31)+19;
   if(i===0)toggle.onclick();
   if(marker<target)reel.onpointerdown({pointerId:1});
   else reel.onpointerup();
   tick();
 }
 assert.equal(calls.length,0);
 assert.match(results.at(-1).text,/Berhasil/);
 assert.equal(results.at(-1).kind,'local');

 click('[data-mem-practice57]');
 const grid=panel.querySelector('.a35cards'), cards=grid.children, peek=panel.querySelector('[data-memory-peek57]');
 assert.equal(cards.length,12);
 assert.equal(calls.length,0);
 assert.equal(peek.disabled,true);
 flush();assert.equal(peek.disabled,false);
 assert.deepEqual(cards.map(x=>x.attrs['data-position57']),Array.from({length:12},(_,i)=>String(i+1)));
 cards[0].onkeydown({key:'ArrowRight',preventDefault(){}});
 assert.equal(cards[1].focused,true);
 cards[0].onclick();assert.equal(peek.disabled,true);
 cards.find(c=>c.innerHTML!==cards[0].innerHTML).onclick();
 assert.equal(panel.querySelector('[data-memory-miss57]').textContent,'1 tidak cocok');
 flush();assert.equal(peek.disabled,false);
 peek.onclick();assert(cards.every(c=>c.className==='up'));
 assert.equal(peek.disabled,true);
 flush();assert(cards.every(c=>!c.className));
 for(const card of [...cards].sort((a,b)=>a.innerHTML.localeCompare(b.innerHTML)))card.onclick();
 flush();
 assert.match(results.at(-1).text,/Latihan selesai · 7 langkah · 207 poin/);
 assert.equal(calls.length,0);

 click('[data-act="mem-tier"]');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls[0].body.game,'memory');
 flush();
 for(const card of [...panel.querySelector('.a35cards').children].sort((a,b)=>a.innerHTML.localeCompare(b.innerHTML)))card.onclick();
 flush();
 const result=results.at(-1);
 assert.equal(result.kind,'api');
 assert.equal(result.result.score,216);
 assert.equal(result.result.moves,6);
 assert.equal(result.result.tier,'easy');
 console.log('OK V5.7 Mancing: pause/hold/tap, practice independent; Memory: position/keyboard, mismatch, practice peek, unchanged scorer payload');
})().catch(e=>{console.error(e);process.exitCode=1;});
