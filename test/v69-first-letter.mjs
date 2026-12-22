import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createRegister68, initRegister68 } from '../src/services/register68.mjs';
import { acknowledgeFirstLetter69, pendingFirstLetter69 } from '../src/services/firstLetter69.mjs';

const db = new DatabaseSync(':memory:');
db.exec(`PRAGMA foreign_keys=ON;
  CREATE TABLE users(id TEXT PRIMARY KEY,username TEXT,name TEXT,member_no TEXT,role TEXT,psc INTEGER,presence TEXT,presence_at INTEGER,created_at INTEGER);
  CREATE TABLE transactions(user_id TEXT,type TEXT,amount INTEGER,note TEXT,created_at INTEGER);
  INSERT INTO users(id,name,member_no,psc) VALUES('1','Existing','PSK-1001',55);
`);
db.transaction = fn => ({ immediate : (...args) => {
  db.exec('BEGIN IMMEDIATE');
  try { const result = fn(...args); db.exec('COMMIT'); return result; }
  catch(error){ db.exec('ROLLBACK'); throw error; }
} });
initRegister68(db);
const register = createRegister68(db);
assert.equal(pendingFirstLetter69(db,'1'),null);
assert.equal(register({id:1},'Existing').firstLetter69,null);
assert.equal(acknowledgeFirstLetter69(db,'1',111),false);

const newAccount = register({id:2},'Ken Baru',220);
assert.equal(newAccount.user.psc,110);
assert.deepEqual(newAccount.firstLetter69,{pending:true});
assert.deepEqual(pendingFirstLetter69(db,'2'),{pending:true}, 'GET after lost response recovers unread state');
assert.deepEqual(register({id:2},'Retransmit',221).firstLetter69,{pending:true});
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM first_letter69 WHERE user_id='2'").get().n,1);

const another=register({id:3},'Tetangga',299);
assert.deepEqual(another.firstLetter69,{pending:true});
assert.equal(acknowledgeFirstLetter69(db,'3',310),true);
assert.deepEqual(pendingFirstLetter69(db,'2'),{pending:true},'another account cannot change this state');
assert.equal(acknowledgeFirstLetter69(db,'2',339),true);
assert.equal(acknowledgeFirstLetter69(db,'2',341),true,'a lost acknowledgment response can be retried');
assert.equal(db.prepare("SELECT acknowledged_at FROM first_letter69 WHERE user_id='2'").get().acknowledged_at,339);
assert.equal(pendingFirstLetter69(db,'2'),null);
assert.equal(register({id:2},'Existing',400).firstLetter69,null,'registration retry does not recreate a read letter');

db.exec(`CREATE TRIGGER fail_letter BEFORE INSERT ON first_letter69 WHEN NEW.user_id='8' BEGIN SELECT RAISE(ABORT,'letter fixture rollback'); END;`);
assert.throws(()=>register({id:8},'Retry',421),/letter fixture rollback/);
for(const [table,key] of [['users','id'],['transactions','user_id'],['first_letter69','user_id']]){
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${key}='8'`).get().n,0);
}
assert.equal(register({id:9},'Final',450).user.member_no,'PSK-1004');

const routes = readFileSync(new URL('../src/api/userRoutes.js',import.meta.url),'utf8');
const endpoint = routes.match(/userRouter\.post\('\/profile\/first-letter69\/ack',[\s\S]+?^\}\);/m)[0];
let handler;
const guard = ()=>{};
new Function('userRouter','requireUser','acknowledgeFirstLetter69','db',endpoint)(
  { post(route,requireUser,run){ assert.equal(requireUser,guard); handler=run; } },guard,acknowledgeFirstLetter69,db
);
function ack(tgId,dbId,body){
  const result = {code:200};
  handler({tgUser:{id:tgId},dbUser:{id:dbId},body},{
    set(){return this;},status(code){result.code=code;return this;},json(payload){result.payload=payload;}
  });
  return result;
}
assert.equal(ack(1,9,{userId:9}).code,403);
assert.equal(ack(1,1,{userId:9}).code,404);
assert.deepEqual(pendingFirstLetter69(db,9),{pending:true});
assert.equal(ack(9,9,{userId:1}).payload.acknowledged,true);
const publicRoute = routes.match(/userRouter\.get\('\/users\/profile\/[\s\S]+?^\}\);/m)?.[0];
assert.ok(publicRoute);
assert.doesNotMatch(publicRoute,/firstLetter69|pendingFirstLetter69/);
db.close();
console.log('OK first letter grant/read/ack: atomic with ID and PSC; owner-only, no backfill, no duplicate after retries');
