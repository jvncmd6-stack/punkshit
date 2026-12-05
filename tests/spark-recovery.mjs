import assert from 'node:assert/strict';
import Database from 'better-sqlite3';

import {
  createSparkRecovery
} from '../src/services/spark/recovery.js';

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
    ('1','Alpha','alpha',10,0),
    ('2','Beta','beta',10,0),
    ('3','Gamma','gamma',10,0),
    ('4','Reviewer','reviewer',10,0),
    ('5','New Account','new',200,0);

  CREATE TABLE spark_pairs(
    id INTEGER PRIMARY KEY,
    user1 TEXT,
    user2 TEXT,
    status TEXT,
    created_at INTEGER,
    streak INTEGER,
    xp INTEGER
  );

  INSERT INTO spark_pairs VALUES
    (1,'alpha','beta','paired',100,12,1370);

  CREATE TABLE connection_blocks(
    user_id TEXT,blocked_id TEXT
  );

  CREATE TRIGGER protect_pairs
  BEFORE UPDATE ON spark_pairs
  BEGIN
    SELECT RAISE(ABORT,'Spark maintenance');
  END;
`);

let authorized=true;

const E=createSparkRecovery(
  db,Date.now,
  uid=>authorized&&uid==='4'
);

const request={
  pairId:1,
  aId:'1',
  bId:'2',
  reviewerId:'4',
  evidenceRef:'historical-record-test-001'
};

assert.throws(()=>E.nominate({
  ...request,evidenceRef:''
}));

assert.throws(()=>E.nominate({
  ...request,bId:'5'
}));

assert.throws(()=>E.nominate({
  ...request,reviewerId:'1'
}));

assert.throws(()=>E.nominate({
  ...request,reviewerId:'3'
}));

authorized=false;

assert.throws(()=>E.nominate(request));

authorized=true;

E.nominate(request);

assert.throws(()=>E.reviewList('3'));

assert.equal(E.reviewList('4').length,1);

console.log('PASS: Unauthorized reviewer rejected');

assert.equal(E.mine('3').length,0);

console.log('PASS: Registry participant isolation');

assert.throws(
  ()=>E.consent('3',1,true,1)
);

assert.throws(
  ()=>E.approve('4',1,1)
);

E.consent('1',1,true,1);

assert.throws(
  ()=>E.consent('2',1,true,1)
);

E.consent('2',1,true,2);

assert.throws(
  ()=>E.approve('3',1,3)
);

authorized=false;

assert.throws(()=>E.approve('4',1,3));

authorized=true;

E.approve('4',1,3);

assert.equal(E.mine('1')[0].status,'approved');

console.log('PASS: Mutual consent and reviewer separation');
console.log('PASS: Revision conflict protection');

db.exec(`
  UPDATE users
  SET username='beta_new'
  WHERE id='2';

  UPDATE users
  SET username='beta'
  WHERE id='3';
`);

assert.equal(E.mine('2')[0].partner.id,'1');
assert.equal(E.mine('3').length,0);

console.log('PASS: Username reassignment protection');

db.exec(`
  INSERT INTO connection_blocks
  VALUES ('2','1');
`);

assert.equal(E.mine('1').length,0);

db.exec('DELETE FROM connection_blocks');

E.consent('2',1,false,4);

assert.equal(E.mine('1')[0].status,'review');

console.log('PASS: Blocking and consent withdrawal');

E.revoke('1',1,5);

assert.equal(E.mine('1').length,0);

const original=db.prepare(`
  SELECT streak,xp FROM spark_pairs WHERE id=1
`).get();

assert.equal(original.streak,12);
assert.equal(original.xp,1370);

console.log('PASS: Legacy progression preserved');

db.close();

console.log('ALL SPARK RECOVERY TESTS PASSED');
