import { db } from '../database/db.js';
import { ENV } from '../config/env.js';
import { requireUser } from '../middlewares/authTma.js';
import { hidden44 } from '../services/inbox44.mjs';
const DAY=86400000;
const EMOJIS=['❤️','🔥','😭','😂','🤝'];
const REASONS=['spam','harassment','privacy','other'];
export function initKotakSocial(){
  db.exec(`
    CREATE TABLE IF NOT EXISTS kotak_reactions (
      menfess_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      emoji TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(menfess_id,user_id)
    );
    CREATE TABLE IF NOT EXISTS kotak_secret_settings (
      user_id TEXT PRIMARY KEY,
      enabled INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS kotak_secret_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_id TEXT NOT NULL,
      recipient_id TEXT NOT NULL,
      text TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      reviewed_by TEXT,
      reviewed_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS kotak_secret_blocks (
      user_id TEXT NOT NULL,
      blocked_id TEXT NOT NULL,
      PRIMARY KEY(user_id,blocked_id)
    );
    CREATE TABLE IF NOT EXISTS kotak_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      detail TEXT DEFAULT '',
      status TEXT DEFAULT 'open',
      created_at INTEGER NOT NULL,
      reviewed_by TEXT,
      reviewed_at INTEGER,
      UNIQUE(reporter_id,target_type,target_id)
    );
    CREATE INDEX IF NOT EXISTS kotak_secret_sender
      ON kotak_secret_messages(sender_id,created_at);
    CREATE INDEX IF NOT EXISTS kotak_secret_recipient
      ON kotak_secret_messages(recipient_id,status);
    CREATE INDEX IF NOT EXISTS kotak_report_status
      ON kotak_reports(status,created_at);
  `);
}
function fail(message,status=400){
  const e=new Error(message);
  e.status=status;
  throw e;
}
function staff(u){
  return ['owner','admin'].includes(u.role) ||
    (ENV.OWNER_IDS||[]).map(String).includes(String(u.id));
}
function activePost(id){
  return db.prepare(`
    SELECT id FROM menfess
    WHERE id=? AND status='approved' AND created_at>=?
  `).get(id,Date.now()-7*DAY);
}
function numericId(value){
  const id=Number(value);
  if(!Number.isSafeInteger(id)||id<1){
    fail('ID tidak valid.');
  }
  return id;
}
function reactions(id,uid){
  const counts=db.prepare(`
    SELECT emoji,COUNT(*) AS count
    FROM kotak_reactions
    WHERE menfess_id=? GROUP BY emoji
  `).all(id);
  const mine=db.prepare(`
    SELECT emoji FROM kotak_reactions
    WHERE menfess_id=? AND user_id=?
  `).get(id,uid);
  return {
    reactions:counts,
    myReaction:mine?.emoji||null
  };
}
function feed(uid){
  return db.prepare(`
    SELECT m.id,m.category,m.text,
      m.created_at AS createdAt,
      (
        SELECT COUNT(*) FROM menfess_replies r
        WHERE r.menfess_id=m.id
        AND r.status='approved'
      ) AS replyCount
    FROM menfess m
    WHERE m.status='approved' AND m.created_at>=?
    ORDER BY m.created_at DESC LIMIT 30
  `).all(Date.now()-7*DAY).map(m=>({
    ...m,...reactions(m.id,uid)
  }));
}
const react=db.transaction((uid,b)=>{
  const id=String(b.menfessId||'');
  if(!activePost(id)){
    fail('Menfess tidak tersedia.',404);
  }
  if(b.emoji===null){
    db.prepare(`
      DELETE FROM kotak_reactions
      WHERE menfess_id=? AND user_id=?
    `).run(id,uid);
  }else{
    if(!EMOJIS.includes(b.emoji)){
      fail('Reaksi tidak valid.');
    }
    db.prepare(`
      INSERT INTO kotak_reactions
      (menfess_id,user_id,emoji,created_at)
      VALUES (?,?,?,?)
      ON CONFLICT(menfess_id,user_id)
      DO UPDATE SET emoji=excluded.emoji
    `).run(id,uid,b.emoji,Date.now());
  }
  return reactions(id,uid);
});
function enabled(uid){
  return Boolean(db.prepare(`
    SELECT enabled FROM kotak_secret_settings
    WHERE user_id=?
  `).get(uid)?.enabled);
}
const blockSources57=Object.freeze(['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks','kotak_secret_blocks']);
function visible57(uidAlias){
  const present=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks','kotak_secret_blocks')").all();
  const known=new Set(present.map(r=>r.name));
  return hidden44(db,uidAlias,blockSources57.filter(t=>known.has(t)))||'1=1';
}
function available57(a,b){
  if(a===b)return false;
  return Boolean(db.prepare('SELECT 1 FROM users u WHERE u.id=@peer AND COALESCE(u.is_frozen,0)=0 AND '+visible57('u.id')).get({me:a,peer:b}));
}
const setConsent=db.transaction((uid,b)=>{
  if(typeof b.enabled!=='boolean'){
    fail('Pilihan tidak valid.');
  }
  db.prepare(`
    INSERT INTO kotak_secret_settings(user_id,enabled)
    VALUES (?,?)
    ON CONFLICT(user_id)
    DO UPDATE SET enabled=excluded.enabled
  `).run(uid,Number(b.enabled));
  if(!b.enabled){
    db.prepare(`
      UPDATE kotak_secret_messages SET status='declined'
      WHERE recipient_id=?
      AND status IN ('pending','ready')
    `).run(uid);
  }
  return {enabled:b.enabled};
});
function inbox(uid){
  const received=db.prepare(`
    SELECT m.id,m.status,m.created_at AS createdAt,
      CASE WHEN m.status='accepted' THEN m.text ELSE NULL END AS text,
      EXISTS(SELECT 1 FROM kotak_reports r WHERE r.reporter_id=@me AND r.target_type='secret' AND r.target_id=CAST(m.id AS TEXT)) AS reported
    FROM kotak_secret_messages m
    WHERE m.recipient_id=@me AND m.status IN ('ready','accepted')
      AND ${visible57('m.sender_id')}
    ORDER BY m.created_at DESC,m.id DESC LIMIT 50
  `).all({me:uid});
  const sent=db.prepare(`
    SELECT id,text,created_at AS createdAt,
      CASE
        WHEN status IN ('blocked','declined','hidden')
          THEN 'closed'
        ELSE status
      END AS status
    FROM kotak_secret_messages
    WHERE sender_id=?
    ORDER BY created_at DESC LIMIT 50
  `).all(uid);
  return {enabled:enabled(uid),received,sent};
}
const sendSecret=db.transaction((uid,b)=>{
  const recipient=String(b.recipientId||'');
  const text=typeof b.text==='string'?b.text.trim():'';
  if(text.length<2||text.length>300){
    fail('Pesan harus 2–300 karakter.');
  }
  if(!available57(uid,recipient)||!enabled(recipient)){
    fail('Penerima tidak tersedia.',409);
  }
  const last=db.prepare(`
    SELECT created_at FROM kotak_secret_messages
    WHERE sender_id=? ORDER BY id DESC LIMIT 1
  `).get(uid);
  if(last&&Date.now()-last.created_at<60000){
    fail('Tunggu 60 detik.',429);
  }
  const total=db.prepare(`
    SELECT COUNT(*) AS c FROM kotak_secret_messages
    WHERE sender_id=? AND created_at>=?
  `).get(uid,Date.now()-DAY).c;
  if(total>=5) fail('Maksimal 5 pesan per hari.',429);
  const repeated=db.prepare(`
    SELECT 1 FROM kotak_secret_messages
    WHERE sender_id=? AND recipient_id=?
      AND created_at>=?
  `).get(uid,recipient,Date.now()-DAY);
  if(repeated){
    fail('Maksimal satu pesan ke penerima yang sama per hari.',429);
  }
  const result=db.prepare(`
    INSERT INTO kotak_secret_messages
      (sender_id,recipient_id,text,created_at)
    VALUES (?,?,?,?)
  `).run(uid,recipient,text,Date.now());
  return {
    id:Number(result.lastInsertRowid),
    status:'pending'
  };
});
const reviewSecret=db.transaction((uid,b)=>{
  const id=numericId(b.id);
  if(!['approve','reject'].includes(b.decision)){
    fail('Keputusan tidak valid.');
  }
  const m=db.prepare(`
    SELECT * FROM kotak_secret_messages
    WHERE id=? AND status='pending'
  `).get(id);
  if(!m) fail('Pesan tidak tersedia.',404);
  const allowed=enabled(m.recipient_id)&&available57(m.sender_id,m.recipient_id)&&available57(m.recipient_id,m.sender_id);
  const status=b.decision==='approve'&&allowed
    ?'ready':'rejected';
  db.prepare(`
    UPDATE kotak_secret_messages
    SET status=?,reviewed_by=?,reviewed_at=?
    WHERE id=?
  `).run(status,uid,Date.now(),id);
  return {status};
});
const respondSecret=db.transaction((uid,b)=>{
  const id=numericId(b.id);
  if(!['accept','decline'].includes(b.decision)){
    fail('Pilihan tidak valid.');
  }
  const m=db.prepare(`
    SELECT * FROM kotak_secret_messages
    WHERE id=? AND recipient_id=? AND status='ready'
  `).get(id,uid);
  if(!m) fail('Pesan tidak tersedia.',404);
  const status=b.decision==='accept'&&enabled(uid)&&
    available57(uid,m.sender_id)
    ?'accepted':'declined';
  db.prepare(`
    UPDATE kotak_secret_messages SET status=? WHERE id=?
  `).run(status,id);
  return {
    status,text:status==='accepted'?m.text:null
  };
});
const blockSecret=db.transaction((uid,b)=>{
  const m=db.prepare(`
    SELECT sender_id FROM kotak_secret_messages
    WHERE id=? AND recipient_id=?
    AND status IN ('ready','accepted','declined')
  `).get(numericId(b.id),uid);
  if(!m) fail('Pesan tidak tersedia.',404);
  db.prepare(`
    INSERT OR IGNORE INTO kotak_secret_blocks
    (user_id,blocked_id) VALUES (?,?)
  `).run(uid,m.sender_id);
  db.prepare(`
    UPDATE kotak_secret_messages SET status='blocked'
    WHERE recipient_id=? AND sender_id=?
    AND status IN ('pending','ready','accepted')
  `).run(uid,m.sender_id);
  return {blocked:true};
});
const report=db.transaction((uid,b)=>{
  const type=b.targetType;
  const id=String(b.targetId||'');
  const detail=String(b.detail||'').trim().slice(0,200);
  if(!REASONS.includes(b.reason)){
    fail('Alasan laporan tidak valid.');
  }
  let target;
  if(type==='menfess'){
    target=activePost(id);
  }else if(type==='reply'){
    target=db.prepare(`
      SELECT r.id FROM menfess_replies r
      JOIN menfess m ON m.id=r.menfess_id
      WHERE r.id=? AND r.status='approved'
      AND m.status='approved' AND m.created_at>=?
    `).get(numericId(id),Date.now()-7*DAY);
  }else if(type==='secret'){
    target=db.prepare(`
      SELECT id FROM kotak_secret_messages
      WHERE id=? AND recipient_id=?
        AND status IN ('ready','accepted','blocked','declined')
    `).get(numericId(id),uid);
  }else fail('Jenis konten tidak valid.');
  if(!target) fail('Konten tidak tersedia.',404);
  const count=db.prepare(`
    SELECT COUNT(*) AS c FROM kotak_reports
    WHERE reporter_id=? AND created_at>=?
  `).get(uid,Date.now()-DAY).c;
  if(count>=10) fail('Batas laporan harian.',429);
  const result=db.prepare(`
    INSERT OR IGNORE INTO kotak_reports
    (reporter_id,target_type,target_id,reason,detail,created_at)
    VALUES (?,?,?,?,?,?)
  `).run(uid,type,id,b.reason,detail,Date.now());
  return {reported:true,duplicate:!result.changes};
});
const reviewReport=db.transaction((uid,b)=>{
  const id=numericId(b.id);
  if(!['hide','dismiss'].includes(b.decision)){
    fail('Keputusan tidak valid.');
  }
  const r=db.prepare(`
    SELECT * FROM kotak_reports
    WHERE id=? AND status='open'
  `).get(id);
  if(!r) fail('Laporan tidak tersedia.',404);
  if(b.decision==='hide'){
    const tables={
      menfess:"UPDATE menfess SET status='rejected' WHERE id=?",
      reply:"UPDATE menfess_replies SET status='rejected' WHERE id=?",
      secret:"UPDATE kotak_secret_messages SET status='hidden' WHERE id=?"
    };
    db.prepare(tables[r.target_type]).run(r.target_id);
  }
  db.prepare(`
    UPDATE kotak_reports
    SET status=?,reviewed_by=?,reviewed_at=?
    WHERE id=?
  `).run(b.decision,uid,Date.now(),id);
  return {status:b.decision};
});
export function registerKotakSocial(router){
  initKotakSocial();
  function wrap(fn,admin=false){
    return (req,res)=>{
      res.set('Cache-Control','private, no-store');
      try{
        const uid=String(req.tgUser?.id||'');
        if(!uid||uid!==String(req.dbUser?.id||'')){
          fail('Identitas tidak valid.',403);
        }
        if(req.method!=='GET'&&
           Number(req.dbUser.is_frozen)===1){
          fail('Akun dibatasi.',403);
        }
        if(admin&&!staff(req.dbUser)){
          fail('Akses ditolak.',403);
        }
        res.json({
          ok:true,...fn(uid,req.body||{},req)
        });
      }catch(e){
        if([400,403,404,409,429].includes(e.status)){
          return res.status(e.status).json({error:e.message});
        }
        console.error('[Kotak Social]',e.name);
        res.status(500).json({error:'Social Hub belum tersedia.'});
      }
    };
  }
  const get=(p,fn,a=false)=>
    router.get(p,requireUser,wrap(fn,a));
  const post=(p,fn,a=false)=>
    router.post(p,requireUser,wrap(fn,a));
  get('/social/hub/feed',uid=>({items:feed(uid)}));
  post('/menfess/reaction',react);
  post('/social/report',report);
  get('/secret/inbox',inbox);
  post('/secret/settings',setConsent);
  post('/secret/send',sendSecret);
  post('/secret/respond',respondSecret);
  post('/secret/block',blockSecret);
  get('/secret/recipients',uid=>({
    members:db.prepare(`
      SELECT u.id,u.name
      FROM users u
      JOIN kotak_secret_settings s ON s.user_id=u.id
      WHERE s.enabled=1 AND u.id<>@me AND COALESCE(u.is_frozen,0)=0
      AND ${visible57('u.id')}
      ORDER BY u.name,u.id LIMIT 100
    `).all({me:uid})
  }));
  get('/admin/secret/pending',()=>({
    items:db.prepare(`
      SELECT id,text,created_at AS createdAt
      FROM kotak_secret_messages
      WHERE status='pending'
      ORDER BY id ASC LIMIT 50
    `).all()
  }),true);
  post('/admin/secret/review',reviewSecret,true);
  get('/admin/social/reports',()=>({
    items:db.prepare(`
      SELECT r.id,r.target_type AS targetType,
        r.target_id AS targetId,r.reason,r.detail,
        r.created_at AS createdAt,
        CASE r.target_type
          WHEN 'menfess' THEN m.text
          WHEN 'reply' THEN p.reply_text
          WHEN 'secret' THEN s.text
        END AS targetText
      FROM kotak_reports r
      LEFT JOIN menfess m
        ON r.target_type='menfess' AND m.id=r.target_id
      LEFT JOIN menfess_replies p
        ON r.target_type='reply' AND p.id=r.target_id
      LEFT JOIN kotak_secret_messages s
        ON r.target_type='secret' AND s.id=r.target_id
      WHERE r.status='open'
      ORDER BY r.id ASC LIMIT 50
    `).all()
  }),true);
  post('/admin/social/reports/review',reviewReport,true);
}
