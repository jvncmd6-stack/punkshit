(()=>{
 const turns=['frost','ember','pine','gold'];
 const direction=['atas','kanan','bawah','kiri'];
 const cues={frost:['❄','Es'],ember:['✦','Bara'],pine:['▲','Cemara'],gold:['◆','Emas']};
 const badges={
  visit:{title:'Mampir ke papan warga',hint:'Kunjungi papan Snowman warga lain saat event terbuka.',award:'Penutup Telinga'},
  titipan:{title:'Kirim satu kado simbolis',hint:'Tinggalkan satu kado simbolis gratis di papan warga lain saat event terbuka.',award:'Pin Lentera'}
 };
 function mount(root,api,{live=()=>root.isConnected,owner='',unlocks=()=>{},visit=()=>{}}={}){
  let state,busy=false,answer=[],message='';
  const valid=()=>live()&&root.isConnected;
  const el=(tag,text,parent=root)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n};
  const button=(parent,action,label,fn,disabled=false)=>{
   const b=el('button',label,parent);b.type='button';b.dataset.work58=action;b.disabled=disabled||busy;b.onclick=()=>{if(valid()&&!b.disabled)fn()};return b;
  };
  const statuses={started:'Pola pertama siap.',wrong:'Belum semua soket tersambung. Putar lagi bagian yang belum cocok.',next:'Benar. Ronde berikutnya siap.',crafted:'Karya selesai! Syal Aurora dan ekspresi Kedip terbuka.',claimed:'Hadiah aktivitas masuk lemari Snowman.'};
  const progress=()=>state?.game?.pattern?.length||0;
  const phaseOpen=()=>['soon','open'].includes(state?.phase);
  function render(focus=''){
   if(!valid())return;
   root.replaceChildren();
   const head=el('header','');el('small','AFTERGLOW / WORKSHOP',head);el('h3','Nyalain Pohon',head);
   el('p','Putar tiap soket sampai menyambung ke titik lampu. Tiga rangkaian, tanpa timer dan tanpa PSC.',head);
   const region=el('p',message);region.className='workStatus58';region.setAttribute('role','status');
   if(!state){button(root,'reload',busy?'Memuat Workshop…':'Coba lagi',()=>request('view'));return;}
   const game=state.game;
   const crafted=state.unlocks?.scarf?.includes('aurora')&&state.unlocks?.face?.includes('wink');
   const panel=el('section','');panel.className='craftPanel58';
   const lanternStage=el('div','',panel);lanternStage.className='lanternSky59';
   lanternStage.setAttribute('aria-hidden','true');
   for(const k of Object.keys(cues)){const lamp=el('span',cues[k][0],lanternStage);lamp.dataset.cue58=k;if(crafted||answer.at(-1)===k)lamp.dataset.lit59='';}
   const met=el('div','',panel);met.className='craftMeta58';
   el('strong',game&&!game.complete?'Ronde '+game.stage+' / '+game.total:crafted?'Karya selesai':'Tiga ronde',met);
   el('span',crafted?'SYAL + EKSPRESI':'BENGKEL / RANGKAI LAMPU',met);
   const steps=el('ol','',panel);steps.className='craftSteps58';steps.setAttribute('aria-label','Progres ronde');
   for(let i=1;i<=3;i++){const step=el('li',String(i),steps);if(game?.stage===i&&!game.complete)step.setAttribute('aria-current','step');if(crafted||game?.stage>i)step.dataset.done='true'}
   if(!phaseOpen())el('p','Workshop sudah tutup. Aksesori yang pernah terbuka tetap tersimpan.',panel);
   else if(!game||game.complete){
    el('p',crafted?'Syal Aurora dan Kedip tersedia di Lemari.':'Hadiah selesai: Syal Aurora dan ekspresi Kedip.',panel);
    button(panel,'start',crafted?'Latihan lagi':'Mulai rangkai',()=>request('start'));
   }else{
    el('p','Susuri dari kabel masuk ke lampu. Ketuk soket untuk putar 90° searah jarum jam.',panel);
    if(answer.length!==game.pattern.length)answer=game.pattern.map((k,i)=>turns[(turns.indexOf(k)+1+i%3)%4]);
    const sockets=el('ol','',panel);sockets.className='sockets62';
    for(const [i,target] of game.pattern.entries()){
     const wanted=turns.indexOf(target),turned=turns.indexOf(answer[i]);
     const cell=el('li','',sockets);cell.dataset.connected62=String(wanted===turned);
     const b=button(cell,'socket-'+i,'',()=>{answer[i]=turns[(turned+1)%4];render('socket-'+i)});
     b.className='socket62';
     b.setAttribute('aria-label','Soket '+(i+1)+', ujung kabel '+direction[turned]+', lampu di '+direction[wanted]+'. Putar');
     const lamp=el('span','✦',b);lamp.className='socketLamp62';lamp.dataset.dir62=String(wanted);
     const wire=el('span','↑',b);wire.className='socketWire62';wire.style.setProperty('--turn62',turned*90+'deg');
     el('small',(i+1)+' · '+(wanted===turned?'Nyambung':'Putar'),cell);
    }
    const connected=answer.filter((cue,i)=>cue===game.pattern[i]).length;
    const tally=el('p',connected+' dari '+progress()+' sambungan siap.',panel);tally.setAttribute('role','status');
    button(panel,'check','Nyalakan rangkaian',()=>request('answer',{session:game.session,stage:game.stage,sequence:[...answer]}),connected!==progress());
   }
   const row=el('section','');row.className='craftGoals58';el('h4','Jejak warga',row);
   for(const [key,info] of Object.entries(badges)){
    const card=el('article','',row),mark=state.milestones?.[key]||{};
    el('strong',info.title,card);el('p',info.hint,card);el('small','Hadiah: '+info.award,card);
    if(mark.claimed)el('span','Sudah diklaim',card).className='goalDone58';
    else if(mark.eligible&&state.phase==='open')button(card,'claim-'+key,'Klaim '+info.award,()=>request('claim',{milestone:key}));
    else el('span',state.phase==='soon'?'Menunggu event buka':state.phase==='closed'?'Event sudah tutup':mark.eligible?'Klaim belum tersedia':'Belum selesai',card).className='goalState58';
   }
   if(state.phase==='open')button(row,'visit','Buka papan & jadwal titipan',visit);
   if(focus)root.querySelector('[data-work58="'+focus+'"]')?.focus({preventScroll:true});
  }
  async function request(op,body={}){
   if(busy||!valid())return;
   busy=true;message='Menyinkronkan Workshop…';render();
   let focus='';
   try{
    const result=await api({op,...body});
    if(!valid()||String(result?.owner)!==String(owner))return;
    if(op==='start'||op==='answer'){if(result.outcome!=='wrong')answer=[];focus=result.game&&!result.game.complete?'socket-0':''}
    state=result;unlocks(result.unlocks||{});message=statuses[result.outcome]||'';
   }catch(err){if(valid())message=err.message||'Workshop belum tersedia. Coba lagi.'}
   finally{busy=false;if(valid())render(focus)}
  }
  request('view');
 }
 window.SnowWorkshop58={mount};
})();
