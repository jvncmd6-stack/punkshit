import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import sharp from 'sharp';

import {
  createShowcase
} from '../src/api/showcase/engine.js';

import {
  showcaseReports
} from '../src/api/showcase/reports.js';

import {
  prepareArtwork
} from '../src/api/showcase/media.js';

const db=new Database(':memory:');

db.pragma('foreign_keys=ON');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    role TEXT,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1','Alpha','member',0),
    ('2','Beta','member',0),
    ('3','Admin','admin',0),
    ('4','Frozen','member',1);

  CREATE TABLE connection_blocks(
    user_id TEXT,
    blocked_id TEXT
  );

  CREATE TABLE member_connections(
    a_id TEXT,b_id TEXT,status TEXT
  );
`);

const E=createShowcase(db);
const R=showcaseReports(db,E);

const png=await sharp({
  create:{
    width:1200,
    height:1800,
    channels:3,
    background:'#b6c8ad'
  }
}).png().toBuffer();

const image=await prepareArtwork(png);

const meta=await sharp(image).metadata();

assert.equal(meta.format,'webp');
assert.ok(meta.width<=1080);
assert.ok(meta.height<=1600);

console.log('PASS: Image normalization');

const payload={
  title:'My artwork',
  caption:'A personal collection',
  category:'art',
  requestId:'test-request-0001',
  consent:true
};

assert.throws(()=>E.publish('1',{
  ...payload,consent:false
},image));

assert.throws(()=>E.publish('4',payload,image));

const item=E.publish('1',payload,image);

assert.equal(item.status,'pending');

assert.equal(
  E.publish('1',payload,image).id,
  item.id
);

console.log('PASS: Explicit consent and idempotent submission');

assert.equal(E.list('2').items.length,0);

assert.throws(()=>E.image('2',item.id));

assert.deepEqual(E.image('1',item.id),image);
assert.deepEqual(E.image('3',item.id),image);

assert.throws(()=>E.queue('2'));

console.log('PASS: Pending artwork privacy');

assert.throws(()=>E.review('2',{
  id:item.id,action:'approve'
}));

E.review('3',{
  id:item.id,action:'approve'
});

assert.equal(E.list('2').items.length,1);
assert.deepEqual(E.image('2',item.id),image);

console.log('PASS: Staff-only publication');

E.like('2',item.id,true);
E.like('2',item.id,true);

assert.equal(E.list('2').items[0].likes,1);

assert.throws(()=>E.like('1',item.id,true));

E.review('3',{
  id:item.id,action:'feature',value:true
});

assert.equal(
  E.list('2',{mode:'featured'}).items.length,1
);

console.log('PASS: Appreciation and curated Spotlight');

db.exec("INSERT INTO connection_blocks VALUES ('1','2')");

assert.equal(E.list('2').items.length,0);
assert.throws(()=>E.image('2',item.id));

db.exec('DELETE FROM connection_blocks');

console.log('PASS: Cross-app block enforcement');

R.submit('2',{
  id:item.id,
  reason:'privacy',
  detail:'Review request'
});

assert.throws(()=>R.list('2'));

const report=R.list('3')[0];

R.resolve('3',{
  id:report.id,
  action:'takedown'
});

assert.equal(E.list('2').items.length,0);
assert.throws(()=>E.image('2',item.id));

console.log('PASS: Report and takedown access revocation');

assert.throws(()=>E.withdraw('2',item.id));

E.withdraw('1',item.id);

assert.throws(()=>E.image('1',item.id));
assert.throws(()=>E.image('3',item.id));

assert.equal(
  db.prepare(`
    SELECT COUNT(*) n FROM showcase_images
  `).get().n,0
);

console.log('PASS: Owner withdrawal and image deletion');

assert.throws(()=>E.list('4'));

assert.equal(
  db.pragma('quick_check',{simple:true}),
  'ok'
);

db.close();

console.log('ALL SHOWCASE TESTS PASSED');
