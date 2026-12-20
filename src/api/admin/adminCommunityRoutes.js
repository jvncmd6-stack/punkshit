/* Batch 12 */
import { Router } from 'express';
import crypto from 'crypto';
import { InlineKeyboard } from 'grammy';
import { ENV } from '../../config/env.js';
import { db, addFeed } from '../../database/db.js';
import { requireUser } from '../../middlewares/authTma.js';
import { getBot, broadcastToTelegram, buildMiniAppUrl, escHtml } from '../../services/syncEngine.js';
import { isAdminUser, isOwnerUser, logAudit } from './adminHelpers.js';

const editor45=u=>!!u&&(isOwnerUser(u)||u.role==='admin');
export const adminCommunityRouter = Router();

adminCommunityRouter.get('/admin/overview', requireUser, (req, res) => {
  if (!isAdminUser(req.dbUser)) {
    return res.status(403).json({ error: 'Khusus pengurus Ruang Dalang.' });
  }

  let pendingMenfess = [];
  try {
    pendingMenfess = db.prepare("SELECT id,category,text,created_at FROM menfess WHERE status = 'pending' ORDER BY created_at ASC LIMIT 30").all();
  } catch (_) {}

  let pendingCollabs = [];
  try {
    pendingCollabs = db.prepare("SELECT * FROM item_submissions WHERE status = 'pending' ORDER BY created_at ASC LIMIT 20").all();
  } catch (_) {}

  let pscRequests = [];
  try {
    pscRequests = db.prepare("SELECT * FROM psc_requests WHERE status = 'pending' ORDER BY created_at ASC LIMIT 30").all();
  } catch (_) {}

  const users = db.prepare(
    'SELECT id, name, username, role, psc, cred, COALESCE(is_frozen, 0) AS isFrozen, photo_url AS photoUrl FROM users ORDER BY cred DESC LIMIT 100'
  ).all();

  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 20').all();

  if(!editor45(req.dbUser))return res.json({pendingMenfess,users:users.map(({psc,...u})=>u),logs:[],pendingCollabs:[],pscRequests:[]});
  res.json({ pendingMenfess, pendingCollabs, pscRequests, users, logs });
});

adminCommunityRouter.post('/admin/users/freeze', requireUser, (req, res) => {
  if (!isAdminUser(req.dbUser)) return res.status(403).json({ error: 'Akses ditolak.' });

  const rawTarget = String(req.body?.target || '').trim().replace(/^@/, '');
  const mode = String(req.body?.mode || '');

  if (!['freeze', 'unfreeze'].includes(mode)) {
    return res.status(400).json({
      error: 'Aksi moderasi tidak valid.'
    });
  }
  const reason = String(req.body?.reason || 'Penertiban Markas').trim();
  if (!rawTarget) return res.status(400).json({ error: 'Target warga wajib diisi.' });

  const targetUser = db.prepare('SELECT * FROM users WHERE id = ? OR LOWER(username) = LOWER(?)').get(rawTarget, rawTarget);
  if (!targetUser) return res.status(404).json({ error: 'Warga tidak ditemukan di database.' });
  if (isOwnerUser(targetUser)) return res.status(403).json({ error: 'Akun Owner tidak dapat dibekukan.' });

  const levels = {
    member: 1,
    moderator: 2,
    admin: 3
  };

  const actorLevel = isOwnerUser(req.dbUser)
    ? 4
    : (levels[req.dbUser.role] || 0);

  const targetLevel = levels[targetUser.role] || 4;

  if (actorLevel <= targetLevel) {
    return res.status(403).json({
      error: 'Lu tidak bisa mengatur akun dengan jabatan setara atau lebih tinggi.'
    });
  }

  const flag = mode === 'freeze' ? 1 : 0;
  db.prepare('UPDATE users SET is_frozen = ? WHERE id = ?').run(flag, targetUser.id);
  logAudit(req.dbUser.id, flag ? 'FREEZE WARGA' : 'UNFREEZE WARGA', `${targetUser.name} (${reason})`);

  res.json({ ok: true });
});

