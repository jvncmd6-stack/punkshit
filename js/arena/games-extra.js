(() => {
  const A=window.PunkArena;
  async function memory(){
    const p=A.panel('Memory Rush','<div class="a35meta"><b>0 / 6 pasang</b><small>0 langkah</small></div><div class="playGuide55">Lihat 12 kartu, lalu buka dua simbol yang sama. Jumlah pasangan tetap tampil sepanjang permainan.</div><div class="playMeter55" aria-hidden="true"><span></span></div><div class="a35cards"></div><p role="status">Menyiapkan kartu…</p>');
    let session;
    try{session=await window.PunkAPI.post('/api/arena/session/start',{game:'memory',mode:'easy'})}
    catch(err){A.end(p,err.message,memory);return}
    if(!p.live())return;
    const deck=[0,1,2,3,4,5,0,1,2,3,4,5],names=['Robot','Petir','Berlian','Hantu','Hati','Bintang'];
    for(let i=11;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    let first=null,moves=0,hits=0,locked=true,combo=0;
    const grid=p.querySelector('.a35cards');
    p.note('Ingat posisi kartu sebelum tertutup.');
    deck.forEach((n,i)=>{
      const card=document.createElement('button');
      card.innerHTML=A.icon(n);
      card.style.setProperty('--ink',A.colors[n]);
      card.className='up';
      card.setAttribute('aria-label',names[n]);
      const hide=()=>{card.className='';card.setAttribute('aria-label','Kartu '+(i+1))};
      card.onclick=()=>{
        if(locked||card.className)return;
        card.className='up';card.setAttribute('aria-label',names[n]);
        if(!first){first={n,card,hide};p.note('Kartu pertama: '+names[n]+'. Cari pasangannya.');return}
        moves++;
        p.querySelector('small').textContent=moves+' langkah';
        if(n===first.n){
          hits++;combo++;
          first.card.className=card.className='up hit';
          first.card.disabled=card.disabled=true;
          first=null;
          p.querySelector('.a35meta b').textContent=hits+' / 6 pasang';
          p.querySelector('.playMeter55 span').style.setProperty('--play-progress',100*hits/6+'%');
          p.note(combo>1?'Beruntun × '+combo+'!':'Cocok! Cari pasangan berikutnya.');
          if(hits===6){
            locked=true;
            p.wait(()=>A.finish(p,session.sessionId,{moves,score:Math.max(60,270-moves*9),tier:'easy'},memory),450);
          }
        }else{
          locked=true;combo=0;p.note('Belum cocok. Ingat dua posisi ini.');
          p.wait(()=>{hide();first.hide();first=null;locked=false},750);
        }
      };
      grid.append(card);
      p.wait(hide,2100);
    });
    p.wait(()=>{locked=false;p.note('Buka dua kartu dengan simbol yang sama.')},2120);
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-act="mem-tier"]'))memory();

  });
})();
