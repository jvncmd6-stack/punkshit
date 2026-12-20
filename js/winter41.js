(()=>{
 const C=window.PunkCore,api=window.PunkAPI,esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const call=async(op,b={})=>{const r=await api.post('/api/winter41/'+op,b);if(['primary','chapter','remove','claim'].includes(op))window.dispatchEvent(new Event('private42'));return r.data};
 const date=t=>new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
 let news;
 window.refresh41=async render=>{try{news=await call('news');render()}catch{}};
 window.rings41=()=>news?news.stories.map(r=>'<button data-w41="official" data-num="'+r.id+'"><i class="fresh">PS</i>Official</button>').join('')+(['soon','open'].includes(news.phase)?'<button data-w41="snow"><i>❄</i>Snowman</button>':''):'';
 const names={snow:'December Afterglow',profile:'Chapter & Spark',bag:'Koleksi permanen',book:'Chronicle',draft:'Meja redaksi',issue:'Chronicle',official:'PUNKSHIT · Official'};
 async function open(key,id){
  const p=window.PunkArena.panel(names[key],'<div class="w41">Memuat…</div><p role="status"></p>'),box=p.querySelector('.w41');
  const act=(selector,fn)=>{const button=box.querySelector(selector);if(button)button.onclick=async()=>{
   button.disabled=true;try{await fn()}catch(e){p.note(e.message)}finally{button.disabled=false}
  }};
  try{
   if(key==='profile'){
    const s=await call('profile');
    box.innerHTML='<small>Privat · Pilih satu Spark aktif untuk ditandai di sini.</small><select aria-label="Primary Spark"><option value="0">Tanpa primary</option>'+s.pairs.map(r=>'<option value="'+r.id+'" '+(r.id===s.primary?'selected':'')+'>@'+esc(r.name)+'</option>').join('')+'</select><button data-pin>Simpan primary</button>'+
    '<h3>Riwayat identitas IC</h3><input maxlength="60" aria-label="Nama IC"><textarea maxlength="360" placeholder="Catatan karakter"></textarea><button data-save>＋ Simpan Chapter privat</button>'+
    s.chapters.map(r=>'<article><small>'+date(r.created)+'</small><h3>'+esc(r.title)+'</h3><p>'+esc(r.body)+'</p><button data-del="'+r.id+'">Hapus</button></article>').join('');
    box.querySelector('input').value=C.S.user.name||'';
    act('[data-pin]',async()=>{await call('primary',{id:Number(box.querySelector('select').value)});p.note('Pilihan tersimpan.')});
    act('[data-save]',async()=>{await call('chapter',{title:box.querySelector('input').value,body:box.querySelector('textarea').value});if(p.live())open(key)});
    for(const b of box.querySelectorAll('[data-del]'))act('[data-del="'+b.dataset.del+'"]',async()=>{if(await window.ask49('Hapus Chapter?','Catatan ini akan dihapus dari akun lu.','Hapus',true)&&p.live()){await call('remove',{id:+b.dataset.del});if(p.live())open(key)}});
   }else if(key==='bag'||key==='snow'){
    const {phase,owned}=await call('bag');
    if(key==='bag'){
     box.innerHTML='<small>Satu per akun · Tidak bisa dijual atau ditukar.</small>'+[['memory','◈','Prisma ingatan','Selesaikan Memory Rush'],['fish','≈','Pin ombak','Dapatkan ikan'],['snow','❄','Kristal senja','Klaim saat December Afterglow']].map(([k,icon,t,h])=>'<article class="prize41"><b>'+icon+'</b><div>'+t+'<small>'+(owned.includes(k)?'Dimiliki':h)+'</small></div></article>').join('');
    }else{
     const model=await call('snow49'),own=()=>p.live()&&String(C.S.user?.id)===String(model.owner);
     if(!own())return;
     const look=model.look||{scarf:'ceri',hat:'kupluk'},locked=model.phase==='closed';
     const choices=(k,items)=>'<fieldset><legend>'+(k==='hat'?'Topi':'Syal')+'</legend>'+items.map(v=>'<button data-look49="'+k+'" value="'+v+'" '+(locked?'disabled':'')+'>'+v+'</button>').join('')+'</fieldset>';
     box.classList.add('studio49');
     box.innerHTML='<div class="scene41"><small>24 DES 2026 — 1 JAN 2027 · WIB</small><h3>Build a Snowman</h3><div class="snow47" aria-hidden="true"><i></i><b></b></div></div>'+
      choices('scarf',['ceri','cemara','senja'])+choices('hat',['kupluk','silinder','tanpa'])+
      (locked?'': '<button class="a35go" data-save49>Simpan ke akun</button>')+
      '<small data-note49 role="status"></small>'+
      (phase==='open'?'<p>Titipkan kabar atau pilih satu hadiah buat teman lu.</p><button data-open-post-office>Tinggalkan surat</button><button data-open-gift-studio>Taruh kado</button>'+(owned.includes('snow')?'<small>Kristal senja tersimpan.</small>':'<button data-claim>❄ Ambil Kristal senja · Gratis</button>'):'<p>'+(phase==='soon'?'Dibuka 24 Desember pukul 00.00 WIB.':'Event sudah selesai.')+'</p>')+'<button data-board50>Buka papan &amp; arsip pribadi ↗</button><button data-w41="bag">Lihat koleksi</button>';
     const notice=box.querySelector('[data-note49]'), buttons=box.querySelectorAll('[data-look49]');
     function paint(msg){
      box.dataset.hat=look.hat;
      box.style.setProperty('--scarf',{ceri:'#b5314b',cemara:'#188376',senja:'#dc801d'}[look.scarf]);
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(look[b.dataset.look49]===b.value)));
      notice.textContent=msg;
     }
     paint(model.look?'Desain pribadi tersimpan.':locked?'Event telah selesai.':'Pilih aksesori. Hanya lu yang bisa melihat desain ini.');
     buttons.forEach(b=>b.onclick=()=>{look[b.dataset.look49]=b.value;paint('Perubahan belum disimpan.')});
     act('[data-save49]',async()=>{
      if(!own())return;
      buttons.forEach(b=>b.disabled=true);
      try{
       const saved=await call('snow49',{save:true,...look});
       if(own()&&saved.owner===model.owner)paint('Tersimpan · '+saved.look.hat+' dan syal '+saved.look.scarf);
      }finally{buttons.forEach(b=>b.disabled=false)}
     });
     act('[data-claim]',async()=>{await call('claim');if(p.live())open(key)});
    }
   }else if(key==='book'){
    const {issues,staff}=await call('book');
    if(!p.live())return;
    const pub=issues.filter(r=>r.published).sort((a,b)=>b.published-a.published);
    const drafts=issues.filter(r=>!r.published),lead=pub[0];
    box.classList.add('press48');
    const row=(r,i)=>'<button class="edition48 '+(r===lead?'lead48':'')+'" data-w41="issue" data-num="'+Number(r.id)+'"><small>'+(r.published?(i===0?'EDISI TERBARU':'EDISI '+String(pub.length-i).padStart(2,'0'))+' · '+date(r.published):'DRAF REDAKSI')+'</small><strong>'+esc(r.title)+'</strong>'+(r===lead?'<span>Baca edisi ↗</span>':'')+'</button>';
    box.innerHTML='<div class="scene48 pressArt48"><small>PUNKSHIT · PERS WARGA</small><strong>Chronicle</strong><span>'+pub.length+' edisi terbit</span></div>'+
      (staff?'<button data-w41="draft">＋ Tulis edisi</button>':'')+
      (issues.length?'<input type="search" aria-label="Cari judul edisi" placeholder="Cari judul edisi">':'')+
      (pub.length?pub.map(row).join(''):'<p class="quiet48">Redaksi belum menerbitkan edisi. Terbitan baru akan muncul di Kabar.</p>')+
      (drafts.length?'<details><summary>Draf redaksi · '+drafts.length+'</summary>'+drafts.map(row).join('')+'</details>':'')+
      '<p class="quiet48" hidden data-none48>Judul itu belum ditemukan. Coba kata lain.</p>';
    const q=box.querySelector('input');
    if(q)q.oninput=()=>{
     let found=0;const term=q.value.toLowerCase().trim();
     box.querySelectorAll('[data-num]').forEach(b=>{b.hidden=!b.querySelector('strong').textContent.toLowerCase().includes(term);if(!b.hidden)found++});
     const group=box.querySelector('details');
     if(group){group.hidden=!group.querySelector('[data-num]:not([hidden])');group.open=!!term&&!group.hidden}
     box.querySelector('[data-none48]').hidden=!!found;
    };
   }else if(key==='draft'){
    box.innerHTML='<input type="text" maxlength="80" placeholder="Judul edisi"><textarea rows="6" maxlength="4000" placeholder="Isi editorial"></textarea><small>Sampul Official · Foto atau video ≤30 detik · 16 MB. Pastikan izin publikasi.</small><input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"><div class="preview41"></div><button data-save>Simpan dan pratinjau</button>';
    window.preview41(p);
    act('[data-save]',async()=>{
     const b={title:box.querySelector('input').value,body:box.querySelector('textarea').value,kind:'draft'},file=box.querySelector('[type=file]').files[0];
     let num;
     if(file){const form=new FormData();for(const k in b)form.append(k,b[k]);form.append('file',file);num=(await api.upload('/api/moments36/upload',form)).data}
     else num=await call('draft',b);
     if(p.live())open('issue',num);
    });
   }else{
    const r=await call('issue',{id});
    if(!p.live())return;
    if(key==='official'){
     if(!r.published||r.published+86400000<=Date.now())throw Error('Story sudah berakhir.');
     C.shut();
     return window.viewer41([{id,peer:'PUNKSHIT',seen:true,media:r.mime,text:r.title,expires:r.published+86400000,source:()=>open('issue',id)}],0,()=>call('cover',{id}));
    }
    const {staff}=await call('book');
    if(!p.live())return;
    box.classList.add('article48');
    box.innerHTML='<div class="scene48 pressArt48"><small>PUNKSHIT · CHRONICLE</small><strong>'+(r.published?'Edisi resmi':'Draf')+'</strong></div><small>'+(r.published?date(r.published):'Draf privat redaksi')+'</small><h3>'+esc(r.title)+'</h3><div class="preview41"></div><p>'+esc(r.body)+'</p>'+(staff?(!r.published?'<button data-publish>Terbitkan + Official Story 24 jam</button>':'')+'<button data-withdraw>Tarik edisi</button>':'')+'<button data-w41="book">Semua edisi</button>';
    for(const op of ['publish','withdraw'])act('[data-'+op+']',async()=>{if(!await window.ask49(op==='publish'?'Terbitkan untuk seluruh warga?':'Tarik edisi dan hapus sampul?',r.title,op==='publish'?'Terbitkan':'Tarik',op!=='publish')||!p.live())return;await call(op,{id});window.reload41();if(p.live())open('book')});
    if(r.mime){const m=document.createElement(r.mime.startsWith('video')?'video':'img');m.controls=m.playsInline=true;m.src=await call('cover',{id});box.querySelector('.preview41').append(m)}
   }
  }catch(e){if(p.live()){if(box.textContent==='Memuat…')box.textContent='';p.note(e.message)}}
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-w41]');if(b)open(b.dataset.w41,+b.dataset.num)});
})();
