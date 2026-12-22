import {hidden44} from './inbox44.mjs'
import {randomUUID} from 'node:crypto'
import {blocked} from './spark/relations.js'
import {MomentError} from './moments36.js'
function check(v,msg='Papan atau kiriman tidak tersedia.'){if(!v)throw new MomentError(msg)}
const spots57=Object.freeze({
 surat:['branch-left','branch-right'],
 kado:['snow-left','snow-right'],
 foto:['clip-left','clip-right']
})
const marks=Object.keys(spots57)
function slot57(kind,spot){
 const choices=spots57[kind]
 if(!choices)return null
 return spot==null?choices[0]:choices.includes(spot)?spot:null
}
export function board50(db,winter,link){
 db.exec(`CREATE TABLE IF NOT EXISTS board50(owner TEXT PRIMARY KEY,token TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS tree63(owner TEXT PRIMARY KEY,style TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tree67_layout(owner TEXT PRIMARY KEY, ornaments TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS discover53(owner TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS keeps50(id INTEGER PRIMARY KEY AUTOINCREMENT,recipient TEXT,sender TEXT,kind TEXT,body TEXT,photo BLOB,at INTEGER,UNIQUE(recipient,sender,kind));
 CREATE INDEX IF NOT EXISTS mail50 ON keeps50(recipient,at);
 CREATE TABLE IF NOT EXISTS trace_event_open58(owner TEXT NOT NULL,keep_id INTEGER NOT NULL REFERENCES keeps50(id) ON DELETE CASCADE,PRIMARY KEY(owner,keep_id));
 CREATE TRIGGER IF NOT EXISTS clean_trace_open58 AFTER DELETE ON keeps50 BEGIN DELETE FROM trace_event_open58 WHERE keep_id=OLD.id; END;
 CREATE TABLE IF NOT EXISTS snow_spots57(keep_id INTEGER PRIMARY KEY REFERENCES keeps50(id) ON DELETE CASCADE,spot TEXT NOT NULL);
 CREATE TRIGGER IF NOT EXISTS clean_snow_spot57 AFTER DELETE ON keeps50 BEGIN DELETE FROM snow_spots57 WHERE keep_id=OLD.id; END;
 CREATE TABLE IF NOT EXISTS visits50(recipient TEXT,visitor TEXT,at INTEGER,PRIMARY KEY(recipient,visitor));
 CREATE TABLE IF NOT EXISTS season50(id INTEGER PRIMARY KEY,paused INTEGER);
 INSERT OR IGNORE INTO season50 VALUES(1,0);`)
 const who=id=>db.prepare('SELECT id,name,role FROM users WHERE id=? AND coalesce(is_frozen,0)=0').get(id)
 const board=id=>db.prepare('SELECT token FROM board50 WHERE owner=?').get(id)?.token
 const transaction=db.transaction((req,b,phase)=>{
  const me=String(req.dbUser?.id),u=who(me)
  check(u&&String(req.tgUser?.id)===me)
  const paused=Boolean(db.prepare('SELECT paused FROM season50 WHERE id=1').get().paused)
  const open=phase==='open'&&!paused
  const now=Date.now()
  if(b.op==='admin'){
   check(u.role==='owner')
   if(typeof b.pause==='boolean')db.prepare('UPDATE season50 SET paused=? WHERE id=1').run(+b.pause)
   return {owner:me,paused:!!db.prepare('SELECT paused FROM season50 WHERE id=1').get().paused,
    boards:db.prepare('SELECT count(*) n FROM board50').get().n,deliveries:db.prepare('SELECT count(*) n FROM keeps50').get().n,visits:db.prepare('SELECT count(*) n FROM visits50').get().n}
  }
  if(b.token!=null)check(['view','send'].includes(b.op))
  if(b.op==='directory'){
   check(!paused&&phase!=='closed','Kunjungan sudah ditutup.')
   const search=typeof b.q==='string'?b.q.trim().slice(0,64):''
   const visible=hidden44(db,'u.id',['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])
   const rows=db.prepare(`SELECT b.token,u.name,coalesce(s.scarf,'ceri') scarf,coalesce(s.hat,'kupluk') hat,
     coalesce(x.face,'tenang') face,coalesce(x.badge,'none') badge,coalesce(t.style,'gold') tree,z.ornaments AS tree_json FROM discover53 l
     JOIN board50 b ON b.owner=l.owner JOIN users u ON u.id=l.owner
     LEFT JOIN snow49 s ON s.owner=l.owner LEFT JOIN snow52 x ON x.owner=l.owner LEFT JOIN tree63 t ON t.owner=l.owner LEFT JOIN tree67_layout z ON z.owner=l.owner
     WHERE u.id<>@me AND coalesce(u.is_frozen,0)=0 AND instr(lower(u.name),lower(@search))>0 AND `+visible+
     ' ORDER BY lower(u.name),u.id LIMIT 30').all({me,search})
   return {owner:me,items:rows.map(({tree_json,...row})=>tree_json?{...row,ornaments:JSON.parse(tree_json)}:row)}
  }
  if(b.op==='discover'){
   check(typeof b.on==='boolean')
   if(b.on){
    check(!paused&&phase!=='closed'&&board(me),'Buat tautan papan terlebih dahulu.')
    db.prepare('INSERT OR IGNORE INTO discover53 VALUES(?)').run(me)
   }else db.prepare('DELETE FROM discover53 WHERE owner=?').run(me)
  }
  if(b.op==='share'){
   check(typeof b.on==='boolean')
   if(b.on){
    check(phase!=='closed'&&!paused)
    db.prepare('INSERT OR IGNORE INTO board50 VALUES(?,?)').run(me,randomUUID().replaceAll('-',''))
   }else{db.prepare('DELETE FROM discover53 WHERE owner=?').run(me);db.prepare('DELETE FROM board50 WHERE owner=?').run(me)}
  }
  if(b.op==='remove'){
   check(Number.isSafeInteger(b.id))
   db.prepare('DELETE FROM keeps50 WHERE id=? AND recipient=?').run(b.id,me)
  }
  if(b.op==='read'){
   check(Number.isSafeInteger(b.id))
   const r=db.prepare('SELECT k.sender,k.kind,k.body,k.photo,p.spot FROM keeps50 k LEFT JOIN snow_spots57 p ON p.keep_id=k.id WHERE k.id=? AND k.recipient=?').get(b.id,me)
   check(r&&who(r.sender)&&!blocked(db,me,r.sender))
   if((r.kind==='foto'&&r.photo)||(['surat','kado'].includes(r.kind)&&!r.photo&&r.body?.trim()))db.prepare('INSERT OR IGNORE INTO trace_event_open58(owner,keep_id) VALUES(?,?)').run(me,b.id)
   return {owner:me,name:who(r.sender).name,body:r.body,kind:r.kind,spot:r.spot?slot57(r.kind,r.spot):null,photo:r.photo?'data:image/webp;base64,'+Buffer.from(r.photo).toString('base64'):null}
  }
  check(['share','remove','view','send','discover'].includes(b.op))
  if(b.token!=null)check(typeof b.token==='string'&&/^[a-f0-9]{32}$/.test(b.token))
  const target=b.token?db.prepare('SELECT owner FROM board50 WHERE token=?').get(b.token)?.owner:me
  check(target&&who(target))
  const mine=me===target
  const look=db.prepare('SELECT scarf,hat,face,badge FROM snow49 LEFT JOIN snow52 USING(owner) WHERE owner=?').get(target)||{scarf:'ceri',hat:'kupluk'}
  look.tree=db.prepare('SELECT style FROM tree63 WHERE owner=?').get(target)?.style||'gold';
  const treeLayout=db.prepare('SELECT ornaments FROM tree67_layout WHERE owner=?').get(target)?.ornaments;
  if(treeLayout)look.ornaments=JSON.parse(treeLayout);
  if(!mine){
   check(!blocked(db,me,target)&&!paused&&phase!=='closed')
   if(open&&b.op==='view')db.prepare('INSERT OR IGNORE INTO visits50 VALUES(?,?,?)').run(target,me,now)
   if(b.op==='send'){
    check(open&&marks.includes(b.kind)&&typeof b.text==='string'&&b.text.length<=360,'Periksa jadwal atau isi kiriman.')
    const spot=slot57(b.kind,b.spot)
    check(spot,'Pilih titik yang cocok untuk jenis titipan ini.')
    const pic=b.kind==='foto'
    check(pic?req.storyFile?.mime==='image/webp':!req.storyFile&&b.text.trim(),'Pilih foto atau isi pesan dulu.')
    if(pic){
     check(req.storyFile.data.length<=1500000,'Foto terlalu besar. Pilih gambar lebih kecil.')
     const size=db.prepare('SELECT coalesce(sum(length(photo)),0) n FROM keeps50').get().n
     check(size+req.storyFile.data.length<=128000000,'Ruang Polaroid penuh.')
    }
    check(db.prepare('SELECT count(*) n FROM keeps50 WHERE sender=? AND at>?').get(me,now-3600000).n<15,'Batas 15 kiriman per jam.')
    const result=db.prepare('INSERT OR IGNORE INTO keeps50(recipient,sender,kind,body,photo,at) VALUES(?,?,?,?,?,?)').run(target,me,b.kind,b.text.trim(),pic?req.storyFile.data:null,now)
    check(result.changes,'Jenis ini sudah dititipkan.')
    db.prepare('INSERT INTO snow_spots57(keep_id,spot) VALUES(?,?)').run(result.lastInsertRowid,spot)
   }
   const sent=db.prepare('SELECT k.kind,p.spot FROM keeps50 k LEFT JOIN snow_spots57 p ON p.keep_id=k.id WHERE k.recipient=? AND k.sender=?').all(target,me)
   return {owner:me,mine,open,phase,look,name:who(target).name,sent:sent.map(r=>r.kind),sentSpots:Object.fromEntries(sent.filter(r=>r.spot&&slot57(r.kind,r.spot)).map(r=>[r.kind,r.spot]))}
  }
  check(b.op!=='send')
  const token=board(me)
  const items=db.prepare('SELECT d.id,d.kind,d.at,p.spot FROM keeps50 d JOIN users u ON u.id=d.sender LEFT JOIN snow_spots57 p ON p.keep_id=d.id WHERE d.recipient=@me AND coalesce(u.is_frozen,0)=0 AND '+hidden44(db,'d.sender',['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])+' ORDER BY d.at DESC,d.id DESC').all({me}).map(r=>({...r,spot:r.spot?slot57(r.kind,r.spot):null}))
  return {owner:me,mine,open,phase,look,name:u.name,paused,items,discover:!!db.prepare('SELECT 1 FROM discover53 WHERE owner=?').get(me),url:token?link('snow50_'+token):'',visits:db.prepare('SELECT count(*) n FROM visits50 WHERE recipient=?').get(me).n}
 })
 return (req,b)=>transaction.immediate(req,b,winter(req,'bag',{}).phase)
}
