import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {relations} from '../src/services/spark/relations.js';
import {createJournalStore} from '../src/database/sparkJournal.js';
import {initCheckout,reserve} from '../src/services/checkout.js';
import {installSparkMaintenance} from '../src/services/spark/maintenance.js';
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
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE users(id TEXT PRIMARY KEY, username TEXT,is_frozen INTEGER DEFAULT 0,
 psc INTEGER DEFAULT 100,cred INTEGER DEFAULT 0,has_shared INTEGER DEFAULT 0);
CREATE TABLE spark_pairs(id INTEGER PRIMARY KEY,user1 TEXT,user2 TEXT,status TEXT,created_at INTEGER);
INSERT INTO spark_pairs VALUES(1,'alice','bob','paired',123);
CREATE TABLE spark_daily(id INTEGER);
CREATE TABLE spark_shields(id INTEGER);
CREATE TABLE spark_identity_bindings(id INTEGER);
CREATE TABLE spark_journal_photos(id INTEGER);
CREATE TABLE connection_blocks(user_id TEXT,blocked_id TEXT);
CREATE TABLE studio_gift_settings(user_id TEXT,receiving INTEGER);
CREATE TABLE items(id TEXT,stock INTEGER,price INTEGER,type TEXT);
INSERT INTO items VALUES('a',1,60,'gift');`);
const users=['alice','bob','cici','dede','evan','fifi'].map((username,i)=>{
  const id=String(i+1);
  db.prepare('INSERT INTO users(id,username) VALUES(?,?)').run(id,username);
  return {tgUser:{id,username},dbUser:{id}};
});
const [a,b,c]=users;
const svc=relations(db);
const j=createJournalStore(db);
installSparkMaintenance(db);
assert.throws(()=>db.exec('DELETE FROM spark_pairs'),/maintenance/);
assert.equal(svc.status(a).sparkBuddies.length,0);
const act=(req,type,targetUsername,extra={})=>svc.action({...req,body:{type:'SPARK_'+type,targetUsername,...extra}});
const send=()=>act(a,'INVITE_SEND','bob');
assert.throws(()=>svc.status({...a,dbUser:b.dbUser}));
send();
assert.throws(send);
assert.throws(()=>act(b,'INVITE_SEND','alice'));
assert.throws(()=>act(a,'INVITE_ACCEPT',null,{fromUsername:'bob'}));
assert.throws(()=>act(c,'INVITE_ACCEPT',null,{fromUsername:'alice'}));
assert.equal(svc.status(b).sparkBuddy.status,'incoming');
act(b,'INVITE_ACCEPT',null,{fromUsername:'alice'});
assert.throws(()=>act(b,'INVITE_ACCEPT',null,{fromUsername:'alice'}));
act(a,'UPDATE_STYLE','bob',{style:{nm:'Api',extra:['Peniti']}});
assert.equal(svc.status(b).sparkBuddy.petName,'Api');
const left=j.actor(a),right=j.actor(b);
assert.throws(()=>j.state(left,1));
const pairId=j.list(left)[0].pairId;
assert.equal(pairId,2);
assert.throws(()=>j.state(j.actor(c),pairId));
j.consent(left,pairId,true);
assert.equal(j.state(right,pairId).active,false);
j.consent(right,pairId,true);
j.add(left,pairId,{kind:'note',title:'Hai',body:'Kenangan'});
assert.equal(j.state(right,pairId).entries.length,1);
db.exec("INSERT INTO connection_blocks VALUES('2','1')");
assert.equal(svc.status(a).sparkBuddies.length,0);
assert.throws(()=>j.state(left,pairId));
db.exec("DELETE FROM connection_blocks; UPDATE users SET username='lama' WHERE id='2'; UPDATE users SET username='bob' WHERE id='3'");
assert.throws(()=>j.state(left,pairId));
assert.equal(svc.status(a).sparkBuddies.length,0);
db.exec("UPDATE users SET username='cici' WHERE id='3'; UPDATE users SET username='bob' WHERE id='2'");
for (const u of users.slice(2)) {
  act(a,'INVITE_SEND',u.tgUser.username);
  act(u,'INVITE_ACCEPT',null,{fromUsername:'alice'});
}
assert.equal(svc.status(a).sparkBuddies.length,5);
assert.throws(()=>act(a,'UNLOCK_SLOT','bob'));
act(a,'UNPAIR','bob');
assert.throws(()=>j.state(left,pairId));
assert.equal(db.prepare('SELECT count(*) n FROM v34_journal_entries').get().n,1);
assert.equal(db.prepare('SELECT sum(psc) n FROM users').get().n,600);
console.log('OK Spark, ID, consent, archive, blocks, 5 partners');
initCheckout(db);
const item=db.prepare('SELECT * FROM items').get();
const buy=db.transaction((req,key,recipient)=>reserve(db,{...req,get:()=>key,route:{path:'/shop/buy'}},60,item,1,recipient)).immediate;
buy(a,'one');
assert.throws(()=>buy(b,'two'),/stock/);
db.exec('UPDATE items SET stock=1');
assert.throws(()=>buy(a,'one'),/UNIQUE/);
assert.throws(()=>buy(a,'other'),/balance/);
db.exec("INSERT INTO studio_gift_settings VALUES('3',0)");
assert.throws(()=>buy(b,'two',c.tgUser),/recipient/);
assert.equal(db.prepare('SELECT stock FROM items').get().stock,1);
db.exec('DELETE FROM studio_gift_settings');
buy(b,'two',c.tgUser);
assert.equal(db.prepare('SELECT sum(psc) n FROM users').get().n,480);
assert.equal(db.prepare('SELECT stock FROM items').get().stock,0);
console.log('OK stock, debit, rollback, duplicate, gift settings');
db.close();
