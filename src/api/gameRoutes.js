import { arenaChallengeRouter } from './arena/arenaChallenges.js';
import { arenaProgressionRouter } from './arena/arenaProgression.js';
import { arenaSessionRouter } from './arena/arenaSessions.js';
import express from 'express';
import crypto from 'crypto';
import { db } from '../database/db.js';
import { todayWib, formatUser, broadcastToTelegram, escHtml } from '../services/syncEngine.js';
import {
  DAILY_PSC_CAP,
  FISH_POOLS,
  ALL_FISH_COUNT,
  CLAW_BOX_POOLS,
  TRIVIA_BANK,
  PASS_MILESTONES,
  DAILY_QUESTS_DEF,
  getAuthUser,
  weightedPick,
  getOrCreateArcadeProfile,
  clampDailyPsc,
  updateArcadeProgress,
  getLeaderboards
} from './arena/arenaData.js';

export const gameRouter = express.Router();

// ==========================================
// 1. STATE & LEADERBOARD ARENA GABUT 2.0
// ==========================================
gameRouter.get('/arena/state', (req, res) => {
  const user = getAuthUser(req, res);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const today = todayWib();
  const profile = getOrCreateArcadeProfile(user.id);

  const fourHoursMs = 4 * 3600 * 1000;
  let fishUsed = user.fish_date === today ? (user.fish_today || 0) : 0;
  if (fishUsed >= 6 && profile.lastFishBatchAt && (Date.now() - profile.lastFishBatchAt) >= fourHoursMs) {
    db.prepare('UPDATE users SET fish_today = 0 WHERE id = ?').run(user.id);
    fishUsed = 0;
  }

  const collections = db.prepare(`
    SELECT id, category, item_key, name, rarity, weight, sell_price, is_sold, created_at
    FROM arcade_collections
    WHERE user_id = ?
    ORDER BY id DESC
    LIMIT 100
  `).all(user.id);

  const quests = DAILY_QUESTS_DEF.map(q => {
    const progress = Math.min(q.target, profile.dailyStats[q.statKey] || 0);
    return {
      ...q,
      progress,
      done: progress >= q.target,
      claimed: profile.claimedQuests.includes(q.id)
    };
  });

  res.json({
    profile,
    passMilestones: PASS_MILESTONES,
    quests,
    fishQuota: {
      used: fishUsed,
      max: 6,
      left: Math.max(0, 6 - fishUsed),
      cooldownEndsAt: fishUsed >= 6 ? (profile.lastFishBatchAt + fourHoursMs) : 0
    },
    scratchedToday: user.scratched_date === today,
    dailyPscEarned: Number(profile.dailyStats.pscEarnedToday || 0),
    dailyPscCap: DAILY_PSC_CAP,
    collections,
    fishdexTotal: ALL_FISH_COUNT,
    leaderboards: getLeaderboards()
  });
});

// ==========================================
// 2. MULAI SESI GAME
// ==========================================

gameRouter.use(arenaSessionRouter);

gameRouter.post('/arena/fish/sell', (req, res) => {
  const user = getAuthUser(req, res);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { collectionId } = req.body || {};
  const item = db.prepare(`
    SELECT * FROM arcade_collections
    WHERE id = ? AND user_id = ? AND is_sold = 0
  `).get(Number(collectionId), user.id);

  if (!item) return res.status(404).json({ error: 'Item tidak ditemukan atau sudah dijual.' });
  if (!item.sell_price || item.sell_price <= 0) {
    return res.status(400).json({ error: 'Item koleksi spesial ini tidak bisa dijual.' });
  }

  const capped = clampDailyPsc(user.id, item.sell_price);
  if (capped.awarded <= 0) {
    return res.status(400).json({ error: `Limit harian ${DAILY_PSC_CAP} PSC sudah penuh! Simpan itemnya di tas & jual besok.` });
  }

  if(capped.awarded<item.sell_price){
    return res.status(400).json({
      error:'Sisa kuota PSC tidak cukup. Simpan item dan jual besok.'
    });
  }

  const payout = capped.awarded;
  const sellTx = db.transaction(() => {
    if (clampDailyPsc(user.id,payout).awarded !== payout) throw Error('Kuota PSC berubah.');
    const sold=db.prepare(`
      UPDATE arcade_collections SET is_sold=1
      WHERE id=? AND user_id=? AND is_sold=0
    `).run(item.id,user.id);

    if(sold.changes!==1){
      throw new Error('Item sudah dijual.');
    }
    db.prepare('UPDATE users SET psc = psc + ? WHERE id = ?').run(payout, user.id);
    return updateArcadeProgress(user.id,{
      statsInc:{pscEarnedToday:payout}
    });
  });

  let updatedProfile;
  try { updatedProfile=sellTx.immediate(); }
  catch { return res.status(409).json({error:'Cek kembali koleksi dan kuota PSC.'}); }

  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  res.json({
    ok: true,
    message: capped.capped
      ? `Berhasil jual ${item.name} sebesar +${payout} PSC (menyesuaikan sisa kuota harian ${DAILY_PSC_CAP} PSC)!`
      : `Berhasil jual ${item.name} seharga +${payout} PSC!`,
    dailyPscEarned: Number(updatedProfile.dailyStats.pscEarnedToday || 0),
    dailyPscCap: DAILY_PSC_CAP,
    user: formatUser(freshUser)
  });
});

