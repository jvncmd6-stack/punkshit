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
import {moments36} from '../src/services/moments36.js';
db.exec(`CREATE TABLE users(id TEXT,username TEXT,is_frozen INTEGER DEFAULT 0);
INSERT INTO users VALUES('1','ken',0),('2','rio',0),('3','eve',0);
CREATE TABLE connection_blocks(user_id TEXT,blocked_id TEXT);`);
let now=100000000;
import {encode41} from '../src/services/media41.js';
import {award41,winter41} from '../src/services/winter41.js';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
db.exec(`ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'member';
UPDATE users SET role='owner' WHERE id='3';
CREATE TABLE v34_pairs(id INTEGER,a_id TEXT,b_id TEXT,user1 TEXT,user2 TEXT,status TEXT);
INSERT INTO v34_pairs VALUES(5,'1','2','ken','rio','paired');`);
const req=id=>({tgUser:{id},dbUser:{id}});
const m=moments36(db,()=>now),w=winter41(db,()=>now);
const dir=mkdtempSync(tmpdir()+'/t41-');
let file;
try{
 for(const ext of ['png','jpg','webp','mp4','mov','webm']){
  const video=['mp4','mov','webm'].includes(ext);
  const path=dir+'/file.'+ext;
  execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=blue:s=128x192:d=0.5',...(video?['-f','lavfi','-i','sine=duration=0.5','-shortest']:['-frames:v','1']),'-threads','1',path]);
  file=await encode41(readFileSync(path));assert.equal(file.mime,video?'video/mp4':'image/webp');
  console.log(ext,file.mime,file.data.length);
 }
 await assert.rejects(encode41(Buffer.from('fake')));
}finally{rmSync(dir,{recursive:true,force:true})}
const a=req(1),b=req(2),c=req(3);
m.run({...a,storyFile:file},'create',{kind:'story',peer:'rio',text:'',keep:true});
const {id}=m.run(b,'list')[0];
assert.match(m.run(b,'media',{id}),/^data:video/);
assert.throws(()=>m.run(c,'media',{id}));
w(a,'primary',{id:5});assert.equal(w(a,'profile').primary,5);
db.exec("INSERT INTO connection_blocks VALUES('2','1')");
assert.throws(()=>m.run(b,'media',{id}));assert.equal(w(a,'profile').primary,0);
assert.throws(()=>w(a,'primary',{id:5}));
w(a,'chapter',{title:'Ken',body:'IC'});assert.equal(w(c,'profile').chapters.length,0);
assert.throws(()=>w(c,'remove',{id:1}));
const draft={title:'News',body:'IC'};
assert.throws(()=>w(a,'draft',draft));
const num=w({...c,storyFile:file},'draft',draft);
assert.throws(()=>w(a,'cover',{id:num}));w(c,'publish',{id:num});
assert.throws(()=>w(c,'publish',{id:num}));assert.equal(w(a,'news').stories.length,1);
now+=86400000;
assert.equal(w(a,'news').stories.length,0);assert.equal(w(a,'book').issues.length,1);
w(c,'withdraw',{id:num});assert.throws(()=>w(a,'issue',{id:num}));
assert.throws(()=>m.run(b,'media',{id}));m.run(a,'media',{id});
m.run(a,'delete',{id});assert.equal(db.prepare('SELECT count(*) n FROM media41').get().n,0);
assert.throws(()=>w(a,'claim'));
now=Date.parse('2026-12-23T17:00Z');
assert.equal(w(a,'claim'),1);assert.equal(w(a,'claim'),0);
now=Date.parse('2027-01-01T17:00Z');assert.throws(()=>w(b,'claim'));
for(let i=0;i<2;i++)award41(db,1,'memory');
assert.deepEqual(w(a,'bag').owned.sort(),['memory','snow']);
console.log('OK media, archive, privacy, primary, chapter, editorial, event and rewards');
m.run({...a,storyFile:file},'create',{kind:'story',audience:'community',peer:'',text:''});
assert.equal(m.run(b,'list').length,0);
const shared=m.run(c,'list')[0];assert(shared.community);
assert.throws(()=>m.run(b,'media',shared));assert.throws(()=>m.run(c,'delete',shared));
m.run(c,'seen',shared);assert(m.run(c,'list')[0].seen);
db.exec('DELETE FROM connection_blocks');
assert(!m.run(b,'list')[0].seen);
now+=86400000;m.purge();assert.equal(db.prepare('SELECT count(*) n FROM views41').get().n,0);
console.log('OK community visibility, blocking, seen, purge');
