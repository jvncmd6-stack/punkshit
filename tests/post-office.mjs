import assert from 'node:assert/strict';
import {createPostOffice} from '../src/api/postoffice/engine.js';

let db;
try{
  const {default:Database}=await import('better-sqlite3');
  db=new Database(':memory:');
}catch(error){
  if(error.code!=='ERR_MODULE_NOT_FOUND')throw error;
  const {DatabaseSync}=await import('node:sqlite');
  db=new DatabaseSync(':memory:');
  db.transaction=f=>{
    const withMode=mode=>(...args)=>{
      db.exec('BEGIN '+mode);
      try{const value=f(...args);db.exec('COMMIT');return value}
      catch(err){db.exec('ROLLBACK');throw err}
    };
    return Object.assign(withMode('DEFERRED'),{immediate:withMode('IMMEDIATE')});
  };
}

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,name TEXT,psc INTEGER,is_frozen INTEGER DEFAULT 0
  );

  INSERT INTO users VALUES
    ('1','Sender',100,0),
    ('2','Recipient',100,0),
    ('3','Other',0,0);

  CREATE TABLE transactions(
    id INTEGER PRIMARY KEY,user_id TEXT,type TEXT,
    amount INTEGER,note TEXT,created_at INTEGER
  );

  CREATE TABLE studio_gift_blocks(
    user_id TEXT,blocked_id TEXT,
    PRIMARY KEY(user_id,blocked_id)
  );
`);

const P=createPostOffice(db);

const payload={
  peerId:'2',
  subject:'Hello',
  body:'A private letter.',
  stationeryId:'classic',
  requestId:'post-test-request-001'
};

const a=P.send('1',payload);

assert.equal(a.balance,100);
assert.equal(P.list('2').unread,1);
assert.equal(P.list('2').items[0].body,null);
assert.equal(P.list('3').items.length,0);
assert.throws(()=>P.open('3',a.item.id));

console.log('PASS: Free delivery and recipient isolation');

assert.equal(P.open('2',a.item.id).body,payload.body);
assert.equal(P.list('2').unread,0);

console.log('PASS: Letter reveal');

const premium={
  ...payload,stationeryId:'royal',
  requestId:'post-test-request-002'
};

assert.equal(P.send('1',premium).balance,85);
assert.equal(P.send('1',premium).duplicate,true);
assert.throws(()=>P.send('1',{...premium,body:'Changed'}));

assert.equal(
  db.prepare('SELECT COUNT(*) n FROM transactions').get().n,1
);

console.log('PASS: Atomic premium debit and replay protection');

P.archive('2',a.item.id,true);

assert.equal(
  P.list('2').items.find(i=>i.id===a.item.id).archived,true
);

assert.equal(
  P.list('1').items.find(i=>i.id===a.item.id).archived,false
);

assert.throws(()=>P.archive('3',a.item.id,true));

console.log('PASS: Archive isolation');

P.saveDraft('2',{
  peerId:'1',subject:'Reply',
  body:'Draft only',replyTo:a.item.id
});

assert.equal(P.draft('2').body,'Draft only');
assert.equal(P.draft('1'),null);

console.log('PASS: Draft isolation');

P.settings('2',false);

assert.throws(()=>P.send('1',{
  ...payload,requestId:'post-test-request-003'
}));

P.settings('2',true);
P.block('2','1','block');

assert.throws(()=>P.send('1',{
  ...payload,requestId:'post-test-request-004'
}));

P.block('2','1','unblock');

db.exec("INSERT INTO studio_gift_blocks VALUES ('2','1')");

assert.throws(()=>P.send('1',{
  ...payload,requestId:'post-test-request-005'
}));

db.exec('DELETE FROM studio_gift_blocks');

console.log('PASS: Receiving settings and cross-app blocks');

assert.throws(()=>P.send('3',{
  ...premium,requestId:'post-test-request-006'
}));

assert.throws(()=>P.send('1',{
  ...payload,body:'x'.repeat(3001),
  requestId:'post-test-request-007'
}));

assert.throws(()=>P.send('3',{
  ...payload,peerId:'1',replyTo:a.item.id,
  requestId:'post-test-request-008'
}));

// Stage a paid letter, lose the delivery response, then reopen as either account.
const recovering={
  ...premium,peerId:'3',subject:'Recover after disconnect',
  requestId:'post-test-request-010'
};
assert.equal(P.prepareAttempt('1',recovering).state,'pending');
assert.equal(P.attempt('2'),null);
assert.equal(P.attempt('3'),null);
assert.throws(()=>P.sendAttempt('2',recovering.requestId));
assert.equal(P.finishAttempt('2',recovering.requestId,'edit').state,'changed');
assert.equal(P.list('3').unread,0);
assert.throws(()=>P.prepareAttempt('1',{...recovering,body:'Edited without resolving'}));
P.sendAttempt('1',recovering.requestId); // Transport drops response after commit.
const receipt=P.attempt('1');
assert.equal(receipt.state,'sent');
assert.equal(receipt.balance,70);
assert.equal(receipt.body,undefined);
assert.equal(receipt.subject,undefined);
assert.equal(P.attempt('3'),null);
assert.equal(P.sendAttempt('1',recovering.requestId).id,receipt.id);
assert.equal(P.finishAttempt('1',recovering.requestId,'edit').state,'sent');
assert.equal(P.list('3').unread,1);
assert.equal(db.prepare('SELECT COUNT(*) n FROM transactions').get().n,2);
assert.equal(db.prepare('SELECT content_json FROM post_attempts WHERE user_id=?').get('1').content_json,'');
assert.equal(P.finishAttempt('1',recovering.requestId,'ack').state,'done');
assert.throws(()=>P.sendAttempt('1',recovering.requestId));

const restore={...premium,peerId:'3',subject:'Keep my draft',requestId:'post-test-request-011'};
P.saveDraft('1',{...payload,subject:'Different draft'});
P.prepareAttempt('1',restore); // No delivery request was processed.
assert.equal(P.attempt('1').replacesDraft,true);
assert.throws(()=>P.finishAttempt('1',restore.requestId,'edit'));
assert.equal(P.finishAttempt('1',restore.requestId,'edit',true).state,'draft');
assert.equal(P.draft('1').subject,'Keep my draft');
assert.equal(P.draft('1').body,restore.body);
assert.equal(P.attempt('1'),null);
assert.equal(P.draft('3'),null);
assert.throws(()=>P.sendAttempt('1',restore.requestId)); // Late send after cancellation.
assert.equal(P.list('3').unread,1);

const retry={...premium,peerId:'3',subject:'Try after connection returns',requestId:'post-test-request-012'};
P.prepareAttempt('1',retry);
P.settings('3',false);
assert.throws(()=>P.sendAttempt('1',retry.requestId));
assert.equal(P.attempt('1').state,'pending');
assert.equal(P.active('1').psc,70);
P.settings('3',true);
assert.equal(P.sendAttempt('1',retry.requestId).state,'sent');
assert.equal(P.active('1').psc,55);
assert.equal(P.draft('1').subject,'Keep my draft');
assert.equal(P.list('3').unread,2);
console.log('PASS: Surat recovery, owner isolation, one paid delivery, safe draft restoration');

db.prepare('UPDATE users SET is_frozen=1 WHERE id=?').run('1');

assert.throws(()=>P.send('1',{
  ...payload,requestId:'post-test-request-009'
}));

assert.throws(()=>P.list('1'));

console.log('PASS: Validation and frozen account protection');

db.close();

console.log('ALL POST OFFICE TESTS PASSED');
