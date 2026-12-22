const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('js/memory/memory-box.js','utf8');
const calls=[],roots=[],listeners=[];
let current,photoNode,allow=true,mode='ok',resolveDetail,openedBoard=0;
const timing=Date.UTC(2026,11,25);
const item={id:7,name:'Polaroid <Ken>',at:timing,savedAt:timing+1};
const state={user:{id:'11'}};
const image='data:image/webp;base64,UklGRg==';
const newNode=tag=>{
 const children=[],nodes={};
 return {tag,children,nodes,dataset:{},style:{},textContent:'',innerHTML:'',
  append(...nodes){children.push(...nodes)},replaceChildren(){children.length=0;this.innerHTML=''},
  setAttribute(){},addEventListener(){},focus(){},
  querySelector(k){return nodes[k]??=newNode(k)},
  remove(){this.isConnected=false}};
};
const document={
 activeElement:{isConnected:true,focus(){}},
 body:{appendChild(node){current=node;roots.push(node);node.isConnected=true}},
 createElement(tag){const n=newNode(tag);if(tag==='img')photoNode=n;return n},
 addEventListener(event,fn){listeners.push(fn)}
};
const window={PunkCore:{S:state,esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')},
 board50(){openedBoard++},
 ask49:async()=>allow,
 PunkAPI:{async get(path){calls.push(['get',path]);
   if(path.endsWith('/events')){
    if(mode==='error')throw Error('offline');
    return {owner:'11',items:mode==='empty'?[]:[item]};
   }
   if(path.endsWith('/event?id=7')){
    if(mode==='defer')return new Promise(r=>{resolveDetail=r});
    return {owner:'11',item:{...item,body:'<kenangan>',photo:image}};
   }
   return {items:[],stats:{letters:0,gifts:0},people:[],nextOffset:null};
 },async post(path,body){calls.push(['post',path,body.id]);return {owner:'11',id:body.id,saved:false}}}};
vm.runInNewContext(source,{window,document,URLSearchParams,Intl,Date});
const fire=(dataset,keys=[])=>current.onclick({target:{closest:()=>({dataset,hasAttribute:n=>keys.includes(n)})}});
const main=()=>current.querySelector('[data-mb-main]');
const status=()=>current.querySelector('[data-mb-status]').textContent;
(async()=>{
 await window.PunkMemoryBox.open();
 assert.match(main().innerHTML,/Event · Titipan/);
 assert.equal(calls.length,1);
 await fire({mbFilter:'event'});
 assert.match(main().innerHTML,/Polaroid &lt;Ken&gt;/);
 assert.deepEqual(calls.at(-1),['get','/api/memory-box/events']);
 assert(!main().innerHTML.includes('data:image'));
 await fire({mbEventId:'7'});
 assert.equal(photoNode.src,image);
 assert(!main().innerHTML.includes(image));
 assert.match(main().innerHTML,/&lt;kenangan&gt;/);
 assert.match(main().innerHTML,/Titipan asli tetap/);
 allow=false;
 await fire({},['data-mb-event-remove']);
 assert(!calls.some(([verb])=>verb==='post'));
 allow=true;
 await fire({},['data-mb-event-remove']);
 assert.deepEqual(calls.at(-1),['post','/api/memory-box/event-remove',7]);
 assert.match(main().innerHTML,/Belum ada titipan/);
 assert.match(status(),/Titipan asli tetap/);
 await fire({mbSource:'snowman'});assert.equal(openedBoard,1);
 mode='error';await window.PunkMemoryBox.open('event');assert.match(status(),/belum bisa dimuat/);
 mode='ok';await fire({},['data-mb-event-refresh']);assert.match(main().innerHTML,/data-mb-event-id="7"/);
 mode='defer';const late=fire({mbEventId:'7'}),old=current;
 state.user={id:'12'};
 resolveDetail({owner:'11',item:{...item,body:'RAHASIA_TEST',photo:image}});await late;
 assert(!old.isConnected);
 assert(!old.querySelector('[data-mb-main]').innerHTML.includes('RAHASIA_TEST'));
 console.log('OK V5.8 Trace tab, metadata only, authenticated on-demand image path, snapshot removal, empty/error retry and stale account isolation');
})().catch(e=>{console.error(e);process.exitCode=1});
