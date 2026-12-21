import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const db=new DatabaseSync(':memory:');
db.exec(`PRAGMA foreign_keys=ON;
  CREATE TABLE users(id TEXT PRIMARY KEY,equipped_border_id TEXT,border_adj TEXT,pinned_gift_id TEXT);
  CREATE TABLE inventory(user_id TEXT,item_id TEXT);
  INSERT INTO users VALUES('11','frame','{"old":{"scale":1}}','["a","b","c","d"]'),('22','other','{}','["e"]');
  INSERT INTO inventory VALUES('11','frame'),('11','a'),('11','b'),('11','c'),('11','d'),('22','other'),('22','e');`);
db.transaction=f=>({immediate:()=>{
  db.exec('BEGIN IMMEDIATE');
  try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}
}});
const text=readFileSync('src/api/userRoutes.js','utf8');
const get=pattern=>{const m=text.match(pattern);assert.ok(m);return m[0]};
new Function('db',get(/db\.exec\(`CREATE TABLE IF NOT EXISTS profile_layout67 [\s\S]+?\);/))(db);
let handler;
const auth=()=>{};
const userRouter={post(route,guard,cb){assert.equal(route,'/profile/layout67');assert.equal(guard,auth);handler=cb}};
const catalog=new Map(['a','b','c','d','e','frame','other'].map((id,i)=>[id,{type:i<5?'gift':'border'}]));
new Function('db','userRouter','requireUser','getFullCatalogMap','parsePinnedGifts','parseJsonObject','attachExtraUserFields',
  get(/userRouter\.post\('\/profile\/layout67'[\s\S]+?\n\}\);/))(db,userRouter,auth,()=>catalog,JSON.parse,JSON.parse,v=>v);
const invoke=(id,body)=>{
  const output={};
  handler({dbUser:{id},body},{status(code){output.code=code;return this},json(data){output.data=data;return output}});
  return output;
};
const good={coverOrder:['d','c','a'],border:{id:'frame',x:8,y:-8,scale:.95}};
assert.equal(invoke('11',good).code,200);
const getOrder=id=>JSON.parse(db.prepare('SELECT ordering FROM profile_layout67 WHERE user_id=?').get(id).ordering);
const getBorder=id=>JSON.parse(db.prepare('SELECT border_adj FROM users WHERE id=?').get(id).border_adj);
assert.deepEqual(getOrder('11'),['d','c','a']);
assert.deepEqual(getBorder('11'),{old:{scale:1},frame:{x:8,y:-8,scale:.95}});
assert.equal(invoke('11',{...good,coverOrder:['d','e','a']}).code,400);
assert.equal(invoke('11',{...good,coverOrder:['b','b','b']}).code,400);
assert.equal(invoke('11',{...good,border:{...good.border,id:'other'}}).code,400);
assert.equal(invoke('11',{...good,border:{...good.border,x:9}}).code,400);
assert.equal(invoke('22',good).code,400);
db.prepare("DELETE FROM inventory WHERE user_id='11' AND item_id IN('frame','d')").run();
assert.equal(invoke('11',good).code,400);
assert.equal(invoke('11',{...good,coverOrder:['a','b','c']}).code,400);
assert.deepEqual(getOrder('11'),['d','c','a']);
assert.equal(invoke('11',{coverOrder:['c','b','a'],border:null}).code,200);
assert.deepEqual(getOrder('11'),['c','b','a']);
console.log('OK profile layout: atomic reorder/active owned border, cross-account and duplicate/stale rejection');
