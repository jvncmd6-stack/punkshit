import {blocked} from './spark/relations.js'
export function ideas52(db){
 db.exec('CREATE TABLE IF NOT EXISTS ideas52(pair INTEGER,day INTEGER,author TEXT,recipient TEXT,at INTEGER,answer TEXT,done INTEGER DEFAULT 0,PRIMARY KEY(pair,day,author));CREATE INDEX IF NOT EXISTS age52 ON ideas52(day)')
 return db.transaction((id,b,now=Date.now())=>{
  const me=String(id),name=String(b.partner||'').trim().replace(/^@/,'').toLowerCase()
  if(!name||name.length>64)return
  const rows=db.prepare(`SELECT p.id,p.a_id,p.b_id FROM v34_pairs p
   JOIN users a ON a.id=p.a_id AND lower(a.username)=lower(p.user1)
   JOIN users z ON z.id=p.b_id AND lower(z.username)=lower(p.user2)
   WHERE p.status='paired' AND coalesce(a.is_frozen,0)=0 AND coalesce(z.is_frozen,0)=0
   AND ((a.id=? AND lower(z.username)=?) OR (z.id=? AND lower(a.username)=?))`).all(me,name,me,name)
  if(rows.length!==1)return
  const {id:pair,a_id,b_id}=rows[0]
  if(blocked(db,a_id,b_id))return
  const day=Math.floor((now+25200000)/86400000)
  if(b.op!=='view'){
   if(b.day!==day||pair!==b.pair)return
   db.prepare('DELETE FROM ideas52 WHERE day<?').run(day-6)
   if(b.op==='answer'&&typeof b.answer==='string'&&b.answer.trim()&&b.answer.length<=240){
    if(!db.prepare('INSERT OR IGNORE INTO ideas52 VALUES(?,?,?,?,?,?,0)').run(pair,day,me,me===a_id?b_id:a_id,now,b.answer.trim()).changes)return
   }else if(b.op==='done'||b.op==='undo'){
    if(b.op==='done'&&!db.prepare('SELECT 1 FROM ideas52 WHERE pair=? AND day=? AND author=? AND recipient=?').get(pair,day,me===a_id?b_id:a_id,me))return
    if(!db.prepare('UPDATE ideas52 SET done=? WHERE pair=? AND day=? AND author=?').run(Number(b.op==='done'),pair,day,me).changes)return
   }else if(b.op==='remove'){
    db.prepare('DELETE FROM ideas52 WHERE pair=? AND day=? AND author=?').run(pair,day,me)
   }else return
  }
  const list=db.prepare('SELECT * FROM ideas52 WHERE pair=? AND day BETWEEN ? AND ? ORDER BY day DESC').all(pair,day-6,day)
  const items=[...new Set([day,...list.map(r=>r.day)])].map(d=>{
   const mine=list.find(r=>r.day===d&&r.author===me),other=list.find(r=>r.day===d&&r.author!==me)
   return {day:d,mine:mine?.answer,waiting:!!other,other:mine?other?.answer:undefined,done:!!mine?.done,partnerDone:mine&&other?!!other.done:undefined,both:!!(mine?.done&&other?.done)}
  })
  return {pair,day,items}
 })
}
