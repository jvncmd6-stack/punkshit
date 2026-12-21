(()=>{
 const specs=[
  {name:'Dasar',target:'Bola besar',min:73,max:90,rate:0.046},
  {name:'Badan',target:'Bola sedang',min:49,max:63,rate:0.052},
  {name:'Kepala',target:'Bola kecil',min:29,max:42,rate:0.060}
 ];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function create(stage){
  const spec=specs[stage];
  if(!spec)throw new RangeError('Bagian Snowman tidak tersedia.');
  let size=8,placed=false;
  const move=amount=>{
   if(!placed&&Number.isFinite(amount))size=clamp(size+amount,8,100);
   return snapshot();
  };
  const snapshot=()=>{
   const n=Math.round(size);
   return {size:n,status:n<spec.min?'small':n>spec.max?'large':'fit',placed};
  };
  return {spec,state:snapshot,roll:ms=>move(Number.isFinite(ms)?clamp(ms,0,80)*spec.rate:0),
   add:()=>move(5),trim:()=>move(-5),reset:()=>{if(!placed)size=8;return snapshot()},
   place:()=>{if(placed||snapshot().status!=='fit')return false;placed=true;return true}};
 }
 const markup=(s,stage)=>`
  <header class="rollTitle56">
   <small>HALAMAN SALJU · ${String(stage+1).padStart(2,'0')} / 03</small>
   <strong>${s.target} untuk ${s.name.toLowerCase()}</strong>
   <span>Tahan dan lepas saat ukurannya pas, atau tambah salju sedikit demi sedikit.</span>
  </header>
  <div class="rollTrack56" aria-hidden="true">
   <div class="rollHorizon56"></div><div class="rollTrail56"></div><div class="rollBall56"></div>
  </div>
  <div class="rollMeter56" style="--low:${s.min}%;--high:${s.max}%">
   <div class="rollGauge56" role="meter" aria-label="Ukuran bola" aria-valuemin="0" aria-valuemax="100" aria-valuenow="8"><i></i></div>
   <div class="rollLegend56"><b data-size56>8</b><span>Zona pas ${s.min}–${s.max}</span></div>
  </div>
  <p class="rollHint56" data-hint56 role="status"></p>
  <div class="rollActions56">
   <button type="button" data-hold56>◉ Tahan untuk gulir</button>
   <button type="button" data-place56 disabled>Pasang ${s.name.toLowerCase()}</button>
   <button type="button" data-add56>+ Salju</button>
   <button type="button" data-trim56>− Kikis</button>
  </div>`;
 function mount(host,stage,{onPlace,onEdit=()=>{}}={}){
  const game=create(stage),{spec}=game;
  host.innerHTML=markup(spec,stage);
  const q=s=>host.querySelector(s);
  const hold=q('[data-hold56]'),place=q('[data-place56]'),hint=q('[data-hint56]'),meter=q('[role=meter]'),
        size=q('[data-size56]'),add=q('[data-add56]'),trim=q('[data-trim56]');
  let active=false,tickId=0,last=0,pointer=null,announced='',previous=-1,ignoreClickUntil=0;
  const notify=msg=>{if(msg!==announced){announced=msg;hint.textContent=msg}};
  function paint(announce=false){
   const state=game.state();
   if(previous!==state.size){
    previous=state.size;
    host.style.setProperty('--size56',state.size);
    meter.setAttribute('aria-valuenow',state.size);
    meter.setAttribute('aria-valuetext',state.size+(state.status==='fit'?' · ukuran pas':' · zona '+spec.min+'–'+spec.max));
    size.textContent=state.size;
   }
   host.dataset.fit56=state.status;
   place.disabled=active||state.status!=='fit'||state.placed;
   trim.disabled=active||state.size===8;
   add.disabled=active||state.size===100;
   if(announce)notify(state.status==='fit'?'Pas. Lu bisa pasang sekarang.':state.status==='small'?'Masih kecil. Gulir atau tambah sedikit salju.':'Kebesaran. Kikis sedikit, nggak perlu mulai ulang.');
  }
  function onVisibility(){if(document.hidden)finish()}
  function finish(){
   if(!active)return;
   active=false;pointer=null;document.removeEventListener('visibilitychange',onVisibility);
   if(tickId)cancelAnimationFrame(tickId);
   tickId=0;host.removeAttribute('data-rolling56');hold.setAttribute('aria-pressed','false');paint(true);
   ignoreClickUntil=Date.now()+180;
  }
  function next(t){
   if(!active)return;
   if(!host.isConnected||document.hidden){finish();return}
   if(last)game.roll(t-last);
   last=t;paint();
   if(game.state().size===100)finish();
   else tickId=requestAnimationFrame(next);
  }
  function begin(){
   if(active||game.state().size===100)return false;
   active=true;last=0;onEdit();document.addEventListener('visibilitychange',onVisibility);
   host.setAttribute('data-rolling56','');hold.setAttribute('aria-pressed','true');
   notify('Lepas saat indikator masuk zona pas.');paint();tickId=requestAnimationFrame(next);
   return true;
  }
  hold.setAttribute('aria-pressed','false');
  hold.addEventListener('pointerdown',e=>{
   if(e.button!==0||!begin())return;
   pointer=e.pointerId;
   hold.setPointerCapture?.(e.pointerId);
  });
  hold.addEventListener('pointerup',e=>{if(e.pointerId===pointer)finish()});
  hold.addEventListener('pointercancel',finish);
  hold.addEventListener('lostpointercapture',finish);
  hold.addEventListener('blur',finish);
  hold.addEventListener('keydown',e=>{
   if(e.key!==' '&&e.key!=='Enter')return;
   e.preventDefault();if(!e.repeat)begin();
  });
  hold.addEventListener('keyup',e=>{
   if(e.key!==' '&&e.key!=='Enter')return;
   e.preventDefault();finish();
  });
  hold.addEventListener('click',e=>{
   if(e.detail===0&&Date.now()>ignoreClickUntil&&!active){onEdit();game.add();paint(true)}
  });
  add.onclick=()=>{if(!active){onEdit();game.add();paint(true)}};
  trim.onclick=()=>{if(!active){onEdit();game.trim();paint(true)}};
  place.onclick=()=>{if(!active&&game.place()){onEdit();onPlace?.()}};
  paint(true);
  return finish;
 }
 window.SnowRoll56={create,mount};
})();
