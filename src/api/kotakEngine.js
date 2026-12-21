
import { db } from '../database/db.js';
import { ENV } from '../config/env.js';
import { requireUser } from '../middlewares/authTma.js';

const DAY = 86400000;
const ARCHIVE_TTL = 7 * DAY;

export function initKotakEngine(database=db) {
  database.transaction(()=>{
    const cols=database.pragma(
      'table_info(menfess_replies)'
    ).map(c=>c.name);

    const additions={
      sender_id:'TEXT DEFAULT NULL',
      status:"TEXT NOT NULL DEFAULT 'approved'",
      reviewed_at:'INTEGER DEFAULT NULL',
      reviewed_by:'TEXT DEFAULT NULL'
    };

    for(const [name,type] of Object.entries(additions)){
      if(!cols.includes(name)){
        database.exec(
          'ALTER TABLE menfess_replies ADD COLUMN '+
          name+' '+type
        );
      }
    }

    database.exec(`
      CREATE INDEX IF NOT EXISTS kotak_reply_status
      ON menfess_replies(menfess_id,status,id);

      CREATE INDEX IF NOT EXISTS kotak_reply_sender
      ON menfess_replies(sender_id,created_at);
    `);
  })();
}

function fail(message,status=400){
  const err=new Error(message);
  err.status=status;
  throw err;
}

function staff(user){
  return Boolean(user && (
    (ENV.OWNER_IDS || []).map(String)
      .includes(String(user.id))
    || user.role==='admin'
  ));
}

function activeMenfess(id){
  return db.prepare(`
    SELECT id FROM menfess
    WHERE id=? AND status='approved'
      AND created_at>=?
  `).get(id,Date.now()-ARCHIVE_TTL);
}

function publicReplies(id){
  return db.prepare(`
    SELECT id,menfess_id,reply_text,created_at
    FROM (
      SELECT id,menfess_id,reply_text,created_at
      FROM menfess_replies
      WHERE menfess_id=? AND status='approved'
      ORDER BY id DESC LIMIT 10
    )
    ORDER BY id ASC
  `).all(id);
}

function archive(){
  return db.prepare(`
    SELECT id,category,text,created_at AS createdAt
    FROM menfess
    WHERE status='approved' AND created_at>=?
    ORDER BY created_at DESC
    LIMIT 30
  `).all(Date.now()-ARCHIVE_TTL).map(item=>({
    ...item,
    replies:publicReplies(item.id)
  }));
}

const submitReply=db.transaction((uid,body)=>{
  const id=String(body.menfessId || '').trim();
  const text=String(body.text || '').trim();

  if(text.length<2 || text.length>160){
    fail('Balasan harus 2 sampai 160 karakter.');
  }

  if(!activeMenfess(id)){
    fail('Menfess tidak tersedia atau kedaluwarsa.',404);
  }

  const last=db.prepare(`
    SELECT created_at FROM menfess_replies
    WHERE sender_id=?
    ORDER BY created_at DESC LIMIT 1
  `).get(uid);

  if(last && Date.now()-last.created_at<30000){
    fail('Tunggu 30 detik sebelum membalas lagi.',429);
  }

  const daily=db.prepare(`
    SELECT COUNT(*) AS c FROM menfess_replies
    WHERE sender_id=? AND created_at>=?
  `).get(uid,Date.now()-DAY).c;

  if(daily>=10){
    fail('Batas 10 balasan per 24 jam.',429);
  }

  const pending=db.prepare(`
    SELECT COUNT(*) AS c FROM menfess_replies
    WHERE sender_id=? AND status='pending'
  `).get(uid).c;

  if(pending>=3){
    fail('Maksimal 3 balasan menunggu moderasi.',429);
  }

  const result=db.prepare(`
    INSERT INTO menfess_replies
      (menfess_id,sender_id,reply_text,status,created_at)
    VALUES (?,?,?,'pending',?)
  `).run(id,uid,text,Date.now());

  return {
    replyId:Number(result.lastInsertRowid),
    status:'pending',
    replies:publicReplies(id),
    message:'Balasan masuk antrean moderasi.'
  };
});

