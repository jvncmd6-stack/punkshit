(()=>{
 const turns=['frost','ember','pine','gold'];
 const direction=['atas','kanan','bawah','kiri'];
 const cues={frost:['❄','Es'],ember:['✦','Bara'],pine:['▲','Cemara'],gold:['◆','Emas']};
 const badges={
  visit:{title:'Mampir ke papan warga',hint:'Kunjungi papan Snowman warga lain saat event terbuka.',award:'Penutup Telinga'},
  titipan:{title:'Kirim satu kado simbolis',hint:'Tinggalkan satu kado simbolis gratis di papan warga lain saat event terbuka.',award:'Pin Lentera'}
 };
 function mount(root,api,{live=()=>root.isConnected,owner='',unlocks=()=>{},visit=()=>{}}={}){
  let state,busy=false,answer=[],message='',stale=false,refreshPending=false;
  const valid=()=>live()&&root.isConnected;
  const el=(tag,text,parent=root)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n};
  const button=(parent,action,label,fn,disabled=false)=>{
   const b=el('button',label,parent);b.type='button';b.dataset.work58=action;b.disabled=disabled||busy;b.onclick=()=>{if(valid()&&!b.disabled)fn()};return b;
  };
  const statuses={started:'Loyang pertama siap.',wrong:'Masih ada glasir yang belum pas.',next:'Pas! Loyang berikutnya siap.',crafted:'Karya selesai! Syal Aurora dan ekspresi Kedip terbuka.',claimed:'Hadiah aktivitas masuk lemari Snowman.'};
  const progress=()=>state?.game?.pattern?.length||0;
  const phaseOpen=()=>['soon','open'].includes(state?.phase);
  function render(focus=''){
   if(!valid())return;
   root.replaceChildren();
   const head=el('header','');el('small','AFTERGLOW',head);el('h3','Dapur Natal',head);
   el('p','Dekor kue jahe Natal. Tiga loyang, tanpa hitung mundur.',head);
   const region=el('p',message);region.className='workStatus58';region.setAttribute('role','status');
   if(!state){button(root,'reload',busy?'Memuat Workshop…':'Coba lagi',()=>request('view'));return;}
   button(root,'refresh','Perbarui status',()=>refresh('refresh'));
   const game=state.game;
   const crafted=state.unlocks?.scarf?.includes('aurora')&&state.unlocks?.face?.includes('wink');
   const panel=el('section','');panel.className='craftPanel58';
   const lanternStage=el('div','',panel);lanternStage.className='lanternSky59';
   lanternStage.setAttribute('aria-hidden','true');
   for(const k of Object.keys(cues)){const lamp=el('span',cues[k][0],lanternStage);lamp.dataset.cue58=k;if(crafted||answer.at(-1)===k)lamp.dataset.lit59='';}
   const met=el('div','',panel);met.className='craftMeta58';
   el('strong',game&&!game.complete?'Ronde '+game.stage+' / '+game.total:crafted?'Karya selesai':'Tiga ronde',met);

   const steps=el('ol','',panel);steps.className='craftSteps58';steps.setAttribute('aria-label','Progres ronde');
   for(let i=1;i<=3;i++){const step=el('li',String(i),steps);if(game?.stage===i&&!game.complete)step.setAttribute('aria-current','step');if(crafted||game?.stage>i)step.dataset.done='true'}
   if(!phaseOpen())el('p','Workshop sudah tutup. Aksesori yang pernah terbuka tetap tersimpan.',panel);
   else if(!game||game.complete){
    el('p',crafted?'Syal Aurora dan Kedip tersedia di Lemari.':'Hadiah selesai: Syal Aurora dan ekspresi Kedip.',panel);
    button(panel,'start',crafted?'Latihan lagi':'Mulai dekor',()=>request('start'),stale);
   }else{
    el('p','Ketuk kue sampai glasir pas dengan tanda.',panel);
    if(answer.length!==game.pattern.length)answer=game.pattern.map((k,i)=>turns[(turns.indexOf(k)+1+i%3)%4]);
    const sockets=el('ol','',panel);sockets.className='sockets62';
    for(const [i,target] of game.pattern.entries()){
     const wanted=turns.indexOf(target),turned=turns.indexOf(answer[i]);
     const cell=el('li','',sockets);cell.dataset.connected62=String(wanted===turned);
     const b=button(cell,'socket-'+i,'',()=>{answer[i]=turns[(turned+1)%4];render('socket-'+i)});
     b.className='socket62';
     b.setAttribute('aria-label','Kue '+(i+1)+', glasir '+direction[turned]+', tanda di '+direction[wanted]+'. Putar.');
     const lamp=el('span','✦',b);lamp.className='socketLamp62';lamp.dataset.dir62=String(wanted);
     const wire=el('span','',b);wire.className='socketWire62';wire.style.setProperty('--turn62',turned*90+'deg');
     el('small',wanted===turned?'Pas':'Putar',cell);
    }
    const connected=answer.filter((cue,i)=>cue===game.pattern[i]).length;
    const tally=el('p',connected+' dari '+progress()+' kue siap.',panel);tally.setAttribute('role','status');
    button(panel,'check','Selesai dekor',()=>request('answer',{session:game.session,stage:game.stage,sequence:[...answer]}),connected!==progress()||stale);
   }
   const details=el('details','');details.className='bakeryExtras63';el('summary','Hadiah & aktivitas warga',details);const row=el('section','',details);row.className='craftGoals58';
   for(const [key,info] of Object.entries(badges)){
    const card=el('article','',row),mark=state.milestones?.[key]||{};
    el('strong',info.title,card);el('p',info.hint,card);el('small','Hadiah: '+info.award,card);
    if(mark.claimed)el('span','Sudah diklaim',card).className='goalDone58';
    else if(mark.eligible&&state.phase==='open')button(card,'claim-'+key,'Klaim '+info.award,()=>request('claim',{milestone:key}),stale);
    else el('span',state.phase==='soon'?'Menunggu event buka':state.phase==='closed'?'Event sudah tutup':mark.eligible?'Klaim belum tersedia':'Belum selesai',card).className='goalState58';
   }
   if(state.phase==='open')button(row,'visit','Buka papan',visit);
   if(focus)root.querySelector('[data-work58="'+focus+'"]')?.focus({preventScroll:true});
  }
  const roundKey=game=>game&&!game.complete?JSON.stringify([game.session,game.stage,game.pattern]):'';
  function accept(result){
   if(!valid())return false;
   if(String(result?.owner)!==String(owner))throw Error('Status akun tidak cocok.');
   if(roundKey(state?.game)!==roundKey(result.game))answer=[];
   state=result;stale=false;unlocks(result.unlocks||{});
   return true;
  }
  function refresh(focus=''){
   if(busy){refreshPending=true;return;}
   return request('view',{},focus);
  }
  async function request(op,body={},focus=''){
   if(busy||!valid())return;
   const previous=state?.game;
   busy=true;message='Menyinkronkan Workshop…';render();
   try{
    const result=await api({op,...body});
    if(!accept(result))return;
    if(op==='start'||op==='answer')focus=result.game&&!result.game.complete?'socket-0':phaseOpen()?'start':'refresh';
    message=statuses[result.outcome]||'';
    if(op==='view'&&roundKey(previous)&&!roundKey(result.game)&&!result.game&&phaseOpen())
     message='Sesi lama sudah kedaluwarsa. Lu bisa mulai rangkaian baru.';
   }catch(err){
    if(!valid())return;
    stale=true;
    message=err?.message||'Workshop belum tersedia. Coba lagi.';
    if(op!=='view'){
     // A dropped response can still mean a committed answer/claim. Read state; never repeat the mutation.
     try{
      const result=await api({op:'view'});
      if(!accept(result))return;
      const current=result.game;
      if(!phaseOpen())message='Workshop sudah tutup. Hadiah yang sudah terbuka tetap tersimpan.';
      else if(op==='answer'&&previous?.session===current?.session&&current?.complete)message=statuses.crafted;
      else if(op==='answer'&&previous?.session===current?.session&&current?.stage>previous?.stage)message=statuses.next;
      else if(op==='claim'&&result.milestones?.[body.milestone]?.claimed)message=statuses.claimed;
      else if(roundKey(previous)&&!current)message='Sesi lama sudah kedaluwarsa. Lu bisa mulai rangkaian baru.';
      else if(roundKey(previous)!==roundKey(current))message='Status diperbarui. Lanjutkan dari rangkaian yang tampil.';
      else message='Status diperbarui. Perubahan belum tercatat; lu bisa coba lagi.';
      focus=current&&!current.complete?'socket-0':phaseOpen()&&op!=='claim'?'start':'refresh';
     }catch{
      if(valid())message='Status belum terkonfirmasi. Perbarui status sebelum lanjut.';
      focus='refresh';
     }
    }else focus=state?'refresh':'reload';
   }finally{
    busy=false;
    if(valid()){
     render(focus);
     if(refreshPending){refreshPending=false;refresh();}
    }
   }
  }
  refresh();
  return {refresh};
 }
 window.SnowWorkshop58={mount};
})();
