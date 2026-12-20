import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let db;
try {const Database=require('better-sqlite3');db=new Database(':memory:')}
catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;const {DatabaseSync}=await import('node:sqlite');db=new DatabaseSync(':memory:')}
import {quiz48} from '../src/services/quiz48.mjs'
const game=quiz48(db)
assert.equal(game(1,{op:'start',mode:'fake'}),null)
for(const mode of ['rp','stage','mix','rp']){
 let d=game(1,{op:'start',mode})
 const qs=new Set()
 assert.equal(game(1,{op:'start',mode}),null)
 assert.equal(game(2,{op:'state'}).run,undefined)
 for(let n=0;n<10;n++){
  assert.equal(d.n,n)
  assert.equal(new Set(d.options).size,3)
  assert.equal(d.answer,undefined)
  qs.add(d.question)
  assert.equal(quiz48(db)(1,{op:'state'}).question,d.question)
  const move={op:'answer',n,choice:0,run:d.run,score:500}
  assert.equal(game(2,move),null)
  assert.equal(game(1,{...move,choice:3}),null)
  const next=game(1,move)
  assert.equal(next.score,d.score+Number(d.options[0]===next.feedback.answer))
  assert.equal(game(1,move),null)
  d=next
 }
 assert.equal(qs.size,10)
 assert.equal(d.run,undefined)
 assert(d.records[mode].best>=d.score&&d.records[mode].best<=10)
}
assert.equal(game(1,{op:'state'}).records.rp.games,2)
const listeners={},root={buttons:[],set innerHTML(v){this.html=v;this.buttons=[]},append(b){this.buttons.push(b)}}
const document={addEventListener(k,f){listeners[k]=f},createElement(){return {}}}
const panel={querySelector:()=>root,live:()=>true,note(){}}
const window={PunkCore:{S:{user:{id:9}},esc:String},PunkArena:{panel:()=>panel},PunkAPI:{post:async(path,b)=>({data:game(9,b)})}}
vm.runInNewContext(readFileSync('js/v4.js','utf8'),{window,document})
const open=async()=>{
 listeners.click({target:{closest:()=>({dataset:{},closest:()=>null,hasAttribute:k=>k==='data-quiz4'})}})
 await new Promise(resolve=>setImmediate(resolve))
}
await open()
assert.equal(root.buttons.length,3)
await root.buttons[0].onclick()
for(let i=0;i<10;i++){
 if(i===4)await open()
 assert(root.html.includes('Soal '+(i+1)+'/10'))
 await root.buttons[0].onclick()
 assert.equal(root.buttons.length,1)
 await root.buttons[0].onclick()
}
assert(root.html.includes('HASIL TERAKHIR'))
db.close()
console.log('OK V4.8 quiz UI, isolation, replay, resume, 3 modes, records')
let dialog,draws=0
const node=tag=>({tag,children:[],style:{setProperty(){}},append(...x){this.children.push(...x)},prepend(x){this.children.unshift(x)},replaceChildren(...x){this.children=x},setAttribute(k,v){this[k]=v},showModal(){dialog=this;this.open=true},close(){this.open=false;this.onclose()},remove(){},getContext(){return {drawImage(){draws++}}},set src(v){queueMicrotask(()=>this.onload())}})
const win={}
vm.runInNewContext(readFileSync('js/story41.js','utf8'),{window:win,document:{createElement:node,body:node('body'),addEventListener(){},removeEventListener(){}},performance,queueMicrotask,setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){}})
win.viewer41([{mine:true,community:true,media:'image/jpeg',text:'Halo',expires:Date.now()+80000},{mine:true,peer:'B',text:'Pesan',expires:Date.now()+80000}],0,async()=> 'image')
await new Promise(resolve=>setImmediate(resolve))
const [bars,head,stage,cap,foot]=dialog.children
assert.equal(draws,1)
assert.deepEqual(stage.children.map(x=>x.tag),['canvas','img'])
assert.equal(cap.textContent,'Halo')
assert.equal(head.children[1].children[1].textContent,'Semua warga')
head.children[2].onclick()
assert.equal(head.children[2]['aria-label'],'Putar')
foot.children.at(-1).onclick()
assert.equal(dialog.children[2].className,'type48')
assert.equal(dialog.children[1].children[1].children[1].textContent,'Untuk @B')
dialog.children[4].children.at(-1).onclick()
assert.equal(dialog.open,false)
console.log('OK V4.8 Story photo backdrop, audience, pause, navigation, text, close')
