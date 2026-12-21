import {$, normUsn, store} from './state.js?v=3301';
import {SPARK_DAILY} from './config.js?v=3301';
import {activity57, progress57} from './challenge57.js?v=5701';

const validName=value=>/^[a-z0-9_]{1,32}$/.test(value);
const today=()=>Math.floor((Date.now()+25200000)/86400000);
const actions={
 journal:['Jurnal','Catatan privat berdua'],
 studio:['Studio foto','Bikin potret duo'],
 album:['Album','Lihat foto bersama'],
 history:['Jejak 7 hari','Baca jawaban lalu'],
 pet:['Panggung','Hias karakter Spark'],
};
const games={sync:['Mind Sync','5 pilihan'],duel:['Quick Duel','5 soal hitung'],tandem:['Capit Tandem','6 ronde']};
const marks={journal:'M4 4h6a3 3 0 0 1 3 3v13a4 4 0 0 0-3-1H4zM13 7a3 3 0 0 1 3-3h4v15h-4a4 4 0 0 0-3 1',studio:'M3 7h5l2-3h4l2 3h5v13H3zM15 13a3 3 0 1 0-6 0 3 3 0 0 0 6 0z',album:'M5 4h15v12H5zM5 13l4-4 4 4 3-3 4 4M3 8v12h14',history:'M4 5v6h6M4 11a8 8 0 1 1 0 4M12 8v5l3 2',pet:'M12 22c-5 0-8-3-8-7 0-3 2-5 4-7 0 3 2 5 3 5 2-3 3-7 2-11 6 5 8 10 7 14-1 4-4 6-8 6z'};
const owner=()=>normUsn(store.MY_USN);
let selected='',key='',scopeOwner='',scopeToken='',revision=0,loadedAt=0,viewer,abort,summary=null,serviceState='idle',managedFor='',hadPairs=false;
function set(el,text){el.textContent=text;return el}
function add(root,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;root.append(n);return n}
function action(root,label,fn,cls=''){const b=add(root,'button',label,cls);b.type='button';b.onclick=fn;return b}
const allowed=peer=>store.PAIRS.some(p=>normUsn(p.partnerUsername)===peer);
const isHub=()=>!$('pairGate').hidden;
function snapshot(){
 const row=summary?.items?.[0],p=row&&progress57(row);
 return {day:summary?.day??today(),reply:!p?'':p.revealed?'Kedua jawaban terbuka':row.mine?'Jawaban lu tersimpan':row.waiting?'Partner sudah jawab':'Belum ada jawaban',
  progress:!p?'':p.count+'/2 selesai',history:summary?String(Math.max(0,summary.items.length-1))+' hari tercatat':''};
}
function repaint(){
 const display=snapshot(),{day,reply,progress,history}=display;
 const {prompt}=activity57(day,SPARK_DAILY);
 const root=$('sparkHome61');
 if(!root.dataset.ready61)return;
 const g=q=>root.querySelector(q);
 set(g('[data-today-title61]'),prompt[0]);set(g('[data-prompt61]'),prompt[1]);set(g('[data-challenge61]'),prompt[2]);
 set(g('[data-reply-stat61]'),reply||(serviceState==='error'?'Status belum bisa dimuat':'Cek status bersama…'));
 set(g('[data-progress61]'),progress||'Opsional');
 set(g('[data-history61]'),history||actions.history[1]);
 const retry=g('[data-retry61]');retry.hidden=serviceState!=='error';
}
async function load(force=false){
 const me=owner(),token=store.DIRECT_TMA,peer=selected;
 if(!isHub()||!validName(me)||!validName(peer)||!allowed(peer)||!token||!store.DIRECT_API){
  serviceState='error';repaint();return;
 }
 if(!force&&(abort||Date.now()-loadedAt<25000))return;
 abort?.abort();
 const id=++revision,ctl=new AbortController();abort=ctl;
 const live=()=>id===revision&&me===owner()&&peer===selected&&token===store.DIRECT_TMA&&allowed(peer)&&isHub();
 const clock=setTimeout(()=>ctl.abort(),9000);
 serviceState='loading';repaint();
 try{
  const res=await fetch(store.DIRECT_API+'/api/ideas52',{method:'POST',cache:'no-store',signal:ctl.signal,
    headers:{Authorization:'tma '+token,'Content-Type':'application/json'},body:JSON.stringify({op:'view',partner:peer})});
  const data=await res.json();
  if(!live())return;
  if(!res.ok||!Number.isInteger(data.day)||!Array.isArray(data.items)||data.items[0]?.day!==data.day)throw new Error('Status gagal');
  // Keep only booleans and counts on the hub. Raw private answers stay in their own tool.
  summary={day:data.day,items:data.items.slice(0,7).map(x=>({mine:!!x.mine,other:!!x.other,waiting:!!x.waiting,done:!!x.done,partnerDone:!!x.partnerDone,both:!!x.both}))};
  loadedAt=Date.now();serviceState='ok';repaint();
 }catch{if(live()){summary=null;serviceState='error';loadedAt=Date.now();repaint()}}
 finally{clearTimeout(clock);if(abort===ctl)abort=undefined}
}
function icon(root,mode){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 p.setAttribute('d',marks[mode]);svg.append(p);root.prepend(svg)
}
function show(mode,opts){
 if(!isHub()||!allowed(selected)||scopeOwner!==owner()||scopeToken!==store.DIRECT_TMA)return;
 const p=store.PAIRS.findIndex(r=>normUsn(r.partnerUsername)===selected);
 if(p<0)return;
 if(mode==='pet'){opts.onOpenSlot(p);return;}
 const peer=selected,viaHub=document.activeElement;
 opts.onOpenSlot(p);
 if(isHub()||normUsn(store.S.p2)!==peer)return;
 const pick=mode==='studio'?'studioDialog':mode==='album'||mode==='journal'?'journalDialog':mode==='game'?'':'sparkDailyDialog';
 if(mode==='studio')window.openSparkStudio61?.('photo');
 else if(mode==='album')document.dispatchEvent(new Event('spark:album-open'));
 else if(mode==='journal')$('journalOpen')?.click();
 else if(mode==='game'){
  if(!Object.hasOwn(games,opts.game)||window.parent===window){$('hubBackBtn').click();return;}
  window.parent.postMessage({type:'DUO_V4',game:opts.game,peer},window.location.origin);
  $('hubBackBtn').click();return;
 }else window.openSparkIdeas61?.(mode);
 const dialog=$(pick);
 if(!dialog?.open){$('hubBackBtn').click();return;}
 dialog.addEventListener('close',()=>{
  // The old catch-all dialog can still launch other panes from the stage.
  if(!isHub()&&peer===normUsn(store.S.p2)&&!['sparkDailyDialog','journalDialog','studioDialog'].some(k=>$(k)?.open))
   $('hubBackBtn').click();
  loadedAt=0;if(isHub())load(true);
  if(viaHub?.isConnected&&!viaHub.closest('[hidden]'))viaHub.focus({preventScroll:true});
 },{once:true});
}
export function renderHome61(opts){
 viewer=opts;
 const root=$('sparkHome61'),manage=$('sparkManage61'),me=owner(),token=store.DIRECT_TMA;
 if(!root||!manage)return;
 if(me!==scopeOwner||token!==scopeToken){
  scopeOwner=me;scopeToken=token;selected='';key='';managedFor='';hadPairs=false;root.replaceChildren();
 }
 const pairs=store.PAIRS.filter(p=>validName(normUsn(p.partnerUsername)));
 if(!pairs.some(p=>normUsn(p.partnerUsername)===selected))selected=normUsn(pairs[0]?.partnerUsername);
 const names=pairs.map(p=>normUsn(p.partnerUsername));
 const nextKey=JSON.stringify([me,selected,names,store.INCOMING.length,store.OUTGOING.length]);
 if(key===nextKey){load();return}
 key=nextKey;revision++;abort?.abort();abort=undefined;summary=null;loadedAt=0;serviceState='idle';root.replaceChildren();delete root.dataset.ready61;
 if(me!==managedFor||Boolean(names.length)!==hadPairs){manage.open=!names.length;managedFor=me;hadPairs=Boolean(names.length)}
 if(!names.length){
  add(root,'h3','Belum ada relasi aktif','empty61');
  add(root,'p','Undang warga dulu. Aktivitas berdua terbuka setelah ajakannya diterima.');
  action(root,store.INCOMING.length?'Lihat undangan masuk':'Undang warga',()=>{
   manage.open=true;
   if(store.INCOMING.length){document.querySelector('[data-s35=invite]').click();$('incomingListWrap').scrollIntoView({block:'nearest'});}
   else {$('partnerInput').focus();}
  },'plain61');
  return;
 }
 root.dataset.ready61='1';
 const pair=add(root,'div','','peer61'),identity=add(pair,'div');
 add(identity,'small','RUANG BERDUA');add(identity,'strong','@'+selected);
 if(names.length>1){
  const select=add(pair,'select');select.setAttribute('aria-label','Pilih partner Spark');
  for(const name of names){const o=add(select,'option','@'+name);o.value=name;o.selected=name===selected}
  select.onchange=()=>{selected=select.value;renderHome61(viewer);root.querySelector('select')?.focus({preventScroll:true})};
 }
 const todayBox=add(root,'section','','today61');todayBox.setAttribute('aria-label','Tukar jawaban hari ini');
 const dayLine=add(todayBox,'div','','eyebrow61');add(dayLine,'small','TUKAR JAWABAN');add(dayLine,'small','', 'live61').dataset.replyStat61='';
 add(todayBox,'h3').dataset.todayTitle61='';add(todayBox,'p').dataset.prompt61='';
 action(todayBox,'Buka jawaban ›',()=>show('answer',viewer),'primary61');
 const retry=action(todayBox,'Coba muat status lagi',()=>load(true),'plain61');retry.dataset.retry61='';retry.hidden=true;
 const toolbox=add(root,'section','','tools61');add(toolbox,'h3','Ruang kenangan');root.insertBefore(toolbox,todayBox);
 const cards=add(toolbox,'div','','cards61');
 for(const [mode,[label,hint]] of Object.entries(actions)){
  if(mode==='pet'||mode==='history')continue;
  const b=action(cards,'',()=>show(mode,viewer),'tile61');
  icon(b,mode);const copy=add(b,'span');add(copy,'strong',label);
  const note=add(copy,'small',hint);if(mode==='history')note.dataset.history61='';
 }
 const more=add(root,'details','','more62');add(more,'summary','Ide & aktivitas berdua');more.append(todayBox);
 action(more,'Jejak jawaban 7 hari ›',()=>show('history',viewer),'plain61');
 const chal=add(more,'section','','today61 challenge61');chal.setAttribute('aria-label','Tantangan bersama');
 const stat=add(chal,'div','','eyebrow61');add(stat,'small','TANTANGAN BERSAMA');add(stat,'small','', 'live61').dataset.progress61='';
 add(chal,'p').dataset.challenge61='';action(chal,'Buka langkah main ›',()=>show('challenge',viewer),'secondary61');
 if(window.parent!==window){
  add(more,'h3','Main bareng','roomTitle61');const row=add(more,'nav','','games61');row.setAttribute('aria-label','Arena Duo');
  for(const [game,[title,hint]] of Object.entries(games)){
   const b=action(row,'',()=>show('game',{...viewer,game}));add(b,'strong',title);add(b,'small',hint)
  }
  add(more,'small','Partner tetap pilih terima atau tolak ajakan.','consent61');
 }
 action(more,'Hias karakter Spark ›',()=>show('pet',viewer),'plain61');
 repaint();load();
}
