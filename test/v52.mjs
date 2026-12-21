import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
let db;
try {
  const Database = require('better-sqlite3');
  db = new Database(':memory:');
} catch (err) {
  if (err.code !== 'MODULE_NOT_FOUND') throw err;
  const {DatabaseSync} = await import('node:sqlite');
  db = new DatabaseSync(':memory:');
  db.pragma = key=>db.prepare('PRAGMA '+key).get()[key];
  db.transaction = fn=>{
    const wrap = begin=>(...args)=>{
      db.exec(begin);
      try {
        const result=fn(...args);
        db.exec('COMMIT');
        return result;
      } catch(e) { db.exec('ROLLBACK'); throw e; }
    };
    return Object.assign(wrap('BEGIN'),{immediate:wrap('BEGIN IMMEDIATE')});
  };
}
import {ideas52} from '../src/services/ideas52.mjs'
import {winter41} from '../src/services/winter41.js'
import {board50} from '../src/services/board50.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,username TEXT,is_frozen INTEGER DEFAULT 0,role TEXT DEFAULT 'member');
 INSERT INTO users(id,name,username) VALUES('1','Ken','ken'),('2','Rio','rio'),('3','Tia','tia');
 CREATE TABLE connection_blocks(user_id TEXT,blocked_id TEXT);
 CREATE TABLE v34_pairs(id INTEGER PRIMARY KEY,a_id TEXT,b_id TEXT,user1 TEXT,user2 TEXT,status TEXT);
 INSERT INTO v34_pairs VALUES(5,'1','2','ken','rio','paired')`)
let now=Date.parse('2026-12-24T16:59:59Z')
const run=ideas52(db),ask=(id,op='view',answer)=>run(id,{partner:id===1?'@Rio':'Ken',op,answer,pair:5,day:Math.floor((now+25200000)/86400000)},now)
assert(!ask(3));assert(!ask(1,'answer',' '))
assert(ask(1,'answer','Rahasia'))
assert(!ask(1,'answer','Duplikat'))
assert(!JSON.stringify(ask(2)).includes('Rahasia'))
assert.equal(ask(2,'answer','Halo').items[0].other,'Rahasia')
assert(!ask(2,'done').items[0].both)
assert(ask(1,'done').items[0].both)
now+=1000
assert.equal(ask(1).items[1].other,'Halo')
assert(!ask(1).items[0].mine)
assert(ask(1,'answer','Baru'))
assert(ask(1,'remove'))
assert(!ask(2).items[0].waiting)
db.exec("INSERT INTO connection_blocks VALUES('1','2')")
assert(!ask(2));db.exec("DELETE FROM connection_blocks;UPDATE v34_pairs SET status='ended'")
assert(!ask(1))
for(const t of ['post_blocks','avatar_social_blocks','studio_gift_blocks'])db.exec('CREATE TABLE '+t+'(user_id TEXT,blocked_id TEXT)')
const winter=winter41(db,()=>now),board=board50(db,winter,t=>t)
const req=id=>({dbUser:{id},tgUser:{id}})
const look={hat:'silinder',face:'ceria',scarf:'senja',badge:'star'}
winter(req(1),'snow49',{save:true,...look})
assert.throws(()=>winter(req(1),'snow49',{save:true,...look,face:'x'}))
const token=board(req(1),{op:'share',on:true}).url.slice(7)
assert.deepEqual({...board(req(2),{op:'view',token}).look},{...look,tree:'gold'})
const window={}
vm.runInNewContext(readFileSync('js/snow52.js','utf8'),{window})
const html=new Set()
for(const hat of ['silinder','kupluk','tanpa'])for(const face of ['ceria','tenang'])for(const scarf of ['ceri','cemara','senja'])for(const badge of ['none','star'])html.add(window.scene52({hat,face,scarf,badge}))
assert.equal(html.size,36)
assert.equal(new Set([0,1,2,3].map(s=>window.scene52(look,s))).size,4)
console.log('OK V5.2 Spark privacy, WIB rollover, history, block, end, Snowman board, 36 designs')
import {notices45,init45} from '../src/services/community45.mjs'
db.exec(`ALTER TABLE users ADD COLUMN birthday TEXT;
UPDATE users SET birthday='25-12';
UPDATE v34_pairs SET status='paired';
CREATE TABLE birthday_share50(uid TEXT);
INSERT INTO birthday_share50 VALUES('2');
CREATE TABLE post_letters(id TEXT,recipient_id TEXT,sender_id TEXT,created_at INTEGER);
CREATE TABLE studio_gift_deliveries(id TEXT,recipient_id TEXT,sender_id TEXT,created_at INTEGER);
CREATE TABLE post_archive(user_id TEXT,letter_id TEXT);
CREATE TABLE polls(id TEXT,question TEXT,created_at INTEGER);
CREATE TABLE menfess(id TEXT,sender_id TEXT,created_at INTEGER,status TEXT);`)
init45(db)
assert(ask(2,'answer','Only for Ken'))
const feed=()=>notices45(db,{id:'1'},now)
assert.equal(feed().find(v=>v.type==='today50').names,'Rio')
assert.equal(feed().find(v=>v.type==='idea52').partner,'rio')
assert(!JSON.stringify(feed()).includes('Only for Ken'))
db.exec("INSERT INTO post_blocks VALUES('2','1')")
assert(!feed().some(v=>['today50','idea52'].includes(v.type)))
const nodes={},box={querySelector:k=>nodes[k]??={}}
let stored,opened=false
window.build52(box,{phase:'soon'},async v=>stored=v,()=>opened=true)
const tap=(key,n)=>nodes['.build52'].onclick({target:{closest:()=>({hasAttribute:a=>a===key,dataset:{step52:n}})}})
await tap('data-step52',2)
assert(nodes['.build52'].innerHTML.includes('1/3'))
for(let i=0;i<3;i++)await tap('data-step52',i)
assert(nodes['.build52'].innerHTML.includes('data-save52'))
await tap('data-save52')
assert(stored.hat==='kupluk'&&opened)
console.log('OK V5.2 birthday names, Spark notice privacy and simulated assembly to board')
