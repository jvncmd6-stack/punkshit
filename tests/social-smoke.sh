#!/usr/bin/env bash
set -e
umask 077
cd "$(dirname "$0")/.."

TEST_DIR=$(mktemp -d)
trap 'rm -rf "$TEST_DIR"' EXIT

DATA_DIR="$TEST_DIR" DB_PATH="$TEST_DIR/punkshit.db" UPLOAD_DIR="$TEST_DIR/uploads" node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import express from 'express';
import path from 'node:path';

const {db,initDb}=await import('./src/database/db.js');
assert.equal(path.dirname(path.resolve(db.name)),path.resolve(process.env.DATA_DIR));
initDb();

const {kotakBirthdayRouter}=await import('./src/api/kotakBirthdayRoutes.js');

db.prepare(`
  INSERT INTO menfess
  (id,sender_id,category,text,status,created_at)
  VALUES (?,?,?,?,?,?)
`).run('test-post','102','Confession','Test message','approved',Date.now());

const app=express();
app.use(express.json());

app.use((req,res,next)=>{
  const id=req.get('x-test-user')||'102';
  req.tgUser={id};
  req.dbUser={
    id,
    name:'Test Member',
    role:id==='101'?'admin':'member',
    is_frozen:id==='104'?1:0
  };
  next();
});

app.use('/api',kotakBirthdayRouter);

const server=app.listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));
const base='http://127.0.0.1:'+server.address().port+'/api';

async function call(route,body,uid='102',expected=200){
  const r=await fetch(base+route,{
    method:body===undefined?'GET':'POST',
    headers:{
      'Content-Type':'application/json',
      'x-test-user':uid
    },
    body:body===undefined?undefined:JSON.stringify(body),
    signal:AbortSignal.timeout(10000)
  });
  const d=await r.json();
  assert.equal(r.status,expected,route+' '+JSON.stringify(d));
  return d;
}

try{
  let a=await call('/menfess/archive');
  assert.equal(a.items.length,1);
  assert.equal(a.items[0].sender_id,undefined);
  console.log('PASS: Archive privacy');

  await call('/menfess/reply',{
    menfessId:'invalid',text:'Test'
  },'102',404);

  const r=await call('/menfess/reply',{
    menfessId:'test-post',text:'Anonymous reply'
  });

  assert.equal(r.status,'pending');
  assert.equal(r.replies.length,0);

  await call('/menfess/reply',{
    menfessId:'test-post',text:'Spam'
  },'102',429);

  console.log('PASS: Reply validation and cooldown');

  await call('/admin/menfess/replies',undefined,'102',403);

  await call('/admin/menfess/replies/review',{
    id:r.replyId,decision:'approve'
  },'101');

  a=await call('/menfess/archive');
  assert.equal(a.items[0].replies.length,1);
  assert.equal(a.items[0].replies[0].sender_id,undefined);
  console.log('PASS: Reply moderation');

  assert.equal((await call('/menfess/my')).replies.length,1);
  assert.equal((await call('/menfess/my',undefined,'103')).replies.length,0);
  console.log('PASS: Private submissions');

  for(const emoji of ['🔥','❤️']){
    const x=await call('/menfess/reaction',{
      menfessId:'test-post',emoji
    });
    assert.equal(x.myReaction,emoji);
    assert.equal(x.reactions.reduce((n,r)=>n+r.count,0),1);
  }

  await call('/menfess/reaction',{
    menfessId:'test-post',emoji:'🔥'
  },'104',403);

  console.log('PASS: Reaction and frozen account');

  const report={
    targetType:'menfess',
    targetId:'test-post',
    reason:'spam'
  };

  await call('/social/report',report);
  assert.equal((await call('/social/report',report)).duplicate,true);

  await call('/admin/social/reports',undefined,'102',403);
  const reports=await call('/admin/social/reports',undefined,'101');
  assert.equal(reports.items.length,1);
  console.log('PASS: Report and admin access');

  assert.equal((await call('/secret/inbox')).enabled,false);
  await call('/secret/settings',{enabled:true});
  assert.equal((await call('/secret/inbox')).enabled,true);
  await call('/secret/settings',{enabled:false});
  assert.equal((await call('/secret/inbox')).enabled,false);
  console.log('PASS: Secret consent');

  await call('/admin/social/reports/review',{
    id:reports.items[0].id,decision:'hide'
  },'101');

  assert.equal((await call('/menfess/archive')).items.length,0);
  console.log('PASS: Content removal');

  console.log('ALL SOCIAL SMOKE TESTS PASSED');
}finally{
  await new Promise(r=>server.close(r));
  db.close();
}
JS
