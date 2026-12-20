export function mount47(app,db,guard){
 const clients=new Set(), samples=[]
 db.exec(`
 CREATE INDEX IF NOT EXISTS mf_queue47 ON menfess(status,created_at);
 CREATE INDEX IF NOT EXISTS edition47 ON issues41(withdrawn,published);
 CREATE INDEX IF NOT EXISTS deadline47 ON poll_end45(ends);
 CREATE TEMP TABLE IF NOT EXISTS hints47(k TEXT PRIMARY KEY);
 `)
 // A rolled-back delivery also rolls back its hint. Never store content.
 for(const [i,[table,event,key]] of [
  ['ideas52','INSERT',"'u'||NEW.recipient"],
  ['ideas52','DELETE',"'u'||OLD.recipient"],
  ['tandem51','INSERT',"'u'||NEW.a"],
  ['tandem51','INSERT',"'u'||NEW.b"],
  ['tandem51','UPDATE',"'u'||NEW.a"],
  ['tandem51','UPDATE',"'u'||NEW.b"],
  ['keeps50','INSERT',"'u'||NEW.recipient"],
  ['visits50','INSERT',"'u'||NEW.recipient"],
  ['birthday_claims','INSERT',"'u'||NEW.user_id"],
  ['post_letters','INSERT',"'u'||NEW.recipient_id"],
  ['studio_gift_deliveries','INSERT',"'u'||NEW.recipient_id"],
  ['notice_read45','INSERT',"'u'||NEW.owner"],
  ['menfess','INSERT',"'staff'"],
  ['menfess','UPDATE OF status',"'u'||NEW.sender_id"],
  ['menfess','UPDATE OF status',"'staff'"],
  ['issues41','INSERT',"'all'"],['issues41','UPDATE OF withdrawn',"'all'"],
  ['polls','INSERT',"'all'"],['poll_end45','UPDATE',"'all'"]
 ].entries()){
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table))
   db.exec(`CREATE TEMP TRIGGER pulse47_${i} AFTER ${event} ON main.${table} ${table==="issues41"?"WHEN NEW.published IS NOT NULL":""}
    BEGIN INSERT INTO hints47 VALUES(${key}) ON CONFLICT DO NOTHING; END;`)
 }
 const read=db.prepare('SELECT k FROM hints47'),clear=db.prepare('DELETE FROM hints47')
 function flush(){
  if(db.inTransaction)return
  const keys=new Set(read.all().map(x=>x.k))
  if(!keys.size)return
  clear.run()
  for(const c of clients)if(keys.has('all')||keys.has(c.id)||(c.staff&&keys.has('staff')))c.send('data: refresh\n\n')
 }
 setInterval(()=>{try{flush()}catch(e){console.error('Pulse47',e.code)}},1500).unref()
 app.use('/api',(req,res,next)=>{
  const t=performance.now()
  res.once('finish',()=>{
   if(res.getHeader('Content-Type')?.startsWith('text/event-stream'))return
   samples.push([performance.now()-t,res.statusCode>=500])
   if(samples.length>200)samples.shift()
  })
  next()
 })
 app.get('/api/system47/live',guard,(req,res)=>{
  const id='u'+req.dbUser.id
  if(clients.size>=300||[...clients].filter(c=>c.id===id).length>=4)return res.sendStatus(429)
  res.set({'Cache-Control':'private, no-store, no-transform','Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
  const c={id,staff:['moderator','admin','owner'].includes(req.dbUser.role),
   send(s){if(res.destroyed||res.writableEnded||!res.write(s))res.destroy()}}
  clients.add(c)
  const tick=setInterval(()=>c.send(': ping\n\n'),20000),end=setTimeout(()=>res.end(),240000)
  res.once('close',()=>{clients.delete(c);clearInterval(tick);clearTimeout(end)})
  c.send('data: ready\n\n')
 })
 app.get('/api/system47/health',guard,(req,res)=>{
  res.set('Cache-Control','private, no-store')
  if(req.dbUser.role!=='owner')return res.sendStatus(403)
  const t=performance.now()
  db.prepare('SELECT 1').get()
  const sql=+(performance.now()-t).toFixed(2)
  const a=samples.map(x=>x[0]).sort((a,b)=>a-b)
  return res.json({data:{sql,n:a.length,p95:Math.ceil(a[Math.ceil(.95*a.length)-1]||0),errors:samples.filter(x=>x[1]).length,
   streams:clients.size,rss:Math.round(process.memoryUsage().rss/1048576),minutes:Math.floor(process.uptime()/60)}})
 })
 return flush
}