function reviewQueue(){
  return db.prepare(`
    SELECT r.id,
           r.menfess_id AS menfessId,
           r.reply_text AS text,
           r.created_at AS createdAt,
           m.text AS parentText,
           m.category
    FROM menfess_replies r
    JOIN menfess m ON m.id=r.menfess_id
    WHERE r.status='pending'
      AND m.status='approved'
      AND m.created_at>=?
    ORDER BY r.created_at ASC
    LIMIT 50
  `).all(Date.now()-ARCHIVE_TTL);
}

const review=db.transaction((uid,body)=>{
  const id=body.id;
  const decision=body.decision;

  if(!Number.isSafeInteger(id) || id<1){
    fail('ID balasan tidak valid.');
  }

  if(!['approve','reject'].includes(decision)){
    fail('Keputusan tidak valid.');
  }

  const reply=db.prepare(`
    SELECT id,menfess_id FROM menfess_replies
    WHERE id=? AND status='pending'
  `).get(id);

  if(!reply){
    fail('Balasan sudah diproses atau tidak ditemukan.',404);
  }

  if(decision==='approve' &&
     !activeMenfess(reply.menfess_id)){
    fail('Menfess sudah tidak aktif.',409);
  }

  const status=decision==='approve'
    ?'approved':'rejected';

  const result=db.prepare(`
    UPDATE menfess_replies
    SET status=?,reviewed_at=?,reviewed_by=?
    WHERE id=? AND status='pending'
  `).run(status,Date.now(),uid,id);

  if(result.changes!==1){
    fail('Balasan sudah diproses.',409);
  }

  db.prepare(`
    INSERT INTO audit_logs
      (actor_id,action,detail,created_at)
    VALUES (?,?,?,?)
  `).run(
    uid,
    'KOTAK_REPLY_'+decision.toUpperCase(),
    'Reply #'+id,
    Date.now()
  );

  return {status,pending:reviewQueue()};
});

function mySubmissions(uid){
  const hasReceipts=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='review45'").get();
  const posts=db.prepare(`
    SELECT m.id,m.category,m.text,m.status,
           m.created_at AS createdAt,${hasReceipts?'r.delivery':'NULL'} AS delivery
    FROM menfess m ${hasReceipts?'LEFT JOIN review45 r ON r.id=m.id':''}
    WHERE m.sender_id=?
    ORDER BY m.created_at DESC
    LIMIT 50
  `).all(uid);

  const replies=db.prepare(`
    SELECT id,menfess_id AS menfessId,
           reply_text AS text,status,
           created_at AS createdAt
    FROM menfess_replies
    WHERE sender_id=?
    ORDER BY created_at DESC
    LIMIT 50
  `).all(uid);

  return {posts,replies};
}

export function registerKotakEngine(router){
  function handle(fn,staffOnly=false){
    return (req,res)=>{
      res.set('Cache-Control','private, no-store');

      try{
        const uid=String(req.tgUser?.id || '');

        if(!uid ||
           uid!==String(req.dbUser?.id || '')){
          fail('Identitas tidak valid.',403);
        }

        if(req.method!=='GET' &&
           Number(req.dbUser.is_frozen)===1){
          fail('Akun sedang dibatasi.',403);
        }

        if(staffOnly && !staff(req.dbUser)){
          fail('Khusus owner atau admin.',403);
        }

        res.json({
          ok:true,
          ...fn(uid,req.body || {})
        });

      }catch(err){
        if([400,403,404,409,429].includes(err.status)){
          return res.status(err.status).json({
            error:err.message
          });
        }

        console.error('[Kotak Engine]',err.name);

        res.status(500).json({
          error:'Kotak Rahasia belum tersedia.'
        });
      }
    };
  }

  router.get(
    '/menfess/archive',
    requireUser,
    handle(()=>({items:archive()}))
  );

  router.post(
    '/menfess/reply',
    requireUser,
    handle((uid,body)=>submitReply(uid,body))
  );

  router.get(
    '/menfess/my',
    requireUser,
    handle(uid=>mySubmissions(uid))
  );

  router.get(
    '/admin/menfess/replies',
    requireUser,
    handle(()=>({pending:reviewQueue()}),true)
  );

  router.post(
    '/admin/menfess/replies/review',
    requireUser,
    handle((uid,body)=>review(uid,body),true)
  );
}
