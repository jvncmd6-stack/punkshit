(()=>{
 const cues={frost:['❄','Es'],ember:['✦','Bara'],pine:['▲','Cemara'],gold:['◆','Emas']};
 const badges={
  visit:{title:'Mampir ke papan warga',hint:'Kunjungi papan Snowman warga lain saat event terbuka.',award:'Penutup Telinga'},
  titipan:{title:'Kirim satu kado simbolis',hint:'Tinggalkan satu kado simbolis gratis di papan warga lain saat event terbuka.',award:'Pin Lentera'}
 };
 function mount(root,api,{live=()=>root.isConnected,owner='',unlocks=()=>{},visit=()=>{}}={}){
  let state,busy=false,shown=false,answer=[],match='',message='';
  const valid=()=>live()&&root.isConnected;
  const el=(tag,text,parent=root)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n};
  const button=(parent,action,label,fn,disabled=false)=>{
   const b=el('button',label,parent);b.type='button';b.dataset.work58=action;b.disabled=disabled||busy;b.onclick=()=>{if(valid()&&!b.disabled)fn()};return b;
  };
  const statuses={started:'Pola pertama siap.',wrong:'Belum cocok. Ini ronde yang sama; coba ingat ulang.',next:'Benar. Ronde berikutnya siap.',crafted:'Karya selesai! Syal Aurora dan ekspresi Kedip terbuka.',claimed:'Hadiah aktivitas masuk lemari Snowman.'};
  const progress=()=>state?.game?.pattern?.length||0;
  const phaseOpen=()=>['soon','open'].includes(state?.phase);
  function render(focus=''){
   if(!valid())return;
   root.replaceChildren();
   const head=el('header','');el('small','AFTERGLOW / WORKSHOP',head);el('h3','Racik Cahaya Musim Dingin',head);
   el('p','Ingat urutan simbol, lalu nyalakan lagi dari awal. Tiga ronde, tanpa PSC.',head);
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
   el('span',crafted?'SYAL + EKSPRESI':'MINIGAME / INGAT POLA',met);
   const steps=el('ol','',panel);steps.className='craftSteps58';steps.setAttribute('aria-label','Progres ronde');
   for(let i=1;i<=3;i++){const step=el('li',String(i),steps);if(game?.stage===i&&!game.complete)step.setAttribute('aria-current','step');if(crafted||game?.stage>i)step.dataset.done='true'}
   if(!phaseOpen())el('p','Workshop sudah tutup. Aksesori yang pernah terbuka tetap tersimpan.',panel);
   else if(!game||game.complete){
    el('p',crafted?'Syal Aurora dan Kedip tersedia di Lemari.':'Hadiah selesai: Syal Aurora dan ekspresi Kedip.',panel);
    button(panel,'start',crafted?'Latihan lagi':'Mulai meracik',()=>request('start'));
   }else{
    el('p',shown?'Amati urutannya, lalu tutup pola saat sudah siap.':'Isi '+progress()+' simbol sesuai urutan. Pola bisa dilihat ulang.',panel);
    const pattern=el('ol','',panel);pattern.className='craftPattern58';pattern.setAttribute('aria-label',shown?'Pola ronde':'Pola disembunyikan');
    for(const [i,key] of (game.pattern||[]).entries()){
     const item=el('li',shown?(cues[key]?.[0]||'?'):'·',pattern);
     if(shown&&cues[key]){item.dataset.cue58=key;item.style?.setProperty('--sequence59',String(i));item.setAttribute('aria-label',(i+1)+': '+cues[key][1]);el('small',cues[key][1],item)}
    }
    button(panel,'reveal',shown?'Tutup pola dan jawab':'Lihat pola',()=>{shown?hide():reveal()});
    if(!shown&&match===game.session+':'+game.stage){
     lanternStage.hidden=true;
     const input=el('div','',panel);input.className='craftInput58 lanternPlay59';input.setAttribute('role','group');input.setAttribute('aria-label','Pilihan simbol');
     for(const [key,[icon,label]] of Object.entries(cues)){
      const b=button(input,'cue-'+key,icon+' '+label,()=>{answer.push(key);render(answer.length===progress()?'check':'cue-'+key)},answer.length>=progress());
      b.dataset.cue58=key;
      if(answer.at(-1)===key)b.dataset.lit59='';
     }
     const tally=el('p','Jawaban: '+answer.length+' / '+progress()+(answer.length?' · '+answer.map(k=>cues[k][1]).join(' → '):''),panel);
     tally.className='craftTally58';tally.setAttribute('role','status');
     const actions=el('div','',panel);actions.className='craftActions58';
     button(actions,'undo','Hapus terakhir',()=>{answer.pop();render('undo')},!answer.length);
     button(actions,'check','Cocokkan',()=>request('answer',{session:game.session,stage:game.stage,sequence:[...answer]}),answer.length!==progress());
    }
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
  function hide(){
   if(!valid())return;
   shown=false;message='Pola ditutup. Pilih simbol dengan urutan yang sama.';render('cue-frost');
  }
  function reveal(){
   if(!state.game||state.game.complete)return;
   answer=[];shown=true;match=state.game.session+':'+state.game.stage;message='Pola ditampilkan. Lihat atau baca urutannya.';render('reveal');
   // Manual hide keeps the pattern usable with screen readers; no speed bonus.
  }
  async function request(op,body={}){
   if(busy||!valid())return;
   busy=true;message='Menyinkronkan Workshop…';render();
   let focus='';
   try{
    const result=await api({op,...body});
    if(!valid()||String(result?.owner)!==String(owner))return;
    if(op==='start'||op==='answer'){shown=false;answer=[];match='';focus=result.game&&!result.game.complete?'reveal':''}
    state=result;unlocks(result.unlocks||{});message=statuses[result.outcome]||'';
   }catch(err){if(valid())message=err.message||'Workshop belum tersedia. Coba lagi.'}
   finally{busy=false;if(valid())render(focus)}
  }
  request('view');
 }
 window.SnowWorkshop58={mount};
})();
