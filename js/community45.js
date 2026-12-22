(()=>{
 const C=window.PunkCore,S=C.S,A=window.PunkAPI,esc=x=>C.esc(String(x??'')),q=s=>document.querySelector(s);
 const icons=window.PUNK_CONFIG.ICONS;
 icons.rahasia=['Pesan anonim',...icons.kotak.slice(1)];
 icons.menfess=['Menfess',...icons.kotak.slice(1)];
 icons.tongkrongan=['Tongkrongan',...icons.warga.slice(1)];
 icons.sidang[0]='Sidang warga';
 let epoch=0,identity='',rows=[],mode='all',stage='open',focus='',pollOpened,loaded=false,error=false,pending=false,stamp=0,version=0,toastTimer,again47=false;
 const key=()=>String(S.user?.id||'')+'/'+String(S.user?.role||'');
 const time=t=>new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB';
 const date=t=>new Date(t+25200000).toISOString().slice(0,10);
 const paths={wave:'M4 13l3 5a7 7 0 0 0 12-3V8a1.4 1.4 0 0 0-2.8 0v3-6a1.4 1.4 0 0 0-2.8 0v6-8a1.4 1.4 0 0 0-2.8 0v8-6a1.4 1.4 0 0 0-2.8 0v9L6 11a1.5 1.5 0 0 0-2 2M3 5l1 2M21 3l-1 2',letter:'M3 5H21V19H3Z M3 6L12 13L21 6',gift:'M3 9H21V20H3Z M12 9V20 M3 13H21 M12 9Q2 9 6 4Q10 2 12 9Q14 2 18 4Q22 9 12 9',poll:'M4 20V10 M12 20V4 M20 20V14',issue:'M3 4H10L12 6L14 4H21V19H14L12 21L10 19H3Z M12 6V20',review:'M4 4H20V17H11L5 21V17H4Z M8 9H16 M8 13H13',ok:'M4 12L10 18L20 6',warn:'M12 4L22 21H2Z M12 10V14 M12 17V18'};
 const glyph=t=>'<i class="seal45 '+t+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[t]||paths.ok)+'"/></svg></i>';
 const count=()=>rows.filter(r=>!r.read).length;
 const lastFeed69=new WeakMap();
 function account(){
  if(key()===identity)return;
  identity=key();epoch++;rows=[];loaded=error=pending=false;stamp=0;mode='all';stage='open';focus='';pollOpened=undefined;version++;
  q('#ban')?.classList.remove('on');clearTimeout(toastTimer);again47=false;
  for(const node of document.querySelectorAll('[data-feed45],[data-polls45]'))node.textContent='';
  if(S.user?.id)queueMicrotask(()=>sync());
 }
 window.badge45=()=>{account();return count()||''};
 function paint(){
  account();
  const badge=q('#count');
  if(badge){
   badge.textContent=count()||'';
   badge.parentElement?.setAttribute('aria-label',count()?'Kabar, '+count()+' belum dibaca':'Kabar');
  }
  window.renderCompact?.();
  const root=q('[data-feed45]');
  if(!root||S.curApp!=='markas')return;
  const nextMarkup=feed();
  // A refresh returning the same notices must not replace a button mid-gesture.
  if(lastFeed69.get(root)===nextMarkup&&root.firstElementChild)return;
  lastFeed69.set(root,nextMarkup);
  const previous=document.activeElement,focused=root.contains?.(previous)?previous.dataset:null;
  const oldScroll=root.querySelector?.('.tabs45')?.scrollLeft||0;
  root.innerHTML=nextMarkup;
  const tabs=root.querySelector?.('.tabs45');if(tabs)tabs.scrollLeft=oldScroll;
  if(focused){
   const candidates=Array.from(root.querySelectorAll('button[data-filter45],button[data-notice45],button[data-read45],[data-refresh45]'));
   const next=candidates.find(b=>Object.keys(focused).some(k=>Object.hasOwn(b.dataset,k)&&b.dataset[k]===focused[k])&&!b.disabled);
   next?.focus?.({preventScroll:true});
  }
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
   case 'secret57-in':return ['Pesan anonim tersegel','Pesan lolos moderasi. Lu bisa buka atau tolak di kotak privat.'];
   case 'secret57-out':return r.state==='approved'?['Pesan anonim disetujui','Cek status final di Terkirim.']:['Pesan anonim tidak diteruskan','Cek status di Terkirim.'];
   case 'issue':return ['Chronicle terbit',r.title];
   case 'poll':return ['Voting dibuka',r.title];
   case 'closed':return ['Hasil Sidang',r.title];
   case 'queue':return ['Perlu ditinjau',r.n+' Menfess menunggu keputusan pengurus.'];
   default:return r.status==='rejected'?['Menfess ditolak','Lihat pesan di Kiriman gua.']:['Menfess disetujui',({sent:'Terkirim ke semua tujuan Telegram.',partial:'Terkirim ke sebagian tujuan Telegram.',failed:'Pengiriman Telegram gagal.',unavailable:'Tujuan Telegram belum tersedia.'})[r.delivery]||'Pengiriman Telegram belum terkonfirmasi.'];
  }
 }
 const related54=new Set(['idea52','tandem','snow','visit']);
 const tabs55=[['all','Semua'],['unread','Belum dibaca'],['mail','Kotak'],['play','Main & Spark'],['agenda','Agenda'],['group','Komunitas']];
 const agenda55=new Set(['today50','tomorrow50','bday','poll','closed']);
 const mail55=new Set(['gift','letter','secret57-in','secret57-out']);
 const groups55=r=>mail55.has(r.type)?'mail':related54.has(r.type)?'play':agenda55.has(r.type)?'agenda':'group';
 const needs55=r=>r.type==='queue'||(r.type==='tandem'&&r.phase!=='done');
 const label55=r=>needs55(r)?'Perlu respons':r.read?'Dibaca':'Baru';
 function next54(t){
  return related54.has(t)?({idea52:'Buka partner',tandem:'Buka sesi Duo',snow:'Buka papan privat',visit:'Buka papan privat'})[t]:
   ({gift:'Buka Hadiah',letter:'Buka Kotak','secret57-in':'Lihat kotak privat','secret57-out':'Lihat Terkirim',poll:'Buka Sidang',closed:'Lihat hasil',queue:'Tinjau antrean',issue:'Baca Chronicle',bday:'Buka Dompet',today50:'Buka Kalender',tomorrow50:'Buka Kalender'})[t]||'Lihat status';
 }
 function feed(){
  const now=Date.now(),today=date(now),yesterday=date(now-86400000);
  const subset=rows.filter(r=>mode==='all'||(mode==='unread'?!r.read:groups55(r)===mode));
  let last='',list='';
  for(const r of subset){
   const d=date(r.at),group=d===today?'Hari ini':d===yesterday?'Kemarin':'Sebelumnya';
   if(group!==last){list+='<h3>'+group+'</h3>';last=group}
   const [t,sub]=words(r);
   list+='<button data-kind48="'+esc(r.type)+'" class="notice45 '+(r.read?'':'fresh45')+'" data-notice45="'+esc(r.key)+'">'+glyph(r.type)+'<span><b>'+(r.read?'':'<i aria-label="Belum dibaca"></i>')+esc(t)+'</b><span>'+esc(sub)+'</span><small class="kabMeta55"><time datetime="'+new Date(r.at).toISOString()+'">'+time(r.at)+'</time><span data-action55="'+needs55(r)+'">'+label55(r)+'</span></small><small class="next54">'+next54(r.type)+'</small></span><em aria-hidden="true">›</em></button>';
  }
  return '<div class="cap45 scene48 post48"><div><small>POS MARKAS</small><b>'+(!loaded?(error?'Belum sinkron':'Memuat kabar…'):count()?count()+' belum dibaca':'Semua terbaca')+'</b><button data-read45 aria-label="Tandai semua dibaca" '+(count()?'':'disabled')+'>Tandai semua</button></div></div>'+
   '<div class="tabs45" role="group" aria-label="Filter Kabar">'+tabs55.map(([k,t])=>'<button aria-pressed="'+(mode===k)+'" data-filter45="'+k+'">'+t+'</button>').join('')+'</div>'+
   (error?'<p class="hint45" role="status">Belum tersinkron. <button data-refresh45>Coba lagi</button></p>':'')+
   (list||'<p class="blank45 note46">'+(!loaded?(error?'Kabar belum tersedia.':'Memuat kabar…'):mode==='unread'?'Semua kabar sudah dibaca.':mode==='play'?'Belum ada aktivitas partner, Duo atau Snowman.':'Belum ada kabar di sini.')+'</p>')+
   '<p class="hint45">Maksimal 50 kabar dalam 30 hari. Kabar tetap baru jika tujuan belum berhasil dibuka. Tanda dibaca tidak membuka surat atau kado. <span class="appBuild55">V6.9.1</span></p>';
 }
 window.addEventListener?.('pulse47',()=>{if(pending)again47=true;else sync(true)});
 async function sync(force=false){
  account();if(!S.user?.id||pending||document.hidden||(!force&&Date.now()-stamp<(Date.now()-A.lastPulse47<45000?120000:40000)))return;
  const gen=epoch,v=version;pending=true;stamp=Date.now();
  try{
   const res=await A.get('/api/community45/notices');
   if(gen!==epoch||identity!==key()||String(res.owner)!==String(S.user?.id)||v!==version)return;
   rows=Array.isArray(res.items)?res.items.filter(r=>r&&typeof r.key==='string'&&Number.isFinite(r.at)&&Math.abs(r.at)<8.64e15-25200000):[];loaded=true;error=false;
  }catch{if(gen===epoch)error=true}
  finally{if(gen===epoch){pending=false;paint();if(again47){again47=false;sync(true)}}}
 }
 async function read(keys){
  if(!keys.length)return;
  const gen=epoch;
  try{
   const result=await A.post('/api/community45/read',{keys});
   if(gen!==epoch||key()!==identity||result?.owner&&result.owner!==String(S.user?.id))return;
   const applied=new Set(Array.isArray(result?.applied)?result.applied:keys);
   version++;rows.forEach(r=>{if(applied.has(r.key))r.read=true});paint();
   if(applied.size!==keys.length)sync(true);
  }catch{if(gen===epoch&&identity===key())window.toast45('','Gagal sinkron','Tanda dibaca belum tersimpan.')}
 }
 const shortcuts65={
  duo:'<g transform="rotate(-14 8 12)"><rect x="2" y="4" width="12" height="15" rx="2.2" fill="#79a9ae"/><path d="M5 8h6v4H5Z" fill="#254252"/><circle cx="8" cy="15.4" r="1.2" fill="#e1efdb"/></g><g transform="rotate(13 16 14)"><rect x="10" y="7" width="12" height="15" rx="2.2" fill="#ca98b4"/><path d="M13 11h6v4h-6Z" fill="#60435e"/><circle cx="16" cy="18.4" r="1.2" fill="#fde2e9"/></g>',
  chronicle:'<path d="M12 5C8.6 3.3 6.4 3.1 3 4v15c3.4-.8 6-.4 9 1.1 3-1.5 5.7-1.9 9-1.1V4c-3.4-.9-5.6-.7-9 1Z" fill="#eed0aa"/><path d="M12 5v14m-7-9 4.7.5M5 13l4.7.5M14 10.5l4.7-.5M14 13.5l4.7-.5" fill="none" stroke="#986c68" stroke-width="1.2" stroke-linecap="round"/>',
  kalender:'<rect x="3.1" y="5" width="17.8" height="16" rx="3" fill="#ecd8bb"/><path d="M6.1 5h11.8a3 3 0 0 1 3 3v2H3.1V8a3 3 0 0 1 3-3Z" fill="#c18487"/><path d="M8 3v5m8-5v5" stroke="#fae2cc" stroke-linecap="round" stroke-width="1.6"/><path d="M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2" stroke="#a47a7a" stroke-width="1.4" stroke-linecap="round"/>'
 };
 const shortcut65=type=>'<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">'+shortcuts65[type]+'</svg>';
 window.news45=()=>{
  account();queueMicrotask(()=>sync(true));
  return '<section class="n45"><div class="links44 shortcuts48"><button data-rooms36>'+shortcut65('duo')+' Duo</button><button data-w41="book">'+shortcut65('chronicle')+' Chronicle</button><button data-act="app" data-id="event">'+shortcut65('kalender')+' Kalender</button></div><div data-feed45>'+feed()+'</div></section>';
 };
 async function polls(){
  const root=q('[data-polls45]'),gen=epoch,requested=focus,opened=pollOpened;
  if(!root)return;
  try{
   const data=await A.get('/api/community45/polls');
   if(!root.isConnected||gen!==epoch||key()!==identity||String(data.owner)!==String(S.user.id)||requested!==focus||opened!==pollOpened)return;
   const target=data.items.find(r=>r.id===focus);
   const missing=!!focus&&!target;
   if(target)stage=target.closed?'done':'open';
   const list=data.items.filter(r=>r.closed===(stage==='done')).sort((a,b)=>Number(b.id===focus)-Number(a.id===focus));
   root.innerHTML=(missing?'<p class="hint45" role="status">Sidang ini tidak ada lagi di daftar terbaru.</p>':'')+'<div class="tabs45">'+[['open','Berlangsung'],['done','Hasil']].map(([k,t])=>'<button data-phase45="'+k+'" aria-pressed="'+(stage===k)+'">'+t+'</button>').join('')+'</div>'+
    (list.map(r=>{
     const total=r.options.reduce((s,o)=>s+Number(o.votes),0);
     const options=r.options.map((o,i)=>{
      const pct=total?Math.round(100*o.votes/total):0;
      const pick=r.mine===i?'✓ ':'';
      return r.closed||r.mine!=null?'<div class="result45">'+pick+esc(o.label)+' · '+Number(o.votes)+' suara ('+pct+'%)<progress max="100" value="'+pct+'"></progress></div>':'<button class="pick45" data-act="wg-vote" data-pid="'+esc(r.id)+'" data-idx="'+i+'">'+esc(o.label)+'</button>';
     }).join('');
     return '<article class="'+(r===target?'ballotFocus55':'')+'" tabindex="-1"><small>'+(r.closed?'HASIL SIDANG':'VOTING AKTIF')+'</small><h3>'+esc(r.question)+'</h3><p class="hint45">'+(r.ends?(r.closed?'Ditutup ':'Batas pilih ')+time(r.ends):'Jadwal tutup ditentukan pengurus')+(r.mine!=null?' · Suara lu tercatat':'')+'</p>'+options+'<p>'+total+' suara'+(r.mine!=null?' · Pilihan lu ditandai ✓':'')+'</p>'+(!r.closed&&['admin','owner'].includes(S.user.role)?'<button data-close45="'+esc(r.id)+'">Tutup voting sekarang</button>':'')+'</article>';
    }).join('')||'<p class="blank45 note46">Belum ada voting di bagian ini.</p>');
   if(target){
    const card=root.querySelector?.('.ballotFocus55');
    card?.scrollIntoView?.({block:'center'});card?.focus?.({preventScroll:true});if(card)opened?.();
   }
   focus='';pollOpened=undefined;
  }catch{if(root.isConnected&&gen===epoch&&key()===identity)root.innerHTML='<button data-retry45>Gagal memuat. Coba lagi</button>'}
 }
 window.ballot45=()=>{account();queueMicrotask(polls);return '<div class="ballot45"><p class="hint45">Pilih satu jawaban. Setelah konfirmasi, suara terkunci dan lu dapat 2 Cred. Hasil tampil setelah memilih atau saat voting selesai.</p><div data-polls45>Memuat voting…</div></div>'};
 // Reuse Kabar's exact, account-guarded route. No sender or message content on Markas.
 function currentResume69(){
  if(!loaded||error||!S.user?.id||key()!==identity)return null;
  const now=Date.now(),cutoff=now-3*86400000;
  return rows.filter(r=>!r.read&&['letter','gift'].includes(r.type)&&r.id&&r.at>=cutoff&&r.at<=now)
   .sort((a,b)=>b.at-a.at)[0]||null;
 }
 window.resumeNotice69=()=>{
  account();
  const r=currentResume69();
  return !r?null:r.type==='gift'?{title:'Ada kado buat lu',action:'Lihat kiriman'}:{title:'Ada surat buat lu',action:'Lihat surat'};
 };
 async function openNotice69(r){
   const gen=epoch,accountKey=key();
   let done=false;
   const opened=()=>{
    if(done||gen!==epoch||accountKey!==key()||accountKey!==identity)return;
    done=true;
    if(rows.some(x=>x.key===r.key&&!x.read))return read([r.key]);
   };
   if(r.type==='idea52'){window.sparkFocus53={owner:String(S.user?.id),peer:r.partner};window.ideaFocus63={owner:String(S.user?.id),peer:r.partner,opened};C.openApp('spark');}
   else if(r.type==='tandem')window.tandem51?.(r.id,'',opened);
   else if(['snow','visit'].includes(r.type))window.board50?.(undefined,false,opened);
   else if(['tomorrow50','today50'].includes(r.type)){
    if(/^\d{2}-\d{2}$/.test(r.date||''))window.calendarFocus55={owner:String(S.user?.id),date:r.date};
    C.openApp('event');
    if(S.curApp==='event'&&q('#bd[data-room42="event"]'))await opened();
   }
   else if(r.type==='bday'){C.openApp('kas');if(S.curApp==='kas'&&q('#bd[data-room42="kas"]'))await opened()}
   else if(r.type==='queue'){
    if(!['owner','admin','moderator'].includes(S.user?.role))return;
    window.queueFocus63={owner:String(S.user?.id),opened};S.curTab.dalang='mod';C.openApp('dalang')
   }
   else if(r.type==='review'){window.reviewFocus63={owner:String(S.user?.id),id:r.key.slice(7),opened};C.openApp('menfess')}
   else if(r.type==='issue'){if(await window.openPublishedChronicle63?.(r.id)===true)await opened()}
   else if(['secret57-in','secret57-out'].includes(r.type)){
    window.secretFocus57={owner:String(S.user?.id),tab:r.type==='secret57-in'?'inbox':'sent',id:r.key.split(':').at(-1),opened};
    C.openApp('rahasia');
   }else if(['letter','gift'].includes(r.type)){
    const panel=r.type==='letter'?window.PunkPostOffice:window.PunkGiftStudio;
    if(panel?.open){if(await panel.open('',{noticeId:String(r.id||'')})===true)await opened();}
    else{C.openApp('kotak');q(r.type==='letter'?'[data-open-post-office]':'[data-open-gift-studio]')?.click()}
   }else if(['poll','closed'].includes(r.type)){pollOpened=opened;focus=r.id;C.openApp('sidang')}
   else window.toast45('','Kabar tidak tersedia','Tujuannya sudah tidak aktif.');
 }
 function jump(selector){q(selector)?.scrollIntoView({block:'center'})}
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('dismiss45'in d)q('#ban').classList.remove('on');
  if('refresh45'in d)sync(true);
  if('filter45'in d&&tabs55.some(([k])=>k===d.filter45)){mode=d.filter45;paint()}
  if('read45'in d){b.disabled=true;await read(rows.filter(r=>!r.read).map(r=>r.key));b.disabled=false}
  if('notice45'in d||'resume69'in d){
   account();
   const r='resume69'in d?currentResume69():rows.find(x=>x.key===d.notice45);
   if(r)await openNotice69(r);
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
 window.addEventListener?.('message',e=>{
  const target=window.ideaFocus63,frame=q('#spark-frame');
  if(!target||!frame||S.curApp!=='spark'||target.owner!==String(S.user?.id||'')||
    e.origin!==window.location.origin||e.source!==frame.contentWindow||e.data?.type!=='IDEAS_READY63'||
    String(e.data.peer||'').toLowerCase()!==String(target.peer||'').toLowerCase())return;
  window.ideaFocus63=null;target.opened();
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true)});
 setInterval(()=>{if(!document.hidden)sync()},45000);
 sync();
})();
