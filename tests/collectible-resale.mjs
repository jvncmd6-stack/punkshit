import Database from 'better-sqlite3';
import assert from 'node:assert/strict';

import {
  createResaleEngine
} from '../src/api/marketplace/resaleEngine.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    psc INTEGER,
    is_frozen INTEGER DEFAULT 0
  );

  INSERT INTO users VALUES
    ('a','Seller',100,0),
    ('b','Buyer',200,0),
    ('c','Poor Buyer',1,0),
    ('d','Frozen',200,1);

  CREATE TABLE personalization_owned(
    user_id TEXT,
    item_id TEXT,
    price INTEGER,
    acquired_at INTEGER,
    PRIMARY KEY(user_id,item_id)
  );

  CREATE TABLE transactions(
    user_id TEXT,type TEXT,amount INTEGER,
    note TEXT,created_at INTEGER
  );

  CREATE TABLE member_personalization(
    user_id TEXT PRIMARY KEY,
    avatar_json TEXT,
    room_json TEXT
  );

  CREATE TABLE member_personalization_presets(
    user_id TEXT,
    kind TEXT,
    config_json TEXT
  );

  CREATE TABLE profile_cosmetic_equipment(
    user_id TEXT PRIMARY KEY,
    left_id TEXT,
    right_id TEXT,
    emote_id TEXT
  );

  CREATE TABLE connection_blocks(
    user_id TEXT,
    blocked_id TEXT
  );

  INSERT INTO personalization_owned VALUES
    ('a','test-top',60,0),
    ('a','test-decor',25,0),
    ('a','test-wall',40,0),
    ('a','test-chair',50,0);
`);

const catalog=[
  {
    id:'test-top',name:'Blouse',
    kind:'top',value:'blouse',price:60
  },
  {
    id:'test-decor',name:'Rose Vase',
    kind:'profileDecor',value:'rose',price:25
  },
  {
    id:'test-wall',name:'Wallpaper',
    kind:'wall',value:'rose_wall',price:40
  },
  {
    id:'test-chair',name:'Reading Chair',
    kind:'furniture',value:'chair',price:50
  }
];

const E=createResaleEngine(db,catalog);

const balance=id=>db.prepare(`
  SELECT psc FROM users WHERE id=?
`).get(id).psc;

const owns=(uid,id)=>Boolean(db.prepare(`
  SELECT 1 FROM personalization_owned
  WHERE user_id=? AND item_id=?
`).get(uid,id));

assert.throws(()=>E.create('b',{
  itemId:'test-top',price:30
}));

assert.throws(()=>E.create('a',{
  itemId:'test-top',price:61
}));

assert.throws(()=>E.create('a',{
  itemId:'test-top',price:1.5
}));

db.prepare(`
  INSERT INTO member_personalization
  VALUES(?,?,?)
`).run(
  'a',
  JSON.stringify({top:'blouse'}),
  JSON.stringify({
    wall:'rose_wall',
    items:[{type:'chair'}]
  })
);

for(const itemId of [
  'test-top','test-wall','test-chair'
]){
  assert.throws(()=>E.create('a',{
    itemId,price:20
  }));
}

db.prepare(`
  DELETE FROM member_personalization
`).run();

db.prepare(`
  INSERT INTO member_personalization_presets
  VALUES(?,?,?)
`).run(
  'a','avatar',
  JSON.stringify({top:'blouse'})
);

assert.throws(()=>E.create('a',{
  itemId:'test-top',price:30
}));

db.prepare(`
  DELETE FROM member_personalization_presets
`).run();

db.prepare(`
  INSERT INTO profile_cosmetic_equipment
  VALUES(?,?,?,?)
`).run('a','test-decor','','');

assert.throws(()=>E.create('a',{
  itemId:'test-decor',price:20
}));

db.prepare(`
  DELETE FROM profile_cosmetic_equipment
`).run();

const {id}=E.create('a',{
  itemId:'test-top',price:50
});

assert.ok(owns('a','test-top'));

assert.throws(()=>E.create('a',{
  itemId:'test-top',price:45
}));

assert.throws(()=>E.buy('a',{
  id,expectedPrice:50
}));

assert.throws(()=>E.buy('b',{
  id,expectedPrice:40
}));

assert.throws(()=>E.buy('c',{
  id,expectedPrice:50
}));

assert.throws(()=>E.buy('d',{
  id,expectedPrice:50
}));

assert.equal(balance('a'),100);
assert.equal(balance('b'),200);

db.prepare(`
  INSERT INTO connection_blocks
  VALUES('a','b')
`).run();

assert.equal(E.snapshot('b').items.length,0);

assert.throws(()=>E.buy('b',{
  id,expectedPrice:50
}));

db.prepare(`
  DELETE FROM connection_blocks
`).run();

db.prepare(`
  INSERT INTO member_personalization
  VALUES(?,?,?)
`).run(
  'a',
  JSON.stringify({top:'blouse'}),
  JSON.stringify({items:[]})
);

assert.throws(()=>E.buy('b',{
  id,expectedPrice:50
}));

db.prepare(`
  DELETE FROM member_personalization
`).run();

assert.equal(E.snapshot('b').items.length,1);

const purchased=E.buy('b',{
  id,expectedPrice:50
});

assert.ok(purchased.ok);
assert.equal(balance('a'),148);
assert.equal(balance('b'),150);

assert.ok(!owns('a','test-top'));
assert.ok(owns('b','test-top'));

assert.equal(
  E.buy('b',{
    id,expectedPrice:50
  }).alreadyPurchased,
  true
);

assert.equal(balance('b'),150);
assert.equal(balance('a'),148);

assert.throws(()=>E.buy('c',{
  id,expectedPrice:50
}));

assert.equal(
  db.prepare(`
    SELECT COUNT(*) AS n
    FROM transactions
  `).get().n,2
);

const another=E.create('a',{
  itemId:'test-decor',price:20
});

assert.throws(()=>E.cancel('b',{
  id:another.id
}));

assert.ok(E.cancel('a',{
  id:another.id
}).ok);

assert.ok(owns('a','test-decor'));

assert.equal(
  E.snapshot('a').history.length,1
);

console.log('PASS: Owned items only');
console.log('PASS: Price validation');
console.log('PASS: Outfit and room equipment protection');
console.log('PASS: Preset and cosmetic protection');
console.log('PASS: Duplicate listing protection');
console.log('PASS: Self purchase rejected');
console.log('PASS: Stale price rejected');
console.log('PASS: Insufficient balance protection');
console.log('PASS: Frozen account and cross-block');
console.log('PASS: Equipment rechecked during checkout');
console.log('PASS: Atomic ownership and PSC transfer');
console.log('PASS: One-time settlement and replay safety');
console.log('PASS: Cancellation retains ownership');

db.close();

console.log('ALL COLLECTIBLE RESALE TESTS PASSED');
