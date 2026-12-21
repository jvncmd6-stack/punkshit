(() => {
  const A=window.PunkArena;
  async function memory(practice=false){
    const p=A.panel('Memory Rush','<div class="a35meta"><b>0 / 6 pasang</b><small>0 langkah</small></div>'+
      '<div class="playGuide55">'+(practice?'LATIHAN · Lihat papan lagi kapan perlu. Tidak memakai sesi server atau menghasilkan hadiah.':'Ingat posisi enam pasangan. Angka kartu tetap, jadi lu bisa mengingat letaknya saat tertutup.')+'</div>'+
      '<div class="playMeter55" aria-hidden="true"><span></span></div>'+
      '<p class="memoryPhase57" data-memory-phase57>Pratinjau papan</p>'+
      '<div class="a35cards memoryGrid57" role="group" aria-label="Dua belas kartu Memory Rush"></div>'+
      '<div class="memoryStats57"><span data-memory-score57>'+ (practice?'Skor latihan · tidak disimpan':'Perkiraan skor saat ini: 270') +'</span><span data-memory-miss57>0 tidak cocok</span></div>'+
      (practice?'<button type="button" data-memory-peek57 disabled>Lihat papan lagi</button>':'')+
      '<p role="status">Menyiapkan kartu…</p><small class="skillHint57">Ketuk kartu bernomor. Pakai Tab atau panah untuk pindah; Enter/Spasi untuk membuka.</small>');
    let session;
    try{if(!practice)session=await window.PunkAPI.post('/api/arena/session/start',{game:'memory',mode:'easy'});}
    catch(err){A.end(p,err.message,()=>memory(false));return;}
    if(!p.live())return;
    const deck=[0,1,2,3,4,5,0,1,2,3,4,5],names=['Robot','Petir','Berlian','Hantu','Hati','Bintang'];
    for(let i=11;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    let first=null,moves=0,hits=0,locked=true,combo=0,misses=0;
    const grid=p.querySelector('.a35cards'),phase=p.querySelector('[data-memory-phase57]'),peek=practice?p.querySelector('[data-memory-peek57]'):null;
    const cards=[];
    const setLocked=on=>{locked=on;if(peek)peek.disabled=on||first!==null;};
    setLocked(true);
    const phaseTo=t=>{phase.textContent=t;};
    const estimate=()=>Math.max(60,270-moves*9);
    p.note('Lihat simbol bersama nomor kartunya sebelum tertutup.');
    deck.forEach((n,i)=>{
      const card=document.createElement('button');
      // Keep the symbol markup identical for pairs; position is announced separately.
      card.innerHTML=A.icon(n);
      card.style.setProperty('--ink',A.colors[n]);
      card.type='button';
      card.setAttribute('data-position57',String(i+1));
      const face=()=>{
        card.className='up';
        card.setAttribute('aria-label','Kartu '+(i+1)+' · '+names[n]);
        card.setAttribute('aria-pressed','true');
      };
      const hide=()=>{
        card.className='';
        card.setAttribute('aria-label','Kartu '+(i+1));
        card.setAttribute('aria-pressed','false');
      };
      face();
      card.onclick=()=>{
        if(locked||card.className)return;
        face();
        if(!first){
          first={n,card,hide,i};
          if(peek)peek.disabled=true;
          phaseTo('Pilih pasangan untuk kartu '+(i+1));
          p.note('Kartu '+(i+1)+': '+names[n]+'. Cari pasangannya.');
          return;
        }
        moves++;
        p.querySelector('.a35meta small').textContent=moves+' langkah';
        // Keep the original panel selector used by the in-app layout and older fixtures.
        p.querySelector('small').textContent=moves+' langkah';
        p.querySelector('[data-memory-score57]').textContent=(practice?'Skor latihan: ':'Perkiraan skor saat ini: ')+estimate();
        if(n===first.n){
          const paired=first;
          hits++;combo++;
          first.card.className=card.className='up hit';
          first.card.disabled=card.disabled=true;
          const label=' · '+names[n]+' · sudah cocok';
          card.setAttribute('aria-label','Kartu '+(i+1)+label);
          first.card.setAttribute('aria-label','Kartu '+(first.i+1)+label);
          first=null;
          p.querySelector('.a35meta b').textContent=hits+' / 6 pasang';
          p.querySelector('.playMeter55 span').style.setProperty('--play-progress',100*hits/6+'%');
          phaseTo(hits===6?'Papan selesai':'Cari pasangan berikutnya');
          p.note('Kartu '+(paired.i+1)+' dan '+(i+1)+' cocok.'+(combo>1?' Beruntun × '+combo+'!':''));
          if(hits===6){
            setLocked(true);
            p.wait(()=>{
              if(practice)A.end(p,'Latihan selesai · '+moves+' langkah · '+estimate()+' poin latihan. Tidak ada hadiah.',()=>memory(true),2);
              else A.finish(p,session.sessionId,{moves,score:estimate(),tier:'easy'},()=>memory(false));
            },450);
          }else{
            if(peek)peek.disabled=false;
            cards.find(entry=>!entry.card.disabled)?.card.focus?.();
          }
        }else{
          setLocked(true);combo=0;misses++;
          const wrong=first;
          first.card.className=card.className='up miss57';
          phaseTo('Ingat posisi sebelum kartu tertutup');
          p.querySelector('[data-memory-miss57]').textContent=misses+' tidak cocok';
          p.note('Belum cocok: '+names[wrong.n]+' di '+(wrong.i+1)+', '+names[n]+' di '+(i+1)+'.');
          p.wait(()=>{
            hide();wrong.hide();first=null;setLocked(false);
            phaseTo('Pilih kartu pertama');
            card.focus?.();
          },750);
        }
      };
      card.onkeydown=e=>{
        const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key];
        if(!delta)return;
        e.preventDefault();
        let cursor=i;
        for(let attempts=0;attempts<12;attempts++){
          cursor=(cursor+delta+12)%12;
          if(cards[cursor]&&!cards[cursor].card.disabled){cards[cursor].card.focus?.();break;}
        }
      };
      cards.push({card,face,hide});grid.append(card);
      p.wait(hide,2100);
    });
    p.wait(()=>{setLocked(false);phaseTo('Pilih kartu pertama');p.note('Buka dua kartu dengan simbol yang sama.');},2120);
    if(peek)peek.onclick=()=>{
      if(locked||first)return;
      setLocked(true);phaseTo('Lihat letak kartu yang belum cocok');
      cards.filter(entry=>!entry.card.disabled).forEach(entry=>entry.face());
      p.note('Lihat papan selama satu detik. Skor latihan tidak berubah.');
      p.wait(()=>{
        cards.filter(entry=>!entry.card.disabled).forEach(entry=>entry.hide());
        setLocked(false);phaseTo('Pilih kartu pertama');
        cards.find(entry=>!entry.card.disabled)?.card.focus?.();
      },1100);
    };
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-mem-practice57]'))memory(true);
    else if(e.target.closest('[data-act="mem-tier"]'))memory(false);
  });
})();
