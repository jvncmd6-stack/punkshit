import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';
import {formatUser} from '../services/syncEngine.js';

export const missionRouter=Router();

const DAY=86400000;
const WIB=7*3600000;

function periods(now=Date.now()){
  const day=Math.floor((now+WIB)/DAY);
  const weekday=new Date(day*DAY).getUTCDay();
  const monday=day-(weekday+6)%7;

  const key=n=>new Date(n*DAY)
    .toISOString().slice(0,10);

  return {
    daily:key(day),
    weekly:key(monday),
    weekStart:monday*DAY-WIB,
    weekEnd:(monday+7)*DAY-WIB
  };
}

function missions(uid,p=periods()){

  const user=db.prepare(
    'SELECT * FROM users WHERE id=?'
  ).get(uid);

  const shared=Boolean(db.prepare(`
    SELECT 1 FROM saweran
    WHERE creator_id=?
      AND created_at>=?
      AND created_at<?
      AND total_amount>remaining_amount
      AND EXISTS (
        SELECT 1 FROM saweran_claims c
        WHERE c.saweran_id=saweran.id
          AND c.user_id!=saweran.creator_id
          AND c.amount>0
      )
    LIMIT 1
  `).get(uid,p.weekStart,p.weekEnd));

  const list=[
    {
      id:'d_absen',
      period:'daily',
      title:'Absen Nyawa Hari Ini',
      rewardPsc:0,
      rewardCred:0,
      done:user.last_absen===p.daily,
      claimed:user.last_absen===p.daily
    },
    {
      id:'w_social',
      period:'weekly',
      title:'Berbagi Saweran ke Warga',
      rewardPsc:20,
      rewardCred:15,
      done:shared,
      claimed:false
    }
  ];

  for(const m of list){
    const claim=db.prepare(`
      SELECT 1 FROM mission_claims
      WHERE user_id=? AND mission_id=?
        AND period_key=?
    `).get(uid,m.id,p[m.period]);

    if(claim)m.claimed=true;
  }

  return list;
}

missionRouter.get('/missions',requireUser,(req,res)=>{
  res.set('Cache-Control','private, no-store');

  res.json({
    missions:missions(req.dbUser.id)
  });
});

missionRouter.post('/missions/claim',requireUser,(req,res)=>{
  res.set('Cache-Control','private, no-store');

  const uid=String(req.dbUser.id);

  if(uid!==String(req.tgUser?.id)){
    return res.status(401).json({
      error:'Unauthorized'
    });
  }

  if(Number(req.dbUser.is_frozen)){
    return res.status(403).json({
      error:'Akun dibatasi.'
    });
  }

  const id=String(req.body?.missionId||'');

  if(id!=='w_social'){
    return res.status(400).json({
      error:'Misi ini belum tersedia untuk klaim.'
    });
  }

  const result=db.transaction(()=>{
    const p=periods();
    const m=missions(uid,p).find(x=>x.id===id);

    if(!m?.done){
      return {error:'Selesaikan misi terlebih dahulu.'};
    }

    const inserted=db.prepare(`
      INSERT OR IGNORE INTO mission_claims
        (user_id,mission_id,period_key,claimed_at)
      VALUES(?,?,?,?)
    `).run(uid,id,p[m.period],Date.now());

    if(m.claimed || !inserted.changes){
      return {error:'Hadiah sudah diklaim.'};
    }

    db.prepare(`
      UPDATE users
      SET psc=psc+?,cred=cred+?
      WHERE id=?
    `).run(m.rewardPsc,m.rewardCred,uid);

    db.prepare(`
      INSERT INTO transactions
        (user_id,type,amount,note,created_at)
      VALUES(?,?,?,?,?)
    `).run(
      uid,'mission',m.rewardPsc,
      'Reward '+m.title,Date.now()
    );

    return {
      ok:true,
      rewardPsc:m.rewardPsc,
      rewardCred:m.rewardCred
    };
  }).immediate();

  if(result.error){
    return res.status(400).json(result);
  }

  const row=db.prepare(
    'SELECT * FROM users WHERE id=?'
  ).get(uid);

  res.json({
    ...result,
    user:formatUser(row),
    missions:missions(uid),
    message:'Hadiah misi berhasil masuk.'
  });
});

export {missions};
