import {db} from '../../database/db.js';
import {sparkRuntime} from '../spark/runtime.js';

const COOLDOWN={
  chat:60000,
  social:90000,
  arena:60000,
  creative:300000
};

const DAILY=[
  {
    id:'daily_chat',
    name:'Hidupin Tongkrongan',
    desc:'3 aktivitas chat yang memenuhi syarat',
    metric:'chat',
    target:3,
    reward:10
  },
  {
    id:'daily_social',
    name:'Kenalan Dulu',
    desc:'Berinteraksi dengan 2 member berbeda',
    metric:'peers',
    target:2,
    reward:15
  },
  {
    id:'daily_mix',
    name:'Anak Aktif',
    desc:'5 aktivitas yang memenuhi syarat',
    metric:'total',
    target:5,
    reward:15
  }
];

const WEEKLY=[
  {
    id:'weekly_active',
    name:'Regular Member',
    desc:'Berpartisipasi pada 3 hari berbeda',
    metric:'days',
    target:3,
    reward:40
  }
];

db.exec(`
  CREATE TABLE IF NOT EXISTS community_activity_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    source_id TEXT NOT NULL,
    peer_id TEXT,
    day TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE(kind,source_id)
  );

  CREATE TABLE IF NOT EXISTS community_activity_claims (
    user_id TEXT NOT NULL,
    quest_id TEXT NOT NULL,
    period TEXT NOT NULL,
    reward INTEGER NOT NULL,
    claimed_at INTEGER NOT NULL,
    PRIMARY KEY(user_id,quest_id,period)
  );

  CREATE INDEX IF NOT EXISTS idx_activity_user_day
    ON community_activity_events(user_id,day);

  CREATE INDEX IF NOT EXISTS idx_activity_day
    ON community_activity_events(day,kind);

  CREATE INDEX IF NOT EXISTS idx_activity_cooldown
    ON community_activity_events(user_id,kind,created_at);
`);

export function activityDay(now=Date.now()){
  const parts=new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Jakarta',
    year:'numeric',
    month:'2-digit',
    day:'2-digit'
  }).formatToParts(new Date(now));

  const p=Object.fromEntries(
    parts.map(x=>[x.type,x.value])
  );

  return `${p.year}-${p.month}-${p.day}`;
}

export function activityWeek(now=Date.now()){
  const date=new Date(
    activityDay(now)+'T00:00:00Z'
  );

  const offset=(date.getUTCDay()+6)%7;

  date.setUTCDate(date.getUTCDate()-offset);

  return date.toISOString().slice(0,10);
}

function activeMember(uid){
  return db.prepare(`
    SELECT id FROM users
    WHERE id=? AND COALESCE(is_frozen,0)=0
  `).get(uid);
}

// SERVER-ONLY EVENT INGESTION
export function recordActivity(event){
  const uid=String(event.userId||'');
  const kind=event.kind;
  const source=String(event.sourceId||'');
  const peer=String(event.peerId||'');
  const now=Date.now();

  if(!Object.hasOwn(COOLDOWN,kind) ||
     !uid || !source || source.length>160){
    return false;
  }

  const accepted=db.transaction(()=>{
    if(!activeMember(uid))return false;

    if(kind==='social'){
      if(!peer || peer===uid || !activeMember(peer)){
        return false;
      }
    }

    const duplicate=db.prepare(`
      SELECT id FROM community_activity_events
      WHERE kind=? AND source_id=?
    `).get(kind,source);

    if(duplicate)return false;

    const last=db.prepare(`
      SELECT created_at
      FROM community_activity_events
      WHERE user_id=? AND kind=?
      ORDER BY created_at DESC LIMIT 1
    `).get(uid,kind);

    if(last && now-last.created_at<COOLDOWN[kind]){
      return false;
    }

    if(kind==='social'){
      const repeated=db.prepare(`
        SELECT id FROM community_activity_events
        WHERE user_id=? AND kind='social'
        AND peer_id=? AND day=?
      `).get(uid,peer,activityDay(now));

      if(repeated)return false;
    }

    const count=db.prepare(`
      SELECT COUNT(*) AS n
      FROM community_activity_events
      WHERE user_id=? AND day=?
    `).get(uid,activityDay(now)).n;

    if(count>=40)return false;

    db.prepare(`
      INSERT INTO community_activity_events
      (user_id,kind,source_id,peer_id,day,created_at)
      VALUES (?,?,?,?,?,?)
    `).run(
      uid,kind,source,
      kind==='social'?peer:null,
      activityDay(now),now
    );

    return true;
  }).immediate();

  if(accepted&&['chat','social'].includes(kind)){
    try{
      // Spark must not run before its recovery schema exists.
      const ready=db.prepare(`
        SELECT 1 FROM sqlite_master
        WHERE type='table'
          AND name='spark_recovery_registry'
      `).get();

      if(ready){
        sparkRuntime(db).daily.process({
          userId:uid,
          kind,
          sourceId:source
        });
      }
    }catch(err){
      console.error(
        '[Spark V2 Activity]',err.code||err.name
      );
    }
  }

  return accepted;
}

