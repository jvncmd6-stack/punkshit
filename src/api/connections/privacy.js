export function connectionPrivacy(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS connection_settings(
      user_id TEXT PRIMARY KEY,
      receiving INTEGER NOT NULL DEFAULT 1
        CHECK(receiving IN (0,1))
    );

    CREATE TABLE IF NOT EXISTS connection_blocks(
      user_id TEXT NOT NULL,
      blocked_id TEXT NOT NULL,
      PRIMARY KEY(user_id,blocked_id),
      CHECK(user_id<>blocked_id)
    );
  `);

  function blocked(a,b){
    const tables=[
      'connection_blocks',
      'avatar_social_blocks',
      'studio_gift_blocks',
      'post_blocks'
    ];

    for(const table of tables){
      const exists=db.prepare(`
        SELECT 1 FROM sqlite_master
        WHERE type='table' AND name=?
      `).get(table);

      if(!exists)continue;

      const found=db.prepare(`
        SELECT 1 FROM ${table}
        WHERE (user_id=? AND blocked_id=?)
          OR (user_id=? AND blocked_id=?)
        LIMIT 1
      `).get(a,b,b,a);

      if(found)return true;
    }

    return false;
  }

  function receiving(uid){
    return db.prepare(`
      SELECT receiving FROM connection_settings
      WHERE user_id=?
    `).get(uid)?.receiving!==0;
  }

  function settings(uid,value){
    if(typeof value!=='boolean'){
      throw Object.assign(
        new Error('Pengaturan tidak valid.'),
        {status:400}
      );
    }

    db.prepare(`
      INSERT INTO connection_settings VALUES (?,?)
      ON CONFLICT(user_id)
      DO UPDATE SET receiving=excluded.receiving
    `).run(uid,value?1:0);
  }

  function blocks(uid){
    return db.prepare(`
      SELECT blocked_id FROM connection_blocks
      WHERE user_id=?
    `).all(uid).map(r=>r.blocked_id);
  }

  return {blocked,receiving,settings,blocks};
}
