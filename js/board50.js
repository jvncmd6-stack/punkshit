(()=>{
 const C=window.PunkCore,A=window.PunkAPI,esc=v=>C.esc(String(v??''))
 const labels={surat:'✉ Surat',kado:'✦ Kado',foto:'▣ Polaroid'}
 const colors={ceri:'#bf3653',cemara:'#148275',senja:'#e09026'}
 window.board50=(token,admin=false)=>{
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
  const load=async()=>paint(await call(admin?{op:'admin'}:{op:'view',token}))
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
   root.innerHTML='<div class="scene41 winter52"><small>24 DES 2026 — 1 JAN 2027 · WIB</small><h3>'+esc(d.name)+'</h3>'+window.scene52(d.look)+'</div>'
   const mode=el('small',d.mine?'PAPAN GUE · ARSIP PRIVAT':'MODE PENGUNJUNG');mode.className='boardMode55';
   if(!d.open)el('small',d.paused?'Papan sedang dijeda.':d.phase==='soon'?'Titipan dibuka 24 Desember pukul 00.00 WIB.':'Event selesai · Arsip pribadi')
   if(d.mine){
    const edit=el('button','Hias Snowman & lihat Kristal');edit.dataset.w41='snow'
    el('small',d.visits+' pengunjung unik · '+d.items.length+' titipan pribadi')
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
     btn('Jelajahi Snowman warga ›',directory)
    }
    const rail=document.createElement('nav');rail.className='pins50';root.querySelector('.scene41').append(rail)
    el('h3','Titipan pribadi')
    if(!d.items.length)el('small',d.open?'Bagikan tautan papan untuk menerima surat, kado simbolis, atau Polaroid.':'Surat, kado simbolis dan Polaroid akan muncul di sini.')
    d.items.forEach((r,i)=>{
     const sealed=()=>{
      root.replaceChildren();
      const title=el('h3',r.kind==='kado'?'Kado tersegel':r.kind==='surat'?'Surat tertutup':'Polaroid privat');title.tabIndex=-1;title.focus?.();
      el('small','Isi titipan cuma terlihat oleh lu. Membuka tidak mengirim ulang atau menarik PSC.');
      btn(r.kind==='kado'?'Buka segel kado':r.kind==='surat'?'Buka surat':'Lihat Polaroid',async()=>{
       const item=await call({op:'read',id:r.id});if(!live()||!item)return;
       root.replaceChildren();
       const heading=el('h3',labels[item.kind]);heading.tabIndex=-1;heading.focus?.();
       el('small','Dari '+item.name+' · hanya lu');
       if(item.photo){const image=el('img','');image.alt='Polaroid dari '+item.name;image.src=item.photo}
       if(item.body)el('p',item.body).className='paper52';
       btn('Kembali ke papan',load);
       btn('Hapus titipan',async()=>{if(await window.ask49('Hapus titipan?','Isi tidak dapat dipulihkan.','Hapus',true)&&live())paint(await call({op:'remove',id:r.id}))});
      });
      btn('Kembali ke papan',load);
     };
     if(i<4){const pin=btn(labels[r.kind].split(' ')[0],sealed);pin.setAttribute('aria-label','Lihat segel '+labels[r.kind]);rail.append(pin)}
     btn(labels[r.kind]+' · '+new Date(r.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' WIB',sealed)
    })
   }else{
    el('small','Lu sedang mampir ke papan '+d.name+'. Isi titipan dan nama pengirim hanya terlihat oleh pemilik. Satu titipan per jenis; kado simbolis tanpa PSC.')
    for(const kind in labels){
     if(d.sent.includes(kind))el('p',labels[kind]+' · Terkirim')
     else if(d.open)btn(labels[kind],()=>compose(kind,d))
    }
    btn('Jelajahi Snowman warga',directory)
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
   el('h3',labels[kind]+' untuk '+d.name)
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
   const msg=el('textarea','');msg.maxLength=360;msg.rows=5;msg.placeholder=photo?'Caption opsional':'Tulis pesan pribadi…'
   const count=el('small','0 / 360 · Privat')
   msg.oninput=()=>count.textContent=msg.value.length+' / 360 · Privat'
   btn('Kirim titipan',async()=>{
    if(photo?(!photo.files[0]||photo.files[0].size>16777216):!msg.value.trim())throw Error(photo?'Pilih foto maksimal 16 MB.':'Tulis pesan terlebih dulu.')
    if(!await window.ask49('Kirim ke '+d.name+'?','Penerima dapat melihat nama lu dan menyimpan kiriman.','Kirim'))return
    let b={op:'send',kind,token,text:msg.value}
    if(photo){b=new FormData();b.append('file',photo.files[0]);b.append('kind','polaroid50');b.append('token',token);b.append('text',msg.value)}
    paint(await call(b));if(live())p.note(labels[kind]+' terkirim ke '+d.name)
   })
   btn('Batal',()=>paint(d))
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
