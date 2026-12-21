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
import {normal50,date50,pay50,calendar50,initBirth50,status50} from '../src/services/birthday50.mjs'
import {board50} from '../src/services/board50.mjs'
import {winter41} from '../src/services/winter41.js'
import {notices45,init45} from '../src/services/community45.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,birthday TEXT,is_frozen INTEGER DEFAULT 0,role TEXT DEFAULT 'member',psc INTEGER DEFAULT 0,cred INTEGER DEFAULT 0);
INSERT INTO users(id,name,birthday) VALUES ('1','Ken','02-06'),('2','Rio','06-02'),('3','Dea','02-06');
CREATE TABLE transactions(user_id TEXT,type TEXT,amount INTEGER,note TEXT,created_at INTEGER);
CREATE TABLE post_letters(id TEXT,recipient_id TEXT,sender_id TEXT,created_at INTEGER);
CREATE TABLE studio_gift_deliveries(id TEXT,recipient_id TEXT,sender_id TEXT,created_at INTEGER);
CREATE TABLE post_archive(user_id TEXT,letter_id TEXT);
CREATE TABLE polls(id TEXT,question TEXT,created_at INTEGER);
CREATE TABLE menfess(id TEXT,sender_id TEXT,created_at INTEGER,status TEXT);`)
for(const t of ['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'])db.exec('CREATE TABLE '+t+'(user_id TEXT,blocked_id TEXT)')
initBirth50(db);init45(db)
assert.equal(normal50('02-06'),'02-06')
assert.equal(normal50('08-21'),'21-08')
assert.equal(normal50('08-21',false),'')
assert.equal(normal50('29-02'),'29-02')
assert.equal(normal50('31-04'),'')
let now=Date.parse('2026-06-01T17:00Z')
assert.equal(date50(now).tag,'02-06')
assert.equal(pay50(db,'1',now-1),null)
assert.equal(pay50(db,'2',now),null)
assert.equal(pay50(db,'1',now).psc,150)
assert.equal(pay50(db,'1',now),null)
assert.equal(db.prepare("SELECT cred FROM users WHERE id='1'").get().cred,5)
db.prepare("INSERT INTO transactions VALUES('3','birthday',50,'old',?)").run(now)
assert.equal(pay50(db,'3',now),null)
assert(status50(db,3,now).alreadyClaimed)
assert.equal(pay50(db,1,Date.parse('2027-06-02T03:00Z')).psc,300)
assert.equal(calendar50(db,2,now).people.length,1)
db.exec("INSERT INTO birthday_share50 VALUES('1')")
assert.equal(calendar50(db,2,now).people.length,2)
const w=winter41(db,()=>now),b=board50(db,w,t=>t)
assert(notices45(db,{id:2},now-1).some(r=>r.type==='tomorrow50'))
assert(notices45(db,{id:2},now).some(r=>r.type==='today50'))
const req=id=>({tgUser:{id:String(id)},dbUser:{id:String(id)}})
const token=b(req(1),{op:'share',on:true}).url.slice(7)
const send={op:'send',token,kind:'surat',text:'Halo'}
assert.throws(()=>b(req(2),send))
now=Date.parse('2026-12-25T02:00Z')
assert.equal(b(req(2),{op:'view',token}).mine,false)
assert.equal(b(req(2),send).sent.length,1)
assert.throws(()=>b(req(2),send))
assert.throws(()=>b(req(2),{op:'admin'}))
assert.throws(()=>b(req(3),{op:'read',id:1}))
assert.equal(b(req(1),{op:'read',id:1}).body,'Halo')
assert.equal(b(req(1),{op:'view'}).items.length,1)
assert.equal(b(req(3),{op:'view',token}).items,undefined)
b({...req(2),storyFile:{data:Buffer.from('photo'),mime:'image/webp'}},{...send,kind:'foto'})
assert(b(req(1),{op:'read',id:2}).photo.startsWith('data:image/webp'))
db.exec("INSERT INTO connection_blocks VALUES('1','2')")
assert.throws(()=>b(req(2),{op:'view',token}))
assert.equal(b(req(1),{op:'view'}).items.length,0)
db.exec("DELETE FROM connection_blocks;UPDATE users SET role='owner' WHERE id='3'")
assert.equal(b(req(3),{op:'admin',pause:true}).deliveries,2)
assert.throws(()=>b(req(2),{...send,kind:'kado'}))
b(req(3),{op:'admin',pause:false})
b(req(1),{op:'share',on:false})
assert.throws(()=>b(req(2),{op:'view',token}))
now=Date.parse('2027-01-02T05:00Z')
assert.equal(b(req(1),{op:'read',id:1}).body,'Halo')
db.close()
const spark=readFileSync('spark.html','utf8')
assert(spark.indexOf('id="sparkHome61"')<spark.indexOf('id="slotsGrid"'))
assert.equal(spark.split('id="sparkDailyOpen"').length,2)
for(const [,s] of spark.matchAll(/<script type="module">([\s\S]*?)<\/script>/g))new vm.Script(s.replace(/import\s*\{[^}]+\}\s*from\s*"[^"]+";/g,''))
assert(readFileSync('css/festival50.css','utf8').includes('overflow-y:auto!important'))
console.log('OK V5 WIB, legacy payout, yearly exclusivity, calendar, board access, photo, pause, archive, Spark syntax and Gift CSS')
const elements={},node=()=>({dataset:{},textContent:'',querySelectorAll:()=>[],click(){this.onclick()},showModal(){this.open=true},close(){this.open=false}})
const get=k=>elements[k]??=node()
const examples=['answer','challenge','history','extra'].map(k=>({dataset:{idea61:k},hidden:false}))
get('sparkDailyDialog').querySelectorAll=()=>examples
const dailyCode=spark.split('<script type="module">').find(s=>s.includes('openSparkIdeas61')).split('</script>')[0].replace(/import\s*\{[^}]+\}\s*from\s*"[^"]+";/g,'')
const win={dispatchEvent(){}}
vm.runInNewContext(dailyCode,{window:win,Event,SPARK_DAILY:[['Title','Question','Task']],MutationObserver:class{observe(){}},document:{getElementById:get}})
get('pairGate').hidden=false;win.openSparkIdeas61('challenge');assert(!get('sparkDailyDialog').open)
get('pairGate').hidden=true;get('p2Name').textContent='Ken'
win.openSparkIdeas61('challenge')
assert(get('sparkDailyDialog').open)
assert.deepEqual(examples.map(n=>n.hidden),[true,false,true,true])
assert(get('sdPair').textContent.endsWith('Ken'))
get('sparkDailyDialog').close()
get('sparkDailyOpen').click()
assert.deepEqual(examples.map(n=>n.hidden),[false,false,false,false])
const club={owner:'1',share:true,people:[{id:'2',name:'Rio',birthday:date50(Date.now()).tag}],today:date50(Date.now()).tag}
const state={user:{id:'1'},events:[],curApp:'event',onlineUsers:[]}
const core={Views:{},S:state,esc:String,refresh(){}}
vm.runInNewContext(readFileSync('js/modules/07-kalender.js','utf8'),{window:{PunkCore:core,PunkAPI:{get:async()=>club}},document:{addEventListener(){}}})
core.Views.event()
await new Promise(r=>setImmediate(r))
assert(core.Views.event().includes('Ultah · Rio'))
state.user={id:'3'}
assert(!core.Views.event().includes('Ultah · Rio'))
const heights={},view={height:720,addEventListener(_,fn){this.update=fn},removeEventListener(){this.update=null}}
const shell={style:{setProperty(k,v){heights[k]=v}},setAttribute(){},querySelector:()=>node(),isConnected:true,contains:()=>false,addEventListener(){},remove(){}}
const fake={PunkCore:core,PunkAPI:{get:()=>new Promise(()=>{})},visualViewport:view}
vm.runInNewContext(readFileSync('js/gifts/gift-studio.js','utf8'),{window:fake,document:{createElement:()=>shell,body:{appendChild(){}},addEventListener(){}},clearTimeout})
fake.PunkGiftStudio.open()
assert.equal(heights['--gift-height'],'720px')
view.height=360;view.update()
assert.equal(heights['--gift-height'],'360px')
await shell.onclick({target:{closest:()=>({hasAttribute:()=>true})}})
assert.equal(view.update,null)
console.log('OK V5 UI simulation: Spark partner picker, offline birthdays, switch account, Gift viewport')
