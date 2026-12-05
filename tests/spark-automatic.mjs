import Database from 'better-sqlite3';
import assert from 'node:assert/strict';

import {createSparkRecovery}
  from '../src/services/spark/recovery.js';

import {createSparkEngineV2}
  from '../src/services/spark/engineV2.js';

import {createAutomaticRecovery}
  from '../src/services/spark/automaticRecovery.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    username TEXT,
    created_at INTEGER,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1','Owner','owner',10,0),
    ('2','Partner','partner',10,0),
    ('3','Other','other',10,0);

  CREATE TABLE spark_pairs(
    id INTEGER PRIMARY KEY,
    user1 TEXT,user2 TEXT,
    status TEXT,created_at INTEGER,
    streak INTEGER,xp INTEGER,
    pet_name TEXT,pet_style TEXT
  );

  INSERT INTO spark_pairs VALUES
    (8,'owner','partner','paired',
      100,12,1370,'cebol','{}'),
    (9,'owner','missing','paired',
      100,4,200,'Spark','{}');

  CREATE TRIGGER protect_legacy
  BEFORE UPDATE ON spark_pairs
  BEGIN
    SELECT RAISE(ABORT,'Legacy protected');
  END;
`);

createSparkRecovery(db);

const E=createSparkEngineV2(db);
const R=createAutomaticRecovery(db,E);

assert.equal(R.prepare().prepared,1);
assert.equal(R.prepare().prepared,0);
assert.equal(R.mine('3').length,0);

const input={
  pairId:8,
  revision:1,
  evidenceRef:'test-evidence-001',
  verified:true
};

assert.throws(()=>R.finalize('1',input));

R.confirm('1',{
  pairId:8,revision:1,allow:true
});

assert.throws(()=>R.finalize('1',{
  ...input,revision:2
}));

R.confirm('2',{
  pairId:8,revision:2,allow:true
});

assert.throws(()=>R.finalize('1',{
  ...input,revision:3,verified:false
}));

const restored=R.finalize('1',{
  ...input,revision:3
});

const state=E.state('1',restored.id);

assert.equal(state.streak,12);
assert.equal(state.xp,1370);
assert.equal(state.petName,'cebol');

assert.equal(E.list('2').length,1);
assert.equal(E.list('3').length,0);
assert.equal(R.mine('1').length,0);

assert.throws(()=>R.finalize('1',{
  ...input,revision:3
}));

assert.equal(
  db.prepare(
    'SELECT xp FROM spark_pairs WHERE id=8'
  ).get().xp,
  1370
);

console.log('PASS: Automatic candidate preparation');
console.log('PASS: Mutual confirmation required');
console.log('PASS: Historical evidence attestation required');
console.log('PASS: Original XP and streak restored');
console.log('PASS: Duplicate migration rejected');
console.log('PASS: Legacy data unchanged');

db.close();

console.log('ALL AUTOMATIC RECOVERY TESTS PASSED');
