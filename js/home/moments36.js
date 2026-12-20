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
  for(const i of stories){const key=i.mine?'':i.peer;if(!groups.has(key)||i.mine||!i.seen||groups.get(key).seen)groups.set(key,i)}
  window.duoCount4=active.length;
  window.renderCompact?.();
  box.hidden=false;
  box.innerHTML='<button data-new36><i>+</i>Story</button>'+(window.rings41?.()||'')+[...groups.values()].map(i=>'<button data-story36="'+i.id+'"><i class="'+(!i.seen&&!i.mine?'fresh':'')+'">'+esc((i.mine?'Gue':i.peer).slice(0,2).toUpperCase())+'</i>'+esc(i.mine?'Gue':i.peer)+'</button>').join('')+
    (active.length?'<button data-rooms36><i>'+active.length+'</i>Duo</button>':'')+'<button data-archive36><i>⌑</i>Arsip</button><button data-refresh36><i>↻</i>Perbarui</button>';
 }
 async function load(){
  const uid=String(C.S.user?.id||'');
  if(!uid)return;
  const n=++stamp;
  if(owner!==uid){owner=uid;items=[];render()}
  const data=await call('list');
  if(n!==stamp||uid!==String(C.S.user?.id||''))return;
  items=data;render();window.refresh41?.(render);
 }
 async function submit(p,op,data,after){
  if(p.busy)return;p.busy=true;
  try{
   if(data.file){p.querySelector('video')?.pause();p.note('Mengolah media…')}
   await call(op,data);
   if(p.live())after();
   if(data.kind==="story"||op==="delete")load().catch(()=>{});
  }catch(err){if(p.live())p.note(err.message)}
  finally{p.busy=false}
 }
 window.inviteDuo4=(kind,peer)=>compose(kind,'',peer);
 function compose(kind,text='',peer=''){
  const story=kind==='story';
  const p=sheet(story?'Buat Story':title(kind),'<small>'+(story?'Tayang 24 jam. Pilih siapa yang boleh melihat.':'Undangan berlaku 30 menit. Bisa main tanpa Spark atau biaya PSC.')+'</small>'+
    (story?'<label class="pick41">＋ Foto atau video<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"></label><small>16 MB · video hingga 30 detik</small><div class="preview41"></div><textarea rows="2" maxlength="280" aria-label="Isi Story" placeholder="Caption opsional atau tulis Story…"></textarea>':'<p>'+(kind==='sync'?'Pilih jawaban masing-masing. Setelah keduanya selesai, buka pilihan bersama tanpa penilaian hubungan.':'Jawab lima soal hitung yang sama. Setiap jawaban benar bernilai satu poin.')+'</p>')+
    (story?'<select aria-label="Audiens Story"><option value="single">Satu warga</option><option value="community">Semua warga</option></select>':'')+
    '<label>Username warga<input type="text" maxlength="33" placeholder="@username" autocapitalize="none"></label>'+
    (story?'<label><input type="checkbox"> Simpan ke arsip privat setelah 24 jam</label>':'')+
    '<button class="a35go">'+(story?'Bagikan Story':'Kirim ajakan')+'</button>');
  if(story)p.querySelector('textarea').value=text.slice(0,280);
  if(story){
   window.preview41(p);
   p.querySelector('select').onchange=e=>{p.querySelector('[type=text]').parentElement.style.display=e.target.value==='community'?'none':''};
  }
  if(peer)p.querySelector('[type=text]').value=peer;
  p.querySelector('.a35go').onclick=()=>{
   const audience=p.querySelector('select')?.value||'single',all=audience==='community';
   const peer=all?'':p.querySelector('[type=text]').value.trim();
   const body={audience,peer,kind,text:p.querySelector('textarea')?.value.trim(),keep:!!p.querySelector('[type=checkbox]')?.checked};
   if(story)body.file=p.querySelector('[type=file]').files[0];
   if(!all&&!peer||story&&!body.text&&!body.file)return p.note('Lengkapi isian dulu.');
   if(all&&!confirm('Bagikan Story ke semua warga selama 24 jam?'))return;
   submit(p,'create',body,()=>{
    if(story)sheet('Story dibagikan',all?'<p>Terlihat oleh warga selama 24 jam.</p><button data-act="shut">Selesai</button>':'<p>Hanya @'+esc(peer.replace(/^@/,''))+' dan lu yang bisa melihatnya.</p><button data-act="shut">Selesai</button>');
    else rooms();
   });
  };
 }
 window.writeStory36=text=>compose('story',text);
 function view(i,archived=false){
  const rows=archived?[i]:items.filter(r=>r.kind==='story'&&r.expires>Date.now()&&r.mine===i.mine&&(i.mine||r.peer===i.peer)).reverse();
  if(!rows.includes(i))return;
  C.shut();
  window.viewer41(rows,rows.indexOf(i),async(op,b)=>{
   const result=await call(op,b);
   if(op==='seen'){const row=items.find(r=>r.id===b.id);if(row){row.seen=true;render()}}
   return result;
  },async id=>{await call('delete',{id});load().catch(()=>{})},archived);

 }
 async function archive(){
  const p=sheet('Arsip privat','<div></div>');
  try{
   const rows=await call('archive');if(!p.live())return;
   const area=p.querySelector('div');
   if(!rows.length)p.note('Story yang lu pilih untuk disimpan muncul di sini setelah 24 jam.');
   for(const r of rows){
    const b=document.createElement('button');b.textContent=r.text.slice(0,48)||(r.media==="video/mp4"?"Video":"Foto");b.onclick=()=>view(r,true);area.append(b);
   }
  }catch(e){if(p.live())p.note(e.message)}
 }
 async function rooms(){
  const p=sheet('Sesi Duo','<button data-reload>Perbarui sesi</button><div class="rooms36"></div>');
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
  p.querySelector('[data-stop]').onclick=()=>{
   if(confirm('Tutup sesi dan hapus jawaban kedua pemain?'))submit(p,'delete',{id:r.id},rooms);
  };
  if(!r.accepted){
   if(r.mine)return p.note('Menunggu partner menerima ajakan. Buka lagi sesi untuk memperbarui.');
   area.innerHTML='<button class="a35go">Terima ajakan</button>';
   area.firstChild.onclick=()=>submit(p,'accept',{id:r.id},rooms);return;
  }
  if(r.ready){
   if(r.key){
    const score=a=>a.filter((v,j)=>v===r.key[j]).length;
    area.innerHTML='<b>Lu '+score(r.me)+' · Partner '+score(r.them)+'</b>';
   }
   r.questions.forEach((q,j)=>{
    const div=document.createElement('div');
    div.innerHTML='<b>'+esc(q[0])+'</b><small>Lu · '+esc(q[1+r.me[j]])+'<br>Partner · '+esc(q[1+r.them[j]])+(r.key?'<br>Jawaban benar · '+esc(q[1+r.key[j]]):'')+'</small>';
    area.append(div);
   });return;
  }
  if(r.done)return p.note('Jawaban tersimpan. Buka hasil setelah partner selesai.');
  const answers=[];
  function step(){
   const q=r.questions[answers.length];
   if(!q){
    area.innerHTML='<button class="a35go">Kirim 5 jawaban</button>';
    area.firstChild.onclick=()=>submit(p,'answer',{id:r.id,answers},rooms);return;
   }
   area.innerHTML='<small>Ronde '+(answers.length+1)+' / 5</small><h2>'+esc(q[0])+'</h2>';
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
  items=[];owner='';stamp++;window.duoCount4=0;
  if($('moments'))$('moments').hidden=true;
  if(id)load().catch(()=>{});
 };
 window.reload41=()=>load().catch(()=>{});
 window.check36();
})();
