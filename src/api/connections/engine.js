import crypto from 'node:crypto';
import {connectionPrivacy} from './privacy.js';

export function createConnections(db,clock=Date.now){
  const privacy=connectionPrivacy(db);

  db.exec(`
    CREATE TABLE IF NOT EXISTS member_connections(
      id TEXT PRIMARY KEY,
      a_id TEXT NOT NULL,
      b_id TEXT NOT NULL,
      requested_by TEXT NOT NULL,
      status TEXT NOT NULL
        CHECK(status IN ('pending','accepted','declined','removed')),
      created_at INTEGER NOT NULL,
      connected_at INTEGER,
      updated_at INTEGER NOT NULL,
      UNIQUE(a_id,b_id),
      CHECK(a_id<b_id)
    );

    CREATE TABLE IF NOT EXISTS connection_close_friends(
      user_id TEXT NOT NULL,
      peer_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(user_id,peer_id)
    );

    CREATE TABLE IF NOT EXISTS connection_bestie_requests(
      connection_id TEXT PRIMARY KEY,
      requested_by TEXT NOT NULL,
      status TEXT NOT NULL
        CHECK(status IN ('pending','accepted','declined','removed')),
      created_at INTEGER NOT NULL,
      accepted_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS connection_bestie_slots(
      user_id TEXT PRIMARY KEY,
      connection_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS connection_request_log(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_connection_a
      ON member_connections(a_id,status);

    CREATE INDEX IF NOT EXISTS idx_connection_b
      ON member_connections(b_id,status);

    CREATE INDEX IF NOT EXISTS idx_connection_request_limit
      ON connection_request_log(user_id,created_at);
  `);

  function fail(message,status=400){
    throw Object.assign(new Error(message),{status});
  }

  function member(uid){
    return db.prepare(`
      SELECT id,name FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(uid);
  }

  function guard(uid){
    if(!member(uid))fail('Akun dibatasi.',403);
  }

  function pair(uid,peer){
    if(typeof peer!=='string'||!peer||
       peer.length>64||peer===uid){
      fail('Member tidak valid.');
    }

    return [uid,peer].sort();
  }

  function lookup(uid,peer){
    return db.prepare(`
      SELECT * FROM member_connections
      WHERE a_id=? AND b_id=?
    `).get(...pair(uid,peer));
  }

  function peerOf(row,uid){
    return row.a_id===uid?row.b_id:row.a_id;
  }

  function visible(row,uid){
    return row&&
      [row.a_id,row.b_id].includes(uid)&&
      member(peerOf(row,uid))&&
      !privacy.blocked(uid,peerOf(row,uid));
  }

  function connected(uid,peer){
    const row=lookup(uid,peer);

    if(!visible(row,uid)||row.status!=='accepted'){
      fail('Pertemanan belum tersedia.',409);
    }

    return row;
  }

  function bestie(row){
    return db.prepare(`
      SELECT * FROM connection_bestie_requests
      WHERE connection_id=?
    `).get(row.id);
  }

  function view(row,uid){
    const peer=peerOf(row,uid);
    const best=bestie(row);

    return {
      id:row.id,
      peer:{id:peer,name:member(peer)?.name||'Member'},
      status:row.status,
      direction:row.requested_by===uid
        ?'outgoing':'incoming',
      createdAt:row.created_at,
      connectedAt:row.connected_at,
      closeFriend:Boolean(db.prepare(`
        SELECT 1 FROM connection_close_friends
        WHERE user_id=? AND peer_id=?
      `).get(uid,peer)),
      bestie:best?{
        status:best.status,
        direction:best.requested_by===uid
          ?'outgoing':'incoming',
        acceptedAt:best.accepted_at
      }:null
    };
  }

  function list(uid){
    guard(uid);

    const items=db.prepare(`
      SELECT * FROM member_connections
      WHERE (a_id=? OR b_id=?)
        AND status IN ('pending','accepted')
      ORDER BY updated_at DESC
    `).all(uid,uid)
      .filter(r=>visible(r,uid))
      .map(r=>view(r,uid));

    const friends=items.filter(
      i=>i.status==='accepted'
    );

    return {
      items,
      receiving:privacy.receiving(uid),
      blocks:privacy.blocks(uid),
      stats:{
        friends:friends.length,
        closeFriends:friends.filter(
          i=>i.closeFriend
        ).length,
        besties:friends.filter(
          i=>i.bestie?.status==='accepted'
        ).length
      }
    };
  }

  const request=db.transaction((uid,peer)=>{
    guard(uid);

    const [a,b]=pair(uid,peer);

    if(!member(peer)||privacy.blocked(uid,peer)){
      fail('Member tidak tersedia.');
    }

    const old=lookup(uid,peer);

    if(old&&['pending','accepted'].includes(old.status)){
      return view(old,uid);
    }

    if(!privacy.receiving(peer)){
      fail('Member tidak menerima permintaan pertemanan.');
    }

    const now=clock();

    if(old&&now-old.updated_at<86400000){
      fail('Coba lagi setelah 24 jam.',429);
    }

    const n=db.prepare(`
      SELECT COUNT(*) n FROM connection_request_log
      WHERE user_id=? AND created_at>?
    `).get(uid,now-86400000).n;

    if(n>=15){
      fail('Batas permintaan harian tercapai.',429);
    }

    db.prepare(`
      INSERT INTO member_connections
      VALUES (?,?,?,?,?,?,NULL,?)
      ON CONFLICT(a_id,b_id) DO UPDATE SET
        requested_by=excluded.requested_by,
        status='pending',
        created_at=excluded.created_at,
        connected_at=NULL,
        updated_at=excluded.updated_at
    `).run(
      crypto.randomUUID(),a,b,uid,'pending',now,now
    );

    db.prepare(`
      INSERT INTO connection_request_log
        (user_id,created_at)
      VALUES (?,?)
    `).run(uid,now);

    return view(lookup(uid,peer),uid);
  });

  function clearBestie(row){
    db.prepare(`
      DELETE FROM connection_bestie_slots
      WHERE connection_id=?
    `).run(row.id);

    db.prepare(`
      UPDATE connection_bestie_requests
      SET status='removed',accepted_at=NULL
      WHERE connection_id=?
    `).run(row.id);
  }

  function remove(row){
    db.prepare(`
      UPDATE member_connections
      SET status='removed',updated_at=?
      WHERE id=?
    `).run(clock(),row.id);

    db.prepare(`
      DELETE FROM connection_close_friends
      WHERE (user_id=? AND peer_id=?)
        OR (user_id=? AND peer_id=?)
    `).run(row.a_id,row.b_id,row.b_id,row.a_id);

    clearBestie(row);
  }

  const decision=db.transaction((uid,peer,action)=>{
    guard(uid);

    const row=lookup(uid,peer);

    if(!row)fail('Permintaan tidak ditemukan.',404);

    if(action==='remove'){
      remove(row);
      return {ok:true};
    }

    if(!visible(row,uid)||row.status!=='pending'){
      fail('Permintaan tidak tersedia.',409);
    }

    if(!['accept','decline','cancel'].includes(action)){
      fail('Keputusan tidak valid.');
    }

    if(action==='cancel'){
      if(row.requested_by!==uid){
        fail('Tidak diizinkan.',403);
      }
    }else if(row.requested_by===uid){
      fail('Menunggu persetujuan penerima.',403);
    }

    const status={
      accept:'accepted',
      decline:'declined',
      cancel:'removed'
    }[action];

    db.prepare(`
      UPDATE member_connections
      SET status=?,connected_at=?,updated_at=?
      WHERE id=?
    `).run(
      status,
      status==='accepted'?clock():null,
      clock(),row.id
    );

    return {ok:true};
  });

  function closeFriend(uid,peer,value){
    guard(uid);
    connected(uid,peer);

    if(typeof value!=='boolean'){
      fail('Pengaturan tidak valid.');
    }

    if(value){
      db.prepare(`
        INSERT OR IGNORE INTO connection_close_friends
        VALUES (?,?,?)
      `).run(uid,peer,clock());
    }else{
      db.prepare(`
        DELETE FROM connection_close_friends
        WHERE user_id=? AND peer_id=?
      `).run(uid,peer);
    }

    return {ok:true};
  }

  const bestieAction=db.transaction((uid,peer,action)=>{
    guard(uid);

    const row=connected(uid,peer);
    const old=bestie(row);

    if(action==='remove'){
      clearBestie(row);
      return {ok:true};
    }

    if(action==='request'){
      if(old&&['pending','accepted'].includes(old.status)){
        return {ok:true};
      }

      if(old&&clock()-old.created_at<86400000){
        fail('Tunggu 24 jam sebelum mengajukan lagi.',429);
      }

      if(db.prepare(`
        SELECT 1 FROM connection_bestie_slots
        WHERE user_id IN (?,?)
      `).get(uid,peer)){
        fail('Salah satu akun sudah memiliki bestie.');
      }

      db.prepare(`
        INSERT INTO connection_bestie_requests
        VALUES (?,?,'pending',?,NULL)
        ON CONFLICT(connection_id) DO UPDATE SET
          requested_by=excluded.requested_by,
          status='pending',
          created_at=excluded.created_at,
          accepted_at=NULL
      `).run(row.id,uid,clock());

      return {ok:true};
    }

    if(!old||old.status!=='pending'||
       old.requested_by===uid){
      fail('Permintaan bestie tidak tersedia.',409);
    }

    if(action==='decline'){
      db.prepare(`
        UPDATE connection_bestie_requests
        SET status='declined'
        WHERE connection_id=?
      `).run(row.id);

      return {ok:true};
    }

    if(action!=='accept'){
      fail('Keputusan tidak valid.');
    }

    if(db.prepare(`
      SELECT 1 FROM connection_bestie_slots
      WHERE user_id IN (?,?)
    `).get(uid,peer)){
      fail('Slot bestie sudah terisi.',409);
    }

    const add=db.prepare(`
      INSERT INTO connection_bestie_slots
      VALUES (?,?)
    `);

    add.run(uid,row.id);
    add.run(peer,row.id);

    db.prepare(`
      UPDATE connection_bestie_requests
      SET status='accepted',accepted_at=?
      WHERE connection_id=?
    `).run(clock(),row.id);

    return {ok:true};
  });

  const block=db.transaction((uid,peer,value)=>{
    guard(uid);
    pair(uid,peer);

    if(typeof value!=='boolean'){
      fail('Pengaturan tidak valid.');
    }

    if(value){
      if(!member(peer))fail('Member tidak tersedia.');

      db.prepare(`
        INSERT OR IGNORE INTO connection_blocks
        VALUES (?,?)
      `).run(uid,peer);

      const row=lookup(uid,peer);

      if(row)remove(row);
    }else{
      db.prepare(`
        DELETE FROM connection_blocks
        WHERE user_id=? AND blocked_id=?
      `).run(uid,peer);
    }

    return {ok:true};
  });

  function detail(uid,peer){
    guard(uid);

    const row=connected(uid,peer);

    return view(row,uid);
  }

  return {
    guard,list,detail,closeFriend,privacy,
    request:(...args)=>request.immediate(...args),
    decision:(...args)=>decision.immediate(...args),
    bestieAction:(...args)=>bestieAction.immediate(...args),
    block:(...args)=>block.immediate(...args)
  };
}
