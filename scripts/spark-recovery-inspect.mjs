import Database from 'better-sqlite3';
import {ENV} from '../src/config/env.js';
import assert from 'node:assert/strict';

const db=new Database(ENV.DB_PATH,{
  readonly:true,
  fileMustExist:true
});

db.pragma('query_only = ON');
db.pragma('busy_timeout = 5000');

const tables=[
  'spark_pairs',
  'spark_daily',
  'spark_shields',
  'spark_identity_bindings',
  'spark_journal_sessions',
  'spark_journal_entries',
  'spark_journal_photos'
];

const norm=v=>String(v||'')
  .trim().replace(/^@+/,'').toLowerCase();

function exists(table){
  return Boolean(db.prepare(`
    SELECT 1 FROM sqlite_master
    WHERE type='table' AND name=?
  `).get(table));
}

try{
  db.exec('BEGIN');

  console.log('=== DATABASE PROTECTION ===');

  assert.equal(
    db.pragma('quick_check',{simple:true}),
    'ok'
  );

  let protectedCount=0;

  for(const table of tables){
    assert.ok(exists(table),table);

    const total=db.prepare(
      `SELECT COUNT(*) AS n FROM ${table}`
    ).get().n;

    const triggers=db.prepare(`
      SELECT name,sql FROM sqlite_master
      WHERE type='trigger' AND tbl_name=?
    `).all(table);

    const protectedOperations=[
      'insert','update','delete'
    ].filter(operation=>
      triggers.some(t=>
        t.name===
          'maintenance_'+table+'_'+operation &&
        /RAISE\s*\(\s*ABORT/i.test(t.sql||'')
      )
    ).length;

    protectedCount+=protectedOperations;

    console.log(
      table+': '+total+' records; '+
      protectedOperations+'/3 protections'
    );
  }

  assert.equal(protectedCount,21);

  console.log('PASS: All maintenance triggers present');

  console.log('=== MEMBER IDENTITY ===');

  const users=db.prepare(`
    SELECT id,username,created_at,is_frozen
    FROM users
  `).all();

  const byName=new Map();
  const byId=new Map();

  for(const u of users){
    byId.set(String(u.id),u);

    const name=norm(u.username);

    if(!name)continue;

    if(!byName.has(name))byName.set(name,[]);
    byName.get(name).push(u);
  }

  const pairs=db.prepare(`
    SELECT id,user1,user2,status,
      streak,xp,created_at,
      last_qualified_date
    FROM spark_pairs
    ORDER BY id
  `).all();

  const stats={
    total:pairs.length,
    paired:0,
    pending:0,
    otherStatus:0,
    currentUniqueCandidates:0,
    missingUsername:0,
    ambiguousUsername:0,
    sameAccount:0,
    frozenCandidate:0,
    accountCreatedAfterPair:0,
    existingVerifiedBinding:0,
    inconsistentBinding:0,
    journalConsentPresent:0,
    manualEvidenceRequired:0
  };

  const candidates=db.prepare(`
    SELECT *
    FROM spark_identity_bindings
    WHERE pair_id=?
  `);

  const journals=db.prepare(`
    SELECT a_id,b_id,a_ok,b_ok
    FROM spark_journal_sessions
    WHERE pair_id=?
  `);

  for(const pair of pairs){
    if(pair.status==='pending'){
      stats.pending++;
      continue;
    }

    if(pair.status!=='paired'){
      stats.otherStatus++;
      continue;
    }

    stats.paired++;

    const a=byName.get(norm(pair.user1))||[];
    const b=byName.get(norm(pair.user2))||[];

    const binding=candidates.get(pair.id);
    const journal=journals.get(pair.id);

    if(journal?.a_ok&&journal?.b_ok){
      stats.journalConsentPresent++;
    }

    const compatible=
      binding?.legacy_a===pair.user1 &&
      binding?.legacy_b===pair.user2 &&
      binding?.pair_created_at===pair.created_at &&
      binding?.a_ok===1 &&
      binding?.b_ok===1 &&
      String(binding?.a_id)!==String(binding?.b_id) &&
      byId.has(String(binding?.a_id)) &&
      byId.has(String(binding?.b_id));

    if(binding?.verified_at){
      if(compatible){
        stats.existingVerifiedBinding++;
      }else{
        stats.inconsistentBinding++;
      }
    }

    // Existing binding is not automatically
    // proof of original historical ownership.
    stats.manualEvidenceRequired++;

    if(!a.length||!b.length){
      stats.missingUsername++;
      continue;
    }

    if(a.length!==1||b.length!==1){
      stats.ambiguousUsername++;
      continue;
    }

    if(String(a[0].id)===String(b[0].id)){
      stats.sameAccount++;
      continue;
    }

    if(a[0].is_frozen||b[0].is_frozen){
      stats.frozenCandidate++;
      continue;
    }

    if(Number(a[0].created_at)>Number(pair.created_at)||
       Number(b[0].created_at)>Number(pair.created_at)){
      stats.accountCreatedAfterPair++;
      continue;
    }

    stats.currentUniqueCandidates++;
  }

  for(const [key,value] of Object.entries(stats)){
    console.log(key+': '+value);
  }

  console.log('=== LEGACY PROGRESSION ===');

  const progression=db.prepare(`
    SELECT
      COALESCE(SUM(streak),0) AS totalStreak,
      COALESCE(SUM(xp),0) AS totalXP,
      COALESCE(MAX(streak),0) AS highestStreak,
      COALESCE(MAX(xp),0) AS highestXP
    FROM spark_pairs
  `).get();

  for(const [key,value] of Object.entries(progression)){
    console.log(key+': '+value);
  }

  console.log('=== HISTORICAL EVIDENCE ===');

  const historicalTables=db.prepare(`
    SELECT name FROM sqlite_master
    WHERE type='table'
    ORDER BY name
  `).all().map(r=>r.name).filter(name=>
    /history|audit|identity|username|ledger/i.test(name)
  );

  console.log(
    'Candidate evidence tables: '+
    historicalTables.join(', ')
  );

  const audit=db.prepare(`
    SELECT COUNT(*) AS n FROM audit_logs
    WHERE LOWER(action) LIKE '%spark%'
       OR LOWER(action) LIKE '%username%'
  `).get();

  console.log('Relevant audit action count: '+audit.n);

  db.exec('COMMIT');

  console.log('PASS: Read-only inspection complete');
  console.log('PASS: No progression or identity modified');
  console.log('SPARK RECOVERY INSPECTION COMPLETE');

}catch(err){
  if(db.inTransaction)db.exec('ROLLBACK');
  throw err;
}finally{
  db.close();
}
