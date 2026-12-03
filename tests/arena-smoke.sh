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

assert.equal(
  path.dirname(path.resolve(db.name)),
  path.resolve(process.env.DATA_DIR)
);

initDb();

const {gameRouter}=await import('./src/api/gameRoutes.js');

for(const [id,name,role] of [
  ['901','Arena Test A','member'],
  ['902','Arena Test B','member'],
  ['903','Arena Test Admin','admin']
]){
  const fixture={
    id,
    name,
    role,
    member_no:Number(id),
    created_at:Date.now(),
    updated_at:Date.now(),
    username:'arena_test_'+id,
    psc:0,
    street_cred:0
  };

  const columns=db.pragma('table_info(users)');
  const values={};

  for(const c of columns){
    if(Object.hasOwn(fixture,c.name)){
      values[c.name]=fixture[c.name];
    }else if(c.notnull && c.dflt_value===null){
      if(/INT|REAL|NUM|FLOAT|DOUBLE/i.test(c.type)){
        values[c.name]=0;
      }else if(/CHAR|TEXT|CLOB/i.test(c.type)){
        values[c.name]='test_'+id;
      }else{
        throw new Error('Fixture perlu nilai untuk '+c.name);
      }
    }
  }

  const keys=Object.keys(values);

  db.prepare(
    'INSERT INTO users ('+
    keys.map(k=>'"'+k.replaceAll('"','""')+'"').join(',')+
    ') VALUES ('+keys.map(()=>'?').join(',')+')'
  ).run(...Object.values(values));
}

const app=express();
app.use(express.json());

app.use((req,res,next)=>{
  const id=req.get('x-test-user')||'901';
  req.tgUser={id};
  req.dbUser=db.prepare(
    'SELECT * FROM users WHERE id=?'
  ).get(id);
  next();
});

app.use('/api',gameRouter);

const server=app.listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));

const base='http://127.0.0.1:'+server.address().port+'/api';

async function call(route,body,uid='901',expected=200){
  const r=await fetch(base+route,{
    method:body===undefined?'GET':'POST',
    headers:{
      'Content-Type':'application/json',
      'x-test-user':uid
    },
    body:body===undefined?undefined:JSON.stringify(body),
    signal:AbortSignal.timeout(10000)
  });

  const raw=await r.text();
  let d;

  try{
    d=JSON.parse(raw);
  }catch(err){
    console.error('FAILED ENDPOINT:',route);
    console.error('HTTP STATUS:',r.status);
    console.error('RESPONSE:',raw.slice(0,1500));
    throw new Error('Invalid API response: '+route);
  }
  assert.equal(r.status,expected,route+' '+JSON.stringify(d));
  return d;
}

try{
  await call('/arena/state');
  console.log('PASS: Arena state');

  await call('/arena/session/start',{game:'invalid'},'901',400);

  const a=await call('/arena/session/start',{
    game:'trivia',mode:'easy'
  });

  const b=await call('/arena/session/start',{
    game:'trivia',mode:'easy'
  });

  await call('/arena/session/finish',{
    sessionId:a.sessionId,result:{answers:[]}
  },'901',400);

  await call('/arena/session/finish',{
    sessionId:b.sessionId,result:{answers:[]}
  },'902',404);

  console.log('PASS: Session cancellation and ownership');

  const session=db.prepare(
    'SELECT * FROM arcade_sessions WHERE id=?'
  ).get(b.sessionId);

  db.prepare(
    'UPDATE arcade_sessions SET created_at=? WHERE id=?'
  ).run(Date.now()-10000,b.sessionId);

  const payload=JSON.parse(session.payload);

  const result=await call('/arena/session/finish',{
    sessionId:b.sessionId,
    result:{answers:payload.answers}
  });

  assert.equal(result.ok,true);

  await call('/arena/session/finish',{
    sessionId:b.sessionId,result:{answers:payload.answers}
  },'901',400);

  console.log('PASS: Trivia reward and replay protection');

  const history=await call('/arena/history');
  assert.equal(history.items.length,1);

  const board=await call(
    '/arena/leaderboard?game=trivia&period=daily'
  );
  assert.ok(board.rows.length>=1);

  const achievements=await call('/arena/achievements');
  assert.ok(achievements.unlocked>=1);

  console.log('PASS: History, leaderboard and achievements');

  const challenge=await call('/arena/challenges/create',{
    recipientId:'902',game:'trivia',mode:'easy'
  });

  await call('/arena/challenges/respond',{
    id:challenge.id,decision:'accept'
  },'901',403);

  await call('/arena/challenges/respond',{
    id:challenge.id,decision:'accept'
  },'902');

  const matches=await call('/arena/challenges');

  assert.equal(
    matches.items.find(x=>x.id===challenge.id).status,
    'active'
  );

  db.prepare(
    'UPDATE arena_challenges SET expires_at=? WHERE id=?'
  ).run(Date.now()-1,challenge.id);

  const settled=await call('/arena/challenges');

  assert.equal(
    settled.items.find(x=>x.id===challenge.id).status,
    'finished'
  );

  console.log('PASS: Challenge invitation and settlement');

  await call('/arena/daily-challenge');

  await call('/admin/arena/control',undefined,'901',403);

  await call('/admin/arena/control',{
    enabled:false
  },'903');

  await call('/arena/challenges/create',{
    recipientId:'902',game:'trivia',mode:'easy'
  },'901',503);

  await call('/admin/arena/control',{
    enabled:true
  },'903');

  console.log('PASS: Daily challenge and admin control');
  console.log('ALL ARENA SMOKE TESTS PASSED');

}finally{
  await new Promise(r=>server.close(r));
  db.close();
}
JS
