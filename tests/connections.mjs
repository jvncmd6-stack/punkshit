import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {createConnections} from '../src/api/connections/engine.js';
import {sharedMoments} from '../src/api/connections/moments.js';

const db=new Database(':memory:');
let now=Date.now();

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1','Alpha',0),
    ('2','Beta',0),
    ('3','Gamma',0),
    ('4','Frozen',1);

  CREATE TABLE post_blocks(
    user_id TEXT,blocked_id TEXT
  );

  CREATE TABLE post_letters(
    sender_id TEXT,recipient_id TEXT,opened_at INTEGER
  );

  CREATE TABLE studio_gift_deliveries(
    sender_id TEXT,recipient_id TEXT,opened_at INTEGER
  );

  CREATE TABLE avatar_social_sessions(
    sender_id TEXT,recipient_id TEXT,
    kind TEXT,status TEXT,created_at INTEGER
  );
`);

const E=createConnections(db,()=>now);

assert.throws(()=>E.request('1','1'));
assert.throws(()=>E.request('1','4'));

const request=E.request('1','2');

assert.equal(request.status,'pending');
assert.equal(E.request('1','2').id,request.id);

assert.throws(()=>E.decision('1','2','accept'));

E.decision('2','1','accept');

assert.equal(E.list('1').stats.friends,1);
assert.equal(E.list('2').stats.friends,1);
assert.equal(E.list('3').stats.friends,0);

console.log('PASS: Mutual friendship and replay protection');

E.closeFriend('1','2',true);

assert.equal(E.detail('1','2').closeFriend,true);
assert.equal(E.detail('2','1').closeFriend,false);

console.log('PASS: Private Close Friends');

E.bestieAction('1','2','request');

assert.throws(()=>E.bestieAction('1','2','accept'));

E.bestieAction('2','1','accept');

assert.equal(E.list('1').stats.besties,1);
assert.equal(E.list('2').stats.besties,1);

E.request('1','3');
E.decision('3','1','accept');

assert.throws(()=>E.bestieAction('1','3','request'));

console.log('PASS: Mutual Bestie and exclusive slot');

assert.throws(()=>E.detail('3','2'));

db.exec(`
  INSERT INTO post_letters VALUES
    ('1','2',100),
    ('2','1',200),
    ('1','2',NULL),
    ('1','3',300);

  INSERT INTO studio_gift_deliveries VALUES
    ('2','1',400);

  INSERT INTO avatar_social_sessions VALUES
    ('1','2','photo','accepted',500),
    ('1','2','visit','pending',600);
`);

assert.equal(sharedMoments(db,'1','2').items.length,4);

console.log('PASS: Shared moment filtering');

E.block('2','1',true);

assert.equal(E.list('2').stats.friends,0);
assert.equal(E.list('1').stats.besties,0);

assert.throws(()=>E.request('1','2'));

assert.equal(
  db.prepare(`
    SELECT COUNT(*) n FROM connection_bestie_slots
  `).get().n,0
);

E.block('2','1',false);

assert.throws(()=>E.request('1','2'));

now+=86400001;

E.privacy.settings('2',false);
assert.throws(()=>E.request('1','2'));

E.privacy.settings('2',true);

db.exec("INSERT INTO post_blocks VALUES ('2','1')");

assert.throws(()=>E.request('1','2'));

db.exec('DELETE FROM post_blocks');

assert.equal(E.request('1','2').status,'pending');

console.log('PASS: Blocking, cleanup and request preferences');

assert.throws(()=>E.list('4'));

console.log('PASS: Frozen account protection');

db.close();

console.log('ALL CONNECTION TESTS PASSED');
