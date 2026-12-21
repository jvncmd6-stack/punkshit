(()=>{
 const C=window.PunkCore,A=window.PunkAPI,esc=x=>C.esc(String(x??''))
 const date=t=>new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'})
 document.addEventListener('click',e=>{const b=e.target.closest('[data-gallery53]');if(b)window.gallery53(b.dataset.gallery53)})
 window.gallery53=(filter='all')=>{
  const me=String(C.S.user?.id||''),role=C.S.user?.role
  if(!me)return
  const p=window.PunkArena.panel('Papan Warga','<div class="gallery53"></div><p role="status"></p>')
  const root=p.querySelector('.gallery53'),q=s=>root.querySelector(s),live=()=>p.live()&&me===String(C.S.user?.id)&&role===C.S.user?.role
  const staff=['owner','admin','moderator'].includes(role);
  const scroll=p.closest('#sh')||document.getElementById('sh');
  let items=[],next=null,busy=false,detail=null,mode=filter==='review'&&staff?'review':'all',url=null,selected=null,scrollBefore=0
  const clear=()=>{if(url){URL.revokeObjectURL(url);url=null}}
  const safeMedia=(src,mime)=>typeof src==='string'&&src.startsWith('data:'+mime+';base64,')&&['image/webp','image/gif','video/mp4'].includes(mime)
  const media=(src,mime,full=false)=>safeMedia(src,mime)?mime==='video/mp4'?'<video controls playsinline preload="metadata" src="'+esc(src)+'"></video>':'<img alt="'+(full?'Media kiriman':'Pratinjau kiriman')+'" loading="lazy" src="'+esc(src)+'">':'<div class="emptyMedia53">▷<small>Video</small></div>'
  const btn=(op,label,extra='')=>'<button data-op="'+op+'" '+extra+'>'+label+'</button>'
  const guard=setInterval(()=>{if(!live()){clearInterval(guard);clear();if(p.live()){root.replaceChildren();C.shut()}}},600)
  function draw(){
   clear();detail=null
   root.innerHTML='<div class="cover51 galleryCover53"><small>PAPAN WARGA / MINI APP</small><strong>'+(mode==='review'?'Laporan Galeri':'Foto & cerita')+'</strong>'+(mode==='review'?'Tinjau kiriman yang dilaporkan. Menutup laporan tidak menghapus kiriman.':'Kiriman Galeri hanya masuk Mini App, bukan Telegram.')+'</div>'+
    '<nav class="galleryDoors55">'+btn('compose','＋ Bagikan ke Galeri')+btn('reload','Perbarui')+'</nav>'+((mode==='review')?'':'<button data-op="telegram" class="back54">Publikasi ke Telegram ›</button>')+'<nav class="filters4">'+['all','mine',...(staff?['review']:[])].map(k=>'<button data-filter="'+k+'" aria-pressed="'+(mode===k)+'">'+({all:'Terbaru',mine:'Kiriman gua',review:'Laporan'})[k]+'</button>').join('')+'</nav>'+
    '<div class="tiles53">'+(items.length?items.map(r=>'<button data-id="'+r.id+'"><div>'+media(r.thumb,'image/webp')+'</div><strong>'+esc(r.name)+'</strong><small>'+esc(r.caption||date(r.at))+'</small></button>').join(''):'<div class="empty53">'+(mode==='review'?'Tidak ada laporan aktif.':mode==='mine'?'Lu belum punya kiriman.':'Galeri masih kosong. Kirim foto pertama lu.')+'</div>')+'</div>'+
    (next?btn('more','Muat kiriman sebelumnya'):'')
  }
  async function call(op,extra={}){
   const r=await A.post('/api/gallery53',{op,...extra})
   if(!live()||r.owner!==me)throw Error('Akun berubah.')
   return r
  }
  async function list(more=false){
   const r=await call('list',{filter:mode,before:more?next:null})
   items=more?items.concat(r.items):r.items;next=r.next;draw()
  }
  async function view(id){
   clear()
   const {item:r}=await call('detail',{id});detail=r
   root.innerHTML=btn('back','‹ Galeri','class="back54"')+'<article class="detail53"><header><b>'+esc(r.name)+'</b><small>'+date(r.at)+'</small></header>'+
    media(r.src,r.mime,true)+'<p>'+esc(r.caption||'Tanpa keterangan')+'</p></article>'+
    (r.mine?'':'<div class="galleryActions54">'+btn('heart',r.hearted?'♥ Diapresiasi':'♡ Apresiasi','aria-pressed="'+!!r.hearted+'"')+'</div>'+
    (r.reported?'<p>Laporan lu sudah diterima.</p>':'<details><summary>Laporkan kiriman</summary><label>Alasan laporan <select data-reason><option value="">Pilih alasan</option><option value="privasi">Privasi</option><option value="konten">Konten melanggar aturan</option><option value="spam">Spam</option></select></label>'+btn('report','Kirim laporan')+'</details>'))+
    (r.reports?.length?'<p>'+r.reports.map(s=>esc(s.reason)+' · '+s.n).join(' / ')+'</p>'+btn('dismiss','Tutup laporan'):'')+
    (r.remove?btn('remove','Hapus dari galeri'):'')
  }
  function compose(){
   clear()
   root.innerHTML=btn('back','‹ Galeri','class="back54"')+'<div class="cover51 galleryCover53"><strong>Bagikan momen</strong>Hanya tayang di galeri Markas. Tidak dikirim otomatis ke grup atau channel.</div><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/webm,video/mp4" aria-label="Pilih media"><div class="preview53">Pilih media · Maks. 10 MB. Video maks. 30 detik.</div><label for="cap53">Keterangan <output>0/90</output></label><textarea id="cap53" maxlength="90" rows="3" placeholder="Cerita di baliknya"></textarea>'+btn('publish','Terbitkan di Markas','disabled')+'<small>Warga dapat melihat dan menyimpan kiriman. Minta izin orang yang ada di media.</small>'
   const f=q('input'),cap=q('textarea')
   cap.oninput=()=>q('output').textContent=cap.value.length+'/90'
   f.onchange=()=>{
    clear();const file=f.files[0],ok=file&&file.size>0&&file.size<=10485760&&['image/jpeg','image/png','image/webp','image/gif','video/webm','video/mp4'].includes(file.type)
    q('[data-op=publish]').disabled=!ok
    if(!ok){q('.preview53').textContent='Pilih media yang didukung, maksimal 10 MB.';f.value='';return}
    url=URL.createObjectURL(file)
    q('.preview53').replaceChildren()
    const el=document.createElement(file.type.startsWith('video')?'video':'img');el.src=url
    if(el.tagName==='VIDEO'){el.controls=true;el.playsInline=true}else el.alt=file.name
    q('.preview53').append(el);p.note('')
   }
  }
  root.onclick=async e=>{
   const b=e.target.closest('button');if(!b||busy||!live()||b.disabled)return
   const op=b.dataset.op
   if(op==='telegram'){C.shut();C.openApp('meme');return}
   if(op==='compose'){selected=null;scrollBefore=scroll?.scrollTop||0;compose();p.note('');return}
   busy=true;b.disabled=true;
   if(op==='back'&&(q('input[type=file]')?.files?.length||q('textarea')?.value.trim())){
    const discard=await window.ask49('Buang draf Galeri?','Media dan keterangan belum terbit.','Buang draf',true)
    if(!discard||!live()){busy=b.disabled=false;return}
   }
   if(op==='back'&&items.length){
    draw();if(scroll)scroll.scrollTop=scrollBefore;if(selected!==null)q('[data-id="'+selected+'"]')?.focus({preventScroll:true});
    p.note('');busy=b.disabled=false;return
   }
   p.note('Memproses…')
   try{
    if(b.dataset.filter){const old=mode;mode=b.dataset.filter;try{await list();selected=null;scrollBefore=0}catch(e){mode=old;throw e}}
    else if(b.dataset.id){selected=Number(b.dataset.id);scrollBefore=scroll?.scrollTop||0;await view(selected);if(scroll)scroll.scrollTop=0;q('[data-op=back]')?.focus({preventScroll:true})}
    else if(op==='reload'||op==='back')await list()
    else if(op==='more')await list(true)
    else if(op==='publish'){
     const f=q('input'),cap=q('textarea'),file=f.files[0]
     if(!file)return
     f.disabled=cap.disabled=true
     try{
      if(!await window.ask49('Terbitkan momen?', 'Kiriman terlihat oleh warga Markas yang memiliki akses.','Terbitkan')||!live())return
      const fd=new FormData();fd.append('file',file);fd.append('caption',cap.value)
      const r=await A.upload('/api/gallery53/upload',fd)
      if(!live()||r.owner!==me)return
      mode='mine';items=[];next=null;selected=r.id;try{await view(r.id);p.note('Kiriman berhasil diterbitkan.')}catch{if(live()){clear();root.innerHTML='<p>Kiriman sudah tersimpan.</p>'+btn('reload','Lihat kiriman gua');p.note('Detail belum berhasil dimuat. Jangan unggah ulang.')}}return
     }finally{f.disabled=cap.disabled=false}
    }else if(op==='heart'){await call('heart',{id:detail.id,on:!detail.hearted});await view(detail.id)}
    else if(op==='report'){const reason=q('[data-reason]').value;if(!reason)throw Error('Pilih alasan laporan.');await call('report',{id:detail.id,reason});await view(detail.id)}
    else if(op==='dismiss'){if(await window.ask49('Tutup laporan?','Kiriman tetap terlihat dan laporan aktif untuk kiriman ini ditutup.','Tutup laporan')&&live()){await call('dismiss',{id:detail.id});await list();p.note('Laporan ditutup. Kiriman tetap ada.')}return}
    else if(op==='remove'){if(await window.ask49('Hapus kiriman?', 'Media, apresiasi, dan laporan kiriman di galeri dihapus.','Hapus',true)&&live()){await call('remove',{id:detail.id});await list()}}
    if(live())p.note('')
   }catch(err){if(live()){p.note(err.message);if(!root.children.length)root.innerHTML=btn('reload','Coba lagi')}}
   finally{busy=false;b.disabled=false}
  }
  list().catch(e=>{if(live()){p.note(e.message);root.innerHTML=btn('reload','Coba lagi')}})
 }
})()
