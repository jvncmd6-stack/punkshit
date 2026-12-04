import {missionProgress} from '../services/activity/missionTracking.js';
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

  const progress=missionProgress(db,uid);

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
      id:'d_game',
      period:'daily',
      title:'Daily Arcade',
      rewardPsc:10,
      rewardCred:0,
      progress:progress.arcadeToday?1:0,
      target:1,
      done:progress.arcadeToday,
      claimed:false
    },
    {
      id:'w_absen5',
      period:'weekly',
      title:'Regular Attendance',
      rewardPsc:25,
      rewardCred:0,
      progress:Math.min(5,progress.attendanceDays),
      target:5,
      done:progress.attendanceDays>=5,
      claimed:false
    },
    {
      id:'w_game3',
      period:'weekly',
      title:'Arcade Regular',
      rewardPsc:25,
      rewardCred:0,
      progress:Math.min(3,progress.arcadeDays),
      target:3,
      done:progress.arcadeDays>=3,
      claimed:false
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

  if(![
    'd_game',
    'w_absen5',
    'w_game3',
    'w_social'
  ].includes(id)){
    return res.status(400).json({
      error:'Misi ini belum tersedia untuk klaim.'
    });
  }

  const result=db.transaction(()=>{
    const p=periods();
    const m=missions(uid,p).find(x=>x.id===id);

    if(m?.claimed){
      return {error:'Hadiah sudah diklaim.'};
    }

    if(!m?.done){
      return {error:'Selesaikan misi terlebih dahulu.'};
    }

    const inserted=db.prepare(`
      INSERT OR IGNORE INTO mission_claims
        (user_id,mission_id,period_key,claimed_at)
      VALUES(?,?,?,?)
    `).run(uid,id,p[m.period],Date.now());

    if(!inserted.changes){
      return {error:'Hadiah sudah diklaim.'};
    }

    const updated=db.prepare(`
      UPDATE users
      SET psc=psc+?,cred=cred+?
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).run(m.rewardPsc,m.rewardCred,uid);

    if(updated.changes!==1){
      throw new Error('Mission reward update failed');
    }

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

missionRouter.get(
  '/community/goals',
  requireUser,
  (req,res)=>{
    res.set('Cache-Control','private, no-store');

    if(Number(req.dbUser.is_frozen)){
      return res.status(403).json({
        error:'Akun dibatasi.'
      });
    }

    const p=periods();

    const count=db.prepare(`
      SELECT COUNT(DISTINCT a.user_id) AS n
      FROM mission_activity_days a
      JOIN users u ON u.id=a.user_id
      WHERE a.kind=?
        AND a.day BETWEEN ? AND ?
        AND COALESCE(u.is_frozen,0)=0
    `);

    const attendance=count.get(
      'attendance',p.daily,p.daily
    ).n;

    const arcade=count.get(
      'arcade',p.weekly,p.daily
    ).n;

    const active=db.prepare(`
      SELECT COUNT(DISTINCT a.user_id) AS n
      FROM community_activity_events a
      JOIN users u ON u.id=a.user_id
      WHERE a.day=?
        AND COALESCE(u.is_frozen,0)=0
    `).get(p.daily).n;

    const goals=[
      {
        id:'attendance',
        title:'Markas Penuh',
        period:'daily',
        progress:attendance,
        target:10
      },
      {
        id:'arcade',
        title:'Arcade Together',
        period:'weekly',
        progress:arcade,
        target:15
      },
      {
        id:'activity',
        title:'Hidupin Tongkrongan',
        period:'daily',
        progress:active,
        target:10
      }
    ];

    res.json({
      day:p.daily,
      week:p.weekly,
      goals:goals.map(g=>({
        ...g,
        completed:g.progress>=g.target
      }))
    });
  }
);

export {missions};
