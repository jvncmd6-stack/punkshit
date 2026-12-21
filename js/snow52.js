(()=>{
 const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const colors={ceri:'#cc3652',cemara:'#10867c',senja:'#e47731',aurora:'#55e6d4'}
 const rewards={hat:{id:'earmuffs',label:'Penutup Telinga',source:'Hadiah mampir ke papan warga'},scarf:{id:'aurora',label:'Aurora',source:'Selesaikan Workshop'},face:{id:'wink',label:'Kedip',source:'Selesaikan Workshop'},badge:{id:'lantern',label:'Lentera',source:'Hadiah kirim satu kado simbolis'}};
 const partNames={hat:'Topi',face:'Ekspresi',scarf:'Syal',badge:'Pin'};
 const pins=(active='')=>Object.entries(partNames).map(([k,label])=>'<button type="button" class="partPin59" data-zone59="'+k+'" aria-pressed="'+(active===k)+'" aria-label="Pilih '+label+'"><span aria-hidden="true">✧</span>'+label+'</button>').join('');
 let renderId=0;
 function scene(look,stage=3,justPlaced=false){
  const red=colors[look.scarf]||colors.ceri,id='frost52-'+(++renderId),aurora='aurora58-'+renderId,sky='sky59-'+renderId,scarf=look.scarf==='aurora'?'url(#'+aurora+')':red
  const ball=(y,r)=>'<circle'+(justPlaced&&[0,157,111,66][stage]===y?' class="newBall54"':'')+' cx="160" cy="'+y+'" r="'+r+'" fill="url(#'+id+')" stroke="#e6fbff"/>'
  const eye=look.face==='ceria'?'<path d="M145 67q4-7 8 0m14 0q4-7 8 0" stroke="#19233e" fill="none" stroke-width="3"/>':look.face==='wink'?'<path data-unlock58="wink" d="M142 65q5-5 11 0" stroke="#202939" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="171" cy="65" r="3.5"/>':'<circle cx="149" cy="65" r="3"/><circle cx="171" cy="65" r="3"/>'
  return `<svg class="snow52" viewBox="0 0 320 220" role="img" aria-label="Snowman, ${stage} dari 3 bagian">
  <defs><radialGradient id="${id}" cx=".34" cy=".26" r=".76"><stop stop-color="#fff"/><stop offset=".66" stop-color="#e2f5ff"/><stop offset="1" stop-color="#94b1d7"/></radialGradient><linearGradient id="${aurora}" x2="1" y2="1"><stop stop-color="#4cedcd"/><stop offset=".48" stop-color="#5399f9"/><stop offset="1" stop-color="#a974eb"/></linearGradient></defs>
  <defs><linearGradient id="${sky}" x2="0" y2="1"><stop stop-color="#14142c"/><stop offset="1" stop-color="#263c56"/></linearGradient></defs>
  <rect width="320" height="220" fill="url(#${sky})"/>
  <path d="M-12 41Q46 13 99 27T236 21Q272 13 327 2M-13 55Q38 33 107 42T236 35Q285 20 327 14" stroke="#8fffd3" stroke-opacity=".15" stroke-width="10" fill="none"/>
  <circle cx="257" cy="41" r="24" fill="#ffdfab"/><circle cx="267" cy="34" r="24" fill="#1a213b"/>
  <path d="M0 133l38-33 36 20 57-47 47 48 53-36 89 56v39H0z" fill="#304565"/><path d="M103 95l28-22 21 22-13-4-6 6-8-6-8 8zm107 5 21-15 25 16-20-5-7 6-8-6z" fill="#9bb3cd" opacity=".68"/>
  ${[13,34,63,254,276,301].map((x,i)=>{const y=88+(i*19%37);return '<path d="M'+x+' '+y+'l-13 29h6l-13 22h10l-11 18h42l-11-18h10l-13-22h6z" fill="'+(i%2?'#193f4b':'#20314b')+'"/>'}).join('')}
  <path d="M241 139h34v31h-34z" fill="#663743"/><path d="M236 140l22-21 23 21z" fill="#e3e6ec"/><path d="M247 147h8v11h-8zm14 0h8v11h-8z" fill="#ffd88f"/>
  <path d="M0 181Q72 151 176 180T320 162V220H0" fill="#b8d9f5" opacity=".85"/>
  <path d="M0 202Q86 167 206 189T320 179V220H0" fill="#e9f7ff"/>
  <ellipse cx="160" cy="197" rx="79" ry="10" fill="#6083ac" opacity=".52"/>
  ${Array.from({length:31},(_,i)=>'<circle fill="#fff" opacity=".8" cx="'+(i*97%318)+'" cy="'+(i*37%174)+'" r="'+(1+i%3*.45)+'"/>').join('')}
  ${stage?ball(157,47):'<ellipse cx="160" cy="162" rx="46" ry="42" fill="#fff2" stroke="white" stroke-dasharray="4 4"/>'}
  ${stage>1?'<path d="M142 122L88 93l-8-16m8 16-18-1m110 27 54-34 4-16m-4 16 18-4" stroke="#522f37" stroke-width="5" stroke-linecap="round" fill="none"/>'+ball(111,37)+'<g fill="#233048"><circle cx="160" cy="110" r="4"/><circle cx="160" cy="126" r="4"/><circle cx="160" cy="144" r="4"/></g>':''}
  ${stage===3?ball(66,31)+`<g fill="#202939">${eye}</g><path fill="#ff913e" d="M158 69l22 4-22 3Z"/><path d="M151 80q9 7 18 0" fill="none" stroke="#432843" stroke-width="2"/>
  <g fill="#f28994" opacity=".65"><ellipse cx="140" cy="74" rx="5" ry="3"/><ellipse cx="180" cy="74" rx="5" ry="3"/></g>
  <g data-scarf58="${look.scarf==='aurora'?'aurora':'classic'}"><path d="M180 94l13 35" stroke="${scarf}" stroke-width="14"/><path d="M134 90q26 9 52 0" fill="none" stroke="${scarf}" stroke-width="13" stroke-linecap="round"/>${look.scarf==='aurora'?'<path d="M137 90q19 6 45 0m3 11l7 21" fill="none" stroke="#d3fff2" stroke-width="1.4" stroke-dasharray="3 3"/>':''}</g>
  ${look.hat==='silinder'?'<path fill="#23253e" d="M137 49l-3-37h51l-2 37z"/><path stroke="'+red+'" stroke-width="8" d="M136 40h48"/><rect x="122" y="46" width="76" height="8" rx="4" fill="#161d36"/>':look.hat==='earmuffs'?'<g data-unlock58="earmuffs"><path d="M129 67C121 30 198 25 192 67" fill="none" stroke="#522e71" stroke-width="7"/><ellipse cx="129" cy="67" rx="9" ry="13" fill="#b284e7" stroke="#fff1fd" stroke-width="3"/><ellipse cx="191" cy="67" rx="9" ry="13" fill="#b284e7" stroke="#fff1fd" stroke-width="3"/><path d="M126 65l6 4m56-4l6 4" stroke="#714f9b" stroke-width="2" stroke-linecap="round"/></g>':look.hat==='tanpa'?'':'<path d="M129 50q2-34 34-31t29 31" fill="'+red+'"/><circle cx="164" cy="16" r="9" fill="white"/><rect x="126" y="45" width="68" height="12" rx="6" fill="#fff1da"/>'}
  ${look.badge==='star'?'<path d="M180 98l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#ffca52" stroke="#ca7134"/>':look.badge==='lantern'?'<g data-unlock58="lantern"><path d="M183 108q0-9 9-9t9 9" fill="none" stroke="#65344f" stroke-width="2.5"/><path d="M184 109h16l-2 13h-12z" fill="#ffd67b" stroke="#7a4163" stroke-width="2"/><path d="M189 117l3-6 3 6-3 3z" fill="#fff5ca"/></g>':''}`:''}</svg>`
 }
 window.scene52=scene
 window.build52=(box,model,save,openBoard)=>{
  const locked=model.phase==='closed',look={hat:'kupluk',scarf:'ceri',face:'tenang',badge:'none',...model.look}
  let stage=model.look||locked?3:0,dirty=false,busy=false
  const art=box.querySelector('.art52'),controls=box.querySelector('.build52'),status=box.querySelector('[data-note49]')
  let disposeRoll,wardrobe=model.unlocks||{},active='hat',preview='';
  const earned=key=>Array.isArray(wardrobe[key])&&wardrobe[key].includes(rewards[key].id);
  const choices={hat:['Topi','kupluk','silinder','tanpa'],scarf:['Syal','ceri','cemara','senja'],face:['Ekspresi','tenang','ceria'],badge:['Pin','none','star']}
  function draw(justPlaced=false){
   disposeRoll?.();disposeRoll=null;
   art.innerHTML=scene(preview?{...look,[active]:preview}:look,stage,justPlaced)+(locked||stage!==3?'':'<div class="partLayer59">'+pins(active)+'</div>')
   controls.innerHTML=locked?'':stage<3?'<div class="step54"><small>Rakit · '+stage+'/3</small><progress max="3" value="'+stage+'" aria-label="Bagian Snowman terpasang"></progress></div>'+
    (window.SnowRoll56?'<section class="roll56" data-roll56></section><details class="quick56"><summary>Rakit langsung tanpa gulir</summary>':'')+
    '<p>'+(stage+1)+'/3 · '+['Pilih bola terbesar untuk dasar.','Cari bola sedang untuk badan.','Lengkapi dengan kepala kecil.'][stage]+'</p><div class="balls52">'+[1,2,0].map(i=>'<button data-step52="'+i+'"><i style="width:'+(40-i*10)+'px"></i>'+['Besar','Sedang','Kecil'][i]+'</button>').join('')+'</div>'+(window.SnowRoll56?'</details>':''):(()=>{
     const [label,...values]=choices[active],reward=rewards[active];
     const name=v=>({none:'Tanpa',star:'Bintang'}[v]||v)
     return '<section class="kit59" aria-label="Lemari Snowman"><header><b>'+label+'</b><small>'+ (preview?'PRATINJAU · BELUM DIMILIKI':'KETUK BAGIAN SNOWMAN')+'</small></header><div class="kitOptions59">'+values.concat(earned(active)?[reward.id]:[]).map(v=>'<button type="button" data-part="'+active+'" value="'+v+'" aria-pressed="'+(!preview&&look[active]===v)+'">'+(v===reward.id?reward.label:name(v))+'</button>').join('')+
      (earned(active)?'':'<button type="button" data-preview59 aria-pressed="'+Boolean(preview)+'">◈ '+reward.label+'</button>')+'</div>'+
      (earned(active)?'':'<small class="kitHint59"><strong>'+reward.label+' · Terkunci</strong> '+reward.source+'. Bisa dicoba; tidak ikut tersimpan.</small>')+
      '<div class="kitActions59"><button data-save52 class="a35go">Simpan &amp; buka papan</button><button data-reset52>Rakit ulang</button></div></section>'
    })();
   const roll=controls.querySelector?.('[data-roll56]')
   if(roll)disposeRoll=window.SnowRoll56.mount(roll,stage,{
    onPlace:()=>placePart(roll),
    onEdit:()=>{dirty=true}
   })
  }
  const focusZone=()=>art.querySelector?.('[data-zone59="'+active+'"]')?.focus?.({preventScroll:true});
  art.onclick=e=>{
   const button=e.target.closest?.('[data-zone59]');
   if(!button||locked||busy||stage!==3)return;
   active=button.dataset.zone59;preview='';draw();focusZone();
   status.textContent='Pilih '+partNames[active].toLowerCase()+' lu.';
  };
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
    stage=0;preview='';active='hat'
   }
   else if(b.hasAttribute('data-step52')){
    if(Number(b.dataset.step52)!==stage){status.textContent=['Dasar perlu bola paling besar.','Pilih ukuran di antara besar dan kecil.','Kepalanya pakai bola paling kecil.'][stage];return}
    return placePart(b)
   }
   else if(b.hasAttribute('data-preview59')){
    if(stage!==3||earned(active))return;
    preview=preview?'':rewards[active].id;draw();
    controls.querySelector?.('[data-preview59]')?.focus?.({preventScroll:true});
    status.textContent=preview?rewards[active].label+' sedang dicoba. Belum ikut disimpan.':'Pratinjau ditutup.';
    return;
   }
   else if(b.dataset.part){
    const key=b.dataset.part;
    if(stage!==3||key!==active||!Object.hasOwn(choices,key)||(!choices[key].slice(1).includes(b.value)&&!(b.value===rewards[key].id&&earned(key))))return;
    look[key]=b.value;preview='';
   }
   dirty=true;draw(b.hasAttribute('data-step52'));
   if(b.dataset.part)Array.from(controls.querySelectorAll?.('[data-part]')||[]).find(n=>n.dataset.part===b.dataset.part&&n.value===b.value)?.focus?.({preventScroll:true});
   else controls.querySelector?.(stage===3?'[data-part]':'[data-hold56], [data-step52]')?.focus?.({preventScroll:true});
   status.textContent=stage===3?'Pilih aksesori lalu simpan.':'Progres lokal · desain lama tetap aman.'
  }
  status.textContent=locked?'Arsip musim dingin':model.look?'Ketuk Topi, Ekspresi, Syal, atau Pin langsung di adegan.':(window.SnowRoll56?'Gulir tiga bola, pasang, lalu pilih aksesori.':'Susun tiga bola salju, lalu pilih aksesori.')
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
  return isDirty
 }
})()
