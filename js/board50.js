(()=>{
 const C=window.PunkCore,A=window.PunkAPI,esc=v=>C.esc(String(v??''))
 const labels={surat:'✉ Surat',kado:'✦ Kado',foto:'▣ Polaroid'}
 const slots={
  surat:[['branch-left','Ranting kiri'],['branch-right','Ranting kanan']],
  kado:[['snow-left','Salju kiri'],['snow-right','Bawah pohon']],
  foto:[['clip-left','Klip kiri'],['clip-right','Klip kanan']]
 }
 const slotName=key=>Object.values(slots).flat().find(([spot])=>spot===key)?.[1]||''
 const kindSpot=(kind,key)=>slots[kind]?.some(([spot])=>spot===key)
 const parcel='<svg viewBox="0 0 44 42" aria-hidden="true" focusable="false"><ellipse cx="22" cy="37" rx="17" ry="3" fill="#181927" opacity=".42"/><path d="M7 19h30v15a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" fill="#a23850"/><path d="M9 23h26v4H9z" fill="#7b273e"/><rect x="5" y="15" width="34" height="9" rx="2.8" fill="#d15c68"/><path d="M19 15h6v22h-6z" fill="#fad39b"/><path d="M22 15C12 15 11 6 17 8c3 1 5 5 5 7Zm0 0c10 0 11-9 5-7-3 1-5 5-5 7Z" fill="none" stroke="#ffe0ab" stroke-width="2.3"/></svg>';
 const giftTarget='<svg viewBox="0 0 44 42" aria-hidden="true" focusable="false"><ellipse cx="22" cy="28" rx="16" ry="8" fill="#38546c" fill-opacity=".65" stroke="#e3f6f4" stroke-dasharray="3 3"/><path d="M22 9v13m-5-5 5 5 5-5" fill="none" stroke="#f8e5b6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const colors={ceri:'#bf3653',cemara:'#148275',senja:'#e09026',aurora:'#738cd0'}
 window.board50=(token,admin=false,opened)=>{
  const id=String(C.S.user?.id||'')
  if(!id)return
  const p=window.PunkArena.panel(admin?'Ruang Dalang':'December Afterglow','<div class="board50 studio49"><p class="load47">Memuat papan…</p></div><p role="status"></p>')
  const root=p.querySelector('.board50'),live=()=>p.live()&&id===String(C.S.user?.id)
  const guard=setInterval(()=>{
   if(!p.live())return clearInterval(guard)
   if(!live()){clearInterval(guard);root.replaceChildren();C.shut()}
  },500)
  const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;root.append(n);return n}
  const btn=(text,action)=>{
   const b=el('button',text);b.type='button'
   b.onclick=async()=>{if(!live()||p.busy)return
    b.disabled=p.busy=true;p.note('')
    try{await action(b)}catch(e){if(live())p.note(e.message)}finally{p.busy=b.disabled=false}
   };return b
  }
  const call=async b=>{
   if(!live())return
   const r=b instanceof FormData?await A.upload('/api/moments36/upload',b):await A.post('/api/board50',b)
   if(!live()||r.data?.owner!==id)throw Error('Akun berubah. Buka ulang papan.')
   return r.data
  }
  function scene(d,header=''){
   const card=el('div','');card.className='boardFrame63';
   const tag=document.createElement('small');tag.textContent=header||'24 DES 2026 — 1 JAN 2027 · WIB';
   const title=document.createElement('h3');title.textContent=d.name;
   const globe=document.createElement('div');globe.className='globeStage63 boardStage63';
   const frame=document.createElement('div');frame.className='globe63';
   const base=document.createElement('div');base.className='plinth63';base.setAttribute('aria-hidden','true');
   const art=document.createElement('div');art.className='snowScene57 vistaBoard60';art.innerHTML=window.scene52(d.look);
   const layer=document.createElement('div');layer.className='snowLayer57';art.append(layer);
   const vessel=document.createElement('div');vessel.className='globeVessel66';
   const shake=document.createElement('button');shake.type='button';shake.className='shakeBtn62';shake.innerHTML=(window.shakeIcon66?.()||'')+'<span>Goyang</span>';shake.setAttribute('aria-label','Goyang bola salju');shake.onclick=()=>window.shakeGlobe62?.(globe,shake);
   const status=document.createElement('span');status.className='globeStatus66';status.setAttribute('data-shake-status66','');status.setAttribute('role','status');
   frame.append(art);vessel.append(frame,base);globe.append(vessel,shake,status);card.append(tag,title,globe);return layer
  }
  function marker(layer,kind,spot,title,action){
   const pin=action?btn(labels[kind].split(' ')[0],action):document.createElement('span');
   if(!action)pin.textContent=labels[kind].split(' ')[0];
   if(kind==='kado')pin.innerHTML=parcel;
   pin.className='snowSpot57';pin.dataset.spot57=spot;pin.dataset.kind57=kind;
   pin.setAttribute('aria-label',title);pin.title=title;
   if(!action)pin.setAttribute('role','img');
   layer.append(pin);return pin
  }
  const load=async()=>{
   const data=await call(admin?{op:'admin'}:{op:'view',token});
   if(!live()||!data)return;
   paint(data);
   opened?.();opened=undefined;
  };
  function paint(d){
   if(!live()||!d)return
   root.replaceChildren()
   if(admin){
    el('h3',d.paused?'Papan dijeda':'Papan diizinkan sesuai jadwal')
    el('p',d.boards+' tautan aktif · '+d.visits+' kunjungan unik per papan · '+d.deliveries+' titipan tersimpan')
    el('small','Jeda menutup kunjungan dan pengiriman. Arsip pribadi tetap bisa dibuka.')
    btn(d.paused?'Aktifkan lagi':'Jeda papan',async()=>{if(await window.ask49('Ubah akses papan?','Berlaku untuk semua warga.','Lanjut'))paint(await call({op:'admin',pause:!d.paused}))})
    return
   }
   root.dataset.hat=d.look.hat
   root.style.setProperty('--scarf',colors[d.look.scarf]||colors.ceri)
   const layer=scene(d)
   const mode=el('small',d.mine?'PAPAN GUE · ARSIP PRIVAT':'MODE PENGUNJUNG');mode.className='boardMode55';
   if(!d.open)el('small',d.paused?'Papan sedang dijeda.':d.phase==='soon'?'Titipan dibuka 24 Desember pukul 00.00 WIB.':'Event selesai · Arsip pribadi')
   if(d.mine){
    if(d.phase!=='closed'){const edit=el('button','Hias Snowman');edit.dataset.w41='snow';edit.dataset.dressJump63='';}
    el('small',d.visits+' kunjungan · '+d.items.length+' titipan')
    const settings=el('details','');settings.className='boardSettings63';const summary=document.createElement('summary');summary.textContent='Tautan & visibilitas';settings.append(summary);
    const shelfStart=root.children.length;
    if(d.url){
     if(d.phase!=='closed'&&!d.paused){
      const link=el('input','');link.readOnly=true;link.value=d.url;link.setAttribute('aria-label','Tautan Snowman')
      btn('Salin tautan',async()=>{link.select();try{await navigator.clipboard.writeText(d.url);p.note('Tautan disalin.')}catch{p.note('Tahan teks tautan untuk menyalin.')}})
     }
     btn('Cabut tautan',async()=>{if(await window.ask49('Cabut tautan?','Kiriman lama tetap ada. Tautan ini tidak bisa digunakan lagi.','Cabut',true))paint(await call({op:'share',on:false}))})
    }else if(d.phase!=='closed'&&!d.paused){
     el('small','Warga yang punya tautan bisa melihat nama dan desain lu. Isi kiriman tetap privat.')
     btn('Buat tautan kunjungan',async()=>paint(await call({op:'share',on:true})))
    }
    if(d.phase!=='closed'&&!d.paused){
     if(d.url){
      el('small',d.discover?'Publik di daftar warga · titipan privat.':'Tidak muncul di daftar · kunjungan lewat tautan aktif.')
      btn(d.discover?'Sembunyikan dari daftar':'Tampilkan di daftar Snowman',async()=>{
       if(!d.discover&&!await window.ask49('Tampilkan papan?', 'Warga dapat menemukan nama dan desain lu tanpa menerima tautan pribadi. Isi titipan tetap privat.','Tampilkan'))return
       paint(await call({op:'discover',on:!d.discover}))
      })
     }
    }
    for(const child of Array.from(root.children).slice(shelfStart))settings.append(child);
    if(settings.children.length===1)settings.remove?.();
    if(d.open)btn('Kampung salju ›',directory);
    const opening=new Map(),positions=new Map();
    const inbox=el('h3','Titipan pribadi');inbox.tabIndex=-1;
    if(d.items.some(r=>kindSpot(r.kind,r.spot)))el('small','Ketuk ikon di globe atau pilih dari daftar.');
    if(!d.items.length)el('small',d.open?'Bagikan tautan papan untuk menerima surat, kado simbolis, atau Polaroid.':'Surat, kado simbolis dan Polaroid akan muncul di sini.')
    d.items.forEach(r=>{
     const sealed=()=>{
      root.replaceChildren();
      const title=el('h3',r.kind==='kado'?'Kado tersegel':r.kind==='surat'?'Surat tertutup':'Polaroid privat');title.tabIndex=-1;title.focus?.();
      el('small',(kindSpot(r.kind,r.spot)?slotName(r.spot)+' · ':'')+'Isi titipan cuma terlihat oleh lu. Membuka tidak mengirim ulang atau menarik PSC.');
      btn(r.kind==='kado'?'Buka segel kado':r.kind==='surat'?'Buka surat':'Lihat Polaroid',async()=>{
       const item=await call({op:'read',id:r.id});if(!live()||!item)return;
       root.replaceChildren();
       const heading=el('h3',labels[item.kind]);heading.tabIndex=-1;heading.focus?.();
       el('small','Dari '+item.name+' · hanya lu');
       if(item.photo){const image=el('img','');image.alt='Polaroid dari '+item.name;image.src=item.photo}
       if(item.body)el('p',item.body).className='paper52';
       if((item.kind==='foto'&&item.photo)||(['surat','kado'].includes(item.kind)&&item.body)){
        const note=el('small','Pilihan pribadi. Titipan tidak muncul di Story, Galeri, atau Chronicle.');note.className='traceSave58';
        const saveBtn=btn('Simpan ke Trace',async b=>{
         const res=await A.post('/api/memory-box/event-save',{id:Number(r.id)});
         if(!live()||!b.isConnected)return;
         if(String(res.owner)!==id||Number(res.id)!==Number(r.id)||res.saved!==true)throw Error('Simpanan belum terkonfirmasi.');
         b.textContent='✓ Tersimpan di Trace';
         note.textContent='Ada di Trace → Event. Hapus bookmark di sana tanpa menghapus titipan asli.';
         if(!root.querySelector('[data-trace-event58]')){
          const link=btn('Buka Trace · Event',()=>{if(live())window.PunkMemoryBox?.open('event')});link.dataset.traceEvent58='';
         }
        });
        saveBtn.dataset.saveTrace58=String(r.id);
       }
       btn('Kembali ke papan',load);
       btn('Hapus titipan',async()=>{if(await window.ask49('Hapus titipan?','Isi tidak dapat dipulihkan.','Hapus',true)&&live())paint(await call({op:'remove',id:r.id}))});
      });
      btn('Kembali ke papan',load);
     };
     opening.set(r.id,sealed);
     const located=kindSpot(r.kind,r.spot);
     if(located){
      if(!positions.has(r.spot))positions.set(r.spot,[]);
      positions.get(r.spot).push(r);
     }
     btn(labels[r.kind]+' · '+(located?slotName(r.spot)+' · ':'')+new Date(r.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' WIB',sealed)
    })
    for(const [spot,rows] of positions){
     const pin=marker(layer,rows[0].kind,spot,slotName(spot)+' · '+rows.length+' titipan privat',()=>{
      if(rows.length===1)return opening.get(rows[0].id)();
      root.replaceChildren();
      const title=el('h3',slotName(spot)+' · '+rows.length+' titipan');title.tabIndex=-1;title.focus?.();
      for(const [i,r] of rows.entries())btn(labels[r.kind]+' '+(i+1)+' · '+new Date(r.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' WIB',opening.get(r.id));
      btn('Kembali ke papan',load)
     });
     if(rows.length>1){const n=document.createElement('b');n.className='snowCount57';n.textContent=rows.length;n.setAttribute('aria-hidden','true');pin.append(n)}
    }
   }else{
    el('small','Lu sedang mampir ke papan '+d.name+'. Isi titipan dan nama pengirim hanya terlihat oleh pemilik. Satu titipan per jenis; kado simbolis tanpa PSC.')
    for(const kind in labels){
     if(Array.isArray(d.sent)&&d.sent.includes(kind)){
      const spot=d.sentSpots?.[kind];
      const name=kindSpot(kind,spot)?slotName(spot):'';
      el('p',labels[kind]+' · Terkirim'+(name?' di '+name:''));
      if(name)marker(layer,kind,spot,labels[kind]+' lu di '+name)
     }else if(d.open){const b=btn(kind==='kado'?'Taruh kado':labels[kind],()=>compose(kind,d));b.dataset.compose57=kind}
    }
    btn('Kampung salju ›',directory)
    btn('Papan gue',()=>window.board50())
   }
  }
  async function directory(){
   root.replaceChildren()
   el('h3','Kampung salju')
   el('small','Papan warga yang memilih tampil dalam daftar. Cari nama untuk menemukan teman.')
   const input=el('input','');input.type='search';input.placeholder='Cari nama warga';input.setAttribute('aria-label','Cari Snowman')
   btn('Cari / perbarui',()=>fetchList(input.value))
   btn('Papan gue',()=>window.board50())
   const list=el('div','');list.className='village53'
   let seq=0,timer
   async function fetchList(q){
    const n=++seq
    list.textContent='Memuat…'
    try{
     const data=await call({op:'directory',q})
     if(!live()||n!==seq||!input.isConnected)return
     list.replaceChildren()
     if(!data.items.length)list.textContent='Belum ada papan warga yang cocok.'
     for(const row of data.items){
      const b=document.createElement('button');b.type='button';b.innerHTML=window.scene52(row)+'<b>'+esc(row.name)+'</b><small>Kunjungi ›</small>'
      b.onclick=()=>window.board50(row.token);list.append(b)
     }
    }catch(e){if(live()&&n===seq)list.textContent=e.message}
   }
   input.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>fetchList(input.value),450)}
   await fetchList('')
  }
  function compose(kind,d){
   root.replaceChildren()
   if(!d.open||d.sent?.includes(kind))return paint(d);
   const isGift=kind==='kado';
   const title=el('h3',(isGift?'Taruh kado':labels[kind])+' untuk '+d.name);title.tabIndex=-1;
   const layer=scene(d,isGift?'GESER & TARUH':'PILIH TITIK TITIPAN');
   if(isGift)layer.closest('.boardStage63').querySelector('.shakeBtn62')?.remove();
   const piece=el('button',labels[kind]);piece.type='button';piece.className='snowPiece59';
   if(isGift){
    piece.innerHTML=parcel+'<span>Geser kado</span>';
    piece.classList.add('giftPiece66');
   }
   piece.setAttribute('aria-label','Geser '+labels[kind].slice(2)+' ke penanda, atau pilih titik dengan tombol');
   const choice=el('div','');choice.className='snowChoices57';choice.setAttribute('role','group');choice.setAttribute('aria-label','Posisi '+labels[kind].slice(2));
   const status=el('small',isGift?'Geser kotak ke bawah pohon atau salju kiri. Bisa juga ketuk tempatnya.':'Geser ikon ke penanda, atau ketuk titik. Kiriman tetap privat sampai lu konfirmasi.');status.className='snowStatus57';status.setAttribute('role','status');
   let spot='';const options=[],pins=[];
   function select(key,label){
    spot=key;
    for(const option of options)option.setAttribute('aria-pressed',String(option.dataset.spot57===key));
    if(isGift){
     for(const {pin,key:place} of pins)pin.innerHTML=place===key?parcel:giftTarget;
     piece.querySelector('span').textContent='Pindah kado';
    }
    status.textContent=(isGift?'Kado ditaruh: ':'Dipilih: ')+label+'. Belum dikirim.';
    send.disabled=false
   }
   for(const [key,label] of slots[kind]){
    const pick=()=>select(key,label);
    const pin=marker(layer,kind,key,'Pilih '+label,pick);pins.push({pin,key,label});
    if(isGift){pin.classList.add('giftTarget66');pin.innerHTML=giftTarget;}
    const b=btn(label,pick);choice.append(b);b.dataset.spot57=key;
    for(const option of [pin,b]){option.setAttribute('aria-pressed','false');options.push(option)}
   }
   let grab=null;
   const targetAt=(x,y)=>pins.find(({pin})=>{
    const r=pin.getBoundingClientRect(),pad=isGift?9:5;
    return x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad;
   });
   const moveGhost=(ghost,x,y)=>{
    const r=root.getBoundingClientRect();
    ghost.style.left=(x-r.left-root.clientLeft+root.scrollLeft)+'px';
    ghost.style.top=(y-r.top-root.clientTop+root.scrollTop)+'px';
   };
   const drop=ev=>{
    if(!grab||grab.id!==ev.pointerId)return;
    const mark=ev.type==='pointerup'&&grab.moved?targetAt(ev.clientX,ev.clientY):null;
    grab.ghost.remove();grab=null;
    for(const {pin} of pins)delete pin.dataset.hover59;
    if(!live()||!piece.isConnected)return;
    if(mark)select(mark.key,mark.label);
    else if(ev.type==='pointerup')status.textContent=spot
     ? 'Posisi tetap: '+slotName(spot)+'. Belum dikirim.'
     : 'Lepas di salah satu tempat yang ditandai, atau ketuk tombolnya.';
   };
   piece.onpointerdown=e=>{
    if(!live()||p.busy||grab||!e.isPrimary||e.button!==0||!piece.setPointerCapture)return;
    const ghost=document.createElement('span');
    ghost.className='snowGhost59';ghost.textContent=labels[kind].split(' ')[0];ghost.setAttribute('aria-hidden','true');
    if(isGift){ghost.innerHTML=parcel;ghost.classList.add('giftGhost66');}
    root.append(ghost);
    moveGhost(ghost,e.clientX,e.clientY);
    grab={id:e.pointerId,x:e.clientX,y:e.clientY,ghost,moved:false};
    try{piece.setPointerCapture(e.pointerId)}catch{ghost.remove();grab=null}
   };
   piece.onpointermove=e=>{
    if(!grab||grab.id!==e.pointerId)return;
    grab.moved||=Math.hypot(e.clientX-grab.x,e.clientY-grab.y)>6;
    moveGhost(grab.ghost,e.clientX,e.clientY);
    const current=targetAt(e.clientX,e.clientY);
    for(const entry of pins)if(current===entry)entry.pin.dataset.hover59='';else delete entry.pin.dataset.hover59;
   };
   piece.onpointerup=piece.onpointercancel=piece.onlostpointercapture=drop;
   piece.onclick=e=>{if((isGift||e.detail===0)&&live()&&!spot)pins[0]?.pin.focus({preventScroll:true})};
   title.focus?.();
   if(kind==='kado')el('small','Kado simbolis gratis berisi pesan kejutan. Tanpa item Lapak atau PSC.')
   let photo
   if(kind==='foto'){photo=el('input','');photo.type='file';photo.accept='image/jpeg,image/png,image/webp';el('small','JPG, PNG atau WebP · maksimal 16 MB sebelum kompresi.')}
   if(photo){
    const preview=el('img','');preview.hidden=true;preview.alt='Pratinjau Polaroid'
    photo.onchange=()=>{
     preview.hidden=true
     const f=photo.files[0]
     if(!f||f.size>16777216||!['image/jpeg','image/png','image/webp'].includes(f.type)){photo.value='';p.note('Pilih JPG, PNG atau WebP maksimal 16 MB.');return}
     const reader=new FileReader()
     reader.onload=()=>{if(live()&&photo.files[0]===f){preview.src=reader.result;preview.hidden=false;p.note('')}}
     reader.readAsDataURL(f)
    }
   }
   const msg=el('textarea','');msg.maxLength=360;msg.rows=3;msg.setAttribute('aria-label',photo?'Caption Polaroid':'Pesan privat');msg.placeholder=photo?'Caption opsional':'Tulis pesan pribadi…'
   const count=el('small','0 / 360 · Privat')
   msg.oninput=()=>count.textContent=msg.value.length+' / 360 · Privat'
   // Kirim tidak diaktifkan sebelum tamu memilih posisi khusus jenis titipan.
   const send=btn(isGift?'Kirim kado':'Kirim titipan',async()=>{
    if(!kindSpot(kind,spot))throw Error('Pilih posisi titipan terlebih dulu.');
    if(photo?(!photo.files[0]||photo.files[0].size>16777216):!msg.value.trim())throw Error(photo?'Pilih foto maksimal 16 MB.':'Tulis pesan terlebih dulu.')
    if(!await window.ask49('Kirim ke '+d.name+'?',slotName(spot)+' · Penerima dapat melihat nama lu dan menyimpan kiriman.','Kirim')||!live())return
    let b={op:'send',kind,token,text:msg.value,spot}
    if(photo){b=new FormData();b.append('file',photo.files[0]);b.append('kind','polaroid50');b.append('token',token);b.append('text',msg.value);b.append('spot',spot)}
    paint(await call(b));if(live())p.note(labels[kind]+' terkirim ke '+d.name+' · '+slotName(spot))
   })
   send.disabled=true;send.dataset.send57=kind;
   const cancel=btn('Batal',()=>paint(d));
   const actions=el('div','');actions.className='boardActions70';actions.append(cancel,send);
  }
  load().catch(e=>{if(live()){root.textContent=e.message;btn('Coba lagi',load);if(token)btn('Papan gue',()=>window.board50())}})
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-board50]'))window.board50()
  if(e.target.closest('[data-admin50]')&&C.S.user?.role==='owner')window.board50(undefined,true)
 })
 const token=/^snow50_([a-f0-9]{32})$/.exec(window.PUNK_CONFIG.INITIAL_ROUTE||'')?.[1]
 if(token){
  let n=0
  const timer=setInterval(()=>{if(++n>=120)clearInterval(timer);if(C.S.user?.id){clearInterval(timer);window.board50(token)}},500)
 }
})()
