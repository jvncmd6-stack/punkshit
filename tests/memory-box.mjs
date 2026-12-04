import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {createMemoryBox} from '../src/api/memory/engine.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1','Sender',0),
    ('2','Recipient',0),
    ('3','Other',0);

  CREATE TABLE post_letters(
    id TEXT PRIMARY KEY,
    sender_id TEXT,recipient_id TEXT,
    subject TEXT,body TEXT,stationery_id TEXT,
    created_at INTEGER,opened_at INTEGER
  );

  INSERT INTO post_letters VALUES
    ('l1','1','2','A letter','Private body','classic',100,200),
    ('l2','1','2','Sealed','Hidden body','classic',300,NULL);

  CREATE TABLE studio_gift_deliveries(
    id TEXT PRIMARY KEY,
    sender_id TEXT,recipient_id TEXT,
    item_id TEXT,message TEXT,
    created_at INTEGER,opened_at INTEGER
  );

  INSERT INTO studio_gift_deliveries VALUES
    ('g1','1','2','studio-gift-coffee','For you',400,500),
    ('g2','1','2','studio-gift-teddy','Hidden',600,NULL);
`);

const M=createMemoryBox(db);

assert.equal(M.list('2').items.length,2);
assert.equal(M.list('1').items.length,0);
assert.equal(M.list('3').items.length,0);

assert.throws(()=>M.detail('2','letter','l2'));
assert.throws(()=>M.detail('2','gift','g2'));

console.log('PASS: Unopened and unrelated memories excluded');

assert.equal(
  M.detail('2','letter','l1').body,
  'Private body'
);

assert.equal(
  M.detail('2','gift','g1').message,
  'For you'
);

assert.throws(()=>M.detail('3','letter','l1'));

console.log('PASS: Private detail authorization');

M.saveFavorite('2','letter','l1',true);

assert.equal(
  M.list('2',{favorite:'1'}).items.length,1
);

assert.throws(
  ()=>M.saveFavorite('3','letter','l1',true)
);

M.saveFavorite('2','letter','l1',false);

assert.equal(
  M.list('2',{favorite:'1'}).items.length,0
);

console.log('PASS: Favorite isolation and removal');

assert.equal(M.list('2',{q:'coffee'}).items.length,1);
assert.equal(M.list('2',{kind:'letter'}).items.length,1);
assert.equal(M.list('2',{peer:'3'}).items.length,0);

console.log('PASS: Search and collection filters');

db.prepare(`
  UPDATE users SET is_frozen=1 WHERE id='2'
`).run();

assert.throws(()=>M.list('2'));

console.log('PASS: Frozen account protection');

db.close();

console.log('ALL MEMORY BOX TESTS PASSED');
