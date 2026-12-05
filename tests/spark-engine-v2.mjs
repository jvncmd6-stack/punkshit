import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {
  createSparkEngineV2
} from '../src/services/spark/engineV2.js';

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
    (1,'paired',100,12,1370,'Ember','{}'),
    (2,'paired',100,4,300,'Nova','{}');

  CREATE TABLE spark_recovery_registry(
    pair_id INTEGER PRIMARY KEY,
    pair_created_at INTEGER,
    a_id TEXT,b_id TEXT,
    status TEXT,a_ok INTEGER,b_ok INTEGER,
    revision INTEGER
  );

  INSERT INTO spark_recovery_registry VALUES
    (1,100,'1','2','approved',1,1,4),
    (2,100,'1','3','review',1,0,1);

  CREATE TABLE connection_blocks(
    user_id TEXT,
    blocked_id TEXT
  );

  CREATE TRIGGER protect_legacy
  BEFORE UPDATE ON spark_pairs
  BEGIN
    SELECT RAISE(ABORT,'Spark maintenance');
  END;
`);

let now=Date.parse('2026-12-05T10:00:00Z');

const E=createSparkEngineV2(db,()=>now);

assert.throws(()=>E.migrate(2));

assert.throws(()=>E.activate('3',1));
assert.throws(()=>E.activate('1',2));

assert.equal(E.list('1').length,0);

const first=E.activate('1',1);

assert.equal(first.state.legacyPairId,1);
assert.equal(first.state.streak,12);
assert.equal(first.state.xp,1370);

assert.equal(E.activate('2',1).imported,false);

console.log('PASS: Participant-only activation');

assert.equal(first.imported,true);
assert.equal(E.migrate(1).imported,false);

const id=first.id;

assert.equal(E.state('1',id).streak,12);
assert.equal(E.state('1',id).xp,1370);
assert.equal(E.state('1',id).petName,'Ember');

console.log('PASS: Approved recovery only');
console.log('PASS: Idempotent legacy migration');

assert.throws(()=>E.state('3',id));
assert.throws(()=>E.record('3',id));
assert.equal(E.list('3').length,0);

console.log('PASS: Participant isolation');

let result=E.record('1',id);

assert.equal(result.state.xp,1380);
assert.equal(result.state.streak,12);
assert.equal(result.state.qualified,false);

result=E.record('1',id);

assert.equal(result.duplicate,true);
assert.equal(result.state.xp,1380);

result=E.record('2',id);

assert.equal(result.state.xp,1410);
assert.equal(result.state.streak,13);
assert.equal(result.state.qualified,true);

E.record('2',id);

assert.equal(E.state('1',id).xp,1410);
assert.equal(E.state('1',id).streak,13);

console.log('PASS: Mutual daily qualification');
console.log('PASS: XP and streak replay protection');

db.exec(`
  UPDATE users SET username='beta_new'
  WHERE id='2';

  UPDATE users SET username='beta'
  WHERE id='3';
`);

assert.equal(E.state('2',id).partner.id,'1');
assert.throws(()=>E.state('3',id));

console.log('PASS: Stable account identity');

now+=86400000;

E.record('1',id);
E.record('2',id);

assert.equal(E.state('1',id).streak,14);

now+=2*86400000;

E.record('1',id);
E.record('2',id);

assert.equal(E.state('1',id).streak,1);
assert.equal(E.state('1',id).best,14);

console.log('PASS: Consecutive days and missed-day reset');

assert.equal(
  E.dayAt(Date.parse('2026-12-05T16:59:59Z')),
  '2026-12-05'
);

assert.equal(
  E.dayAt(Date.parse('2026-12-05T17:00:00Z')),
  '2026-12-06'
);

console.log('PASS: WIB midnight boundary');

db.exec(`
  INSERT INTO connection_blocks VALUES('1','2')
`);

assert.throws(()=>E.state('1',id));
assert.throws(()=>E.record('2',id));
assert.equal(E.list('1').length,0);

db.exec('DELETE FROM connection_blocks');

db.exec(`
  UPDATE users SET is_frozen=1 WHERE id='2'
`);

assert.throws(()=>E.record('1',id));

db.exec(`
  UPDATE users SET is_frozen=0 WHERE id='2'
`);

console.log('PASS: Blocking and frozen protection');

db.exec(`
  UPDATE spark_recovery_registry
  SET status='revoked',revision=5
  WHERE pair_id=1
`);

assert.throws(()=>E.state('1',id));
assert.throws(()=>E.record('1',id));
assert.throws(()=>E.migrate(1));
assert.throws(()=>E.activate('1',1));

console.log('PASS: Recovery revocation enforcement');

const legacy=db.prepare(`
  SELECT streak,xp FROM spark_pairs WHERE id=1
`).get();

assert.equal(legacy.streak,12);
assert.equal(legacy.xp,1370);

console.log('PASS: Original legacy data unchanged');

db.close();

console.log('ALL SPARK ENGINE V2 TESTS PASSED');
