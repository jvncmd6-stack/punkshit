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
import {tandem51} from '../src/services/tandem51.mjs'
import {readFileSync} from 'node:fs'
db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,is_frozen INTEGER DEFAULT 0);
INSERT INTO users VALUES('1','Ken',0),('2','Partner',0),('3','Visitor',0),('4','Frozen',1);
CREATE TABLE connection_blocks(user_id TEXT,blocked_id TEXT)`)
const play=tandem51(db), invite=peer=>play('1',{op:'invite',peer})
for(const x of ['1','01','4','5'])assert(!invite(x))
const {id}=invite('2')
assert(!invite('2'))
const list=me=>play(me,{op:'list'}).items
assert.equal(list('3').length,0)
assert(!play('1',{op:'accept',id,rev:0}))
assert(!play('3',{op:'accept',id,rev:0}))
assert(play('2',{op:'accept',id,rev:0}))
db.exec("INSERT INTO connection_blocks VALUES('2','1')")
assert(!list('1').length)
assert(!play('1',{op:'lock',id,rev:1,value:32}))
db.exec('DELETE FROM connection_blocks')
for(let round=1;round<=6;round++){
 for(const phase of ['x','y']){
  const a=(phase==='x')===Boolean(round%2)?'1':'2',b=a==='1'?'2':'1'
  const r=list(a)[0]
  assert(r.mine&&!list(b)[0].mine)
  assert.equal(r.phase,phase)
  const arg={op:'lock',id,rev:r.rev,value:round===4?0:r['t'+phase]}
  assert(!play(b,arg));assert(!play(a,{...arg,value:101}))
  assert(play(a,arg));assert(!play(a,arg))
 }
}
assert.equal(list('1')[0].hits,5)
assert.deepEqual(list('1')[0].log,list('2')[0].log)
const next=invite('2')
assert(!play('2',{id:next.id,rev:0,op:'accept'},Date.now()+1800001))
assert(play('2',{id:next.id,rev:0,op:'stop'}))
assert(!play('2',{id:next.id,rev:1,op:'accept'}))
const css=readFileSync('css/play51.css','utf8')
assert.match(css,/gs-scroll51\{[^}]*min-height:0!important;overflow-y:auto!important/)
assert.match(readFileSync('js/gifts/gift-studio.js','utf8'),/scroll.scrollTop=scroll.scrollHeight/)
console.log('OK V5.1 two accounts, six rounds, hit/miss, privacy, expiry, reject, replay, Gift CSS')
import vm from 'node:vm'
const nodes=new Map()
const shell={isConnected:true,style:{setProperty(){}},setAttribute(){},addEventListener(){},contains:()=>false,
 querySelector(k){if(!nodes.has(k))nodes.set(k,{scrollTop:0,scrollHeight:890});return nodes.get(k)},
 querySelectorAll:()=>[]}
const win={PunkCore:{S:{user:{id:'1'}},esc:String},PunkGiftArt:{visual:()=>'',packageArt:()=>''},
 PunkAPI:{get:async k=>k.endsWith('catalog')?{balance:500,items:[{id:'coffee',name:'Coffee',price:50}],wraps:[{id:'rose',price:1}]}:{items:[{id:'2',name:'Partner'}]}}}
vm.runInNewContext(readFileSync('js/gifts/gift-studio.js','utf8'),{window:win,document:{createElement:()=>shell,body:{appendChild(){}},addEventListener(){}},clearTimeout})
await win.PunkGiftStudio.open()
const click=(name,dataset={})=>shell.onclick({target:{closest:()=>({dataset,hasAttribute:k=>k===name})}})
const sc=nodes.get('.gs-scroll51'),body=nodes.get('[data-gs-body]')
sc.scrollTop=216
await click('data-gs-item',{gsItem:'coffee'})
assert.equal(sc.scrollTop,0)
assert(body.innerHTML.includes('Partner')&&body.innerHTML.includes('51 PSC')&&body.innerHTML.includes('data-gs-send'))
await click('data-down51')
assert.equal(sc.scrollTop,890)
await click('data-gs-back')
assert.equal(sc.scrollTop,216)
console.log('OK Gift UI simulation: Coffee, recipient, wrap, total, jump, catalog offset')
const source=readFileSync('src/api/socialRoutes.js','utf8')
const handler=source.slice(source.indexOf("socialRouter.post('/meme'")).split('\n});')[0]+'\n});'
for(const ok of [[],['Grup'],['Channel Info'],['Grup','Channel Info']]){
 let fn,reply,status=200,feeds=0
 vm.runInNewContext(handler,{
  socialRouter:{post(...args){fn=args.at(-1)}},requireUser(){},uploadMem:{single(){}},
  processAndSaveImage:async()=>'/m.png',getBot:()=>({api:{sendPhoto:async dest=>{if(!ok.includes(dest))throw Error('offline')}}}),
  ENV:{GROUP_ID:'Grup',CHANNEL_ID:'Channel Info',UPLOAD_DIR:'test'},path:{basename:String,join:String},fs:{existsSync:()=>true},buildMiniAppUrl:()=>'',escHtml:String,InputFile:class{},console:{error(){}},addFeed(){feeds++}
 })
 await fn({file:{},body:{target:'both'},dbUser:{name:'Ken'}},{status(n){status=n;return this},json(x){reply=x}})
 assert.equal(status,ok.length?200:502)
 assert.deepEqual(Array.from(reply.delivered||[]),ok)
 assert.equal(feeds,Number(ok.length>0))
}
console.log('OK Papan Warga simulated Telegram: none, group, channel, both')
