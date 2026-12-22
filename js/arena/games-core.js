(() => {
  const A=window.PunkArena;
  const spots=[['pinggir','Tepi danau','Santai','Gerak ikan pelan'],['tengah','Tengah danau','Sedang','Zona lebih sempit'],['palung','Palung','Sulit','Tarikan lebih cepat']];
  const practiceCopy='Tidak memakai lemparan. Tidak menambah XP, PSC, atau ikan di Koleksi.';
  const fishingSpots69=(practice)=>spots.map(([id,label,level,hint])=>'<button type="button" class="a35row" '+(practice?'data-fish-practice57="'+id+'"':'data-act="fish-cast" data-spot="'+id+'"')+'><span><b>'+label+'</b><small>'+hint+'</small></span>'+level+' ›</button>').join('');
  A.openFishing2=(options={})=>{
    const limited=!!A.fishLimited69?.();
    const practice=options.practice===true||limited;
    const note=limited?'<p class="arenaCap69">Lemparan berhadiah habis. Kamu masih bisa berlatih di semua lokasi.</p>':'';
    const availability=practice
      ? '<p>'+practiceCopy+'</p>'
      : '<p>Tangkapan masuk Koleksi dan memberi XP. PSC baru masuk saat ikan dijual, sesuai kuota PSC.</p><button type="button" class="fishMode69" data-act="fish-practice-hub69">Latihan tanpa kuota</button>';
    const p=A.panel(practice?'Latihan Mancing':'Mancing Galatama',
      '<div class="a35water">'+A.lake+'</div>'+note+availability+
      '<h3>Pilih lokasi</h3><div class="fishSpots69">'+fishingSpots69(practice)+'</div>'+
      '<p role="status"></p><button type="button" class="fishMode69" data-act="shut">Kembali ke Arena</button>');
    p.querySelectorAll('[data-fish-practice57]').forEach(button=>button.onclick=()=>{if(p.live())A.startFishingCast(button.dataset.fishPractice57,{practice:true})});
  };
  A.startFishingCast=async (spot,opts={})=>{
    spot=spots.some(row=>row[0]===spot)?spot:'pinggir';
    const practice=opts.practice===true;
    if(!practice&&A.fishLimited69?.()){A.openFishing2({practice:true});return;}
    const p=A.panel(practice?'Latihan Mancing':'Mancing Galatama','<div class="a35water"><div class="fishHud57"><strong>'+spots.find(row=>row[0]===spot)[1]+'</strong><span data-fish-phase57>'+ (practice?'LATIHAN':'MENUNGGU') +'</span></div>'+A.lake+'<div class="a35float"></div><svg class="a35swim" viewBox="0 0 120 80">'+A.fish+'</svg></div><div class="a35meter" aria-hidden="true"><i></i><b></b></div><div class="a35meta"><small>Progres tangkap</small><b id="a35pct">35%</b></div><progress aria-label="Progres tangkap" max="100" value="35"></progress><p role="status">Melempar kail…</p><button type="button" class="a35go fishReel57" disabled>Tahan untuk menarik</button><div class="fishControls57"><button type="button" data-fish-toggle57 aria-pressed="false">Mode ketuk: nonaktif</button><button type="button" data-fish-pause57 disabled>Jeda</button></div><small class="skillHint57">Sentuh &amp; tahan, atau gunakan Spasi/Enter. Mode ketuk: ketuk untuk mulai menarik, ketuk lagi untuk melepas.</small>'+(practice?'<p class="skillHint57">'+practiceCopy+'</p><button type="button" class="fishMode69" data-act="shut">Akhiri latihan</button>':''));
    const btn=p.querySelector('button'),zone=p.querySelector('.a35meter i'),needle=p.querySelector('.a35meter b'),fish=p.querySelector('.a35swim');
    const meter=p.querySelector('.a35meter'),phase=p.querySelector('[data-fish-phase57]');
    const toggle=p.querySelector('[data-fish-toggle57]'),pause=p.querySelector('[data-fish-pause57]');
    let held=false,toggled=false,paused=false,ready=false,ended=false;
    const release=()=>{if(!toggled)held=false};
    btn.onpointerdown=e=>{if(!btn.disabled&&!toggled){btn.setPointerCapture?.(e.pointerId);held=true}};
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=btn.onblur=release;
    btn.onkeydown=e=>{if(!btn.disabled&&!toggled&&[' ','Enter'].includes(e.key)){e.preventDefault();held=true}};
    btn.onkeyup=release;
    btn.onclick=()=>{if(toggled&&!btn.disabled)held=!held};
    btn.oncontextmenu=e=>e.preventDefault();
    toggle.onclick=()=>{
      toggled=!toggled;held=false;
      toggle.textContent='Mode ketuk: '+(toggled?'aktif':'nonaktif');
      toggle.setAttribute('aria-pressed',String(toggled));
    };
    pause.onclick=()=>{
      if(!ready||ended)return;
      paused=!paused;held=false;btn.disabled=paused;
      pause.textContent=paused?'Lanjut':'Jeda';
      if(paused)p.note('Sesi dijeda. Penanda tetap di posisi terakhir.');
      else btn.focus?.();
    };
    let ses;
    try{ses=practice?{biteDelayMs:750,tensionDifficulty:0}:await window.PunkAPI.post('/api/arena/session/start',{game:'fish',mode:spot})}
    catch(e){A.end(p,e.message,()=>A.openFishing2({practice:true}),3,{repeatLabel:'Beralih ke latihan',nextLabel:'Cek lokasi',next:()=>A.openFishing2()});A.loadArenaState?.(true);return}
    if(!p.live())return;
    p.note(ses.rarityHint||'Tunggu pelampung bergerak…');
    const again=practice?()=>A.startFishingCast(spot,{practice:true}):A.openFishing2;
    p.wait(()=>{
      ready=true;btn.disabled=pause.disabled=false;
      const difficulty=spots.findIndex(row=>row[0]===spot);
      const radius=19-3*difficulty;
      let pos=50,progress=35,elapsed=0,prev=performance.now(),last='',streak=0;
      zone.style.width=radius*2+'%';
      function step(now){
        if(!p.live())return;
        const dt=Math.max(0,Math.min(.05,(now-prev)/1000));
        prev=now;
        if(typeof document!=='undefined'&&document.hidden&&!paused){
          pause.onclick();
        }
        if(paused){requestAnimationFrame(step);return;}
        elapsed+=dt;
        const t=elapsed*(.85+.21*difficulty+Math.min(1,Number(ses.tensionDifficulty)||0)*.2);
        // A telegraphed lunge adds an actual decision: lead the target, or recover through the wide zone.
        const cycle=elapsed%6,sign=Math.floor(elapsed/6)%2?-1:1;
        const warning=cycle>=3.5&&cycle<4.35;
        const surge=cycle>=4.35&&cycle<5.5?Math.sin((cycle-4.35)/1.15*Math.PI)*7*sign:0;
        const target=Math.min(79,Math.max(21,50+21*Math.sin(t)+7*Math.sin(2.1*t)+surge));
        pos=Math.max(1,Math.min(99,pos+dt*(held?56:-40)));
        const distance=Math.abs(pos-target),inside=distance<=radius,center=distance<=radius*.45;
        streak=center?streak+dt:0;
        const steady=streak>=.8;
        progress=Math.min(100,Math.max(0,progress+dt*(inside?(steady?25:19):elapsed<1?0:-10)));
        zone.style.left=(target-radius)+'%';
        needle.style.left=pos+'%';
        fish.style.left=target+'%';
        if(meter.dataset)meter.dataset.fishState=steady?'steady':inside?'inside':'outside';
        p.querySelector('progress').value=progress;
        p.querySelector('#a35pct').textContent=Math.round(progress)+'%';
        const phaseName=(warning?'SIAP MELESAT '+(sign>0?'→':'←'):steady?'TARIKAN STABIL':surge?'IKAN MELESAT':'IKUTI ZONA');
        if(phase.textContent!==phaseName)phase.textContent=phaseName;
        const tip=steady?'Stabil! Dekat tengah zona menarik ikan lebih cepat.':inside?'Di dalam zona · tangkapan bertambah.':pos<target-radius?'Penanda di kiri · tahan untuk geser ke kanan.':'Penanda di kanan · lepas untuk geser ke kiri.';
        if(last!==tip){p.note(tip);last=tip;}
        if(progress===100||progress===0||elapsed>=45){
          ended=true;held=false;btn.disabled=pause.disabled=true;
          if(practice){A.end(p,(progress===100?'Berhasil! Tarikan stabil mempercepat tangkapan.':progress===0?'Kail lepas. Posisikan penanda di tengah zona.':'Waktu latihan habis. Ikuti zona lebih awal.')+' Latihan selesai · tanpa XP atau PSC.',again,progress===100?5:3,{repeatLabel:'Ulangi latihan',nextLabel:'Ganti lokasi',next:()=>A.openFishing2({practice:true})});return;}
          A.finish(p,ses.sessionId,{caught:progress===100,spot},again);
          return;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    },ses.biteDelayMs||1500);
  };
})();
