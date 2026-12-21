(() => {
  const A=window.PunkArena;
  const spots=[['pinggir','Tepi danau','Santai','Lele Kaleng Sarden'],['tengah','Tengah danau','Sedang','Patin Emas Cipaganti'],['palung','Palung','Sulit','Ikan laut dalam']];
  A.openFishing2=()=>{
    const p=A.panel('Mancing Galatama','<div class="a35water">'+A.lake+'</div><p>Pilih lokasi. Tahan untuk menaikkan penanda, lepas untuk menurunkannya. Ikuti zona hijau sampai penuh.</p>'+
      spots.map(([id,label,level,hint])=>'<button class="a35row" data-act="fish-cast" data-spot="'+id+'"><span><b>'+label+'</b><small>'+hint+'</small></span>'+level+' ›</button>').join(''));
  };
  A.startFishingCast=async spot=>{
    const p=A.panel('Mancing Galatama','<div class="a35water">'+A.lake+'<div class="a35float"></div><svg class="a35swim" viewBox="0 0 120 80">'+A.fish+'</svg></div><div class="a35meter"><i></i><b></b></div><div class="a35meta"><small>Progres tangkap</small><b id="a35pct">35%</b></div><progress max="100" value="35"></progress><p role="status">Melempar kail…</p><button class="a35go" disabled>Tahan untuk menarik</button>');
    const btn=p.querySelector('button'),zone=p.querySelector('.a35meter i'),needle=p.querySelector('.a35meter b'),fish=p.querySelector('.a35swim');
    let held=false;
    btn.onpointerdown=e=>{if(!btn.disabled){btn.setPointerCapture(e.pointerId);held=true}};
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=btn.onblur=()=>held=false;
    btn.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();held=true}};
    btn.onkeyup=()=>held=false;
    btn.oncontextmenu=e=>e.preventDefault();
    let ses;
    try{ses=await window.PunkAPI.post('/api/arena/session/start',{game:'fish',mode:spot})}
    catch(e){A.end(p,e.message,A.openFishing2);return}
    if(!p.live())return;
    p.note(ses.rarityHint||'Tunggu pelampung bergerak…');
    p.wait(()=>{
      btn.disabled=false;
      const difficulty=spots.findIndex(row=>row[0]===spot);
      const radius=19-3*difficulty;
      let pos=50,progress=35,elapsed=0,prev=performance.now(),last='';
      zone.style.width=radius*2+'%';
      function step(now){
        if(!p.live())return;
        const dt=Math.min(.05,(now-prev)/1000);
        prev=now;elapsed+=dt;
        const t=elapsed*(.85+.21*difficulty+Math.min(1,Number(ses.tensionDifficulty)||0)*.2);
        const target=50+21*Math.sin(t)+7*Math.sin(2.1*t);
        pos=Math.max(1,Math.min(99,pos+dt*(held?56:-40)));
        const inside=Math.abs(pos-target)<=radius;
        progress=Math.min(100,Math.max(0,progress+dt*(inside?19:elapsed<1?0:-10)));
        zone.style.left=(target-radius)+'%';
        needle.style.left=pos+'%';
        fish.style.left=target+'%';
        p.querySelector('progress').value=progress;
        p.querySelector('#a35pct').textContent=Math.round(progress)+'%';
        const tip=inside?'Di dalam zona · tangkapan bertambah.':pos<target-radius?'Di bawah zona · tahan untuk naik.':'Di atas zona · lepas untuk turun.';
        if(last!==tip){p.note(tip);last=tip}
        if(progress===100||progress===0||elapsed>=45){
          btn.disabled=true;
          A.finish(p,ses.sessionId,{caught:progress===100,spot},A.openFishing2);
          return;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    },ses.biteDelayMs||1500);
  };
})();