adminCommunityRouter.post('/admin/broadcast', requireUser, async (req, res) => {
  if (!editor45(req.dbUser)) return res.status(403).json({ error: 'Akses ditolak.' });

  const target = String(req.body?.target || 'both');
  const text = String(req.body?.text || '').trim();
  if (!['group', 'channel', 'both'].includes(target)) {
    return res.status(400).json({
      error: 'Target pengumuman tidak valid.'
    });
  }

  if (text.length < 3 || text.length > 3000) {
    return res.status(400).json({
      error: 'Pengumuman harus 3–3000 karakter.'
    });
  }

  await broadcastToTelegram({
    target,
    text: `<b>PENGUMUMAN MARKAS</b>\n\n${escHtml(text)}`,
    buttonText: 'BUKA PUNKSHIT.OS',
    startParam: 'markas',
    feedText: text.slice(0, 100)
  });

  logAudit(req.dbUser.id, 'BROADCAST', `Target: ${target} - ${text.slice(0, 40)}`);
  res.json({ ok: true });
});

adminCommunityRouter.post('/admin/events', requireUser, async (req, res) => {
  if (!editor45(req.dbUser)) return res.status(403).json({ error: 'Akses ditolak.' });

  const title = String(req.body?.title || '').trim();
  const dateText = String(req.body?.dateText || '').trim();
  const rewardText = String(req.body?.rewardText || 'PSC & Street Cred').trim();
  if (!title || !dateText) return res.status(400).json({ error: 'Judul dan waktu event wajib diisi.' });

  const id = 'ev_' + crypto.randomBytes(4).toString('hex');
  db.prepare(`
    INSERT INTO events (id, type, title, date_text, description, reward_text, created_at)
    VALUES (?, 'EVENT', ?, ?, '', ?, ?)
  `).run(id, title, dateText, rewardText, Date.now());

  await broadcastToTelegram({
    target: 'both',
    text: `<b>EVENT BARU: ${escHtml(title.toUpperCase())}</b>\nWaktu: <b>${escHtml(dateText)}</b>\nApresiasi: <b>${escHtml(rewardText)}</b>`,
    buttonText: 'IKUT GABUNG (RSVP)',
    startParam: 'event',
    feedText: `Event baru: ${title} (${dateText}).`
  });

  const events = db.prepare('SELECT * FROM events ORDER BY created_at DESC LIMIT 15').all().map((e) => ({
    id: e.id,
    type: e.type,
    title: e.title,
    dateText: e.date_text,
    description: e.description,
    rewardText: e.reward_text,
    rsvpCount: 0,
    joined: false
  }));

  res.json({ ok: true, events });
});

adminCommunityRouter.post('/admin/polls', requireUser, async (req, res) => {
  if (!editor45(req.dbUser)) return res.status(403).json({ error: 'Akses ditolak.' });

  const question = String(req.body?.question || '').trim();
  const options = Array.isArray(req.body?.options)
    ? req.body.options.map(x => String(x).trim())
    : [];

  const uniqueOptions = new Set(
    options.map(x => x.toLowerCase())
  );

  if (!question ||
      question.length > 300 ||
      options.length < 2 ||
      options.length > 10 ||
      options.some(x => !x || x.length > 100) ||
      uniqueOptions.size !== options.length) {
    return res.status(400).json({
      error: 'Isi 2–10 pilihan unik tanpa pilihan kosong.'
    });
  }

  const id = 'pl_' + crypto.randomBytes(4).toString('hex');
  const optsJson = JSON.stringify(options.map((label) => ({ label: String(label), votes: 0 })));

  const hours=Number(req.body?.hours??24);
  if(![6,24,72,168].includes(hours))return res.status(400).json({error:'Durasi tidak valid.'});
  const now=Date.now();
  db.transaction(()=>{
    db.prepare('INSERT INTO polls (id, question, options_json, created_at) VALUES (?, ?, ?, ?)').run(id,question,optsJson,now);
    db.prepare('INSERT INTO poll_end45(id,ends) VALUES(?,?)').run(id,now+hours*3600000);
  })();

  await broadcastToTelegram({
    target: 'group',
    text: `<b>SIDANG WARGA DIBUKA</b>\n\n<b>${escHtml(question)}</b>\n\nMasuk ke Mini App buat kasih suara lo!`,
    buttonText: 'IKUT VOTING SIDANG',
    startParam: 'sidang',
    feedText: `Sidang warga baru: ${question}`
  });

  const polls = db.prepare('SELECT * FROM polls ORDER BY created_at DESC LIMIT 10').all().map((p) => {
    const o = JSON.parse(p.options_json || '[]');
    return { id: p.id, question: p.question, options: o, totalVotes: o.reduce((a, b) => a + (b.votes || 0), 0) };
  });

  res.json({ ok: true, polls });
});

