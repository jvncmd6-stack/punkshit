(()=>{
 const A=window.PunkArena,C=window.PunkCore,api=window.PunkAPI;
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const title=k=>k==='sync'?'Mind Sync':'Quick Duel';
 const call=async(op,body)=>{
  if(body?.file){
   const form=new FormData();
   for(const key of ['peer','text','keep','file','audience'])form.append(key,body[key]);
   return (await api.upload('/api/moments36/upload',form)).data;
  }
  return (await (body?api.post('/api/moments36/'+op,body):api.get('/api/moments36/'+op))).data;};
 const sheet=(t,h)=>A.panel(t,h+'<p role="status"></p>');
 let items=[],owner='',stamp=0;
 function render(){
  const box=$('moments');if(!box)return;
  const stories=items.filter(i=>i.kind==='story'&&i.expires>Date.now());
  const active=items.filter(i=>i.kind!=='story'&&i.expires>Date.now()&&(!i.mine&&!i.accepted||i.accepted&&!i.done));
  const groups=new Map();
  for(const i of stories){const key=i.mine?'':i.peer;if(!groups.has(key)||!i.mine&&!i.seen&&groups.get(key).seen)groups.set(key,i)}
  window.duoCount4=active.length;
  window.renderCompact?.();
  box.hidden=false;
  box.innerHTML='<button data-new36><i>+</i>Story</button>'+(window.rings41?.()||'')+[...groups.values()].map(i=>'<button data-story36="'+i.id+'"><i class="'+(!i.seen&&!i.mine?'fresh':'')+'">'+esc((i.mine?'Gue':i.peer).slice(0,2).toUpperCase())+'</i>'+esc(i.mine?'Gue':i.peer)+'</button>').join('')+
    (active.length?'<button data-rooms36><i>'+active.length+'</i>Duo</button>':'')+'<button data-archive36><i>⌑</i>Arsip</button><button data-refresh36><i>↻</i>Perbarui</button>';
  const byId=new Map([...groups.values()].map(r=>[String(r.id),r]));
  box.querySelectorAll('[data-story36]').forEach(b=>{
   const row=byId.get(b.dataset.story36),label=row.mine?'Gue':row.peer;
   b.setAttribute('aria-label',row.mine?'Story gue':'Story @'+label+(row.seen?'':' · Baru'));
   window.storyAvatar54?.(b.querySelector('i'),row,label);
  });
 }
 async function load(){
  const uid=String(C.S.user?.id||'');
  if(!uid)return;
  const n=++stamp;
  if(owner!==uid){window.closeStory54?.();owner=uid;items=[];render()}
  const data=await call('list');
  if(n!==stamp||uid!==String(C.S.user?.id||''))return;
  items=data;render();window.refresh41?.(render);
 }
 async function submit(p,op,data,after){
  if(p.busy)return;p.busy=true;
  try{
   if(data.kind==='story')p.note(data.file?'Mengunggah dan mengolah media…':'Menerbitkan Story…');
   if(data.file)p.querySelector('video')?.pause();
   await call(op,data);
   if(p.live())after();
   if(data.kind==="story"||op==="delete")load().catch(()=>{});
  }catch(err){
   if(p.live())p.note(data.kind==='story'&&(!err.status||err.status>=500)?'Status kirim belum pasti. Draf masih di sini; cek Story sendiri sebelum kirim ulang.':err.message);
  }
  finally{p.busy=false}
 }
 window.inviteDuo4=(kind,peer)=>compose(kind,'',peer);
 function compose(kind,text='',peer=''){
  const story=kind==='story';
  const p=sheet(story?'Buat Story':title(kind),'<small>'+(story?'Tayang 24 jam. Pilih siapa yang boleh melihat.':'Undangan berlaku 30 menit. Bisa main tanpa Spark atau biaya PSC.')+'</small>'+
    (story?'<div class="storySummary55" data-story-target55 aria-live="polite"></div><label class="pick41">＋ Foto atau video<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"></label><small>16 MB · video hingga 30 detik</small><div class="preview41"></div><textarea rows="2" maxlength="280" aria-label="Isi Story" placeholder="Caption opsional atau tulis Story…"></textarea>':'<p>'+(kind==='sync'?'Pilih jawaban masing-masing. Setelah keduanya selesai, buka pilihan bersama tanpa penilaian hubungan.':'Jawab lima soal hitung yang sama. Setiap jawaban benar bernilai satu poin.')+'</p>')+
    (story?'<select aria-label="Audiens Story"><option value="single">Satu warga</option><option value="community">Semua warga</option></select>':'')+
    '<label>Username warga<input type="text" maxlength="33" placeholder="@username" autocapitalize="none"></label>'+
    (story?'<label><input type="checkbox"> Simpan ke arsip privat setelah 24 jam</label>':'')+
    '<button class="a35go">'+(story?'Bagikan Story':'Kirim ajakan')+'</button>');
  if(story)p.querySelector('textarea').value=text.slice(0,280);
  if(story){
   window.preview41(p);
   const caption=p.querySelector('textarea'),count=document.createElement('small');
   count.className='meter49';caption.after(count);
   const recipient=p.querySelector('[type=text]');
   const meter=()=>{
    const group=p.querySelector('select').value==='community';
    const target=recipient.value.trim().replace(/^@/,'');
    count.textContent=caption.value.length+' / 280 karakter';
    p.querySelector('[data-story-target55]').textContent=group?'Semua warga yang punya akses · 24 jam':target?'Pribadi untuk @'+target+' · 24 jam':'Pribadi · pilih satu warga';
   };
   recipient.addEventListener('input',meter);
   const audienceField=p.querySelector('select');
   audienceField.insertAdjacentHTML('beforebegin','<label class="audience54">Siapa yang bisa lihat?</label>');
   audienceField.id='story-audience54';p.querySelector('.audience54').htmlFor=audienceField.id;
   caption.addEventListener('input',meter);p.querySelector('select').addEventListener('change',meter);meter();
   p.querySelector('select').onchange=e=>{p.querySelector('[type=text]').parentElement.style.display=e.target.value==='community'?'none':''};
  }
  if(peer)p.querySelector('[type=text]').value=peer;
  const creator=C.S.user?.id;
  p.querySelector('.a35go').onclick=async e=>{
   const send=e.currentTarget;
   if(p.busy)return;
   const audience=p.querySelector('select')?.value||'single',all=audience==='community';
   const peer=all?'':p.querySelector('[type=text]').value.trim();
   const body={audience,peer,kind,text:p.querySelector('textarea')?.value.trim(),keep:!!p.querySelector('[type=checkbox]')?.checked};
   if(story)body.file=p.querySelector('[type=file]').files[0];
   if(!all&&!/^@?[A-Za-z0-9_]{1,32}$/.test(peer))return p.note('Masukkan @username warga yang valid.');
   if(story&&!body.text&&!body.file)return p.note('Tulis caption atau pilih media dulu.');
   send.disabled=true;
   try{
    if(story&&!await window.ask49(all?'Bagikan ke semua warga?':'Bagikan hanya untuk '+(peer.startsWith('@')?'':'@')+peer+'?',body.keep?'Tayang 24 jam. Salinan akan masuk arsip privat.':'Tayang 24 jam tanpa salinan arsip.','Bagikan'))return;
    if(!p.live()||creator!==C.S.user?.id)return;
    await submit(p,'create',body,()=>{
    if(story)sheet('Story dibagikan',all?'<p>Terlihat oleh warga selama 24 jam.</p><button data-act="shut">Selesai</button>':'<p>Hanya @'+esc(peer.replace(/^@/,''))+' dan lu yang bisa melihatnya.</p><button data-act="shut">Selesai</button>');
      else rooms();
    });
   }finally{send.disabled=false}
  };
 }
 window.writeStory36=text=>compose('story',text);
 function view(i,archived=false){
  const rows=archived?[i]:items.filter(r=>r.kind==='story'&&r.expires>Date.now()&&r.mine===i.mine&&(i.mine||r.peer===i.peer)).reverse();
  if(!rows.includes(i))return;
  C.shut();
  const viewerId=String(C.S.user?.id||'');
  window.viewer41(rows,rows.indexOf(i),async(op,b)=>{
   if(viewerId!==String(C.S.user?.id||''))throw Error('Akun berubah.');
   const result=await call(op,b);
   if(viewerId!==String(C.S.user?.id||''))throw Error('Akun berubah.');
   if(op==='seen'){const row=items.find(r=>r.id===b.id);if(row){row.seen=true;render()}}
   return result;
  },async id=>{await call('delete',{id});load().catch(()=>{})},archived);

 }
 async function archive(){
  const id=C.S.user?.id,p=sheet('Arsip privat','<div class="album49"><p class="load47">Memuat arsip…</p></div>');
  try{
   const rows=await call('archive');if(!p.live()||C.S.user?.id!==id)return;
   const area=p.querySelector('.album49');
   area.innerHTML='<div class="summary49"><small>HANYA LU</small><strong>'+rows.length+' Story di arsip</strong></div>';
   if(!rows.length)return p.note('Centang Simpan ke arsip privat saat membuat Story. Setelah 24 jam, salinannya muncul di sini.');
   if(rows.length===100)p.note('Menampilkan 100 Story terbaru.');
   const search=document.createElement('input');search.type='search';search.placeholder='Cari teks, foto, video atau tanggal';search.setAttribute('aria-label','Cari arsip Story');area.append(search);
   const entries=rows.map(r=>{
    const b=document.createElement('button'),kind=r.media==='video/mp4'?'Video':r.media?'Foto':'Teks';
    const date=new Date(r.expires-86400000).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'});
    b.innerHTML='<small>'+kind+' · '+date+'</small><b>'+esc(r.text.slice(0,64)||'Tanpa caption')+'</b>';
    b.onclick=()=>{if(id===C.S.user?.id)view(r,true)};area.append(b);
    return {b,text:(kind+' '+date+' '+r.text).toLowerCase()};
   });
   search.oninput=()=>{
    const q=search.value.trim().toLowerCase();let found=0;
    for(const {b,text} of entries){b.hidden=!text.includes(q);if(!b.hidden)found++}
    p.note(found?'':'Tidak ada Story yang cocok.');
   };
  }catch(e){if(p.live())p.note(e.message)}
 }
 async function rooms(){
  const p=sheet('Sesi Duo','<button data-tandem51 class="cover51">Capit Tandem · Ajakan &amp; sesi ›</button><h3>Quick Duel &amp; Mind Sync</h3><button data-reload>Perbarui sesi</button><div class="rooms36"></div>');
  p.querySelector('button').onclick=rooms;
  try{
   await load();if(!p.live())return;
   const area=p.querySelector('.rooms36');
   for(const r of items.filter(i=>i.kind!=='story')){
    const b=document.createElement('button');
    b.textContent=title(r.kind)+' · @'+r.peer+' · '+(r.ready?'Buka hasil':r.done?'Menunggu jawaban':r.accepted?'Main':r.mine?'Menunggu':'Ajakan masuk');
    b.onclick=()=>session(r);area.append(b);
   }
   if(!area.children.length)p.note('Belum ada sesi. Pilih Quick Duel atau Mind Sync di Arena.');
  }catch(e){if(p.live())p.note(e.message)}
 }
 function session(r){
  const p=sheet(title(r.kind),'<small>Bersama @'+esc(r.peer)+'</small><div class="rooms36"></div><button data-rooms36>Kembali ke sesi</button><button data-stop>Akhiri sesi</button>');
  const area=p.querySelector('.rooms36');
  p.querySelector('[data-stop]').onclick=async()=>{
   if(await window.ask49('Akhiri sesi Duo?','Jawaban kedua pemain akan dihapus.','Akhiri',true)&&p.live())submit(p,'delete',{id:r.id},rooms);
  };
  if(!r.accepted){
   if(r.mine)return p.note('Menunggu partner menerima ajakan. Buka lagi sesi untuk memperbarui.');
   area.innerHTML='<button class="a35go">Terima ajakan</button>';
   area.firstChild.onclick=()=>submit(p,'accept',{id:r.id},rooms);return;
  }
  area.classList.add('duo49');
  if(r.ready){
   if(!r.key){
    const same=r.me.filter((v,j)=>v===r.them[j]).length;
    area.innerHTML='<div class="summary49"><small>MIND SYNC</small><strong>'+same+' dari '+r.questions.length+' pilihan sama</strong><span>Bahan obrolan, bukan nilai hubungan.</span></div>';
   }
   if(r.key){
    const score=a=>a.filter((v,j)=>v===r.key[j]).length;
    area.innerHTML='<div class="summary49"><small>QUICK DUEL</small><strong>Lu '+score(r.me)+' · Partner '+score(r.them)+'</strong><span>'+(score(r.me)===score(r.them)?'Seri':score(r.me)>score(r.them)?'Lu menang':'Partner menang')+'</span></div>';
   }
   r.questions.forEach((q,j)=>{
    const div=document.createElement('div');
    div.className='answer49';div.dataset.same=String(r.key?r.me[j]===r.key[j]:r.me[j]===r.them[j]);
    div.innerHTML='<b>'+esc(q[0])+'</b><small>Lu · '+esc(q[1+r.me[j]])+'<br>Partner · '+esc(q[1+r.them[j]])+(r.key?'<br>Jawaban benar · '+esc(q[1+r.key[j]]):'')+'</small>';
    area.append(div);
   });return;
  }
  if(r.done)return p.note('Jawaban tersimpan. Buka hasil setelah partner selesai.');
  const answers=[];
  function step(){
   const q=r.questions[answers.length];
   if(!q){
    area.innerHTML='<b>Periksa jawaban lu</b><small>Ketuk satu jawaban untuk mengubahnya. Setelah dikirim, pilihan terkunci.</small>'+
     r.questions.map((v,i)=>'<button data-review49="'+i+'"><small>'+esc(v[0])+'</small>'+esc(v[1+answers[i]])+' ↗</button>').join('')+'<button class="a35go">Kirim 5 jawaban</button>';
    area.querySelectorAll('[data-review49]').forEach(b=>b.onclick=()=>{
     if(p.busy)return;
     const i=Number(b.dataset.review49),v=r.questions[i];
     area.innerHTML='<h3>'+esc(v[0])+'</h3>';
     v.slice(1).forEach((label,k)=>{const edit=document.createElement('button');edit.textContent=label;edit.onclick=()=>{answers[i]=k;step()};area.append(edit)});
    });
    area.querySelector('.a35go').onclick=()=>submit(p,'answer',{id:r.id,answers:answers.slice()},rooms);return;
   }
   area.innerHTML='<progress max="5" value="'+(answers.length+1)+'"></progress><small>Ronde '+(answers.length+1)+' / 5</small><h2>'+esc(q[0])+'</h2>';
   q.slice(1).forEach((v,j)=>{
    const b=document.createElement('button');b.textContent=v;
    b.onclick=()=>{answers.push(j);step()};area.append(b);
   });
  }step();
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode36)compose(b.dataset.mode36);
  if(b.hasAttribute('data-new36'))compose('story');
  if(b.dataset.duo55){
   const peer=b.dataset.duo55,id=C.S.user?.id;
   if(!id||!/^@?[A-Za-z0-9_]{1,32}$/.test(peer))return;
   const picker=sheet('Ajak main','<div class="storySummary55">Ajakan untuk '+esc(peer.startsWith('@')?peer:'@'+peer)+' · Tanpa PSC</div><button data-kind55="duel">Quick Duel · Lima soal hitung</button><button data-kind55="sync">Mind Sync · Cocokkan pilihan</button>');
   picker.querySelectorAll('[data-kind55]').forEach(choice=>choice.onclick=()=>{if(id===C.S.user?.id&&picker.live())compose(choice.dataset.kind55,'',peer)});
  }
  if(b.hasAttribute('data-rooms36'))rooms();
  if(b.hasAttribute('data-archive36'))archive();
  if(b.hasAttribute('data-refresh36'))load().catch(e=>sheet('Story','<p>'+esc(e.message)+'</p>'));
  if(b.dataset.story36){
   const row=items.find(i=>i.id===Number(b.dataset.story36));
   if(row&&row.expires>Date.now())view(row);else render();
  }
 });
 window.refresh36=load;
 setInterval(()=>{if(!document.hidden&&C.S.user&&!C.S.curApp)load().catch(()=>{})},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load().catch(()=>{})});
 window.check36=()=>{
  const id=String(C.S.user?.id||'');
  if(id===owner)return;
  window.closeStory54?.();items=[];owner='';stamp++;window.duoCount4=0;
  if($('moments'))$('moments').hidden=true;
  if(id)load().catch(()=>{});
 };
 window.reload41=()=>load().catch(()=>{});
 window.check36();
})();
