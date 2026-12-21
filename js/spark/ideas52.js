import {store,normUsn} from './state.js?v=3301'
import {drafts55} from './draft55.js?v=5501'
import {SPARK_DAILY} from './config.js?v=3301'
import {activity57,progress57} from './challenge57.js?v=5701'
const el=id=>document.getElementById(id),dialog=el('sparkDailyDialog'),root=el('answers52')
const history=el('ideaHistory61'),retry=el('retryIdeas61');
let epoch=0,timer53
const drafts=drafts55();
const action57=el('challenge52'),gameBox57=el('sdChallenge').closest('section');
gameBox57.classList.add('challengePanel57');
const challenge57=document.createElement('div');
challenge57.className='challenge57';
action57.before(challenge57);
const gameShortcut=gameBox57.querySelector('.sparkDuo4');
if(gameShortcut){
 const note=document.createElement('small');
 note.className='optIn57';
 note.textContent='Mau main game lain? Pilih untuk menyiapkan ajakan; partner boleh menolak.';
 gameShortcut.after(note);
}
const dayLabel57=d=>new Date(d*86400000).toLocaleDateString('id-ID',{timeZone:'UTC',dateStyle:'long'});
const consent57=async(title,desc,cta)=>{
 const ask=window.parent?.ask49;
 return typeof ask==='function'?ask(title,desc,cta,true):window.confirm(title+' '+desc);
};
function clear(){
 clearInterval(timer53);epoch++;root.replaceChildren();history.replaceChildren();retry.hidden=true;retry.onclick=null;el('answerNote52').textContent='';
 challenge57.replaceChildren();action57.disabled=true;action57.textContent='Menyiapkan tantangan…';action57.onclick=null;
}
dialog.addEventListener('close',clear)
window.addEventListener('ideas52',()=>{
 clear()
 const generation=epoch, partner=el('p2Name').textContent, token=store.DIRECT_TMA, owner=normUsn(store.MY_USN||store.S.p1);
 const draftKey=day=>drafts.scope(owner,normUsn(partner),'idea-'+day);
 draftKey('open');
 const live=()=>generation===epoch&&dialog.open&&partner===el('p2Name').textContent&&el('pairGate').hidden&&token===store.DIRECT_TMA&&owner===normUsn(store.MY_USN||store.S.p1)
 const note=t=>el('answerNote52').textContent=t
 const add=(tag,text,parent=root)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 let busy=false,data
 async function run(op='view',answer,quiet=false){
  if(!live()||busy)return
  const dayBefore=data?.day;
  busy=true;if(!quiet){note('Menyinkronkan…');retry.hidden=true;}
  try{
   if(!token)throw Error('Buka lewat Telegram untuk menjawab.')
   const r=await fetch('https://punkshit-os.eastasia.cloudapp.azure.com/api/ideas52',{method:'POST',cache:'no-store',headers:{Authorization:'tma '+token,'Content-Type':'application/json'},body:JSON.stringify({partner,op,day:data?.day,pair:data?.pair,answer}),signal:AbortSignal.timeout(15000)})
   const result=await r.json()
   if(!live())return
   if(!r.ok)throw Error(result.error||'Buka ulang Spark untuk memeriksa akses.')
   if(quiet&&JSON.stringify(data)===JSON.stringify(result))return
   const draft=root.querySelector('textarea')?.value.trim(),confirmed=result.items?.[0]?.mine;
   if(quiet&&draft&&!(result.day===data?.day&&confirmed===draft)){
    if(result.day!==data?.day)note('Pertanyaan WIB sudah berganti. Draf lama tidak otomatis dikirim ke pertanyaan baru.');
    else if(confirmed)note('Jawaban dari sesi lain sudah tercatat. Draf lu tetap belum terkirim.');
    else{
     const becameReady=result.items[0].waiting&&!data?.items[0]?.waiting;
     data=result;paintChallenge(result.items[0]);
     if(becameReady)note('Partner sudah menjawab. Draf lu tetap di tempat, dan jawaban partner masih tersegel.');
    }
    return;
   }
   if(result.day===dayBefore&&confirmed&&(op==='answer'||confirmed===draft))drafts.write(draftKey(dayBefore),null);
   data=result;paint();
   if(op==='view'&&window.parent!==window)window.parent.postMessage({type:'IDEAS_READY63',peer:normUsn(partner)},window.location.origin);
   note(op==='done'?'Progres lu tersimpan.':op==='undo'?'Tanda selesai lu ditarik.':op==='remove'?'Jawaban lu ditarik.':op==='answer'?'Jawaban lu tercatat.':'')
  }catch(e){if(live()&&!quiet){note(e.message);retry.hidden=false;retry.onclick=()=>run()}}
  finally{busy=false}
 }
 function paintChallenge(a){
  const p=progress57(a),info=activity57(data.day,SPARK_DAILY);
  const oldSteps=challenge57.querySelector('details')?.open||false;
  challenge57.replaceChildren();
  const heading=add('div','',challenge57);heading.className='challengeTop57';
  add('small',p.label,heading);add('b',p.count+'/2 selesai',heading);
  const bar=add('progress','',challenge57);bar.max=2;bar.value=p.count;bar.setAttribute('aria-label','Jumlah partner yang menandai selesai');
  const pairs=add('div','',challenge57);pairs.className='challengePeers57';
  [[owner?'Lu':'Akun ini',p.mineLabel,p.mine],[partner,p.partnerLabel,p.other]].forEach(([who,label,done])=>{
   const item=add('div','',pairs);item.dataset.done=String(done);
   add('b',who,item);add('small',label,item);
  });
  const guide=add('details','',challenge57);guide.open=oldSteps;
  add('summary','Cara main · 3 langkah',guide);
  const steps=add('ol','',guide);
  info.steps.forEach(step=>add('li',step,steps));
  add('small','Opsional. Jawaban hanya terbuka setelah kalian berdua mengirim. Tidak ada hadiah, penalti, atau pengaruh pada relasi.',challenge57).className='optIn57';
  action57.textContent=p.mine?'Tarik tanda selesai':'Tandai tantangan selesai';
  action57.disabled=!p.enabled;
  action57.dataset.done=String(p.mine);
  action57.onclick=async()=>{
   if(!live()||busy||!p.enabled)return;
   action57.disabled=true;
   try{
    if(p.action==='undo'&&(!await consent57('Tarik tanda selesai?','Hanya progres punya lu yang diubah.','Tarik tanda')||!live()))return;
    await run(p.action);
   }finally{if(live()&&action57.isConnected)action57.disabled=!progress57(data.items[0]).enabled;}
  };
 }
 function paint(){
  const historyOpen=dialog.dataset.mode61==='history'||history.querySelector('.sparkHistory54')?.open||false;
  const openDays=new Set(Array.from(history.querySelectorAll('[data-archive57][open]')).map(r=>r.dataset.archive57));
  root.replaceChildren()
  const a=data.items[0],idea=activity57(data.day,SPARK_DAILY).prompt;
  el('sdDate').textContent=dayLabel57(data.day)+' · WIB';
  el('sdTitle').textContent=idea[0];el('sdQuestion').textContent=idea[1];el('sdChallenge').textContent=idea[2]
  if(!a.mine){
   const label=add('small','01 · Jawaban lu untuk '+partner);label.className='sparkStage54';
   add('small',a.waiting?'Partner sudah jawab. Kirim jawaban lu untuk membuka keduanya.':'Jawaban terbuka setelah kalian berdua menjawab. Berganti pukul 00.00 WIB.')
   const key=draftKey(data.day);
   const input=add('textarea','');input.rows=2;input.maxLength=240;input.placeholder='Jawaban lu untuk '+partner;input.setAttribute('aria-label','Jawaban pribadi')
   const submit=add('button','Kirim jawaban');submit.disabled=true
   const meter=add('small','0/240 karakter');
   meter.className='sparkMeter54';
   input.value=drafts.read(key)||'';
   input.oninput=()=>{if(!live())return;drafts.write(key,input.value);submit.disabled=!input.value.trim();meter.textContent=input.value.length+'/240 karakter'};input.oninput();
   if(input.value)add('small','Draf di perangkat ini dipulihkan; belum dikirim ke partner.');
   submit.onclick=async()=>{submit.disabled=true;await run('answer',input.value);if(submit.isConnected)submit.disabled=!input.value.trim()}
  }else{
   const label=add('small',a.other?'02 · Jawaban kalian terbuka':'02 · Terkirim privat · menunggu '+partner);label.className='sparkStage54';
   add('p','Lu · '+a.mine);if(a.other)add('p',partner+' · '+a.other)
   const remove=add('button','Tarik jawaban hari ini')
   remove.onclick=async()=>{if(live()&&!busy&&await consent57('Tarik jawaban hari ini?','Jawaban dan tanda selesai lu di hari ini hilang dari sesi berdua. Salinan yang sudah dilihat orang lain tidak dapat ditarik.','Tarik jawaban')&&live())await run('remove')}
  }
  add('button','Perbarui jawaban').onclick=()=>{
   if(root.querySelector('textarea')?.value.trim()&&!window.confirm('Periksa pertanyaan terbaru? Draf tetap tersimpan untuk hari dan partner ini.'))return;
   run()
  }
  paintChallenge(a)
  history.replaceChildren();
  const past=data.items.slice(1);
  if(!past.length)add('p','Belum ada jawaban tersimpan dari hari sebelumnya untuk partner ini.',history);
  if(past.length){
   const journal=add('details','',history);journal.className='sparkHistory54';journal.open=historyOpen;
   add('summary','Jejak 7 hari · '+past.length+' entri',journal)
   for(const entry of past){
    const row=add('details','',journal),archive=activity57(entry.day,SPARK_DAILY),p=progress57(entry);
    row.dataset.archive57=String(entry.day);row.open=openDays.has(String(entry.day));
    add('summary',dayLabel57(entry.day)+' · '+archive.prompt[0]+' · '+p.count+'/2',row);
    add('p',entry.mine?'Lu · '+entry.mine:'Lu belum menjawab hari itu.',row);
    add('p',entry.other?partner+' · '+entry.other:'Jawaban bersama tidak tersedia.',row);
    add('small','Mau main ulang? Salin prompt, lalu sepakati dengan partner. Jejak lama tetap.',row).className='optIn57';
    add('button','Salin prompt untuk main ulang',row).onclick=async()=>{
     if(!live())return;
     const copy=archive.prompt.join(' — '),result=row.querySelector('output')||add('output','',row);
     try{await navigator.clipboard.writeText(copy);if(live())result.textContent='Prompt disalin.';}
     catch{if(live())result.textContent=copy;}
    };
   }
  }
 }
 run()
 timer53=setInterval(()=>{if(!live()){clearInterval(timer53);return}if(!document.hidden)run('view',undefined,true)},8000)
})
el('gotoJournal52').onclick=()=>el('journalOpen').click()
el('gotoStudio52').onclick=()=>el('studioOpen').click()
el('gotoGame52').onclick=()=>{el('sdChallenge').closest('section').scrollIntoView({block:'center'});el('challenge52').focus({preventScroll:true})};
const shortcuts=el('gotoJournal52').parentElement;
const album=document.createElement('button');
album.type='button';album.textContent='Album bersama';shortcuts.append(album);
album.onclick=()=>document.dispatchEvent(new Event('spark:album-open'));
const studio=el('gotoStudio52');
studio.hidden=!el('studioOpen')||typeof el('studioOpen').onclick!=='function';
el('gotoJournal52').textContent='Jurnal';el('gotoGame52').textContent='Tantangan';studio.textContent='Studio foto';

const target53=(new URLSearchParams(location.search).get('ideas')||'').toLowerCase()
if(/^[a-z0-9_]{1,32}$/.test(target53)){
 const open53=()=>{
  const slot=[...el('slotsGrid').querySelectorAll('[data-open-slot]')].find(b=>b.dataset.name.replace(/^@/,'').toLowerCase()===target53)
  if(slot&&!el('pairGate').hidden){observer53.disconnect();slot.click();if(el('pairGate').hidden)el('sparkDailyOpen').click()}
 }
 const observer53=new MutationObserver(open53)
 observer53.observe(el('slotsGrid'),{childList:true});open53();setTimeout(()=>observer53.disconnect(),20000)
}
