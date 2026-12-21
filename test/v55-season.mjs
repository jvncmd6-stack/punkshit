import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { capsuleArchive55, validateCapsule55 } from '../src/services/capsule55.mjs';

const db=new DatabaseSync(':memory:');
db.exec("CREATE TABLE capsules(id INTEGER,user_id TEXT,unlock_date TEXT,message TEXT,created_at INTEGER); INSERT INTO capsules VALUES(1,'1','2026-12-25','owned message',1),(2,'2','2026-12-20','other account',2);");
const early=Date.parse('2026-12-25T01:59:59Z'),ready=early+1000;
assert.equal(capsuleArchive55(db,'1',early).items[0].ready,false);
assert(!('message' in capsuleArchive55(db,1,early).items[0]));
assert.equal(capsuleArchive55(db,'1',ready).items[0].message,'owned message');
assert(!JSON.stringify(capsuleArchive55(db,'1',ready)).includes('other account'));
assert(!validateCapsule55('2026-12-25','valid input',early));
assert(!validateCapsule55('2027-02-30','valid input',early));
assert(validateCapsule55('2026-12-26','valid input',early));
db.close();

class Date55 extends Date {static now(){return Date.parse('2026-12-21T03:00:00Z')}}
const user1={id:1,name:'Ken'},user2={id:2,name:'Ria'};
const S={user:user1,curApp:'event',events:[]};
const C={S,Views:{},esc:v=>String(v).replace(/</g,'&lt;'),refresh(){}};
const events=[
 {id:77,title:'Sesi Resmi',category:'gaming',phase:'upcoming',startsAt:Date.parse('2026-12-24T11:00:00Z'),endsAt:Date.parse('2026-12-24T17:00:00Z'),joined:true},
 {id:88,title:'Draft tidak tampil',category:'gaming',phase:'draft',startsAt:Date.parse('2026-12-24T11:00:00Z'),endsAt:Date.parse('2026-12-24T17:00:00Z')}
];
const win={PunkCore:C,PunkAPI:{get:async p=>p==='/api/community/events'?{events}:p==='/api/birthday/calendar'?{owner:'1',people:[{id:5,name:'Luna',birthday:'24-12'}],today:'21-12',tomorrow:'22-12'}:{owner:'2',items:[]}}};
vm.runInNewContext(readFileSync('js/modules/07-kalender.js','utf8'),{Date:Date55,window:win,document:{addEventListener(){}}});
C.Views.event();
await new Promise(setImmediate);
win.calendarFocus55={owner:'1',date:'24-12'};
const date24=Date.parse('2026-12-23T17:00:00Z'), date25=Date.parse('2026-12-24T17:00:00Z');
let html=C.Views.event();
assert(html.includes('aria-pressed="true" data-time53="'+date24));
assert(html.match(/class="chosen52[^>]*>[\s\S]+?data-peer="5"/));
assert(html.includes('RSVP tersimpan'));
assert(!html.includes('Draft tidak tampil'));
assert(C.Views.event().includes('aria-pressed="true" data-time53="'+date24));
win.calendarFocus55={owner:'1',date:'25-12'};
html=C.Views.event();
assert(html.includes('aria-pressed="true" data-time53="'+date25));
assert(!html.match(/class="chosen52[^>]*>[\s\S]+?RSVP tersimpan[\s\S]+?<\/section>/)?.[0]?.split('</section>')[0]?.includes('RSVP tersimpan'));
S.user=user2;
assert(!C.Views.event().includes('Luna'));

function node(tag){
 const n={tag,textContent:'',children:[],dataset:{},style:{setProperty(){}},isConnected:true,
  append(...kids){this.children.push(...kids)},replaceChildren(){this.children=[]},
  setAttribute(){},focus(){},querySelector(){return scene}};
 return n;
}
const scene=node('scene'),root=node('board'),calls=[];
const ownerBoard={owner:'1',mine:true,look:{hat:'kupluk',scarf:'ceri'},name:'Ken',open:false,phase:'closed',visits:1,items:[{id:10,kind:'kado',at:Date55.now()}]};
const boardWindow={PunkCore:{S:{user:{id:'1'}},esc:String},PUNK_CONFIG:{},scene52:()=>'<svg></svg>',
 PunkArena:{panel:()=>({querySelector:()=>root,live:()=>true,note(){}})},
 PunkAPI:{post:async (_path,body)=>{calls.push(body);return {data:body.op==='read'?{owner:'1',name:'Luna',kind:'kado',body:'Private gift'}:ownerBoard}}}};
vm.runInNewContext(readFileSync('js/board50.js','utf8'),{window:boardWindow,document:{createElement:node,addEventListener(){}},setInterval:()=>1,clearInterval(){},FormData});
boardWindow.board50();
await new Promise(setImmediate);
assert.deepEqual(calls.map(b=>b.op),['view']);
const parcel=root.children.find(n=>n.tag==='button'&&n.textContent.includes('Kado'));
await parcel.onclick();
assert.deepEqual(calls.map(b=>b.op),['view']);
assert(!root.children.some(n=>n.textContent==='Private gift'));
await root.children.find(n=>n.textContent==='Buka segel kado').onclick();
assert.deepEqual(calls.map(b=>b.op),['view','read']);
assert(root.children.some(n=>n.textContent==='Private gift'));
console.log('OK V5.5 Calendar scope, selected day, exact birthdays, RSVP, draft visibility, capsule WIB seal and Snowman explicit unseal');
