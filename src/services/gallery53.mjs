import {hidden44} from './inbox44.mjs'
export function gallery53(db){
 db.exec(`CREATE TABLE IF NOT EXISTS gallery53(id INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT,caption TEXT,mime TEXT,media BLOB,thumb BLOB,at INTEGER);
 CREATE INDEX IF NOT EXISTS gal53_owner ON gallery53(owner,at);
 CREATE TABLE IF NOT EXISTS hearts53(post INTEGER,owner TEXT,PRIMARY KEY(post,owner));
 CREATE TABLE IF NOT EXISTS reports53(post INTEGER,owner TEXT,reason TEXT,at INTEGER,PRIMARY KEY(post,owner));`)
 const forbidden=()=>{throw Error('Kiriman atau akses tidak tersedia.')}
 const visible=hidden44(db,'g.owner',['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])
 const uri=(mime,bytes)=>bytes?'data:'+mime+';base64,'+Buffer.from(bytes).toString('base64'):null
 const txn=db.transaction((actor,b,file,now)=>{
  const me=String(actor),u=db.prepare('SELECT role,is_frozen FROM users WHERE id=?').get(me)
  if(!u||Number(u.is_frozen))return forbidden()
  const staff=['owner','admin','moderator'].includes(u.role)
  const review=b.op==='list'&&b.filter==='review'
  if(review&&!staff)return forbidden()
  if(b.op==='publish'){
   if(!file||!['image/webp','image/gif','video/mp4'].includes(file.mime)||file.media.length>10485760||!file.media.length||file.thumb?.length>65536||typeof b.caption!=='string'||b.caption.length>90)throw Error('Periksa format dan ukuran media.')
   if(db.prepare('SELECT count(*) n FROM gallery53 WHERE owner=? AND at>?').get(me,now-3600000).n>=5)throw Error('Maksimal lima kiriman per jam.')
   if(db.prepare('SELECT count(*) n FROM gallery53 WHERE owner=?').get(me).n>=20)throw Error('Maksimal 20 kiriman aktif. Hapus kiriman lama untuk menambah.')
   if(db.prepare('SELECT coalesce(sum(length(media)+coalesce(length(thumb),0)),0) n FROM gallery53').get().n+file.media.length+(file.thumb?.length||0)>134217728)throw Error('Ruang galeri penuh. Hubungi pengurus.')
   const result=db.prepare('INSERT INTO gallery53(owner,caption,mime,media,thumb,at) VALUES(?,?,?,?,?,?)').run(me,b.caption.trim(),file.mime,file.media,file.thumb||null,now)
   return {owner:me,id:Number(result.lastInsertRowid)}
  }
  const canModerate=staff&&(review||['detail','remove','dismiss'].includes(b.op))
  const base=`FROM gallery53 g JOIN users u ON u.id=g.owner WHERE (`+(canModerate?'(EXISTS(SELECT 1 FROM reports53 v WHERE v.post=g.id)) OR ':'')+'(coalesce(u.is_frozen,0)=0 AND '+visible+'))'
  if(b.op==='list'){
   const cursor=Number.isSafeInteger(b.before)&&b.before>0?b.before:Number.MAX_SAFE_INTEGER
   const sql=review?' AND EXISTS(SELECT 1 FROM reports53 r WHERE r.post=g.id)':''
   const own=b.filter==='mine'?' AND g.owner=@me':''
   const rows=db.prepare('SELECT g.id,g.owner,g.caption,g.mime,g.thumb,g.at,u.name '+base+' AND g.id<@cursor'+sql+own+' ORDER BY g.id DESC LIMIT 13').all({me,cursor})
   return {owner:me,items:rows.slice(0,12).map(r=>({id:r.id,mine:r.owner===me,name:r.name,caption:r.caption,mime:r.mime,thumb:uri('image/webp',r.thumb),at:r.at})),next:rows.length>12?rows[11].id:null}
  }
  if(!Number.isSafeInteger(b.id)||b.id<1)return forbidden()
  const post=db.prepare('SELECT g.id,g.owner,g.caption,g.mime,g.at,u.name '+base+' AND g.id=@id').get({me,id:b.id})
  if(!post)return forbidden()
  if(b.op==='remove'){
   if(post.owner!==me&&!staff)return forbidden()
   db.prepare('DELETE FROM hearts53 WHERE post=?').run(b.id)
   db.prepare('DELETE FROM reports53 WHERE post=?').run(b.id)
   db.prepare('DELETE FROM gallery53 WHERE id=?').run(b.id)
   return {owner:me,removed:true}
  }
  if(b.op==='heart'){
   if(post.owner===me||typeof b.on!=='boolean')return forbidden()
   if(b.on)db.prepare('INSERT OR IGNORE INTO hearts53 VALUES(?,?)').run(b.id,me)
   else db.prepare('DELETE FROM hearts53 WHERE post=? AND owner=?').run(b.id,me)
   return {owner:me,hearted:b.on}
  }
  if(b.op==='report'){
   if(post.owner===me||!['privasi','konten','spam'].includes(b.reason))return forbidden()
   db.prepare('INSERT OR IGNORE INTO reports53 VALUES(?,?,?,?)').run(b.id,me,b.reason,now)
   return {owner:me,reported:true}
  }
  if(b.op==='dismiss'){
   if(!staff)return forbidden()
   db.prepare('DELETE FROM reports53 WHERE post=?').run(b.id)
   return {owner:me,dismissed:true}
  }
  if(b.op!=='detail')return forbidden()
  const media=db.prepare('SELECT media FROM gallery53 WHERE id=?').get(b.id).media
  return {owner:me,item:{id:post.id,name:post.name,caption:post.caption,mime:post.mime,at:post.at,mine:post.owner===me,remove:staff||post.owner===me,src:uri(post.mime,media),
     hearted:!!db.prepare('SELECT 1 FROM hearts53 WHERE post=? AND owner=?').get(b.id,me),reported:!!db.prepare('SELECT 1 FROM reports53 WHERE post=? AND owner=?').get(b.id,me),
     reports:staff?db.prepare('SELECT reason,count(*) n FROM reports53 WHERE post=? GROUP BY reason').all(b.id):undefined}}
 })
 return (actor,b,file,now=Date.now())=>txn.immediate(actor,b,file,now)
}
