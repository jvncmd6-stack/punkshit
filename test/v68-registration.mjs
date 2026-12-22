import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { createRegister68, createRegisterHandler68, initRegister68, RegisterError68 } from '../src/services/register68.mjs';

function open(path) {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout=5000');
  // Adapt Node's real SQLite connection to the production better-sqlite3 interface.
  db.transaction = fn => ({ immediate: (...args) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const out = fn(...args);
      db.exec('COMMIT');
      return out;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  } });
  return db;
}

if (!isMainThread) {
  const db = open(workerData.path);
  const run = createRegister68(db);
  const lock = new Int32Array(workerData.gate);
  parentPort.postMessage({ ready: true });
  Atomics.wait(lock, 0, 0, 5000);
  const output = run({ id: workerData.uid, username: 'telegram_name' }, 'Nama Bertabrakan');
  db.close();
  parentPort.postMessage(output);
} else {
  const dir = await mkdtemp(join(tmpdir(), 'punkid-register68-'));
  const path = join(dir, 'test.sqlite');
  const db = open(path);
  try {
    db.exec(`PRAGMA journal_mode=WAL;
      CREATE TABLE users (
        id TEXT PRIMARY KEY, username TEXT, name TEXT NOT NULL, member_no TEXT NOT NULL,
        role TEXT, psc INT, presence TEXT, presence_at INT, created_at INT, is_frozen INT DEFAULT 0
      );
      CREATE TABLE transactions(user_id TEXT, type TEXT, amount INT, note TEXT, created_at INT);
      INSERT INTO users(id,name,member_no,psc) VALUES ('111','Warga Lama','PSK-1412',435),('112','Data lama','PSK-15ABC',12);`);
    initRegister68(db);
    const register = createRegister68(db, ['222']);
    const total = (table, id, key = 'id') => db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${key}=?`).get(String(id)).n;
    const hasStatus = status => e => e instanceof RegisterError68 && e.status === status;

    assert.throws(() => register({}, 'Nama'), hasStatus(401));
    assert.throws(() => register({ id: '../../unsafe' }, 'Nama'), hasStatus(401));
    assert.throws(() => register({ id: 334 }, ' A '), hasStatus(400));
    assert.throws(() => register({ id: 334 }, ['malformed']), hasStatus(400));
    assert.equal(total('users', 334), 0);

    const owner = register({ id: 222, username: 'verified_name', first_name: 'Telegram' }, '  Ken Baru  ', 1700000000);
    assert.equal(owner.created, true);
    assert.equal(owner.user.id, '222');
    assert.equal(owner.user.role, 'owner');
    assert.equal(owner.user.username, 'verified_name');
    assert.equal(owner.user.name, 'Ken Baru');
    assert.equal(owner.user.member_no, 'PSK-1413');
    assert.equal(owner.user.psc, 110);
    const tx = db.prepare('SELECT * FROM transactions WHERE user_id=?').get('222');
    assert.equal(tx.type, 'bonus');
    assert.equal(tx.amount, 110);
    assert.equal(tx.created_at, owner.user.created_at);
    db.prepare('UPDATE users SET psc=50 WHERE id=?').run('222');
    const repeat = register({ id: 222, username: 'different' }, 'x');
    assert.equal(repeat.created, false);
    assert.equal(repeat.user.psc, 50);
    assert.equal(repeat.user.name, 'Ken Baru');
    assert.equal(total('transactions', 222, 'user_id'), 1);
    assert.equal(register({ id: 111 }, 'x').user.psc, 435, 'legacy account remains unchanged');
    assert.equal(total('transactions', 111, 'user_id'), 0, 'no blind historic top-up');
    db.prepare('UPDATE users SET is_frozen=1 WHERE id=?').run('111');
    assert.throws(() => register({ id: 111 }, 'Warga Lama'), hasStatus(403));

    db.exec(`CREATE TRIGGER fail_bonus BEFORE INSERT ON transactions WHEN NEW.user_id='333'
      BEGIN SELECT RAISE(ABORT,'fixture rollback'); END;`);
    assert.throws(() => register({ id: 333 }, 'Gagal Ledger'), /fixture rollback/);
    assert.equal(total('users', 333), 0);
    assert.equal(total('transactions', 333, 'user_id'), 0);
    db.exec('DROP TRIGGER fail_bonus');
    assert.equal(register({ id: 333 }, 'Daftar Ulang').user.member_no, 'PSK-1414', 'rollback leaves allocator intact');
    db.prepare('DELETE FROM users WHERE id=?').run('333');
    assert.equal(register({ id: 335, first_name: 'Fallback' }, '').user.member_no, 'PSK-1415', 'deletion does not release issued number');

    const gate = new SharedArrayBuffer(4);
    let prepared = 0;
    const parallel = [441, 441, 442].map(uid => new Promise((resolve, reject) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { path, gate, uid } });
      w.on('message', message => {
        if (message.ready) {
          if (++prepared === 3) {
            Atomics.store(new Int32Array(gate), 0, 1);
            Atomics.notify(new Int32Array(gate), 0, 3);
          }
        } else resolve(message);
      });
      w.on('error', reject);
      w.on('exit', code => { if (code) reject(new Error(`worker exited ${code}`)); });
    }));
    const [raceA, raceB, newOther] = await Promise.all(parallel);
    assert.equal(Number(raceA.created) + Number(raceB.created), 1);
    assert.equal(raceA.user.id, '441');
    assert.equal(raceA.user.member_no, raceB.user.member_no);
    assert.notEqual(newOther.user.member_no, raceA.user.member_no);
    assert.equal(total('transactions', 441, 'user_id'), 1);
    assert.equal(total('transactions', 442, 'user_id'), 1);

    const events = [];
    const handler = createRegisterHandler68({
      save: register, format: user => user,
      photo: id => { events.push(['photo', id]); return new Promise(() => {}); },
      welcome: user => { events.push(['welcome', user.id]); throw new Error('mock offline'); },
      onEffectError: kind => { events.push(['failed', kind]); }
    });
    function request(req) {
      const result={status:200};
      handler(req, {
        set(key,value){result[key]=value;return this;},
        status(code){result.status=code;return this;},
        json(body){result.body=body;return this;}
      }, e=> {result.error=e;});
      return result;
    }
    const launched = request({tgUser:{id:550,username:'real'},body:{id:222,role:'owner',username:'fake',psc:'9999',name:'Baru'}});
    assert.equal(launched.status,200);
    assert.equal(launched['Cache-Control'],'private, no-store');
    assert.equal(launched.body.user.id,'550');
    assert.equal(launched.body.user.username,'real');
    assert.equal(launched.body.user.role,'member');
    assert.equal(launched.body.user.psc,110);
    assert.deepEqual(events,[],'response cannot wait on integrations');
    const rejected = request({body:{id:550,name:'Unauthenticated'}});
    assert.equal(rejected.status,401);
    const repeated = request({tgUser:{id:550},body:{name:'Does not overwrite'}});
    assert.equal(repeated.body.user.name,'Baru');
    assert.equal(total('transactions',550,'user_id'),1);
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(events,[['photo','550'],['welcome','550'],['failed','welcome']],'no other attempt sends a welcome');

    const authSource = await readFile(new URL('../src/middlewares/authTma.js', import.meta.url), 'utf8');
    const apiSource = await readFile(new URL('../src/api/userRoutes.js', import.meta.url), 'utf8');
    const serverSource = await readFile(new URL('../server.js', import.meta.url), 'utf8');
    assert.ok(serverSource.indexOf("app.use('/api', authTma)") < serverSource.indexOf("app.use('/api', userRouter)"));
    const me = apiSource.match(/userRouter\.get\('\/me',[\s\S]*?^\}\);/m)?.[0];
    assert.ok(me);
    assert.doesNotMatch(me, /await|syncTelegramAvatar|refreshTelegramPhotoOnly/);
    assert.match(apiSource, /photo: \(uid, tgUser\) => queueTelegramAvatarSync\(uid, tgUser, ''\)/);
    assert.match(authSource, /queueTelegramAvatarSync\(uid, tgUser, user\.photo_url/);
    const queueBody = authSource.match(/export (function queueTelegramAvatarSync[\s\S]*?^\})/m)?.[1];
    assert.ok(queueBody);
    const calls = [];
    const schedule = new Function('avatarSyncCooldown','syncTelegramAvatar',queueBody+'; return queueTelegramAvatarSync')(
      new Map(), (...args) => { calls.push(args); return Promise.resolve(); }
    );
    const first = schedule('550',{id:550},'');
    const duplicate = schedule('550',{id:550},'');
    await Promise.all([first,duplicate]);
    assert.deepEqual(calls,[['550',{id:550},{expectedPhotoUrl:''}]],'startup and registration dedupe the same initial avatar');
  } finally {
    db.close();
    await rm(dir,{force:true,recursive:true});
  }
  console.log('OK registration: auth-bound identity, validation, SQLite concurrent retries, monotonic PunkID, ledger rollback, response independent of Telegram');
}
