(()=>{
 const A=window.PunkAPI,C=window.PunkCore
 let conn,account,next=0,delay=3000,last=0
 function check(){
  const id=document.hidden||navigator.onLine===false?null:C.S.user?.id
  if(account!==id){
   account=id;conn?.abort();conn=null;next=0;delay=3000
  }
  if(conn&&Date.now()-last>50000)conn.abort()
  if(!id||conn||Date.now()<next||!window.AbortController||!window.ReadableStream)return
  const current=conn=new AbortController()
  last=Date.now()
  A.live47(current.signal,kind=>{
   if(current!==conn||C.S.user?.id!==id||document.hidden)return
   last=Date.now()
   A.lastPulse47=Date.now()
   if(kind==='tick')return
   delay=3000
   window.dispatchEvent(new Event('pulse47'))
  }).catch(()=>{}).finally(()=>{
   if(conn!==current)return
   A.lastPulse47=0;conn=null;next=Date.now()+delay;delay=Math.min(120000,delay*2)
  })
 }
 document.addEventListener('visibilitychange',check)
 window.addEventListener('online',check)
 window.addEventListener('offline',check)
 setInterval(check,2500);check()
 document.addEventListener('click',async e=>{
  if(!e.target.closest('[data-health47]')||C.S.user?.role!=='owner')return
  const id=C.S.user.id
  C.sheet('<h2>Kondisi server</h2><div id="health47"><p class="load47" role="status">Memeriksa layanan…</p></div>')
  const root=document.getElementById('health47')
  try{
   const {data:d}=await A.get('/api/system47/health')
   if(!root.isConnected||id!==C.S.user?.id||C.S.user.role!=='owner')return
   root.innerHTML='<div class="stats47">'+[['API p95',d.p95,'ms'],['Respons 5xx',d.errors,''],['SQLite',d.sql,'ms'],['Memori',d.rss,'MB'],['Koneksi langsung',d.streams,''],['Sejak restart',d.minutes,'menit']].map(([k,v,u])=>'<div>'+k+'<strong>'+Number(v)+' '+u+'</strong></div>').join('')+'</div><p>95% dari '+Number(d.n)+' permintaan API terakhir selesai dalam batas p95. SQLite mengukur satu kueri ringan.</p>'
  }catch{root.textContent='Data server belum tersedia.'}
  root.insertAdjacentHTML('beforeend','<button class="btn b2" data-health47>Periksa lagi</button>')
 })
})()
