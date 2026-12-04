import Database from 'better-sqlite3';
import assert from 'node:assert/strict';

import {
  installSparkMaintenance
} from '../src/services/spark/maintenance.js';

const db=new Database(':memory:');

const tables=[
  'spark_pairs',
  'spark_daily',
  'spark_shields',
  'spark_identity_bindings',
  'spark_journal_sessions',
  'spark_journal_entries',
  'spark_journal_photos'
];

for(const table of tables){
  db.exec(`
    CREATE TABLE ${table}(
      id INTEGER PRIMARY KEY,
      value TEXT
    );

    INSERT INTO ${table}
    VALUES (1,'preserved');
  `);
}

db.exec(`
  CREATE TABLE unrelated(
    id INTEGER PRIMARY KEY
  )
`);

installSparkMaintenance(db);
installSparkMaintenance(db);

for(const table of tables){
  assert.throws(()=>db.exec(`
    INSERT INTO ${table}
    VALUES(2,'new')
  `),/Spark maintenance/);

  assert.throws(()=>db.exec(`
    UPDATE ${table}
    SET value='modified'
  `),/Spark maintenance/);

  assert.throws(()=>db.exec(`
    DELETE FROM ${table}
  `),/Spark maintenance/);

  assert.equal(
    db.prepare(`
      SELECT value FROM ${table}
    `).get().value,
    'preserved'
  );

  console.log('PASS: Protected',table);
}

db.exec('INSERT INTO unrelated VALUES (1)');

assert.equal(
  db.prepare('SELECT COUNT(*) n FROM unrelated')
    .get().n,1
);

console.log('PASS: Unrelated tables unaffected');

db.close();

console.log('ALL SPARK MAINTENANCE TESTS PASSED');