function metrics(uid,start,end){
  return db.prepare(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(kind='chat'),0) AS chat,
      COUNT(DISTINCT CASE WHEN kind='social'
        THEN peer_id END) AS peers,
      COUNT(DISTINCT day) AS days
    FROM community_activity_events
    WHERE user_id=? AND day BETWEEN ? AND ?
  `).get(uid,start,end);
}

export function activityState(uid){
  const day=activityDay();
  const week=activityWeek();

  const daily=metrics(uid,day,day);
  const weekly=metrics(uid,week,day);

  const claims=db.prepare(`
    SELECT quest_id,period
    FROM community_activity_claims
    WHERE user_id=? AND period IN (?,?)
  `).all(uid,day,week);

  function build(list,data,period,kind){
    return list.map(q=>{
      const progress=Number(data[q.metric]||0);

      return {
        ...q,
        kind,
        period,
        progress:Math.min(progress,q.target),
        completed:progress>=q.target,
        claimed:claims.some(c=>
          c.quest_id===q.id && c.period===period
        )
      };
    });
  }

  const community=db.prepare(`
    SELECT COUNT(*) AS activities,
      COUNT(DISTINCT user_id) AS members
    FROM community_activity_events
    WHERE day=?
  `).get(day);

  return {
    day,week,
    quests:[
      ...build(DAILY,daily,day,'daily'),
      ...build(WEEKLY,weekly,week,'weekly')
    ],
    personal:daily,
    community:{
      ...community,
      target:10,
      completed:community.members>=10
    }
  };
}

export function claimActivity(uid,questId){
  return db.transaction(()=>{
    if(!activeMember(uid)){
      return {status:403,error:'Akun dibatasi.'};
    }

    const state=activityState(uid);

    const q=state.quests.find(
      x=>x.id===questId
    );

    if(!q){
      return {status:404,error:'Quest tidak ditemukan.'};
    }

    if(q.claimed || !q.completed){
      return {status:409,error:'Quest belum bisa diklaim.'};
    }

    db.prepare(`
      INSERT INTO community_activity_claims
      (user_id,quest_id,period,reward,claimed_at)
      VALUES (?,?,?,?,?)
    `).run(
      uid,q.id,q.period,q.reward,Date.now()
    );

    const updated=db.prepare(`
      UPDATE users SET psc=psc+?
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).run(q.reward,uid);

    if(updated.changes!==1){
      throw new Error('Reward update failed');
    }

    db.prepare(`
      INSERT INTO transactions
      (user_id,type,amount,note,created_at)
      VALUES (?,?,?,?,?)
    `).run(
      uid,'community_quest',
      q.reward,q.name,Date.now()
    );

    return {
      status:200,
      ok:true,
      reward:q.reward,
      ...activityState(uid)
    };
  }).immediate();
}
