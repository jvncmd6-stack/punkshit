import {db} from '../database/db.js'
import {notifyPrivateUser,broadcastToTelegram,escHtml} from './syncEngine.js'
import {date50,normal50,pay50,initBirth50} from './birthday50.mjs'
let running=false,timer
export async function congratulate50(u){
 const text='🎂 Selamat ulang tahun, <b>'+escHtml(u.name)+'</b>! Mas Raka sudah mengirim 150 PSC dan 5 Cred.'
 try{
  if(db.prepare('SELECT 1 FROM birthday_share50 WHERE uid=?').get(String(u.id)))
   await broadcastToTelegram({target:'group',text,buttonText:'Buka Kalender',startParam:'event',feedText:'Selamat ulang tahun '+u.name+'!'})
  else await notifyPrivateUser(u.id,text,{startParam:'event'})
 }catch{console.warn('[Birthday] Pesan gagal, saldo sudah tercatat')}
}
export function schedule50(){
 if(timer)return
 initBirth50(db)
 async function tick(){
  if(running||date50(Date.now()).hour<8)return
  running=true
  try{
   const tag=date50(Date.now()).tag
   for(const u of db.prepare("SELECT id,birthday FROM users WHERE birthday IS NOT NULL AND birthday<>'' AND coalesce(is_frozen,0)=0").all()){
    if(normal50(u.birthday)!==tag)continue
    const paid=pay50(db,u.id)
    if(paid)await congratulate50(paid)
   }
  }catch(e){console.error('[Birthday]',e.code)}finally{running=false}
 }
 timer=setInterval(tick,300000);timer.unref()
 setTimeout(tick,30000).unref()
}
