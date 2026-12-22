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
  // Lobby art represents a game; end screens retain the existing result glyph.
  const art65=[
    ['mancing','<path d="M25 3q-9 2-10 11" fill="none" stroke="#e9cda5" stroke-width="1.7"/><path d="M3 22q4-3 8 0t8 0 8-1M8 28q4-2 8 0t8 0" fill="none" stroke="#76b4c5" stroke-width="1.8" stroke-linecap="round"/><path d="M15 10c-4 3-6 7-5 10 1 4 10 4 11 0 1-3-2-7-6-10Z" fill="#f2d094"/><path d="M10 17h11c2 8-13 8-11 0Z" fill="#de876f"/><path d="M15 10V7" stroke="#ef936d" stroke-width="2"/>'],
    ['reaction','<path d="M4 20h24v5c0 5-24 5-24 0Z" fill="#527480"/><ellipse cx="16" cy="20" rx="12" ry="5" fill="#96c4ac"/><path d="M8 16h16v4c0 4-16 4-16 0Z" fill="#b66b64"/><ellipse cx="16" cy="16" rx="8" ry="4" fill="#f0a47c"/><path d="M16 3v4M7 7l3 3m15-3-3 3" fill="none" stroke="#f5d297" stroke-width="1.8" stroke-linecap="round"/>'],
    ['memory','<g transform="rotate(-13 11 15)"><rect x="3" y="4" width="16" height="23" rx="3" fill="#8074a1"/><path d="m11 9 4 6-4 6-4-6Z" fill="#e1b5c6"/></g><g transform="rotate(13 21 18)"><rect x="13" y="6" width="16" height="23" rx="3" fill="#e4bbcf"/><path d="m21 11 4 6-4 6-4-6Z" fill="#856c9e"/></g>'],
    ['capit','<rect x="3" y="2.5" width="26" height="3" rx="1.5" fill="#6d8ca3"/><path d="M16 5v6m-3 3-6 5 3 5m9-10 6 5-3 5" fill="none" stroke="#b2d6d6" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><rect x="11" y="9" width="10" height="6.5" rx="2.3" fill="#b2d6d6"/><circle cx="16" cy="12.5" r="1.3" fill="#624b67"/><path d="m11 24 5-3 5 3v4l-5 3-5-3Z" fill="#be7387"/><path d="m11 24 5-3 5 3-5 3Z" fill="#e6b7a8"/>'],
    ['duo','<g transform="rotate(-12 10 14)"><rect x="3" y="4" width="14" height="20" rx="3" fill="#86aeb2"/><rect x="5" y="7" width="10" height="7" rx="1.4" fill="#3c5568"/><path d="M8 17v4m-2-2h4" stroke="#e6e9dc" stroke-width="1.2"/><circle cx="13" cy="19" r="1" fill="#e8e3d9"/></g><g transform="rotate(12 22 20)"><rect x="15" y="10" width="14" height="20" rx="3" fill="#c991ab"/><rect x="17" y="13" width="10" height="7" rx="1.4" fill="#655275"/><path d="M20 23v4m-2-2h4" stroke="#f3dbde" stroke-width="1.2"/><circle cx="25" cy="25" r="1" fill="#f3dbde"/></g>'],
    ['quiz','<rect x="6" y="5" width="20" height="24" rx="3" fill="#b57968"/><rect x="8" y="7" width="16" height="19" rx="1.8" fill="#edcda6"/><rect x="11" y="3" width="10" height="5" rx="1.7" fill="#d9a483"/><path d="M13 14a3 3 0 1 1 4.2 2.5c-.8.5-1.2 1-1.2 1.8" fill="none" stroke="#805460" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="22" r="1.2" fill="#805460"/>']
  ];
  const smallArt65=i=>'<svg aria-hidden="true" focusable="false" data-arena-art65="'+art65[i][0]+'" viewBox="0 0 32 32">'+art65[i][1]+'</svg>';
  A.fish='<g stroke="#102e47" stroke-width="3" stroke-linejoin="round"><path fill="#ff9955" d="M32 40 3 18l6 24-5 21 28-15M42 30 54 6l28 18M53 53l20 22 8-26"/><path fill="#ffcb76" d="M22 43Q61-8 113 36l-11 6 9 5Q66 83 22 43Z"/><path fill="#fff3cb" d="M30 46q45 11 72 0Q70 77 30 46Z"/><path fill="#fc7458" d="M70 21Q51 36 67 55L50 49Q43 35 53 24M75 42 51 36l10 15Z"/><circle cx="89" cy="32" r="7" fill="#112944"/><circle cx="91" cy="30" r="2" fill="white" stroke="none"/></g>';
  A.lake='<svg class="a35lake" aria-hidden="true" viewBox="0 0 340 180" preserveAspectRatio="xMidYMid slice"><circle cx="249" cy="61" r="43" fill="#ffe3ab"/><path fill="#44728a" d="M0 70 63 31l80 49 56-32 47 34 55-46 39 17v64H0Z"/><path fill="#183c57" d="M0 42 120 89 212 70 259 92 340 55v65H0Z"/><path fill="#1a6b80" d="M0 96h340v84H0Z"/><path fill="#12516a" d="M0 114q85-13 170 0t170 0v80H0Z"/><path stroke="#ffdf9d" opacity=".78" stroke-width="3" d="M205 100h80m-69 6h52m-32 7h44m-63 8h41m-13 9h22"/><path stroke="#7ad5d9" stroke-width="2" d="M5 105h61m33 17h33m27-19h22m102 41h42M10 152h69m71-12h33"/><g fill="#f8fbff"><circle cx="28" cy="21" r="1.5"/><circle cx="145" cy="37" r="2"/><circle cx="308" cy="12" r="1.5"/></g></svg>';
  A.arm='<svg viewBox="0 0 80 68"><path d="M40 0v21M32 22 13 41l11 19m24-38 19 19-11 19" stroke="#e4ecff" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="22" y="11" width="36" height="21" rx="8" fill="#ff918d"/><circle cx="40" cy="22" r="6" fill="#512d56"/></svg>';
  // A consumed fishing quota is not the daily PSC cap. Let the server
  // recheck an elapsed cooldown instead of leaving the paid route locked.
  A.fishLimited69=(state=A.state)=>state?.loaded&&Number(state.fishQuota?.left)===0&&
    (!Number(state.fishQuota?.cooldownEndsAt)||Number(state.fishQuota.cooldownEndsAt)>Date.now());
  A.renderArena=()=>{
    const s=A.state;
    if(!s.loaded&&!s.loading&&!s.failed) A.loadArenaState(true).then(()=>{
      if(!s.loaded){s.failed=true;if(C.S.curApp==='arena')C.refresh()}
    });
    const bag=(s.collections||[]).filter(i=>!i.is_sold);
    const left=Math.max(0,s.dailyPscCap-s.dailyPscEarned), fishLimited=A.fishLimited69(s);
    const rules=(title,body)=>'<details class="arena64rules"><summary aria-label="Aturan '+title+'">Aturan</summary><div>'+body+'</div></details>';
    const card=(i,title,detail,attr,body)=>'<li class="arena64game"><button type="button" class="arena64launch" '+attr+'><span class="arena64icon">'+smallArt65(i)+'</span><span><b>'+title+'</b><small>'+detail+'</small></span><span class="arena64arrow" aria-hidden="true">›</span></button>'+rules(title,body)+'</li>';
    const goods=bag.map(i=>{
      const price=Number(i.sell_price),sell=i.category==='fish'&&price>0&&Number.isSafeInteger(Number(i.id));
      return '<div class="a35row"><span><b>'+esc(i.name)+'</b><small>'+esc(i.rarity||'Koleksi')+(i.weight?' · '+esc(String(i.weight))+' kg':'')+'</small></span>'+
        (sell?price<=left?'<button data-act="ar-sell-item" data-id="'+esc(String(i.id))+'">Jual · '+price+' PSC</button>':left===0?'<small>Kuota PSC habis</small>':'<small>Nilai jual melebihi sisa kuota PSC</small>':'')+'</div>';
    }).join('');
    const tab=s.section4||'solo';
    const panel=k=>'<section class="pane4" data-arena-panel="'+k+'" '+(k===tab?'':'hidden')+'>';
    const training='<section class="arenaPractice69" aria-label="Latihan tanpa partner"><div><b>Main sendiri</b><small>Tanpa kuota lemparan atau hadiah.</small></div><button type="button" data-act="fish-practice-hub69">Latihan Mancing</button></section>';
    return '<section class="a35 arena64"><div class="a35meta arena64meta" aria-label="Progres Arena">'+
      (s.loaded?'<span><b>Level '+Number(s.profile.level||1)+'</b> · '+Number(s.profile.xp||0)+' XP</span><small>Sisa kuota hadiah · <b>'+left+' PSC</b></small>':'<span>'+(s.failed?'Progres belum tersedia':'Memuat level dan kuota…')+'</span>')+'</div>'+
      '<p class="arenaMetrics69">Skor: hasil sesi · XP: level · PSC: koin belanja</p>'+
      (s.loaded&&left===0?'<p class="arenaCap69">Kuota PSC hari ini habis. Masih bisa main, latihan, atau kumpulkan ikan untuk dijual nanti.</p>':'')+
      '<nav class="filters4" aria-label="Mode Arena">'+[['solo','Solo'],['duo','Duo'],['bag','Koleksi · '+bag.length]].map(([k,v])=>'<button type="button" data-arena4="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('')+'</nav>'+
      panel('solo')+training+'<ul class="arena64list" aria-label="Game solo">'+
      card(3,'Junkyard Claw · Capit','6 percobaan · Skor sesi','data-vcap','Arahkan capit ke benda incaran. Barang masuk memberi 100 poin, akurasi hingga 50 poin, dan target tepat 100 poin lagi. Kombo memberi bonus 25, 50, lalu 75 poin. Gagal memutus kombo. Tahan Kendali stabil atau Shift untuk memperlambat capit. Tanpa PSC.')+
      card(0,'Mancing Galatama',fishLimited?'Lemparan berhadiah habis · latihan tersedia':s.loaded&&Number(s.fishQuota.left)>0?Number(s.fishQuota.left)+' lemparan berhadiah tersisa':'3 lokasi · Ada latihan','data-act="ar-open" data-game="fish"','Pilih lokasi, lalu tahan atau lepas untuk mengikuti zona ikan. Setiap lokasi punya pola sendiri. Coba latihan gratis dulu. Tangkapan masuk ke Koleksi; PSC baru bertambah saat ikan dijual.')+
      card(2,'Memory Rush',s.loaded&&left===0?'6 pasang · Kuota PSC habis':'6 pasang · Hadiah PSC','data-act="mem-tier"','Buka dua kartu untuk mencari enam pasangan. Skor minimal 100 mendapat 4 PSC; di bawahnya mendapat 1 PSC, sesuai kuota harian. <button type="button" class="practiceEntry57" data-mem-practice57>Latihan Memory · Tanpa hadiah</button>')+
      card(1,'Reaction Rush','5 percobaan · Waktu terbaik','data-reaction','Tunggu tanda Ketuk! Ketukan dini atau terlambat memakai satu percobaan. Hasil menampilkan median dan waktu terbaik dari percobaan sah. Tanpa PSC.')+
      card(5,'Punk Quiz','10 soal · 3 tema','data-quiz4','Pilih RP &amp; Markas, Backstage, atau Campuran. Jawaban benar bernilai satu. Progres dan rekor tersimpan per tema. Tanpa PSC.')+
      '</ul></section>'+
      panel('duo')+'<ul class="arena64list" aria-label="Game duo">'+
      card(4,'Sesi Duo','Undangan, giliran, dan hasil','data-rooms36','Capit Tandem: kontrol dua sumbu di dua perangkat. Quick Duel: adu hitung. Mind Sync: coba cocokkan pilihan. Buka Sesi Duo untuk mengundang warga atau melanjutkan permainan. Semua tanpa PSC.')+'</ul></section>'+
      panel('bag')+'<button data-w41="bag">Koleksi permanen ›</button><div class="a35bag">'+
      (s.loaded?'<small>Sisa kuota penjualan dan hadiah hari ini · '+left+' PSC</small>'+(goods||'<p>Hasil pancingan lu bakal muncul di sini.</p>'):'Memuat koleksi…')+'</div></section>'+
      '<details class="rules4 arena64economy"><summary>Bedanya skor, XP, dan PSC</summary><p>Skor menunjukkan hasil bermain. XP menaikkan level Arena. PSC masuk ke Dompet untuk belanja. Hadiah Memory dan penjualan ikan mengurangi sisa kuota PSC harian.</p></details>'+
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
  A.end=(p,text,again,icon=5,options={})=>{
    if(!p.live())return;
    p.innerHTML='<div class="a35end">'+A.icon(icon)+'<h2></h2><button class="a35go">Main lagi</button><button data-act="shut">Kembali ke Arena</button></div>';
    p.querySelector('h2').textContent=text;
    const replay=p.querySelector('.a35go');
    if(options.repeatLabel)replay.textContent=options.repeatLabel;
    replay.onclick=again;
    if(options.next){
      const next=document.createElement('button');
      next.type='button';next.textContent=options.nextLabel;
      next.onclick=()=>{if(p.live())options.next()};
      p.querySelector('.a35end').insertBefore(next,p.querySelector('[data-act=shut]'));
    }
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
