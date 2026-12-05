import {companionAppearance} from './companionAppearance.js';

export function createSparkCompanion(db,engine,clock=Date.now){
  db.exec(`
    CREATE TABLE IF NOT EXISTS spark_companion_consent(
      pair_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      recovery_revision INTEGER NOT NULL,
      allowed INTEGER NOT NULL CHECK(allowed IN(0,1)),
      updated_at INTEGER NOT NULL,
      PRIMARY KEY(pair_id,user_id)
    );

    CREATE TABLE IF NOT EXISTS spark_companion_profile(
      user_id TEXT PRIMARY KEY,
      pair_id INTEGER NOT NULL,
      recovery_revision INTEGER NOT NULL,
      visibility TEXT NOT NULL
        CHECK(visibility IN('private','members')),
      position TEXT NOT NULL
        CHECK(position IN('left','right')),
      updated_at INTEGER NOT NULL
    );
  `);

  function fail(message){
    throw new Error(message);
  }

  function member(id){
    return Boolean(db.prepare(`
      SELECT 1 FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(String(id)));
  }

  function blocked(a,b){
    if(a===b)return false;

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

  function revision(id){
    return db.prepare(`
      SELECT recovery_revision AS revision
      FROM spark_v2_pairs WHERE id=?
    `).get(id)?.revision;
  }

  function permission(uid,id,rev){
    return Boolean(db.prepare(`
      SELECT 1 FROM spark_companion_consent
      WHERE pair_id=? AND user_id=?
        AND recovery_revision=? AND allowed=1
    `).get(id,uid,rev));
  }

  function profile(uid){
    return db.prepare(`
      SELECT * FROM spark_companion_profile
      WHERE user_id=?
    `).get(uid);
  }

  function permissions(uid,pair){
    const rev=revision(pair.pairId);

    return {
      mine:permission(uid,pair.pairId,rev),
      partner:permission(
        pair.partner.id,pair.pairId,rev
      )
    };
  }

  function mine(uid){
    uid=String(uid);

    const items=engine.list(uid).map(p=>({
      ...p,
      publication:permissions(uid,p)
    }));

    const selected=profile(uid);

    const active=items.find(p=>
      p.pairId===selected?.pair_id&&
      revision(p.pairId)===selected.recovery_revision
    );

    return {
      items,
      selection:active?{
        pairId:active.pairId,
        visibility:selected.visibility,
        position:selected.position
      }:null
    };
  }

  const consent=db.transaction((uid,id,allow)=>{
    uid=String(uid);

    if(!member(uid)||typeof allow!=='boolean'){
      fail('Persetujuan tidak valid.');
    }

    // Withdrawal must remain possible when a pair is
    // blocked or suspended.
    if(!allow){
      db.prepare(`
        DELETE FROM spark_companion_consent
        WHERE pair_id=? AND user_id=?
      `).run(id,uid);

      return {ok:true};
    }

    const p=engine.state(uid,id);

    db.prepare(`
      INSERT INTO spark_companion_consent(
        pair_id,user_id,recovery_revision,
        allowed,updated_at
      ) VALUES(?,?,?,?,?)
      ON CONFLICT(pair_id,user_id) DO UPDATE SET
        recovery_revision=excluded.recovery_revision,
        allowed=excluded.allowed,
        updated_at=excluded.updated_at
    `).run(
      p.pairId,uid,revision(p.pairId),1,clock()
    );

    return {ok:true};
  });

  const select=db.transaction((uid,input)=>{
    uid=String(uid);

    if(!member(uid)){
      fail('Akun tidak tersedia.');
    }

    if(input.pairId===null){
      db.prepare(`
        DELETE FROM spark_companion_profile
        WHERE user_id=?
      `).run(uid);

      return {ok:true};
    }

    const id=input.pairId;

    if(!Number.isSafeInteger(id)||id<1||
       !['private','members'].includes(input.visibility)||
       !['left','right'].includes(input.position)){
      fail('Pengaturan tidak valid.');
    }

    const p=engine.state(uid,id);
    const consent=permissions(uid,p);

    if(input.visibility==='members'&&
       !(consent.mine&&consent.partner)){
      fail('Persetujuan kedua partner diperlukan.');
    }

    db.prepare(`
      INSERT INTO spark_companion_profile(
        user_id,pair_id,recovery_revision,
        visibility,position,updated_at
      ) VALUES(?,?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET
        pair_id=excluded.pair_id,
        recovery_revision=excluded.recovery_revision,
        visibility=excluded.visibility,
        position=excluded.position,
        updated_at=excluded.updated_at
    `).run(
      uid,id,revision(id),
      input.visibility,input.position,clock()
    );

    return {ok:true};
  });

  function view(viewer,owner){
    viewer=String(viewer);
    owner=String(owner);

    if(!member(viewer)||!member(owner)){
      return null;
    }

    if(blocked(viewer,owner))return null;

    const selected=profile(owner);

    if(!selected)return null;

    // Only eligible pairs from the authoritative engine.
    const p=engine.list(owner).find(p=>
      p.pairId===selected.pair_id&&
      revision(p.pairId)===selected.recovery_revision
    );

    if(!p)return null;

    if(viewer!==owner){
      if(selected.visibility!=='members')return null;

      if(blocked(viewer,p.partner.id))return null;

      const c=permissions(owner,p);

      if(!c.mine||!c.partner)return null;
    }

    // Public projection deliberately excludes
    // partner identity, raw styles, and private activity.
    return {
      petName:p.petName,
      streak:p.streak,
      evolution:p.evolution,
      appearance:companionAppearance(p.petStyle,p.xp),
      position:selected.position
    };
  }

  return {
    mine,view,
    select:(...args)=>select.immediate(...args),
    consent:(...args)=>consent.immediate(...args)
  };
}
