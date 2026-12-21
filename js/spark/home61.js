import {$, normUsn, store} from './state.js?v=3301';
import {SPARK_DAILY} from './config.js?v=3301';
import {activity57, progress57} from './challenge57.js?v=5701';

const validName=value=>/^[a-z0-9_]{1,32}$/.test(value);
const today=()=>Math.floor((Date.now()+25200000)/86400000);
const actions={
 journal:['Jurnal','Catatan privat berdua'],
 studio:['Studio foto','Bikin potret duo'],
 album:['Album','Lihat foto bersama'],
 pet:['Panggung','Hias karakter Spark'],
};
const games={sync:['Mind Sync','5 pilihan'],duel:['Quick Duel','5 soal hitung'],tandem:['Capit Tandem','6 ronde']};
// Three little desk objects, not a common outline or badge.
const marks={
 journal:`<g transform="rotate(-9 16 16)">
  <rect x="6.8" y="4.6" width="18.7" height="24" rx="3" fill="#744b69"/>
  <path d="M9 23.4h16.4v2.2c0 1.3-1.2 2.4-2.6 2.4H9a2.3 2.3 0 1 1 0-4.6Z" fill="#ebcdb7"/>
  <path d="M10 4.6h12.2c1.8 0 3.3 1.4 3.3 3.1V24H10c-1.4 0-2.6.3-3.2 1V7.7A3 3 0 0 1 10 4.6Z" fill="#c695ad"/>
  <path d="M11.2 5.3v18.4" stroke="#9d6b86" stroke-width="1.2"/>
  <rect x="14.1" y="9.8" width="7.4" height="5" rx="1" fill="#f2d9c1"/>
  <path d="M16 12.2h3.6" stroke="#986981" stroke-width=".9" stroke-linecap="round"/>
  <path d="M19.1 25.5h3.5v4.3l-1.8-1.2-1.7 1.2v-4.3Z" fill="#db9d7e"/>
 </g>`,
 studio:`<g transform="rotate(7 16 16)">
  <path d="M7 7.6h4.1l1.7-2h7.6l1.7 2H26a3.5 3.5 0 0 1 3.5 3.5v12.6a3.5 3.5 0 0 1-3.5 3.5H6a3.5 3.5 0 0 1-3.5-3.5V12.2A4.5 4.5 0 0 1 7 7.6Z" fill="#d7a080"/>
  <path d="M2.5 14h27v9.7a3.5 3.5 0 0 1-3.5 3.5H6a3.5 3.5 0 0 1-3.5-3.5V14Z" fill="#a86d63"/>
  <path d="M6.8 10.6h4" stroke="#f9dcc0" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="17" cy="17.8" r="7.1" fill="#f0c8a6"/>
  <circle cx="17" cy="17.8" r="5.1" fill="#343347"/>
  <path d="M14.2 17.6a2.9 2.9 0 0 1 2.8-2.7" stroke="#a9bdd0" stroke-width="1.1" stroke-linecap="round"/>
  <circle cx="25.9" cy="11.3" r="1" fill="#f9e6cd"/>
 </g>`,
 album:`<rect x="3.3" y="6.2" width="20.5" height="21.3" rx="2.5" fill="#a97785" transform="rotate(-14 13 16)"/>
  <g transform="rotate(9 19 16)">
   <rect x="8.2" y="3.5" width="21" height="24" rx="2.6" fill="#f2d9b9"/>
   <rect x="10.9" y="6.2" width="15.6" height="14.3" rx="1.1" fill="#91aaa8"/>
   <circle cx="22.2" cy="10" r="1.7" fill="#f6ddb6"/>
   <path d="m10.9 17.9 4.8-5.1 4.2 4 2.7-2.7 3.9 3.7v1.7c0 .6-.5 1-1.1 1H12a1.1 1.1 0 0 1-1.1-1.1v-1.5Z" fill="#435d66"/>
   <path d="M15.7 23.9h6.2" stroke="#c19b84" stroke-width="1" stroke-linecap="round"/>
  </g>`,
};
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
  progress:!p?'':p.count+'/2 selesai'};
}
function repaint(){
 const {day,reply,progress}=snapshot();
 const {prompt}=activity57(day,SPARK_DAILY);
 const root=$('sparkHome61');
 if(!root.dataset.ready61)return;
 const g=q=>root.querySelector(q);
 set(g('[data-today-title61]'),prompt[0]);set(g('[data-prompt61]'),prompt[1]);set(g('[data-challenge61]'),prompt[2]);
 set(g('[data-reply-stat61]'),reply||(serviceState==='error'?'Status belum tersedia':'Mengecek status…'));
 set(g('.sparkDailyAction642'),reply&&reply!=='Belum ada jawaban'?'Buka':'Jawab');
 set(g('[data-progress61]'),progress||'Opsional');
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
 const art=marks[mode];if(!art)return;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 svg.dataset.object642=mode;
 svg.innerHTML=art;root.prepend(svg);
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
  const welcome=add(root,'section','','sparkCover642 sparkWelcome642');
  add(welcome,'small','Spark','sparkLabel642');
  add(welcome,'h3','Mulai cerita lu','sparkTitle642');
  add(welcome,'p','Belum ada relasi aktif','empty61');
  action(welcome,store.INCOMING.length?'Lihat undangan masuk':'Undang warga',()=>{
   manage.open=true;
   if(store.INCOMING.length){document.querySelector('[data-s35=invite]').click();$('incomingListWrap').scrollIntoView({block:'nearest'});}
   else {$('partnerInput').focus();}
  },'sparkInvite642');
  return;
 }
 root.dataset.ready61='1';
 const pair=add(root,'section','','peer61 sparkCover642'),identity=add(pair,'div','','sparkIdentity642');
 add(identity,'small','Ruang berdua','sparkLabel642');
 add(identity,'h3','Cerita berdua','sparkTitle642');
 add(identity,'strong','@'+selected,'sparkPartner642');
 if(names.length>1){
  const select=add(identity,'select');select.setAttribute('aria-label','Pilih partner Spark');
  identity.classList.add('hasSwitch642');
  for(const name of names){const o=add(select,'option','@'+name);o.value=name;o.selected=name===selected}
  select.onchange=()=>{selected=select.value;renderHome61(viewer);root.querySelector('select')?.focus({preventScroll:true})};
 }
 const todayBox=add(root,'section','','today61');todayBox.setAttribute('aria-label','Tukar jawaban hari ini');
 todayBox.classList.add('sparkToday642');
 const dayLine=add(todayBox,'div','','eyebrow61');add(dayLine,'small','Hari ini','sparkTodayLabel642');
 add(dayLine,'small','','live61').dataset.replyStat61='';
 const daily=action(todayBox,'',()=>show('answer',viewer),'sparkDaily642');
 const dailyCopy=add(daily,'span','','sparkDailyCopy642');
 add(dailyCopy,'strong').dataset.todayTitle61='';
 add(dailyCopy,'span').dataset.prompt61='';
 add(daily,'span','Jawab','sparkDailyAction642');
 const retry=action(todayBox,'Coba muat status lagi',()=>load(true),'plain61');retry.dataset.retry61='';retry.hidden=true;
 const toolbox=add(root,'section','','tools61');add(toolbox,'h3','Arsip & studio');
 const cards=add(toolbox,'div','','cards61');
 for(const [mode,[label,hint]] of Object.entries(actions)){
  if(mode==='pet')continue;
  const b=action(cards,'',()=>show(mode,viewer),'tile61');
  icon(b,mode);const copy=add(b,'span');add(copy,'strong',label);
  add(copy,'small',hint);const arrow=add(b,'span','›','sparkArrow642');arrow.setAttribute('aria-hidden','true');
 }
 const more=add(root,'details','','more62');add(more,'summary','Aktivitas lain');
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
