import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {createPostOffice} from '../src/api/postoffice/engine.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,name TEXT,psc INTEGER,is_frozen INTEGER DEFAULT 0
  );

  INSERT INTO users VALUES
    ('1','Sender',100,0),
    ('2','Recipient',100,0),
    ('3','Other',0,0);

  CREATE TABLE transactions(
    id INTEGER PRIMARY KEY,user_id TEXT,type TEXT,
    amount INTEGER,note TEXT,created_at INTEGER
  );

  CREATE TABLE studio_gift_blocks(
    user_id TEXT,blocked_id TEXT,
    PRIMARY KEY(user_id,blocked_id)
  );
`);

const P=createPostOffice(db);

const payload={
  peerId:'2',
  subject:'Hello',
  body:'A private letter.',
  stationeryId:'classic',
  requestId:'post-test-request-001'
};

const a=P.send('1',payload);

assert.equal(a.balance,100);
assert.equal(P.list('2').unread,1);
assert.equal(P.list('2').items[0].body,null);
assert.equal(P.list('3').items.length,0);
assert.throws(()=>P.open('3',a.item.id));

console.log('PASS: Free delivery and recipient isolation');

assert.equal(P.open('2',a.item.id).body,payload.body);
assert.equal(P.list('2').unread,0);

console.log('PASS: Letter reveal');

const premium={
  ...payload,stationeryId:'royal',
  requestId:'post-test-request-002'
};

assert.equal(P.send('1',premium).balance,85);
assert.equal(P.send('1',premium).duplicate,true);
assert.throws(()=>P.send('1',{...premium,body:'Changed'}));

assert.equal(
  db.prepare('SELECT COUNT(*) n FROM transactions').get().n,1
);

console.log('PASS: Atomic premium debit and replay protection');

P.archive('2',a.item.id,true);

assert.equal(
  P.list('2').items.find(i=>i.id===a.item.id).archived,true
);

assert.equal(
  P.list('1').items.find(i=>i.id===a.item.id).archived,false
);

assert.throws(()=>P.archive('3',a.item.id,true));

console.log('PASS: Archive isolation');

P.saveDraft('2',{
  peerId:'1',subject:'Reply',
  body:'Draft only',replyTo:a.item.id
});

assert.equal(P.draft('2').body,'Draft only');
assert.equal(P.draft('1'),null);

console.log('PASS: Draft isolation');

P.settings('2',false);

assert.throws(()=>P.send('1',{
  ...payload,requestId:'post-test-request-003'
}));

P.settings('2',true);
P.block('2','1','block');

assert.throws(()=>P.send('1',{
  ...payload,requestId:'post-test-request-004'
}));

P.block('2','1','unblock');

db.exec("INSERT INTO studio_gift_blocks VALUES ('2','1')");

assert.throws(()=>P.send('1',{
  ...payload,requestId:'post-test-request-005'
}));

db.exec('DELETE FROM studio_gift_blocks');

console.log('PASS: Receiving settings and cross-app blocks');

assert.throws(()=>P.send('3',{
  ...premium,requestId:'post-test-request-006'
}));

assert.throws(()=>P.send('1',{
  ...payload,body:'x'.repeat(3001),
  requestId:'post-test-request-007'
}));

assert.throws(()=>P.send('3',{
  ...payload,peerId:'1',replyTo:a.item.id,
  requestId:'post-test-request-008'
}));

db.prepare('UPDATE users SET is_frozen=1 WHERE id=?').run('1');

assert.throws(()=>P.send('1',{
  ...payload,requestId:'post-test-request-009'
}));

assert.throws(()=>P.list('1'));

console.log('PASS: Validation and frozen account protection');

db.close();

console.log('ALL POST OFFICE TESTS PASSED');
