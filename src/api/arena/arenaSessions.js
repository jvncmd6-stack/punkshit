import {award41} from '../../services/winter41.js';
import express from 'express';
import crypto from 'crypto';
import { db } from '../../database/db.js';
import { todayWib, formatUser, broadcastToTelegram, escHtml } from '../../services/syncEngine.js';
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
} from './arenaData.js';
export const arenaSessionRouter=express.Router();
arenaSessionRouter.post('/arena/session/start', (req, res) => {
  const user = getAuthUser(req, res);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  // ARENA_SECURITY_273
  const { game, mode = 'standard' } = req.body || {};
  if (!(game==='memory' && mode==='easy') &&
      !(game==='fish' && ['pinggir','tengah','palung'].includes(mode))) {
    return res.status(400).json({error:'Game tidak valid.'});
  }
  if(Number(user.is_frozen)===1){
    return res.status(403).json({error:'Akun dibatasi.'});
  }
  const today = todayWib();
  const now = Date.now();
  const sessionId = crypto.randomUUID();
  const profile = getOrCreateArcadeProfile(user.id);
  db.prepare('DELETE FROM arcade_sessions WHERE user_id = ? AND expires_at < ?').run(user.id, now);
  const recent=db.prepare(`
    SELECT COUNT(*) AS c FROM arcade_sessions
    WHERE user_id=? AND created_at>=?
  `).get(user.id,now-60000).c;
  if(recent>=8){
    return res.status(429).json({error:'Tunggu sebentar cuy.'});
  }
  db.prepare(`
    UPDATE arcade_sessions SET status='cancelled'
    WHERE user_id=? AND status='active'
  `).run(user.id);
  if (game === 'fish') {
    const fourHoursMs = 4 * 3600 * 1000;
    let fishUsed = user.fish_date === today ? (user.fish_today || 0) : 0;
    if (fishUsed >= 6) {
      if (profile.lastFishBatchAt && (now - profile.lastFishBatchAt) >= fourHoursMs) {
        db.prepare('UPDATE users SET fish_today = 0 WHERE id = ?').run(user.id);
        fishUsed = 0;
      } else {
        const minsLeft = Math.ceil((fourHoursMs - (now - profile.lastFishBatchAt)) / 60000);
        return res.status(400).json({ error: `Kail lagi istirahat cuy! Tunggu ${Math.max(1, minsLeft)} menit lagi.` });
      }
    }
    const spotKey = FISH_POOLS[mode] ? mode : 'pinggir';
    const pickedFish = weightedPick(FISH_POOLS[spotKey]);
    const weight = Number((pickedFish.minW + Math.random() * (pickedFish.maxW - pickedFish.minW)).toFixed(2));
    const biteDelayMs = 1400 + Math.floor(Math.random() * 2200);
    db.prepare(`
      INSERT INTO arcade_sessions (id, user_id, game, mode, payload, status, created_at, expires_at)
      VALUES (?, ?, 'fish', ?, ?, 'active', ?, ?)
    `).run(
      sessionId,
      user.id,
      spotKey,
      JSON.stringify({ fish: pickedFish, weight, spot: spotKey }),
      now,
      now + 3 * 60 * 1000
    );
    return res.json({
      sessionId,
      biteDelayMs,
      tensionDifficulty: pickedFish.tension,
      rarityHint: pickedFish.rarity === 'Mythic' || pickedFish.rarity === 'Legendary'
        ? 'Tarikan monster kedalaman!'
        : pickedFish.rarity === 'Epic'
          ? 'Tarikan berat banget!'
          : 'Pelampung mulai bergerak...'
    });
  }
  if (game === 'scratch') {
    if (user.scratched_date === today) {
      return res.status(400).json({ error: 'Kartu Gosok Nasib hari ini sudah dipakai. Balik lagi besok!' });
    }
    const roll = Math.random();
    let prize = { type: 'psc', psc: 6, xp: 20, label: '+6 PSC' };
    if (roll < 0.06) prize = { type: 'psc', psc: 40, xp: 65, label: 'JACKPOT +40 PSC!' };
    else if (roll < 0.24) prize = { type: 'psc', psc: 18, xp: 35, label: '+18 PSC' };
    else if (roll < 0.58) prize = { type: 'psc', psc: 10, xp: 25, label: '+10 PSC' };
    db.prepare(`
      INSERT INTO arcade_sessions (id, user_id, game, mode, payload, status, created_at, expires_at)
      VALUES (?, ?, 'scratch', 'daily', ?, 'active', ?, ?)
    `).run(sessionId, user.id, JSON.stringify({ prize }), now, now + 5 * 60 * 1000);
    return res.json({
      sessionId,
      prizePreview: 'HADIAH MISTERI'
    });
  }
  if (game === 'claw') {
    const boxKey = CLAW_BOX_POOLS[mode] ? mode : 'rongsok';
    const pickedItem = weightedPick(CLAW_BOX_POOLS[boxKey]);
    db.prepare(`
      INSERT INTO arcade_sessions (id, user_id, game, mode, payload, status, created_at, expires_at)
      VALUES (?, ?, 'claw', ?, ?, 'active', ?, ?)
    `).run(
      sessionId,
      user.id,
      boxKey,
      JSON.stringify({ item: pickedItem, grabSuccessRate: pickedItem.rate, box: boxKey }),
      now,
      now + 3 * 60 * 1000
    );
    return res.json({
      sessionId,
      targetHint: pickedItem.name,
      rarity: pickedItem.rarity
    });
  }
  if (game === 'react') {
    const tierKey = ['classic', 'bo5', 'nightmare'].includes(mode) ? mode : 'classic';
    db.prepare(`
      INSERT INTO arcade_sessions (id, user_id, game, mode, payload, status, created_at, expires_at)
      VALUES (?, ?, 'react', ?, '{}', 'active', ?, ?)
    `).run(sessionId, user.id, tierKey, now, now + 3 * 60 * 1000);
    return res.json({ sessionId, mode: tierKey });
  }
  if (game === 'trivia') {
    const tierKey = TRIVIA_BANK[mode] ? mode : 'medium';
    const count = tierKey === 'hard' ? 6 : 5;
    const shuffled = [...TRIVIA_BANK[tierKey]].sort(() => Math.random() - 0.5).slice(0, count);
    const answers = shuffled.map(q => q.ans);
    const clientQuestions = shuffled.map((q, idx) => ({
      index: idx,
      cat: q.cat,
      q: q.q,
      opts: q.opts
    }));
    db.prepare(`
      INSERT INTO arcade_sessions (id, user_id, game, mode, payload, status, created_at, expires_at)
      VALUES (?, ?, 'trivia', ?, ?, 'active', ?, ?)
    `).run(sessionId, user.id, tierKey, JSON.stringify({ answers, tier: tierKey }), now, now + 5 * 60 * 1000);
    return res.json({
      sessionId,
      questions: clientQuestions
    });
  }
  const expansionGames = ['whack', 'memory', 'runner', 'beat', 'paddle'];
  if (expansionGames.includes(game)) {
    db.prepare(`
      INSERT INTO arcade_sessions (id, user_id, game, mode, payload, status, created_at, expires_at)
      VALUES (?, ?, ?, ?, '{}', 'active', ?, ?)
    `).run(sessionId, user.id, game, mode, now, now + 10 * 60 * 1000);
    return res.json({ sessionId, game, mode });
  }
  return res.status(400).json({ error: 'Jenis game tidak dikenali.' });
});
// ==========================================
// 3. SELESAIKAN SESI GAME
// ==========================================
arenaSessionRouter.post('/arena/session/finish', async (req, res) => {
  const user = getAuthUser(req, res);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  const { sessionId, result = {} } = req.body || {};
  if (!sessionId) return res.status(400).json({ error: 'Session ID wajib disertakan.' });
  const session = db.prepare('SELECT * FROM arcade_sessions WHERE id = ? AND user_id = ?').get(sessionId, user.id);
  if (!session) return res.status(404).json({ error: 'Sesi permainan tidak ditemukan.' });
  if (session.status !== 'active') return res.status(400).json({ error: 'Sesi ini sudah selesai atau sudah diklaim.' });
  const now = Date.now();
  if (now > session.expires_at) {
    db.prepare("UPDATE arcade_sessions SET status = 'expired' WHERE id = ?").run(sessionId);
    return res.status(400).json({ error: 'Sesi permainan sudah kedaluwarsa.' });
  }
  const elapsedMs = now - session.created_at;
  if(Number(user.is_frozen)===1){
    return res.status(403).json({error:'Akun dibatasi.'});
  }
  if(!result || typeof result!=='object' || Array.isArray(result)){
    return res.status(400).json({error:'Result tidak valid.'});
  }
  const minimum={fish:1400,scratch:500,claw:300,
    react:500,trivia:1000,whack:1000,memory:1000};
  if(elapsedMs<(minimum[session.game]||3000)){
    return res.status(400).json({error:'Durasi terlalu singkat.'});
  }
  const payload = JSON.parse(session.payload || '{}');
  const today = todayWib();
  let pscEarned = 0;
  let xpEarned = 0;
  let resultText = '';
  let statsInc = { gamesPlayed: 1 };
  let newBest = null;
  let announceGroup = '';
  const runTx = db.transaction(() => {
    if (session.game==='memory' && session.mode==='easy') {
      if (!Number.isSafeInteger(result.moves) || result.moves<6 ||
          result.score!==Math.max(60,270-result.moves*9)) throw Error('Skor dan langkah tidak cocok.');
    } else if (session.game!=='fish' || !['pinggir','tengah','palung'].includes(session.mode)) {
      throw Error('Sesi lama. Buka Arena lagi.');
    }
    const claimed=db.prepare(`
      UPDATE arcade_sessions SET status='finished'
      WHERE id=? AND user_id=? AND status='active'
    `).run(sessionId,user.id);
    if(claimed.changes!==1){
      throw new Error('Sesi sudah diproses.');
    }
    if (session.game === 'fish') {
      const fresh = db.prepare('SELECT fish_today,fish_date FROM users WHERE id=?').get(user.id);
      const curFishToday = fresh.fish_date === today ? (fresh.fish_today || 0) : 0;
      if(curFishToday>=6){
        throw new Error('Kuota memancing sudah habis.');
      }
      if(typeof result.caught!=='boolean'){
        throw new Error('Hasil memancing tidak valid.');
      }
      const nextFishToday = curFishToday + 1;
      db.prepare(`
        UPDATE users
        SET fish_date = ?, fish_today = ?, fish_count = fish_count + 1
        WHERE id = ?
      `).run(today, nextFishToday, user.id);
      if (nextFishToday >= 6) {
        db.prepare('UPDATE arcade_profiles SET last_fish_batch_at = ? WHERE user_id = ?').run(now, user.id);
      }
      if (!result.caught) {
        xpEarned = 6;
        resultText = 'Yah, ikannya lepas! Tarikan kurang pas. (+6 Arcade XP)';
        return;
      }
      const { fish, weight } = payload;
      xpEarned = fish.xp;
      statsInc.itemsGot = 1;
      db.prepare(`
        INSERT INTO arcade_collections (user_id, category, item_key, name, rarity, weight, sell_price, is_sold, created_at)
        VALUES (?, 'fish', ?, ?, ?, ?, ?, 0, ?)
      `).run(user.id, fish.key, fish.name, fish.rarity, weight, fish.price, now);
      resultText = `🎣 Dapat ${fish.name} [${fish.rarity}] seberat ${weight} kg! Nilai jual: ${fish.price} PSC (+${xpEarned} XP)`;
      if (fish.rarity === 'Legendary' || fish.rarity === 'Mythic') {
        announceGroup =
          `🎣 <b>TANGKAPAN ${fish.rarity.toUpperCase()}!</b>\n` +
          `<b>${escHtml(user.name)}</b> baru aja narik <b>${escHtml(fish.name)} (${weight} kg)</b> di Mancing Galatama!`;
      }
    }
    else if (session.game === 'scratch') {
      if (user.scratched_date === today) {
        throw new Error('Kartu hari ini sudah diklaim.');
      }
      const { prize } = payload;
      const capped = clampDailyPsc(user.id, prize.psc || 0);
      pscEarned = capped.awarded;
      xpEarned = prize.xp || 20;
      if (pscEarned > 0) statsInc.pscEarnedToday = pscEarned;
      db.prepare('UPDATE users SET scratched_date = ?, psc = psc + ? WHERE id = ?').run(today, pscEarned, user.id);
      resultText = `🎟️ Kartu terbuka: +${pscEarned} PSC (+${xpEarned} Arcade XP)` + (capped.capped ? ' [Limit harian tercapai]' : '');
    }
    else if (session.game === 'claw') {
      const targetCenter = Number(result.targetPos ?? 50);
      const accuracy = Math.max(0, 1 - (Math.abs(Number(result.dropPos ?? 50) - targetCenter) / 45));
      const success = accuracy >= 0.45 && Math.random() <= (payload.grabSuccessRate || 0.7);
      if (!success) {
        xpEarned = 8;
        resultText = '🕹️ Capit meleset! Barang jatuh lagi ke dalam kotak. (+8 XP)';
        return;
      }
      const { item } = payload;
      const capped = clampDailyPsc(user.id, item.price);
      const effectiveSellPrice = capped.awarded;
      xpEarned = item.xp;
      statsInc.itemsGot = 1;
      db.prepare(`
        INSERT INTO arcade_collections (user_id, category, item_key, name, rarity, weight, sell_price, is_sold, created_at)
        VALUES (?, 'claw', ?, ?, ?, 0, ?, 0, ?)
      `).run(user.id, item.key, item.name, item.rarity, effectiveSellPrice, now);
      resultText = effectiveSellPrice > 0
        ? `🕹️ Mantap! Berhasil nyapit ${item.name} [${item.rarity}]! Nilai jual: ${effectiveSellPrice} PSC (+${xpEarned} XP)`
        : `🕹️ Dapat koleksi ${item.name} [${item.rarity}]! (+${xpEarned} XP · Kuota ${DAILY_PSC_CAP} PSC/hari sudah penuh)`;
    }
    else if (session.game === 'react') {
      const rounds=result.rounds;
      if(!Array.isArray(rounds) || rounds.length<1 ||
         rounds.length>10 || rounds.some(x=>
           typeof x!=='number' || !Number.isFinite(x) ||
           x<110 || x>5000)){
        throw new Error('Data refleks tidak valid.');
      }
      const total=rounds.reduce((x,y)=>x+y,0);
      if(total>elapsedMs){
        throw new Error('Durasi refleks tidak valid.');
      }
      const avgMs=Math.round(total/rounds.length);
      if (avgMs < 110 || avgMs > 5000) {
        throw new Error('Skor refleks tidak valid atau terdeteksi anomali.');
      }
      const tier = session.mode || 'classic';
      db.prepare(`
        INSERT INTO arcade_scores (user_id, user_name, game, mode, score, created_at)
        VALUES (?, ?, 'react', ?, ?, ?)
      `).run(user.id, user.name, tier, avgMs, now);
      newBest = { game: 'react', score: avgMs };
      const mult = tier === 'nightmare' ? 2.2 : tier === 'bo5' ? 1.5 : 1;
      xpEarned = Math.round((avgMs <= 260 ? 32 : avgMs <= 340 ? 22 : 14) * mult);
      const rawPsc = avgMs <= 250 ? Math.round(6 * mult) : avgMs <= 320 ? Math.round(3 * mult) : 1;
      const capped = clampDailyPsc(user.id, rawPsc);
      pscEarned = capped.awarded;
      if (pscEarned > 0) {
        statsInc.pscEarnedToday = pscEarned;
        db.prepare('UPDATE users SET psc = psc + ? WHERE id = ?').run(pscEarned, user.id);
      }
      resultText = `⚡ Rata-rata refleks (${tier.toUpperCase()}): ${avgMs} ms! (+${xpEarned} XP${pscEarned ? `, +${pscEarned} PSC` : ''})`;
    }
    else if (session.game === 'trivia') {
      const userAnswers = Array.isArray(result.answers) ? result.answers : [];
      const correctAnswers = payload.answers || [];
      const tier = payload.tier || session.mode || 'medium';
      let correctCount = 0;
      let maxCombo = 0;
      let curCombo = 0;
      for (let i = 0; i < correctAnswers.length; i++) {
        if (Number.isInteger(userAnswers[i]) && userAnswers[i] === correctAnswers[i]) {
          correctCount++;
          curCombo++;
          if (curCombo > maxCombo) maxCombo = curCombo;
        } else {
          curCombo = 0;
        }
      }
      statsInc.triviaCorrect = correctCount;
      const tierMult = tier === 'hard' ? 2.0 : tier === 'medium' ? 1.4 : 1.0;
      xpEarned = Math.round((correctCount * 12 + maxCombo * 5) * tierMult);
      const rawPsc = correctCount >= 4 ? Math.round(8 * tierMult) : correctCount >= 2 ? Math.round(4 * tierMult) : 0;
      const capped = clampDailyPsc(user.id, rawPsc);
      pscEarned = capped.awarded;
      if (pscEarned > 0) {
        statsInc.pscEarnedToday = pscEarned;
        db.prepare('UPDATE users SET psc = psc + ? WHERE id = ?').run(pscEarned, user.id);
      }
      const finalScore = Math.round((correctCount * 100 + maxCombo * 20) * tierMult);
      db.prepare(`
        INSERT INTO arcade_scores (user_id, user_name, game, mode, score, created_at)
        VALUES (?, ?, 'trivia', ?, ?, ?)
      `).run(user.id, user.name, tier, finalScore, now);
      newBest = { game: 'trivia', score: finalScore };
      resultText = `🧠 Benar ${correctCount}/${correctAnswers.length} soal [${tier.toUpperCase()}] (Combo ${maxCombo}x)! (+${xpEarned} XP${pscEarned ? `, +${pscEarned} PSC` : ''})`;
    }
    else {
      if (elapsedMs < 3000) {
        throw new Error('Durasi permainan terlalu singkat.');
      }
      const tier = session.mode || 'medium';
      const tierMult = tier === 'hard' ? 1.8 : tier === 'medium' ? 1.3 : 1.0;
      if(typeof result.score!=='number' ||
         !Number.isFinite(result.score) ||
         result.score<0 || result.score>99999){
        throw new Error('Skor tidak valid.');
      }
      const cleanScore=Math.round(result.score);
      db.prepare(`
        INSERT INTO arcade_scores (user_id, user_name, game, mode, score, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(user.id, user.name, session.game, tier, cleanScore, now);
      newBest = { game: session.game, score: cleanScore };
      xpEarned = Math.min(70, Math.max(12, Math.round((cleanScore / 18) * tierMult)));
      const rawPsc = cleanScore >= 220 ? Math.round(8 * tierMult) : cleanScore >= 100 ? Math.round(4 * tierMult) : 1;
      const capped = clampDailyPsc(user.id, rawPsc);
      pscEarned = capped.awarded;
      if (pscEarned > 0) {
        statsInc.pscEarnedToday = pscEarned;
        db.prepare('UPDATE users SET psc = psc + ? WHERE id = ?').run(pscEarned, user.id);
      }
      resultText = `🎮 Skor [${tier.toUpperCase()}]: ${cleanScore}! (+${xpEarned} XP${pscEarned ? `, +${pscEarned} PSC` : ''})`;
    }
  });
  let updatedProfile;
  try {
    db.transaction(()=>{
      runTx();
      if(session.game==='memory'||result.caught)award41(db,user.id,session.game);
      updatedProfile=updateArcadeProgress(user.id,{
        addXp:xpEarned,statsInc,newBest
      });
    }).immediate();
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  if (announceGroup) {
    broadcastToTelegram({
      target: 'group',
      text: announceGroup,
      buttonText: '🎣 IKUT MANCING',
      startParam: 'arena',
      feedText: `${user.name} narik tangkapan langka di Mancing Galatama!`
    }).catch(() => {});
  }
  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  res.json({
    ok: true,
    resultText,
    pscEarned,
    xpEarned,
    dailyPscEarned: Number(updatedProfile.dailyStats.pscEarnedToday || 0),
    dailyPscCap: DAILY_PSC_CAP,
    profile: updatedProfile,
    user: formatUser(freshUser)
  });
});
// ==========================================
// 4. JUAL ITEM KOLEKSI (TERIKAT KUOTA 120 PSC/HARI)
// ==========================================
