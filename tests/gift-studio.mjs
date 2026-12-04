import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {createGiftEngine} from '../src/api/gifts/engine.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    psc INTEGER,
    is_frozen INTEGER DEFAULT 0
  );

  INSERT INTO users VALUES
    ('1','Sender',200,0),
    ('2','Recipient',100,0),
    ('3','Other',0,0);

  CREATE TABLE transactions(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    type TEXT,
    amount INTEGER,
    note TEXT,
    created_at INTEGER
  );

  CREATE TABLE inventory(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    item_id TEXT,
    acquired_at INTEGER
  );
`);

const G=createGiftEngine(db);

const payload={
  peerId:'2',
  itemId:'studio-gift-bouquet',
  wrapId:'rose',
  message:'A gift for you',
  requestId:'test-request-000001'
};

const sent=G.send('1',payload);

assert.equal(sent.balance,155);

assert.equal(
  db.prepare('SELECT COUNT(*) n FROM transactions').get().n,
  1
);

assert.equal(
  db.prepare('SELECT COUNT(*) n FROM inventory').get().n,
  0
);

console.log('PASS: Atomic debit and unopened delivery');

const replay=G.send('1',payload);

assert.equal(replay.duplicate,true);
assert.equal(replay.balance,155);

assert.throws(()=>G.send('1',{
  ...payload,message:'Different'
}));

console.log('PASS: Duplicate debit protection');

const inbox=G.list('2');

assert.equal(inbox.unopened,1);
assert.equal(inbox.items[0].item,null);
assert.equal(inbox.items[0].message,null);

console.log('PASS: Unopened content hidden');

assert.throws(
  ()=>G.open('3',sent.item.id)
);

assert.equal(G.list('3').items.length,0);

console.log('PASS: Recipient isolation');

const opened=G.open('2',sent.item.id);

assert.equal(
  opened.item.item.id,
  payload.itemId
);

assert.equal(
  opened.item.message,
  payload.message
);

assert.equal(
  G.open('2',sent.item.id).duplicate,
  true
);

assert.equal(
  db.prepare('SELECT COUNT(*) n FROM inventory').get().n,
  1
);

console.log('PASS: One-time inventory grant');

G.settings('2',false);

assert.throws(()=>G.send('1',{
  ...payload,requestId:'test-request-000002'
}));

G.settings('2',true);

G.block('2','1','block');

assert.throws(()=>G.send('1',{
  ...payload,requestId:'test-request-000003'
}));

G.block('2','1','unblock');

console.log('PASS: Receiving preferences and blocks');

assert.throws(()=>G.send('3',{
  ...payload,requestId:'test-request-000004'
}));

assert.throws(()=>G.send('1',{
  ...payload,
  peerId:'1',
  requestId:'test-request-000005'
}));

console.log('PASS: Balance and self-gift protection');

db.prepare(`
  UPDATE users SET is_frozen=1 WHERE id='1'
`).run();

assert.throws(()=>G.send('1',{
  ...payload,requestId:'test-request-000006'
}));

console.log('PASS: Frozen account protection');

assert.equal(
  db.prepare('SELECT COUNT(*) n FROM transactions').get().n,
  1
);

assert.equal(
  db.prepare('SELECT psc FROM users WHERE id=?').get('1').psc,
  155
);

console.log('ALL GIFT STUDIO TESTS PASSED');

db.close();
