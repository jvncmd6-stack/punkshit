import crypto from 'node:crypto';
import {showcaseAccess} from './access.js';

export const CATEGORIES=[
  'editorial','moodboard','fashion',
  'room','photobooth','art','other'
];

export const REASONS=[
  'spam','harassment','privacy','other'
];

export function createShowcase(db,owners=[],clock=Date.now){
  const A=showcaseAccess(db,owners);
  const {fail,guard,requireStaff}=A;

  db.exec(`
    CREATE TABLE IF NOT EXISTS showcase_works(
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK(status IN (
          'pending','approved','rejected','withdrawn'
        )),
      featured INTEGER NOT NULL DEFAULT 0,
      request_id TEXT NOT NULL,
      review_note TEXT NOT NULL DEFAULT '',
      reviewed_by TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      UNIQUE(user_id,request_id)
    );

    CREATE TABLE IF NOT EXISTS showcase_images(
      work_id TEXT PRIMARY KEY
        REFERENCES showcase_works(id) ON DELETE CASCADE,
      image BLOB NOT NULL
    );

    CREATE TABLE IF NOT EXISTS showcase_likes(
      work_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(work_id,user_id)
    );

    CREATE TABLE IF NOT EXISTS showcase_reports(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id TEXT NOT NULL,
      reporter_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      created_at INTEGER NOT NULL,
      reviewed_by TEXT,
      UNIQUE(work_id,reporter_id)
    );

    CREATE INDEX IF NOT EXISTS showcase_status
      ON showcase_works(status,created_at);

    CREATE INDEX IF NOT EXISTS showcase_owner
      ON showcase_works(user_id,created_at);
  `);

  function get(id){
    return db.prepare(`
      SELECT * FROM showcase_works WHERE id=?
    `).get(String(id));
  }

  function visible(uid,row){
    return Boolean(
      row&&row.status==='approved'&&
      A.member(row.user_id)&&
      !A.blocked(uid,row.user_id)
    );
  }

  function view(uid,row){
    const reactions=db.prepare(`
      SELECT l.user_id FROM showcase_likes l
      JOIN users u ON u.id=l.user_id
      WHERE l.work_id=?
        AND COALESCE(u.is_frozen,0)=0
    `).all(row.id);

    return {
      id:row.id,
      authorId:row.user_id,
      author:A.member(row.user_id)?.name||'Member',
      title:row.title,
      caption:row.caption,
      category:row.category,
      status:row.status,
      featured:Boolean(row.featured),
      createdAt:row.created_at,
      likes:reactions.length,
      liked:reactions.some(r=>r.user_id===uid),
      reviewNote:row.user_id===uid
        ?row.review_note:undefined
    };
  }

  function list(uid,options={}){
    guard(uid);

    const mode=options.mode||'latest';
    const category=options.category||'all';

    if(!['latest','featured','friends','mine','portfolio']
      .includes(mode)){
      fail('Filter tidak valid.');
    }

    if(category!=='all'&&!CATEGORIES.includes(category)){
      fail('Kategori tidak valid.');
    }

    const offset=Number(options.offset||0);

    if(!Number.isSafeInteger(offset)||
       offset<0||offset>5000){
      fail('Halaman tidak valid.');
    }

    const rows=mode==='mine'
      ?db.prepare(`
        SELECT * FROM showcase_works
        WHERE user_id=? AND status<>'withdrawn'
        ORDER BY created_at DESC
      `).all(uid)
      :db.prepare(`
        SELECT * FROM showcase_works
        WHERE status='approved'
        ORDER BY featured DESC,created_at DESC
      `).all();

    const filtered=rows.filter(r=>{
      if(category!=='all'&&r.category!==category){
        return false;
      }

      if(mode==='mine')return true;
      if(!visible(uid,r))return false;

      if(mode==='featured')return Boolean(r.featured);

      if(mode==='portfolio'){
        return r.user_id===String(options.author||'');
      }

      if(mode==='friends'){
        return Boolean(db.prepare(`
          SELECT 1 FROM member_connections
          WHERE a_id=? AND b_id=?
            AND status='accepted'
        `).get(...[uid,r.user_id].sort()));
      }

      return true;
    });

    if(mode==='latest'){
      filtered.sort((a,b)=>b.created_at-a.created_at);
    }

    return {
      items:filtered.slice(offset,offset+12)
        .map(r=>view(uid,r)),
      more:filtered.length>offset+12,
      staff:A.staff(uid)
    };
  }

  const publish=db.transaction((uid,b,image)=>{
    guard(uid);

    const title=typeof b.title==='string'
      ?b.title.trim():'';

    const caption=typeof b.caption==='string'
      ?b.caption.trim():'';

    if(title.length<3||title.length>60||
       caption.length>300||
       !CATEGORIES.includes(b.category)||
       typeof b.requestId!=='string'||
       !/^[a-zA-Z0-9_-]{12,80}$/.test(b.requestId)||
       b.consent!==true){
      fail('Data publikasi tidak valid.');
    }

    const old=db.prepare(`
      SELECT * FROM showcase_works
      WHERE user_id=? AND request_id=?
    `).get(uid,b.requestId);

    if(old)return view(uid,old);

    if(!Buffer.isBuffer(image)||
       !image.length||image.length>600*1024){
      fail('Ukuran gambar tidak valid.');
    }

    const daily=db.prepare(`
      SELECT COUNT(*) n FROM showcase_works
      WHERE user_id=? AND created_at>?
    `).get(uid,clock()-86400000).n;

    const total=db.prepare(`
      SELECT COUNT(*) n FROM showcase_images i
      JOIN showcase_works w ON w.id=i.work_id
      WHERE w.user_id=?
    `).get(uid).n;

    const pending=db.prepare(`
      SELECT COUNT(*) n FROM showcase_works
      WHERE user_id=? AND status='pending'
    `).get(uid).n;

    if(daily>=3||total>=30||pending>=3){
      fail('Batas publikasi tercapai.',429);
    }

    const id=crypto.randomUUID();

    db.prepare(`
      INSERT INTO showcase_works(
        id,user_id,title,caption,category,
        request_id,created_at,updated_at
      ) VALUES (?,?,?,?,?,?,?,?)
    `).run(
      id,uid,title,caption,b.category,
      b.requestId,clock(),clock()
    );

    db.prepare(`
      INSERT INTO showcase_images VALUES (?,?)
    `).run(id,image);

    return view(uid,get(id));
  });

  function image(uid,id){
    guard(uid);

    const row=get(id);

    const allowed=row&&
      row.status!=='withdrawn'&&(
        row.user_id===uid||
        visible(uid,row)||
        A.staff(uid)
      );

    if(!allowed)fail('Karya tidak tersedia.',404);

    const media=db.prepare(`
      SELECT image FROM showcase_images WHERE work_id=?
    `).get(row.id);

    if(!media)fail('Gambar tidak tersedia.',404);

    return media.image;
  }

  const like=db.transaction((uid,id,value)=>{
    guard(uid);

    const row=get(id);

    if(!visible(uid,row)||row.user_id===uid){
      fail('Karya tidak tersedia.',404);
    }

    if(typeof value!=='boolean'){
      fail('Pilihan tidak valid.');
    }

    if(value){
      db.prepare(`
        INSERT OR IGNORE INTO showcase_likes
        VALUES (?,?,?)
      `).run(row.id,uid,clock());
    }else{
      db.prepare(`
        DELETE FROM showcase_likes
        WHERE work_id=? AND user_id=?
      `).run(row.id,uid);
    }

    return view(uid,row);
  });

  const withdraw=db.transaction((uid,id)=>{
    guard(uid);

    const row=get(id);

    if(!row||row.user_id!==uid){
      fail('Karya tidak ditemukan.',404);
    }

    db.prepare(`
      UPDATE showcase_works
      SET status='withdrawn',featured=0,updated_at=?
      WHERE id=?
    `).run(clock(),row.id);

    db.prepare(`
      DELETE FROM showcase_images WHERE work_id=?
    `).run(row.id);

    return {ok:true};
  });

  const review=db.transaction((uid,b)=>{
    requireStaff(uid);

    const row=get(b.id);

    if(!row||row.status==='withdrawn'){
      fail('Karya tidak tersedia.',404);
    }

    if(row.user_id===uid){
      fail('Karya sendiri harus direview admin lain.',403);
    }

    const note=typeof b.note==='string'
      ?b.note.trim().slice(0,200):'';

    const action=b.action;

    if(action==='approve'&&row.status==='pending'){
      if(!A.member(row.user_id)){
        fail('Akun kreator dibatasi.',409);
      }

      db.prepare(`
        UPDATE showcase_works
        SET status='approved',review_note=?,
          reviewed_by=?,updated_at=?
        WHERE id=?
      `).run(note,uid,clock(),row.id);

    }else if(action==='reject'&&
      ['pending','approved'].includes(row.status)){

      db.prepare(`
        UPDATE showcase_works
        SET status='rejected',featured=0,
          review_note=?,reviewed_by=?,updated_at=?
        WHERE id=?
      `).run(note,uid,clock(),row.id);

    }else if(action==='feature'&&
      row.status==='approved'&&
      typeof b.value==='boolean'){

      db.prepare(`
        UPDATE showcase_works
        SET featured=?,updated_at=?
        WHERE id=?
      `).run(Number(b.value),clock(),row.id);

    }else{
      fail('Keputusan tidak tersedia.',409);
    }

    return view(uid,get(row.id));
  });

  function queue(uid){
    requireStaff(uid);

    return db.prepare(`
      SELECT * FROM showcase_works
      WHERE status='pending'
      ORDER BY created_at ASC LIMIT 30
    `).all().map(r=>view(uid,r));
  }

  return {
    A,get,view,visible,list,image,queue,
    publish:(...a)=>publish.immediate(...a),
    like:(...a)=>like.immediate(...a),
    withdraw:(...a)=>withdraw.immediate(...a),
    review:(...a)=>review.immediate(...a)
  };
}
