import Database from 'better-sqlite3';
import assert from 'node:assert/strict';

import {
  PROFILE_COLLECTION
} from '../src/api/personalization/profileCollection.js';

import {
  createProfileCosmetics
} from '../src/services/profileCosmetics.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1',0),('2',0),('3',1);

  CREATE TABLE personalization_owned(
    user_id TEXT,
    item_id TEXT,
    PRIMARY KEY(user_id,item_id)
  );

  INSERT INTO personalization_owned VALUES
    ('1','lp-rose-vase'),
    ('1','lp-mini-speaker'),
    ('1','lp-heart-pop');
`);

const E=createProfileCosmetics(db);

assert.equal(PROFILE_COLLECTION.length,12);

assert.equal(
  new Set(PROFILE_COLLECTION.map(i=>i.id)).size,
  12
);

const selected={
  left:'lp-rose-vase',
  right:'lp-mini-speaker',
  emote:'lp-heart-pop',
  motion:'walk'
};

assert.deepEqual(
  E.save('1',selected),selected
);

assert.throws(()=>E.save('2',selected));
assert.throws(()=>E.save('3',selected));
assert.throws(()=>E.save('99',selected));

assert.throws(()=>E.save('1',{
  ...selected,right:'lp-rose-vase'
}));

assert.throws(()=>E.save('1',{
  ...selected,emote:'lp-rose-vase'
}));

assert.throws(()=>E.save('1',{
  ...selected,left:'lp-star-lantern'
}));

assert.throws(()=>E.save('1',{
  ...selected,motion:'invalid'
}));

assert.deepEqual(E.get('1'),selected);
assert.equal(E.get('2').left,'');

assert.equal(
  E.save('1',{
    ...selected,motion:'idle'
  }).motion,
  'idle'
);

db.prepare(`
  DELETE FROM personalization_owned
  WHERE user_id=? AND item_id=?
`).run('1','lp-rose-vase');

assert.equal(E.get('1').left,'');

console.log('PASS: Twelve unique cosmetic items');
console.log('PASS: Owned-item equipment');
console.log('PASS: Account and slot isolation');
console.log('PASS: Duplicate decor prevention');
console.log('PASS: Invalid motion rejected');
console.log('PASS: Frozen account protection');
console.log('PASS: Ownership revocation');

db.close();

console.log('ALL PROFILE COSMETICS TESTS PASSED');
