import {date50,normal50} from './birthday50.mjs'
import {hidden44} from './inbox44.mjs';
import {sessions51} from './tandem51.mjs'
import {secretNotices57} from './secretNotices57.mjs'
const DAY=86400000;
export function init45(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS notice_read45(owner TEXT NOT NULL,k TEXT NOT NULL,seen INTEGER NOT NULL,PRIMARY KEY(owner,k));
 CREATE TABLE IF NOT EXISTS poll_end45(id TEXT PRIMARY KEY,ends INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS review45(id TEXT PRIMARY KEY,at INTEGER NOT NULL,delivery TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS mf_owner45 ON menfess(sender_id,created_at);
 CREATE INDEX IF NOT EXISTS polls_date45 ON polls(created_at);
 CREATE INDEX IF NOT EXISTS seen_date45 ON notice_read45(seen);
 `);
}
export function ballot45(db,me,now=Date.now()){
 return db.prepare(`SELECT p.id,p.question,p.options_json,p.created_at,t.ends,v.option_index AS mine
 FROM polls p LEFT JOIN poll_end45 t ON t.id=p.id LEFT JOIN poll_votes v ON v.poll_id=p.id AND v.user_id=?
 ORDER BY p.created_at DESC,p.id DESC LIMIT 30`).all(String(me)).map(({options_json,...p})=>({...p,options:JSON.parse(options_json),closed:p.ends!=null&&p.ends<=now}));
}
export function notices45(db,user,now=Date.now()){
 const me=String(user.id),since=now-30*DAY;
 const rows=secretNotices57(db,me,since,now);
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='tandem51'").get()){
  for(const r of sessions51(db,me,now))if(r.mine||r.phase==='done')
   rows.push({type:'tandem',key:'t:'+r.id+':'+r.rev,id:r.id,phase:r.phase,at:r.at})
 }
 const allow=hidden44(db,'d.sender_id',['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks']);
 for(const [type,table,extra] of [['letter','post_letters',' AND NOT EXISTS (SELECT 1 FROM post_archive a WHERE a.user_id=@me AND a.letter_id=d.id)'],['gift','studio_gift_deliveries','']]){
  for(const r of db.prepare('SELECT d.id,d.created_at FROM '+table+' d WHERE d.recipient_id=@me AND d.created_at>=@since AND '+allow+extra+' ORDER BY d.created_at DESC LIMIT 50').all({me,since}))
   rows.push({key:type+':'+r.id,type,id:String(r.id),at:r.created_at});
 }
 for(const r of db.prepare('SELECT id,title,published FROM issues41 WHERE withdrawn=0 AND published BETWEEN ? AND ? ORDER BY published DESC LIMIT 50').all(since,now))
  rows.push({key:'issue:'+r.id,type:'issue',at:r.published,title:r.title,id:r.id});
 for(const r of db.prepare('SELECT p.id,p.question,p.created_at,t.ends FROM polls p LEFT JOIN poll_end45 t ON p.id=t.id WHERE p.created_at>=? OR t.ends BETWEEN ? AND ? ORDER BY p.created_at DESC LIMIT 30').all(since,since,now)){
  const closed=r.ends!=null&&r.ends<=now;
  rows.push({key:(closed?'closed:':'poll:')+r.id,type:closed?'closed':'poll',title:r.question,at:closed?r.ends:r.created_at,id:r.id});
 }
 for(const r of db.prepare('SELECT m.id,m.status,r.at,r.delivery FROM review45 r JOIN menfess m ON m.id=r.id WHERE m.sender_id=? AND r.at>=? ORDER BY r.at DESC LIMIT 50').all(me,since))
  rows.push({key:'review:'+r.id,type:'review',status:r.status,delivery:r.delivery,at:r.at});
 if(['owner','admin','moderator'].includes(user.role)){
  const r=db.prepare("SELECT count(*) n,max(created_at) at FROM menfess WHERE status='pending' AND created_at>=?").get(since);
  if(r.n)rows.push({key:'queue:'+r.at+':'+r.n,type:'queue',at:r.at,n:r.n});
 }
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='keeps50'").get()){
  const visible=hidden44(db,'d.sender',['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])
  for(const r of db.prepare('SELECT d.id,d.at FROM keeps50 d WHERE d.recipient=@me AND d.at>=@since AND '+visible+' ORDER BY d.at DESC LIMIT 50').all({me,since}))
   rows.push({key:'snow:'+r.id,type:'snow',at:r.at})
  const visits=db.prepare('SELECT max(at) at FROM visits50 WHERE recipient=? AND at>=?').get(me,since)
  if(visits.at)rows.push({key:'visit:'+visits.at,type:'visit',at:visits.at})
 }
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='birthday_claims'").get()){
  const gift=db.prepare('SELECT claimed_at FROM birthday_claims WHERE user_id=? AND claimed_at>=? ORDER BY claimed_at DESC LIMIT 1').get(me,since)
  if(gift)rows.push({key:'bday:'+gift.claimed_at,type:'bday',at:gift.claimed_at})
 }
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='birthday_share50'").get()){
  const visible=hidden44(db,'u.id',['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])
  const dates=db.prepare("SELECT u.name,u.birthday FROM birthday_share50 s JOIN users u ON u.id=s.uid WHERE u.id<>@me AND coalesce(u.is_frozen,0)=0 AND "+visible).all({me})
  const midnight=Math.floor((now+25200000)/DAY)*DAY-25200000
  for(const [type,delta] of [['tomorrow50',DAY],['today50',0]]){
   const names=dates.filter(r=>normal50(r.birthday)===date50(now+delta).tag).map(r=>r.name||'Warga')
   if(names.length)rows.push({names:names.slice(0,3).join(', ')+(names.length>3?' +'+(names.length-3):''),key:type+':'+midnight,type,at:midnight,date:date50(now+delta).tag})
  }
 }
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='ideas52'").get()&&process.env.PUNKSHIT_SPARK_V34!=='0'){
  const visible=hidden44(db,'u.id',['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])
  const incoming=db.prepare(`SELECT i.pair,i.at,u.username FROM ideas52 i JOIN v34_pairs p ON p.id=i.pair
    JOIN users u ON u.id=i.author JOIN users m ON m.id=i.recipient
    WHERE i.recipient=@me AND i.day=@day AND p.status='paired' AND coalesce(u.is_frozen,0)=0
    AND ((u.id=p.a_id AND m.id=p.b_id AND lower(u.username)=lower(p.user1) AND lower(m.username)=lower(p.user2))
      OR (u.id=p.b_id AND m.id=p.a_id AND lower(u.username)=lower(p.user2) AND lower(m.username)=lower(p.user1)))
    AND `+visible).all({me,day:Math.floor((now+25200000)/DAY)})
  for(const r of incoming)rows.push({key:'idea:'+r.pair+':'+r.at,at:r.at,type:'idea52',partner:r.username})
 }
 const seen=new Set(db.prepare('SELECT k FROM notice_read45 WHERE owner=? AND seen>=?').all(me,since).map(r=>r.k));
 return rows.sort((a,b)=>b.at-a.at||a.key.localeCompare(b.key)).slice(0,50).map(r=>({...r,read:seen.has(r.key)}));
}
export function read45(db,user,keys,now=Date.now()){
 const visible=notices45(db,user,now);
 const wanted=new Set(keys.slice(0,50));
 const applied=visible.filter(r=>wanted.has(r.key)).map(r=>r.key);
 const stmt=db.prepare('INSERT OR IGNORE INTO notice_read45(owner,k,seen) VALUES(?,?,?)');
 db.transaction(()=>{
  db.prepare('DELETE FROM notice_read45 WHERE seen<?').run(now-30*DAY);
  for(const id of applied)stmt.run(String(user.id),id,now);
 })();
 return applied;
}
