import assert from 'node:assert/strict';
import Database from 'better-sqlite3';

import {
  createDiscovery
} from '../src/api/discovery/engine.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    username TEXT,
    member_no TEXT,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1','Alpha','alpha','001',0),
    ('2','Beta','beta','002',0),
    ('3','Gamma','gamma','003',0),
    ('4','Frozen','frozen','004',1);

  CREATE TABLE member_connections(
    a_id TEXT,b_id TEXT,status TEXT
  );

  CREATE TABLE connection_settings(
    user_id TEXT,receiving INTEGER
  );

  CREATE TABLE connection_blocks(
    user_id TEXT,blocked_id TEXT
  );
`);

const D=createDiscovery(db);

assert.equal(D.settings('1').enabled,false);
assert.equal(D.discover('1').items.length,0);

D.save('1',{
  enabled:true,
  interests:['music','design'],
  introduction:'Hello'
});

D.save('2',{
  enabled:true,
  interests:['music','design'],
  introduction:'Hi'
});

D.save('3',{
  enabled:false,
  interests:['music'],
  introduction:'Private'
});

assert.equal(D.discover('1').items.length,1);
assert.equal(D.discover('1').items[0].id,'2');
assert.equal(D.discover('1').items[0].common.length,2);

console.log('PASS: Opt-in discovery and matching');

assert.throws(()=>D.save('1',{
  enabled:true,
  interests:['invalid'],
  introduction:''
}));

assert.throws(()=>D.save('4',{
  enabled:true,
  interests:['music'],
  introduction:''
}));

console.log('PASS: Interest validation and frozen protection');

assert.equal(D.discover('1','gaming').items.length,0);
assert.equal(D.discover('1','music').items.length,1);

console.log('PASS: Interest filtering');

D.hide('1','2',true);

assert.equal(D.discover('1').items.length,0);
assert.equal(D.discover('2').items.length,1);
assert.equal(D.hidden('1').length,1);

D.hide('1','2',false);

assert.equal(D.discover('1').items.length,1);

console.log('PASS: Private hide and restore');

db.exec("INSERT INTO connection_blocks VALUES ('2','1')");

assert.equal(D.discover('1').items.length,0);

db.exec('DELETE FROM connection_blocks');

db.exec(`
  INSERT INTO member_connections
  VALUES ('1','2','accepted')
`);

assert.equal(D.discover('1').items.length,0);

db.exec('DELETE FROM member_connections');

db.exec(`
  INSERT INTO connection_settings VALUES ('2',0)
`);

assert.equal(D.discover('1').items.length,0);

console.log('PASS: Blocks and receiving preferences');

db.close();

console.log('ALL DISCOVERY TESTS PASSED');
