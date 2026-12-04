import assert from 'node:assert/strict';
import Database from 'better-sqlite3';

import {
  createCommunityIntelligence,
  communityIntent
} from '../src/services/raka/community.js';

const db=new Database(':memory:');
const now=Date.UTC(2026,11,4,7);

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    is_frozen INTEGER
  );

  INSERT INTO users VALUES
    ('1',0),('2',0),('3',1);

  CREATE TABLE community_events(
    id INTEGER PRIMARY KEY,
    title TEXT,
    starts_at INTEGER,
    ends_at INTEGER,
    status TEXT
  );

  CREATE TABLE post_letters(
    id TEXT PRIMARY KEY,
    recipient_id TEXT,
    opened_at INTEGER
  );

  INSERT INTO post_letters VALUES
    ('l1','1',NULL),
    ('l2','1',100),
    ('l3','2',NULL);

  CREATE TABLE studio_gift_deliveries(
    id TEXT PRIMARY KEY,
    recipient_id TEXT,
    opened_at INTEGER
  );

  INSERT INTO studio_gift_deliveries VALUES
    ('g1','1',NULL);

  CREATE TABLE avatar_social_sessions(
    id TEXT PRIMARY KEY,
    sender_id TEXT,
    recipient_id TEXT,
    status TEXT,
    expires_at INTEGER
  );

  CREATE TABLE avatar_social_blocks(
    user_id TEXT,
    blocked_id TEXT
  );
`);

const C=createCommunityIntelligence({
  db,
  missionList:uid=>uid==='1'
    ?[{title:'Daily Arcade',done:true,claimed:false,rewardPsc:10}]
    :[],
  onlineIds:()=>['1','2','3','2'],
  clock:()=>now
});

const ask=(text,uid='1',scope='web-private')=>
  C.answer(uid,text,scope);

assert.equal(
  communityIntent('mas raka cek misi gua'),
  'missions'
);

assert.equal(communityIntent('mas raka ngopi'),null);

assert.ok(ask('cek misi').text.includes('10 PSC'));

assert.ok(
  !ask('cek misi','1','telegram-group').text.includes('10 PSC')
);

console.log('PASS: Private mission information');

assert.ok(ask('ada surat baru').text.includes('1 surat'));

assert.ok(
  !ask('ada surat baru','1','telegram-group').text.includes('1 surat')
);

assert.ok(ask('ada hadiah baru').text.includes('1 hadiah'));

assert.ok(ask('ada hadiah baru','2').text.includes('Belum'));

console.log('PASS: Personal inbox isolation');

assert.ok(ask('agenda').text.includes('Belum ada event'));

const insert=db.prepare(`
  INSERT INTO community_events
  VALUES (?,?,?,?,?)
`);

insert.run(1,'Game Night',now-1000,now+1000,'published');
insert.run(2,'Fashion Show',now+2000,now+3000,'published');
insert.run(3,'Cancelled Event',now,now+1000,'cancelled');
insert.run(4,'Past Event',now-5000,now-1000,'published');

const agenda=ask('agenda','1','telegram-group');

assert.ok(agenda.text.includes('Game Night'));
assert.ok(agenda.text.includes('Fashion Show'));
assert.ok(!agenda.text.includes('Cancelled Event'));
assert.ok(!agenda.text.includes('Past Event'));

console.log('PASS: Actual event data and valid phases');

assert.equal(C.online(),2);

console.log('PASS: Unique active member count');

db.prepare(`
  INSERT INTO avatar_social_sessions
  VALUES (?,?,?,?,?)
`).run('invite','2','1','pending',now+1000);

assert.ok(ask('ada undangan').text.includes('1 undangan'));

db.exec("INSERT INTO avatar_social_blocks VALUES ('1','2')");

assert.ok(ask('ada undangan').text.includes('Belum'));

console.log('PASS: Invitation privacy and block filtering');

assert.ok(ask('cek misi','3').text.includes('dibatasi'));

assert.equal(ask('cek misi','3').action,null);

console.log('PASS: Frozen account protection');

db.close();

console.log('ALL RAKA COMMUNITY TESTS PASSED');
