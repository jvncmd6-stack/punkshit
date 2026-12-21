import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {winter41} from '../src/services/winter41.js';

const db=new DatabaseSync(':memory:');
db.transaction=fn=>{
 const wrap=begin=>(...args)=>{db.exec(begin);try{const result=fn(...args);db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
 return Object.assign(wrap('BEGIN'),{immediate:wrap('BEGIN IMMEDIATE')});
};
db.exec("CREATE TABLE users(id TEXT,role TEXT,is_frozen INTEGER); INSERT INTO users VALUES ('1','owner',0),('2','member',0),('3','admin',0);");
let now=Date.parse('2026-12-24T08:00:00Z');
const w=winter41(db,()=>now),req=id=>({tgUser:{id},dbUser:{id}});
const initial={title:'Edisi awal',body:'Pembuka\n\n## Agenda\nhello <x>\n\n## Catatan\nPenutup'};
const id=w({...req(1),storyFile:{mime:'image/webp',data:Buffer.from('test')}},'draft',initial);
const newer={id,title:'Edisi Natal',body:initial.body,expectedTitle:initial.title,expectedBody:initial.body};
assert.equal(w(req(2),'book').issues.length,0);
assert.throws(()=>w(req(2),'issue',{id}));
assert.throws(()=>w(req(2),'cover',{id}));
assert.throws(()=>w(req(2),'revise',newer));
assert.throws(()=>w(req(2),'publish',{id}));
assert.equal(w(req(3),'revise',newer),true);
assert.throws(()=>w(req(1),'revise',newer),/Draf sudah berubah/);
assert.match(w(req(1),'cover',{id}),/^data:image\/webp;base64,/);
assert.throws(()=>w(req(1),'publish',{id,expectedTitle:initial.title,expectedBody:initial.body}),/Versi draf berbeda/);
assert.equal(w(req(2),'news').stories.length,0);
assert.equal(w(req(1),'publish',{id,expectedTitle:newer.title,expectedBody:newer.body}),true);
assert.throws(()=>w(req(1),'publish',{id}));
assert.throws(()=>w(req(3),'revise',{...newer,expectedTitle:newer.title}));
assert.equal(w(req(2),'issue',{id}).title,'Edisi Natal');
assert.deepEqual(w(req(2),'news').stories.map(r=>r.id),[id]);
w(req(1),'draft',{title:'Judul privat',body:'draf berikut'});
assert.equal(w(req(2),'book').issues.length,1);
assert.equal(w(req(1),'book').issues.length,2);

const S={user:{id:'2'}};
let handler,box;
const covers=[];
const window={PunkCore:{S},PunkAPI:{post:async(path,body)=>({data:w(req(S.user.id),path.split('/').at(-1),body)})},
 PunkArena:{panel:()=>{box={classList:{add(){}},querySelector(s){return s==='[data-cover57]'||s==='[data-lead62]'?{replaceChildren(el){covers.push(el)}}:null},querySelectorAll(){return []}};return {live:()=>true,note(){},querySelector:()=>box}}}
};
const document={addEventListener(_type,fn){handler=fn},createElement(){return {}}};
vm.runInNewContext(readFileSync('js/winter41.js','utf8'),{window,document});
const open=async(w41,num)=>{handler({target:{closest:()=>({dataset:{w41,num}})}});await new Promise(setImmediate)};
await open('book');
assert(box.innerHTML.includes('Edisi Natal'));
assert(box.innerHTML.includes('Arsip edisi'));
assert.match(covers.at(-1).src,/^data:image\/webp;base64,/);
assert(!box.innerHTML.includes('Judul privat'));
assert(!box.innerHTML.includes('Meja redaksi'));
await open('issue',id);
assert(box.innerHTML.includes('Daftar isi'));
assert(box.innerHTML.includes('data-section57="1"'));
assert(box.innerHTML.includes('hello &#60;x&#62;'));
assert(!box.innerHTML.includes('hello <x>'));
assert(!box.innerHTML.includes('data-publish'));
S.user={id:'1'};
await open('book');
assert(box.innerHTML.includes('Meja redaksi'));
assert(box.innerHTML.includes('Judul privat'));
const draftId=w(req(1),'book').issues.find(r=>!r.published).id;
await open('preview',draftId);
assert(box.innerHTML.includes('Pratinjau privat'));
assert(box.innerHTML.includes('chron57-body'));
assert(!box.innerHTML.includes('data-publish'));

now+=86400000;
assert.equal(w(req(2),'news').stories.length,0);
assert.equal(w(req(2),'book').issues.length,1);
w(req(1),'withdraw',{id});
assert.throws(()=>w(req(2),'issue',{id}));
assert.equal(w(req(2),'book').issues.length,0);
S.user={id:'2'};await open('book');
assert(box.innerHTML.includes('Edisi perdana belum terbit'));
assert(!box.innerHTML.includes('Judul privat')&&!box.innerHTML.includes('Baca edisi terbaru'));
console.log('OK V5.7 Chronicle private draft and preview guard, text revision and cover, archive, official dedupe, reader TOC and role gates');
