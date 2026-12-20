import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
let db;
try {
  const Database = require('better-sqlite3');
  db = new Database(':memory:');
} catch (err) {
  if (err.code !== 'MODULE_NOT_FOUND') throw err;
  const {DatabaseSync} = await import('node:sqlite');
  db = new DatabaseSync(':memory:');
  db.pragma = key=>db.prepare('PRAGMA '+key).get()[key];
  db.transaction = fn=>{
    const wrap = begin=>(...args)=>{
      db.exec(begin);
      try {
        const result=fn(...args);
        db.exec('COMMIT');
        return result;
      } catch(e) { db.exec('ROLLBACK'); throw e; }
    };
    return Object.assign(wrap('BEGIN'),{immediate:wrap('BEGIN IMMEDIATE')});
  };
}
import {gallery53} from '../src/services/gallery53.mjs'
import {winter41} from '../src/services/winter41.js'
import {board50} from '../src/services/board50.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,is_frozen INTEGER DEFAULT 0,role TEXT DEFAULT 'member');
INSERT INTO users(id,name) VALUES('1','Ken'),('2','Rio'),('3','Tia');
UPDATE users SET role='owner' WHERE id='3';`)
for(const t of ['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])db.exec('CREATE TABLE '+t+'(user_id TEXT,blocked_id TEXT)')
const gal=gallery53(db),file={mime:'image/webp',media:Buffer.from('safe-test'),thumb:Buffer.from('thumb')}
const first=gal('1',{op:'publish',caption:'Our moment'},file)
assert.equal(gal('2',{op:'list'}).items[0].name,'Ken')
assert(!('src' in gal('2',{op:'list'}).items[0]))
assert.equal(gal('2',{op:'detail',id:first.id}).item.src,'data:image/webp;base64,'+file.media.toString('base64'))
assert(gal('2',{op:'heart',id:first.id,on:true}).hearted)
assert(gal('2',{op:'detail',id:first.id}).item.hearted)
assert(!gal('2',{op:'heart',id:first.id,on:false}).hearted)
assert.throws(()=>gal('2',{op:'remove',id:first.id}))
assert(gal('2',{op:'report',id:first.id,reason:'privasi'}).reported)
assert.throws(()=>gal('2',{op:'list',filter:'review'}))
assert.equal(gal('3',{op:'list',filter:'review'}).items.length,1)
assert.equal(gal('3',{op:'detail',id:first.id}).item.reports[0].reason,'privasi')
db.exec("INSERT INTO connection_blocks VALUES('1','2')")
assert(!gal('2',{op:'list'}).items.length)
assert.throws(()=>gal('2',{op:'detail',id:first.id}))
assert(gal('3',{op:'dismiss',id:first.id}).dismissed)
assert(!gal('3',{op:'list',filter:'review'}).items.length)
assert(gal('1',{op:'remove',id:first.id}).removed)
assert.throws(()=>gal('3',{op:'detail',id:first.id}))
assert.throws(()=>gal('1',{op:'publish',caption:'x'},{...file,mime:'text/html'}))
db.exec('DELETE FROM connection_blocks')
const winter=winter41(db,()=>Date.parse('2026-12-24T01:00:00Z')),board=board50(db,winter,t=>t)
const req=id=>({tgUser:{id},dbUser:{id}})
const snow=(id,b)=>board(req(id),b)
assert.throws(()=>snow('1',{op:'discover',on:true}))
const token=snow('1',{op:'share',on:true}).url.slice(7)
assert(!snow('2',{op:'directory',q:''}).items.length)
assert(snow('1',{op:'discover',on:true}).discover)
assert.equal(snow('2',{op:'directory',q:'ke'}).items[0].token,token)
assert(!('items' in snow('2',{op:'directory'}).items[0]))
db.exec("INSERT INTO connection_blocks VALUES('1','2')")
assert(!snow('2',{op:'directory',q:''}).items.length)
db.exec('DELETE FROM connection_blocks')
snow('1',{op:'share',on:false})
assert(!snow('2',{op:'directory',q:''}).items.length)
assert.throws(()=>snow('2',{op:'view',token}))
console.log('OK V5.3 gallery list/detail, media limit, appreciation, moderation, privacy and Snowman discovery consent')
const today=new Date(Date.now()+25200000)
const start=Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate(),8)-25200000
const S={user:{id:'1',name:'Ken'},curApp:'event',events:[]}
const C={S,Views:{},esc:String,refresh(){}}
const rows={events:[{id:77,title:'Game Night V53',category:'gaming',startsAt:start,endsAt:start+86400000,phase:'upcoming',joinedCount:3,joined:false}]}
vm.runInNewContext(readFileSync('js/modules/07-kalender.js','utf8'),{window:{PunkCore:C,PunkAPI:{get:async p=>p==='/api/community/events'?rows:{owner:'1',people:[],today:'',tomorrow:''}}},document:{addEventListener(){}}})
C.Views.event()
await new Promise(r=>setImmediate(r))
assert(C.Views.event().includes('data-focus-event="77"'))
assert(C.Views.event().includes('Game Night V53'))
S.user={id:'2'}
assert(!C.Views.event().includes('Game Night V53'))
console.log('OK V5.3 community event calendar and account switch')
