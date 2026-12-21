import {MomentError} from './moments36.js';
import {blocked} from './spark/relations.js';
import {snowWorkshop58} from './snowWorkshop58.mjs';
const start=Date.parse('2026-12-24T00:00:00+07:00'),end=Date.parse('2027-01-02T00:00:00+07:00');
function check(ok,msg='Tidak tersedia.'){if(!ok)throw new MomentError(msg)}
function clean(v,n){check(typeof v==='string'&&v.trim()&&v.length<=n,'Periksa isian dan panjang teks.');return v.trim()}
export function award41(db,owner,code,now=Date.now()){
 return db.prepare('INSERT OR IGNORE INTO prizes41 VALUES(?,?,?)').run(String(owner),code,now).changes;
}
export function winter41(db,clock=Date.now){
 db.exec(`
 CREATE TABLE IF NOT EXISTS snow52(owner TEXT PRIMARY KEY,face TEXT,badge TEXT);
 CREATE TABLE IF NOT EXISTS snow49(owner TEXT PRIMARY KEY,scarf TEXT NOT NULL,hat TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tree63(owner TEXT PRIMARY KEY,style TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tree67_layout(owner TEXT PRIMARY KEY, ornaments TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS prizes41(owner TEXT,code TEXT,created INTEGER,PRIMARY KEY(owner,code));
 CREATE TABLE IF NOT EXISTS chapters41(id INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT,title TEXT,body TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS primary41(owner TEXT PRIMARY KEY,pair INTEGER);
 CREATE TABLE IF NOT EXISTS issues41(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT,body TEXT,editor TEXT,published INTEGER,withdrawn INTEGER DEFAULT 0,mime TEXT,bytes BLOB);
 `);
 const workshop58=snowWorkshop58(db,{start,end});
 const tx=db.transaction((req,op,b={})=>{
  const uid=String(req.tgUser?.id||''),now=clock(),id=Number.isSafeInteger(b.id)?b.id:0;
  const me=db.prepare('SELECT role,is_frozen FROM users WHERE id=?').get(uid);
  check(uid&&uid===String(req.dbUser?.id)&&me&&!Number(me.is_frozen));
  const staff=['owner','admin'].includes(me.role);
  const phase=now<start?'soon':now<end?'open':'closed';
  const issues=()=>db.prepare('SELECT id,title,published FROM issues41 WHERE withdrawn=0 AND (published IS NOT NULL OR ?=1) ORDER BY id DESC').all(+staff);
  if(op==='news')return {phase,now,start,stories:db.prepare('SELECT id,published FROM issues41 WHERE withdrawn=0 AND published>? ORDER BY published DESC').all(now-86400000)};
  if(op==='issue'||op==='cover'){
   const row=db.prepare('SELECT id,title,body,published,mime FROM issues41 WHERE id=? AND withdrawn=0 AND (published IS NOT NULL OR ?=1)').get(id,+staff);
   check(row);
   if(op==='issue')return row;
   check(row.mime);
   return 'data:'+row.mime+';base64,'+Buffer.from(db.prepare('SELECT bytes FROM issues41 WHERE id=?').get(id).bytes).toString('base64');
  }
  if(op==='draft'){
   check(staff);
   const file=req.storyFile;
   check(db.prepare('SELECT count(*) n FROM issues41 WHERE withdrawn=0 AND published IS NULL').get().n<20,'Batas 20 draf.');
   check(db.prepare('SELECT coalesce(sum(length(bytes)),0) n FROM issues41').get().n+(file?.data.length||0)<=128000000,'Ruang editorial penuh.');
   return db.prepare('INSERT INTO issues41(title,body,editor,mime,bytes) VALUES(?,?,?,?,?)').run(clean(b.title,80),clean(b.body,4000),uid,file?.mime||null,file?.data||null).lastInsertRowid;
  }
  if(op==='revise'){
   check(staff);
   const title=clean(b.title,80),body=clean(b.body,4000);
   const result=db.prepare('UPDATE issues41 SET title=?,body=? WHERE id=? AND published IS NULL AND withdrawn=0 AND title=? AND body=?')
    .run(title,body,id,typeof b.expectedTitle==='string'?b.expectedTitle:'',typeof b.expectedBody==='string'?b.expectedBody:'');
   check(result.changes,'Draf sudah berubah atau diterbitkan. Buka ulang sebelum menyimpan.');
   return true;
  }
  if(op==='publish'||op==='withdraw'){
   check(staff);
   if(op==='publish'){
    const count=typeof b.expectedTitle==='string'&&typeof b.expectedBody==='string'
     ?db.prepare('UPDATE issues41 SET published=? WHERE id=? AND published IS NULL AND withdrawn=0 AND title=? AND body=?').run(now,id,b.expectedTitle,b.expectedBody).changes
     :db.prepare('UPDATE issues41 SET published=? WHERE id=? AND published IS NULL AND withdrawn=0').run(now,id).changes;
    check(count,'Versi draf berbeda atau sudah terbit. Muat ulang pratinjau sebelum menerbitkan.');
   }
   else check(db.prepare('UPDATE issues41 SET withdrawn=1,bytes=NULL,mime=NULL WHERE id=? AND withdrawn=0').run(id).changes);
   return true;
  }
  if(op==='book')return {staff,issues:issues()};
  if(op==='workshop58')return workshop58.run(uid,phase,now,b);
  if(op==='tree63'||op==='tree67'){
   check(phase!=='closed','Waktu menghias sudah berakhir.');
   const style=b.style;
   check(['gold','berry','frost'].includes(style),'Pilih satu koleksi ornamen.');
   if(op==='tree67')check(Array.isArray(b.ornaments)&&b.ornaments.length===8&&b.ornaments.every(n=>Number.isInteger(n)&&n>=0&&n<=3),'Posisi ornamen tidak valid.');
   db.prepare('INSERT INTO tree63(owner,style) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET style=excluded.style').run(uid,style);
   if(op==='tree67'){
    db.prepare('INSERT INTO tree67_layout VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET ornaments=excluded.ornaments').run(uid,JSON.stringify(b.ornaments));
    return {owner:uid,tree:style,ornaments:b.ornaments};
   }
   db.prepare('DELETE FROM tree67_layout WHERE owner=?').run(uid);
   return {owner:uid,tree:style};
  }
  if(op==='snow49'){
   if(b.save===true){
    check(phase!=='closed','Waktu menghias sudah berakhir.')
    check(workshop58.allowed(uid,'scarf',b.scarf)&&workshop58.allowed(uid,'hat',b.hat),'Pilih syal dan topi yang sudah lu miliki.')
    const face=b.face??'tenang',badge=b.badge??'none'
    check(workshop58.allowed(uid,'face',face)&&workshop58.allowed(uid,'badge',badge),'Pilih ekspresi dan pin yang sudah lu miliki.')
     db.prepare('INSERT OR REPLACE INTO snow49 VALUES(?,?,?)').run(uid,b.scarf,b.hat)
     db.prepare('INSERT OR REPLACE INTO snow52 VALUES(?,?,?)').run(uid,face,badge)
   }
   return {phase,owner:uid,ornaments:JSON.parse(db.prepare('SELECT ornaments FROM tree67_layout WHERE owner=?').get(uid)?.ornaments||'null'),tree:db.prepare('SELECT style FROM tree63 WHERE owner=?').get(uid)?.style||'gold',unlocks:workshop58.unlocks(uid),look:db.prepare("SELECT scarf,hat,coalesce(face,'tenang') face,coalesce(badge,'none') badge FROM snow49 LEFT JOIN snow52 USING(owner) WHERE owner=?").get(uid)||null}
  }
  if(op==='claim'){check(phase==='open','Di luar jadwal event.');return award41(db,uid,'snow',now)}
  if(op==='bag')return {phase,owned:db.prepare('SELECT code FROM prizes41 WHERE owner=?').all(uid).map(x=>x.code)};
  if(op==='chapter'){
   check(db.prepare('SELECT count(*) n FROM chapters41 WHERE owner=?').get(uid).n<100,'Batas 100 Chapter.');
   db.prepare('INSERT INTO chapters41(owner,title,body,created) VALUES(?,?,?,?)').run(uid,clean(b.title,60),clean(b.body,360),now);return true;
  }
  if(op==='remove'){check(db.prepare('DELETE FROM chapters41 WHERE owner=? AND id=?').run(uid,id).changes);return true}
  check(['profile','primary'].includes(op));
  const resolve=(name,user)=>{const rows=db.prepare('SELECT id,is_frozen FROM users WHERE lower(username)=? LIMIT 2').all(name);return rows.length===1&&String(rows[0].id)===user&&!Number(rows[0].is_frozen)};
  const pairs=db.prepare("SELECT * FROM v34_pairs WHERE status='paired' AND (a_id=? OR b_id=?)").all(uid,uid)
   .filter(p=>resolve(p.user1,p.a_id)&&resolve(p.user2,p.b_id)&&!blocked(db,p.a_id,p.b_id))
   .map(p=>({id:p.id,name:p.a_id===uid?p.user2:p.user1}));
  if(op==='primary'){
   check(b.id===0||pairs.some(p=>p.id===id));
   db.prepare('INSERT OR REPLACE INTO primary41 VALUES(?,?)').run(uid,id);return true;
  }
  const selected=db.prepare('SELECT pair FROM primary41 WHERE owner=?').get(uid)?.pair;
  return {pairs,primary:pairs.find(p=>p.id===selected)?.id||0,chapters:db.prepare('SELECT id,title,body,created FROM chapters41 WHERE owner=? ORDER BY id DESC').all(uid)};
 });
 return (req,op,b)=>['news','issue','cover','book','bag','profile'].includes(op)||op==='workshop58'&&b?.op==='view'?tx(req,op,b):tx.immediate(req,op,b);
}
