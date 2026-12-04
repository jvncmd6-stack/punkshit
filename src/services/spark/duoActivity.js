import {db} from '../../database/db.js';
import {
  activityDay,
  activityWeek
} from '../activity/activityEngine.js';

const EVOLUTION=[
  {min:0,name:'Little Ember',icon:'🕯️'},
  {min:3,name:'Tiny Flame',icon:'🔥'},
  {min:7,name:'Wild Spark',icon:'⚡'},
  {min:14,name:'Soul Flame',icon:'💫'},
  {min:30,name:'Eternal Flame',icon:'☄️'},
  {min:60,name:'Legendary Spark',icon:'🌟'},
  {min:100,name:'Immortal Bond',icon:'👑'}
];

function interactions(a,b,start,end){
  return db.prepare(`
    SELECT day,user_id,peer_id
    FROM community_activity_events
    WHERE kind='social'
      AND day BETWEEN ? AND ?
      AND (
        (user_id=? AND peer_id=?)
        OR
        (user_id=? AND peer_id=?)
      )
  `).all(start,end,a,b,b,a);
}

function summarize(rows,a,b){
  const days=new Map();

  for(const row of rows){
    if(!days.has(row.day)){
      days.set(row.day,new Set());
    }

    days.get(row.day).add(String(row.user_id));
  }

  const mutual=[...days.values()].filter(
    ids=>ids.has(a) && ids.has(b)
  ).length;

  return {
    mine:rows.filter(r=>String(r.user_id)===a).length,
    partner:rows.filter(r=>String(r.user_id)===b).length,
    mutualDays:mutual,
    activeDays:days.size
  };
}

export function duoActivity(actorId,partnerId,streak=0){
  const a=String(actorId);
  const b=String(partnerId);

  if(!a || !b || a===b){
    throw new Error('Invalid duo.');
  }

  const day=activityDay();
  const week=activityWeek();

  const daily=summarize(
    interactions(a,b,day,day),a,b
  );

  const weekly=summarize(
    interactions(a,b,week,day),a,b
  );

  const evolution=[...EVOLUTION].reverse().find(
    e=>streak>=e.min
  )||EVOLUTION[0];

  const next=EVOLUTION.find(e=>e.min>streak)||null;

  const quests=[
    {
      id:'duo_reply',
      name:'Say Something',
      desc:'Reply pesan partner di grup utama.',
      progress:Math.min(daily.mine,1),
      target:1
    },
    {
      id:'duo_mutual',
      name:'Two-Way Connection',
      desc:'Kedua partner saling reply hari ini.',
      progress:Math.min(daily.mutualDays,1),
      target:1
    },
    {
      id:'duo_weekly',
      name:'Better Together',
      desc:'Saling reply pada 3 hari berbeda minggu ini.',
      progress:Math.min(weekly.mutualDays,3),
      target:3
    }
  ].map(q=>({
    ...q,
    completed:q.progress>=q.target
  }));

  return {
    day,week,
    evolution,next,
    daily,weekly,quests,
    milestones:EVOLUTION.slice(1).map(e=>({
      ...e,reached:streak>=e.min
    }))
  };
}