adminCommunityRouter.post('/admin/menfess/review', requireUser, async (req, res) => {
  if (!isAdminUser(req.dbUser)) return res.status(403).json({ error: 'Akses ditolak.' });

  const id = String(req.body?.id || '');
  const decision = String(req.body?.decision || '');

  if (!['approve', 'reject'].includes(decision)) {
    return res.status(400).json({
      error: 'Keputusan tidak valid.'
    });
  }

  const mf = db.prepare(
    "SELECT * FROM menfess WHERE id = ? AND status = 'pending'"
  ).get(id);
  if (!mf) return res.status(404).json({ error: 'Menfess tidak ditemukan.' });

  const status = decision === 'approve' ? 'approved' : 'rejected';
  const reviewed = db.transaction(()=>{
  const result=db.prepare(`
    UPDATE menfess SET status = ?
    WHERE id = ? AND status = 'pending'
  `).run(status, id);

  if(result.changes)db.prepare('INSERT INTO review45(id,at,delivery) VALUES(?,?,?)').run(id,Date.now(),status==='approved'?'sending':'none');
  return result;
  })();
  if (reviewed.changes !== 1) {
    return res.status(409).json({
      error: 'Menfess sudah diproses.'
    });
  }

  let delivery='none',sent=0;
  if (status === 'approved') {
    addFeed(`Menfess baru di kategori ${mf.category}.`);

    const bot = getBot();
    const menfessCh = ENV.MENFESS_CHANNEL_ID || process.env.MENFESS_CHANNEL_ID;
    const targets = [...new Set([menfessCh, ENV.GROUP_ID].filter(Boolean))];

    if (bot && targets.length) {
      const appUrl = buildMiniAppUrl('menfess');
      const kb = /^https?:\/\//i.test(appUrl)
        ? new InlineKeyboard().url('💌 KIRIM MENFESS', appUrl)
        : undefined;

      const msgText =
        `<b>KOTAK RAHASIA (${escHtml(mf.category.toUpperCase())})</b>\n\n` +
        `<i>"${escHtml(mf.text)}"</i>`;

      for (const chatId of targets) {
        try {
          await bot.api.sendMessage(chatId, msgText, {
            parse_mode: 'HTML',
            reply_markup: kb
          });
          sent++;
        } catch (err) {
          console.error(`[Menfess Broadcast Error -> ${chatId}]:`, err.message);
        }
      }
    }
    delivery=!bot||!targets.length?'unavailable':sent===targets.length?'sent':sent?'partial':'failed';
    db.prepare('UPDATE review45 SET delivery=? WHERE id=?').run(delivery,id);
  }

  const pendingMenfess = db.prepare("SELECT id,category,text,created_at FROM menfess WHERE status = 'pending' ORDER BY created_at ASC LIMIT 30").all();
  res.json({ ok: true, pendingMenfess, delivery });
});

adminCommunityRouter.post('/admin/polls/close',requireUser,(req,res)=>{
  if(!editor45(req.dbUser))return res.status(403).json({error:'Khusus admin dan owner.'});
  const id=String(req.body?.id||'');
  if(!db.prepare('SELECT 1 FROM polls WHERE id=?').get(id))return res.status(404).json({error:'Sidang tidak ada.'});
  db.prepare('INSERT INTO poll_end45(id,ends) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET ends=min(ends,excluded.ends)').run(id,Date.now());
  res.json({ok:true});
});
