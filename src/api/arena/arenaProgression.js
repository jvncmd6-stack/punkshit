import express from 'express';
import { db } from '../../database/db.js';
import {
  getAuthUser,
  getOrCreateArcadeProfile
} from './arenaData.js';

export const arenaProgressionRouter=express.Router();

db.exec(`
  CREATE TABLE IF NOT EXISTS arena_achievements (
    user_id TEXT NOT NULL,
    achievement_id TEXT NOT NULL,
    unlocked_at INTEGER NOT NULL,
    PRIMARY KEY(user_id,achievement_id)
  );

  CREATE INDEX IF NOT EXISTS arena_score_history
  ON arcade_scores(user_id,created_at);
`);

const GAMES=[
  'react','trivia','whack','memory',
  'runner','beat','paddle'
];

const ACHIEVEMENTS=[
  {id:'first_step',name:'First Step',icon:'🎮',
    stat:'played',target:1},
  {id:'arcade_regular',name:'Arcade Regular',icon:'🕹️',
    stat:'played',target:25},
  {id:'no_sleep',name:'No Sleep Club',icon:'🌙',
    stat:'played',target:100},
  {id:'collector',name:'Collector',icon:'📦',
    stat:'collected',target:10},
  {id:'fish_master',name:'Master Angler',icon:'🎣',
    stat:'fishSpecies',target:10},
  {id:'claw_master',name:'Claw Master',icon:'🧸',
    stat:'clawSpecies',target:8},
  {id:'rare_hunter',name:'Rare Hunter',icon:'💎',
    stat:'rareItems',target:5},
  {id:'mythic_hunter',name:'Mythic Hunter',icon:'👑',
    stat:'mythicItems',target:1},
  {id:'arcade_veteran',name:'Arcade Veteran',icon:'🏆',
    stat:'level',target:10},
  {id:'living_legend',name:'Living Legend',icon:'⚡',
    stat:'level',target:20}
];

function auth(req,res){
  const user=getAuthUser(req,res);
  if(!user){
    res.status(401).json({error:'Unauthorized'});
    return null;
  }
  res.set('Cache-Control','private, no-store');
  return user;
}

function periodStart(period){
  if(period==='all') return 0;
  const shifted=new Date(Date.now()+7*3600000);
  shifted.setUTCHours(0,0,0,0);
  if(period==='weekly'){
    const offset=(shifted.getUTCDay()+6)%7;
    shifted.setUTCDate(shifted.getUTCDate()-offset);
  }
  return shifted.getTime()-7*3600000;
}

arenaProgressionRouter.get('/arena/leaderboard',(req,res)=>{
  const user=auth(req,res);
  if(!user)return;

  const game=String(req.query.game||'trivia');
  const period=String(req.query.period||'daily');

  if(!GAMES.includes(game) ||
     !['daily','weekly','all'].includes(period)){
    return res.status(400).json({error:'Filter tidak valid.'});
  }

  const agg=game==='react'?'MIN':'MAX';
  const order=game==='react'?'ASC':'DESC';

  const rows=db.prepare(`
    SELECT u.name,
      ${agg}(s.score) AS score,
      COUNT(*) AS plays,
      CASE WHEN s.user_id=? THEN 1 ELSE 0 END AS isMe
    FROM arcade_scores s
    JOIN users u ON u.id=s.user_id
    WHERE s.game=? AND s.created_at>=?
      AND s.score>=?
    GROUP BY s.user_id
    ORDER BY score ${order},s.user_id ASC
    LIMIT 30
  `).all(
    user.id,game,periodStart(period),
    game==='react'?110:0
  );

  res.json({
    game,period,
    rows:rows.map((row,i)=>({...row,rank:i+1}))
  });
});

arenaProgressionRouter.get('/arena/history',(req,res)=>{
  const user=auth(req,res);
  if(!user)return;

  const items=db.prepare(`
    SELECT game,mode,score,created_at AS createdAt
    FROM arcade_scores WHERE user_id=?
    ORDER BY created_at DESC,id DESC LIMIT 50
  `).all(user.id);

  res.json({items});
});

arenaProgressionRouter.get('/arena/achievements',(req,res)=>{
  const user=auth(req,res);
  if(!user)return;

  const profile=getOrCreateArcadeProfile(user.id);

  const count=(sql)=>db.prepare(sql).get(user.id).n;

  const stats={
    played:count(
      "SELECT COUNT(*) AS n FROM arcade_scores WHERE user_id=?"
    ),
    collected:count(
      "SELECT COUNT(*) AS n FROM arcade_collections WHERE user_id=?"
    ),
    fishSpecies:count(
      "SELECT COUNT(DISTINCT item_key) AS n FROM arcade_collections WHERE user_id=? AND category='fish'"
    ),
    clawSpecies:count(
      "SELECT COUNT(DISTINCT item_key) AS n FROM arcade_collections WHERE user_id=? AND category='claw'"
    ),
    rareItems:count(
      "SELECT COUNT(*) AS n FROM arcade_collections WHERE user_id=? AND rarity IN ('Rare','Epic','Legendary','Mythic')"
    ),
    mythicItems:count(
      "SELECT COUNT(*) AS n FROM arcade_collections WHERE user_id=? AND rarity='Mythic'"
    ),
    level:profile.level
  };

  db.transaction(()=>{
    const insert=db.prepare(`
      INSERT OR IGNORE INTO arena_achievements
      (user_id,achievement_id,unlocked_at)
      VALUES (?,?,?)
    `);

    for(const a of ACHIEVEMENTS){
      if(stats[a.stat]>=a.target){
        insert.run(user.id,a.id,Date.now());
      }
    }
  })();

  const records=db.prepare(`
    SELECT achievement_id,unlocked_at
    FROM arena_achievements WHERE user_id=?
  `).all(user.id);

  const unlocked=new Map(records.map(x=>[
    x.achievement_id,x.unlocked_at
  ]));

  const items=ACHIEVEMENTS.map(a=>({
    ...a,
    progress:Math.min(a.target,stats[a.stat]||0),
    unlocked:unlocked.has(a.id),
    unlockedAt:unlocked.get(a.id)||null
  }));

  res.json({
    stats,items,
    total:items.length,
    unlocked:items.filter(a=>a.unlocked).length
  });
});
