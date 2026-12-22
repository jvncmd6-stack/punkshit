import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createTrace58} from '../src/api/memory/trace58.js';
import {board50} from '../src/services/board50.mjs';

const db=new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON;');
const mockTransactions=db=>{ db.transaction=fn=>{
  const run=begin=>(...args)=>{
    db.exec(begin);
    try{const r=fn(...args);db.exec('COMMIT');return r;}
    catch(e){db.exec('ROLLBACK');throw e;}
  };
  return Object.assign(run('BEGIN'),{immediate:run('BEGIN IMMEDIATE')});
}; };
mockTransactions(db);
let now=123_000;
// Bootstrap order: Trace route initializes before Snowman service creates its parent.
const trace=createTrace58(db,()=>now);
db.exec(`
  CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, is_frozen INTEGER);
  INSERT INTO users VALUES ('1','Ken',0),('2','Rio',0),('3','Nara',0);
  CREATE TABLE keeps50(id INTEGER PRIMARY KEY,recipient TEXT,sender TEXT,kind TEXT,body TEXT,photo BLOB,at INTEGER);
  CREATE TABLE trace_event_open58(owner TEXT,keep_id INTEGER,PRIMARY KEY(owner,keep_id));
  CREATE TABLE connection_blocks(user_id TEXT,blocked_id TEXT);
  CREATE TABLE post_blocks(user_id TEXT,blocked_id TEXT);
  CREATE TABLE studio_gift_blocks(user_id TEXT,blocked_id TEXT);
  CREATE TABLE avatar_social_blocks(user_id TEXT,blocked_id TEXT);
  INSERT INTO keeps50 VALUES (101,'1','2','foto','Pesan privat',x'524946460000000057454250',990);
  INSERT INTO keeps50 VALUES (102,'1','2','surat','Surat privat',x'524946460000000057454250',991);
  INSERT INTO keeps50 VALUES (103,'1','2','foto','Tanpa foto',NULL,992);
  INSERT INTO keeps50 VALUES (104,'2','3','foto','Bukan untuk Ken',x'524946460000000057454250',993);
  INSERT INTO trace_event_open58 VALUES ('1',102),('1',103),('2',104);
`);
const unavailable=e=>e.status===404;
assert.deepEqual({...trace.list('1')},{owner:'1',items:[]});
assert.throws(()=>trace.save('1',101),unavailable,'ID alone cannot be bookmarked');
assert.throws(()=>trace.save('1',102),unavailable,'malformed letter with attached photo is unavailable');
assert.throws(()=>trace.save('1',103),unavailable,'empty image unavailable');
assert.throws(()=>trace.save('1',104),unavailable,'recipient boundary');
assert.throws(()=>trace.detail('1','101'),unavailable,'detail requires a saved reference');
db.exec("INSERT INTO trace_event_open58 VALUES('1',101)");
assert.throws(()=>trace.save('2',101),unavailable);
assert.throws(()=>trace.save('3',101),unavailable);
assert.deepEqual(trace.save('1',101),{owner:'1',id:101,saved:true});
now++;
assert.deepEqual(trace.save('1',101),{owner:'1',id:101,saved:true});
assert.equal(db.prepare('SELECT count(*) n FROM memory_trace58').get().n,1);
const list=trace.list('1');
assert.equal(list.items.length,1);
assert.deepEqual({...list.items[0]},{id:101,kind:'foto',name:'Rio',at:990,savedAt:123000});
assert(!('photo' in list.items[0])&&!('body' in list.items[0])&&!('sender' in list.items[0]));
assert.equal(trace.detail('1','101').item.body,'Pesan privat');
assert.equal(trace.detail('1','101').item.photo,'data:image/webp;base64,UklGRgAAAABXRUJQ');
assert.throws(()=>trace.detail('2','101'),unavailable);
assert.throws(()=>trace.detail('1',['101']),unavailable);
assert.deepEqual(trace.remove('2',101),{owner:'2',id:101,saved:false});
assert.equal(trace.list('1').items.length,1);
for(const table of ['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks']){
  for(const [a,b] of [['1','2'],['2','1']]){
    db.prepare('INSERT INTO '+table+' VALUES(?,?)').run(a,b);
    assert.equal(trace.list('1').items.length,0);
    assert.throws(()=>trace.detail('1',101),unavailable);
    assert.throws(()=>trace.save('1',101),unavailable);
    db.exec('DELETE FROM '+table);
  }
}
db.exec("UPDATE users SET is_frozen=1 WHERE id='2'");
assert.equal(trace.list('1').items.length,0);
assert.throws(()=>trace.detail('1',101),unavailable);
assert.throws(()=>trace.list('2'),e=>e.status===403);
db.exec("UPDATE users SET is_frozen=0 WHERE id='2'");
assert.deepEqual(trace.remove('1',101),{owner:'1',id:101,saved:false});
assert.deepEqual(trace.remove('1',101),{owner:'1',id:101,saved:false});
assert.equal(db.prepare('SELECT count(*) n FROM keeps50 WHERE id=101').get().n,1,'remove bookmark does not delete Polaroid');
trace.save('1',101);
db.exec('DELETE FROM keeps50 WHERE id=101');
assert.equal(db.prepare('SELECT count(*) n FROM memory_trace58').get().n,0);
assert.equal(trace.list('1').items.length,0);
db.close();

// Check the real board service creates the explicit, scoped read receipt.
const integration=new DatabaseSync(':memory:');
integration.exec('PRAGMA foreign_keys = ON;');
mockTransactions(integration);
integration.exec(`
  CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,role TEXT,is_frozen INTEGER);
  INSERT INTO users VALUES ('1','Ken','owner',0),('2','Rio','member',0);
  CREATE TABLE snow49(owner TEXT,scarf TEXT,hat TEXT);
  CREATE TABLE snow52(owner TEXT,face TEXT,badge TEXT);
`);
for(const table of ['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])integration.exec('CREATE TABLE '+table+'(user_id TEXT,blocked_id TEXT)');
const service=createTrace58(integration);
const board=board50(integration,()=>({phase:'open'}),link=>link);
const use=(id,payload,storyFile)=>board({dbUser:{id},tgUser:{id},storyFile},payload);
const token=use('1',{op:'share',on:true}).url.slice(7);
use('2',{op:'send',token,kind:'foto',text:'foto lama',spot:'clip-left'},{mime:'image/webp',data:Buffer.from('photo')});
const id=use('1',{op:'view'}).items[0].id;
assert.throws(()=>service.save('1',id),unavailable);
assert.throws(()=>use('2',{op:'read',id}),'sender cannot create a read receipt');
assert.equal(use('1',{op:'read',id}).body,'foto lama');
assert.equal(service.save('1',id).saved,true);
assert.equal(service.detail('1',id).item.body,'foto lama');
use('1',{op:'remove',id});
assert.equal(service.list('1').items.length,0);
assert.equal(integration.prepare('SELECT COUNT(*) n FROM trace_event_open58').get().n,0);
integration.close();
console.log('OK V5.8 Trace private Polaroid, explicit open, no-copy storage, idempotence, all shared blocks, freeze, delete cascade');
