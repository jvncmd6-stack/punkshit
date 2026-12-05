import assert from 'node:assert/strict';
import Database from 'better-sqlite3';

import {
  createSparkEngineV2
} from '../src/services/spark/engineV2.js';

import {
  createSparkCompanion
} from '../src/services/spark/companion.js';

const db=new Database(':memory:');

db.pragma('foreign_keys=ON');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    username TEXT,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1','Alpha','alpha',0),
    ('2','Beta','beta',0),
    ('3','Gamma','gamma',0);

  CREATE TABLE spark_pairs(
    id INTEGER PRIMARY KEY,
    status TEXT,
    created_at INTEGER,
    streak INTEGER,
    xp INTEGER,
    pet_name TEXT,
    pet_style TEXT
  );

  INSERT INTO spark_pairs VALUES
    (1,'paired',100,12,1370,'Ember','{}');

  CREATE TABLE spark_recovery_registry(
    pair_id INTEGER PRIMARY KEY,
    pair_created_at INTEGER,
    a_id TEXT,b_id TEXT,
    status TEXT,a_ok INTEGER,b_ok INTEGER,
    revision INTEGER
  );

  INSERT INTO spark_recovery_registry VALUES
    (1,100,'1','2','approved',1,1,4);

  CREATE TABLE connection_blocks(
    user_id TEXT,blocked_id TEXT
  );
`);

const E=createSparkEngineV2(db);
const C=createSparkCompanion(db,E);

const id=E.activate('1',1).id;

const privateSettings={
  pairId:id,
  visibility:'private',
  position:'right'
};

const publicSettings={
  ...privateSettings,
  visibility:'members'
};

assert.equal(C.view('1','1'),null);

assert.throws(
  ()=>C.select('3',privateSettings)
);

C.select('1',privateSettings);

assert.equal(C.view('1','1').petName,'Ember');
assert.equal(C.view('1','1').streak,12);
assert.equal(C.view('3','1'),null);

console.log('PASS: Private profile by default');
console.log('PASS: Genuine Spark ownership');

assert.throws(
  ()=>C.select('1',publicSettings)
);

C.consent('1',id,true);

assert.throws(
  ()=>C.select('1',publicSettings)
);

assert.throws(
  ()=>C.consent('3',id,true)
);

C.consent('2',id,true);
C.select('1',publicSettings);

const published=C.view('3','1');

assert.deepEqual(
  Object.keys(published).sort(),
  ['appearance','evolution','petName','position','streak']
);

assert.equal(published.petName,'Ember');

console.log('PASS: Mutual publication consent');
console.log('PASS: Minimal public data');

C.consent('2',id,false);

assert.equal(C.view('3','1'),null);
assert.equal(C.view('1','1').petName,'Ember');

C.consent('2',id,true);

console.log('PASS: Consent withdrawal');

db.exec(`
  INSERT INTO connection_blocks
  VALUES ('2','3')
`);

assert.equal(C.view('3','1'),null);

db.exec('DELETE FROM connection_blocks');

db.exec(`
  INSERT INTO connection_blocks
  VALUES ('1','2')
`);

assert.equal(C.view('1','1'),null);
assert.equal(C.view('3','1'),null);

C.consent('2',id,false);

db.exec('DELETE FROM connection_blocks');

assert.equal(C.view('3','1'),null);

console.log('PASS: Blocking and safe withdrawal');

C.consent('2',id,true);

db.exec(`
  UPDATE users SET is_frozen=1 WHERE id='2'
`);

assert.equal(C.view('3','1'),null);

db.exec(`
  UPDATE users SET is_frozen=0 WHERE id='2'
`);

C.select('1',{pairId:null});

assert.equal(C.view('1','1'),null);
assert.equal(C.view('3','1'),null);

console.log('PASS: Frozen protection and unpin');

C.select('1',publicSettings);

db.exec(`
  UPDATE spark_recovery_registry
  SET status='revoked',revision=5
  WHERE pair_id=1
`);

assert.equal(C.view('1','1'),null);
assert.equal(C.view('3','1'),null);
assert.equal(C.mine('1').selection,null);

console.log('PASS: Recovery revocation protection');

db.close();

console.log('ALL SPARK COMPANION TESTS PASSED');
