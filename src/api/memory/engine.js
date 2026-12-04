import {giftById} from '../gifts/catalog.js';
import {stationery} from '../postoffice/catalog.js';

export function createMemoryBox(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS memory_favorites(
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('letter','gift')),
      source_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(user_id,kind,source_id)
    );
  `);

  function fail(message,status=400){
    throw Object.assign(new Error(message),{status});
  }

  function active(uid){
    return db.prepare(`
      SELECT id FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(uid);
  }

  function guard(uid){
    if(!active(uid))fail('Akun dibatasi.',403);
  }

  function name(id){
    return db.prepare(`
      SELECT name FROM users WHERE id=?
    `).get(id)?.name||'Member';
  }

  function source(uid,kind,id){
    const table=kind==='letter'?'post_letters':
      kind==='gift'?'studio_gift_deliveries':null;

    if(!table)fail('Jenis kenangan tidak valid.');

    const row=db.prepare(`
      SELECT * FROM ${table}
      WHERE id=?
      AND recipient_id=?
      AND opened_at IS NOT NULL
    `).get(id,uid);

    if(!row)fail('Kenangan tidak tersedia.',404);

    return row;
  }

  function favorite(uid,kind,id){
    return Boolean(db.prepare(`
      SELECT 1 FROM memory_favorites
      WHERE user_id=? AND kind=? AND source_id=?
    `).get(uid,kind,id));
  }

  function view(uid,kind,row,full=false){
    const common={
      id:row.id,kind,
      peer:{id:row.sender_id,name:name(row.sender_id)},
      createdAt:row.created_at,
      openedAt:row.opened_at,
      favorite:favorite(uid,kind,row.id)
    };

    if(kind==='letter'){
      return {
        ...common,
        title:row.subject,
        stationery:stationery(row.stationery_id),
        body:full?row.body:null
      };
    }

    const item=giftById(row.item_id);

    return {
      ...common,
      title:item?.name||'Hadiah',
      item,
      message:full?row.message:null
    };
  }

  function list(uid,query={}){
    guard(uid);

    const kind=['letter','gift'].includes(query.kind)
      ?query.kind:'all';

    const q=String(query.q||'').trim()
      .slice(0,80).toLowerCase();

    const peer=String(query.peer||'').slice(0,64);

    const onlyFavorites=query.favorite==='1';

    const offset=Math.max(
      0,Math.min(100000,Math.floor(Number(query.offset)||0))
    );

    const rows=db.prepare(`
      WITH memories AS (
        SELECT 'letter' AS kind,id,sender_id,
          subject AS title,stationery_id AS design,
          created_at,opened_at
        FROM post_letters
        WHERE recipient_id=? AND opened_at IS NOT NULL

        UNION ALL

        SELECT 'gift',id,sender_id,item_id,item_id,
          created_at,opened_at
        FROM studio_gift_deliveries
        WHERE recipient_id=? AND opened_at IS NOT NULL
      )
      SELECT m.*,COALESCE(u.name,'Member') AS peer_name,
        CASE WHEN f.source_id IS NULL THEN 0 ELSE 1 END AS fav
      FROM memories m
      LEFT JOIN users u ON u.id=m.sender_id
      LEFT JOIN memory_favorites f
        ON f.user_id=?
        AND f.kind=m.kind
        AND f.source_id=m.id
      WHERE (?='all' OR m.kind=?)
        AND (?='' OR m.sender_id=?)
        AND (?=0 OR f.source_id IS NOT NULL)
      ORDER BY m.created_at DESC,m.id DESC
    `).all(
      uid,uid,uid,kind,kind,
      peer,peer,onlyFavorites?1:0
    );

    const filtered=rows.filter(row=>{
      const title=row.kind==='gift'
        ?giftById(row.title)?.name||row.title
        :row.title;

      return !q||
        (title+' '+row.peer_name).toLowerCase().includes(q);
    });

    const items=filtered.slice(offset,offset+30).map(row=>{
      const item=row.kind==='gift'?giftById(row.title):null;

      return {
        id:row.id,kind:row.kind,
        title:item?.name||row.title,
        peer:{id:row.sender_id,name:row.peer_name},
        createdAt:row.created_at,
        openedAt:row.opened_at,
        favorite:Boolean(row.fav),
        item,
        stationery:row.kind==='letter'
          ?stationery(row.design):null
      };
    });

    const stats=db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM post_letters
          WHERE recipient_id=? AND opened_at IS NOT NULL) letters,
        (SELECT COUNT(*) FROM studio_gift_deliveries
          WHERE recipient_id=? AND opened_at IS NOT NULL) gifts
    `).get(uid,uid);

    const people=db.prepare(`
      SELECT DISTINCT u.id,u.name
      FROM users u
      JOIN (
        SELECT sender_id FROM post_letters
        WHERE recipient_id=? AND opened_at IS NOT NULL
        UNION
        SELECT sender_id FROM studio_gift_deliveries
        WHERE recipient_id=? AND opened_at IS NOT NULL
      ) m ON m.sender_id=u.id
      ORDER BY u.name COLLATE NOCASE
    `).all(uid,uid);

    return {
      items,stats,people,
      nextOffset:offset+30<filtered.length?offset+30:null
    };
  }

  function detail(uid,kind,id){
    guard(uid);
    return view(uid,kind,source(uid,kind,id),true);
  }

  function saveFavorite(uid,kind,id,value){
    guard(uid);
    source(uid,kind,id);

    if(typeof value!=='boolean'){
      fail('Pengaturan tidak valid.');
    }

    if(value){
      db.prepare(`
        INSERT OR IGNORE INTO memory_favorites
        VALUES (?,?,?,?)
      `).run(uid,kind,id,Date.now());
    }else{
      db.prepare(`
        DELETE FROM memory_favorites
        WHERE user_id=? AND kind=? AND source_id=?
      `).run(uid,kind,id);
    }

    return {ok:true,favorite:value};
  }

  return {active,list,detail,saveFavorite};
}
