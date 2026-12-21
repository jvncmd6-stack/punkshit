(()=>{
 const C=window.PunkCore,S=C.S,A=window.PunkAPI,esc=x=>C.esc(String(x??'')),q=s=>document.querySelector(s);
 const icons=window.PUNK_CONFIG.ICONS;
 icons.rahasia=['Pesan anonim',...icons.kotak.slice(1)];
 icons.menfess=['Menfess',...icons.kotak.slice(1)];
 icons.tongkrongan=['Tongkrongan',...icons.warga.slice(1)];
 icons.sidang[0]='Sidang warga';
 let epoch=0,identity='',rows=[],mode='all',stage='open',focus='',loaded=false,error=false,pending=false,stamp=0,version=0,toastTimer;
 const key=()=>String(S.user?.id||'')+'/'+String(S.user?.role||'');
 const time=t=>new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB';
 const date=t=>new Date(t+25200000).toISOString().slice(0,10);
 const paths={wave:'M4 13l3 5a7 7 0 0 0 12-3V8a1.4 1.4 0 0 0-2.8 0v3-6a1.4 1.4 0 0 0-2.8 0v6-8a1.4 1.4 0 0 0-2.8 0v8-6a1.4 1.4 0 0 0-2.8 0v9L6 11a1.5 1.5 0 0 0-2 2M3 5l1 2M21 3l-1 2',letter:'M3 5H21V19H3Z M3 6L12 13L21 6',gift:'M3 9H21V20H3Z M12 9V20 M3 13H21 M12 9Q2 9 6 4Q10 2 12 9Q14 2 18 4Q22 9 12 9',poll:'M4 20V10 M12 20V4 M20 20V14',issue:'M3 4H10L12 6L14 4H21V19H14L12 21L10 19H3Z M12 6V20',review:'M4 4H20V17H11L5 21V17H4Z M8 9H16 M8 13H13',ok:'M4 12L10 18L20 6',warn:'M12 4L22 21H2Z M12 10V14 M12 17V18'};
 const glyph=t=>'<i class="seal45 '+t+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[t]||paths.ok)+'"/></svg></i>';
 const count=()=>rows.filter(r=>!r.read).length;
 function account(){
  if(key()===identity)return;
  identity=key();epoch++;rows=[];loaded=error=pending=false;stamp=0;mode='all';stage='open';focus='';version++;
  q('#ban')?.classList.remove('on');
  for(const node of document.querySelectorAll('[data-feed45],[data-polls45]'))node.textContent='';
  if(S.user?.id)queueMicrotask(()=>sync());
 }
 window.badge45=()=>{account();return count()||''};
 function paint(){
  account();
  const badge=q('#count');
  badge.textContent=count()||'';
  badge.parentElement.setAttribute('aria-label','Kabar, '+count()+' belum dibaca');
  const root=q('[data-feed45]');
  if(root&&S.curApp==='markas')root.innerHTML=feed();
 }
 window.toast45=(who,title,body)=>{
  account();
  const box=q('#ban');
  if(!box)return;
  const label=String(title||who||'PUNKSHIT').replace(/^→\s*/,'');
  const bad=/gagal|error|belum berhasil|ditolak|salah|gangguan|terganggu|tidak bisa|tidak valid|belum tersedia/i.test(label+' '+body);
  const kind=bad?'warn':/sapaan/i.test(label)?'wave':/berhasil|tercatat|disimpan|terkirim|selesai/i.test(label)?'ok':'review';
  const duration=bad?7500:4800;
  box.dataset.kind=kind;
  box.style.setProperty('--life46',duration+'ms');
  box.innerHTML=glyph(kind)+'<div><b>'+esc(label)+'</b><span>'+esc(body)+'</span></div><button aria-label="Tutup pemberitahuan" data-dismiss45>×</button><i class="timer46" aria-hidden="true"></i>';
  box.classList.add('on');clearTimeout(toastTimer);
  box.onfocusin=()=>clearTimeout(toastTimer);
  box.onfocusout=()=>{clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('on'),duration)};
  toastTimer=setTimeout(()=>box.classList.remove('on'),duration);
 };
 function words(r){
  switch(r.type){
   case 'idea52':return ['Ide bersama','@'+r.partner+' sudah menjawab. Buka Spark dan pilih partner ini.']
   case 'tandem':return ['Capit Tandem',r.phase==='done'?'Lihat hasil tim':r.phase==='invite'?'Ajakan baru · Terima atau tolak':'Giliran lu membidik']
   case 'today50':return ['Ulang tahun hari ini',r.names||'Buka Kalender untuk mengirim ucapan.'];
   case 'tomorrow50':return ['Besok ada yang ulang tahun',r.names||'Siapkan surat atau kado di Kalender.'];
   case 'snow':return ['Titipan untuk Snowman','Buka papan privat untuk melihatnya.'];
   case 'visit':return ['Snowman dikunjungi','Ada warga yang mampir ke papan lu.'];
   case 'bday':return ['Selamat ulang tahun!','Cek hadiah tahunan di Dompet.'];
   case 'letter':return ['Surat masuk','Buka Kotak untuk membaca dan membalas.'];
   case 'gift':return ['Ada kado buat lu','Lihat kirimannya di bagian Hadiah.'];
   case 'issue':return ['Chronicle terbit',r.title];
   case 'poll':return ['Voting dibuka',r.title];
   case 'closed':return ['Hasil Sidang',r.title];
   case 'queue':return ['Perlu ditinjau',r.n+' Menfess menunggu keputusan pengurus.'];
   default:return r.status==='rejected'?['Menfess ditolak','Lihat pesan di Kiriman gua.']:['Menfess disetujui',({sent:'Terkirim ke semua tujuan Telegram.',partial:'Terkirim ke sebagian tujuan Telegram.',failed:'Pengiriman Telegram gagal.',unavailable:'Tujuan Telegram belum tersedia.'})[r.delivery]||'Pengiriman Telegram belum terkonfirmasi.'];
  }
 }
 const related54=new Set(['idea52','tandem','snow','visit']);
 function next54(t){
  return related54.has(t)?({idea52:'Buka partner',tandem:'Buka sesi Duo',snow:'Buka papan privat',visit:'Buka papan privat'})[t]:
   ({gift:'Buka Hadiah',letter:'Buka Kotak',poll:'Buka Sidang',closed:'Lihat hasil',queue:'Tinjau antrean',issue:'Baca Chronicle',bday:'Buka Dompet',today50:'Buka Kalender',tomorrow50:'Buka Kalender'})[t]||'Lihat status';
 }
 function feed(){
  const now=Date.now(),today=date(now),yesterday=date(now-86400000);
  const mail=r=>['gift','letter'].includes(r.type);
  const subset=rows.filter(r=>mode==='all'||(mode==='unread'?!r.read:mode==='mail'?mail(r):mode==='play'?related54.has(r.type):!mail(r)&&!related54.has(r.type)));
  let last='',list='';
  for(const r of subset){
   const d=date(r.at),group=d===today?'Hari ini':d===yesterday?'Kemarin':'Sebelumnya';
   if(group!==last){list+='<h3>'+group+'</h3>';last=group}
   const [t,sub]=words(r);
   list+='<button data-kind48="'+esc(r.type)+'" class="notice45 '+(r.read?'':'fresh45')+'" data-notice45="'+esc(r.key)+'">'+glyph(r.type)+'<span><b>'+(r.read?'':'<i aria-label="Belum dibaca"></i>')+esc(t)+'</b><span>'+esc(sub)+'</span><small>'+time(r.at)+'</small><small class="next54">'+next54(r.type)+'</small></span><em aria-hidden="true">›</em></button>';
  }
  return '<div class="cap45 scene48 post48"><div><small>POS MARKAS</small><b>'+(!loaded?(error?'Belum sinkron':'Memuat kabar…'):count()?count()+' belum dibaca':'Semua terbaca')+'</b><button data-read45 '+(count()?'':'disabled')+'>Tandai semua dibaca</button></div></div>'+
   '<div class="tabs45">'+[['all','Semua'],['unread','Belum dibaca'],['mail','Kotak'],['play','Spark & main'],['group','Komunitas']].map(([k,t])=>'<button aria-pressed="'+(mode===k)+'" data-filter45="'+k+'">'+t+'</button>').join('')+'</div>'+
   (error?'<p class="hint45">Belum tersinkron. <button data-refresh45>Coba lagi</button></p>':'')+
   (list||'<p class="blank45 note46">'+(!loaded?(error?'Kabar belum tersedia.':'Memuat kabar…'):mode==='unread'?'Semua kabar sudah dibaca.':mode==='play'?'Belum ada aktivitas partner, Duo atau Snowman.':'Belum ada kabar di sini.')+'</p>')+
   '<p class="hint45">Maksimal 50 kabar dalam 30 hari. Tanda dibaca tidak membuka surat atau kado.</p>';
 }
 let again47=false;
 window.addEventListener?.('pulse47',()=>{if(pending)again47=true;else sync(true)});
 async function sync(force=false){
  account();if(!S.user?.id||pending||document.hidden||(!force&&Date.now()-stamp<(Date.now()-A.lastPulse47<45000?120000:40000)))return;
  const gen=epoch,v=version;pending=true;stamp=Date.now();
  try{
   const res=await A.get('/api/community45/notices');
   if(gen!==epoch||identity!==key()||String(res.owner)!==String(S.user?.id)||v!==version)return;
   rows=res.items;loaded=true;error=false;
  }catch{if(gen===epoch)error=true}
  finally{if(gen===epoch){pending=false;paint();if(again47){again47=false;sync(true)}}}
 }
 async function read(keys){
  if(!keys.length)return;
  const gen=epoch;version++;
  try{
   await A.post('/api/community45/read',{keys});
   if(gen!==epoch||key()!==identity)return;
   version++;rows.forEach(r=>{if(keys.includes(r.key))r.read=true});paint();
  }catch{if(gen===epoch&&identity===key())window.toast45('','Gagal sinkron','Tanda dibaca belum tersimpan.')}
 }
 window.news45=()=>{
  account();queueMicrotask(()=>sync(true));
  return '<section class="n45"><div class="links44 shortcuts48"><button data-rooms36><i aria-hidden="true">⚄</i> Duo</button><button data-w41="book"><i aria-hidden="true">▤</i> Chronicle</button><button data-act="app" data-id="event"><i aria-hidden="true">◷</i> Kalender</button></div><div data-feed45>'+feed()+'</div></section>';
 };
 async function polls(){
  const root=q('[data-polls45]'),gen=epoch;
  if(!root)return;
  try{
   const data=await A.get('/api/community45/polls');
   if(!root.isConnected||gen!==epoch||key()!==identity||String(data.owner)!==String(S.user.id))return;
   const target=data.items.find(r=>r.id===focus);
   if(target)stage=target.closed?'done':'open';
   const list=data.items.filter(r=>r.closed===(stage==='done')).sort((a,b)=>Number(b.id===focus)-Number(a.id===focus));
   root.innerHTML='<div class="tabs45">'+[['open','Berlangsung'],['done','Selesai']].map(([k,t])=>'<button data-phase45="'+k+'" aria-pressed="'+(stage===k)+'">'+t+'</button>').join('')+'</div>'+
    (list.map(r=>{
     const total=r.options.reduce((s,o)=>s+Number(o.votes),0);
     const options=r.options.map((o,i)=>{
      const pct=total?Math.round(100*o.votes/total):0;
      const pick=r.mine===i?'✓ ':'';
      return r.closed||r.mine!=null?'<div class="result45">'+pick+esc(o.label)+' · '+Number(o.votes)+' suara ('+pct+'%)<progress max="100" value="'+pct+'"></progress></div>':'<button class="pick45" data-act="wg-vote" data-pid="'+esc(r.id)+'" data-idx="'+i+'">'+esc(o.label)+'</button>';
     }).join('');
     return '<article><small>'+(r.ends?(r.closed?'Selesai ':'Tutup ')+time(r.ends):'Sidang lama · ditutup pengurus')+'</small><h3>'+esc(r.question)+'</h3>'+options+'<p>'+total+' suara'+(r.mine!=null?' · Pilihan lu ditandai ✓':'')+'</p>'+(!r.closed&&['admin','owner'].includes(S.user.role)?'<button data-close45="'+esc(r.id)+'">Tutup voting sekarang</button>':'')+'</article>';
    }).join('')||'<p class="blank45 note46">Belum ada voting di bagian ini.</p>');
   focus='';
  }catch{if(root.isConnected)root.innerHTML='<button data-retry45>Gagal memuat. Coba lagi</button>'}
 }
 window.ballot45=()=>{account();queueMicrotask(polls);return '<div class="ballot45"><p class="hint45">Pilih satu jawaban. Setelah konfirmasi, suara terkunci dan lu dapat 2 Cred. Hasil tampil setelah memilih atau saat voting selesai.</p><div data-polls45>Memuat voting…</div></div>'};
 function jump(selector){q(selector)?.scrollIntoView({block:'center'})}
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('dismiss45'in d)q('#ban').classList.remove('on');
  if('refresh45'in d)sync(true);
  if('filter45'in d){mode=d.filter45;paint()}
  if('read45'in d){b.disabled=true;await read(rows.filter(r=>!r.read).map(r=>r.key));b.disabled=false}
  if('notice45'in d){
   const r=rows.find(x=>x.key===d.notice45);if(!r)return;
   if(!r.read)read([r.key]);
   if(r.type==='idea52'){window.sparkFocus53={owner:String(S.user?.id),peer:r.partner};C.openApp('spark');}
   else if(r.type==='tandem')window.tandem51(r.id);
   else if(['snow','visit'].includes(r.type))window.board50();
   else if(['tomorrow50','today50'].includes(r.type))C.openApp('event');
   else if(r.type==='bday')C.openApp('kas');
   else if(r.type==='queue'){S.curTab.dalang='mod';C.openApp('dalang')}
   else if(r.type==='review'){C.openApp('menfess');q('[data-mid="mine"]')?.click()}
   else if(r.type==='issue'){const a=document.createElement('button');a.dataset.w41='issue';a.dataset.num=r.id;a.hidden=true;document.body.appendChild(a);a.click();a.remove()}
   else if(['letter','gift'].includes(r.type)){C.openApp('kotak');q(r.type==='letter'?'[data-open-post-office]':'[data-open-gift-studio]')?.click()}
   else{focus=r.id;C.openApp('sidang')}
  }
  if('phase45'in d||'retry45'in d){stage=d.phase45||stage;polls()}
  if('close45'in d&&confirm('Tutup sekarang? Warga tidak bisa memilih lagi.')){
   b.disabled=true;
   try{await A.post('/api/admin/polls/close',{id:d.close45});stage='done';polls();sync(true)}
   catch(err){b.disabled=false;window.toast45('','Gagal menutup',err.message)}
  }
  if('secret45'in d){C.openApp('rahasia');q('[data-sh="tab"][data-id="moderation"]')?.click()}
  if('queue45'in d)jump('#dl-mf-filter');
  if('builder45'in d)jump('#dl-pl-q');
  if('replies45'in d){C.openApp('menfess');q('[data-mid="moderation"]')?.click()}
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true)});
 setInterval(()=>{if(!document.hidden)sync()},45000);
 sync();
})();
