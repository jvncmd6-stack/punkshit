import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {secretNotices57} from '../src/services/secretNotices57.mjs';
const db=new DatabaseSync(':memory:');
db.exec(`
 CREATE TABLE users(id TEXT PRIMARY KEY,is_frozen INTEGER);
 INSERT INTO users VALUES('A',0),('B',0),('C',0);
 CREATE TABLE kotak_secret_settings(user_id TEXT PRIMARY KEY,enabled INTEGER);
 INSERT INTO kotak_secret_settings VALUES('B',1),('C',1);
 CREATE TABLE kotak_secret_messages(id INTEGER,sender_id TEXT,recipient_id TEXT,text TEXT,status TEXT,reviewed_at INTEGER);
 INSERT INTO kotak_secret_messages VALUES
  (1,'A','B','private-sealed','ready',80),
  (2,'A','B','private-accepted','accepted',60),
  (3,'A','C','private-pending','pending',NULL),
  (4,'A','C','private-rejected','rejected',79),
  (5,'A','B','private-old','ready',-25);
 CREATE TABLE connection_blocks(user_id TEXT,blocked_id TEXT);
 CREATE TABLE kotak_secret_blocks(user_id TEXT,blocked_id TEXT);
`);
const run=id=>secretNotices57(db,id,0,100);
assert.deepEqual(run('B'),[{type:'secret57-in',key:'secret57:in:1',at:80}]);
assert.equal(run('C').length,0);
assert.equal(run('A').length,3);
assert(!JSON.stringify(run('A')).match(/private-|recipient|sender|accepted/));
db.exec("INSERT INTO connection_blocks VALUES('A','B')");
assert.equal(run('B').length,0);
db.exec("DELETE FROM connection_blocks; UPDATE kotak_secret_settings SET enabled=0 WHERE user_id='B'");
assert.equal(run('B').length,0);
db.exec("UPDATE kotak_secret_settings SET enabled=1 WHERE user_id='B'; INSERT INTO kotak_secret_blocks VALUES('B','A')");
assert.equal(run('B').length,0);
db.exec("DELETE FROM kotak_secret_blocks; UPDATE users SET is_frozen=1 WHERE id='A'");
assert.equal(run('B').length,0);
db.close();
console.log('OK V5.7 Anonymous Kabar: only sealed recipients, moderation status for sender, no text/identity, opt-in and block guards');
