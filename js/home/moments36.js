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
 const duoDrafts57=new Map();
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
  if(owner!==uid){window.closeStory54?.();duoDrafts57.clear();owner=uid;items=[];render()}
  const data=await call('list');
  if(n!==stamp||uid!==String(C.S.user?.id||''))return;
  items=data;
  const openIds=new Set(items.filter(i=>i.kind!=='story'&&i.accepted&&!i.done&&i.expires>Date.now()).map(i=>i.id));
  for(const key of duoDrafts57.keys())if(!openIds.has(key))duoDrafts57.delete(key);
  render();window.refresh41?.(render);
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
  const actor=String(C.S.user?.id||'');
  if(!actor)return;
  const tandemRequest=Promise.resolve().then(()=>api.post('/api/tandem51',{op:'list'})).then(r=>r.data,()=>null);
  const p=sheet('Sesi Duo','<div class="duo57-intro"><p>Main untuk dua akun, tanpa biaya PSC atau syarat Spark.</p><button type="button" data-mode36="duel">Mulai Quick Duel · Adu hitung</button><button type="button" data-mode36="sync">Mulai Mind Sync · Cocokkan pilihan</button><button type="button" data-tandem51>Capit Tandem · Ajakan &amp; sesi</button><button type="button" data-reload>Perbarui sesi</button></div><div class="rooms36 duo57"></div>');
  const reload=p.querySelector('[data-reload]');if(reload)reload.onclick=rooms;
  try{
   const [moments,tandem]=await Promise.allSettled([load(),tandemRequest]);
   if(!p.live()||actor!==String(C.S.user?.id||''))return;
   const area=p.querySelector('.rooms36');
   const data=tandem.status==='fulfilled'&&String(tandem.value?.owner)===actor?tandem.value:null;
   const teams=data&&Array.isArray(data.items)?data.items.filter(row=>['invite','x','y','done'].includes(row.phase)&&typeof row.id==='string'):[];
   const rows=(moments.status==='fulfilled'?items:[]).filter(i=>i.kind!=='story'&&i.expires>Date.now()).map(row=>({...row,gameTitle:title(row.kind)}));
   for(const row of teams){
    rows.push({id:row.id,kind:'tandem',gameTitle:'Capit Tandem',peer:String(row.peer||'Warga').replace(/^@/,''),mine:row.phase==='invite'?!row.mine:Boolean(row.mine),accepted:row.phase!=='invite',done:row.phase==='done'||!row.mine&&row.phase!=='invite',ready:row.phase==='done'});
   }
   const buckets=[
    ['Butuh tindakan',rows.filter(r=>!r.accepted&&!r.mine||r.accepted&&!r.done)],
    ['Menunggu partner',rows.filter(r=>r.mine&&!r.accepted||r.done&&!r.ready)],
    ['Hasil siap',rows.filter(r=>r.ready)]
   ];
   for(const [label,sessions] of buckets){
    if(!sessions.length)continue;
    const h=document.createElement('h3');h.textContent=label;area.append(h);
    for(const r of sessions){
     const b=document.createElement('button');b.type='button';b.className='duoSession57';
     const status=r.ready?'Buka hasil':r.done?(r.kind==='tandem'?'Menunggu giliran':'Cek hasil'):r.accepted?'Giliran lu':r.mine?'Cek ajakan':'Lihat ajakan';
     b.textContent=r.gameTitle+' · '+(r.kind==='tandem'?'':'@')+r.peer+' · '+status;
     b.onclick=()=>{if(p.live()&&actor===String(C.S.user?.id||'')){if(r.kind==='tandem')window.tandem51?.(r.id);else session(r)}};area.append(b);
    }
   }
   const incomplete=!data||moments.status==='rejected';
   if(incomplete)p.note('Sebagian daftar belum termuat. Coba perbarui atau buka permainan langsung.');
   else if(!rows.length)p.note('Belum ada sesi aktif. Pilih permainan, undang warga, lalu tunggu dia menerima.');
  }catch(e){if(p.live())p.note(e.message)}
 }
 function session(r){
  const actor=String(C.S.user?.id||'');
  if(!actor||Date.now()>=r.expires)return rooms();
  const clock=new Date(r.expires).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'});
  const p=sheet(title(r.kind),'<div class="duo57-intro"><small>Bersama @'+esc(r.peer)+' · Hingga '+esc(clock)+' WIB</small></div><div class="rooms36 duo49 duo57"></div><button type="button" data-rooms36>Kembali ke sesi</button><button type="button" data-stop>Akhiri sesi</button>');
  const area=p.querySelector('.rooms36');
  const sameOwner=()=>actor===String(C.S.user?.id||'');
  const live=()=>p.live()&&sameOwner();
  const available=()=>{
   if(!live()||p.busy)return false;
   if(Date.now()>=r.expires){p.note('Sesi ini habis. Kembali ke daftar untuk ajak ronde baru.');return false}
   return true;
  };
  function button(text,fn,klass=''){
   const b=document.createElement('button');b.type='button';b.className=klass;b.textContent=text;
   b.onclick=()=>{if(available())return fn()};area.append(b);return b;
  }
  async function refresh(){
   if(!available())return;
   p.busy=true;p.note('Mengecek sesi…');
   try{
    const rows=await call('list');if(!live())return;
    const current=rows.find(x=>x.id===r.id&&x.kind===r.kind&&x.peer===r.peer);
    if(current&&Date.now()<current.expires)session(current);
    else{area.replaceChildren();p.note('Sesi sudah berakhir atau partner tidak lagi tersedia.')}
   }catch(e){if(live())p.note(e.message)}
   finally{p.busy=false}
  }
  p.querySelector('[data-stop]').onclick=async()=>{
   if(!available())return;
   p.busy=true;
   let yes=false;
   try{yes=await window.ask49('Akhiri sesi Duo?','Sesi tidak bisa dilanjutkan. Jawaban kedua pemain akan dihapus.','Akhiri',true)}
   finally{p.busy=false}
   if(yes&&available())submit(p,'delete',{id:r.id},()=>{duoDrafts57.delete(r.id);rooms()});
  };
  if(!r.accepted){
   area.innerHTML='<div class="summary49"><small>'+title(r.kind)+'</small><strong>'+(r.mine?'Ajakan sudah terkirim':'Lu diajak main')+'</strong><span> Jawaban baru bisa diisi setelah undangan diterima.</span></div>';
   if(r.mine)button('Cek apakah partner sudah terima',refresh);
   else button('Terima & mulai',()=>submit(p,'accept',{id:r.id},()=>queueMicrotask(()=>{if(live())refresh()})),'a35go');
   return;
  }
  if(r.ready){
   duoDrafts57.delete(r.id);
   const sync=!r.key,matches=r.me.filter((v,j)=>v===r.them[j]).length;
   const score=a=>a.filter((v,j)=>v===r.key[j]).length;
   const outcome=sync?matches+' dari '+r.questions.length+' pilihan sama':'Lu '+score(r.me)+' · Partner '+score(r.them);
   const desc=sync?(matches===5?'Kali ini kalian satu frekuensi.':'Pilih satu jawaban yang beda buat dibahas bareng.'):(score(r.me)===score(r.them)?'Seri':score(r.me)>score(r.them)?'Lu menang':'Partner menang');
   area.innerHTML='<div class="summary49"><small>'+title(r.kind)+'</small><strong>'+outcome+'</strong><span>'+desc+'</span></div>'+
    (sync?'<p class="duoNote57">Ini pembuka obrolan, bukan penilaian hubungan. Hasil ini tidak otomatis dibagikan.</p>':'<p class="duoNote57">Satu poin per jawaban benar. Tidak ada perubahan saldo PSC.</p>');
   r.questions.forEach((q,j)=>{
    const div=document.createElement('div'),same=sync?r.me[j]===r.them[j]:r.me[j]===r.key[j];
    div.className='answer49';div.dataset.same=String(same);
    div.innerHTML='<small>RONDE '+(j+1)+' · '+(sync?(same?'Pilihan sama':'Pilihan berbeda'):(same?'Tepat':'Belum tepat'))+'</small><b>'+esc(q[0])+'</b><small>Lu · '+esc(q[1+r.me[j]])+'<br>Partner · '+esc(q[1+r.them[j]])+(r.key?'<br>Yang tepat · '+esc(q[1+r.key[j]]):'')+'</small>';
    area.append(div);
   });
   button('Ajak ronde baru',()=>compose(r.kind,'',r.peer),'a35go');return;
  }
  if(r.done){
   duoDrafts57.delete(r.id);
   area.innerHTML='<div class="summary49"><small>TERKUNCI</small><strong>Jawaban lu tersimpan</strong><span>Hasil terbuka setelah partner menyelesaikan lima ronde. Lu bisa keluar lalu cek lagi sebelum sesi habis.</span></div>';
   button('Cek apakah hasil sudah siap',refresh,'a35go');return;
  }
  const total=r.questions.length;
  const answers=duoDrafts57.get(r.id)||Array(total).fill(null);
  duoDrafts57.set(r.id,answers);
  if(duoDrafts57.size>24)duoDrafts57.delete(duoDrafts57.keys().next().value);
  function focusHeading(){area.querySelector('h3')?.focus?.({preventScroll:true})}
  function review(){
   if(answers.some(v=>v===null)){round(answers.indexOf(null));return}
   area.innerHTML='<h3 tabindex="-1">Periksa pilihan lu</h3><small>Setelah dikirim, lima pilihan terkunci. Ketuk ronde untuk mengubahnya.</small><div data-duo-reviews57></div>';
   const list=area.querySelector('[data-duo-reviews57]');
   r.questions.forEach((q,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=(i+1)+'. '+q[0]+' · '+q[1+answers[i]];
    b.onclick=()=>{if(available())round(i,true)};list.append(b);
   });
   button('Kunci dan kirim '+total+' jawaban',async()=>{
    p.busy=true;
    let yes=false;
    try{yes=await window.ask49('Kunci jawaban?','Pilihan tidak dapat diedit setelah terkirim. Hasil baru terlihat setelah partner juga mengirim.','Kirim jawaban')}
    finally{p.busy=false}
    if(!yes||!available())return;
    p.note('Menyimpan jawaban…');
    await submit(p,'answer',{id:r.id,answers:answers.slice()},()=>{
     duoDrafts57.delete(r.id);
     // submit releases its busy flag after this callback returns.
     queueMicrotask(()=>{if(live())refresh()});
    });
   },'a35go');
   button('Cek status sesi',refresh);
   focusHeading();
  }
  function round(i,editing=false){
   if(i>=total)return review();
   const q=r.questions[i];
   area.innerHTML='<div class="duoRound57"><small>RONDE '+(i+1)+' / '+total+'</small><progress max="'+total+'" value="'+answers.filter(x=>x!==null).length+'" aria-label="Ronde dijawab"></progress><h3 tabindex="-1">'+esc(q[0])+'</h3></div>';
   const choices=q.slice(1).map((text,j)=>button(String.fromCharCode(65+j)+'. '+text,()=>{
    answers[i]=j;options();
   },'quizOption57'));
   const next=button(editing?'Simpan pilihan dan kembali':i+1===total?'Periksa jawaban':'Lanjut',()=>editing?review():round(i+1),'a35go');
   if(!editing&&i>0)button('Ronde sebelumnya',()=>round(i-1));
   if(!editing&&answers.every(v=>v!==null)&&i+1!==total)button('Lihat semua pilihan',review);
   function options(){
    choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(answers[i]===j)));
    next.disabled=answers[i]===null;
   }
   options();focusHeading();
  }
  const first=answers.indexOf(null);
  if(first<0)review();else round(first);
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
  window.closeStory54?.();duoDrafts57.clear();items=[];owner='';stamp++;window.duoCount4=0;
  if($('moments'))$('moments').hidden=true;
  if(id)load().catch(()=>{});
 };
 window.reload41=()=>load().catch(()=>{});
 window.check36();
})();
