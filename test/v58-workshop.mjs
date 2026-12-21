import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {winter41} from '../src/services/winter41.js';
import {board50} from '../src/services/board50.mjs';

const db=new DatabaseSync(':memory:');
db.transaction=fn=>{
 const wrap=begin=>(...args)=>{db.exec(begin);try{const v=fn(...args);db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}};
 return Object.assign(wrap('BEGIN'),{immediate:wrap('BEGIN IMMEDIATE')});
};
db.exec("CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,role TEXT,is_frozen INTEGER,psc INTEGER); INSERT INTO users VALUES ('1','Ken','member',0,42),('2','Rio','member',0,150),('3','Tia','owner',0,0);");
for(const name of ['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])
 db.exec('CREATE TABLE '+name+'(user_id TEXT,blocked_id TEXT)');
const start=Date.parse('2026-12-24T00:00:00+07:00'),end=Date.parse('2027-01-02T00:00:00+07:00');
let now=start-86400000;
let winter=winter41(db,()=>now);
const req=id=>({tgUser:{id},dbUser:{id}});
const workshop=(id,op,extra={})=>winter(req(id),'workshop58',{op,...extra});
const save=(id,look)=>winter(req(id),'snow49',{save:true,...look});
const who='1',other='2';
const accents={scarf:'aurora',face:'wink',hat:'earmuffs',badge:'lantern'};
assert.equal(workshop(who,'view').phase,'soon');
assert.equal(workshop(who,'view').milestones.visit.eligible,false);
assert.throws(()=>workshop(who,'claim',{milestone:'visit'}));
assert.throws(()=>save(who,accents));
assert.equal(save(other,{scarf:'ceri',face:'ceria',hat:'silinder',badge:'star'}).look.badge,'star');
const played=[];
let state=workshop(who,'start');
const session=state.game.session;
assert.equal(workshop(who,'start').game.session,session);
assert.equal(workshop(other,'view').game,null);
const submit=(id,g,sequence=g.pattern)=>workshop(id,'answer',{session:g.session,stage:g.stage,sequence});
assert.throws(()=>submit(other,state.game));
assert.throws(()=>workshop(who,'answer',{session,stage:3,sequence:state.game.pattern}));
const wrong=state.game.pattern.map((cue,i)=>i?cue:cue==='frost'?'pine':'frost');
assert.equal(submit(who,state.game,wrong).outcome,'wrong');
assert.deepEqual(workshop(who,'view').game,state.game);
for(let n=1;n<=3;n++){
 assert.equal(state.game.stage,n);
 assert.equal(state.game.pattern.length,n+2);
 played.push(state.game);
 state=submit(who,state.game);
 assert.equal(state.outcome,n===3?'crafted':'next');
}
assert.equal(state.game.complete,true);
assert.deepEqual(state.unlocks,{scarf:['aurora'],face:['wink'],hat:[],badge:[]});
assert.throws(()=>submit(who,played[2]));
assert.deepEqual({...save(who,{...accents,hat:'kupluk',badge:'star'}).look},{...accents,hat:'kupluk',badge:'star'});
assert.throws(()=>save(other,{...accents,hat:'kupluk',badge:'star'}));
const replay=workshop(who,'start').game;
assert.notEqual(replay.session,session);
assert.equal(replay.stage,1);
assert.deepEqual(workshop(who,'view').unlocks.scarf,['aurora']);
now+=90*60000;
assert.throws(()=>submit(who,replay));
assert.notEqual(workshop(who,'start').game.session,replay.session);

// Use real board actions. Its production timestamp source is Date.now().
const board=board50(db,winter,token=>'fixture:'+token);
now=start+2000;
const savedNow=Date.now;Date.now=()=>now;
try{
 db.prepare('INSERT INTO visits50 VALUES (?,?,?)').run('3',who,start-10);
 assert.equal(workshop(who,'view').milestones.visit.eligible,false);
 const token=board(req(other),{op:'share',on:true}).url.slice('fixture:snow50_'.length);
 board(req(who),{op:'view',token});
 assert.equal(workshop(who,'view').milestones.visit.eligible,true);
 assert.equal(workshop(other,'view').milestones.visit.eligible,false);
 assert.equal(workshop(who,'claim',{milestone:'visit'}).outcome,'claimed');
 assert.deepEqual(workshop(who,'claim',{milestone:'visit'}).unlocks.hat,['earmuffs']);
 board(req(who),{op:'send',kind:'surat',text:'Bukan kado',token});
 assert.throws(()=>workshop(who,'claim',{milestone:'titipan'}));
 board(req(who),{op:'send',kind:'kado',text:'Kado simbolis',token});
 assert.equal(workshop(who,'view').milestones.titipan.eligible,true);
 assert.equal(workshop(other,'view').milestones.titipan.eligible,false);
 const claim=workshop(who,'claim',{milestone:'titipan'});
 assert.deepEqual(claim.unlocks.badge,['lantern']);
 assert(!JSON.stringify(claim).includes('Kado simbolis'));
 assert.deepEqual({...save(who,accents).look},accents);
 assert.throws(()=>save(other,accents));
 for(const row of board(req(other),{op:'view'}).items)
  board(req(other),{op:'remove',id:row.id});
 assert.equal(workshop(who,'claim',{milestone:'titipan'}).milestones.titipan.claimed,true);
}finally{Date.now=savedNow}

winter=winter41(db,()=>now);
assert.deepEqual({...winter(req(who),'snow49',{}).look},accents);
assert.deepEqual(winter(req(who),'snow49',{}).unlocks,{scarf:['aurora'],face:['wink'],hat:['earmuffs'],badge:['lantern']});
assert.equal(db.prepare('SELECT count(*) n FROM snow_cosmetics58').get().n,4);
assert.equal(db.prepare("SELECT psc FROM users WHERE id='1'").get().psc,42);
assert.equal(db.prepare("SELECT psc FROM users WHERE id='2'").get().psc,150);
now=end;
assert.equal(workshop(who,'view').phase,'closed');
assert.deepEqual(workshop(who,'view').unlocks.badge,['lantern']);
assert.throws(()=>workshop(who,'start'));
assert.throws(()=>workshop(who,'claim',{milestone:'visit'}));
assert.throws(()=>save(who,accents));
db.close();
console.log('OK V5.8 Workshop three stages, retry, private run, real board proofs, idempotent awards, durable equip and unchanged PSC');
