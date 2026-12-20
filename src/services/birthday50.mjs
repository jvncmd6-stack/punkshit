import {normalizeBirthdayDdMm} from './birthdayService.js'
import {blocked} from './spark/relations.js'
export function normal50(raw,legacy=true){
 let s=String(raw??'').trim()
 if(legacy&&/^\d{4}-\d\d-\d\d$/.test(s))s=s.slice(8)+'-'+s.slice(5,7)
 const value=normalizeBirthdayDdMm(s)
 return legacy||value===s?value:''
}
export function date50(now){
 const iso=new Date(now+25200000).toISOString()
 return {year:iso.slice(0,4),tag:iso.slice(8,10)+'-'+iso.slice(5,7),hour:Number(iso.slice(11,13))}
}
export function initBirth50(db){
 db.exec(`CREATE TABLE IF NOT EXISTS birthday_claims(user_id TEXT NOT NULL,year_key TEXT NOT NULL,claimed_at INTEGER NOT NULL,PRIMARY KEY(user_id,year_key));
 CREATE TABLE IF NOT EXISTS birthday_share50(uid TEXT PRIMARY KEY);
 CREATE INDEX IF NOT EXISTS bday50_tx ON transactions(user_id,created_at) WHERE type='birthday';`)
}
export function status50(db,id,now=Date.now()){
 id=String(id)
 const {year,tag}=date50(now),start=Date.UTC(+year,0,1)-25200000,end=Date.UTC(+year+1,0,1)-25200000
 const u=db.prepare('SELECT birthday FROM users WHERE id=? AND coalesce(is_frozen,0)=0').get(id)
 const paid=db.prepare('SELECT 1 FROM birthday_claims WHERE user_id=? AND year_key=?').get(String(id),year)||
 db.prepare("SELECT 1 FROM transactions WHERE user_id=? AND type='birthday' AND amount>0 AND ((created_at>=? AND created_at<?) OR (created_at>=? AND created_at<?)) LIMIT 1").get(id,start,end,start/1000,end/1000)
 return {isBirthdayToday:!!u&&normal50(u.birthday)===tag,alreadyClaimed:!!paid,rewardPsc:150}
}
export function pay50(db,id,now=Date.now()){
 id=String(id)
 return db.transaction(()=>{
  const s=status50(db,id,now)
  if(!s.isBirthdayToday||s.alreadyClaimed)return null
  const {year}=date50(now)
  db.prepare('INSERT INTO birthday_claims(user_id,year_key,claimed_at) VALUES(?,?,?)').run(String(id),year,now)
  db.prepare('UPDATE users SET psc=coalesce(psc,0)+150,cred=coalesce(cred,0)+5 WHERE id=?').run(id)
  db.prepare("INSERT INTO transactions(user_id,type,amount,note,created_at) VALUES(?,'birthday',150,?,?)").run(id,'Kado ulang tahun PUNKSHIT.OS ('+year+')',now)
  return db.prepare('SELECT * FROM users WHERE id=?').get(id)
 }).immediate()
}
export function calendar50(db,id,now=Date.now()){
 id=String(id)
 const owner=String(id),today=date50(now).tag,tomorrow=date50(now+86400000).tag
 const rows=db.prepare("SELECT u.id,u.name,u.birthday,b.uid FROM users u LEFT JOIN birthday_share50 b ON b.uid=u.id WHERE (u.id=? OR b.uid IS NOT NULL) AND coalesce(u.is_frozen,0)=0").all(id)
 const mine=rows.find(r=>String(r.id)===owner)
 const people=rows.filter(r=>normal50(r.birthday)&&(String(r.id)===owner||!blocked(db,owner,String(r.id)))).map(r=>({id:String(r.id),name:r.name,birthday:normal50(r.birthday)}))
 return {owner,share:!!mine?.uid,today,tomorrow,people}
}
