import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {tandem51} from '../src/services/tandem51.mjs';
const db=new DatabaseSync(':memory:');
db.transaction=fn=>(...args)=>{db.exec('BEGIN');try{const x=fn(...args);db.exec('COMMIT');return x}catch(e){db.exec('ROLLBACK');throw e}};
db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,is_frozen INTEGER DEFAULT 0);
 INSERT INTO users(id,name) VALUES('1','Ken'),('2','Rio'),('3','Other');
 CREATE TABLE connection_blocks(user_id TEXT,blocked_id TEXT)`);
const play=tandem51(db), get=(u,id)=>play(u,{op:'list'}).items.find(r=>r.id===id);
const id=play('1',{op:'invite',peer:'2'}).id;
assert(!play('1',{op:'rematch',id,rev:0}));
play('2',{op:'accept',id,rev:0});
for(let k=0;k<12;k++){
 const u=get('1',id).mine?'1':'2',r=get(u,id);
 assert(play(u,{op:'lock',id,rev:r.rev,value:r['t'+r.phase]}));
}
const done=get('1',id);
assert.equal(done.phase,'done');assert.equal(done.hits,6);assert.equal(done.log[0].tx,done.log[0].x);
assert(!play('3',{op:'rematch',id,rev:done.rev}));
assert(!play('1',{op:'rematch',id,rev:done.rev-1}));
db.exec("INSERT INTO connection_blocks VALUES('2','1')");
assert(!play('1',{op:'rematch',id,rev:done.rev}));
db.exec('DELETE FROM connection_blocks');
const n=play('1',{op:'rematch',id,rev:done.rev});
assert(n&&n.id!==id);assert.equal(get('2',n.id).phase,'invite');
assert.deepEqual(get('1',id),done);
assert(!play('1',{op:'rematch',id,rev:done.rev}));
db.close();
console.log('OK V5.7 Tandem rematch: finished participants only, consent renewed, blocking, stale rev and no duplicate active session');
