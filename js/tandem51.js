(()=>{
 const C=window.PunkCore,A=window.PunkAPI,esc=x=>C.esc(String(x??''))
 document.addEventListener('click',e=>{if(e.target.closest('[data-tandem51]'))window.tandem51()})
 window.tandem51=(id='',peer53='',opened)=>{
  const me=String(C.S.user?.id||'')
  if(!me)return
  const p=window.PunkArena.panel('Capit Tandem','<section class="team51"></section><p role="status">Menghubungkan…</p>')
  const root=p.querySelector('.team51'),q=s=>root.querySelector(s)
  let busy=false,items=[],r,frame,position=50,last='',members=[],ready=false
  const live=()=>p.live()&&String(C.S.user?.id)===me
  const label=v=>({invite:v.mine?'Ajakan masuk':'Menunggu jawaban',done:v.hits+'/6 kena',closed:'Ditutup',x:'Horizontal',y:'Kedalaman'})[v.phase]
  const button=(action,text)=>'<button data-turn="'+action+'">'+text+'</button>'
  const point57=n=>Number.isFinite(n)?Math.min(100,Math.max(0,n)):null;
  function replay57(v){
   const p=[v.x,v.y,v.tx,v.ty].map(point57);
   if(p.some(n=>n===null))return '';
   const dx=Math.abs(p[0]-p[2]),dy=Math.abs(p[1]-p[3]);
   return '<details class="teamReplay57"><summary>Lihat jejak bidikan</summary><div class="replayField57" aria-hidden="true"><i style="--x:'+p[2]+'%;--y:'+p[3]+'%">◎</i><b style="--x:'+p[0]+'%;--y:'+p[1]+'%">＋</b></div><small>◎ Target · ＋ Titik akhir</small><small>Selisih mendatar '+dx+' · kedalaman '+dy+' unit. '+(v.hit?'Keduanya cukup dekat.':dx===dy?'Perbaiki dua arah.':dx>dy?'Perbaiki kunci mendatar dulu.':'Perbaiki bidikan kedalaman dulu.')+'</small></details>';
  }
  function draw(){
   cancelAnimationFrame(frame)
   r=items.find(v=>v.id===id)
   if(!r){
    id=''
    root.innerHTML='<div class="cover51"><small>02 PEMAIN　/　06 RONDE</small><strong>Satu mesin, dua layar</strong>Kunci arah kiri–kanan. Partner mengatur kedalaman. Tukar peran tiap ronde. Satu sasaran kena dihitung satu poin tim, tanpa PSC.</div>'+
    '<h3>Sesi tim</h3>'+ (items.map(v=>'<button class="session51" data-room="'+esc(v.id)+'">'+esc(v.peer)+'<small>'+label(v)+' ›</small></button>').join('')||'<p>Belum ada sesi. Ajak satu warga di bawah.</p>')+
    '<h3>Undang partner</h3><input type="search" aria-label="Cari partner" placeholder="Nama atau username"><select aria-label="Partner"></select>'+button('invite','Kirim ajakan · 30 menit')+button('reload','Perbarui sesi')
    q('input').oninput=filter
    filter()
    if(!ready)directory()
    return
   }
   const playing=['x','y'].includes(r.phase),end=['closed','done'].includes(r.phase),x=r.phase==='x'
   const log=r.log.map((v,i)=>'<li><span>Ronde '+(i+1)+'</span><strong>'+(v.hit?'Kena · +1 poin':'Luput · 0 poin')+'</strong><small>Selisih dari pusat: '+Number(v.distance)+' unit</small>'+replay57(v)+'</li>').reverse().join('');
   const roundProgress=Array.from({length:6},(_,j)=>'<i data-result="'+(j<r.log.length?r.log[j].hit?'hit':'miss':j===r.log.length&&playing?'turn':'waiting')+'">'+(j+1)+'</i>').join('');
   root.innerHTML=button('home','‹ Semua sesi')+'<div class="cover51"><small>'+esc(r.peer)+'　/　'+r.hits+' POIN TIM</small><strong>'+(playing?'Ronde '+r.round+' dari 6':label(r))+'</strong>'+
    (end?(r.phase==='done'?'Hasil bersama · tersimpan 24 jam':'Sesi sudah berakhir'):playing?(r.mine?'Giliran lu':'Giliran '+esc(r.peer))+' · '+label(r):r.mine?'Terima untuk mulai. Partner membidik lebih dulu.':'Partner bisa menerima lewat Kabar atau Arena → Duo.')+'</div>'+
    ((playing||end)?'<div class="round55" aria-label="'+r.log.length+' dari 6 ronde tercatat">'+roundProgress+'</div>':'')+
    (playing?'<div class="field51"><i style="left:'+r.tx+'%;top:'+r.ty+'%">'+window.PunkArena.yardArt(r.round-1)+'</i><b>⊕</b>'+(x?'':'<span class="tandemLock57" aria-hidden="true" style="left:'+Number(r.x)+'%"></span>')+'</div>'+(r.mine?'<p data-aim57 class="tandemAim57">Geseran belum masuk jangkauan</p>':'')+'<p>'+(r.mine?(x?'Geser otomatis kiri–kanan. Kunci saat sejajar dengan benda.':'Posisi kiri–kanan sudah terkunci. Turunkan saat sejajar dengan pusat benda.'):'Tunggu partner mengunci bidikannya. Lu tidak perlu menekan apa pun.')+' Toleransi '+(12-r.round)+' unit.</p>'+(r.mine?button('lock',x?'Kunci horizontal':'Turunkan capit'):''):'')+
    (r.phase==='invite'&&r.mine?button('accept','Terima ajakan'):'')+
    (!end?'<small>Batas giliran '+new Date(r.expires).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB</small>'+button('stop',r.phase==='invite'?(r.mine?'Tolak':'Batalkan ajakan'):'Akhiri sesi'):(r.phase==='done'?button('rematch','Ajak tanding ulang'):'')+button('home','Pilih partner lagi'))+
    (log?'<h3>Rekap tim</h3><p>Skor sesi ini tidak mengubah PSC.</p><ul class="teamRounds55">'+log+'</ul>':'')
   if(!playing)return
   const mark=q('.field51 b'),start=performance.now()
   function tick(t){
    if(!live()||!mark.isConnected)return
    position=r.mine?Math.round(50+47*Math.sin((t-start)/(640-42*r.round))):50
    mark.style.left=(x?position:r.x)+'%'
    mark.style.top=(x?r.ty:position)+'%'
    const aim=q('[data-aim57]');
    if(r.mine&&aim){
     const distance=x?Math.abs(position-r.tx):Math.round(Math.hypot(r.x-r.tx,position-r.ty));
     const fit=distance<=Math.max(5,12-r.round);
     const lockedOut=!x&&Math.abs(r.x-r.tx)>Math.max(5,12-r.round);
     const msg=lockedOut?'Kunci mendatar meleset. Selesaikan ronde, lalu lihat jejaknya.':fit?'Masuk jangkauan · tekan sekarang':'Belum sejajar · tunggu jangkauan';
     if(aim.textContent!==msg){aim.textContent=msg;aim.dataset.fit57=String(fit)}
    }
    if(r.mine)frame=requestAnimationFrame(tick)
   }
   tick(start)
  }
  function filter(){
   const needle=q('input').value.toLowerCase()
   q('select').innerHTML='<option value="">'+(ready?'Pilih warga':'Memuat…')+'</option>'+members.filter(u=>String(u.id)!==me&&(u.name+' '+u.username).toLowerCase().includes(needle)).map(u=>'<option value="'+esc(u.id)+'">'+esc(u.name)+(u.username?' · @'+esc(u.username):'')+'</option>').join('')
  }
  async function directory(){
   try{
    const res=await A.get('/api/members/directory')
    if(!live())return
    members=res.items||[];ready=true
    if(!id){filter();if(peer53){const match=members.find(u=>String(u.username||'').replace(/^@/,'').toLowerCase()===peer53.toLowerCase());if(match){q('select').value=String(match.id)}else p.note('Partner belum tersedia di daftar warga.');peer53=''}}
   }catch{if(live())p.note('Daftar warga gagal dimuat. Tekan Perbarui sesi.')}
  }
  async function call(op='list',extra={}){
   if(!live()||busy)return
   busy=true
   try{
    const {data}=await A.post('/api/tandem51',{op,id,rev:r?.rev,...extra})
    if(!live()||data.owner!==me)return
    items=data.items
    if(data.id)id=data.id
    const key=id?JSON.stringify(items.find(v=>v.id===id)):JSON.stringify(items)
    if(key!==last||!root.firstChild){
     const missing=id&&!items.some(v=>v.id===id)
     last=key;draw();p.note(missing?'Sesi berakhir atau tidak tersedia.':'')
     if(r&&opened){opened();opened=undefined}
     if(missing)opened=undefined
    }else if(p.dataset.retry||p.querySelector('[role=status]').textContent.startsWith('Sinkronisasi')){p.note('Terhubung kembali.');delete p.dataset.retry}
   }catch(e){
    if(!live())return
    p.dataset.retry='1';p.note('Belum tersinkron. '+(e.message||'Koneksi terputus. Memuat status terbaru…'));
    root.querySelectorAll?.('[data-turn=lock], [data-turn=accept], [data-turn=invite]').forEach(b=>b.disabled=true)
    if(!root.firstChild)root.innerHTML=button('reload','Coba lagi')
    last=''
   }finally{busy=false}
  }
  root.onclick=async e=>{
   const b=e.target.closest('button')
   if(!b||!live()||b.disabled)return
   const op=b.dataset.turn
   if(b.dataset.room||op==='home'){if(busy)return;id=b.dataset.room||'';last='';draw();last=id?JSON.stringify(r):JSON.stringify(items);p.note('');return}
   if(busy){p.note('Sinkronisasi berlangsung. Tekan lagi setelah selesai.');return}
   if(op==='reload'){last='';return call()}
   if(op==='invite'){
    const peer=q('select').value
    return peer?call(op,{peer}):p.note('Pilih partner dulu.')
   }
   if(op==='rematch'){
    const current=r;
    if(current?.phase!=='done'||!await window.ask49('Tanding ulang?','Partner masih perlu menerima ajakan. Hasil lama tidak berubah.','Kirim ajakan')||!live()||current!==r)return;
    return call('rematch');
   }
   if(op==='stop'){
    const current=r
    if(!await window.ask49('Tutup sesi?','Kedua pemain akan keluar.','Tutup sesi',true)||current!==r)return
   }
   cancelAnimationFrame(frame)
   await call(op,{value:position})
   if(live()&&!last)call()
  }
  const pulse=()=>{if(r?.mine&&['x','y'].includes(r.phase)&&r.expires>Date.now()&&ticks%30!==0)return;if(!document.hidden&&(!q('select')||!q('select').value&&!q('input').value))call()}
  window.addEventListener('pulse47',pulse)
  let ticks=0
  const timer=setInterval(()=>{
   if(!live()){
    clearInterval(timer);cancelAnimationFrame(frame);window.removeEventListener('pulse47',pulse)
    if(p.live()){root.replaceChildren();C.shut()}
   }else if(++ticks%10===0)pulse()
  },500)
  call()
 }
})()
