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
import {moments36} from '../src/services/moments36.js';
db.exec(`CREATE TABLE users(id TEXT,username TEXT,is_frozen INTEGER DEFAULT 0);
INSERT INTO users VALUES('1','ken',0),('2','rio',0),('3','eve',0);
CREATE TABLE connection_blocks(user_id TEXT,blocked_id TEXT);`);
let now=100000000;
import {award41,winter41} from '../src/services/winter41.js';
db.exec(`ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'member';
UPDATE users SET role='owner' WHERE id='3';
CREATE TABLE v34_pairs(id INTEGER,a_id TEXT,b_id TEXT,user1 TEXT,user2 TEXT,status TEXT);
INSERT INTO v34_pairs VALUES(5,'1','2','ken','rio','paired');`);
const req=id=>({tgUser:{id},dbUser:{id}});
const m=moments36(db,()=>now),w=winter41(db,()=>now);
now=Date.parse('2026-12-20T12:00:00+07:00')
const outfit={hat:'kupluk',scarf:'ceri',save:true}
assert.equal(w(req(1),'snow49',outfit).phase,'soon')
assert.equal(w(req(2),'snow49',{}).look,null)
assert.equal(w(req(1),'snow49',{}).look.hat,'kupluk')
assert.throws(()=>w(req(1),'snow49',{...outfit,hat:'x'}))
assert.throws(()=>w(req(1),'claim',{}))
assert.throws(()=>w({tgUser:{id:1},dbUser:{id:2}},'snow49',outfit))
now=Date.parse('2026-12-24T00:00:00+07:00')
assert.equal(w(req(1),'claim',{}),1)
assert.equal(w(req(1),'claim',{}),0)
now=Date.parse('2027-01-02T00:00:00+07:00')
assert.throws(()=>w(req(1),'snow49',outfit))
assert.equal(w(req(1),'snow49',{}).look.scarf,'ceri')
for(let i=0;i<6;i++){
 now+=61000
 m.run(req(1),'create',{kind:'sync',peer:'rio'})
 const {id}=m.run(req(2),'list')[0]
 m.run(req(2),'accept',{id})
 const row=u=>m.run(req(u),'list').find(r=>r.id===id)
 assert.equal(new Set(row(1).questions.map(q=>q[0])).size,5)
 assert.deepEqual(row(1).questions,row(2).questions)
 m.run(req(1),'answer',{id,answers:[0,1,1,0,1]})
 assert.equal(row(2).them,undefined)
 assert.throws(()=>m.run(req(1),'answer',{id,answers:[0,0,0,0,0]}))
 m.run(req(2),'answer',{id,answers:[1,0,0,0,1]})
 assert.deepEqual(row(1).me,row(2).them)
}
db.close()
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
const make=()=>({children:[],append(...nodes){this.children.push(...nodes)},showModal(){this.open=true},close(){this.open=false},setAttribute(){},focus(){},remove(){}})
const document={createElement:make,body:make()},window={PunkCore:{S:{user:{id:1}}}}
vm.runInNewContext(readFileSync('js/confirm49.js','utf8'),{window,document})
for(const [approve,swap] of [[true,false],[false,false],[true,true]]){
 const wait=window.ask49('Test','<em>hello</em>','OK')
 const d=document.body.children.at(-1)
 assert.equal(d.children[2].textContent,'<em>hello</em>')
 assert.equal(await window.ask49('X','Y','Z'),false)
 if(swap)window.PunkCore.S.user.id++
 d.children.at(-1).children[+approve].onclick()
 assert.equal(await wait,approve&&!swap)
}
console.log('OK V4.9 snow, event window, claim, Duo privacy and confirmation')
