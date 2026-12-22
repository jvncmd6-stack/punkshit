const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const tick=()=>new Promise(r=>setImmediate(r));
let click,opened,query,issue=false,now=Date.now();
const children=[],notes=[],actor={id:'1'};
const panel={live:()=>true,note:x=>notes.push(x),querySelector:s=>s==='.rooms36'?{append:n=>children.push(n)}:{}};
const w={PunkCore:{S:{user:actor}},PunkArena:{panel:()=>panel},PunkAPI:{
 get:async()=>({data:[{kind:'duel',id:42,peer:'mango',expires:now+30000,accepted:false,mine:false}]}),
 post:async(p,body)=>{query=body.op; if(issue)throw Error('offline'); return {data:{owner:'1',items:[{id:'abc',phase:'y',peer:'Nama Warga',mine:true},{id:'def',phase:'x',peer:'Tunggu',mine:false},{id:'ghi',phase:'done',peer:'Hasil',mine:false}]}};}
},tandem51:id=>opened=id,PUNK_CONFIG:{}};
const d={getElementById:()=>null,addEventListener:(type,x)=>{if(type==='click')click=x},createElement:()=>({append(...nodes){this.textContent=nodes.map(n=>n.textContent).join(' · ')}})};
vm.runInNewContext(fs.readFileSync('js/home/moments36.js','utf8'),{window:w,document:d,setInterval(){},Date});
async function run(){
 const t={dataset:{},hasAttribute:k=>k==='data-rooms36'};
 click({target:{closest:()=>t}});await tick();
 assert.equal(query,'list');assert(children.some(n=>/Quick Duel/.test(n.textContent)));
 const row=children.find(n=>/Nama Warga/.test(n.textContent));assert.match(row.textContent,/Giliran lu/);row.onclick();assert.equal(opened,'abc');
 assert(children.some(n=>/Tunggu · Menunggu giliran/.test(n.textContent)));
 assert(children.some(n=>/Hasil · Buka hasil/.test(n.textContent)));
 issue=true;children.length=0;click({target:{closest:()=>t}});await tick();
 assert(children.some(n=>/Quick Duel/.test(n.textContent)));
 assert(notes.some(n=>/Sebagian daftar/.test(n)));
 console.log('OK V6.3 canonical Duo reads all states, opens exact room, keeps healthy source on outage');
}
run().catch(e=>{console.error(e);process.exitCode=1});
