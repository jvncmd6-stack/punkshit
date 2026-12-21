const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const at=Date.now(), clicks=[],calls=[], open=[];
const inputs=[
 {key:'gift:g',id:'g',type:'gift',at},
 {key:'letter:l',id:'l',type:'letter',at},
 {key:'birth',date:'10-03',type:'today50',names:'<Rio>',at},
 {key:'idea',type:'idea52',partner:'rio',at},
 {key:'vote',id:'v',type:'poll',title:'Tema',at}
];
const nodes={};
const mock=()=>({parentElement:{setAttribute(){}},dataset:{},classList:{add(){},remove(){}},style:{},innerHTML:'',textContent:'',querySelectorAll:()=>[],isConnected:true});
const state={user:{id:'1',role:'member'},curApp:'markas',curTab:{}};
const document={querySelector:s=>nodes[s]??=mock(),addEventListener(t,f){if(t==='click')clicks.push(f)},querySelectorAll:()=>[],hidden:false};
const window={
 PunkCore:{S:state,esc:x=>String(x).replaceAll('<','&lt;'),openApp:id=>open.push(['app',id])},
 PUNK_CONFIG:{ICONS:{kotak:[],warga:[],sidang:[]}},
 PunkAPI:{get:async()=>({owner:String(state.user.id),items:state.user.id==='1'?inputs:[]}),post:async(path,{keys})=>{
  calls.push({path,keys});return {owner:String(state.user.id),applied:keys.filter(x=>x!=='letter:l')};
 }},
 PunkGiftStudio:{open:(...a)=>open.push(['gift',...a])},
 PunkPostOffice:{open:(...a)=>open.push(['letter',...a])},
};
const context={window,document,queueMicrotask,setInterval(){},clearTimeout,setTimeout};
vm.runInNewContext(fs.readFileSync('js/community45.js','utf8'),context);
const turn=()=>new Promise(setImmediate),click=d=>clicks[0]({target:{closest:()=>({dataset:d})}});
(async()=>{
 await turn();
 assert.equal(window.badge45(),5);
 assert.match(window.news45(),/Agenda/);
 await click({filter45:'agenda'});
 const root=nodes['[data-feed45]'];
 assert.match(root.innerHTML,/&lt;Rio>/);
 assert(!root.innerHTML.includes('Ada kado'));
 await click({notice45:'birth'});
 assert.equal(window.calendarFocus55.owner,'1');
 assert.equal(window.calendarFocus55.date,'10-03');
 assert.deepEqual(open.at(-1),['app','event']);
 await click({filter45:'mail'});
 await click({notice45:'gift:g'});
 assert.equal(open.at(-1)[2].noticeId,'g');
 await click({notice45:'letter:l'});
 assert.equal(open.at(-1)[2].noticeId,'l');
 await turn();
 const lkey=calls.at(-1).keys[0];assert.equal(lkey,'letter:l');
 await click({notice45:'idea'});
 assert.equal(window.sparkFocus53.peer,'rio');
 state.user={id:'2',role:'member'};
 assert.equal(window.badge45(),'');
 await turn();
 assert(!window.news45().includes('&lt;Rio>'));
 console.log('OK V5.5 Kabar agenda filter, target receipt, per-partner link, escaped content, account switch');
})().catch(e=>{console.error(e);process.exitCode=1});
