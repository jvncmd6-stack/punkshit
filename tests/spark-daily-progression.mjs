import assert from 'node:assert/strict';
import Database from 'better-sqlite3';

import {
  createSparkEngineV2
} from '../src/services/spark/engineV2.js';

import {
  createDailyProgression
} from '../src/services/spark/dailyProgression.js';

const db=new Database(':memory:');

db.pragma('foreign_keys=ON');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1','Alpha',0),
    ('2','Beta',0),
    ('3','Gamma',0);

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
    (2,'paired',100,7,600,'Nova','{}');

  CREATE TABLE spark_recovery_registry(
    pair_id INTEGER PRIMARY KEY,
    pair_created_at INTEGER,
    a_id TEXT,b_id TEXT,
    status TEXT,a_ok INTEGER,b_ok INTEGER,
    revision INTEGER
  );

  INSERT INTO spark_recovery_registry VALUES
    (1,100,'1','2','approved',1,1,4),
    (2,100,'1','3','approved',1,1,4);

  CREATE TABLE community_activity_events(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    kind TEXT,
    source_id TEXT,
    peer_id TEXT,
    day TEXT,
    created_at INTEGER,
    UNIQUE(kind,source_id)
  );

  CREATE TABLE connection_blocks(
    user_id TEXT,blocked_id TEXT
  );
`);

let now=Date.parse('2026-12-05T01:00:00Z');
let seq=0;

const E=createSparkEngineV2(db,()=>now);
const D=createDailyProgression(db,E,()=>now);

function activity(uid,kind,peer=null){
  now+=61000;

  const event={
    userId:uid,
    kind,
    sourceId:'test-'+(++seq)
  };

  db.prepare(`
    INSERT INTO community_activity_events(
      user_id,kind,source_id,peer_id,
      day,created_at
    ) VALUES(?,?,?,?,?,?)
  `).run(
    uid,kind,event.sourceId,peer,
    E.dayAt(now),now
  );

  return {
    event,
    result:D.process(event)
  };
}

// Events before activation must not qualify the pair.
for(let i=0;i<5;i++){
  activity('1','chat');
}

activity('1','social','2');

now+=61000;

const first=E.activate('1',1).id;
const second=E.activate('1',2).id;

activity('1','social','3');

assert.equal(E.state('1',first).mine,false);
assert.equal(E.state('1',second).mine,false);

console.log('PASS: No pre-recovery activity replay');

assert.deepEqual(D.process({
  userId:'1',
  kind:'chat',
  sourceId:'fake-event'
}),[]);

console.log('PASS: Unverified event rejection');

for(let i=0;i<5;i++){
  activity('1','chat');
}

assert.equal(E.state('1',first).mine,false);
assert.equal(E.state('1',second).mine,true);

const reply=activity('1','social','2');

assert.equal(E.state('1',first).mine,true);
assert.equal(E.state('1',first).xp,1380);

D.process(reply.event);

assert.equal(E.state('1',first).xp,1380);

console.log('PASS: Per-partner qualification');
console.log('PASS: Daily event replay protection');

for(let i=0;i<5;i++){
  activity('2','chat');
}

activity('2','social','3');

assert.equal(E.state('2',first).mine,false);

activity('2','social','1');

assert.equal(E.state('1',first).qualified,true);
assert.equal(E.state('1',first).streak,13);
assert.equal(E.state('1',first).xp,1410);

assert.equal(E.state('1',second).streak,7);
assert.equal(E.state('1',second).xp,610);

console.log('PASS: Mutual qualification and pair isolation');

now+=86400000;

db.exec(`
  INSERT INTO connection_blocks
  VALUES ('1','2')
`);

for(let i=0;i<5;i++){
  activity('1','chat');
}

activity('1','social','2');

assert.equal(
  db.prepare(`
    SELECT xp FROM spark_v2_pairs WHERE id=?
  `).get(first).xp,
  1410
);

console.log('PASS: Blocked pair receives no XP');

db.exec('DELETE FROM connection_blocks');

db.exec(`
  UPDATE spark_recovery_registry
  SET status='revoked',revision=5
  WHERE pair_id=1
`);

activity('1','chat');

assert.equal(
  db.prepare(`
    SELECT xp FROM spark_v2_pairs WHERE id=?
  `).get(first).xp,
  1410
);

console.log('PASS: Revoked pair receives no XP');

const legacy=db.prepare(`
  SELECT streak,xp FROM spark_pairs WHERE id=1
`).get();

assert.equal(legacy.streak,12);
assert.equal(legacy.xp,1370);

console.log('PASS: Legacy progression untouched');

db.close();

console.log('ALL SPARK DAILY PROGRESSION TESTS PASSED');
