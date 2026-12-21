(()=>{
 const C=window.PunkCore,api=window.PunkAPI,esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const call=async(op,b={})=>{const r=await api.post('/api/winter41/'+op,b);if(['primary','chapter','remove','claim'].includes(op))window.dispatchEvent(new Event('private42'));return r.data};
 const date=t=>new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'});
 const year57=t=>new Date(t).toLocaleDateString('id-ID',{year:'numeric',timeZone:'Asia/Jakarta'});
 const published57=rows=>rows.filter(r=>r.published).sort((a,b)=>b.published-a.published||Number(b.id)-Number(a.id));
 const search57=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
 function reader57(body){
  const sections=[],wordCount=body.trim().split(/\s+/).filter(Boolean).length;
  let out='',paragraph=[];
  function flush(){if(paragraph.length){out+='<p>'+esc(paragraph.join('\n'))+'</p>';paragraph=[]}}
  for(const line of body.split(/\r?\n/)){
   const h=/^## +([^#].{0,119})$/.exec(line.trim());
   if(h){flush();const n=sections.push(h[1]);out+='<h3 tabindex="-1" id="chron57-section-'+n+'">'+esc(h[1])+'</h3>'}
   else if(!line.trim())flush();
   else paragraph.push(line);
  }
  flush();
  const contents=sections.length?'<nav class="chron57-toc" aria-label="Daftar isi"><b>Daftar isi</b>'+sections.map((h,i)=>'<button type="button" data-section57="'+(i+1)+'"><small>'+String(i+1).padStart(2,'0')+'</small>'+esc(h)+'</button>').join('')+'</nav>':'';
  return {out,contents,minutes:Math.max(1,Math.ceil(wordCount/180))};
 }
 const btn57=(label,key,id,classes='')=>'<button class="'+classes+'" data-w41="'+key+'"'+(id?' data-num="'+Number(id)+'"':'')+'>'+esc(label)+'</button>';

 async function cover62(slot,edition,live){
  if(!slot||!edition.mime)return;
  try{
   const src=await call('cover',{id:Number(edition.id)});
   if(!live())return;
   const {mime}=edition;
   if(!['image/jpeg','image/png','image/webp','video/mp4'].includes(mime)||typeof src!=='string'||!src.startsWith('data:'+mime+';base64,'))throw Error('Format sampul tidak tersedia.');
   const m=document.createElement(mime.startsWith('video')?'video':'img');
   if(mime.startsWith('video')){m.controls=true;m.playsInline=true;m.preload='metadata';m.setAttribute('aria-label','Sampul video '+edition.title);}
   else m.alt='Sampul '+edition.title;
   m.onerror=()=>{if(live())slot.textContent='Sampul belum bisa ditampilkan.'};
   m.src=src;slot.replaceChildren(m);
  }catch{if(live())slot.textContent='Sampul belum bisa ditampilkan.'}
 }

 let news;
 window.refresh41=async render=>{try{news=await call('news');render()}catch{}};
 window.rings41=()=>news?news.stories.map(r=>'<button data-w41="official" data-num="'+r.id+'"><i class="fresh">PS</i>Official</button>').join('')+(['soon','open'].includes(news.phase)?'<button data-w41="snow"><i>❄</i>Snowman</button>':''):'';
 const names={snow:'December Afterglow',profile:'Chapter & Spark',bag:'Koleksi permanen',book:'Chronicle',draft:'Meja redaksi',edit:'Ubah draf',issue:'Chronicle',preview:'Chronicle',official:'PUNKSHIT · Official'};
 async function open(key,id,flash,publishedOnly=false){
  const account=String(C.S.user?.id||'');
  if(!account)return;
  const p=window.PunkArena.panel(names[key],'<div class="w41">Memuat…</div><p role="status"></p>'),box=p.querySelector('.w41');
  const live=()=>p.live()&&account===String(C.S.user?.id||'');
  if(['snow','profile','book','draft','edit','issue'].includes(key)&&window.setInterval){
   const timer=window.setInterval(()=>{
    if(live())return;
    window.clearInterval(timer);
    box.replaceChildren();
    if(account!==String(C.S.user?.id||'')&&p.closest?.('#sh')?.classList.contains('open'))C.shut();
   },400);
  }
  const act=(selector,fn)=>{const button=box.querySelector(selector);if(button)button.onclick=async()=>{
   if(!live()||p.busy)return;
   p.busy=button.disabled=true;try{await fn()}catch(e){if(live())p.note(e.message)}finally{p.busy=button.disabled=false}
  }};
  try{
   if(key==='profile'){
    const s=await call('profile');
    if(!live())return;
    box.innerHTML='<small>Privat · Pilih satu Spark aktif untuk ditandai di sini.</small><select aria-label="Primary Spark"><option value="0">Tanpa primary</option>'+s.pairs.map(r=>'<option value="'+r.id+'" '+(r.id===s.primary?'selected':'')+'>@'+esc(r.name)+'</option>').join('')+'</select><button data-pin>Simpan primary</button>'+
    '<h3>Riwayat identitas IC</h3><input maxlength="60" aria-label="Nama IC"><textarea maxlength="360" placeholder="Catatan karakter"></textarea><button data-save>＋ Simpan Chapter privat</button>'+
    s.chapters.map(r=>'<article><small>'+date(r.created)+'</small><h3>'+esc(r.title)+'</h3><p>'+esc(r.body)+'</p><button data-del="'+r.id+'">Hapus</button></article>').join('');
    box.querySelector('input').value=C.S.user.name||'';
    act('[data-pin]',async()=>{await call('primary',{id:Number(box.querySelector('select').value)});p.note('Pilihan tersimpan.')});
    act('[data-save]',async()=>{await call('chapter',{title:box.querySelector('input').value,body:box.querySelector('textarea').value});if(p.live())open(key)});
    for(const b of box.querySelectorAll('[data-del]'))act('[data-del="'+b.dataset.del+'"]',async()=>{if(await window.ask49('Hapus Chapter?','Catatan ini akan dihapus dari akun lu.','Hapus',true)&&p.live()){await call('remove',{id:+b.dataset.del});if(p.live())open(key)}});
   }else if(key==='bag'||key==='snow'){
    const {phase,owned}=await call('bag');
    if(!live())return;
    if(key==='bag'){
     box.innerHTML='<small>Satu per akun · Tidak bisa dijual atau ditukar.</small>'+[['memory','◈','Prisma ingatan','Selesaikan Memory Rush'],['fish','≈','Pin ombak','Dapatkan ikan'],['snow','❄','Kristal senja','Klaim saat December Afterglow']].map(([k,icon,t,h])=>'<article class="prize41"><b>'+icon+'</b><div>'+t+'<small>'+(owned.includes(k)?'Dimiliki':h)+'</small></div></article>').join('');
    }else{
     const model=await call('snow49'),own=()=>live()&&account===String(model.owner);
     if(!own())return;
     model.tree ||= 'gold';
     p.classList.add('after60panel');
     p.note=t=>{const note=p.querySelector('[data-outer-note60]');if(note)note.textContent=t};
     box.classList.add('studio49','work52','after60');
     const closed=model.phase==='closed';
     const outer=p.querySelector(':scope > [role=status]');if(outer)outer.dataset.outerNote60='';
     box.innerHTML='<section data-stage59 class="field60">'+
      '<header class="afterTitle63"><div><h3>December Afterglow</h3></div><span>'+(closed?'Arsip musim dingin':'24 Des–1 Jan · WIB')+'</span></header>'+
      '<div class="scene41 winter52 vista60 globeStage63"><div class="globeVessel66"><div class="globe63"><div class="art52"></div><div class="snowfall60" aria-hidden="true"></div></div><div class="plinth63" aria-hidden="true"></div></div><button type="button" class="shakeBtn62" data-shake62 aria-label="Goyang bola salju">'+(window.shakeIcon66?.()||'')+'<span>Goyang</span></button><span class="globeStatus66" data-shake-status66 role="status"></span></div>'+
      '<div class="afterHome64" data-home64>'+(!closed?'<button type="button" class="afterPrimary64" data-tree63 aria-expanded="false">Hias pohon <span aria-hidden="true">›</span></button>':'')+
      '<div class="afterLinks64" aria-label="Pilihan Afterglow">'+(closed?'':((window.SnowWorkshop58?'<button type="button" data-forge59>Dapur Natal</button>':'')+
      '<button type="button" data-studio59 aria-expanded="false">'+(model.look?'Hias Snowman':'Rakit Snowman')+'</button>'))+
      '<button type="button" data-board52'+(closed?' class="afterPrimary64"':'')+'>'+(closed?'Arsip titipan':'Papan titipan')+'</button></div>'+
      '<p class="afterStatus64">'+(closed?'Pengiriman selesai. Buka titipan lama di arsip privat.':model.phase==='soon'?'Pengiriman titipan mulai 24 Desember, 00.00 WIB.':'Cek akses kunjungan dan pengiriman di Papan titipan.')+'</p></div>'+
      '<div class="afterEdit64" data-edit64 hidden><button type="button" data-edit-back64>‹ Afterglow</button><h4 data-edit-title64 tabindex="-1"></h4></div>'+
      '<div data-dress60 hidden><small data-note49 role="status"></small><div class="build52"></div></div>'+
      '<section class="treeShelf63" data-tree-panel63 hidden aria-label="Hias pohon"><div class="treePicks63">'+[['gold','Kuningan'],['berry','Ceri'],['frost','Es']].map(([key,label])=>'<button type="button" data-tree-style63="'+key+'" aria-pressed="'+(model.tree===key)+'">'+label+'</button>').join('')+'</div><button type="button" data-save-tree63>Simpan ornamen</button><small role="status" data-tree-note63></small></section></section>'+
      (window.SnowWorkshop58?'<section class="workshop58 forge59 afterGame63" data-workshop58 aria-label="Dapur Natal" hidden><button type="button" data-back60>‹ Afterglow</button><div data-craft60></div></section>':'')+
      '<footer class="afterFoot60">'+(model.phase==='open'?(owned.includes('snow')?'<small>Kristal Senja tersimpan.</small>':'<button data-claim>Ambil Kristal Senja</button>') :'')+'<button data-w41="bag">Koleksi ›</button></footer>';
     const dirty=window.build52(box,model,async look=>{
      if(!own())throw Error('Akun berubah.')
      const r=await call('snow49',{save:true,...look})
      if(!own()||r.owner!==model.owner)throw Error('Akun berubah.');
      model.look={...look};
     },()=>{if(own())box.querySelector('[data-note49]').textContent='✓ Tampilan tersimpan. Bisa dilihat di Papan.'});
     const openBoard=async()=>{if(((!dirty()&&!treeChanged())||await window.ask49('Buka papan?','Perubahan yang belum disimpan akan hilang.','Lanjut'))&&own())window.board50()};
     act('[data-board52]',openBoard);
     const shake=box.querySelector('[data-shake62]');if(shake)shake.onclick=()=>window.shakeGlobe62?.(box.querySelector('.globeStage63'),shake);
     const studio=box.querySelector('[data-studio59]'),forge=box.querySelector('[data-forge59]'),stage=box.querySelector('[data-stage59]'),dress=box.querySelector('[data-dress60]');
     const treeTab=box.querySelector('[data-tree63]'),treePanel=box.querySelector('[data-tree-panel63]');
     const homeActions=box.querySelector('[data-home64]'),editBar=box.querySelector('[data-edit64]'),editTitle=box.querySelector('[data-edit-title64]');
     let treeDraft=model.tree||'gold',treeBusy=false,treeEditor,ornamentsDraft=model.ornaments??null;
     const treeChanged=()=>treeDraft!==model.tree||JSON.stringify(ornamentsDraft)!==JSON.stringify(model.ornaments??null);
     if(!closed&&window.Tree67){
      const place=document.createElement('div');place.className='treeManual67';treePanel.prepend(place);
      stage.classList.add('hasTree67');
      treeEditor=window.Tree67.mount(place,treeDraft,ornamentsDraft,next=>{
       ornamentsDraft=next;treeNote.textContent='';
      },()=>own()&&!treeBusy&&!treePanel.hidden);
     }
     const treeNote=box.querySelector('[data-tree-note63]');
     const chooseTree=(key,reset=false)=>{
      treeDraft=key;if(reset)ornamentsDraft=model.ornaments??null;
      treeEditor?.set(key,ornamentsDraft);
      treePanel.querySelectorAll('[data-tree-style63]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.treeStyle63===key)));
     };
     const afterMode=mode=>{
      if(!own()||treeBusy||closed)return;
      dress.hidden=mode!=='snow';treePanel.hidden=mode!=='tree';
      stage.classList.toggle('isDressing60',mode!=='home');
      stage.dataset.mode63=mode;
      homeActions.hidden=mode!=='home';editBar.hidden=mode==='home';
      if(mode!=='home'){editTitle.textContent=mode==='tree'?'Hias pohon':'Snowman';editTitle.focus({preventScroll:true});}
      studio?.setAttribute('aria-expanded',String(mode==='snow'));
      treeTab?.setAttribute('aria-expanded',String(mode==='tree'));
      if(mode!=='tree'&&treeChanged())chooseTree(model.tree||'gold',true);
     };
     if(studio)studio.onclick=()=>afterMode('snow');
     if(treeTab)treeTab.onclick=()=>afterMode('tree');
     box.querySelector('[data-edit-back64]').onclick=async()=>{
      if(!own()||closed||treeBusy)return;
      const fromTree=stage.dataset.mode63==='tree';
      if(fromTree&&treeChanged()&&!await window.ask49('Kembali tanpa menyimpan?','Pratinjau ornamen belum tersimpan.','Kembali'))return;
      if(!own())return;
      afterMode('home');(fromTree?treeTab:studio)?.focus({preventScroll:true});
     };
     if(!closed){
      treePanel.querySelectorAll('[data-tree-style63]').forEach(b=>b.onclick=()=>{if(!treeBusy&&own()){chooseTree(b.dataset.treeStyle63);treeNote.textContent=''}});
      const saveTree=box.querySelector('[data-save-tree63]');
      saveTree.onclick=async()=>{
       if(treeBusy||!own())return;
       saveTree.disabled=treeBusy=true;treeNote.textContent='Menyimpan…';
       try{
        const payload=treeEditor?{style:treeDraft,ornaments:window.Tree67.layout(ornamentsDraft,treeDraft)}:{style:treeDraft};
        const result=await call(treeEditor?'tree67':'tree63',payload);
        if(own()&&String(result?.owner)===account){
         if(treeEditor&&!Array.isArray(result.ornaments))throw Error('Versi server belum bisa menyimpan posisi ornamen.');
         model.tree=result.tree;model.ornaments=result.ornaments??null;
         chooseTree(model.tree,true);dirty.updateTree63?.(model.tree,model.ornaments);treeNote.textContent='Ornamen tersimpan.';
        }
       }catch(e){if(own())treeNote.textContent=e.message}
       finally{saveTree.disabled=treeBusy=false}
      };
     }
     const workshop=box.querySelector('[data-workshop58]');
     if(workshop){
      const craft=box.querySelector('[data-craft60]'),back=box.querySelector('[data-back60]');
      let workshopController;
      const select=b=>{
       if(!own())return;
       if(b&&!treeBusy&&treeChanged())chooseTree(model.tree||'gold',true);
       workshop.hidden=!b;stage.hidden=b;box.classList.toggle('gameOpen63',b);
       if(b){
        back.focus({preventScroll:true});
        if(!workshopController){
         workshopController=window.SnowWorkshop58.mount(craft,v=>call('workshop58',v),{owner:account,live:own,unlocks:values=>dirty.updateWardrobe?.(values),visit:openBoard});
        }else workshopController.refresh();
       }else forge?.focus({preventScroll:true});
      };
      if(forge)forge.onclick=()=>select(true);
      back.onclick=()=>select(false);
      if(flash==='workshop58')select(true);
     }
     if(flash==='dress63'&&!closed)studio?.click();
     act('[data-claim]',async()=>{await call('claim');if(own())box.querySelector('[data-claim]').replaceWith('Kristal senja tersimpan di koleksi.')})
    }
   }else if(key==='book'){
    const {issues,staff}=await call('book');
    if(!live())return;
    const pub=published57(issues),drafts=staff?issues.filter(r=>!r.published):[],lead=pub[0];
    const older=pub.slice(1),years=[...new Set(older.map(r=>year57(r.published)))];
    box.classList.add('chron57','chron57-book');
    const row=r=>'<button class="chron57-edition" data-w41="issue" data-num="'+Number(r.id)+'"><small>'+(r.published?date(r.published):'DRAF PRIVAT')+'</small><strong>'+esc(r.title)+'</strong><span aria-hidden="true">↗</span></button>';
    box.innerHTML='<header class="chron57-mast chron62-mast"><span>PUNKSHIT.OS / PERS WARGA</span><h2>Chronicle</h2><p>Edisi resmi komunitas, bukan arsip Trace pribadi.</p></header>'+
     (lead?'<article class="chron57-feature chron62-feature"><div data-lead62 hidden></div><div class="chron62-intro"><small>EDISI TERBARU · '+date(lead.published)+'</small><h3>'+esc(lead.title)+'</h3>'+btn57('Baca edisi terbaru','issue',lead.id,'chron57-primary')+'</div></article>':'<article class="chron57-feature chron62-teaser"><small>MEJA REDAKSI</small><h3>Edisi perdana belum terbit.</h3><p>Saat redaksi menerbitkannya, sampul dan edisi lengkap akan muncul di halaman ini.</p></article>')+
     (older.length?'<details class="chron62-archive"><summary>Arsip edisi · '+older.length+' edisi sebelumnya</summary><div class="chron57-filter"><label>Judul edisi<input type="search" data-query57 placeholder="Cari judul"></label><label>Tahun terbit<select data-year57><option value="">Semua tahun</option>'+years.map(y=>'<option>'+esc(y)+'</option>').join('')+'</select></label></div><div data-list57>'+older.map(row).join('')+'</div><p role="status" data-archive57></p></details>':lead?'<details class="chron62-archive"><summary>Arsip edisi</summary><p>Belum ada edisi sebelumnya.</p></details>':'')+
     (staff?'<details class="chron57-drafts"><summary>Meja redaksi · '+drafts.length+' draf privat</summary><p>Pratinjau draf bukan publikasi. Warga tidak dapat melihat draf atau sampulnya.</p>'+btn57('Tulis draf baru','draft',0,'chron57-primary')+(drafts.length?drafts.map(row).join(''):'<p>Belum ada draf tersimpan.</p>')+'</details>':'');
    if(lead){
     // Only hydrate the published lead cover, never draft metadata on the front.
     const slot=box.querySelector('[data-lead62]');
     try{
      const issue=await call('issue',{id:Number(lead.id)});
      if(!live())return;
      if(issue.published&&issue.mime){
       slot.hidden=false;slot.className='chron62-leadCover';slot.textContent='Memuat sampul…';
       cover62(slot,issue,live);
      }
     }catch{/* Keep the issue title and link usable. */}
    }
    const q=box.querySelector('[data-query57]'),y=box.querySelector('[data-year57]');
    if(q&&y){
     const filter=()=>{
      const term=search57(q.value);let n=0;
      box.querySelectorAll('[data-list57] .chron57-edition').forEach((button,i)=>{
       button.hidden=!(search57(older[i].title).includes(term)&&(!y.value||year57(older[i].published)===y.value));
       if(!button.hidden)n++;
      });
      box.querySelector('[data-archive57]').textContent=term||y.value?(n?n+' edisi cocok.':'Tidak ada edisi yang cocok.'):'';
     };
     q.oninput=filter;y.onchange=filter;
    }
   }else if(key==='draft'||key==='edit'){
    const info=await call('book');
    if(!live())return;
    if(!info.staff)throw Error('Khusus redaksi Chronicle.');
    const current=key==='edit'?await call('issue',{id}):null;
    if(!live())return;
    if(current?.published)throw Error('Edisi yang sudah terbit tidak bisa diubah dari draf.');
    box.classList.add('chron57','chron57-editor');
    box.innerHTML='<header class="chron57-mast"><span>MEJA REDAKSI · PRIVAT</span><h2>'+(current?'Ubah draf':'Tulis edisi')+'</h2><p>Simpan dulu untuk melihat tampilan pembaca. Tidak ada yang terbit sampai lu konfirmasi.</p></header>'+
     '<label for="chron57-title">Judul<input id="chron57-title" maxlength="80" placeholder="Judul edisi"></label>'+
     '<label for="chron57-body">Isi editorial<textarea id="chron57-body" rows="8" maxlength="4000" placeholder="Tulis pengantar, lalu lanjut ke bagian berikutnya…"></textarea></label>'+
     '<p class="chron57-tip">Awali baris dengan <code>## Judul bagian</code> untuk membuat daftar isi. Satu baris kosong memisahkan paragraf.</p><p data-count57 role="status"></p>'+
     (current?'<small>Sampul draf yang sudah dipasang tetap tersimpan.</small>':'<label for="chron57-cover">Sampul opsional<input id="chron57-cover" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"></label><small>Foto atau video hingga 30 detik, maksimal 16 MB. Pastikan izin publikasi.</small><div class="preview41"></div>')+
     '<div class="chron57-nav"><button type="button" class="chron57-primary" data-save>Simpan dan pratinjau</button><button type="button" data-editor-back57>'+esc(current?'Kembali ke pratinjau':'Kembali ke arsip')+'</button></div>';
    const title=box.querySelector('#chron57-title'),body=box.querySelector('#chron57-body');
    title.value=current?.title||'';body.value=current?.body||'';
    function counts(){box.querySelector('[data-count57]').textContent=title.value.length+'/80 judul · '+body.value.length+'/4000 isi'}
    title.oninput=body.oninput=counts;counts();
    const fileInput=box.querySelector('[type=file]');
    if(fileInput)window.preview41(p);
    act('[data-editor-back57]',async()=>{
     const dirty=title.value!==(current?.title||'')||body.value!==(current?.body||'')||!!fileInput?.files[0];
     if(dirty&&!await window.ask49('Tinggalkan perubahan?', 'Judul, isi atau sampul yang belum disimpan akan hilang.', 'Tinggalkan', true))return;
     if(live())open(current?'issue':'book',id);
    });
    act('[data-save]',async()=>{
     const b={title:title.value.trim(),body:body.value.trim(),kind:'draft'},file=fileInput?.files[0];
     if(!b.title||!b.body)throw Error('Judul dan isi wajib diisi.');
     p.note('Menyimpan draf privat…');
     let num=id;
     if(current)await call('revise',{id,title:b.title,body:b.body,expectedTitle:current.title,expectedBody:current.body});
     else if(file){const form=new FormData();for(const k in b)form.append(k,b[k]);form.append('file',file);num=(await api.upload('/api/moments36/upload',form)).data}
     else num=await call('draft',b);
     if(live())open('issue',num,'Draf tersimpan. Ini pratinjau privat.');
    });
   }else{
    const r=await call('issue',{id});
    if(!live())return;
    if(key==='official'){
     if(!r.published||r.published+86400000<=Date.now())throw Error('Story sudah berakhir.');
     C.shut();
     return window.viewer41([{id,peer:'PUNKSHIT',seen:true,media:r.mime,text:r.title,expires:r.published+86400000,source:()=>open('issue',id)}],0,()=>call('cover',{id}));
    }
    const {staff,issues}=await call('book');
    if(!live())return;
    if(publishedOnly&&(!r.published||!issues.some(e=>Number(e.id)===id&&e.published)))throw Error('Edisi ini tidak tersedia untuk warga.');
    if(key==='preview'&&(!staff||r.published))throw Error('Pratinjau hanya untuk draf redaksi.');
    const pub=published57(issues),position=pub.findIndex(e=>Number(e.id)===id),reader=reader57(r.body);
    const next=position>0?pub[position-1]:null,previous=position>=0?pub[position+1]:null;
    box.classList.add('chron57','chron57-reader');
    box.innerHTML='<div class="chron57-nav">'+(key==='preview'?btn57('‹ Kembali ke draf','issue',id):btn57('‹ Chronicle','book'))+'</div>'+
     (!r.published?'<p class="chron62-private" role="status">Pratinjau privat · hanya redaksi. Edisi belum terbit.</p>':'')+
     '<header class="chron57-mast"><span>CHRONICLE · EDISI KOMUNITAS</span><h2>'+esc(r.title)+'</h2><p>'+(r.published?date(r.published):'Belum dibagikan ke warga')+' · '+reader.minutes+' menit baca</p></header>'+
     (r.mime?'<div class="preview41 chron57-cover" data-cover57 aria-label="Sampul edisi"><small>Memuat sampul…</small></div>':'')+
     reader.contents+'<article class="chron57-body">'+reader.out+'</article>'+
     (r.published&&(next||previous)?'<nav class="chron57-neighbors" aria-label="Edisi lain">'+(previous?btn57('‹ Lebih lama · '+previous.title,'issue',previous.id):'')+(next?btn57('Lebih baru · '+next.title+' ›','issue',next.id):'')+'</nav>':'')+
     (staff&&key!=='preview'?'<section class="chron57-controls"><h3>Meja redaksi</h3><div class="chron57-nav">'+(!r.published?btn57('Edit draf','edit',id)+btn57('Lihat sebagai pembaca','preview',id)+'<button class="chron57-primary" data-publish>Terbitkan ke warga</button>':'')+'<button class="chron57-danger" data-withdraw>'+(r.published?'Tarik edisi':'Hapus draf')+'</button></div></section>':'');
    box.querySelectorAll('[data-section57]').forEach(b=>b.onclick=()=>{
     const h=box.querySelector('#chron57-section-'+b.dataset.section57);h?.scrollIntoView({block:'start'});h?.focus({preventScroll:true});
    });
    if(flash)p.note(flash);
    for(const op of ['publish','withdraw'])act('[data-'+op+']',async()=>{
     const publish=op==='publish';
     const detail=publish?'Edisi muncul di arsip komunitas dan satu Official Story selama 24 jam.':r.published?'Edisi dan Official Story akan hilang dari warga. Sampul dihapus.':'Draf dan sampul dihapus; tidak ada publikasi.';
     if(!await window.ask49(publish?'Terbitkan edisi ini?':r.published?'Tarik edisi?':'Hapus draf?',r.title+' · '+detail,publish?'Terbitkan':r.published?'Tarik':'Hapus',!publish)||!live())return;
     await call(op,publish?{id,expectedTitle:r.title,expectedBody:r.body}:{id});
     if(!live())return;
     window.reload41?.();
     if(publish)open('issue',id,'Edisi terbit. Official Story tayang 24 jam.');
     else open('book');
    });
    if(r.mime)cover62(box.querySelector('[data-cover57]'),r,live);
    return true;
   }
  }catch(e){if(live()){if(box.textContent==='Memuat…')box.textContent='';p.note(e.message)}}
 }
 window.openPublishedChronicle63=id=>Number.isSafeInteger(Number(id))&&Number(id)>0?open('issue',Number(id),undefined,true):false;
 document.addEventListener('click',e=>{const b=e.target.closest('[data-w41]');if(b)open(b.dataset.w41,+b.dataset.num,b.hasAttribute?.('data-workshop-jump58')?'workshop58':b.hasAttribute?.('data-dress-jump63')?'dress63':undefined)});
})();
