import express from 'express';
import crypto from 'node:crypto';
import {db} from '../../database/db.js';
import {getAuthUser} from './arenaData.js';
import {ENV} from '../../config/env.js';

export const arenaChallengeRouter=express.Router();

db.exec(`
  CREATE TABLE IF NOT EXISTS arena_challenges (
    id TEXT PRIMARY KEY,
    sender_id TEXT NOT NULL,
    recipient_id TEXT NOT NULL,
    game TEXT NOT NULL,
    mode TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at INTEGER NOT NULL,
    accepted_at INTEGER DEFAULT 0,
    expires_at INTEGER NOT NULL,
    winner_id TEXT DEFAULT ''
  );

  CREATE INDEX IF NOT EXISTS arena_challenge_sender
  ON arena_challenges(sender_id,status);

  CREATE INDEX IF NOT EXISTS arena_challenge_recipient
  ON arena_challenges(recipient_id,status);

  CREATE TABLE IF NOT EXISTS arena_control (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  INSERT OR IGNORE INTO arena_control
  VALUES ('challenges_enabled','1');
`);

const games={
  trivia:['easy','medium','hard'],
  react:['classic','bo5','nightmare'],
  whack:['easy','medium','hard'],
  memory:['easy','medium','hard']
};

function auth(req,res,write=false){
  const u=getAuthUser(req,res);
  if(!u){
    res.status(401).json({error:'Unauthorized'});
    return null;
  }
  if(write && Number(u.is_frozen)===1){
    res.status(403).json({error:'Akun dibatasi.'});
    return null;
  }
  res.set('Cache-Control','private, no-store');
  return u;
}

function enabled(){
  return db.prepare(`
    SELECT value FROM arena_control
    WHERE key='challenges_enabled'
  `).get()?.value==='1';
}

function staff(u){
  return u.role==='admin' || u.role==='owner' ||
    (ENV.OWNER_IDS||[]).map(String).includes(String(u.id));
}

function expire(){
  db.prepare(`
    UPDATE arena_challenges SET status='expired'
    WHERE status='pending' AND expires_at<?
  `).run(Date.now());
}

function score(uid,c){
  const fn=c.game==='react'?'MIN':'MAX';

  return db.prepare(`
    SELECT ${fn}(score) AS score
    FROM arcade_scores
    WHERE user_id=? AND game=? AND mode=?
      AND created_at>=? AND created_at<=?
  `).get(uid,c.game,c.mode,c.accepted_at,c.expires_at).score;
}

function settle(c){
  if(c.status!=='active')return c;

  const a=score(c.sender_id,c);
  const b=score(c.recipient_id,c);

  if(Date.now()<c.expires_at)return c;

  let winner='';

  if(a!==null && b===null)winner=c.sender_id;
  else if(a===null && b!==null)winner=c.recipient_id;
  else if(a!==null && b!==null && a!==b){
    winner=c.game==='react'?
      (a<b?c.sender_id:c.recipient_id):
      (a>b?c.sender_id:c.recipient_id);
  }

  db.prepare(`
    UPDATE arena_challenges
    SET status='finished',winner_id=?
    WHERE id=? AND status='active'
  `).run(winner,c.id);

  return {...c,status:'finished',winner_id:winner};
}

arenaChallengeRouter.get('/arena/challenges',(req,res)=>{
  const u=auth(req,res);
  if(!u)return;

  expire();

  const rows=db.prepare(`
    SELECT c.*,a.name AS senderName,b.name AS recipientName
    FROM arena_challenges c
    JOIN users a ON a.id=c.sender_id
    JOIN users b ON b.id=c.recipient_id
    WHERE c.sender_id=? OR c.recipient_id=?
    ORDER BY c.created_at DESC LIMIT 40
  `).all(u.id,u.id);

  const items=rows.map(row=>{
    const c=settle(row);
    const incoming=String(c.recipient_id)===String(u.id);

    return {
      id:c.id,
      game:c.game,
      mode:c.mode,
      status:c.status,
      incoming,
      opponent:incoming?c.senderName:c.recipientName,
      expiresAt:c.expires_at,
      myScore:c.accepted_at?score(u.id,c):null,
      opponentScore:c.accepted_at?
        score(incoming?c.sender_id:c.recipient_id,c):null,
      result:c.status==='finished'?
        (!c.winner_id?'draw':
          String(c.winner_id)===String(u.id)?'win':'lose'):null
    };
  });

  res.json({enabled:enabled(),items,games});
});

arenaChallengeRouter.get('/arena/challenges/members',(req,res)=>{
  const u=auth(req,res);
  if(!u)return;

  const q=String(req.query.q||'').slice(0,40);

  const items=db.prepare(`
    SELECT id,name,username FROM users
    WHERE id<>? AND name LIKE ?
    ORDER BY name LIMIT 50
  `).all(u.id,'%'+q+'%');

  res.json({items});
});

