import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';
import {
  initEvents,getEvent,eventPhase
} from '../services/events/eventEngine.js';

export const competitionRouter=Router();

const base='/community/competition';

function init(){
  initEvents();

  db.exec(`
    CREATE TABLE IF NOT EXISTS competition_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(event_id,user_id)
    );

    CREATE TABLE IF NOT EXISTS competition_votes (
      event_id INTEGER NOT NULL,
      voter_id TEXT NOT NULL,
      entry_id INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(event_id,voter_id),
      FOREIGN KEY(entry_id)
        REFERENCES competition_entries(id)
    );

    CREATE INDEX IF NOT EXISTS idx_competition_votes
      ON competition_votes(entry_id);
  `);
}

function fail(message,status=400){
  throw Object.assign(new Error(message),{status});
}

competitionRouter.use(base,requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  if(String(req.dbUser?.id)!==String(req.tgUser?.id)
     || !req.dbUser){
    return res.status(401).json({
      error:'Unauthorized'
    });
  }

  if(Number(req.dbUser.is_frozen)){
    return res.status(403).json({
      error:'Akun dibatasi.'
    });
  }

  init();
  next();
});

function route(fn){
  return (req,res,next)=>{
    try{
      res.json(fn(req,String(req.dbUser.id)));
    }catch(e){
      if(e.status){
        return res.status(e.status).json({
          error:e.message
        });
      }
      next(e);
    }
  };
}

function event(id){
  const e=getEvent(Number(id));

  if(!e || !['fashion','room'].includes(e.category)){
    fail('Kompetisi tidak ditemukan.',404);
  }

  if(eventPhase(e)==='cancelled'){
    fail('Kompetisi dibatalkan.');
  }

  return e;
}

function enrolled(id,uid){
  return Boolean(db.prepare(`
    SELECT 1 FROM community_event_members
    WHERE event_id=? AND user_id=?
  `).get(id,uid));
}

competitionRouter.get(base,route((req,uid)=>{
  const rows=db.prepare(`
    SELECT * FROM community_events
    WHERE category IN ('fashion','room','bazaar')
      AND status!='cancelled'
    ORDER BY starts_at DESC
    LIMIT 50
  `).all();

  return {
    events:rows.map(e=>({
      id:e.id,
      title:e.title,
      category:e.category,
      description:e.description,
      startsAt:e.starts_at,
      endsAt:e.ends_at,
      phase:eventPhase(e),
      enrolled:enrolled(e.id,uid)
    }))
  };
}));

competitionRouter.get(base+'/:id',route((req,uid)=>{
  const e=event(req.params.id);
  const phase=eventPhase(e);

  const finished=[
    'ended','completed'
  ].includes(phase);

  const entries=db.prepare(`
    SELECT
      c.id,c.user_id,c.title,
      c.snapshot_json,u.name,
      (
        SELECT COUNT(*) FROM competition_votes v
        JOIN users voter ON voter.id=v.voter_id
        WHERE v.entry_id=c.id
          AND v.event_id=c.event_id
          AND COALESCE(voter.is_frozen,0)=0
      ) AS votes
    FROM competition_entries c
    JOIN users u ON u.id=c.user_id
    JOIN community_event_members m
      ON m.event_id=c.event_id
      AND m.user_id=c.user_id
    WHERE c.event_id=?
      AND COALESCE(u.is_frozen,0)=0
    ORDER BY c.id
  `).all(e.id);

  const ownVote=db.prepare(`
    SELECT entry_id FROM competition_votes
    WHERE event_id=? AND voter_id=?
  `).get(e.id,uid);

  const visible=phase==='upcoming'
    ?entries.filter(x=>String(x.user_id)===uid)
    :entries;

  const results=visible.map(x=>({
    id:x.id,
    title:x.title,
    name:x.name,
    own:String(x.user_id)===uid,
    snapshot:JSON.parse(x.snapshot_json),
    ...(finished?{votes:x.votes}:{})
  }));

  if(finished){
    results.sort((a,b)=>b.votes-a.votes||a.id-b.id);
  }

  const highest=finished
    ?results[0]?.votes||0:0;

  return {
    id:e.id,
    category:e.category,
    title:e.title,
    phase,
    enrolled:enrolled(e.id,uid),
    voted:ownVote?.entry_id||null,
    entryCount:entries.length,
    entries:results,
    winners:highest>0
      ?results.filter(x=>x.votes===highest)
        .map(x=>x.id)
      :[]
  };
}));

competitionRouter.post(base+'/submit',route((req,uid)=>{
  return db.transaction(()=>{
    const e=event(req.body?.eventId);

    if(eventPhase(e)!=='upcoming'){
      fail('Submission sudah ditutup.');
    }

    if(!enrolled(e.id,uid)){
      fail('Daftar event terlebih dahulu.');
    }

    const title=String(req.body?.title||'').trim();

    if(title.length<3 || title.length>60){
      fail('Judul desain harus 3–60 karakter.');
    }

    const config=db.prepare(`
      SELECT avatar_json,room_json
      FROM member_personalization
      WHERE user_id=?
    `).get(uid);

    if(!config){
      fail('Simpan desain di Personal Studio terlebih dahulu.');
    }

    const snapshot={
      avatar:JSON.parse(config.avatar_json)
    };

    if(e.category==='room'){
      snapshot.room=JSON.parse(config.room_json);
    }

    db.prepare(`
      INSERT INTO competition_entries
        (event_id,user_id,title,snapshot_json,created_at)
      VALUES(?,?,?,?,?)
      ON CONFLICT(event_id,user_id)
      DO UPDATE SET
        title=excluded.title,
        snapshot_json=excluded.snapshot_json,
        created_at=excluded.created_at
    `).run(
      e.id,uid,title,
      JSON.stringify(snapshot),Date.now()
    );

    return {ok:true};
  }).immediate();
}));

competitionRouter.post(base+'/withdraw',route((req,uid)=>{
  const e=event(req.body?.eventId);

  if(eventPhase(e)!=='upcoming'){
    fail('Submission sudah dikunci.');
  }

  db.prepare(`
    DELETE FROM competition_entries
    WHERE event_id=? AND user_id=?
  `).run(e.id,uid);

  return {ok:true};
}));

competitionRouter.post(base+'/vote',route((req,uid)=>{
  return db.transaction(()=>{
    const e=event(req.body?.eventId);

    if(eventPhase(e)!=='live'){
      fail('Voting belum dibuka atau sudah berakhir.');
    }

    if(!enrolled(e.id,uid)){
      fail('Daftar kompetisi terlebih dahulu.');
    }

    const entry=db.prepare(`
      SELECT c.*
      FROM competition_entries c
      JOIN users u ON u.id=c.user_id
      JOIN community_event_members m
        ON m.event_id=c.event_id
        AND m.user_id=c.user_id
      WHERE c.event_id=? AND c.id=?
        AND COALESCE(u.is_frozen,0)=0
    `).get(e.id,Number(req.body?.entryId));

    if(!entry)fail('Submission tidak ditemukan.');

    if(String(entry.user_id)===uid){
      fail('Tidak bisa voting desain sendiri.');
    }

    const result=db.prepare(`
      INSERT OR IGNORE INTO competition_votes
        (event_id,voter_id,entry_id,created_at)
      VALUES(?,?,?,?)
    `).run(e.id,uid,entry.id,Date.now());

    if(!result.changes){
      fail('Lu sudah menggunakan hak suara.');
    }

    return {ok:true};
  }).immediate();
}));
