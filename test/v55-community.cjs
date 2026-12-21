const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const read=p=>fs.readFileSync(p,'utf8');
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const db=new DatabaseSync(':memory:');
db.exec(`CREATE TABLE menfess(id TEXT,category TEXT,text TEXT,status TEXT,created_at INTEGER,sender_id TEXT);
CREATE TABLE menfess_replies(id TEXT,menfess_id TEXT,reply_text TEXT,status TEXT,created_at INTEGER,sender_id TEXT);
CREATE TABLE review45(id TEXT,delivery TEXT);
INSERT INTO menfess VALUES ('a','Apresiasi','Pesan A','approved',120,'11'),('b','Apresiasi','Pesan B','approved',121,'22'),('c','Apresiasi','Pesan C','pending',122,'11');
INSERT INTO review45 VALUES('a','partial'),('b','sent');`);
const source=read('src/api/kotakEngine.js');
const own=vm.runInNewContext('('+source.slice(source.indexOf('function mySubmissions'),source.indexOf('export function registerKotakEngine')).trim()+')',{db});
let my=own('11');assert.deepEqual(Array.from(my.posts,r=>r.id),['c','a']);
assert.equal(my.posts[1].delivery,'partial');assert.equal(my.posts[0].delivery,null);
db.exec('DROP TABLE review45');
assert.equal(own('11').posts[1].delivery,null);
db.close();
const events={},nodes={},calls=[];
function node(){return {open:true,disabled:false,classList:{add(){},contains(){return true}},querySelector(){return node()},querySelectorAll(){return []},innerHTML:'',textContent:'',setAttribute(){},isConnected:true,addEventListener(){},focus(){}}}
const doc={
 body:node(),createElement:node,
 getElementById:k=>nodes[k]??null,
 querySelector:k=>nodes[k]??null,
 querySelectorAll:()=>[],
 addEventListener(t,fn){(events[t]??=[]).push(fn)}
};
const S={user:{id:'11',role:'member'},curTab:{},wanted:[]};
const C={Views:{},S,esc,refresh(){},notify(){},openApp(){},shut(){}};
const W={PunkCore:C,PunkAPI:{get:async path=>path==='/api/menfess/my'?my:{},
 upload:async(path,form)=>{
   const target=form.parts.target;calls.push([path,target]);return {delivered:target==='both'?['Grup']:['Channel Info']};
 }},PunkMuseumMod:{},ballot45:()=>'<div data-polls45></div>',ask49:async()=>true};
class Form {constructor(){this.parts={}} append(k,v){this.parts[k]=v}}
const context=vm.createContext({window:W,document:doc,MutationObserver:class{observe(){}},navigator:{},setTimeout,clearTimeout,URL:{revokeObjectURL(){}},console,FormData:Form,confirm:()=>true});
for(const f of ['js/warga/kotak-archive.js','js/modules/06-warga.js','js/museum/museumViews.js'])vm.runInContext(read(f),context);
const ready=()=>new Promise(setImmediate);
(async()=>{
 let out=C.Views.tongkrongan();
 for(const id of ['menfess','sidang','wanted','meme'])assert(out.includes('data-id="'+id+'"'));
 assert(C.Views.sidang().includes('data-polls45'));
 out=C.Views.menfess();assert.match(out,/Baca[\s\S]*Tulis[\s\S]*Kiriman gua/);
 assert(!out.includes('data-mid="moderation"'));
 await ready();
 nodes['mf-archive-box']=node();
 const click=events.click[0];
 await click({target:{closest:s=>s==='[data-act]'?{disabled:false,getAttribute:k=>k==='data-act'?'mf-tab':'mine'}:null}});
 await ready();
 assert.match(nodes['mf-archive-box'].innerHTML,/menunggu moderasi/i);
 assert.match(nodes['mf-archive-box'].innerHTML,/terkirim ke sebagian tujuan/i);
 const m=C.Views.meme();
 assert(m.includes('data-gallery53'));assert(m.includes('id="mm-target55"'));assert(m.includes('Channel Info saja'));
 nodes['mm-file']={files:[{name:'fixture.png'}],value:'fixture.png'};
 nodes['mm-cap']={value:'a caption'};
 nodes['mm-target55']={value:'both'};
 nodes['mm-prev-wrap']={dataset:{url:'blob:fixture'}};
 const t=node();
 t.getAttribute=()=> 'mm-upload';
 t.closest=()=>node();
 const handler=events.click.at(-1);
 await handler({target:{closest:()=>t}});
 assert.deepEqual(calls,[['/api/meme','both']]);
 const receipt=C.Views.meme();
 assert.match(receipt,/Receipt Telegram terakhir/);
 assert.match(receipt,/<b>Grup<\/b><small>Terkonfirmasi<\/small>/);
 assert.match(receipt,/<b>Channel Info<\/b><small>Belum terkonfirmasi<\/small>/);
 S.user={id:'22',role:'member'};
 assert(!C.Views.meme().includes('Receipt Telegram terakhir'));
 console.log('OK V5.5 community doors, Menfess status and own receipt, Telegram partial receipt and account isolation');
 const {wantedList55,changeWanted55}=await import('../src/services/wanted55.mjs');
 const want=new DatabaseSync(':memory:');
 want.transaction=fn=>({immediate:()=>{want.exec('BEGIN IMMEDIATE');try{const out=fn();want.exec('COMMIT');return out}catch(error){want.exec('ROLLBACK');throw error}}});
 want.exec(`CREATE TABLE wanted(id TEXT PRIMARY KEY,author_id TEXT,author_name TEXT,category TEXT,slots INTEGER,note TEXT,created_at INTEGER);
 CREATE TABLE wanted_joins(wanted_id TEXT,user_id TEXT,joined_at INTEGER,PRIMARY KEY(wanted_id,user_id));
 INSERT INTO wanted VALUES ('old','1','Ken','Voice',2,'old',1),('new','1','Ken','Mabar',2,'fresh',90000000);
 INSERT INTO wanted_joins VALUES ('new','1',90000000);`);
 const now=100000000;
 const change=(kind,id,user,role='member')=>changeWanted55(want,{kind,id,user,role},now);
 assert.deepEqual(wantedList55(want,'2',now).map(x=>x.id),['new']);
 assert.equal(change('join','old','2').status,410);
 assert.equal(change('join','new','2').status,200);
 assert.equal(change('join','new','2').status,200);
 assert.equal(change('join','new','3').status,409);
 assert.equal(wantedList55(want,'2',now)[0].mine,true);
 assert.equal(change('delete','new','2').status,403);
 assert.equal(change('delete','new','3','moderator').status,200);
 assert.equal(want.prepare('SELECT count(*) n FROM wanted_joins').get().n,0);
 want.close();
 console.log('OK V5.5 invites: 24h expiry, repeat join, full slots, author/staff deletion boundary');

})().catch(error=>{console.error(error);process.exitCode=1});