arenaChallengeRouter.post('/arena/challenges/create',(req,res)=>{
  const u=auth(req,res,true);
  if(!u)return;
  if(!enabled())return res.status(503).json({
    error:'Challenge sedang dinonaktifkan.'
  });

  const {recipientId,game,mode}=req.body||{};

  if(!Object.hasOwn(games,game) ||
     !games[game].includes(mode)){
    return res.status(400).json({error:'Game tidak valid.'});
  }

  const target=db.prepare(
    'SELECT * FROM users WHERE id=?'
  ).get(String(recipientId||''));

  if(!target || String(target.id)===String(u.id) ||
     Number(target.is_frozen)===1){
    return res.status(400).json({
      error:'Member tidak tersedia.'
    });
  }

  expire();

  const now=Date.now();

  const sent=db.prepare(`
    SELECT COUNT(*) AS n FROM arena_challenges
    WHERE sender_id=? AND created_at>=?
  `).get(u.id,now-86400000).n;

  if(sent>=5)return res.status(429).json({
    error:'Maksimal 5 challenge dalam 24 jam.'
  });

  const existing=db.prepare(`
    SELECT id FROM arena_challenges
    WHERE status IN ('pending','active')
      AND expires_at>?
      AND ((sender_id=? AND recipient_id=?)
        OR (sender_id=? AND recipient_id=?))
  `).get(now,u.id,target.id,target.id,u.id);

  if(existing)return res.status(409).json({
    error:'Masih ada challenge dengan member ini.'
  });

  const id=crypto.randomUUID();

  db.prepare(`
    INSERT INTO arena_challenges
    (id,sender_id,recipient_id,game,mode,
     status,created_at,expires_at)
    VALUES (?,?,?,?,?,'pending',?,?)
  `).run(id,u.id,target.id,game,mode,now,now+86400000);

  res.json({ok:true,id});
});

arenaChallengeRouter.post('/arena/challenges/respond',(req,res)=>{
  const u=auth(req,res,true);
  if(!u)return;

  const {id,decision}=req.body||{};

  if(!['accept','decline','cancel'].includes(decision)){
    return res.status(400).json({error:'Aksi tidak valid.'});
  }

  expire();

  const c=db.prepare(`
    SELECT * FROM arena_challenges WHERE id=?
  `).get(String(id||''));

  if(!c || c.status!=='pending'){
    return res.status(404).json({error:'Challenge tidak aktif.'});
  }

  const owner=decision==='cancel'?c.sender_id:c.recipient_id;

  if(String(owner)!==String(u.id)){
    return res.status(403).json({error:'Forbidden'});
  }

  if(decision==='accept' && !enabled()){
    return res.status(503).json({error:'Challenge dinonaktifkan.'});
  }

  const now=Date.now();

  if(decision==='accept'){
    db.prepare(`
      UPDATE arena_challenges
      SET status='active',accepted_at=?,expires_at=?
      WHERE id=? AND status='pending'
    `).run(now,now+3600000,c.id);
  }else{
    db.prepare(`
      UPDATE arena_challenges SET status=?
      WHERE id=? AND status='pending'
    `).run(decision==='cancel'?'cancelled':'declined',c.id);
  }

  res.json({ok:true});
});

arenaChallengeRouter.get('/arena/daily-challenge',(req,res)=>{
  const u=auth(req,res);
  if(!u)return;

  const day=Math.floor((Date.now()+25200000)/86400000);
  const start=day*86400000-25200000;

  const pool=[
    {game:'trivia',title:'Otak Masih Nyala',target:300},
    {game:'whack',title:'Rusuh Seperlunya',target:100},
    {game:'memory',title:'Jangan Pikun Dulu',target:100}
  ];

  const task=pool[day%pool.length];

  const best=db.prepare(`
    SELECT MAX(score) AS score FROM arcade_scores
    WHERE user_id=? AND game=? AND created_at>=?
  `).get(u.id,task.game,start).score||0;

  res.json({
    ...task,
    progress:Math.min(best,task.target),
    best,
    done:best>=task.target,
    endsAt:start+86400000
  });
});

arenaChallengeRouter.get('/admin/arena/control',(req,res)=>{
  const u=auth(req,res);
  if(!u)return;
  if(!staff(u))return res.status(403).json({error:'Forbidden'});

  res.json({
    enabled:enabled(),
    total:db.prepare(
      'SELECT COUNT(*) AS n FROM arena_challenges'
    ).get().n,
    active:db.prepare(`
      SELECT COUNT(*) AS n FROM arena_challenges
      WHERE status='active' AND expires_at>?
    `).get(Date.now()).n
  });
});

arenaChallengeRouter.post('/admin/arena/control',(req,res)=>{
  const u=auth(req,res,true);
  if(!u)return;
  if(!staff(u))return res.status(403).json({error:'Forbidden'});

  if(typeof req.body?.enabled!=='boolean'){
    return res.status(400).json({error:'Setting tidak valid.'});
  }

  db.prepare(`
    UPDATE arena_control SET value=?
    WHERE key='challenges_enabled'
  `).run(req.body.enabled?'1':'0');

  res.json({ok:true,enabled:enabled()});
});
