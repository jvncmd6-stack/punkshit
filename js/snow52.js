(()=>{
 const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const colors={ceri:'#cc3652',cemara:'#10867c',senja:'#e47731',aurora:'#55e6d4'}
 const rewards={hat:{id:'earmuffs',label:'Penutup Telinga',source:'Hadiah mampir ke papan warga'},scarf:{id:'aurora',label:'Aurora',source:'Selesaikan Workshop'},face:{id:'wink',label:'Kedip',source:'Selesaikan Workshop'},badge:{id:'lantern',label:'Lentera',source:'Hadiah kirim satu kado simbolis'}};
 const partNames={hat:'Topi',face:'Ekspresi',scarf:'Syal',badge:'Pin'};

 let renderId=0;
 function scene(look,stage=3,justPlaced=false){
  const red=colors[look.scarf]||colors.ceri,id='frost52-'+(++renderId),aurora='aurora58-'+renderId,scarf=look.scarf==='aurora'?'url(#'+aurora+')':red;
  const ornaments={gold:['#dba464','#f3d598','#dd9c5c','#fff4c7'],berry:['#e65e65','#ff9c9a','#b53b4b','#f7c9a2'],frost:['#83d9e7','#bbc8fa','#7bc6d5','#edf9ff']}[look.tree]||['#dba464','#f3d598','#dd9c5c','#fff4c7'];
  const forms=[
   ['M110 163C110 140 135 132 159 132C191 132 209 150 210 174C211 192 192 201 161 203C126 204 106 193 110 163Z',116,145,82,50],
   ['M124 111C124 92 141 83 158 85C180 85 198 98 198 121C196 140 177 152 156 150C133 148 121 135 124 111Z',129,94,64,47],
   ['M130 64C130 42 144 31 166 33C184 34 193 46 193 64C193 83 180 95 160 95C140 94 129 80 130 64Z',136,40,53,48]
  ];
  const ball=i=>{
   const [d,x,y,w,h]=forms[i],clip=id+'-ball'+i;
   return '<g'+(justPlaced&&i===stage-1?' class="newBall54"':'')+'><clipPath id="'+clip+'"><path d="'+d+'"/></clipPath><path d="'+d+'" fill="url(#'+id+')" stroke="#c8e4ed" stroke-width=".7"/><g clip-path="url(#'+clip+')">'+Array.from({length:57},(_,j)=>'<circle cx="'+(x+j*17%w)+'" cy="'+(y+j*13%h)+'" r="'+(j%5===0?.92:.49)+'" fill="'+(j%3===0?'#4f708f':'#fff')+'" opacity="'+(j%3===0?.22:.61)+'"/>').join('')+'</g></g>';
  };
  const eye=look.face==='ceria'?'<path d="M145 65q4-7 8 0m14 0q4-7 8 0" stroke="#19233e" fill="none" stroke-width="3"/>':look.face==='wink'?'<path data-unlock58="wink" d="M142 64q5-5 11 0" stroke="#202939" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="171" cy="65" r="3.5"/>':'<ellipse cx="149" cy="64" rx="3.5" ry="4.1"/><ellipse cx="171" cy="64" rx="3.5" ry="4.1"/><g fill="#f7faff"><circle cx="148" cy="62.5" r="1"/><circle cx="170" cy="62.5" r="1"/></g>';
  return `<svg class="snow52 globeScene62" viewBox="0 0 320 220" role="img" aria-label="Snowman, ${stage} dari 3 bagian">
  <defs><radialGradient id="${id}" cx="21%" cy="24%" r="83%"><stop stop-color="#fffcf1"/><stop offset=".45" stop-color="#d9edf2"/><stop offset=".81" stop-color="#94b7ce"/><stop offset="1" stop-color="#527491"/></radialGradient><linearGradient id="${aurora}" x2="100%" y2="100%"><stop stop-color="#5df4d5"/><stop offset=".48" stop-color="#5999eb"/><stop offset="1" stop-color="#925eb5"/></linearGradient>
  <radialGradient id="${id}-shade"><stop stop-color="#18293a" stop-opacity=".84"/><stop offset="1" stop-color="#243853" stop-opacity="0"/></radialGradient><linearGradient id="${id}-wood" x2="0" y2="100%"><stop stop-color="#b48469"/><stop offset="1" stop-color="#4e3137"/></linearGradient></defs>
  ${Array.isArray(look.ornaments)&&window.Tree67?'<g class="globeTree62" transform="translate(179 34) scale(.52 .78)">'+window.Tree67.art(look.tree,look.ornaments)+'</g>':`<g class="globeTree62" transform="translate(-29 16) scale(1.01 .98)">
  <defs><linearGradient id="${id}-pine" x2="100%" y2="100%"><stop stop-color="#356a65"/><stop offset=".56" stop-color="#173f3b"/><stop offset="1" stop-color="#0c282b"/></linearGradient></defs>
  <ellipse cx="260" cy="194" rx="38" ry="6" fill="#23485d" opacity=".48"/><path d="M255 165h10v25h-10z" fill="#715450"/>
  <path d="M260 35l-16 34 7-2-23 31 16-1-27 36 20-2-24 38q43 10 94 0l-25-38 20 2-27-36 15 1-22-31 7 2z" fill="url(#${id}-pine)" stroke="#6eaa9c" stroke-width=".75"/>
  <path d="M260 44q-6 13-11 20 10-2 12-5 4 4 10 5zm-17 43q18 8 34 0m-48 38q28 11 61 0m-68 35q39 12 76 0" fill="none" stroke="#dbe8e5" stroke-width="4" opacity=".85" stroke-linecap="round"/>
  <path d="M243 98q17 13 35 0m-48 43q29 19 64 2" stroke="${ornaments[3]}" fill="none" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>
  <path d="m260 25 2 6 7 1-5 4 2 6-6-3-5 3 1-6-4-4 6-1Z" fill="${ornaments[3]}"/>
  <g stroke="#fff3d1" stroke-width=".8"><circle cx="246" cy="91" r="3.5" fill="${ornaments[0]}"/><circle cx="271" cy="110" r="4.2" fill="${ornaments[1]}"/><circle cx="244" cy="143" r="4.7" fill="${ornaments[2]}"/><circle cx="275" cy="153" r="4" fill="${ornaments[0]}"/></g></g>`}
  <ellipse cx="160" cy="198" rx="72" ry="15" fill="url(#${id}-shade)"/>
  ${stage?ball(0):'<ellipse cx="160" cy="166" rx="42" ry="37" fill="#1224326a" stroke="#eaf4d8" stroke-dasharray="4 6"/>'}
  ${stage>1?'<path d="M139 119Q105 103 87 91l-7-14m7 14-15 2m108 26q31-14 54-34l4-16m-4 16 18-4" stroke="url(#'+id+'-wood)" stroke-width="6" stroke-linecap="round" fill="none"/>'+ball(1)+'<g fill="#2c3648" stroke="#7d8fac" stroke-width=".6"><path d="M158 107l4-1 3 4-2 4-5-1-1-3zM156 122l4-2 4 3-1 5-4 1-4-4zM155 137l5-2 3 2 1 4-4 2-4-1z"/></g>':''}
  ${stage===3?ball(2)+`<g class="eyes60" fill="#232436">${eye}</g><path fill="#c8613e" stroke="#faab5f" d="M157 68q10-1 25 4-15 5-23 4z"/><path fill="none" stroke="#73423f" stroke-width="2.2" stroke-linecap="round" d="M152 80q8 7 17 0"/>
  <g fill="#d97f82" opacity=".48"><ellipse cx="141" cy="74" rx="5" ry="2.6"/><ellipse cx="180" cy="74" rx="5" ry="2.6"/></g>
  <g data-scarf58="${look.scarf==='aurora'?'aurora':'classic'}"><g class="cloth60"><path d="M176 91q13 1 17 19t11 23l-14 4q-11-11-12-24t-10-17z" fill="${scarf}" stroke="#31223c" stroke-opacity=".55"/><path d="M183 101q5 16 14 30m-18-24q6 17 14 25m0 2 2 5m1-6 2 4m1-5 2 4" fill="none" stroke="#fff" stroke-width=".9" opacity=".5"/></g><path d="M133 85q25 11 55-2l3 11q-22 15-55 4-6-3-3-13z" fill="${scarf}" stroke="#29233b" stroke-opacity=".6"/><path d="M136 89q25 10 50-2m-49 7q25 10 51-4" fill="none" stroke="#efeedc" stroke-width=".9" stroke-dasharray="1 2" opacity=".55"/></g>
  ${look.hat==='silinder'?'<path fill="#23253e" d="M137 49l-3-37h51l-2 37z"/><path stroke="'+red+'" stroke-width="8" d="M136 40h48"/><rect x="122" y="46" width="76" height="8" rx="4" fill="#161d36"/>':look.hat==='earmuffs'?'<g data-unlock58="earmuffs"><path d="M129 67C121 30 198 25 192 67" fill="none" stroke="#522e71" stroke-width="7"/><ellipse cx="129" cy="67" rx="9" ry="13" fill="#b284e7" stroke="#fff1fd" stroke-width="3"/><ellipse cx="191" cy="67" rx="9" ry="13" fill="#b284e7" stroke="#fff1fd" stroke-width="3"/><path d="M126 65l6 4m56-4l6 4" stroke="#714f9b" stroke-width="2" stroke-linecap="round"/></g>':look.hat==='tanpa'?'':'<path d="M129 50q2-34 34-31t29 31" fill="'+red+'"/><circle cx="164" cy="16" r="9" fill="white"/><rect x="126" y="45" width="68" height="12" rx="6" fill="#fff1da"/>'}
  ${look.badge==='star'?'<path d="M180 98l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#ffca52" stroke="#ca7134"/>':look.badge==='lantern'?'<g data-unlock58="lantern"><path d="M183 108q0-9 9-9t9 9" fill="none" stroke="#65344f" stroke-width="2.5"/><path d="M184 109h16l-2 13h-12z" fill="#ffd67b" stroke="#7a4163" stroke-width="2"/><path d="M189 117l3-6 3 6-3 3z" fill="#fff5ca"/></g>':''}`:''}</svg>`
 }
 window.scene52=scene
 // A glass vessel is tipped as a unit; loose snow has a separate velocity.
 // The live state is shared by the editor and the board, so there is at most one RAF.
 let motion66=null;
 window.shakeIcon66=()=>'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="5.4"/><path d="m8 16-1 3h10l-1-3M4 6 2 9m20 0-2-3M11 10h2m-1-1v2"/></svg>';
 const reduced66=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function endShake66(state){
  if(motion66!==state)return;
  motion66=null;cancelAnimationFrame(state.raf);
  state.vessel.style.removeProperty('--tip66');state.vessel.style.removeProperty('--shift66');
  state.stage.removeAttribute('data-shaking66');state.canvas.remove();
 }
 function impulse66(state,now){
  state.kick=now;state.dir*=-1;
  for(const p of state.flakes){
   const noise=(Math.random()-.5)*110;
   p.vx=Math.max(-205,Math.min(205,p.vx+state.dir*(55+p.depth*100)+noise));
   p.vy=Math.max(-220,p.vy-(60+Math.random()*145));
   p.rest=false;
  }
 }
 window.shakeGlobe62=(stage,button)=>{
  const globe=stage?.querySelector('.globe63'),vessel=stage?.querySelector('.globeVessel66');
  if(!globe||!vessel||!button)return;
  const now=performance.now(),reduced=Boolean(reduced66());
  if(motion66?.stage===stage&&!reduced){
   if(now-motion66.kick>260)impulse66(motion66,now);
   return;
  }
  if(motion66)endShake66(motion66);
  const status=stage.querySelector('[data-shake-status66]');
  if(status)status.textContent=reduced?'Salju ditampilkan tanpa goyangan.':'Salju bergerak di dalam globe.';
  if(reduced){
   // Static CSS feedback on the visible control, no rotation, particle work or timer.
   stage.dataset.snowStill66='true';
   return;
  }
  delete stage.dataset.snowStill66;
  const canvas=document.createElement('canvas');canvas.className='globeSnow66';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
  const N=220,dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=canvas.height=Math.round(N*dpr);ctx.scale(canvas.width/N,canvas.height/N);
  const R=105,C=110;
  const flakes=Array.from({length:62},(_,i)=>{
   const r=R*Math.sqrt(Math.random())*(i<45?.87:.99),a=Math.random()*Math.PI*2,depth=Math.random();
   return {x:Math.cos(a)*r,y:Math.sin(a)*r*.7+14,vx:0,vy:0,depth,size:.6+depth*1.33,rest:false};
  });
  globe.append(canvas);stage.dataset.shaking66='true';
  const state={stage,vessel,canvas,flakes,kick:now,last:now,dir:-1,raf:0};
  motion66=state;impulse66(state,now);
  function tick66(ts){
   if(motion66!==state)return;
   const sheet=stage.closest('#sh'),age=(ts-state.kick)/1000;
   if(!stage.isConnected||document.hidden||(sheet&&!sheet.classList.contains('open'))||stage.closest('[hidden]')||age>=3.25||reduced66()){
    endShake66(state);return;
   }
   const dt=Math.max(0,Math.min(.032,(ts-state.last)/1000));state.last=ts;
   const swing=age<1.25?Math.sin(age*16)*Math.exp(-age*3.4):0;
   const tip=state.dir*swing*10;
   vessel.style.setProperty('--tip66',tip.toFixed(2)+'deg');
   vessel.style.setProperty('--shift66',(tip*.67).toFixed(2)+'px');
   ctx.clearRect(0,0,N,N);
   for(const p of flakes){
    if(!p.rest){
     const drag=Math.exp(-dt*(1.85+p.depth*.95));
     const eddy=Math.sin(p.y*.033+ts*.004+p.depth*6)*22;
     p.vx=(p.vx+(eddy-tip*18)*dt)*drag;
     p.vy=(p.vy+(78+p.depth*32)*dt)*drag;
     p.x+=p.vx*dt;p.y+=p.vy*dt;
     const radius=R-p.size*2;
     const dist=Math.hypot(p.x,p.y);
     if(dist>radius){
      const nx=p.x/dist,ny=p.y/dist,out=p.vx*nx+p.vy*ny;
      p.x=nx*radius;p.y=ny*radius;
      if(out>0){p.vx-=out*nx*1.22;p.vy-=out*ny*1.22;}
      if(ny>.72&&age>1.55&&Math.hypot(p.vx,p.vy)<21){p.vx=p.vy=0;p.rest=true;}
     }
    }
    ctx.globalAlpha=(.43+p.depth*.5)*Math.min(1,(3.25-age)*2.8);
    ctx.fillStyle=p.depth>.76?'#fff8df':'#e5f8ff';
    ctx.beginPath();ctx.arc(p.x+C,p.y+C,p.size,0,Math.PI*2);ctx.fill();
   }
   state.raf=requestAnimationFrame(tick66);
  }
  state.raf=requestAnimationFrame(tick66);
 }
 window.build52=(box,model,save,openBoard)=>{
  const locked=model.phase==='closed',look={hat:'kupluk',scarf:'ceri',face:'tenang',badge:'none',...model.look,tree:model.tree,ornaments:model.ornaments}
  let stage=model.look||locked?3:0,dirty=false,busy=false
  const art=box.querySelector('.art52'),controls=box.querySelector('.build52'),status=box.querySelector('[data-note49]')
  let disposeRoll,wardrobe=model.unlocks||{},active='scarf',preview='',react=false;
  const earned=key=>Array.isArray(wardrobe[key])&&wardrobe[key].includes(rewards[key].id);
  const choices={hat:['Topi','kupluk','silinder','tanpa'],scarf:['Syal','ceri','cemara','senja'],face:['Ekspresi','tenang','ceria'],badge:['Pin','none','star']}
  function draw(justPlaced=false){
   disposeRoll?.();disposeRoll=null;
   if(drag){drag.ghost?.remove();art.classList?.remove('target60');drag=undefined;}
   art.closest?.('.field60')?.setAttribute('data-build-step63',String(stage));
   art.innerHTML=scene(preview?{...look,[active]:preview}:look,stage,justPlaced);
   if(react)art.querySelector?.('.snow52')?.classList.add('react60');
   react=false;
   controls.innerHTML=locked?'':stage<3?'<div class="step54"><small>Rakit · '+stage+'/3</small><progress max="3" value="'+stage+'" aria-label="Bagian Snowman terpasang"></progress></div>'+
    (window.SnowRoll56?'<section class="roll56" data-roll56></section><details class="quick56"><summary>Rakit langsung tanpa gulir</summary>':'')+
    '<p>'+(stage+1)+'/3 · '+['Pilih bola terbesar untuk dasar.','Cari bola sedang untuk badan.','Lengkapi dengan kepala kecil.'][stage]+'</p><div class="balls52">'+[1,2,0].map(i=>'<button data-step52="'+i+'"><i style="width:'+(40-i*10)+'px"></i>'+['Besar','Sedang','Kecil'][i]+'</button>').join('')+'</div>'+(window.SnowRoll56?'</details>':''):(()=>{
     const [label,...values]=choices[active],reward=rewards[active];
     const name=v=>({none:'Tanpa',star:'Bintang'}[v]||v)
     return '<section class="kit59 kit60" aria-label="Lemari Snowman"><header><b>'+label+'</b><div class="kitSwitch60" aria-label="Bagian Snowman">'+Object.entries(partNames).map(([key,title])=>'<button type="button" data-zone59="'+key+'" aria-pressed="'+(key===active)+'">'+title+'</button>').join('')+'</div></header><div class="kitOptions59">'+values.concat(earned(active)?[reward.id]:[]).map(v=>'<button type="button" data-part="'+active+'" value="'+v+'" aria-pressed="'+(!preview&&look[active]===v)+'">'+(v===reward.id?reward.label:name(v))+'</button>').join('')+
      (earned(active)?'':'<button type="button" data-preview59 aria-pressed="'+Boolean(preview)+'">◈ '+reward.label+'</button>')+'</div>'+
      (earned(active)?'':'<small class="kitHint59"><strong>'+reward.label+' · Terkunci</strong> '+reward.source+'. Bisa dicoba; tidak ikut tersimpan.</small>')+
      '<div class="kitActions59"><button data-save52 class="a35go">Simpan tampilan</button><button data-reset52>Rakit ulang</button></div></section>'
    })();
   const roll=controls.querySelector?.('[data-roll56]')
   if(roll)disposeRoll=window.SnowRoll56.mount(roll,stage,{
    onPlace:()=>placePart(roll),
    onEdit:()=>{dirty=true}
   })
  }

  function placePart(focusTarget){
   const quick=focusTarget?.closest?.('.quick56')?.open
   stage++;dirty=true;draw(true);
   if(quick){const panel=controls.querySelector?.('.quick56');if(panel)panel.open=true}
   const target=controls.querySelector?.(stage===3?'[data-part]':quick?'[data-step52]':'[data-hold56], [data-step52]');
   target?.focus?.({preventScroll:true});
   status.textContent=stage===3?'Tiga bagian terpasang. Pilih aksesori lalu simpan.':'Bola terpasang. Lanjutkan ke '+(stage===1?'badan':'kepala')+'.';
  }
  controls.onclick=async e=>{
   const b=e.target.closest('button');if(!b||busy||locked||b.closest?.('.roll56'))return
   if(b.hasAttribute('data-save52')){
    const beforeSave={...look};busy=true;b.disabled=true;status.textContent='Menyimpan…'
    try{await save(beforeSave);dirty=false;openBoard()}catch(err){status.textContent=err.message}
    finally{busy=false;b.disabled=false}
    return
   }
   if(b.hasAttribute('data-reset52')){
    if(dirty&&window.ask49&&!await window.ask49('Rakit ulang?','Desain di layar ini akan dirakit ulang. Desain tersimpan tidak berubah sampai lu menekan Simpan.','Rakit ulang'))return;
    if(controls.isConnected===false)return;
    stage=0;preview='';active='scarf'
   }
   else if(b.hasAttribute('data-step52')){
    if(Number(b.dataset.step52)!==stage){status.textContent=['Dasar perlu bola paling besar.','Pilih ukuran di antara besar dan kecil.','Kepalanya pakai bola paling kecil.'][stage];return}
    return placePart(b)
   }
   else if(b.dataset.zone59){
    if(stage!==3||!Object.hasOwn(choices,b.dataset.zone59))return;
    active=b.dataset.zone59;preview='';draw();
    controls.querySelector?.('[data-zone59="'+active+'"]')?.focus?.({preventScroll:true});
    status.textContent='Pilih '+partNames[active].toLowerCase()+'.';
    return;
   }
   else if(b.hasAttribute('data-preview59')){
    if(stage!==3||earned(active))return;
    preview=preview?'':rewards[active].id;react=true;draw();
    controls.querySelector?.('[data-preview59]')?.focus?.({preventScroll:true});
    status.textContent=preview?rewards[active].label+' sedang dicoba. Belum ikut disimpan.':'Pratinjau ditutup.';
    return;
   }
   else if(b.dataset.part){
    const key=b.dataset.part;
    if(stage!==3||key!==active||!Object.hasOwn(choices,key)||(!choices[key].slice(1).includes(b.value)&&!(b.value===rewards[key].id&&earned(key))))return;
    look[key]=b.value;preview='';react=true;
   }
   dirty=true;draw(b.hasAttribute('data-step52'));
   if(b.dataset.part)Array.from(controls.querySelectorAll?.('[data-part]')||[]).find(n=>n.dataset.part===b.dataset.part&&n.value===b.value)?.focus?.({preventScroll:true});
   else controls.querySelector?.(stage===3?'[data-part]':'[data-hold56], [data-step52]')?.focus?.({preventScroll:true});
   status.textContent=stage===3?'Tampilan berubah. Simpan kalau sudah pas.':'Progres lokal · desain lama tetap aman.'
  }
  let drag;
  controls.onpointerdown=e=>{
   const b=e.target.closest?.('button[data-part="scarf"]');
   if(!b||!e.isPrimary||e.button!==0||!b.setPointerCapture||busy||locked||stage!==3)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,button:b,moved:false};
  };
  const targetNear=(x,y)=>{
   const hit=art.querySelector?.('[data-scarf58]')?.getBoundingClientRect();
   return hit&&x>=hit.left-18&&x<=hit.right+18&&y>=hit.top-18&&y<=hit.bottom+18;
  };
  controls.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(!drag.moved){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
    try{drag.button.setPointerCapture(e.pointerId)}catch{drag=undefined;return}
    drag.moved=true;drag.ghost=document.createElement('span');drag.ghost.className='scarfGhost60';
    drag.ghost.setAttribute('aria-hidden','true');
    drag.ghost.style.setProperty('--scarf60',colors[drag.button.value]||colors.ceri);box.append(drag.ghost);
   }
   const rect=box.getBoundingClientRect();
   drag.ghost.style.left=(e.clientX-rect.left)+'px';drag.ghost.style.top=(e.clientY-rect.top)+'px';
   art.classList.toggle('target60',Boolean(targetNear(e.clientX,e.clientY)));
  };
  let suppressClick=null;
  controls.addEventListener?.('click',e=>{if(suppressClick&&e.detail!==0&&e.target.closest?.('button')===suppressClick){e.stopImmediatePropagation();e.preventDefault();suppressClick=null}},true);
  controls.onpointerup=controls.onpointercancel=controls.onlostpointercapture=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const d=drag;drag=undefined;
   d.ghost?.remove();art.classList?.remove('target60');
   if(!d.moved)return;
   suppressClick=d.button;setTimeout(()=>{if(suppressClick===d.button)suppressClick=null},120);
   if(e.type==='pointerup'&&targetNear(e.clientX,e.clientY)&&controls.isConnected)d.button.click();
  };
  status.textContent=locked?'Arsip musim dingin':model.look?'Seret syal ke leher Snowman atau ketuk warnanya.':(window.SnowRoll56?'Gulir tiga bola, pasang, lalu pilih aksesori.':'Susun tiga bola salju, lalu pilih aksesori.')
  draw()
  const isDirty=()=>dirty||busy;
  isDirty.updateWardrobe=next=>{
   const before=Object.keys(rewards).map(earned).join();
   wardrobe=next||{};
   if(before!==Object.keys(rewards).map(earned).join()&&stage===3&&!locked&&!busy){
    const focused=controls.querySelector?.(':focus');
    if(earned(active))preview='';
    draw();
    if(focused?.dataset.part)Array.from(controls.querySelectorAll?.('[data-part]')||[]).find(n=>n.dataset.part===focused.dataset.part&&n.value===focused.value)?.focus?.({preventScroll:true});
   }
  };
  isDirty.updateTree63=(value,ornaments)=>{look.tree=value;look.ornaments=ornaments;draw()};
  return isDirty
 }
})()
