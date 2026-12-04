import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import express from 'express';

import {
  mountSocial
} from '../src/api/personalization/social.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users(
    id TEXT PRIMARY KEY,
    name TEXT,
    is_frozen INTEGER DEFAULT 0
  );

  INSERT INTO users VALUES
    ('1','Member A',0),
    ('2','Member B',0),
    ('3','Member C',0);

  CREATE TABLE member_room_privacy(
    user_id TEXT PRIMARY KEY,
    visibility TEXT
  );

  INSERT INTO member_room_privacy
  VALUES ('2','public');
`);

const app=express();

app.use(express.json());

function requireUser(req,res,next){
  req.dbUser=db.prepare(`
    SELECT * FROM users WHERE id=?
  `).get(req.headers['x-test-user']||'');

  if(!req.dbUser){
    return res.sendStatus(401);
  }

  next();
}

function auth(req,res){
  return req.dbUser;
}

function read(uid){
  return {
    avatar:{testIdentity:String(uid)},
    room:{items:[]},
    revision:0
  };
}

mountSocial(app,db,requireUser,auth,read);

const server=app.listen(0,'127.0.0.1');

await new Promise(resolve=>
  server.once('listening',resolve)
);

const base='http://127.0.0.1:'+
  server.address().port+
  '/personalization/social';

async function req(uid,path='',body){
  const r=await fetch(base+path,{
    method:body?'POST':'GET',
    headers:{
      'content-type':'application/json',
      'x-test-user':uid
    },
    body:body?JSON.stringify(body):undefined
  });

  return {
    status:r.status,
    data:await r.json()
  };
}

try{
  const invite=await req('1','/invite',{
    peerId:'2',kind:'photo'
  });

  assert.equal(invite.status,200);

  const id=invite.data.item.id;

  assert.equal(
    (await req('1','/session/'+id)).status,
    404
  );

  console.log('PASS: Avatar hidden before consent');

  assert.equal(
    (await req('1','/decision',{
      id,action:'accept'
    })).status,409
  );

  assert.equal(
    (await req('3','/decision',{
      id,action:'accept'
    })).status,409
  );

  console.log('PASS: Recipient-only acceptance');

  const accepted=await req('2','/decision',{
    id,action:'accept'
  });

  assert.equal(accepted.status,200);

  const photo=await req('1','/session/'+id);

  assert.equal(photo.data.avatar.testIdentity,'1');
  assert.equal(photo.data.peerAvatar.testIdentity,'2');

  assert.equal(
    (await req('3','/session/'+id)).status,
    404
  );

  console.log('PASS: Consented avatar and account isolation');

  await req('2','/decision',{id,action:'cancel'});

  assert.equal(
    (await req('1','/session/'+id)).status,
    404
  );

  console.log('PASS: Consent revocation');

  const visit=await req('1','/invite',{
    peerId:'2',kind:'visit'
  });

  const vid=visit.data.item.id;

  await req('2','/decision',{
    id:vid,action:'accept'
  });

  const room=await req('1','/session/'+vid);

  assert.equal(room.data.host.id,'2');
  assert.equal(room.data.visitor.id,'1');

  db.prepare(`
    UPDATE member_room_privacy
    SET visibility='private' WHERE user_id='2'
  `).run();

  assert.equal(
    (await req('1','/session/'+vid)).status,
    403
  );

  console.log('PASS: Room privacy rechecked');

  await req('2','/block',{
    peerId:'1',action:'block'
  });

  assert.equal(
    (await req('1','/invite',{
      peerId:'2',kind:'photo'
    })).status,400
  );

  assert.equal(
    (await req('1','/session/'+vid)).status,404
  );

  console.log('PASS: Block and session cancellation');

  await req('2','/block',{
    peerId:'1',action:'unblock'
  });

  db.prepare(`
    UPDATE users SET is_frozen=1 WHERE id='2'
  `).run();

  assert.equal(
    (await req('2')).status,403
  );

  console.log('PASS: Frozen account protection');
  console.log('ALL SOCIAL STUDIO TESTS PASSED');

}finally{
  await new Promise(resolve=>server.close(resolve));
  db.close();
}
