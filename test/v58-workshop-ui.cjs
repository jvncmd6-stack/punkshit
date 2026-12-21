const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function node(tag='div'){
 return {tagName:tag,isConnected:true,children:[],dataset:{},style:{setProperty(k,v){this[k]=v}},append(n){this.children.push(n)},replaceChildren(){this.children=[]},setAttribute(){},focus(){},
  querySelector(sel){const m=sel.match(/data-work58="(.+)"/);return m?find(this,n=>n.dataset.work58===m[1]):undefined}};
}
function find(root,fn){if(fn(root))return root;for(const child of root.children){const found=find(child,fn);if(found)return found}}
const root=node(),window={},calls=[],earned={scarf:[],face:[],hat:[],badge:[]};
const patterns=[['frost','ember','pine'],['pine','gold','frost','ember'],['gold','ember','frost','pine','gold']];
let stage=0,done=false,visit=false,phase='open',session='sv',dropAnswer=false,offline=false,expireOnAnswer=false;
const state=outcome=>({owner:'1',phase,unlocks:structuredClone(earned),milestones:{visit:{eligible:true,claimed:visit},titipan:{eligible:false,claimed:false}},game:stage?{session,stage,total:3,pattern:done?[]:patterns[stage-1],complete:done}:null,outcome});
const api=async b=>{
 calls.push(b);
 if(offline)throw Error('Offline');
 if(b.op==='start'){stage=1;done=false;return state('started')}
 if(b.op==='answer'){
  if(expireOnAnswer){stage=0;expireOnAnswer=false;throw Error('Sesi kedaluwarsa.');}
  const ok=JSON.stringify(b.sequence)===JSON.stringify(patterns[stage-1]);
  if(!ok)return state('wrong');
  if(stage===3){done=true;earned.scarf=['aurora'];earned.face=['wink'];return state('crafted')}
  stage++;if(dropAnswer){dropAnswer=false;offline=true;throw Error('Koneksi terputus setelah tersimpan.')}return state('next');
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
async function solve(pattern){
 for(let i=0;i<pattern.length;i++){
  const action='socket-'+i;
  for(let turn=0;turn<4&&!find(root,n=>n.children.some(c=>c.dataset.work58===action)&&n.dataset.connected62==='true');turn++)await click(action);
 }
}
(async()=>{
 const workshop=window.SnowWorkshop58.mount(root,api,{owner:'1'});await sync();assert.match(text(),/Kirim satu kado simbolis/);
 await click('start');assert.match(text(),/Ronde 1 \/ 3/);
 assert.match(text(),/Dapur Natal/);
 assert(find(root,n=>n.dataset.work58==='check').disabled);
 await click('socket-0');
 const position=()=>find(root,n=>n.dataset.work58==='socket-0').children.at(-1).style['--turn62'];
 const turned=position();
 await click('refresh');assert.equal(position(),turned,'same active session preserves local rotation');
 await solve(patterns[0]);expireOnAnswer=true;
 await click('check');assert.deepEqual(calls.slice(-2).map(r=>r.op),['answer','view']);
 assert.match(text(),/Sesi lama sudah kedaluwarsa/);assert(!find(root,n=>n.dataset.work58==='check'));
 await click('start');await solve(patterns[0]);
 dropAnswer=true;
 await click('check');assert.match(text(),/Status belum terkonfirmasi/);
 assert(find(root,n=>n.dataset.work58==='check').disabled,'must verify state before attempting another mutation');
 assert.deepEqual(calls.slice(-2).map(r=>r.op),['answer','view']);
 offline=false;await click('refresh');assert.match(text(),/Ronde 2 \/ 3/);
 // Same setup as hub returning to an already-mounted Workshop.
 session='sv-other-device';stage=1;await workshop.refresh();assert.match(text(),/Ronde 1 \/ 3/);
 assert(find(root,n=>n.dataset.work58==='check').disabled,'new remote session resets local switches');
 for(const pattern of patterns){await solve(pattern);await click('check')}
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
 phase='closed';await workshop.refresh();
 assert.match(text(),/Workshop sudah tutup/);assert(!find(root,n=>n.dataset.work58==='start'));
 console.log('OK V5.8 Workshop UI: 3 circuits, visible sockets, rotation, expiry, lost-response recovery, re-entry, craft, milestone and closed state');
})().catch(e=>{console.error(e);process.exitCode=1});
