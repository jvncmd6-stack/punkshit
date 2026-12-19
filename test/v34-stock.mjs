import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {initCheckout,reserve} from '../src/services/checkout.js';
const require=createRequire(import.meta.url);
let Database;
try { Database=require('better-sqlite3'); }
catch (e) {
  if (e.code!=='MODULE_NOT_FOUND') throw e;
  Database=(await import('node:sqlite')).DatabaseSync;
}
if (isMainThread) {
  const dir=mkdtempSync(join(tmpdir(),'psc-test-'));
  const path=join(dir,'test.sqlite');
  const db=new Database(path);
  const workers=[];
  try {
    db.exec(`PRAGMA journal_mode=WAL;
      CREATE TABLE items(id TEXT, type TEXT, stock INTEGER,price INTEGER);
      INSERT INTO items VALUES('last','gift',1,60);
      CREATE TABLE users(id TEXT,psc INTEGER,cred INTEGER,has_shared INTEGER,is_frozen INTEGER);
      INSERT INTO users VALUES('1',100,0,0,0),('2',100,0,0,0);
      CREATE TABLE inventory(user_id TEXT,item_id TEXT);`);
    initCheckout(db);
    const ready=['1','2'].map(id=>{
      const w=new Worker(new URL(import.meta.url),{workerData:{path,id}});
      workers.push(w);
      return once(w,'message');
    });
    await Promise.all(ready);
    const results=await Promise.all(workers.map(async w=>{
      const result=once(w,'message');
      w.postMessage('buy');
      return (await result)[0];
    }));
    assert.deepEqual(results.sort(),['ok','stock']);
    assert.equal(db.prepare('SELECT stock FROM items').get().stock,0);
    assert.equal(db.prepare('SELECT sum(psc) n FROM users').get().n,140);
    assert.equal(db.prepare('SELECT count(*) n FROM inventory').get().n,1);
    assert.equal(db.prepare('SELECT count(*) n FROM v34_requests').get().n,1);
    console.log('OK 2 SQLite connections, 1 purchase, 1 rejection, 60 PSC debited');
  } finally {
    await Promise.all(workers.map(w=>w.terminate()));
    db.close();
    rmSync(dir,{recursive:true,force:true});
  }
} else {
  const {path,id}=workerData;
  const db=new Database(path);
  db.exec('PRAGMA busy_timeout=5000');
  const item=db.prepare('SELECT * FROM items').get();
  const go=once(parentPort,'message');
  parentPort.postMessage('ready');
  await go;
  db.exec('BEGIN IMMEDIATE');
  let result='ok';
  try {
    reserve(db,{dbUser:{id},route:{path:'/shop/buy'},get:()=>id},60,item,1);
    db.prepare('INSERT INTO inventory VALUES(?,?)').run(id,item.id);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    result=e.message;
  }
  db.close();
  parentPort.postMessage(result);
}
