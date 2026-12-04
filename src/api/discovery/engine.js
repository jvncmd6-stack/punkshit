export const INTERESTS=[
  ['music','Musik'],
  ['gaming','Gaming'],
  ['writing','Menulis'],
  ['design','Desain'],
  ['movies','Film'],
  ['anime','Anime'],
  ['reading','Baca buku'],
  ['photography','Fotografi'],
  ['fashion','Fashion'],
  ['technology','Teknologi'],
  ['art','Seni'],
  ['coffee','Ngopi'],
  ['conversation','Ngobrol'],
  ['roleplay','Roleplay'],
  ['sports','Olahraga'],
  ['memes','Humor & meme']
].map(([id,name])=>({id,name}));

export function createDiscovery(db,clock=Date.now){
  db.exec(`
    CREATE TABLE IF NOT EXISTS member_discovery(
      user_id TEXT PRIMARY KEY,
      enabled INTEGER NOT NULL DEFAULT 0
        CHECK(enabled IN (0,1)),
      interests_json TEXT NOT NULL DEFAULT '[]',
      introduction TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS discovery_hidden(
      user_id TEXT NOT NULL,
      peer_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(user_id,peer_id)
    );
  `);

  const valid=new Set(INTERESTS.map(i=>i.id));

  function fail(message,status=400){
    throw Object.assign(new Error(message),{status});
  }

  function member(uid){
    return db.prepare(`
      SELECT id,name,username,member_no
      FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(uid);
  }

  function guard(uid){
    if(!member(uid))fail('Akun dibatasi.',403);
  }

  function parse(value){
    try{
      const result=JSON.parse(value||'[]');

      return Array.isArray(result)
        ?result.filter(i=>valid.has(i)).slice(0,6)
        :[];

    }catch{
      return [];
    }
  }

  function settings(uid){
    guard(uid);

    const row=db.prepare(`
      SELECT * FROM member_discovery WHERE user_id=?
    `).get(uid);

    return {
      enabled:row?.enabled===1,
      interests:parse(row?.interests_json),
      introduction:row?.introduction||'',
      catalog:INTERESTS
    };
  }

  function save(uid,p={}){
    guard(uid);

    if(typeof p.enabled!=='boolean'||
       !Array.isArray(p.interests)||
       p.interests.length>6||
       p.interests.some(i=>!valid.has(i))||
       typeof p.introduction!=='string'||
       p.introduction.length>160){
      fail('Profil Discovery tidak valid.');
    }

    const interests=[...new Set(p.interests)];

    if(p.enabled&&!interests.length){
      fail('Pilih minimal satu minat.');
    }

    db.prepare(`
      INSERT INTO member_discovery
      VALUES (?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET
        enabled=excluded.enabled,
        interests_json=excluded.interests_json,
        introduction=excluded.introduction,
        updated_at=excluded.updated_at
    `).run(
      uid,p.enabled?1:0,
      JSON.stringify(interests),
      p.introduction.trim(),clock()
    );

    return settings(uid);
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

  function discover(uid,interest='all'){
    guard(uid);

    const me=settings(uid);

    if(!me.enabled)return {items:[],enabled:false};

    if(interest!=='all'&&!valid.has(interest)){
      fail('Minat tidak valid.');
    }

    const rows=db.prepare(`
      SELECT d.*,u.name,u.username,u.member_no
      FROM member_discovery d
      JOIN users u ON u.id=d.user_id
      WHERE d.enabled=1
        AND d.user_id<>?
        AND COALESCE(u.is_frozen,0)=0

        AND NOT EXISTS(
          SELECT 1 FROM discovery_hidden h
          WHERE h.user_id=?
            AND h.peer_id=d.user_id
        )

        AND NOT EXISTS(
          SELECT 1 FROM member_connections c
          WHERE (
            (c.a_id=? AND c.b_id=d.user_id)
            OR
            (c.b_id=? AND c.a_id=d.user_id)
          )
          AND c.status IN ('pending','accepted')
        )

        AND NOT EXISTS(
          SELECT 1 FROM connection_settings s
          WHERE s.user_id=d.user_id
            AND s.receiving=0
        )
      ORDER BY u.name COLLATE NOCASE
    `).all(uid,uid,uid,uid);

    const result=rows
      .filter(r=>!blocked(uid,r.user_id))
      .map(r=>{
        const interests=parse(r.interests_json);

        return {
          id:r.user_id,
          name:r.name,
          username:r.username||'',
          memberNo:r.member_no,
          interests,
          introduction:r.introduction,
          common:interests.filter(
            i=>me.interests.includes(i)
          )
        };
      })
      .filter(r=>
        interest==='all'||r.interests.includes(interest)
      );

    // Daily deterministic rotation for equal matches.
    // No popularity, spending, or activity score.
    const day=Math.floor(
      (clock()+7*3600000)/86400000
    );

    function order(id){
      let n=day;

      for(const ch of uid+':'+id){
        n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;
      }

      return n;
    }

    result.sort((a,b)=>
      b.common.length-a.common.length||
      order(a.id)-order(b.id)
    );

    return {
      enabled:true,
      items:result.slice(0,50)
    };
  }

  function hide(uid,peer,value){
    guard(uid);

    if(typeof peer!=='string'||peer===uid||
       peer.length>64||typeof value!=='boolean'){
      fail('Permintaan tidak valid.');
    }

    if(value){
      if(!member(peer))fail('Member tidak tersedia.');

      db.prepare(`
        INSERT OR IGNORE INTO discovery_hidden
        VALUES (?,?,?)
      `).run(uid,peer,clock());
    }else{
      db.prepare(`
        DELETE FROM discovery_hidden
        WHERE user_id=? AND peer_id=?
      `).run(uid,peer);
    }

    return {ok:true};
  }

  function hidden(uid){
    guard(uid);

    return db.prepare(`
      SELECT h.peer_id AS id,
        COALESCE(u.name,'Member') AS name
      FROM discovery_hidden h
      LEFT JOIN users u ON u.id=h.peer_id
      WHERE h.user_id=?
      ORDER BY h.created_at DESC
    `).all(uid);
  }

  return {
    guard,settings,save,
    discover,hide,hidden
  };
}
