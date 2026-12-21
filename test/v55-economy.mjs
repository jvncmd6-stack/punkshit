import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {createGiftEngine} from '../src/api/gifts/engine.js';
const db=new DatabaseSync(':memory:');
db.transaction=fn=>{
  const run=begin=>(...args)=>{
    db.exec(begin);try{const result=fn(...args);db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}
  };
  return Object.assign(run('BEGIN'),{immediate:run('BEGIN IMMEDIATE')});
};
db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,psc INTEGER,is_frozen INTEGER DEFAULT 0);
CREATE TABLE transactions(user_id TEXT,type TEXT,amount INTEGER,note TEXT,created_at INTEGER);
CREATE TABLE inventory(id INTEGER PRIMARY KEY,user_id TEXT,item_id TEXT,acquired_at INTEGER);
INSERT INTO users(id,name,psc)VALUES('1','Ken',1000),('2','Rio',100),('3','Anon',100);`);
const G=createGiftEngine(db);
const item=G.catalog().items[0],wrap=G.catalog().wraps[0];
const make=(peerId='2',requestId='fixture-v55-123456')=>({peerId,itemId:item.id,wrapId:wrap.id,requestId,message:'Private'});
const payload=make(),total=item.price+wrap.price;
assert.equal(G.receipt('1',payload.requestId).item,null);
const first=G.send('1',payload);
assert.equal(first.balance,1000-total);
assert.equal(first.item.price,total);
assert.equal(G.receipt('1',payload.requestId).item.id,first.item.id);
assert.equal(G.receipt('2',payload.requestId).item,null);
assert.equal(G.receipt('3',payload.requestId).item,null);
assert.equal(G.list('2').items[0].item,null);
assert.equal(G.list('2').items[0].message,null);
assert.equal(G.send('1',payload).duplicate,true);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM transactions').get().n,1);
assert.equal(G.open('2',first.item.id).item.message,'Private');
assert.equal(G.open('2',first.item.id).duplicate,true);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inventory').get().n,1);
assert.throws(()=>G.receipt('1','x'));
assert.throws(()=>G.send('1',make('3',payload.requestId)));
db.close();

for(const [filename,initGlobal,idAttr] of [
 ['js/gifts/gift-studio.js','PunkGiftStudio','data-gs-open'],
 ['js/postoffice/post-office.js','PunkPostOffice','data-letter']
]){
 const map=new Map();
 let selected=0,posts=0;
 const marked={dataset:{gsOpen:'ref-2',letter:'ref-2'},focus(){selected++},scrollIntoView(){},closest(){return this},classList:{add:()=>{}}};
 const shell={isConnected:true,dataset:{},style:{setProperty(){}},setAttribute(){},addEventListener(){},contains:()=>false,
   querySelector(k){if(!map.has(k))map.set(k,{scrollTop:0,scrollHeight:890,classList:{toggle(){}}});return map.get(k)},
   querySelectorAll:q=>q===`[${idAttr}]`?[marked]:[]};
 const win={PunkCore:{S:{user:{id:'1'}},esc:String},PunkGiftArt:{visual:()=>'',packageArt:()=>''},PunkStationery:{envelope:()=>''},
  PunkAPI:{get:async k=>k.endsWith('catalog')?{balance:500,items:[],wraps:[]}:
    k.endsWith('directory')?{items:[]}:k.endsWith('draft')?{draft:null}:{
      items:[{id:'ref-2',subject:'A',peer:{name:'B'},direction:'incoming',stationery:{name:'C'}}],unopened:1,unread:1,nextOffset:null
    },post:async()=>{posts++;}}};
 vm.runInNewContext(readFileSync(filename,'utf8'),{window:win,document:{createElement:()=>shell,body:{appendChild(){}},addEventListener(){}},clearTimeout});
 await win[initGlobal].open('',{noticeId:'ref-2'});
 assert.equal(selected,1,filename+' did not focus exact notification destination');
 assert.equal(posts,0,filename+' unsealed during navigation');
}
console.log('OK V5.5 economy: sender-only receipt, one debit/unseal and exact notice focus without mutation');
