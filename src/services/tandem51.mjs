import {randomUUID,randomInt} from 'node:crypto'
import {blocked} from './spark/relations.js'
const ttl=1800000
const person=(db,id)=>db.prepare('SELECT name FROM users WHERE id=? AND coalesce(is_frozen,0)=0').get(id)
function view(db,r,me){
 const peer=me===r.a?r.b:r.a
 if(blocked(db,me,peer))return
 const u=person(db,peer)
 if(!u)return
 const s=JSON.parse(r.game)
 const lead=s.round%2?r.a:r.b
 const actor=s.phase==='invite'?r.b:s.phase==='x'?lead:s.phase==='y'?(lead===r.a?r.b:r.a):null
 return {...s,id:r.id,peer:u.name||'Warga',mine:actor===me,rev:r.rev,at:r.at,expires:r.expires}
}
export function sessions51(db,me,now){
 return db.prepare('SELECT * FROM tandem51 WHERE (a=? OR b=?) AND expires>? ORDER BY active DESC,at DESC LIMIT 20').all(me,me,now).map(r=>view(db,r,me)).filter(Boolean)
}
export function tandem51(db){
 db.exec(`CREATE TABLE IF NOT EXISTS tandem51(id TEXT PRIMARY KEY,a TEXT,b TEXT,game TEXT,rev INTEGER,at INTEGER,expires INTEGER,active INTEGER);
 CREATE INDEX IF NOT EXISTS ta51 ON tandem51(a,expires);
 CREATE INDEX IF NOT EXISTS tb51 ON tandem51(b,expires);
 CREATE INDEX IF NOT EXISTS te51 ON tandem51(expires)`)
 function target(s){
  s.tx=randomInt(16,85);s.ty=randomInt(19,85);s.x=null;s.phase='x'
 }
 function move(me,{op,id,peer,rev,value},now=Date.now()){
  me=String(me)
  if(!person(db,me))return
  if(op==='list')return {owner:me,items:sessions51(db,me,now)}
  if(op==='invite'||op==='rematch'){
   if(op==='rematch'){
    if(typeof id!=='string'||!Number.isInteger(rev))return
    const previous=db.prepare('SELECT * FROM tandem51 WHERE id=? AND active=0 AND expires>? AND (a=? OR b=?)').get(id,now,me,me)
    if(!previous||previous.rev!==rev||JSON.parse(previous.game).phase!=='done')return
    peer=me===previous.a?previous.b:previous.a
   }
   peer=String(peer)
   if(!/^\d+$/.test(peer)||String(Number(peer))!==peer||me===peer||!person(db,peer)||blocked(db,me,peer))return
   db.prepare('DELETE FROM tandem51 WHERE expires<=?').run(now)
   if(db.prepare('SELECT count(*) n FROM tandem51 WHERE a=? AND at>?').get(me,now-600000).n>=5||
     db.prepare('SELECT 1 FROM tandem51 WHERE active AND ((a=? AND b=?) OR (a=? AND b=?))').get(me,peer,peer,me))return
   id=randomUUID()
   db.prepare('INSERT INTO tandem51 VALUES(?,?,?,?,0,?,?,1)').run(id,me,peer,JSON.stringify({phase:'invite',round:1,hits:0,log:[]}),now,now+ttl)
  }else{
   if(typeof id!=='string')return
   const r=db.prepare('SELECT * FROM tandem51 WHERE id=? AND active AND expires>? AND (a=? OR b=?)').get(id,now,me,me)
   if(!r||r.rev!==rev)return
   const v=view(db,r,me),s=JSON.parse(r.game)
   if(!v)return
   if(op==='stop')s.phase='closed'
   else if(!v.mine)return
   else if(op==='accept'&&s.phase==='invite')target(s)
   else if(op==='lock'&&Number.isInteger(value)&&value>=0&&value<=100){
    if(s.phase==='x'){s.x=value;s.phase='y'}
    else if(s.phase==='y'){
     const distance=Math.round(Math.hypot(s.x-s.tx,value-s.ty))
     const hit=distance<=Math.max(5,12-s.round)
     s.log.push({hit,distance,x:s.x,y:value,tx:s.tx,ty:s.ty})
     if(hit)s.hits++
     if(s.round===6)s.phase='done'
     else{s.round++;target(s)}
    }else return
   }else return
   const active=Number(!['closed','done'].includes(s.phase))
   if(!db.prepare('UPDATE tandem51 SET game=?,rev=rev+1,at=?,expires=?,active=? WHERE id=? AND rev=?').run(JSON.stringify(s),now,now+(active?ttl:86400000),active,id,rev).changes)return
  }
  return {owner:me,id,items:sessions51(db,me,now)}
 }
 return db.transaction(move)
}
