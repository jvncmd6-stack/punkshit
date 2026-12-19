(() => {
  const A=window.PunkArena,C=window.PunkCore,esc=C.esc;
  const art=[
    'M13 5h38M32 5v19M25 24h14l9 15-9 10M25 24 16 39l9 10M27 42h10v10H27z',
    'M8 33Q27 8 46 30L56 20V46L46 36Q27 57 8 33ZM22 30h1M31 20l4-8 7 12',
    'M10 15h28v39H10zM25 15V9h28v38H38M24 26l6 8-6 8-6-8Z'
  ];
  function game(n,title,caption,attr){
    return '<button class="vgame" '+attr+'><svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+art[n]+'"/></svg><span><b>'+title+'</b><small>'+caption+'</small></span><i>›</i></button>';
  }
  A.renderArena=()=>{
    const s=A.state;
    if(!s.loaded&&!s.loading&&!s.failed){
      A.loadArenaState(true).then(()=>{
        if(!s.loaded){s.failed=true;if(C.S.curApp==='arena')C.refresh()}
      });
    }
    const bag=(s.collections||[]).filter(i=>!i.is_sold);
    return '<section class="vpanel"><h3>Pilih permainan</h3>'+
      game(0,'Capit','Latihan gratis · tanpa hadiah PSC','data-vcap')+
      game(1,'Mancing Galatama','Tahan dan lepas untuk menjaga tegangan.','data-act="ar-open" data-game="fish"'+(s.loaded?'':' disabled'))+
      game(2,'Memory Rush','Temukan enam pasang kartu.','data-act="mem-tier" data-tier="easy"')+
      '<h3>Koleksi Arena</h3>'+
      (!s.loaded?s.failed?'<button data-vretry>Koneksi gagal · coba lagi</button>':'Memuat koleksi…':
        bag.map(i=>'<div class="vitem"><b>'+esc(i.name)+'</b><small>'+esc(i.category==='fish'?'Tangkapan':'Koleksi')+'</small>'+
          (i.category==='fish'&&Number(i.sell_price)>0&&Number.isSafeInteger(Number(i.id))&&s.dailyPscEarned<s.dailyPscCap?
          '<button data-act="ar-sell-item" data-id="'+esc(i.id)+'">Jual · '+Math.min(Number(i.sell_price),s.dailyPscCap-s.dailyPscEarned)+' PSC</button>':'')+'</div>').join('')||'<p>Belum ada benda di koleksi Arena.</p>')+'</section>';
  };
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-vretry]')){A.state.failed=false;C.refresh();return}
    if(!e.target.closest('[data-vcap]'))return;
    A.clearGameLoops();
    C.sheet('<section class="vpanel"><h2>Capit</h2><p>Geser capit ke tengah keping emas. Latihan ini gratis dan tidak memberi hadiah.</p><div class="vcab"><i></i><b></b></div><input type="range" min="0" max="100" value="50" aria-label="Posisi capit"><button class="btn">Turunkan capit</button><p role="status"></p></section>');
    const box=document.querySelector('#sh .vcab'), panel=box.parentElement;
    const slider=panel.querySelector('input'),btn=panel.querySelector('button'),out=panel.querySelector('p[role]');
    let turn=0,score=0,done=false;
    function reset(){
      slider.value=50;slider.disabled=false;box.classList.remove('down');
      box.style.setProperty('--target',(10+[19,78,32,90,61][turn]*.8)+'%');
      slider.oninput=()=>box.style.setProperty('--arm',(10+slider.value*.8)+'%');
      slider.oninput();btn.textContent='Turunkan capit';done=false;
    }
    reset();
    btn.onclick=()=>{
      if(done){if(turn===5){turn=score=0;out.textContent=''}reset();return}
      const hit=Math.abs(Number(slider.value)-[19,78,32,90,61][turn])<=5;
      score+=Number(hit);turn++;done=true;slider.disabled=true;box.classList.add('down');
      out.textContent=(hit?'Kena! ':'Meleset. ')+score+' dari '+turn+' percobaan.';
      btn.textContent=turn===5?'Main lagi':'Target berikutnya';
    };
  });
})();
