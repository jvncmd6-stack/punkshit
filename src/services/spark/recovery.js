export function createSparkRecovery(db,clock=Date.now,canReview=()=>false){
  db.exec(`
    CREATE TABLE IF NOT EXISTS spark_recovery_registry(
      pair_id INTEGER PRIMARY KEY,
      pair_created_at INTEGER NOT NULL,
      a_id TEXT NOT NULL,
      b_id TEXT NOT NULL,
      evidence_ref TEXT NOT NULL,
      reviewer_id TEXT NOT NULL,
      a_ok INTEGER NOT NULL DEFAULT 0 CHECK(a_ok IN(0,1)),
      b_ok INTEGER NOT NULL DEFAULT 0 CHECK(b_ok IN(0,1)),
      status TEXT NOT NULL DEFAULT 'review'
        CHECK(status IN('review','approved','revoked')),
      revision INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      CHECK(a_id<>b_id)
    );

    CREATE TABLE IF NOT EXISTS spark_recovery_history(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pair_id INTEGER NOT NULL,
      actor_id TEXT NOT NULL,
      action TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS spark_recovery_a
      ON spark_recovery_registry(a_id);

    CREATE INDEX IF NOT EXISTS spark_recovery_b
      ON spark_recovery_registry(b_id);
  `);

  function fail(message){
    throw new Error(message);
  }

  function member(id){
    return db.prepare(`
      SELECT id,name,username,created_at
      FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(String(id));
  }

  function pair(id){
    return db.prepare(`
      SELECT id,user1,user2,status,created_at
      FROM spark_pairs
      WHERE id=? AND status='paired'
    `).get(id);
  }

  function row(id){
    return db.prepare(`
      SELECT * FROM spark_recovery_registry
      WHERE pair_id=?
    `).get(id);
  }

  function log(id,actor,action){
    db.prepare(`
      INSERT INTO spark_recovery_history(
        pair_id,actor_id,action,created_at
      ) VALUES (?,?,?,?)
    `).run(id,String(actor),action,clock());
  }

  function blocked(a,b){
    for(const table of [
      'connection_blocks',
      'avatar_social_blocks',
      'studio_gift_blocks',
      'post_blocks'
    ]){
      const exists=db.prepare(`
        SELECT 1 FROM sqlite_master
        WHERE type='table' AND name=?
      `).get(table);

      if(!exists)continue;

      if(db.prepare(`
        SELECT 1 FROM ${table}
        WHERE (user_id=? AND blocked_id=?)
           OR (user_id=? AND blocked_id=?)
      `).get(a,b,b,a))return true;
    }

    return false;
  }

  function validParticipants(r,p){
    if(!r||!p)return false;
    if(r.pair_created_at!==p.created_at)return false;

    const a=member(r.a_id);
    const b=member(r.b_id);

    if(!a||!b||String(a.id)===String(b.id)){
      return false;
    }

    if(Number(a.created_at)>Number(p.created_at)||
       Number(b.created_at)>Number(p.created_at)){
      return false;
    }

    return !blocked(r.a_id,r.b_id);
  }

  // Internal service only.
  // Caller must enforce authenticated reviewer authorization.
  const nominate=db.transaction(input=>{
    const id=Number(input.pairId);
    const p=pair(id);

    if(!Number.isSafeInteger(id)||id<1||!p){
      fail('Pasangan tidak tersedia.');
    }

    const a=String(input.aId||'');
    const b=String(input.bId||'');
    const reviewer=String(input.reviewerId||'');
    const evidence=String(input.evidenceRef||'').trim();

    if(evidence.length<8||evidence.length>160){
      fail('Referensi bukti historis diperlukan.');
    }

    if(!member(reviewer)||!canReview(reviewer)){
      fail('Reviewer tidak tersedia.');
    }

    if([a,b].includes(reviewer)){
      fail('Reviewer tidak boleh menjadi peserta.');
    }

    const candidate={
      a_id:a,b_id:b,
      pair_created_at:p.created_at
    };

    if(!validParticipants(candidate,p)){
      fail('Identitas peserta tidak valid.');
    }

    const previous=row(id);

    if(previous&&previous.status!=='revoked'){
      fail('Registry pasangan sudah tersedia.');
    }

    const now=clock();

    if(previous){
      db.prepare(`
        UPDATE spark_recovery_registry
        SET a_id=?,b_id=?,evidence_ref=?,
            reviewer_id=?,pair_created_at=?,
            a_ok=0,b_ok=0,status='review',
            revision=revision+1,updated_at=?
        WHERE pair_id=?
      `).run(
        a,b,evidence,reviewer,
        p.created_at,now,id
      );
    }else{
      db.prepare(`
        INSERT INTO spark_recovery_registry(
          pair_id,pair_created_at,a_id,b_id,
          evidence_ref,reviewer_id,
          created_at,updated_at
        ) VALUES(?,?,?,?,?,?,?,?)
      `).run(
        id,p.created_at,a,b,
        evidence,reviewer,now,now
      );
    }

    log(id,reviewer,'nominate');

    return {ok:true};
  });

  const consent=db.transaction((uid,id,allow,revision)=>{
    uid=String(uid);

    if(typeof allow!=='boolean'){
      fail('Persetujuan tidak valid.');
    }

    const r=row(id);
    const p=pair(id);

    if(!r||r.status==='revoked'||
       ![r.a_id,r.b_id].includes(uid)||
       !validParticipants(r,p)){
      fail('Pemulihan tidak tersedia.');
    }

    if(r.revision!==revision){
      fail('Data berubah. Muat ulang.');
    }

    const side=uid===r.a_id?'a':'b';

    db.prepare(`
      UPDATE spark_recovery_registry
      SET ${side}_ok=?,status='review',
          revision=revision+1,updated_at=?
      WHERE pair_id=?
    `).run(allow?1:0,clock(),id);

    log(id,uid,allow?'consent':'withdraw');

    return {ok:true};
  });

  const approve=db.transaction((reviewer,id,revision)=>{
    reviewer=String(reviewer);

    const r=row(id);
    const p=pair(id);

    if(!r||r.status!=='review'||
       !validParticipants(r,p)){
      fail('Pemulihan tidak tersedia.');
    }

    if(r.reviewer_id!==reviewer||
       !member(reviewer)||!canReview(reviewer)){
      fail('Reviewer tidak sesuai.');
    }

    if(r.revision!==revision){
      fail('Data berubah. Muat ulang.');
    }

    if(!r.a_ok||!r.b_ok){
      fail('Persetujuan kedua peserta diperlukan.');
    }

    db.prepare(`
      UPDATE spark_recovery_registry
      SET status='approved',
          revision=revision+1,updated_at=?
      WHERE pair_id=?
    `).run(clock(),id);

    log(id,reviewer,'approve');

    return {ok:true};
  });

  const revoke=db.transaction((actor,id,revision)=>{
    actor=String(actor);

    const r=row(id);

    if(!r||r.revision!==revision||
       ![r.a_id,r.b_id,r.reviewer_id].includes(actor)||
       !member(actor)||
       (actor===r.reviewer_id&&!canReview(actor))){
      fail('Pemulihan tidak tersedia.');
    }

    db.prepare(`
      UPDATE spark_recovery_registry
      SET status='revoked',a_ok=0,b_ok=0,
          revision=revision+1,updated_at=?
      WHERE pair_id=?
    `).run(clock(),id);

    log(id,actor,'revoke');

    return {ok:true};
  });

  function reviewList(uid){
    uid=String(uid);

    if(!member(uid)||!canReview(uid)){
      fail('Akses reviewer ditolak.');
    }

    return db.prepare(`
      SELECT * FROM spark_recovery_registry
      WHERE reviewer_id=?
      ORDER BY updated_at DESC
      LIMIT 100
    `).all(uid).map(r=>({
      pairId:r.pair_id,
      aId:r.a_id,
      bId:r.b_id,
      evidenceRef:r.evidence_ref,
      status:r.status,
      revision:r.revision,
      aConsent:Boolean(r.a_ok),
      bConsent:Boolean(r.b_ok),
      eligible:validParticipants(r,pair(r.pair_id))
    }));
  }

  function mine(uid){
    uid=String(uid);

    if(!member(uid))return [];

    return db.prepare(`
      SELECT * FROM spark_recovery_registry
      WHERE (a_id=? OR b_id=?)
        AND status<>'revoked'
    `).all(uid,uid)
      .filter(r=>validParticipants(r,pair(r.pair_id)))
      .map(r=>{
        const isA=uid===r.a_id;

        const peer=member(
          isA?r.b_id:r.a_id
        );

        return {
          pairId:r.pair_id,
          partner:{
            id:String(peer.id),
            name:peer.name
          },
          myConsent:Boolean(isA?r.a_ok:r.b_ok),
          partnerConsent:Boolean(isA?r.b_ok:r.a_ok),
          status:r.status,
          revision:r.revision
        };
      });
  }

  return {
    nominate:v=>nominate.immediate(v),
    consent:(...v)=>consent.immediate(...v),
    approve:(...v)=>approve.immediate(...v),
    revoke:(...v)=>revoke.immediate(...v),
    mine,reviewList
  };
}
