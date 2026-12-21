import {blocked} from './spark/relations.js';
import {randomInt} from 'node:crypto';

export class MomentError extends Error {}
function check(value,msg='Tidak tersedia atau sudah kedaluwarsa.'){
  if(!value)throw new MomentError(msg);
}
const day=86400000;
const validStoryOp=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
export function moments36(db,clock=Date.now){
  db.exec(`
    CREATE TABLE IF NOT EXISTS moments36(
      id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, peer TEXT NOT NULL,
      kind TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL,
      expires INTEGER NOT NULL, opened INTEGER DEFAULT 0, keep INTEGER DEFAULT 0,
      accepted INTEGER DEFAULT 0, first TEXT, second TEXT, CHECK(owner<>peer));
    CREATE TABLE IF NOT EXISTS views41(story INTEGER REFERENCES moments36(id) ON DELETE CASCADE,viewer TEXT,PRIMARY KEY(story,viewer));
    CREATE TRIGGER IF NOT EXISTS clearviews41 AFTER DELETE ON moments36 BEGIN DELETE FROM views41 WHERE story=OLD.id; END;
    CREATE TABLE IF NOT EXISTS media41(id INTEGER PRIMARY KEY REFERENCES moments36(id) ON DELETE CASCADE,mime TEXT,bytes BLOB);
    CREATE TRIGGER IF NOT EXISTS clean41 AFTER DELETE ON moments36 BEGIN DELETE FROM media41 WHERE id=OLD.id; END;
    -- Keep a small tombstone even after a Story expires or is deleted.
    CREATE TABLE IF NOT EXISTS story_send66(
      owner TEXT NOT NULL, operation TEXT NOT NULL, story INTEGER, created INTEGER NOT NULL,
      PRIMARY KEY(owner,operation));
    CREATE INDEX IF NOT EXISTS story_cancel66 ON story_send66(owner,created) WHERE story IS NULL;
    CREATE INDEX IF NOT EXISTS m36_owner ON moments36(owner,expires);
    CREATE INDEX IF NOT EXISTS m36_peer ON moments36(peer,expires);
    CREATE INDEX IF NOT EXISTS m36_expiry ON moments36(expires);
  `);
  const get=id=>db.prepare('SELECT id,username,is_frozen FROM users WHERE id=?').get(id);
  const hasPhoto=db.prepare('PRAGMA table_info(users)').all().some(c=>c.name==='photo_url');
  const photo=hasPhoto?db.prepare('SELECT photo_url FROM users WHERE id=?'):null;
  const getPhoto=id=>{
    const v=photo?.get(id)?.photo_url;
    return typeof v==='string'&&/^\/uploads\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:jpe?g|png|webp|gif)(?:\?v=\d+)?$/i.test(v)?v:'';
  };
  const active=u=>u&&u.username&&!Number(u.is_frozen);
  const purge=db.transaction(()=>{
    db.prepare('DELETE FROM views41 WHERE story IN (SELECT id FROM moments36 WHERE expires<=?)').run(clock());
    return db.prepare('DELETE FROM moments36 WHERE expires<=? AND keep=0').run(clock());
  });
  function game(kind){
    if(kind==='sync'){const pool=[
      ['Kalau bikin poster bareng?','Kolase','Minimalis'],['Mampir setelah hujan?','Kedai kopi','Toko kaset'],
      ['Buat mengenang malam ini?','Foto instan','Surat'],['Pilih tempat manggung?','Atap gedung','Garasi'],
      ['Kalau punya satu tiket?','Pameran','Konser'],
      ['Bikin mixtape buat perjalanan?','Akustik','Punk rock'],
      ['Kado tanpa nama?','Kaset','Buku sketsa'],
      ['Tempat nongkrong setelah konser?','Warung mi','Taman kota'],
      ['Satu kamera berdua?','Potret candid','Foto berpose'],
      ['Hari pertama liburan?','Bikin rencana','Jalan spontan'],
      ['Buka lapak bareng?','Jual stiker','Jual kaus'],
      ['Malam Natal di markas?','Tukar surat','Main bareng'],
      ['Pilih warna lampu kamar?','Kuning hangat','Biru malam'],
      ['Bikin band berdua?','Main gitar','Main drum'],
      ['Cara merayakan kemenangan?','Traktir makan','Foto bareng'],
      ['Biar akrab di perjalanan?','Tukar playlist','Cerita masa kecil'],
      ['Kalau ada panggung kosong?','Nyanyi duet','Baca puisi'],
      ['Satu halaman terakhir zine?','Pesan rahasia','Kolase foto'],
      ['Pilih teman begadang?','Cokelat panas','Kopi susu'],
      ['Mau pulang lewat mana?','Jalan tercepat','Jalan penuh lampu']
    ];
    return Array.from({length:5},()=>pool.splice(randomInt(pool.length),1)[0])
    }
    return Array.from({length:5},(_,i)=>{
      const a=randomInt(6,21),b=randomInt(2,9),sign=['+','−','×','+','×'][i];
      const n=sign==='+'?a+b:sign==='−'?a-b:a*b;
      const correct=randomInt(3);
      return [a+' '+sign+' '+b+' = ?',...Array.from({length:3},(_,j)=>String(n+j-correct)),correct];
    });
  }
  function display(row,uid,tgPhoto=''){
    const mine=row.owner===uid;
    const community=row.peer==='*'&&row.kind==='story';
    const other=get(mine&&!community?row.peer:row.owner);
    const archived=row.expires<=clock();
    if(!archived&&(!active(other)||!(mine&&community)&&blocked(db,uid,other.id)))return null;
    const item={id:row.id,kind:row.kind,mine,peer:archived?'':other.username,expires:row.expires};
    if(row.kind==='story')return {...item,authorPhoto:getPhoto(row.owner),...(mine&&tgPhoto?{telegramPhoto:tgPhoto}:{}),community,media:db.prepare('SELECT mime FROM media41 WHERE id=?').get(row.id)?.mime,text:row.body,seen:community?!!db.prepare("SELECT 1 FROM views41 WHERE story=? AND viewer=?").get(row.id,uid):!!row.opened,keep:mine&&!!row.keep};
    const questions=JSON.parse(row.body),ready=!!(row.first&&row.second);
    const data={...item,accepted:!!row.accepted,done:!!(mine?row.first:row.second),ready};
    if(row.accepted)data.questions=questions.map(q=>q.slice(0,row.kind==='sync'?3:4));
    if(ready){
      data.me=JSON.parse(mine?row.first:row.second);
      data.them=JSON.parse(mine?row.second:row.first);
      if(row.kind==='duel')data.key=questions.map(q=>q[4]);
    }
    return data;
  }
  const act=db.transaction((req,op,input)=>{
    const uid=String(req.tgUser?.id||''),now=clock();
    check(uid&&uid===String(req.dbUser?.id)&&active(get(uid)),'Periksa akun dan username Telegram.');
    if(op==='list'||op==='archive'){
      const rows=op==='list'?db.prepare("SELECT * FROM moments36 WHERE (owner=? OR peer=? OR (kind='story' AND peer='*')) AND expires>? ORDER BY id DESC").all(uid,uid,now):
        db.prepare("SELECT * FROM moments36 WHERE owner=? AND kind='story' AND keep=1 AND expires<=? ORDER BY id DESC LIMIT 100").all(uid,now);
      const tgPhoto=typeof req.tgUser.photo_url==='string'&&req.tgUser.photo_url.length<=2048&&req.tgUser.photo_url.startsWith('https://')?req.tgUser.photo_url:'';
      return rows.map(r=>display(r,uid,tgPhoto)).filter(Boolean);
    }
    const operation=input.storyOp;
    const isCreate=op==='story-send';
    if(isCreate){check(input.kind==='story');op='create'}
    const sendControl=['story-status','story-cancel','story-target'].includes(op);
    if(isCreate||sendControl){
      check(String(input.actor||'')===uid,'Akun berubah. Buka lagi Story.');
      if(op==='story-target'){
        const name=String(input.peer||'').trim().replace(/^@/,'').toLowerCase();
        const matches=db.prepare('SELECT id,username,is_frozen FROM users WHERE lower(username)=? LIMIT 2').all(name);
        const recipient=matches[0],id=String(recipient?.id);
        check(/^[a-z0-9_]{1,32}$/.test(name)&&matches.length===1&&active(recipient)&&id!==uid&&!blocked(db,uid,id),'Warga tidak tersedia.');
        return {owner:uid,peer:name,recipient:id};
      }
      check(validStoryOp(operation),'Referensi Story tidak valid.');
      const existing=db.prepare('SELECT story FROM story_send66 WHERE owner=? AND operation=?').get(uid,operation);
      const receipt=(status,id)=>({owner:uid,storyOp:operation,status,...(id?{id:Number(id)}:{})});
      if(existing)return existing.story===null?receipt('cancelled'):receipt('posted',existing.story);
      if(op==='story-status')return receipt('unknown');
      if(op==='story-cancel'){
        // A late upload with this key must not publish after the user edits the draft.
        check(db.prepare('SELECT count(*) n FROM story_send66 WHERE owner=? AND story IS NULL AND created>?').get(uid,now-60000).n<8,'Tunggu sebentar sebelum membatalkan lagi.');
        db.prepare('INSERT INTO story_send66 VALUES(?,?,NULL,?)').run(uid,operation,now);
        return receipt('cancelled');
      }
    }
    if(op==='create'){
      const {kind,text,keep}=input;
      check(['duel','sync','story'].includes(kind));
      const community=kind==='story'&&input.audience==='community'&&input.peer==='';
      const name=String(input.peer||'').trim().replace(/^@/,'').toLowerCase();
      const matches=db.prepare('SELECT id,username,is_frozen FROM users WHERE lower(username)=? LIMIT 2').all(name);
      const u=matches[0],peer=community?"*":String(u?.id);
      check(community||/^[a-z0-9_]{1,32}$/.test(name)&&matches.length===1&&active(u)&&peer!==uid&&!blocked(db,uid,peer),'Warga tidak tersedia.');
      const story=kind==='story';
      if(isCreate&&!community)check(typeof input.recipient==='string'&&input.recipient===peer,'Akun penerima berubah. Pilih ulang sebelum kirim.');
      check(db.prepare('SELECT count(*) n FROM moments36 WHERE owner=? AND created>?').get(uid,now-60000).n<5,'Tunggu sebentar sebelum mengirim lagi.');
      if(story)check(typeof text==='string'&&(text.trim()||req.storyFile)&&text.length<=280,'Isi maksimal 280 karakter.');
      else check(!db.prepare('SELECT id FROM moments36 WHERE kind=? AND expires>? AND ((owner=? AND peer=?) OR (owner=? AND peer=?)) AND (first IS NULL OR second IS NULL)').get(kind,now,uid,peer,peer,uid),'Cek undangan yang sudah ada.');
      const body=story?text.trim():JSON.stringify(game(kind));
      const insert=db.prepare('INSERT INTO moments36(owner,peer,kind,body,created,expires,keep) VALUES(?,?,?,?,?,?,?)').run(uid,peer,kind,body,now,now+(story?day:1800000),Number(story&&keep===true));
      if(story&&req.storyFile){
        const {mime,data}=req.storyFile;
        check(db.prepare('SELECT coalesce(sum(length(bytes)),0) n FROM media41 JOIN moments36 USING(id) WHERE owner=?').get(uid).n+data.length<=32000000,'Ruang Story 32 MB penuh. Hapus arsip lama.');
        check(db.prepare('SELECT coalesce(sum(length(bytes)),0) n FROM media41').get().n+data.length<=512000000,'Ruang media komunitas penuh.');
        db.prepare('INSERT INTO media41 VALUES(?,?,?)').run(insert.lastInsertRowid,mime,data);
      }
      if(isCreate){
        db.prepare('INSERT INTO story_send66 VALUES(?,?,?,?)').run(uid,operation,insert.lastInsertRowid,now);
        return {owner:uid,storyOp:operation,status:'posted',id:Number(insert.lastInsertRowid)};
      }
      return {ok:true};
    }
    check(Number.isSafeInteger(input.id));
    const r=db.prepare("SELECT * FROM moments36 WHERE id=? AND (owner=? OR peer=? OR (peer='*' AND kind='story'))").get(input.id,uid,uid);
    check(r);
    const mine=r.owner===uid;
    if(op==='viewers'||op==='viewer-count'){
      check(mine&&r.kind==='story'&&r.expires>now&&display(r,uid));
      const ids=new Set(db.prepare('SELECT viewer FROM views41 WHERE story=?').all(r.id).map(v=>v.viewer));
      if(r.peer!=='*'&&r.opened)ids.add(r.peer);
      const viewers=[...ids].filter(id=>id!==uid&&(r.peer==='*'||id===r.peer)&&!blocked(db,uid,id))
        .map(get).filter(active).map(u=>({username:u.username}));
      return op==='viewer-count'?{count:viewers.length}:{count:viewers.length,viewers};
    }
    if(op==='media'){
      check(r.kind==='story'&&(r.expires>now||mine&&r.keep)&&display(r,uid));
      const f=db.prepare('SELECT * FROM media41 WHERE id=?').get(r.id);
      check(f);
      return 'data:'+f.mime+';base64,'+Buffer.from(f.bytes).toString('base64');
    }
    if(op==='delete'){
      check(mine||r.kind!=='story');
      db.prepare('DELETE FROM moments36 WHERE id=?').run(r.id);
      return {ok:true};
    }
    check(r.expires>now&&display(r,uid));
    if(op==='seen'){
      check(!mine&&r.kind==='story');
      db.prepare('INSERT OR IGNORE INTO views41 VALUES(?,?)').run(r.id,uid);
      if(r.peer!=='*')db.prepare('UPDATE moments36 SET opened=1 WHERE id=?').run(r.id);
    }else if(op==='accept'){
      check(!mine&&r.kind!=='story'&&!r.accepted);
      db.prepare('UPDATE moments36 SET accepted=1 WHERE id=?').run(r.id);
    }else{
      const a=input.answers;
      check(op==='answer'&&r.accepted&&!(mine?r.first:r.second)&&Array.isArray(a)&&a.length===5&&a.every(x=>Number.isInteger(x)&&x>=0&&x<(r.kind==='sync'?2:3)));
      db.prepare('UPDATE moments36 SET '+(mine?'first':'second')+'=? WHERE id=?').run(JSON.stringify(a),r.id);
    }
    return {ok:true};
  });
  return {purge,run:(req,op,input={})=>['list','archive','media','viewers','viewer-count','story-status','story-target'].includes(op)?act(req,op,input):act.immediate(req,op,input)};
}
