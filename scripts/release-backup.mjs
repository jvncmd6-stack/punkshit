import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import Database from 'better-sqlite3';

import {ENV} from '../src/config/env.js';
import {db} from '../src/database/db.js';

process.umask(0o077);

const commit=execFileSync(
  'git',['rev-parse','HEAD'],
  {encoding:'utf8'}
).trim();

const root=path.join(
  os.homedir(),
  'punkshit-backups',
  'releases',
  'recovery-'+Date.now()
);

fs.mkdirSync(root,{
  recursive:true,
  mode:0o700
});

const database=path.join(root,'punkshit.db');

await db.backup(database);

const copy=new Database(database);

const integrity=copy.pragma(
  'integrity_check',{simple:true}
);

const violations=copy.pragma('foreign_key_check');

if(integrity!=='ok'||violations.length){
  copy.close();
  throw new Error('Backup integrity failure');
}

const counts={};

for(const table of [
  'users',
  'inventory',
  'transactions',
  'spark_pairs',
  'spark_daily',
  'spark_shields',
  'member_personalization'
]){
  counts[table]=copy.prepare(
    'SELECT COUNT(*) n FROM '+table
  ).get().n;
}

// Test write transaction only on backup.
copy.exec('BEGIN IMMEDIATE');

try{
  copy.exec(`
    CREATE TABLE recovery_probe(
      value TEXT NOT NULL
    );

    INSERT INTO recovery_probe VALUES ('ok');
  `);

  const check=copy.prepare(
    'SELECT value FROM recovery_probe'
  ).get();

  if(check?.value!=='ok'){
    throw new Error('Recovery write test failed');
  }

}finally{
  copy.exec('ROLLBACK');
}

copy.pragma('wal_checkpoint(TRUNCATE)');
copy.pragma('journal_mode=DELETE');
copy.close();

console.log('PASS: SQLite backup and isolated write test');

if(!fs.existsSync(ENV.UPLOAD_DIR)){
  throw new Error('Upload directory unavailable');
}

execFileSync('tar',[
  '-czf',path.join(root,'uploads.tar.gz'),
  '-C',ENV.UPLOAD_DIR,'.'
]);

execFileSync('tar',[
  '-tzf',path.join(root,'uploads.tar.gz')
],{stdio:'ignore'});

console.log('PASS: Media archive readable');

if(!fs.existsSync('.env')){
  throw new Error('Environment file unavailable');
}

fs.copyFileSync(
  '.env',path.join(root,'environment.env')
);

fs.chmodSync(
  path.join(root,'environment.env'),0o600
);

console.log('PASS: Private configuration backup');

execFileSync('git',[
  'archive',
  '--format=tar.gz',
  '--output='+path.join(root,'source.tar.gz'),
  commit
]);

console.log('PASS: Source archive');

const manifest={
  version:'2.0-release-candidate',
  createdAt:new Date().toISOString(),
  commit,
  database:counts,
  restoreTest:'isolated SQLite write passed',
  mediaTest:'archive readable',
  node:process.version,
  files:{}
};

for(const name of [
  'punkshit.db',
  'uploads.tar.gz',
  'environment.env',
  'source.tar.gz'
]){
  const file=path.join(root,name);
  fs.chmodSync(file,0o600);

  manifest.files[name]={
    bytes:fs.statSync(file).size,
    sha256:crypto.createHash('sha256')
      .update(fs.readFileSync(file))
      .digest('hex')
  };
}

fs.writeFileSync(
  path.join(root,'manifest.json'),
  JSON.stringify(manifest,null,2),
  {mode:0o600}
);

db.close();

console.log('PASS: Recovery manifest and checksums');
console.log('RECOVERY BUNDLE:',root);
