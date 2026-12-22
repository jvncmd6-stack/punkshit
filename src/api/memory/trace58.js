import {hidden44} from '../../services/inbox44.mjs';

const blocks=['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks'];
const unavailable=()=>{throw Object.assign(new Error('Titipan tidak tersedia.'),{status:404});};
function key(raw){
  const id=typeof raw==='number'?raw:
    typeof raw==='string'&&/^[1-9]\d{0,15}$/.test(raw)?Number(raw):0;
  if(!Number.isSafeInteger(id)||id<=0)unavailable();
  return id;
}

/** Owner-private bookmarks. The only stored content is the source reference. */
export function createTrace58(db,clock=Date.now){
  // Route modules initialize before the seasonal board. SQLite allows a
  // reference to a parent table that will be created during app bootstrap.
  db.exec(`
    CREATE TABLE IF NOT EXISTS memory_trace58(
      owner TEXT NOT NULL,
      keep_id INTEGER NOT NULL REFERENCES keeps50(id) ON DELETE CASCADE,
      saved_at INTEGER NOT NULL,
      PRIMARY KEY(owner,keep_id)
    );
    CREATE INDEX IF NOT EXISTS trace58_order ON memory_trace58(owner,saved_at DESC,keep_id DESC);
  `);

  function owner(uid){
    const me=String(uid??'');
    if(!me||!db.prepare('SELECT 1 FROM users WHERE id=? AND coalesce(is_frozen,0)=0').get(me)){
      throw Object.assign(new Error('Akun dibatasi.'),{status:403});
    }
    return me;
  }

  function allowed(){
    // Matches the board's bilateral visibility for all shared block sources.
    const has=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?");
    const filter=hidden44(db,'k.sender',blocks.filter(table=>has.get(table)));
    return `k.recipient=@me AND ((k.kind='foto' AND typeof(k.photo)='blob' AND length(k.photo)>0)
      OR (k.kind IN ('kado','surat') AND k.photo IS NULL AND length(trim(k.body))>0)) AND coalesce(u.is_frozen,0)=0 AND (${filter||'1=1'})`;
  }

  const list=(uid)=>{
    const me=owner(uid);
    const items=db.prepare(`
      SELECT k.id,k.kind,u.name,k.at,m.saved_at AS savedAt
      FROM memory_trace58 m JOIN keeps50 k ON k.id=m.keep_id
      JOIN users u ON u.id=k.sender
      WHERE m.owner=@me AND ${allowed()}
      ORDER BY m.saved_at DESC,k.id DESC
    `).all({me});
    return {owner:me,items};
  };

  const detail=(uid,input)=>{
    const me=owner(uid),id=key(input);
    const row=db.prepare(`
      SELECT k.id,k.kind,u.name,k.at,m.saved_at AS savedAt,k.body,k.photo
      FROM memory_trace58 m JOIN keeps50 k ON k.id=m.keep_id
      JOIN users u ON u.id=k.sender
      WHERE m.owner=@me AND k.id=@id AND ${allowed()}
    `).get({me,id});
    if(!row)unavailable();
    return {owner:me,item:{...row,photo:row.photo?'data:image/webp;base64,'+Buffer.from(row.photo).toString('base64'):null}};
  };

  const bookmark=db.transaction((uid,input)=>{
    const me=owner(uid),id=key(input);
    const source=db.prepare(`
      SELECT k.id FROM keeps50 k JOIN users u ON u.id=k.sender
      WHERE k.id=@id AND ${allowed()}
        AND EXISTS (SELECT 1 FROM trace_event_open58 read
          WHERE read.owner=@me AND read.keep_id=k.id)
    `).get({me,id});
    if(!source)unavailable();
    db.prepare('INSERT INTO memory_trace58(owner,keep_id,saved_at) VALUES(?,?,?) ON CONFLICT(owner,keep_id) DO NOTHING').run(me,id,clock());
    return {owner:me,id,saved:true};
  });

  const remove=(uid,input)=>{
    const me=owner(uid),id=key(input);
    // Idempotent without disclosing whether another account has this ID.
    db.prepare('DELETE FROM memory_trace58 WHERE owner=? AND keep_id=?').run(me,id);
    return {owner:me,id,saved:false};
  };

  return {list,detail,save:(uid,id)=>bookmark.immediate(uid,id),remove};
}
