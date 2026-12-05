export function createAutomaticRecovery(db,engine,clock=Date.now){
  db.exec(`
    CREATE TABLE IF NOT EXISTS spark_auto_candidates(
      pair_id INTEGER PRIMARY KEY,
      a_id TEXT NOT NULL,
      b_id TEXT NOT NULL,
      legacy_a TEXT NOT NULL,
      legacy_b TEXT NOT NULL,
      pair_created_at INTEGER NOT NULL,
      a_ok INTEGER NOT NULL DEFAULT 0,
      b_ok INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      revision INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      CHECK(a_id<>b_id)
    );
  `);

  const norm=v=>String(v||'')
    .trim().replace(/^@+/,'').toLowerCase();

  function member(id){
    return db.prepare(`
      SELECT id,name,username,created_at,is_frozen
      FROM users WHERE id=?
    `).get(String(id));
  }

  function resolve(username){
    const name=norm(username);

    if(!name)return null;

    const rows=db.prepare(`
      SELECT id,name,username,created_at,is_frozen
      FROM users
      WHERE LOWER(TRIM(username))=?
      LIMIT 2
    `).all(name);

    return rows.length===1&&!rows[0].is_frozen
      ?rows[0]:null;
  }

  function pair(id){
    return db.prepare(`
      SELECT id,user1,user2,created_at
      FROM spark_pairs
      WHERE id=? AND status='paired'
    `).get(id);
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

  function valid(r){
    if(!r)return false;

    const p=pair(r.pair_id);
    const a=member(r.a_id);
    const b=member(r.b_id);

    return Boolean(
      p&&a&&b&&
      !a.is_frozen&&!b.is_frozen&&
      p.created_at===r.pair_created_at&&
      p.user1===r.legacy_a&&
      p.user2===r.legacy_b&&
      String(a.id)!==String(b.id)&&
      Number(a.created_at)<=Number(p.created_at)&&
      Number(b.created_at)<=Number(p.created_at)&&
      norm(a.username)===norm(p.user1)&&
      norm(b.username)===norm(p.user2)&&
      !blocked(r.a_id,r.b_id)
    );
  }

  const prepare=db.transaction(()=>{
    const pairs=db.prepare(`
      SELECT id,user1,user2,created_at
      FROM spark_pairs
      WHERE status='paired'
    `).all();

    let prepared=0;
    let manual=0;
    let existing=0;

    for(const p of pairs){
      const previous=db.prepare(`
        SELECT pair_id FROM spark_recovery_registry
        WHERE pair_id=?
      `).get(p.id);

      const saved=db.prepare(`
        SELECT pair_id FROM spark_auto_candidates
        WHERE pair_id=?
      `).get(p.id);

      if(previous||saved){
        existing++;
        continue;
      }

      const a=resolve(p.user1);
      const b=resolve(p.user2);

      const r={
        pair_id:p.id,
        a_id:String(a?.id||''),
        b_id:String(b?.id||''),
        legacy_a:p.user1,
        legacy_b:p.user2,
        pair_created_at:p.created_at
      };

      if(!valid(r)){
        manual++;
        continue;
      }

      db.prepare(`
        INSERT INTO spark_auto_candidates(
          pair_id,a_id,b_id,legacy_a,legacy_b,
          pair_created_at,created_at
        ) VALUES(?,?,?,?,?,?,?)
      `).run(
        p.id,r.a_id,r.b_id,p.user1,p.user2,
        p.created_at,clock()
      );

      prepared++;
    }

    return {prepared,manual,existing};
  });

  function mine(uid){
    uid=String(uid);

    return db.prepare(`
      SELECT * FROM spark_auto_candidates
      WHERE (a_id=? OR b_id=?)
        AND status='pending'
    `).all(uid,uid)
      .filter(valid)
      .map(r=>{
        const isA=r.a_id===uid;

        return {
          pairId:r.pair_id,
          partner:{
            name:member(
              isA?r.b_id:r.a_id
            ).name
          },
          mine:Boolean(isA?r.a_ok:r.b_ok),
          partnerReady:Boolean(isA?r.b_ok:r.a_ok),
          revision:r.revision
        };
      });
  }

  const confirm=db.transaction((uid,input)=>{
    uid=String(uid);

    if(!Number.isSafeInteger(input.pairId)||
       typeof input.allow!=='boolean'){
      throw new Error('Permintaan tidak valid.');
    }

    const r=db.prepare(`
      SELECT * FROM spark_auto_candidates
      WHERE pair_id=?
    `).get(input.pairId);

    if(!r||r.status!=='pending'||
       ![r.a_id,r.b_id].includes(uid)||!valid(r)){
      throw new Error('Pemulihan tidak tersedia.');
    }

    if(r.revision!==input.revision){
      throw new Error('Data berubah. Muat ulang.');
    }

    const side=uid===r.a_id?'a':'b';

    db.prepare(`
      UPDATE spark_auto_candidates
      SET ${side}_ok=?,revision=revision+1
      WHERE pair_id=?
    `).run(input.allow?1:0,r.pair_id);

    // Mutual confirmation is a recovery request,
    // not proof of historical account ownership.
    return {ok:true,items:mine(uid)};
  });

  const finalize=db.transaction((reviewer,input)=>{
    reviewer=String(reviewer);

    const r=db.prepare(`
      SELECT * FROM spark_auto_candidates
      WHERE pair_id=?
    `).get(input.pairId);

    if(!r||!valid(r)||r.status!=='pending'){
      throw new Error('Pemulihan tidak tersedia.');
    }

    if(r.revision!==input.revision){
      throw new Error('Data berubah. Muat ulang.');
    }

    if(!r.a_ok||!r.b_ok){
      throw new Error('Kedua partner belum konfirmasi.');
    }

    const evidence=String(
      input.evidenceRef||''
    ).trim();

    if(input.verified!==true||
       evidence.length<8||evidence.length>160){
      throw new Error('Bukti historis diperlukan.');
    }

    if(!member(reviewer)||member(reviewer).is_frozen){
      throw new Error('Reviewer tidak tersedia.');
    }

    if(db.prepare(`
      SELECT 1 FROM spark_recovery_registry
      WHERE pair_id=?
    `).get(r.pair_id)){
      throw new Error('Registry sudah tersedia.');
    }

    const now=clock();

    db.prepare(`
      INSERT INTO spark_recovery_registry(
        pair_id,pair_created_at,a_id,b_id,
        evidence_ref,reviewer_id,a_ok,b_ok,
        status,revision,created_at,updated_at
      ) VALUES(?,?,?,?,?,?,1,1,'approved',1,?,?)
    `).run(
      r.pair_id,r.pair_created_at,
      r.a_id,r.b_id,evidence,reviewer,now,now
    );

    const result=engine.migrate(r.pair_id);

    db.prepare(`
      UPDATE spark_auto_candidates
      SET status='restored',revision=revision+1
      WHERE pair_id=?
    `).run(r.pair_id);

    db.prepare(`
      INSERT INTO spark_recovery_history(
        pair_id,actor_id,action,created_at
      ) VALUES(?,?,?,?)
    `).run(
      r.pair_id,reviewer,
      [r.a_id,r.b_id].includes(reviewer)
        ?'automatic_restore_owner_participant'
        :'automatic_restore',
      now
    );

    return {ok:true,id:result.id};
  });

  function reviewQueue(){
    return db.prepare(`
      SELECT *
      FROM spark_auto_candidates
      WHERE status='pending'
      ORDER BY pair_id
    `).all().map(r=>({
      pairId:r.pair_id,
      aName:member(r.a_id)?.name||r.legacy_a,
      bName:member(r.b_id)?.name||r.legacy_b,
      aUsername:r.legacy_a,
      bUsername:r.legacy_b,
      eligible:valid(r),
      aConsent:Boolean(r.a_ok),
      bConsent:Boolean(r.b_ok),
      revision:r.revision
    }));
  }

  return {
    prepare:()=>prepare.immediate(),
    mine,
    confirm:(...v)=>confirm.immediate(...v),
    reviewQueue,
    finalize:(...v)=>finalize.immediate(...v)
  };
}
