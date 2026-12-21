import {randomInt,randomUUID} from 'node:crypto';
import {MomentError} from './moments36.js';

const cues=['frost','ember','pine','gold'];
const rounds=3;
const life=90*60*1000;
const awards={craft:[['scarf','aurora'],['face','wink']],visit:[['hat','earmuffs']],titipan:[['badge','lantern']]};
const defaults={scarf:['ceri','cemara','senja'],hat:['kupluk','silinder','tanpa'],face:['tenang','ceria'],badge:['none','star']};
const check=(ok,msg='Workshop tidak tersedia.')=>{if(!ok)throw new MomentError(msg)};
function pattern(size){
 const result=[];
 for(let i=0;i<size;i++){
  const options=cues.filter(cue=>cue!==result[i-1]);
  result.push(options[randomInt(options.length)]);
 }
 return result;
}
export function snowWorkshop58(db,{start,end}){
 db.exec(
  'CREATE TABLE IF NOT EXISTS snow_workshop_run58 (owner TEXT PRIMARY KEY, session TEXT NOT NULL, stage INTEGER NOT NULL,'+
  ' pattern TEXT NOT NULL, expires INTEGER NOT NULL, complete INTEGER NOT NULL DEFAULT 0);'+
  'CREATE TABLE IF NOT EXISTS snow_cosmetics58 (owner TEXT NOT NULL, slot TEXT NOT NULL, cosmetic TEXT NOT NULL,'+
  ' earned_at INTEGER NOT NULL, PRIMARY KEY(owner,slot,cosmetic));'
 );
 const getRun=db.prepare('SELECT session,stage,pattern,expires,complete FROM snow_workshop_run58 WHERE owner=?');
 const create=db.prepare('INSERT INTO snow_workshop_run58(owner,session,stage,pattern,expires,complete) VALUES (?,?,?,?,?,0) ON CONFLICT(owner) DO UPDATE SET session=excluded.session,stage=excluded.stage,pattern=excluded.pattern,expires=excluded.expires,complete=0');
 const advance=db.prepare('UPDATE snow_workshop_run58 SET stage=?,pattern=?,expires=?,complete=? WHERE owner=? AND session=?');
 const grant=db.prepare('INSERT OR IGNORE INTO snow_cosmetics58(owner,slot,cosmetic,earned_at) VALUES (?,?,?,?)');
 const own=db.prepare('SELECT 1 FROM snow_cosmetics58 WHERE owner=? AND slot=? AND cosmetic=?');
 const getUnlocks=db.prepare('SELECT slot,cosmetic FROM snow_cosmetics58 WHERE owner=? ORDER BY slot,cosmetic');
 const hasTable=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?");
 const proof={visit:null,titipan:null};
 function record(owner,reason,now){
  for(const [slot,cosmetic] of awards[reason])grant.run(owner,slot,cosmetic,now);
 }
 function unlocks(owner){
  const result={scarf:[],face:[],hat:[],badge:[]};
  for(const {slot,cosmetic} of getUnlocks.all(owner)){
   if(Object.hasOwn(result,slot))result[slot].push(cosmetic);
  }
  return result;
 }
 function allowed(owner,slot,cosmetic){
  return typeof cosmetic==='string'&&(defaults[slot].includes(cosmetic)||!!own.get(owner,slot,cosmetic));
 }
 function eligible(owner,reason){
  if(reason==='visit'&&hasTable.get('visits50')){
   proof.visit??=db.prepare('SELECT 1 FROM visits50 WHERE visitor=? AND recipient<>? AND at>=? AND at<? LIMIT 1');
   return !!proof.visit.get(owner,owner,start,end);
  }
  if(reason==='titipan'&&hasTable.get('keeps50')){
   proof.titipan??=db.prepare("SELECT 1 FROM keeps50 WHERE sender=? AND recipient<>? AND kind='kado' AND length(trim(body))>0 AND at>=? AND at<? LIMIT 1");
   return !!proof.titipan.get(owner,owner,start,end);
  }
  return false;
 }
 function playable(owner,phase,now){
  const row=getRun.get(owner);
  if(!row||!row.complete&&(row.expires<=now||phase==='closed'))return null;
  return {session:row.session,stage:row.stage,total:rounds,pattern:row.complete?[]:JSON.parse(row.pattern),complete:!!row.complete};
 }
 function view(owner,phase,now,outcome){
  const earned=unlocks(owner);
  const milestones=Object.fromEntries(['visit','titipan'].map(reason=>{
   const [slot,cosmetic]=awards[reason][0],claimed=earned[slot].includes(cosmetic);
   return [reason,{eligible:claimed||phase!=='soon'&&eligible(owner,reason),claimed}];
  }));
  return {owner,phase,unlocks:earned,milestones,game:playable(owner,phase,now),...(outcome?{outcome}:{})};
 }
 function run(owner,phase,now,input){
  const op=input?.op;
  if(op==='view')return view(owner,phase,now);
  check(phase!=='closed','Workshop sudah tutup. Aksesori tetap tersimpan di arsip.');
  if(op==='start'){
   const current=playable(owner,phase,now);
   if(!current||current.complete)create.run(owner,randomUUID(),1,JSON.stringify(pattern(3)),now+life);
   return view(owner,phase,now,'started');
  }
  if(op==='claim'){
   const reason=input.milestone;
   check(reason==='visit'||reason==='titipan','Pilih jejak workshop yang tersedia.');
   const [slot,cosmetic]=awards[reason][0];
   check(own.get(owner,slot,cosmetic)||(phase==='open'&&eligible(owner,reason)),
    'Jejak belum terpenuhi. Kunjungi papan warga atau kirim kado simbolis saat event berjalan.');
   record(owner,reason,now);
   return view(owner,phase,now,'claimed');
  }
  check(op==='answer');
  const game=playable(owner,phase,now);
  check(game&&!game.complete&&typeof input.session==='string'&&input.session===game.session&&input.stage===game.stage,
   'Sesi berbeda atau kedaluwarsa. Muat ulang workshop.');
  const sequence=input.sequence;
  check(Array.isArray(sequence)&&sequence.length===game.pattern.length&&sequence.every(cue=>cues.includes(cue)),
   'Lengkapi urutan pilihan dahulu.');
  if(sequence.some((cue,i)=>cue!==game.pattern[i]))return view(owner,phase,now,'wrong');
  const complete=game.stage===rounds,next=complete?rounds:game.stage+1;
  check(advance.run(next,JSON.stringify(complete?[]:pattern(next+2)),now+life,+complete,owner,game.session).changes,
   'Sesi berubah. Muat ulang workshop.');
  if(complete)record(owner,'craft',now);
  return view(owner,phase,now,complete?'crafted':'next');
 }
 return {run,unlocks,allowed};
}
