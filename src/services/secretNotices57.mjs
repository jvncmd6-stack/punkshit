import {hidden44} from './inbox44.mjs';

const knownBlocks=['kotak_secret_blocks','connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'];
const exists=(db,name)=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);

// Only safe notification metadata. Inbox remains authoritative for opening a sealed message.
export function secretNotices57(db,uid,since,now){
 if(!exists(db,'kotak_secret_messages')||!exists(db,'kotak_secret_settings'))return [];
 const me=String(uid);
 const scope={me,since,now};
 const enabled=!!db.prepare('SELECT 1 FROM kotak_secret_settings WHERE user_id=? AND enabled=1').get(me);
 const blockTables=knownBlocks.filter(t=>exists(db,t));
 const visible=blockTables.length?hidden44(db,'m.sender_id',blockTables):'1=1';
 const incoming=enabled?db.prepare(`
  SELECT m.id,m.reviewed_at AS at FROM kotak_secret_messages m
  JOIN users u ON u.id=m.sender_id
  WHERE m.recipient_id=@me AND m.status='ready'
   AND coalesce(u.is_frozen,0)=0 AND m.reviewed_at BETWEEN @since AND @now
   AND `+visible+` ORDER BY m.reviewed_at DESC,m.id DESC LIMIT 24
 `).all(scope).map(r=>({type:'secret57-in',key:'secret57:in:'+r.id,at:r.at})):[];
 const outcome=db.prepare(`
   SELECT id,status,reviewed_at AS at FROM kotak_secret_messages
   WHERE sender_id=@me AND status IN ('ready','accepted','rejected')
    AND reviewed_at BETWEEN @since AND @now
   ORDER BY reviewed_at DESC,id DESC LIMIT 24
 `).all(scope).map(r=>({
   type:'secret57-out',key:'secret57:out:'+r.id,at:r.at,
   state:r.status==='rejected'?'not-sent':'approved'
 }));
 return [...incoming,...outcome];
}
