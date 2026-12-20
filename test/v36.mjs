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
const service=moments36(db,()=>now);
const run=(id,op,body)=>service.run({tgUser:{id},dbUser:{id}},op,body);
for(const kind of ['duel','sync']){
 run(1,'create',{kind,peer:'rio'});
 const {id}=run(2,'list')[0];
 assert.throws(()=>run(3,'accept',{id}));
 assert.throws(()=>run(1,'accept',{id}));
 run(2,'accept',{id});
 const q=run(2,'list')[0].questions;
 assert.equal(q.length,5);
 assert.equal(q[0].length,kind==='duel'?4:3);
 const answers=[1,0,1,1,0];
 run(2,'answer',{id,answers});
 assert.throws(()=>run(2,'answer',{id,answers}));
 assert.equal(run(1,'list')[0].them,undefined);
 assert.equal(run(1,'list')[0].key,undefined);
 run(1,'answer',{id,answers});
 assert.deepEqual(run(1,'list')[0].them,answers);
 assert.equal(run(3,'list').length,0);
}
run(1,'create',{kind:'story',text:'tes',peer:'rio',keep:true});
const story=run(2,'list')[0];
assert.throws(()=>run(3,'seen',{id:story.id}));
run(2,'seen',{id:story.id});
db.exec("INSERT INTO connection_blocks VALUES('1','2')");
assert.equal(run(2,'list').length,0);
assert.throws(()=>run(1,'create',{kind:'story',text:'x',peer:'rio'}));
db.exec('DELETE FROM connection_blocks');
now+=86400001;
service.purge();
assert.equal(run(2,'list').length,0);
assert.equal(run(2,'archive').length,0);
assert.equal(run(1,'archive')[0].text,'tes');
run(1,'delete',{id:story.id});
assert.equal(run(1,'archive').length,0);
console.log('OK Duo x2, answer lock, Story 24h, archive, deletion and blocks');
db.close();
