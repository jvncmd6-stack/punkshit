export function createSparkEngineV2(db,clock=Date.now){
  db.exec(`
    CREATE TABLE IF NOT EXISTS spark_v2_pairs(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      legacy_pair_id INTEGER UNIQUE,
      recovery_revision INTEGER NOT NULL,
      a_id TEXT NOT NULL,
      b_id TEXT NOT NULL,
      pet_name TEXT NOT NULL DEFAULT 'Spark',
      pet_style TEXT NOT NULL DEFAULT '',
      streak INTEGER NOT NULL DEFAULT 0 CHECK(streak>=0),
      best INTEGER NOT NULL DEFAULT 0 CHECK(best>=0),
      xp INTEGER NOT NULL DEFAULT 0 CHECK(xp>=0),
      last_day TEXT,
      imported_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      CHECK(a_id<>b_id)
    );

    CREATE TABLE IF NOT EXISTS spark_v2_daily(
      pair_id INTEGER NOT NULL
        REFERENCES spark_v2_pairs(id),
      user_id TEXT NOT NULL,
      day TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(pair_id,user_id,day)
    );

    CREATE TABLE IF NOT EXISTS spark_v2_qualified(
      pair_id INTEGER NOT NULL
        REFERENCES spark_v2_pairs(id),
      day TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(pair_id,day)
    );

    CREATE INDEX IF NOT EXISTS spark_v2_a
      ON spark_v2_pairs(a_id);

    CREATE INDEX IF NOT EXISTS spark_v2_b
      ON spark_v2_pairs(b_id);
  `);

  const dayAt=t=>new Date(
    t+7*3600000
  ).toISOString().slice(0,10);

  function yesterday(day){
    return new Date(
      Date.parse(day+'T00:00:00Z')-86400000
    ).toISOString().slice(0,10);
  }

  function fail(message){
    throw new Error(message);
  }

  function member(uid){
    return db.prepare(`
      SELECT id,name
      FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(String(uid));
  }

  function blocked(a,b){
    for(const table of [
      'connection_blocks',
      'avatar_social_blocks',
      'studio_gift_blocks',
      'post_blocks'
    ]){
      if(!db.prepare(`
        SELECT 1 FROM sqlite_master
        WHERE type='table' AND name=?
      `).get(table))continue;

      if(db.prepare(`
        SELECT 1 FROM ${table}
        WHERE (user_id=? AND blocked_id=?)
           OR (user_id=? AND blocked_id=?)
      `).get(a,b,b,a))return true;
    }

    return false;
  }

  function recovery(legacyId){
    return db.prepare(`
      SELECT r.*,p.streak,p.xp,p.pet_name,p.pet_style
      FROM spark_recovery_registry r
      JOIN spark_pairs p ON p.id=r.pair_id
      WHERE r.pair_id=?
        AND r.status='approved'
        AND r.a_ok=1 AND r.b_ok=1
        AND p.status='paired'
        AND p.created_at=r.pair_created_at
    `).get(legacyId);
  }

  function eligible(r){
    return Boolean(
      r&&r.a_id!==r.b_id&&
      member(r.a_id)&&member(r.b_id)&&
      !blocked(r.a_id,r.b_id)
    );
  }

  function getPair(id){
    return db.prepare(`
      SELECT * FROM spark_v2_pairs
      WHERE id=?
    `).get(id);
  }

  function access(uid,id){
    uid=String(uid);

    const p=getPair(id);

    if(!p||![p.a_id,p.b_id].includes(uid)){
      fail('Spark tidak tersedia.');
    }

    const r=recovery(p.legacy_pair_id);

    if(!eligible(r)||
       r.a_id!==p.a_id||
       r.b_id!==p.b_id||
       r.revision!==p.recovery_revision){
      fail('Identitas Spark perlu ditinjau.');
    }

    return p;
  }

  function progression(n){
    if(n>=100)return 'legendary';
    if(n>=60)return 'radiant';
    if(n>=30)return 'blazing';
    if(n>=14)return 'bloom';
    if(n>=7)return 'kindled';
    return 'ember';
  }

  function integer(value){
    const n=Number(value);

    if(!Number.isSafeInteger(n)||n<0){
      fail('Progres legacy tidak valid.');
    }

    return n;
  }

  // Internal migration. No HTTP exposure yet.
  const migrate=db.transaction(legacyId=>{
    const r=recovery(legacyId);

    if(!eligible(r)){
      fail('Pemulihan belum disahkan.');
    }

    const existing=db.prepare(`
      SELECT * FROM spark_v2_pairs
      WHERE legacy_pair_id=?
    `).get(legacyId);

    if(existing){
      if(existing.a_id!==r.a_id||
         existing.b_id!==r.b_id||
         existing.recovery_revision!==r.revision){
        fail('Migrasi memerlukan peninjauan ulang.');
      }

      return {id:existing.id,imported:false};
    }

    const now=clock();
    const streak=integer(r.streak);
    const xp=integer(r.xp);

    const info=db.prepare(`
      INSERT INTO spark_v2_pairs(
        legacy_pair_id,recovery_revision,
        a_id,b_id,pet_name,pet_style,
        streak,best,xp,last_day,
        imported_at,updated_at
      ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      legacyId,r.revision,r.a_id,r.b_id,
      String(r.pet_name||'Spark'),
      String(r.pet_style||''),
      streak,streak,xp,null,now,now
    );

    return {
      id:Number(info.lastInsertRowid),
      imported:true
    };
  });

  function state(uid,id){
    uid=String(uid);

    const p=access(uid,id);
    const day=dayAt(clock());
    const peer=uid===p.a_id?p.b_id:p.a_id;

    const activity=db.prepare(`
      SELECT user_id FROM spark_v2_daily
      WHERE pair_id=? AND day=?
    `).all(id,day).map(v=>v.user_id);

    const qualified=Boolean(db.prepare(`
      SELECT 1 FROM spark_v2_qualified
      WHERE pair_id=? AND day=?
    `).get(id,day));

    return {
      pairId:p.id,
      legacyPairId:p.legacy_pair_id,
      partner:{
        id:peer,
        name:member(peer).name
      },
      petName:p.pet_name,
      petStyle:p.pet_style,
      streak:p.streak,
      best:p.best,
      xp:p.xp,
      evolution:progression(p.streak),
      day,
      mine:activity.includes(uid),
      partnerReady:activity.includes(peer),
      qualified
    };
  }

  // Server-side verified activity only.
  // Never trust a client-supplied activity date.
  const record=db.transaction((uid,id)=>{
    uid=String(uid);

    const p=access(uid,id);
    const now=clock();
    const day=dayAt(now);

    const inserted=db.prepare(`
      INSERT OR IGNORE INTO spark_v2_daily(
        pair_id,user_id,day,created_at
      ) VALUES(?,?,?,?)
    `).run(id,uid,day,now);

    if(!inserted.changes){
      return {
        duplicate:true,
        state:state(uid,id)
      };
    }

    db.prepare(`
      UPDATE spark_v2_pairs
      SET xp=xp+10,updated_at=?
      WHERE id=?
    `).run(now,id);

    const count=db.prepare(`
      SELECT COUNT(*) AS n
      FROM spark_v2_daily
      WHERE pair_id=? AND day=?
        AND user_id IN(?,?)
    `).get(id,day,p.a_id,p.b_id).n;

    if(count===2){
      const result=db.prepare(`
        INSERT OR IGNORE INTO spark_v2_qualified(
          pair_id,day,created_at
        ) VALUES(?,?,?)
      `).run(id,day,now);

      if(result.changes){
        const streak=
          !p.last_day||p.last_day===yesterday(day)
            ?p.streak+1:1;

        db.prepare(`
          UPDATE spark_v2_pairs
          SET streak=?,best=MAX(best,?),
              xp=xp+20,last_day=?,updated_at=?
          WHERE id=?
        `).run(streak,streak,day,now,id);
      }
    }

    return {
      duplicate:false,
      state:state(uid,id)
    };
  });

  const activate=db.transaction((uid,legacyId)=>{
    uid=String(uid);
    const r=recovery(legacyId);

    if(!eligible(r)||![r.a_id,r.b_id].includes(uid)){
      fail('Pemulihan tidak tersedia.');
    }

    const result=migrate(legacyId);

    return {
      ...result,
      state:state(uid,result.id)
    };
  });

  function list(uid){
    uid=String(uid);

    if(!member(uid))return [];

    return db.prepare(`
      SELECT * FROM spark_v2_pairs
      WHERE a_id=? OR b_id=?
      ORDER BY id
    `).all(uid,uid)
      .filter(p=>{
        const r=recovery(p.legacy_pair_id);

        return eligible(r)&&
          r.a_id===p.a_id&&
          r.b_id===p.b_id&&
          r.revision===p.recovery_revision;
      })
      .map(p=>state(uid,p.id));
  }

  return {
    migrate:id=>migrate.immediate(id),
    activate:(...args)=>activate.immediate(...args),
    record:(...args)=>record.immediate(...args),
    state,list,dayAt,progression
  };
}
