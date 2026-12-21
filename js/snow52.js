(()=>{
 const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const colors={ceri:'#cc3652',cemara:'#10867c',senja:'#e47731'}
 function scene(look,stage=3,justPlaced=false){
  const red=colors[look.scarf]||colors.ceri
  const ball=(y,r)=>'<circle'+(justPlaced&&[0,157,111,66][stage]===y?' class="newBall54"':'')+' cx="160" cy="'+y+'" r="'+r+'" fill="url(#frost52)" stroke="#e6fbff"/>'
  const eye=look.face==='ceria'?'<path d="M145 67q4-7 8 0m14 0q4-7 8 0" stroke="#19233e" fill="none" stroke-width="3"/>':'<circle cx="149" cy="65" r="3"/><circle cx="171" cy="65" r="3"/>'
  return `<svg class="snow52" viewBox="0 0 320 220" role="img" aria-label="Snowman, ${stage} dari 3 bagian">
  <defs><radialGradient id="frost52" cx=".34" cy=".26" r=".76"><stop stop-color="#fff"/><stop offset=".66" stop-color="#e2f5ff"/><stop offset="1" stop-color="#94b1d7"/></radialGradient></defs>
  <path d="M0 181Q72 151 176 180T320 162V220H0" fill="#b8d9f5" opacity=".85"/>
  <path d="M0 202Q86 167 206 189T320 179V220H0" fill="#e9f7ff"/>
  <ellipse cx="160" cy="197" rx="79" ry="10" fill="#6083ac" opacity=".52"/>
  ${Array.from({length:31},(_,i)=>'<circle fill="#fff" opacity=".8" cx="'+(i*97%318)+'" cy="'+(i*37%174)+'" r="'+(1+i%3*.45)+'"/>').join('')}
  ${stage?ball(157,47):'<ellipse cx="160" cy="162" rx="46" ry="42" fill="#fff2" stroke="white" stroke-dasharray="4 4"/>'}
  ${stage>1?'<path d="M142 122L88 93l-8-16m8 16-18-1m110 27 54-34 4-16m-4 16 18-4" stroke="#522f37" stroke-width="5" stroke-linecap="round" fill="none"/>'+ball(111,37)+'<g fill="#233048"><circle cx="160" cy="110" r="4"/><circle cx="160" cy="126" r="4"/><circle cx="160" cy="144" r="4"/></g>':''}
  ${stage===3?ball(66,31)+`<g fill="#202939">${eye}</g><path fill="#ff913e" d="M158 69l22 4-22 3Z"/><path d="M151 80q9 7 18 0" fill="none" stroke="#432843" stroke-width="2"/>
  <g fill="#f28994" opacity=".65"><ellipse cx="140" cy="74" rx="5" ry="3"/><ellipse cx="180" cy="74" rx="5" ry="3"/></g>
  <path d="M180 94l13 35" stroke="${red}" stroke-width="14"/><path d="M134 90q26 9 52 0" fill="none" stroke="${red}" stroke-width="13" stroke-linecap="round"/>
  ${look.hat==='silinder'?'<path fill="#23253e" d="M137 49l-3-37h51l-2 37z"/><path stroke="'+red+'" stroke-width="8" d="M136 40h48"/><rect x="122" y="46" width="76" height="8" rx="4" fill="#161d36"/>':look.hat==='tanpa'?'':'<path d="M129 50q2-34 34-31t29 31" fill="'+red+'"/><circle cx="164" cy="16" r="9" fill="white"/><rect x="126" y="45" width="68" height="12" rx="6" fill="#fff1da"/>'}
  ${look.badge==='star'?'<path d="M180 98l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#ffca52" stroke="#ca7134"/>':''}`:''}</svg>`
 }
 window.scene52=scene
 window.build52=(box,model,save,openBoard)=>{
  const locked=model.phase==='closed',look={hat:'kupluk',scarf:'ceri',face:'tenang',badge:'none',...model.look}
  let stage=model.look||locked?3:0,dirty=false,busy=false
  const art=box.querySelector('.art52'),controls=box.querySelector('.build52'),status=box.querySelector('[data-note49]')
  let disposeRoll;
  const choices={hat:['Topi','kupluk','silinder','tanpa'],scarf:['Syal','ceri','cemara','senja'],face:['Ekspresi','tenang','ceria'],badge:['Pin','none','star']}
  function draw(justPlaced=false){
   disposeRoll?.();disposeRoll=null;
   art.innerHTML=scene(look,stage,justPlaced)
   controls.innerHTML=locked?'':'<div class="step54"><small>'+(stage<3?'Rakit · '+stage+'/3':'Hias · siap disimpan')+'</small><progress max="3" value="'+stage+'" aria-label="Bagian Snowman terpasang"></progress></div>'+(stage<3?(window.SnowRoll56?'<section class="roll56" data-roll56></section><details class="quick56"><summary>Rakit langsung tanpa gulir</summary>':'')+'<p>'+(stage+1)+'/3 · '+['Pilih bola terbesar untuk dasar.','Cari bola sedang untuk badan.','Lengkapi dengan kepala kecil.'][stage]+'</p><div class="balls52">'+[1,2,0].map(i=>'<button data-step52="'+i+'"><i style="width:'+(40-i*10)+'px"></i>'+['Besar','Sedang','Kecil'][i]+'</button>').join('')+'</div>'+(window.SnowRoll56?'</details>':''):
   Object.entries(choices).map(([key,[label,...values]])=>'<div><b>'+label+'</b>'+values.map(v=>'<button data-part="'+key+'" value="'+v+'" aria-pressed="'+(look[key]===v)+'">'+({none:'Tanpa',star:'Bintang'}[v]||esc(v))+'</button>').join('')+'</div>').join('')+
   '<p class="snowFinish56">Tiga bagian sudah terpasang. Pilih sentuhan akhir sebelum membuka papan.</p><button data-save52 class="a35go">Simpan & buka papan</button><button data-reset52>Rakit ulang</button>')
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
    busy=true;b.disabled=true;status.textContent='Menyimpan…'
    try{await save(look);dirty=false;openBoard()}catch(err){status.textContent=err.message}
    finally{busy=false;b.disabled=false}
    return
   }
   if(b.hasAttribute('data-reset52')){
    if(dirty&&window.ask49&&!await window.ask49('Rakit ulang?','Desain di layar ini akan dirakit ulang. Desain tersimpan tidak berubah sampai lu menekan Simpan.','Rakit ulang'))return;
    if(controls.isConnected===false)return;
    stage=0
   }
   else if(b.hasAttribute('data-step52')){
    if(Number(b.dataset.step52)!==stage){status.textContent=['Dasar perlu bola paling besar.','Pilih ukuran di antara besar dan kecil.','Kepalanya pakai bola paling kecil.'][stage];return}
    return placePart(b)
   }
   else if(b.dataset.part)look[b.dataset.part]=b.value
   dirty=true;draw(b.hasAttribute('data-step52'));
   if(b.dataset.part)Array.from(controls.querySelectorAll?.('[data-part]')||[]).find(n=>n.dataset.part===b.dataset.part&&n.value===b.value)?.focus?.({preventScroll:true});
   else controls.querySelector?.(stage===3?'[data-part]':'[data-hold56], [data-step52]')?.focus?.({preventScroll:true});
   status.textContent=stage===3?'Pilih aksesori lalu simpan.':'Progres lokal · desain lama tetap aman.'
  }
  status.textContent=locked?'Arsip musim dingin':model.look?'Desain tersimpan · pilih bagian untuk mengubahnya.':(window.SnowRoll56?'Gulir tiga bola, pasang, lalu pilih aksesori.':'Susun tiga bola salju, lalu pilih aksesori.')
  draw()
  return ()=>dirty||busy
 }
})()
