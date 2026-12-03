import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';

import {
  initEvents,categories,getEvent,
  eventView,eventPhase,eventError,
  joinEvent,leaveEvent,checkInEvent
} from '../services/events/eventEngine.js';

export const communityEventRouter=Router();

const base='/community/events';

communityEventRouter.use(base,requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  if(!req.dbUser ||
     String(req.dbUser.id)!==String(req.tgUser?.id)){
    return res.status(401).json({error:'Unauthorized'});
  }

  if(Number(req.dbUser.is_frozen)){
    return res.status(403).json({
      error:'Akun dibatasi.'
    });
  }

  initEvents();
  next();
});

function route(fn){
  return (req,res,next)=>{
    try{
      fn(req,res,String(req.dbUser.id));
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

function staff(req){
  return ['owner','admin','moderator']
    .includes(req.dbUser.role);
}

function requireStaff(req){
  if(!staff(req)){
    eventError('Khusus pengurus.',403);
  }
}

communityEventRouter.get(base,route((req,res,uid)=>{
  const rows=db.prepare(`
    SELECT * FROM community_events
    WHERE ends_at>=? OR status='published'
    ORDER BY starts_at DESC
    LIMIT 100
  `).all(Date.now()-30*86400000);

  res.json({
    staff:staff(req),
    categories,
    events:rows.map(e=>eventView(e,uid))
  });
}));

communityEventRouter.get(base+'/history',route((req,res,uid)=>{
  const rows=db.prepare(`
    SELECT e.*
    FROM community_events e
    JOIN community_event_members m
      ON m.event_id=e.id
    WHERE m.user_id=?
    ORDER BY e.starts_at DESC LIMIT 100
  `).all(uid);

  res.json({
    events:rows.map(e=>eventView(e,uid))
  });
}));

communityEventRouter.post(base+'/create',route((req,res,uid)=>{
  requireStaff(req);

  const b=req.body||{};

  const title=String(b.title||'').trim();
  const description=String(b.description||'').trim();
  const category=String(b.category||'');
  const capacity=Number(b.capacity);
  const starts=Number(b.startsAt);
  const ends=Number(b.endsAt);
  const now=Date.now();

  if(title.length<3 || title.length>80 ||
     description.length>800 ||
     !categories.includes(category)){
    eventError('Informasi event tidak valid.');
  }

  if(!Number.isInteger(capacity) ||
     capacity<2 || capacity>100){
    eventError('Kapasitas 2–100 peserta.');
  }

  if(!Number.isSafeInteger(starts) ||
     !Number.isSafeInteger(ends) ||
     starts<now+60000 ||
     starts>now+90*86400000 ||
     ends-starts<60000 ||
     ends-starts>7*86400000){
    eventError('Jadwal event tidak valid.');
  }

  const id=db.prepare(`
    INSERT INTO community_events
      (title,category,description,owner_id,
       capacity,starts_at,ends_at,created_at)
    VALUES(?,?,?,?,?,?,?,?)
  `).run(
    title,category,description,uid,
    capacity,starts,ends,now
  ).lastInsertRowid;

  res.json({event:eventView(getEvent(id),uid)});
}));

for(const [name,action] of [
  ['join',joinEvent],
  ['leave',leaveEvent],
  ['checkin',checkInEvent]
]){
  communityEventRouter.post(
    base+'/'+name,
    route((req,res,uid)=>{
      const id=Number(req.body?.eventId);

      if(!Number.isSafeInteger(id) || id<1){
        eventError('Event ID tidak valid.');
      }

      res.json({event:action(id,uid)});
    })
  );
}

communityEventRouter.post(base+'/manage',route((req,res,uid)=>{
  requireStaff(req);

  const e=getEvent(Number(req.body?.eventId));

  if(!e)eventError('Event tidak ditemukan.',404);

  const action=req.body?.action;
  const phase=eventPhase(e);

  if(action==='cancel'){
    if(!['upcoming','live'].includes(phase)){
      eventError('Event tidak dapat dibatalkan.');
    }
  }else if(action==='complete'){
    if(phase!=='ended'){
      eventError('Event belum berakhir.');
    }
  }else{
    eventError('Aksi tidak valid.');
  }

  const status=action==='cancel'
    ?'cancelled':'completed';

  db.prepare(`
    UPDATE community_events SET status=?
    WHERE id=? AND status='published'
  `).run(status,e.id);

  res.json({event:eventView(getEvent(e.id),uid)});
}));
