import crypto from 'node:crypto';

export function mountSocial(router,db,requireUser,auth,read){
  db.exec(`
    CREATE TABLE IF NOT EXISTS avatar_social_sessions(
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      recipient_id TEXT NOT NULL,
      kind TEXT NOT NULL
        CHECK(kind IN ('photo','visit')),
      status TEXT NOT NULL
        CHECK(status IN (
          'pending','accepted','declined','cancelled'
        )),
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      CHECK(sender_id<>recipient_id)
    );

    CREATE INDEX IF NOT EXISTS avatar_social_sender
      ON avatar_social_sessions(sender_id,created_at);

    CREATE INDEX IF NOT EXISTS avatar_social_recipient
      ON avatar_social_sessions(recipient_id,created_at);

    CREATE TABLE IF NOT EXISTS avatar_social_blocks(
      user_id TEXT NOT NULL,
      blocked_id TEXT NOT NULL,
      PRIMARY KEY(user_id,blocked_id)
    );
  `);

  const prefix='/personalization/social';

  const member=db.prepare(`
    SELECT id,name FROM users
    WHERE id=? AND COALESCE(is_frozen,0)=0
  `);

  const blocked=db.prepare(`
    SELECT 1 FROM avatar_social_blocks
    WHERE (user_id=? AND blocked_id=?)
       OR (user_id=? AND blocked_id=?)
  `);

  function isBlocked(a,b){
    return Boolean(blocked.get(a,b,b,a));
  }

  function identity(req,res,write=false){
    const u=auth(req,res,write);

    if(!u)return null;

    if(!member.get(u.id)){
      res.status(403).json({
        error:'Akun tidak tersedia.'
      });
      return null;
    }

    return String(u.id);
  }

  function fail(res,message,status=400){
    return res.status(status).json({
      error:message
    });
  }

  function session(id){
    return db.prepare(`
      SELECT * FROM avatar_social_sessions
      WHERE id=?
    `).get(String(id||''));
  }

  function participant(row,uid){
    return row && [
      row.sender_id,row.recipient_id
    ].includes(uid);
  }

  function valid(row){
    return row.expires_at>Date.now() &&
      member.get(row.sender_id) &&
      member.get(row.recipient_id) &&
      !isBlocked(row.sender_id,row.recipient_id);
  }

  function view(row,uid){
    const other=row.sender_id===uid
      ?row.recipient_id:row.sender_id;

    return {
      id:row.id,
      kind:row.kind,
      direction:row.sender_id===uid
        ?'outgoing':'incoming',
      status:row.expires_at<=Date.now()
        ?'expired':row.status,
      peer:{
        id:other,
        name:member.get(other)?.name||'Member'
      },
      createdAt:row.created_at,
      expiresAt:row.expires_at
    };
  }

  router.get(prefix,requireUser,(req,res)=>{
    const uid=identity(req,res);

    if(!uid)return;

    const items=db.prepare(`
      SELECT * FROM avatar_social_sessions
      WHERE sender_id=? OR recipient_id=?
      ORDER BY created_at DESC
      LIMIT 100
    `).all(uid,uid)
      .filter(r=>
        member.get(r.sender_id) &&
        member.get(r.recipient_id) &&
        !isBlocked(r.sender_id,r.recipient_id)
      ).map(r=>view(r,uid));

    const blocks=db.prepare(`
      SELECT blocked_id FROM avatar_social_blocks
      WHERE user_id=?
    `).all(uid).map(r=>r.blocked_id);

    res.json({items,blocks});
  });

  router.post(prefix+'/invite',requireUser,(req,res)=>{
    const uid=identity(req,res,true);

    if(!uid)return;

    const peer=String(req.body?.peerId||'');
    const kind=req.body?.kind;
    const now=Date.now();

    if(peer===uid||!member.get(peer)||
       !['photo','visit'].includes(kind)||
       isBlocked(uid,peer)){
      return fail(res,'Member tidak tersedia.');
    }

    const result=db.transaction(()=>{
      const count=db.prepare(`
        SELECT COUNT(*) AS n
        FROM avatar_social_sessions
        WHERE sender_id=? AND created_at>?
      `).get(uid,now-86400000).n;

      if(count>=10){
        return {error:'Maksimal 10 undangan per hari.'};
      }

      const existing=db.prepare(`
        SELECT * FROM avatar_social_sessions
        WHERE kind=?
        AND status IN ('pending','accepted')
        AND expires_at>?
        AND (
          (sender_id=? AND recipient_id=?)
          OR
          (sender_id=? AND recipient_id=?)
        )
      `).get(kind,now,uid,peer,peer,uid);

      if(existing)return {row:existing};

      const id=crypto.randomUUID();

      db.prepare(`
        INSERT INTO avatar_social_sessions
        VALUES (?,?,?,?,?,?,?)
      `).run(
        id,uid,peer,kind,'pending',
        now,now+86400000
      );

      return {row:session(id)};
    })();

    if(result.error){
      return fail(res,result.error,429);
    }

    res.json({ok:true,item:view(result.row,uid)});
  });

  router.post(prefix+'/decision',requireUser,(req,res)=>{
    const uid=identity(req,res,true);

    if(!uid)return;

    const id=req.body?.id;
    const action=req.body?.action;

    if(!['accept','decline','cancel'].includes(action)){
      return fail(res,'Keputusan tidak valid.');
    }

    const result=db.transaction(()=>{
      const row=session(id);

      if(!participant(row,uid)||!valid(row)){
        return {error:'Sesi tidak tersedia.'};
      }

      if(action!=='cancel' &&
         (row.recipient_id!==uid||
          row.status!=='pending')){
        return {error:'Keputusan tidak diizinkan.'};
      }

      if(action==='cancel' &&
         !['accepted','pending'].includes(row.status)){
        return {error:'Sesi sudah selesai.'};
      }

      const status={
        accept:'accepted',
        decline:'declined',
        cancel:'cancelled'
      }[action];

      db.prepare(`
        UPDATE avatar_social_sessions
        SET status=? WHERE id=?
      `).run(status,row.id);

      return {row:session(row.id)};
    })();

    if(result.error){
      return fail(res,result.error,409);
    }

    res.json({ok:true,item:view(result.row,uid)});
  });

  router.get(prefix+'/session/:id',requireUser,(req,res)=>{
    const uid=identity(req,res);

    if(!uid)return;

    const row=session(req.params.id);

    if(!participant(row,uid)||
       !valid(row)||
       row.status!=='accepted'){
      return fail(res,'Persetujuan sesi tidak tersedia.',404);
    }

    const item=view(row,uid);
    const peerId=item.peer.id;

    const own=read(uid);
    const peer=read(peerId);

    const payload={
      ...item,
      avatar:own.avatar,
      peerAvatar:peer.avatar
    };

    if(row.kind==='visit'){
      // Recipient is always the room host.
      const host=row.recipient_id;
      const visitor=row.sender_id;
      const visibility=db.prepare(`
        SELECT visibility FROM member_room_privacy
        WHERE user_id=?
      `).get(host);

      if(visibility?.visibility!=='public'){
        return fail(res,'Host belum membuka kamar publik.',403);
      }

      payload.host={
        id:host,
        name:member.get(host).name,
        ...read(host)
      };

      payload.visitor={
        id:visitor,
        name:member.get(visitor).name,
        avatar:read(visitor).avatar
      };
    }

    res.json(payload);
  });

  router.post(prefix+'/block',requireUser,(req,res)=>{
    const uid=identity(req,res,true);

    if(!uid)return;

    const peer=String(req.body?.peerId||'');
    const action=req.body?.action;

    if(!peer||peer===uid||
       !['block','unblock'].includes(action)){
      return fail(res,'Permintaan tidak valid.');
    }

    if(action==='block'&&!member.get(peer)){
      return fail(res,'Member tidak tersedia.');
    }

    db.transaction(()=>{
      if(action==='block'){
        db.prepare(`
          INSERT OR IGNORE INTO avatar_social_blocks
          VALUES (?,?)
        `).run(uid,peer);

        db.prepare(`
          UPDATE avatar_social_sessions
          SET status='cancelled'
          WHERE status IN ('pending','accepted')
          AND (
            (sender_id=? AND recipient_id=?)
            OR
            (sender_id=? AND recipient_id=?)
          )
        `).run(uid,peer,peer,uid);
      }else{
        db.prepare(`
          DELETE FROM avatar_social_blocks
          WHERE user_id=? AND blocked_id=?
        `).run(uid,peer);
      }
    })();

    res.json({ok:true});
  });
}
