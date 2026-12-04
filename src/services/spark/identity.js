export function createSparkIdentity(db,clock=Date.now){
  db.exec(`
    CREATE TABLE IF NOT EXISTS spark_identity_bindings(
      pair_id INTEGER PRIMARY KEY
        REFERENCES spark_pairs(id) ON DELETE CASCADE,
      a_id TEXT NOT NULL,
      b_id TEXT NOT NULL,
      legacy_a TEXT NOT NULL,
      legacy_b TEXT NOT NULL,
      pair_created_at INTEGER NOT NULL,
      a_ok INTEGER NOT NULL DEFAULT 0
        CHECK(a_ok IN (0,1)),
      b_ok INTEGER NOT NULL DEFAULT 0
        CHECK(b_ok IN (0,1)),
      created_at INTEGER NOT NULL,
      verified_at INTEGER,
      CHECK(a_id<>b_id)
    );

    CREATE INDEX IF NOT EXISTS spark_identity_a
      ON spark_identity_bindings(a_id);

    CREATE INDEX IF NOT EXISTS spark_identity_b
      ON spark_identity_bindings(b_id);
  `);

  function fail(message,status=400){
    throw Object.assign(new Error(message),{status});
  }

  const norm=v=>String(v||'')
    .trim().replace(/^@+/,'').toLowerCase();

  function member(uid){
    return db.prepare(`
      SELECT id,name,username
      FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(String(uid));
  }

  function resolve(username){
    const rows=db.prepare(`
      SELECT id,name,username
      FROM users
      WHERE LOWER(username)=?
      LIMIT 2
    `).all(norm(username));

    if(rows.length!==1)return null;

    return member(rows[0].id)||null;
  }

  function pair(id){
    return db.prepare(`
      SELECT * FROM spark_pairs
      WHERE id=? AND status='paired'
    `).get(id);
  }

  function binding(id){
    return db.prepare(`
      SELECT * FROM spark_identity_bindings
      WHERE pair_id=?
    `).get(id);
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

  function matches(row,p){
    return row&&p&&
      row.legacy_a===p.user1&&
      row.legacy_b===p.user2&&
      row.pair_created_at===p.created_at;
  }

  function candidates(p){
    const a=resolve(p.user1);
    const b=resolve(p.user2);

    if(!a||!b||String(a.id)===String(b.id)){
      return null;
    }

    if(blocked(String(a.id),String(b.id)))return null;

    return {a,b};
  }

  function verifiedActor(uid,username){
    const u=member(uid);

    if(!u)fail('Akun tidak tersedia.',403);

    const name=norm(username);
    const resolved=name?resolve(name):null;

    return resolved&&
      String(resolved.id)===String(uid)&&
      norm(u.username)===name?u:null;
  }

  function inspect(uid,username){
    uid=String(uid);

    if(!member(uid))fail('Akun dibatasi.',403);

    const actor=verifiedActor(uid,username);

    const rows=db.prepare(`
      SELECT p.*
      FROM spark_pairs p
      LEFT JOIN spark_identity_bindings b
        ON b.pair_id=p.id
      WHERE p.status='paired'
        AND (
          b.a_id=? OR b.b_id=?
          OR (
            b.verified_at IS NULL AND
            (p.user1=? OR p.user2=?)
          )
        )
      ORDER BY p.id
    `).all(
      uid,uid,
      actor?norm(actor.username):'',
      actor?norm(actor.username):''
    );

    const items=[];

    for(const p of rows){
      const saved=binding(p.id);

      if(saved?.verified_at){
        if(!matches(saved,p))continue;

        if(![saved.a_id,saved.b_id].includes(uid))continue;

        const peerId=saved.a_id===uid?saved.b_id:saved.a_id;
        const peer=member(peerId);

        if(!peer||blocked(uid,peerId))continue;

        items.push({
          pairId:p.id,
          identity:'verified',
          partner:{
            id:String(peer.id),
            name:peer.name,
            username:peer.username||''
          },
          myConsent:true,
          partnerConsent:true,
          verifiedAt:saved.verified_at,
          createdAt:p.created_at,
          streak:Number(p.streak)||0,
          xp:Number(p.xp)||0,
          petName:p.pet_name||'Spark',
          legacyReady:
            norm(member(uid)?.username)===
              (saved.a_id===uid?saved.legacy_a:saved.legacy_b)&&
            norm(peer.username)===
              (saved.a_id===uid?saved.legacy_b:saved.legacy_a)
        });

        continue;
      }

      if(!actor)continue;

      const c=candidates(p);

      if(!c)continue;

      const a=String(c.a.id);
      const b=String(c.b.id);

      if(![a,b].includes(uid))continue;

      const side=uid===a?'a':'b';
      const other=side==='a'?'b':'a';

      const compatible=matches(saved,p)&&
        saved.a_id===a&&saved.b_id===b;

      const peer=side==='a'?c.b:c.a;

      // Unconfirmed records do not expose pet,
      // private journal, or historical progression.
      items.push({
        pairId:p.id,
        identity:'pending',
        partner:{
          id:String(peer.id),
          name:peer.name,
          username:peer.username||''
        },
        myConsent:Boolean(compatible&&saved[side+'_ok']),
        partnerConsent:Boolean(compatible&&saved[other+'_ok'])
      });
    }

    return items;
  }

  const confirm=db.transaction((uid,username,id,allow)=>{
    uid=String(uid);

    if(typeof allow!=='boolean'){
      fail('Persetujuan tidak valid.');
    }

    if(!verifiedActor(uid,username)){
      fail('Identitas Telegram belum sinkron.',403);
    }

    const p=pair(id);

    if(!p)fail('Pasangan tidak tersedia.',404);

    const saved=binding(id);

    if(saved?.verified_at){
      fail('Identitas sudah dikunci.',409);
    }

    const c=candidates(p);

    if(!c)fail('Identitas pasangan belum dapat diverifikasi.',409);

    const a=String(c.a.id);
    const b=String(c.b.id);

    if(![a,b].includes(uid)){
      fail('Pasangan tidak tersedia.',404);
    }

    if(saved&&(
      !matches(saved,p)||
      saved.a_id!==a||
      saved.b_id!==b
    )){
      db.prepare(`
        DELETE FROM spark_identity_bindings
        WHERE pair_id=? AND verified_at IS NULL
      `).run(id);
    }

    db.prepare(`
      INSERT OR IGNORE INTO spark_identity_bindings(
        pair_id,a_id,b_id,legacy_a,legacy_b,
        pair_created_at,created_at
      ) VALUES (?,?,?,?,?,?,?)
    `).run(
      id,a,b,p.user1,p.user2,
      p.created_at,clock()
    );

    const side=uid===a?'a':'b';

    db.prepare(`
      UPDATE spark_identity_bindings
      SET ${side}_ok=?
      WHERE pair_id=?
    `).run(allow?1:0,id);

    const row=binding(id);

    if(row.a_ok&&row.b_ok){
      db.prepare(`
        UPDATE spark_identity_bindings
        SET verified_at=?
        WHERE pair_id=? AND verified_at IS NULL
      `).run(clock(),id);
    }

    return {ok:true};
  });

  return {
    inspect,
    confirm:(...args)=>confirm.immediate(...args)
  };
}
