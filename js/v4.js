(()=>{
 const C=window.PunkCore,S=C.S,A=window.PunkArena;
 const groups=[
  ['Pribadi',[['gue','PunkID','Chapter, kartu dan Story'],['kas','Dompet','Saldo dan riwayat'],['kotak','Kotak','Surat dan hadiah'],['museum','Museum','Trace dan Chronicle']]],
  ['Tongkrongan',[['menfess','Menfess','Baca atau titip pesan publik'],['sidang','Sidang warga','Pilih dan cek hasil'],['wanted','Cari teman main','Ajak warga lewat grup'],['meme','Papan warga','Karya dan meme komunitas']]],
  ['Komunitas',[['warga','Warga','Direktori dan relasi'],['spark','Spark','Primary, partner dan jurnal'],['event','Kalender','Agenda dan Afterglow'],['markas','Kabar','Kiriman dan aktivitas']]],
  ['Main dan karya',[['arena','Arena','Solo dan Duo'],['lapak','Lapak','Belanja dan koleksi'],['lapakwarga','Karya Warga','Toko dan komisi'],['rules','Panduan','Aturan dan bantuan']]]
 ];
 function menu(){
  const all=groups.slice();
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
 const bank=[
  ['Apa arti IC dalam RP?','In Character','In Community','Identity Check','IC berarti berbicara atau bertindak sebagai karakter.'],
  ['Kapan boleh membagikan foto OOC teman?','Setelah izin spesifik','Setelah kenal lama','Kalau grup privat','Izin harus sesuai tujuan dan audiens.'],
  ['Apa fungsi soundcheck?','Menguji suara sebelum tampil','Memilih nama band','Mencetak tiket','Pemain dan kru memeriksa suara instrumen dan mikrofon.'],
  ['Format mana yang mendukung latar transparan?','PNG','JPEG','MP3','PNG mendukung kanal alfa untuk transparansi.'],
  ['Berapa senar bas elektrik standar?','Empat','Dua','Delapan','Setelan umum bas empat senar adalah E, A, D, G.'],
  ['Apa itu zine?','Publikasi kecil mandiri','Efek gitar','Ruang konser','Zine sering memuat tulisan, foto, atau kolase yang diterbitkan mandiri.'],
  ['Apa arti DIY?','Do It Yourself','Dance In Youth','Drive It Yesterday','DIY berarti membuat atau mengerjakan sesuatu secara mandiri.'],
  ['Di mana surat dan hadiah yang disimpan bisa dilihat?','Trace','Galeri karya','Lapak','Trace memuat arsip pribadi.'],
  ['Berapa lama Story aktif?','24 jam','7 hari','12 jam','Setelah 24 jam hanya salinan arsip pilihan penulis yang tersisa.'],
  ['Apa arti BPM dalam musik?','Ketukan per menit','Jumlah anggota band','Durasi album','Beats per minute adalah ukuran tempo.']
 ];
 function shuffle(a){
  for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
 }
 function quiz(){
  const p=A.panel('Punk Quiz','<div class="rooms36"></div><p role="status"></p>');
  const rows=shuffle(bank.slice()),area=p.querySelector('div');let n=0,score=0;
  function next(){
   if(n===rows.length){p.shareable=true;A.end(p,score+' dari 10 benar · Punk Quiz',quiz);return}
   p.note('Skor sesi · Tanpa PSC');
   const q=rows[n++];
   area.innerHTML='<small>Soal '+n+' / 10 · Benar '+score+'</small><h2>'+q[0]+'</h2>';
   for(const j of shuffle([1,2,3])){
    const b=document.createElement('button');b.textContent=q[j];
    b.onclick=()=>{
     if(j===1)score++;
     area.innerHTML='<b>'+(j===1?'Tepat!':'Jawaban benar · '+q[1])+'</b><p>'+q[4]+'</p><button class="a35go">'+(n===10?'Lihat hasil':'Soal berikutnya')+'</button>';
     area.querySelector('button').onclick=next;
    };
    area.append(b);
   }
  }next();
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-menu4'))menu();
  if(b.dataset.go4){
    C.shut();
    if(S.curApp==='spark'&&b.dataset.go4!=='spark'){
     document.querySelector('#av .bk').click();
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
