(() => {
  const A=window.PunkArena,C=window.PunkCore,esc=C.esc;
  const paths=[
    'M3 6h18v12H3zM6 9h3v3H6zM15 9h3v3h-3zM9 15h6',
    'M13 2 5 13h6l-1 9 9-13h-7Z',
    'M12 2 3 10l9 12 9-12Z M3 10h18M9 10l3 12 3-12',
    'M5 9a7 7 0 1 1 14 0v7l-3-2-4 3-4-3-3 2Z M9 8v2m6-2v2',
    'M12 21 3 12C-1 5 7 1 12 7c5-6 13-2 9 5Z',
    'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z'
  ];
  A.colors=['#79f5de','#ffda77','#92c3ff','#ddafff','#ff98b2','#ffb180'];
  A.icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="'+A.colors[i]+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>';
  A.fish='<g stroke="#102e47" stroke-width="3" stroke-linejoin="round"><path fill="#ff9955" d="M32 40 3 18l6 24-5 21 28-15M42 30 54 6l28 18M53 53l20 22 8-26"/><path fill="#ffcb76" d="M22 43Q61-8 113 36l-11 6 9 5Q66 83 22 43Z"/><path fill="#fff3cb" d="M30 46q45 11 72 0Q70 77 30 46Z"/><path fill="#fc7458" d="M70 21Q51 36 67 55L50 49Q43 35 53 24M75 42 51 36l10 15Z"/><circle cx="89" cy="32" r="7" fill="#112944"/><circle cx="91" cy="30" r="2" fill="white" stroke="none"/></g>';
  A.lake='<svg class="a35lake" aria-hidden="true" viewBox="0 0 340 180" preserveAspectRatio="xMidYMid slice"><circle cx="249" cy="61" r="43" fill="#ffe3ab"/><path fill="#44728a" d="M0 70 63 31l80 49 56-32 47 34 55-46 39 17v64H0Z"/><path fill="#183c57" d="M0 42 120 89 212 70 259 92 340 55v65H0Z"/><path fill="#1a6b80" d="M0 96h340v84H0Z"/><path fill="#12516a" d="M0 114q85-13 170 0t170 0v80H0Z"/><path stroke="#ffdf9d" opacity=".78" stroke-width="3" d="M205 100h80m-69 6h52m-32 7h44m-63 8h41m-13 9h22"/><path stroke="#7ad5d9" stroke-width="2" d="M5 105h61m33 17h33m27-19h22m102 41h42M10 152h69m71-12h33"/><g fill="#f8fbff"><circle cx="28" cy="21" r="1.5"/><circle cx="145" cy="37" r="2"/><circle cx="308" cy="12" r="1.5"/></g></svg>';
  const fishArt=A.lake+'<svg class="a35jump" viewBox="0 0 120 80">'+A.fish+'</svg>';
  const hand=[3,1,4].map((i,n)=>'<i style="--r:'+((n-1)*22)+'deg">'+A.icon(i)+'</i>').join('');
  A.arm='<svg viewBox="0 0 80 68"><path d="M40 0v21M32 22 13 41l11 19m24-38 19 19-11 19" stroke="#e4ecff" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="22" y="11" width="36" height="21" rx="8" fill="#ff918d"/><circle cx="40" cy="22" r="6" fill="#512d56"/></svg>';
  A.renderArena=()=>{
    const s=A.state;
    if(!s.loaded&&!s.loading&&!s.failed) A.loadArenaState(true).then(()=>{
      if(!s.loaded){s.failed=true;if(C.S.curApp==='arena')C.refresh()}
    });
    const bag=(s.collections||[]).filter(i=>!i.is_sold);
    const left=Math.max(0,s.dailyPscCap-s.dailyPscEarned);
    const card=(type,art,title,detail,attr)=>'<button class="a35tile '+type+'" '+attr+'><div aria-hidden="true">'+art+'</div><b>'+title+'</b><small>'+detail+'</small></button>';
    const goods=bag.map(i=>{
      const price=Number(i.sell_price),sell=i.category==='fish'&&price>0&&Number.isSafeInteger(Number(i.id));
      return '<div class="a35row"><span><b>'+esc(i.name)+'</b><small>'+esc(i.rarity||'Koleksi')+(i.weight?' · '+esc(String(i.weight))+' kg':'')+'</small></span>'+
        (sell?price<=left?'<button data-act="ar-sell-item" data-id="'+esc(String(i.id))+'">Jual · '+price+' PSC</button>':'<small>Kuota kurang</small>':'')+'</div>';
    }).join('');
    const tab=s.section4||'solo';
    const panel=k=>'<section class="pane4" data-arena-panel="'+k+'" '+(k===tab?'':'hidden')+'>';
    return '<section class="a35"><div class="scene48 arcade48"><small>PUNKSHIT · ARCADE</small><strong>Night Shift</strong><span>5 Solo · 3 Duo online</span></div><div class="a35meta"><b>'+(s.loaded?'Level '+Number(s.profile.level||1)+' · '+Number(s.profile.xp||0)+' XP':'Arena')+'</b><small>'+(s.loaded?'Sisa kuota '+left+' PSC':'')+'</small></div>'+
      '<nav class="filters4">'+[['solo','Solo'],['duo','Duo'],['bag','Koleksi · '+bag.length]].map(([k,v])=>'<button data-arena4="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('')+'</nav>'+
      panel('solo')+'<div class="a35tiles">'+
      card('crane hero36',A.arm+'<span>'+[0,1,2,3].map(A.yardArt).join('')+'</span>','Junkyard Claw · Capit','6 percobaan · Skor sesi · Tanpa PSC','data-vcap')+
      card('lake pond36',fishArt,'Mancing Galatama',s.loaded?Number(s.fishQuota.left)+' lemparan tersisa':'3 lokasi','data-act="ar-open" data-game="fish"')+
      card('deck',hand,'Memory Rush','6 pasang · Hadiah PSC','data-act="mem-tier"')+'</div>'+
      '<button type="button" class="practiceEntry57" data-mem-practice57>Latihan Memory <small>Tanpa hadiah atau kuota</small></button>'+
      '<div class="duo36"><button data-reaction>'+A.icon(1)+'Reaction Rush<small>5 percobaan · Median & terbaik</small></button><button data-quiz4>'+A.icon(5)+'Punk Quiz<small>3 tema · Rekor pribadi</small></button></div></section>'+
      panel('duo')+'<button class="cover51" data-tandem51><small>DUO ONLINE　/　6 RONDE</small><strong>Capit Tandem　›</strong>Undang atau lanjutkan sesi. Dua layar, satu target. Tukar peran tiap ronde.</button><div class="a35meta"><b>Jawab sendiri, buka bareng</b><small>2 akun · 5 ronde</small></div><div class="duo36"><button data-mode36="duel">'+A.icon(1)+'Quick Duel<small>Adu hitung</small></button><button data-mode36="sync">'+A.icon(4)+'Mind Sync<small>5 dari 20 situasi</small></button></div>'+
      '<button data-rooms36>Sesi Quick Duel &amp; Mind Sync</button><p>Ajakan berlaku 30 menit. Jawaban dibuka setelah keduanya mengirim.</p></section>'+
      panel('bag')+'<button data-w41="bag">Koleksi permanen ›</button><div class="a35bag">'+
      (s.loaded?'<small>Sisa kuota penjualan dan hadiah hari ini · '+left+' PSC</small>'+(goods||'<p>Hasil pancingan lu bakal muncul di sini.</p>'):'Memuat koleksi…')+'</div></section>'+
      '<details class="rules4 guide48"><summary>Cara main · Skor, XP, dan PSC</summary><p><b>Capit</b> · Arahkan capit ke barang incaran. Solo punya enam giliran. Benda masuk memberi 100 poin, akurasi hingga 50 dan target tepat 100 lagi. Keberhasilan beruntun memberi bonus 25, 50, lalu 75 poin per benda. Gagal memutus kombo. Tahan Kendali stabil atau Shift untuk memperlambat laju dan ayunan. Latihan dua sumbu memakai satu perangkat. Untuk bermain bersama teman, pilih Duo → Capit Tandem.</p><p><b>Mancing</b> · Pilih lokasi. Tahan atau lepas tombol agar penanda mengikuti zona ikan. Lokasi punya pola sendiri. Coba latihan dulu, lalu jual hasil pertandingan di Koleksi.</p><p><b>Memory</b> · Buka dua kartu. Ingat letak gambar yang belum cocok sampai enam pasang terkumpul. Mode latihan boleh lihat papan lagi, tanpa kirim skor.</p><p><b>Refleks</b> · Tunggu tanda Ketuk! dalam lima percobaan. Terlalu dini atau terlalu lambat hanya memakai satu percobaan; hasil akhir menilai waktu yang sah.</p><p><b>Kuis</b> · Pilih RP & Markas, Backstage atau Campuran. Satu jawaban benar bernilai satu. Selesaikan sepuluh soal untuk mencatat rekor.</p><p><b>Duo online</b> · Quick Duel menguji hitungan. Di Mind Sync, coba pilih jawaban sama dengan teman. Buka Sesi Quick Duel &amp; Mind Sync untuk melanjutkan.</p><p>Punk Quiz menyimpan progres dan rekor per tema. Skor Capit, refleks, dan Duo berlaku per sesi. Keempatnya tidak memberi PSC. XP menaikkan level Arena.</p><p>Memory Rush memberi 4 PSC untuk skor minimal 100, atau 1 PSC di bawahnya. Ikan masuk ke koleksi dan baru menghasilkan PSC saat dijual. Keduanya mengikuti kuota harian.</p></details>'+
      (s.failed?'<button data-vretry>Koneksi gagal · Coba lagi</button>':'')+'</section>';
  };

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-vretry]')){A.state.failed=false;A.state.loaded=false;C.refresh()}
  });
  let current;
  A.panel=(title,html)=>{
    A.clearGameLoops();
    C.sheet('<section class="a35 a35play"><h2>'+title+'</h2>'+html+'</section>');
    const sh=document.getElementById('sh'),p=sh.querySelector('.a35play'),owner=String(C.S.user?.id||'');
    sh.scrollTop=0;
    current=p;
    p.live=()=>current===p&&p.isConnected&&sh.classList.contains('open')&&owner===String(C.S.user?.id||'');
    p.wait=(fn,ms)=>A.regTimeout(()=>{if(p.live())fn()},ms);
    p.note=t=>{p.querySelector('[role=status]').textContent=t};
    return p;
  };
  A.end=(p,text,again,icon=5)=>{
    if(!p.live())return;
    p.innerHTML='<div class="a35end">'+A.icon(icon)+'<h2></h2><button class="a35go">Main lagi</button><button data-act="shut">Kembali ke Arena</button></div>';
    p.querySelector('h2').textContent=text;
    p.querySelector('.a35go').onclick=again;
    if(window.writeStory36&&p.shareable){
      const share=document.createElement('button');
      share.textContent='Buat Story dari hasil ini';
      share.onclick=()=>window.writeStory36(text);
      p.querySelector('.a35end').append(share);
    }
  };
  A.finish=async(p,sessionId,result,again)=>{
    if(!p.live()||p.sent)return;
    p.sent=true;
    p.note('Menyimpan hasil…');
    try{
      const r=await window.PunkAPI.post('/api/arena/session/finish',{sessionId,result});
      if(!p.live())return;
      if(r.user&&String(r.user.id||C.S.user?.id||'')===String(C.S.user?.id||''))C.S.user=r.user;
      const label=result.moves?result.moves+' langkah · '+result.score+' poin':result.caught?'Ikan tertangkap':'Ikan lepas';
      p.shareable=true;
      A.end(p,r.resultText||label,again,result.moves?2:result.caught?5:3);
      if(p.live()&&r.resultText){
        const stat=document.createElement('small');
        stat.className='playResult55';
        stat.textContent=result.moves?'Skor sesi '+result.score+' · 6 pasang · '+result.moves+' langkah':result.caught?'Tangkapan masuk ke Koleksi Arena; PSC baru bertambah kalau ikannya dijual.':'Coba lepas lebih awal saat penanda mendekati batas atas zona.';
        p.querySelector('h2').after(stat);
        if(Number.isFinite(r.xpEarned)&&Number.isFinite(r.pscEarned)){
          const reward=document.createElement('small');
          reward.className='playResult55';reward.textContent='Hadiah tercatat: '+r.xpEarned+' XP · '+r.pscEarned+' PSC';
          p.querySelector('.a35end').append(reward);
        }
      }
    }catch(err){
      if(!p.live())return;
      A.end(p,'Hasil belum terkonfirmasi. Jangan ulangi klaim. '+err.message,again);
      const check=document.createElement('button');
      check.textContent='Cek Dompet atau Koleksi';
      check.onclick=()=>{if(p.live()){C.shut?.();if(result.moves)C.openApp('kas');else {A.state.section4='bag';C.openApp('arena')}}};
      p.querySelector('.a35end').append(check);
    }
    if(p.live())A.loadArenaState(true);
  };
})();
