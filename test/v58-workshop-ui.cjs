const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function node(tag='div'){
 return {tagName:tag,isConnected:true,children:[],dataset:{},append(n){this.children.push(n)},replaceChildren(){this.children=[]},setAttribute(){},focus(){},
  querySelector(sel){const m=sel.match(/data-work58="(.+)"/);return m?find(this,n=>n.dataset.work58===m[1]):undefined}};
}
function find(root,fn){if(fn(root))return root;for(const child of root.children){const found=find(child,fn);if(found)return found}}
const root=node(),window={},calls=[],earned={scarf:[],face:[],hat:[],badge:[]};
const patterns=[['frost','ember','pine'],['pine','gold','frost','ember'],['gold','ember','frost','pine','gold']];
let stage=0,done=false,visit=false,phase='open';
const state=outcome=>({owner:'1',phase,unlocks:structuredClone(earned),milestones:{visit:{eligible:true,claimed:visit},titipan:{eligible:false,claimed:false}},game:stage?{session:'sv',stage,total:3,pattern:done?[]:patterns[stage-1],complete:done}:null,outcome});
const api=async b=>{
 calls.push(b);
 if(b.op==='start'){stage=1;done=false;return state('started')}
 if(b.op==='answer'){
  const ok=JSON.stringify(b.sequence)===JSON.stringify(patterns[stage-1]);
  if(!ok)return state('wrong');
  if(stage===3){done=true;earned.scarf=['aurora'];earned.face=['wink'];return state('crafted')}
  stage++;return state('next');
 }
 if(b.op==='claim'){visit=true;earned.hat=['earmuffs'];return state('claimed')}
 return state();
};
const ctx={window,document:{createElement:node}};
vm.runInNewContext(fs.readFileSync('js/snow-workshop58.js','utf8'),ctx);
vm.runInNewContext(fs.readFileSync('js/snow52.js','utf8'),ctx);
const sync=()=>new Promise(resolve=>setImmediate(resolve));
const text=()=>{const walk=x=>[x.textContent||'',...x.children.flatMap(walk)];return walk(root).join(' ')};
const click=async action=>{const b=find(root,n=>n.dataset.work58===action);assert(b,'missing '+action);assert(!b.disabled,action+' disabled');b.onclick();await sync()};
(async()=>{
 window.SnowWorkshop58.mount(root,api,{owner:'1'});await sync();assert.match(text(),/Kirim satu kado simbolis/);
 await click('start');assert.match(text(),/Ronde 1 \/ 3/);
 await click('reveal');assert.match(text(),/❄ Es ✦ Bara ▲ Cemara/);
 assert.equal(find(root,n=>n.dataset.work58==='cue-frost'),undefined);
 await click('reveal');assert(!text().includes('❄ Es ✦ Bara ▲ Cemara ·'));
 await click('cue-gold');await click('cue-ember');await click('cue-pine');await click('check');
 assert.match(text(),/Belum cocok/);assert.match(text(),/Ronde 1 \/ 3/);
 for(const pattern of patterns){
  await click('reveal');await click('reveal');
  for(const cue of pattern)await click('cue-'+cue);
  await click('check');
 }
 assert.match(text(),/Syal Aurora dan ekspresi Kedip terbuka/);
 await click('claim-visit');assert.match(text(),/Sudah diklaim/);assert.equal(calls.at(-1).milestone,'visit');
 const art=window.scene52({hat:'earmuffs',face:'wink',scarf:'aurora',badge:'lantern'});
 for(const v of ['earmuffs','wink','aurora','lantern'])assert.match(art,new RegExp('58="'+v+'"'));
 const parts={},box={querySelector:k=>parts[k]??={}};
 let saved;
 const get=window.build52(box,{phase:'open',look:{hat:'kupluk',face:'tenang',scarf:'ceri',badge:'none'}},async v=>saved=v,()=>{});
 const choose=key=>parts['.build52'].onclick({target:{closest:()=>({hasAttribute:()=>false,dataset:{zone59:key}})}});
 const go=(attr,key,value)=>parts['.build52'].onclick({target:{closest:()=>({hasAttribute:x=>attr===x,dataset:{part:key},value})}});
 choose('scarf');
 assert.match(parts['.build52'].innerHTML,/Aurora · Terkunci/);
 assert.doesNotMatch(parts['.build52'].innerHTML,/value="aurora"/);
 await go('data-preview59');
 assert.match(parts['.art52'].innerHTML,/data-scarf58="aurora"/);
 await go('', 'scarf','aurora');
 await go('data-save52');assert.equal(saved.scarf,'ceri');
 get.updateWardrobe(earned);assert.match(parts['.build52'].innerHTML,/value="aurora"/);
 await go('', 'scarf','aurora');
 await go('data-save52');assert.equal(saved.scarf,'aurora');
 phase='closed';window.SnowWorkshop58.mount(root,api,{owner:'1'});await sync();
 assert.match(text(),/Workshop sudah tutup/);assert(!find(root,n=>n.dataset.work58==='start'));
 console.log('OK V5.8 Workshop UI: 3 rounds, hide, wrong/retry, craft, milestone, locked wardrobe and closed state');
})().catch(e=>{console.error(e);process.exitCode=1});
