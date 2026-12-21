import {store,normUsn} from './state.js?v=3301'
import {drafts55} from './draft55.js?v=5501'
import {SPARK_DAILY} from './config.js?v=3301'
const el=id=>document.getElementById(id),dialog=el('sparkDailyDialog'),root=el('answers52')
let epoch=0,timer53
const drafts=drafts55();
function clear(){
 clearInterval(timer53);epoch++;root.replaceChildren();el('answerNote52').textContent=''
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
  busy=true;if(!quiet)note('Menyinkronkan…')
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
    return;
   }
   if(result.day===dayBefore&&confirmed&&(op==='answer'||confirmed===draft))drafts.write(draftKey(dayBefore),null);
   data=result;paint();note('')
  }catch(e){if(live()&&!quiet){note(e.message);if(!root.childElementCount)add('button','Coba lagi').onclick=()=>run()}}
  finally{busy=false}
 }
 function paint(){
  root.replaceChildren()
  const a=data.items[0],idea=SPARK_DAILY[data.day%SPARK_DAILY.length]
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
   remove.onclick=()=>{remove.textContent='Konfirmasi hapus jawaban';remove.onclick=()=>run('remove')}
  }
  add('button','Perbarui jawaban').onclick=()=>{
   if(root.querySelector('textarea')?.value.trim()&&!window.confirm('Periksa pertanyaan terbaru? Draf tetap tersimpan untuk hari dan partner ini.'))return;
   run()
  }
  const action=el('challenge52')
  action.textContent=a.both?'✓ Kalian sudah selesai':a.done?'✓ Lu selesai · Menunggu partner':a.mine?'Tandai tantangan selesai':'Jawab dulu untuk menandai selesai'
  action.disabled=!a.mine||a.done;action.onclick=()=>run('done')
  const past=data.items.slice(1)
  if(past.length){
   const journal=add('details','');journal.className='sparkHistory54';add('summary','Jejak 7 hari · '+past.length+' entri',journal)
   for(const entry of past){
    const row=add('details','',journal)
    add('summary',new Date(entry.day*86400000).toLocaleDateString('id-ID',{timeZone:'UTC'})+' · '+SPARK_DAILY[entry.day%SPARK_DAILY.length][0],row)
    add('p',entry.mine?'Lu · '+entry.mine:'Lu belum menjawab hari itu.',row)
    add('p',entry.other?partner+' · '+entry.other:'Jawaban bersama tidak tersedia.',row)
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
