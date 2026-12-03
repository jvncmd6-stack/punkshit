import {db} from '../../database/db.js';

let initialized=false;

export function initEvents(){
  if(initialized)return;

  db.exec(`
    CREATE TABLE IF NOT EXISTS community_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT DEFAULT '',
      owner_id TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      starts_at INTEGER NOT NULL,
      ends_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_event_members (
      event_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      joined_at INTEGER NOT NULL,
      checked_at INTEGER,
      PRIMARY KEY(event_id,user_id),
      FOREIGN KEY(event_id)
        REFERENCES community_events(id)
    );

    CREATE INDEX IF NOT EXISTS idx_community_event_time
      ON community_events(starts_at,ends_at);

    CREATE INDEX IF NOT EXISTS idx_event_member_user
      ON community_event_members(user_id);
  `);

  initialized=true;
}

export const categories=[
  'hangout','gaming','creative',
  'fashion','room','movie','bazaar'
];

export function eventPhase(e,now=Date.now()){
  if(e.status==='cancelled')return 'cancelled';
  if(e.status==='completed')return 'completed';
  if(now>=e.ends_at)return 'ended';
  if(now>=e.starts_at)return 'live';
  return 'upcoming';
}

export function getEvent(id){
  initEvents();

  return db.prepare(`
    SELECT * FROM community_events WHERE id=?
  `).get(id);
}

export function eventView(e,uid){
  const membership=db.prepare(`
    SELECT * FROM community_event_members
    WHERE event_id=? AND user_id=?
  `).get(e.id,uid);

  const counts=db.prepare(`
    SELECT COUNT(*) AS joined,
      COUNT(checked_at) AS checked
    FROM community_event_members
    WHERE event_id=?
  `).get(e.id);

  return {
    id:e.id,
    title:e.title,
    category:e.category,
    description:e.description,
    capacity:e.capacity,
    startsAt:e.starts_at,
    endsAt:e.ends_at,
    phase:eventPhase(e),
    joinedCount:counts.joined,
    checkedCount:counts.checked,
    joined:Boolean(membership),
    checked:Boolean(membership?.checked_at)
  };
}

export function eventError(message,status=400){
  throw Object.assign(new Error(message),{status});
}

export function joinEvent(id,uid){
  initEvents();

  return db.transaction(()=>{
    const e=getEvent(id);

    if(!e)eventError('Event tidak ditemukan.',404);

    const existing=db.prepare(`
      SELECT 1 FROM community_event_members
      WHERE event_id=? AND user_id=?
    `).get(id,uid);

    if(existing)return eventView(e,uid);

    if(eventPhase(e)!=='upcoming'){
      eventError('Pendaftaran sudah ditutup.');
    }

    const count=db.prepare(`
      SELECT COUNT(*) AS n
      FROM community_event_members
      WHERE event_id=?
    `).get(id).n;

    if(count>=e.capacity){
      eventError('Slot event sudah penuh.');
    }

    db.prepare(`
      INSERT INTO community_event_members
        (event_id,user_id,joined_at)
      VALUES(?,?,?)
    `).run(id,uid,Date.now());

    return eventView(e,uid);
  })();
}

export function leaveEvent(id,uid){
  initEvents();

  return db.transaction(()=>{
    const e=getEvent(id);

    if(!e)eventError('Event tidak ditemukan.',404);

    if(eventPhase(e)!=='upcoming'){
      eventError('Event sudah dimulai.');
    }

    db.prepare(`
      DELETE FROM community_event_members
      WHERE event_id=? AND user_id=?
    `).run(id,uid);

    return eventView(e,uid);
  })();
}

export function checkInEvent(id,uid){
  initEvents();

  return db.transaction(()=>{
    const e=getEvent(id);

    if(!e)eventError('Event tidak ditemukan.',404);

    if(eventPhase(e)!=='live'){
      eventError('Check-in belum dibuka atau sudah ditutup.');
    }

    const member=db.prepare(`
      SELECT * FROM community_event_members
      WHERE event_id=? AND user_id=?
    `).get(id,uid);

    if(!member)eventError('Lu belum terdaftar.');

    db.prepare(`
      UPDATE community_event_members
      SET checked_at=?
      WHERE event_id=? AND user_id=?
        AND checked_at IS NULL
    `).run(Date.now(),id,uid);

    return eventView(e,uid);
  })();
}
