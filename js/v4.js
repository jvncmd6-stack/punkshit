(()=>{
 const C=window.PunkCore,S=C.S,A=window.PunkArena;
 const groups=[
  ['Pribadi',[['gue','PunkID','Chapter, kartu dan Story'],['kas','Dompet','Saldo dan riwayat'],['kotak','Kotak','Surat dan hadiah'],['museum','Museum','Trace dan Chronicle']]],
  ['Tongkrongan',[['menfess','Menfess','Baca atau titip pesan publik'],['sidang','Sidang warga','Pilih dan cek hasil'],['wanted','Cari teman main','Ajak warga lewat grup'],['meme','Papan warga','Karya dan meme komunitas']]],
  ['Komunitas',[['warga','Warga','Direktori dan relasi'],['spark','Spark','Ide bersama, partner dan jurnal'],['event','Kalender','Agenda dan Afterglow'],['markas','Kabar','Kiriman dan aktivitas']]],
  ['Main dan karya',[['arena','Arena','Solo dan Duo'],['lapak','Lapak','Belanja dan koleksi'],['lapakwarga','Karya Warga','Toko dan komisi'],['rules','Panduan','Aturan dan bantuan']]]
 ];
 function menu(){
  const all=groups.slice();
  all.unshift(['Akses langsung',[['gallery53','Galeri Warga','Lihat, unggah dan apresiasi'],['snow52','Build a Snowman','Rakit, bagikan papan & buka titipan'],['team51','Capit Tandem','Undang partner · Duo online'],['gift51','Hadiah','Katalog, kiriman dan privasi'],['rooms51','Sesi Duo','Quick Duel dan Mind Sync'],['book51','Chronicle','Kabar resmi warga']]]);
  if(['owner','admin','moderator'].includes(S.user?.role))all.push(['Pengurus',[['dalang','Ruang Dalang','Kelola komunitas']]]);
  C.sheet('<section class="menuSheet4"><h2>Semua menu</h2><input data-filter4 type="search" placeholder="Cari aplikasi atau fitur" aria-label="Cari menu">'+all.map(([name,rows])=>'<section><h3>'+name+'</h3><div>'+rows.map(([id,title,sub])=>'<button data-go4="'+id+'"><b>'+title+'</b><small>'+sub+'</small></button>').join('')+'</div></section>').join('')+'<p hidden data-no4>Menu tidak ditemukan.</p></section>');
 }
 document.addEventListener('input',e=>{
  const input=e.target;
  if(!input.matches('[data-filter4],[data-guide4]'))return;
  const root=input.parentElement,q=input.value.trim().toLowerCase();
  let n=0;
  root.querySelectorAll('[data-go4],details').forEach(el=>{
   el.hidden=!el.textContent.toLowerCase().includes(q);
   if(!el.hidden)n++;
  });
  root.querySelectorAll('section').forEach(el=>el.hidden=!el.querySelector('button:not([hidden])'));
  root.querySelectorAll('.chapter46').forEach(group=>group.hidden=!group.querySelector('details:not([hidden])'));
  root.querySelector('[data-no4]').hidden=n>0;
 });
 function quiz(){
  const id=S.user?.id,p=A.panel('Punk Quiz','<div class="quiz48"></div><p role="status"></p>'),root=p.querySelector('.quiz48');
  const labels={mix:'Campuran',rp:'RP & Markas',stage:'Backstage'};
  const esc=v=>C.esc(String(v));
  function button(label,fn){
   const b=document.createElement('button');b.textContent=label;b.onclick=fn;root.append(b);
  }
  function home(d){
   root.innerHTML='<div class="scene48 arcade48"><small>30 SOAL · 3 MODE</small><strong>Pilih set lu</strong></div>';
   for(const [k,label] of Object.entries(labels)){
    const r=d.records[k];
    button(label+'  ·  '+(r?'Rekor '+r.best+'/10 · '+r.games+' sesi':'Belum dimainkan'),()=>send({op:'start',mode:k}));
   }
   p.note('10 soal per sesi. Jawaban dan rekor tersimpan di akun lu. Tanpa PSC atau XP.');
  }
  function draw(d){
   if(id!==S.user?.id||!p.live())return;
   if(!d.run){
    if(d.n!==10)return home(d);
    const title=labels[d.mode]+' · '+d.score+'/10';
    root.innerHTML='<div class="scene48 arcade48"><small>HASIL TERAKHIR</small><strong>'+title+'</strong></div>';
    p.note('Rekor '+d.records[d.mode].best+'/10 · '+d.records[d.mode].games+' sesi selesai');
    button('Pilih mode lagi',()=>home(d));
    if(window.writeStory36)button('Buat Story',()=>window.writeStory36('Punk Quiz · '+title));
    return;
   }
   root.innerHTML='<small>'+labels[d.mode]+' · Soal '+(d.n+1)+'/10</small><progress max="10" value="'+d.n+'"></progress><h3>'+esc(d.question)+'</h3>';
   p.note(d.score+' benar · Bisa ditutup dan dilanjutkan');
   d.options.forEach((v,i)=>button(v,()=>send({op:'answer',run:d.run,n:d.n,choice:i})));
  }
  async function send(body){
   if(!p.live()||S.user?.id!==id)return;
   root.innerHTML='<p class="load47">Menyinkronkan sesi…</p>';p.note('');
   try{
    const {data:d}=await window.PunkAPI.post('/api/arena48/quiz',body);
    if(!p.live()||S.user?.id!==id)return;
    if(!d.feedback)return draw(d);
    root.innerHTML='<small>'+(d.feedback.right?'TEPAT':'JAWABAN BENAR')+'</small><h3>'+esc(d.feedback.answer)+'</h3><p>'+esc(d.feedback.why)+'</p>';
    p.note(d.score+' benar dari '+d.n+' soal');
    button(d.run?'Soal berikutnya':'Lihat hasil',()=>draw(d));
   }catch{
    if(!p.live()||S.user?.id!==id)return;
    root.textContent='Sesi belum sinkron. Cek jawaban terakhir di server.';
    button('Muat ulang sesi',()=>send({op:'state'}));
   }
  }
  send({op:'state'});
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-menu4'))menu();
  if(b.dataset.go4){
    C.shut();
    if(S.curApp==='spark'&&b.dataset.go4!=='spark'){
     document.querySelector('#av .bk').click();
    }
    const route=b.dataset.go4;
    if(route==='gallery53')return window.gallery53();
    if(route==='team51')return window.tandem51();
    if(route==='gift51')return window.PunkGiftStudio.open();
    if(route==='rooms51'||route==='book51'||route==='snow52'){
     const link=document.createElement('button');
     link.setAttribute(route==='rooms51'?'data-rooms36':'data-w41',route==='snow52'?'snow':'book');
     link.hidden=true;document.body.append(link);link.click();link.remove();return
    }
    if(S.curApp!==b.dataset.go4)C.openApp(b.dataset.go4);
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
