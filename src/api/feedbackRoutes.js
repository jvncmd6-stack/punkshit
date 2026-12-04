import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';

export const feedbackRouter=Router();

const base='/feedback';
const staff=u=>['owner','admin','moderator'].includes(u?.role);

db.exec(`
  CREATE TABLE IF NOT EXISTS member_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    priority TEXT NOT NULL DEFAULT 'normal',
    response TEXT NOT NULL DEFAULT '',
    handled_by TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_feedback_user
    ON member_feedback(user_id,created_at);

  CREATE INDEX IF NOT EXISTS idx_feedback_status
    ON member_feedback(status,updated_at);
`);

feedbackRouter.use(base,requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  if(String(req.dbUser.id)!==String(req.tgUser?.id)){
    return res.status(401).json({error:'Unauthorized'});
  }

  if(Number(req.dbUser.is_frozen)){
    return res.status(403).json({error:'Akun dibatasi.'});
  }

  next();
});

function admin(req,res,next){
  if(!staff(req.dbUser)){
    return res.status(403).json({
      error:'Khusus pengurus.'
    });
  }
  next();
}

feedbackRouter.get(base, (req,res)=>{
  const rows=db.prepare(`
    SELECT id,category,title,description,status,
      priority,response,created_at,updated_at
    FROM member_feedback
    WHERE user_id=?
    ORDER BY created_at DESC LIMIT 50
  `).all(req.dbUser.id);

  res.json({
    reports:rows,
    canManage:staff(req.dbUser)
  });
});

feedbackRouter.post(base+'/submit',(req,res)=>{
  const category=String(req.body?.category||'');
  const title=String(req.body?.title||'').trim();
  const description=String(req.body?.description||'').trim();

  if(!['bug','feature','design','other'].includes(category)
    || title.length<4 || title.length>80
    || description.length<10 || description.length>2000){
    return res.status(400).json({
      error:'Periksa kategori, judul dan detail laporan.'
    });
  }

  const uid=String(req.dbUser.id);
  const now=Date.now();

  const result=db.transaction(()=>{
    const count=db.prepare(`
      SELECT COUNT(*) AS n FROM member_feedback
      WHERE user_id=? AND created_at>?
    `).get(uid,now-86400000).n;

    if(count>=5)return null;

    return db.prepare(`
      INSERT INTO member_feedback
      (user_id,category,title,description,created_at,updated_at)
      VALUES(?,?,?,?,?,?)
    `).run(uid,category,title,description,now,now);
  }).immediate();

  if(!result){
    return res.status(429).json({
      error:'Maksimal 5 laporan dalam 24 jam.'
    });
  }

  res.json({ok:true,id:Number(result.lastInsertRowid)});
});

feedbackRouter.get(base+'/manage',admin,(req,res)=>{
  const reports=db.prepare(`
    SELECT f.*,u.name
    FROM member_feedback f
    LEFT JOIN users u ON u.id=f.user_id
    ORDER BY
      CASE WHEN f.status='resolved' THEN 1 ELSE 0 END,
      CASE WHEN f.priority='high' THEN 0 ELSE 1 END,
      f.updated_at DESC
    LIMIT 100
  `).all();

  res.json({reports});
});

feedbackRouter.post(base+'/manage',admin,(req,res)=>{
  const id=Number(req.body?.id);
  const status=String(req.body?.status||'');
  const priority=String(req.body?.priority||'');
  const response=String(req.body?.response||'').trim();
  const revision=Number(req.body?.updatedAt);

  if(!Number.isSafeInteger(id)
    || !Number.isSafeInteger(revision)
    || !['open','review','planned','resolved','closed'].includes(status)
    || !['low','normal','high'].includes(priority)
    || response.length>1500){
    return res.status(400).json({
      error:'Perubahan laporan tidak valid.'
    });
  }

  const result=db.prepare(`
    UPDATE member_feedback
    SET status=?,priority=?,response=?,handled_by=?,
      updated_at=MAX(updated_at+1,?)
    WHERE id=? AND updated_at=?
  `).run(
    status,priority,response,
    req.dbUser.id,Date.now(),id,revision
  );

  if(!result.changes){
    return res.status(409).json({
      error:'Laporan sudah berubah. Refresh terlebih dahulu.'
    });
  }

  res.json({ok:true});
});

feedbackRouter.get(base+'/diagnostics',admin,(req,res)=>{
  const count=(sql)=>db.prepare(sql).get().n;

  res.json({
    uptimeSeconds:Math.floor(process.uptime()),
    memoryMb:Math.round(process.memoryUsage().rss/1048576),
    members:count('SELECT COUNT(*) AS n FROM users'),
    tables:count(`
      SELECT COUNT(*) AS n FROM sqlite_master
      WHERE type='table'
    `),
    openReports:count(`
      SELECT COUNT(*) AS n FROM member_feedback
      WHERE status NOT IN ('resolved','closed')
    `),
    negativeBalances:count(`
      SELECT COUNT(*) AS n FROM users WHERE psc<0
    `)
  });
});