// ==========================================
// 5. ARCADE PASS & DAILY QUEST CLAIM
// ==========================================
gameRouter.post('/arena/pass/claim', (req, res) => {
  const user = getAuthUser(req, res);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const targetLevel = Number(req.body?.level);
  const milestone = PASS_MILESTONES.find(m => m.level === targetLevel);
  if (!milestone) return res.status(400).json({ error: 'Milestone level tidak valid.' });

  const profile = getOrCreateArcadeProfile(user.id);
  if (profile.level < targetLevel) {
    return res.status(400).json({ error: `Level Arcade kamu belum mencapai Level ${targetLevel}.` });
  }
  if (profile.claimedPass.includes(targetLevel)) {
    return res.status(400).json({ error: 'Hadiah level ini sudah pernah diklaim.' });
  }

  if(milestone.type==='psc' &&
     clampDailyPsc(user.id,milestone.amount).awarded<milestone.amount){
    return res.status(400).json({
      error:'Kuota PSC tidak cukup. Klaim milestone besok.'
    });
  }

  const nextClaimed = [...profile.claimedPass, targetLevel];
  const passTx = db.transaction(() => {
    db.prepare('UPDATE arcade_profiles SET claimed_pass = ? WHERE user_id = ?')
      .run(JSON.stringify(nextClaimed), user.id);

    if (milestone.type === 'psc') {
      db.prepare('UPDATE users SET psc = psc + ? WHERE id = ?').run(milestone.amount, user.id);
      updateArcadeProgress(user.id,{
        statsInc:{pscEarnedToday:milestone.amount}
      });
    } else if (milestone.type === 'collectible') {
      db.prepare(`
        INSERT INTO arcade_collections (user_id, category, item_key, name, rarity, weight, sell_price, is_sold, created_at)
        VALUES (?, 'pass', ?, ?, ?, 0, 0, 0, ?)
      `).run(user.id, milestone.key, milestone.name, milestone.rarity, Date.now());
    }
  });
  passTx();

  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  res.json({
    ok: true,
    message: `Hadiah Arcade Pass Lv.${targetLevel} (${milestone.label}) berhasil diklaim!`,
    profile: getOrCreateArcadeProfile(user.id),
    user: formatUser(freshUser)
  });
});

gameRouter.post('/arena/quest/claim', (req, res) => {
  const user = getAuthUser(req, res);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { questId } = req.body || {};
  const quest = DAILY_QUESTS_DEF.find(q => q.id === questId);
  if (!quest) return res.status(400).json({ error: 'Quest tidak ditemukan.' });

  const profile = getOrCreateArcadeProfile(user.id);
  const progress = profile.dailyStats[quest.statKey] || 0;
  if (progress < quest.target) {
    return res.status(400).json({ error: 'Syarat quest belum selesai.' });
  }
  if (profile.claimedQuests.includes(quest.id)) {
    return res.status(400).json({ error: 'Quest ini sudah diklaim hari ini.' });
  }

  if(clampDailyPsc(user.id,quest.psc).awarded<quest.psc){
    return res.status(400).json({
      error:'Kuota PSC harian tidak cukup.'
    });
  }

  const nextClaimed = [...profile.claimedQuests, quest.id];
  const questTx = db.transaction(() => {
    db.prepare('UPDATE arcade_profiles SET claimed_quests = ? WHERE user_id = ?')
      .run(JSON.stringify(nextClaimed), user.id);
    db.prepare('UPDATE users SET psc = psc + ? WHERE id = ?').run(quest.psc, user.id);
    return updateArcadeProgress(user.id,{
      addXp:quest.xp,
      statsInc:{pscEarnedToday:quest.psc}
    });
  });

  const updatedProfile=questTx();
  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);

  res.json({
    ok: true,
    message: `Quest "${quest.title}" selesai! +${quest.psc} PSC & +${quest.xp} Arcade XP.`,
    profile: updatedProfile,
    user: formatUser(freshUser)
  });
});

gameRouter.post('/game/play', (req, res) => {
  const user = getAuthUser(req, res);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  res.status(400).json({ error: 'Silakan refresh Mini App untuk menggunakan Arena Gabut 2.0!' });
});

gameRouter.post('/game/score', (req, res) => {
  const user = getAuthUser(req, res);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  res.status(400).json({ error: 'Silakan refresh Mini App untuk menggunakan Arena Gabut 2.0!' });
});

gameRouter.use(arenaProgressionRouter);

gameRouter.use(arenaChallengeRouter);
export default gameRouter;
