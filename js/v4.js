(()=>{
 const C=window.PunkCore,S=C.S,A=window.PunkArena;
 const groups=[
  ['Pribadi',[
   ['gue','PunkID','Identitas IC, Chapter dan pajangan','profil foto telegram avatar edit setting pengaturan'],
   ['story55','Buat Story','Bagikan foto, video atau teks','status caption upload'],
   ['archive55','Arsip Story','Buka Story yang lu simpan untuk diri sendiri','arsip privat status foto'],
   ['kotak','Kotak','Baca dan balas surat pribadi','inbox pesan masuk pesan privat'],
   ['gift51','Hadiah','Pilih kado, bungkus dan penerima','kado gift kiriman parcel'],
   ['rahasia','Pesan Anonim','Pesan tersegel ke satu warga yang bersedia menerima','rahasia privat dm penerimaan izin kotak pribadi terkirim moderasi'],
   ['birth55','Privasi ulang tahun','Atur tanggal RP dan izin tampil di Kalender','ultah birthday setting pengaturan privasi'],
   ['postPriv55','Privasi surat','Atur siapa yang bisa mengirim surat','setting pengaturan izin terima surat'],
   ['giftPriv55','Privasi hadiah','Atur izin menerima kado','setting pengaturan izin terima gift'],
   ['kas','Dompet','Cek saldo PSC dan riwayat transaksi','dompet saldo wallet receipt bukti'],
   ['trace55','Trace','Simpan dan lihat kenangan pribadi','arsip privat museum memo'],
   ['kapsul','Kapsul Waktu','Tulis untuk diri sendiri di masa depan','arsip privat time capsule']
  ]],
  ['Warga dan agenda',[
   ['warga','Warga','Cari profil atau sapa seseorang','direktori teman signal kontak'],
   ['spark','Spark','Pilih partner, tulis ide atau buka jurnal','relasi partner ide album'],
   ['event','Kalender','Pilih tanggal, cek ulang tahun dan agenda','birthday ultah tanggal libur'],
   ['event55','Event Center','Buka detail acara atau cek RSVP','agenda daftar hadir acara pendaftaran'],
   ['markas','Kabar','Lihat kiriman dan aktivitas yang butuh respons','notifikasi notif update'],
   ['snow52','Build a Snowman','Rakit, hias, buka Bengkel, dan lihat titipan','afterglow natal salju event aksesori pola workshop']
  ]],
  ['Tongkrongan',[
   ['tongkrongan','Tongkrongan','Buka ruang aktivitas komunitas','hub komunitas icebreaker obrolan'],
   ['menfess','Menfess','Kirim kiriman publik untuk komunitas lewat moderasi','anonim moderasi publik group komunitas'],
   ['sidang','Sidang Warga','Voting komunitas dan hasil keputusan','vote jajak pendapat polling'],
   ['wanted','Cari Teman Main','Pasang ajakan terbuka ke grup','mabar ajak partner voice'],
   ['meme','Papan Warga','Siapkan kiriman untuk grup dan channel Telegram','meme kirim publikasi'],
   ['gallery53','Galeri Warga','Unggah dan lihat momen di dalam Mini App','papan foto media apresiasi laporan'],
   ['book51','Chronicle','Baca edisi resmi, liputan dan arsip warga','chroco buku majalah redaksi arsip berita edisi utama'],
   ['museum','Museum','Temukan rak baca dan arsip pribadi','trace chronicle kapsul']
  ]],
  ['Main, koleksi dan karya',[
   ['arena','Arena','Pilih permainan solo atau Duo','game main mabar memory fishing reaksi'],
   ['quiz55','Punk Quiz','Buka kuis dan lanjutkan sesi','quiz tes pertanyaan trivia'],
   ['team51','Capit Tandem','Undang partner untuk main online','mabar claw duo capit'],
   ['rooms51','Sesi Duo','Undangan Quick Duel dan Mind Sync','mabar hasil ajakan sesi'],
   ['lapak','Lapak Rongsok','Buka katalog benda dan Koleksiku','belanja inventaris persediaan'],
   ['lapakwarga','Karya Warga','Cari karya atau ajukan kebutuhan','komisi kreator portofolio butuh karya'],
   ['rules','Panduan','Pahami fitur dan aturan di satu tempat','bantuan panduan privasi cara pakai']
  ]]
 ];
 const staff=()=>['owner','admin','moderator'].includes(S.user?.role);
 const normalize=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim();
 const searchable=(label,alias,query)=>{
  const text=normalize(label+' '+alias);
  return normalize(query).split(/\s+/).filter(Boolean).every(word=>text.includes(word));
 };
 const index=()=>staff()?[...groups,['Khusus pengurus',[['dalang','Ruang Dalang','Tinjau laporan, publikasi dan akses staf','admin moderator moderasi review staf']]]]:groups;
 function filter(input){
  const root=input.parentElement,q=input.value;let n=0;
  root.querySelectorAll('[data-go4],details').forEach(el=>{
   const guide=el.querySelector?.('[data-id]')?.dataset.id;
   const aliases=el.dataset.tags55||index().flatMap(([,list])=>list).find(([id])=>guide&&id===guide)?.[3]||'';
   el.hidden=!searchable(el.textContent,aliases,q);
   if(!el.hidden)n++;
  });
  root.querySelectorAll('.menuGroup55').forEach(el=>el.hidden=!el.querySelector('button:not([hidden])'));
  root.querySelectorAll('.chapter46').forEach(group=>group.hidden=!group.querySelector('details:not([hidden])'));
  const empty=root.querySelector('[data-no4]');if(empty)empty.hidden=n>0;
  const count=root.querySelector('[data-count55]');if(count)count.textContent=n+' tujuan ditemukan';
  return n;
 }
 function menu(query=''){
  const all=index();
  C.sheet('<section class="menuSheet4 menu55"><header><small>DIREKTORI MARKAS</small><h2>Semua Menu</h2><p>Satu pintu buat semua fitur yang bisa lu akses.</p></header><input data-filter4 type="search" placeholder="Cari ultah, vote, mabar, kado…" aria-label="Cari fitur di Semua Menu"><p data-count55 role="status"></p>'+all.map(([name,rows])=>'<section class="menuGroup55"><h3>'+name+'</h3><div>'+rows.map(([id,title,sub,tags])=>'<button data-go4="'+id+'" data-tags55="'+tags+'"><b>'+title+'</b><small>'+sub+'</small></button>').join('')+'</div></section>').join('')+'<p hidden data-no4>Coba nama fitur atau kata seperti arsip, vote dan ultah.</p></section>');
  const input=document.querySelector('.menu55 [data-filter4]');
  if(input){input.value=query;filter(input)}
 }
 window.punkMenu55=menu;
 document.addEventListener('input',e=>{
  const input=e.target;
  if(input.matches('[data-filter4],[data-guide4]'))filter(input);
 });
 document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing||!e.target.matches?.('[data-filter4]'))return;
  const results=e.target.parentElement.querySelectorAll('[data-go4]:not([hidden])');
  if(results.length===1){e.preventDefault();results[0].click()}
 });
 function quiz(){
  const id=S.user?.id,p=A.panel('Punk Quiz','<div class="quiz48 quiz57"></div><p role="status"></p>'),root=p.querySelector('.quiz48');
  const labels={mix:'Campuran',rp:'RP & Markas',stage:'Backstage'};
  const esc=v=>C.esc(String(v));
  const live=()=>id===S.user?.id&&p.live();
  let sending=false;
  function button(label,fn,className=''){
   const b=document.createElement('button');b.type='button';b.textContent=label;b.className=className;
   b.onclick=()=>{if(live()&&!sending)return fn()};root.append(b);
   return b;
  }
  function review(d){
   const rows=Array.isArray(d.review)?d.review:[];
   if(!rows.length)return '';
   return '<details class="quizReview57"><summary>Bedah '+rows.length+' jawaban</summary>'+rows.map(r=>
    '<article data-right57="'+(r.right?'yes':'no')+'"><small>'+Number(r.n)+'. '+(r.right?'Tepat':'Perlu diingat')+'</small><h4>'+esc(r.question)+'</h4><p>Lu pilih: '+esc(r.choice)+'</p>'+
    (!r.right?'<p>Yang tepat: '+esc(r.answer)+'</p>':'')+'<p>'+esc(r.why)+'</p></article>').join('')+'</details>';
  }
  function home(d){
   root.innerHTML='<div class="scene48 arcade48"><small>PUNK QUIZ · 3 MODE</small><strong>Pilih ronde lu</strong><p>10 soal diacak tiap sesi. Nggak ada timer; keluar lalu lanjut kapan aja.</p></div>';
   for(const [k,label] of Object.entries(labels)){
    const r=d.records[k];
    button(label+'  ·  '+(r?'Rekor '+r.best+'/10 · '+r.games+' sesi':'Belum dimainkan'),()=>send({op:'start',mode:k}),'quizMode57');
   }
   p.note('Campuran: RP + belakang panggung. RP & Markas: istilah dan etika. Backstage: musik dan karya. Tanpa PSC atau XP.');
  }
  function draw(d){
   if(!live())return;
   if(!d.run){
    if(d.n!==10)return home(d);
    const title=labels[d.mode]+' · '+d.score+'/10';
    const note=d.score===10?'Sapu bersih.':d.score>=7?'Ronde bagus. Cek yang meleset untuk ronde berikutnya.':'Baca pembahasannya, lalu coba set lagi.';
    root.innerHTML='<div class="scene48 arcade48"><small>HASIL TERAKHIR</small><strong>'+title+'</strong><p>'+note+'</p></div>'+review(d);
    p.note('Rekor '+d.records[d.mode].best+'/10 · '+d.records[d.mode].games+' sesi selesai');
    button('Main mode ini lagi',()=>send({op:'start',mode:d.mode}),'quizPrimary57');
    button('Pilih mode lagi',()=>home(d));
    if(window.writeStory36)button('Buat Story',()=>window.writeStory36('Punk Quiz · '+title));
    return;
   }
   root.innerHTML='<div class="quizHead57"><small>'+labels[d.mode]+' · Soal '+(d.n+1)+'/10</small><progress max="10" value="'+d.n+'" aria-label="Soal selesai"></progress><h3 tabindex="-1">'+esc(d.question)+'</h3></div>';
   root.querySelector?.('h3')?.focus?.({preventScroll:true});
   p.note(d.score+' benar · Bisa ditutup dan dilanjutkan');
   d.options.forEach((v,i)=>button(String.fromCharCode(65+i)+'. '+v,()=>send({op:'answer',run:d.run,n:d.n,choice:i}),'quizOption57'));
  }
  async function send(body){
   if(!live()||sending)return;
   sending=true;
   root.innerHTML='<p class="load47">Menyinkronkan sesi…</p>';p.note('');
   try{
    const {data:d}=await window.PunkAPI.post('/api/arena48/quiz',body);
    if(!live())return;
    if(!d)throw Error('Sesi belum sinkron.');
    if(!d.feedback)return draw(d);
    root.innerHTML='<article class="quizFeedback57" data-right57="'+(d.feedback.right?'yes':'no')+'"><small>'+(d.feedback.right?'TEPAT':'JAWABAN YANG TEPAT')+'</small>'+
     (d.feedback.question?'<p>'+esc(d.feedback.question)+'</p>':'')+'<h3 tabindex="-1">'+esc(d.feedback.answer)+'</h3>'+
     (!d.feedback.right&&d.feedback.choice?'<p>Lu pilih: '+esc(d.feedback.choice)+'</p>':'')+'<p>'+esc(d.feedback.why)+'</p></article>';
    root.querySelector?.('h3')?.focus?.({preventScroll:true});
    p.note(d.score+' benar dari '+d.n+' soal');
    button(d.run?'Soal berikutnya':'Lihat hasil dan pembahasan',()=>draw(d),'quizPrimary57');
   }catch{
    if(!live())return;
    root.textContent='Sesi belum sinkron. Cek jawaban terakhir di server.';
    button('Muat ulang sesi',()=>send({op:'state'}));
   }finally{sending=false}
  }
  send({op:'state'});
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-menu4'))menu();
  if(b.dataset.go4){
    const route=b.dataset.go4;
    if(!index().some(([,rows])=>rows.some(([id])=>id===route)))return;
    C.shut();
    if(S.curApp==='spark'&&route!=='spark')document.querySelector('#av .bk')?.click();
    if(route==='gallery53')return window.gallery53?.();
    if(route==='team51')return window.tandem51?.();
    if(route==='postPriv55')return window.PunkPostOffice?.open('',{tab:'privacy'});
    if(route==='giftPriv55')return window.PunkGiftStudio?.open('',{tab:'privacy'});
    if(route==='quiz55')return quiz();
    if(route==='birth55'){
     if(S.curApp!=='event')C.openApp('event');
     const settings=document.querySelector('[data-act="kl-bday-sheet"]');
     settings?.scrollIntoView?.({block:'center'});settings?.focus?.({preventScroll:true});return;
    }
    if(route==='gift51')return window.PunkGiftStudio?.open();
    const actions={rooms51:['data-rooms36',''],book51:['data-w41','book'],snow52:['data-w41','snow'],archive55:['data-archive36',''],story55:['data-new36',''],trace55:['data-open-memory-box',''],event55:['data-open-event-center','']};
    if(actions[route]){
     const link=document.createElement('button'),[attr,value]=actions[route];
     link.type='button';link.setAttribute(attr,value);link.hidden=true;
     document.body.append(link);link.click();link.remove();return;
    }
    if(S.curApp!==route)C.openApp(route);
  }
  if(b.hasAttribute('data-quiz4'))quiz();
  if(b.closest('[data-fin4]')){
   const rows=document.querySelectorAll('[data-flow]');
   b.parentElement.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
   rows.forEach(row=>row.hidden=b.dataset.kind!=='all'&&b.dataset.kind!==row.dataset.flow);
   document.querySelector('[data-finempty]').hidden=!rows.length||[...rows].some(row=>!row.hidden);
  }
  if(b.dataset.arena4){
   const root=b.closest('.a35');
   root.querySelectorAll('[data-arena4]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
   root.querySelectorAll('[data-arena-panel]').forEach(el=>el.hidden=el.dataset.arenaPanel!==b.dataset.arena4);
   A.state.section4=b.dataset.arena4;
  }
 });
})();
