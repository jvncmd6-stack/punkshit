import assert from 'node:assert/strict';
import Database from 'better-sqlite3';

import {
  createSparkIdentity
} from '../src/services/spark/identity.js';

const db=new Database(':memory:');

db.pragma('foreign_keys=ON');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    username TEXT,
    name TEXT,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1','alpha','Alpha',0),
    ('2','beta','Beta',0),
    ('3','gamma','Gamma',0);

  CREATE TABLE spark_pairs(
    id INTEGER PRIMARY KEY,
    user1 TEXT,user2 TEXT,status TEXT,
    streak INTEGER,xp INTEGER,
    pet_name TEXT,created_at INTEGER
  );

  INSERT INTO spark_pairs VALUES
    (1,'alpha','beta','paired',42,1250,'Ember',100),
    (2,'alpha','gamma','paired',15,500,'Nova',200);

  CREATE TABLE connection_blocks(
    user_id TEXT,
    blocked_id TEXT
  );
`);

const E=createSparkIdentity(db);

assert.equal(E.inspect('1','alpha').length,2);

assert.equal(
  E.inspect('1','alpha')[0].streak,
  undefined
);

assert.equal(
  E.inspect('3','alpha').length,0
);

assert.throws(
  ()=>E.confirm('3','gamma',1,true)
);

console.log('PASS: Legacy candidate isolation');

E.confirm('1','alpha',1,true);

assert.equal(
  E.inspect('1','alpha')[0].identity,
  'pending'
);

E.confirm('2','beta',1,true);

let item=E.inspect('1','alpha')[0];

assert.equal(item.identity,'verified');
assert.equal(item.streak,42);
assert.equal(item.xp,1250);
assert.equal(item.petName,'Ember');

console.log('PASS: Mutual binding preserves progression');

db.exec("UPDATE users SET username='beta_new' WHERE id='2'");

item=E.inspect('2','beta_new')[0];

assert.equal(item.identity,'verified');
assert.equal(item.partner.id,'1');
assert.equal(item.legacyReady,false);

db.exec("UPDATE users SET username='beta' WHERE id='3'");

assert.ok(
  !E.inspect('3','beta').some(i=>i.pairId===1)
);

console.log('PASS: Username reassignment cannot claim verified identity');

db.exec(`
  INSERT INTO connection_blocks VALUES ('1','2')
`);

assert.ok(
  !E.inspect('1','alpha').some(i=>i.pairId===1)
);

db.exec('DELETE FROM connection_blocks');

console.log('PASS: Cross-application blocking');

db.exec(`
  UPDATE users SET username='gamma' WHERE id='3'
`);

E.confirm('1','alpha',2,true);

E.confirm('1','alpha',2,false);

assert.equal(
  E.inspect('1','alpha').find(i=>i.pairId===2).myConsent,
  false
);

console.log('PASS: Pending consent withdrawal');

db.exec(`
  DELETE FROM spark_pairs WHERE id=1
`);

assert.equal(
  db.prepare(`
    SELECT COUNT(*) n FROM spark_identity_bindings
    WHERE pair_id=1
  `).get().n,0
);

console.log('PASS: Binding lifecycle cleanup');

db.close();

console.log('ALL SPARK IDENTITY TESTS PASSED');
