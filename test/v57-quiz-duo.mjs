import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {quiz48} from '../src/services/quiz48.mjs';

const db=new DatabaseSync(':memory:'),quiz=quiz48(db);
const first=quiz('a',{op:'start',mode:'rp'});
assert.deepEqual(first.review,[]);
const done=quiz('a',{op:'answer',run:first.run,n:0,choice:1});
assert.equal(done.review[0].choice,first.options[1]);
assert.equal(done.review[0].question,first.question);
assert.equal(done.review[0].n,1);
assert(!done.review.some(entry=>entry.question===done.question));
assert.deepEqual(quiz48(db)('a',{op:'state'}).review,done.review);
assert.deepEqual(quiz('b',{op:'state'}).review,[]);
assert.equal(quiz('a',{op:'answer',run:first.run,n:0,choice:1}),null);
db.close();

const docs={addEventListener(){},getElementById(){return null},createElement:node};
function node(){
 const n={children:[],classList:{add(){}},attrs:{},setAttribute(k,v){this.attrs[k]=v},focus(){},
  append(...x){this.children.push(...x)},replaceChildren(){this.innerHTML=''},querySelector(s){return this.selectors?.[s]}};
 Object.defineProperty(n,'innerHTML',{set(v){
  this.html=v;this.children=[];this.selectors={};
  if(v.includes('<h3'))this.selectors.h3=node();
  if(v.includes('data-duo-reviews57'))this.selectors['[data-duo-reviews57]']=node();
 }});
 return n;
}
let area,livePanel,submitted;
const actor={id:'1'};
const due=Date.now()+600000,r={id:17,kind:'sync',peer:'rio',accepted:true,done:false,expires:due,
 questions:Array.from({length:5},(_,i)=>['Soal '+(i+1),'A'+i,'B'+i])};
const window={
 PunkCore:{S:{user:actor}},ask49:async()=>true,
 PunkArena:{panel(){area=node();const panel={querySelector:s=>s==='.rooms36'?area:node(),live:()=>livePanel===panel,note(){}};livePanel=panel;return panel}},
 PunkAPI:{get:async()=>({data:[submitted?{...r,done:true}:r]}),post:async(_,b)=>{submitted=b;return {data:{ok:true}}}}
};
const source=readFileSync('js/home/moments36.js','utf8').replace(/\n window\.check36\(\);\n\}\)\(\);/,'\n window.testSession57=session;\n})();');
vm.runInNewContext(source,{window,document:docs,queueMicrotask,setInterval:()=>1});
window.testSession57(r);
assert(area.html.includes('RONDE 1 / 5'));
assert.equal(area.children[2].disabled,true);
area.children[1].onclick();
assert.equal(area.children[1].attrs['aria-pressed'],'true');
area.children[2].onclick();
assert(area.html.includes('RONDE 2 / 5'));
area.children[3].onclick();
assert.equal(area.children[1].attrs['aria-pressed'],'true');
area.children[0].onclick();
area.children[2].onclick();
for(let i=1;i<5;i++){area.children[1].onclick();area.children[2].onclick()}
assert(area.html.includes('Periksa pilihan'));
area.selectors['[data-duo-reviews57]'].children[0].onclick();
assert(area.html.includes('RONDE 1 / 5'));
area.children[1].onclick();area.children[2].onclick();
assert.equal(submitted,undefined);
await area.children[0].onclick();
await new Promise(setImmediate);
assert.deepEqual(Array.from(submitted.answers),[1,1,1,1,1]);
assert(area.html.includes('Jawaban lu tersimpan'));
window.PunkCore.S.user={id:'2'};
assert.equal(area.children[0].onclick(),undefined);
console.log('OK V5.7 Quiz persistent authorized review; Duo choices, Back, edit review, confirmation and pending partner');
