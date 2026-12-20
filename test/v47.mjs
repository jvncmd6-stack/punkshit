import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {inbox44,hidden44} from '../src/services/inbox44.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let db;
try {const Database=require('better-sqlite3');db=new Database(':memory:')}
catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;const {DatabaseSync}=await import('node:sqlite');db=new DatabaseSync(':memory:')}
import {mount47} from '../src/services/live47.mjs'
import {EventEmitter} from 'node:events'
db.exec(`CREATE TABLE post_letters(recipient_id TEXT);
CREATE TABLE menfess(status TEXT,created_at INTEGER,sender_id TEXT);
CREATE TABLE issues41(published INTEGER,withdrawn INTEGER);
CREATE TABLE poll_end45(ends INTEGER);`)
const routes={}
const flush=mount47({use(){},get(path,guard,f){routes[path]=f}},db,()=>{})
const connect=id=>{
 const r=Object.assign(new EventEmitter(),{frames:[],set(){},write(x){this.frames.push(x);return true}})
 routes['/api/system47/live']({dbUser:{id}},r)
 return r
}
const a=connect(1),b=connect(2)
db.exec('BEGIN;INSERT INTO post_letters VALUES(1);ROLLBACK')
flush();assert.equal(a.frames.length,1)
db.exec('INSERT INTO post_letters VALUES(1),(1)')
flush();assert.deepEqual(a.frames,['data: ready\n\n','data: refresh\n\n']);assert.equal(b.frames.length,1)
a.emit('close');b.emit('close')
const health=role=>routes['/api/system47/health']({dbUser:{role}},{set(){},sendStatus(n){return n},json(d){return d.data}})
assert.equal(health('admin'),403);assert.equal(health('owner').streams,0)
assert.match(db.prepare("EXPLAIN QUERY PLAN SELECT count(*) FROM menfess WHERE status='pending' AND created_at>0").get().detail,/mf_queue47/)
db.close()
let count=0
const window={PUNK_CONFIG:{API_URL:'https://example.org'},Telegram:{WebApp:{initData:'test'}},PunkCore:{S:{user:{id:1}}}}
vm.runInNewContext(readFileSync('js/api.js','utf8'),{window,URL,AbortController,setTimeout,clearTimeout,document:{getElementById(){return null}},fetch:async()=>{count++;return new Response('{"n":1}')}})
const api=window.PunkAPI,help='/api/rules-help',inbox='/api/members/inbox-summary'
const [x,y]=await Promise.all([api.get(help),api.get(help)])
x.n=2;assert.equal(y.n,1);await api.get(help);assert.equal(count,1)
window.PunkCore.S.user.id=2;await api.get(help);assert.equal(count,2)
await Promise.all([api.get(inbox),api.get(inbox)]);await api.get(inbox);assert.equal(count,4)
await api.post('/api/other',{});await api.get(help);assert.equal(count,6)
console.log('OK V4.7 delivery, rollback, privacy, owner health, index, GET scope and invalidation')
let seen=[]
vm.runInNewContext(readFileSync('js/api.js','utf8'),{window,URL,TextDecoder,fetch:async(url,options)=>{
 assert.equal(url,'https://example.org/api/system47/live')
 assert.equal(options.headers.Authorization,'tma test')
 return new Response(new ReadableStream({start(c){
  for(const part of ['data: rea','dy\n\n: ping\n\ndata: ref','resh\n\n'])c.enqueue(new TextEncoder().encode(part))
  c.close()
 }}),{headers:{'content-type':'text/event-stream'}})
}})
await window.PunkAPI.live47(new AbortController().signal,k=>{if(k!=='tick')seen.push(k)})
assert.deepEqual(seen,['ready','refresh'])
console.log('OK V4.7 split stream frames')
