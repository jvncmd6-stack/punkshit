import { initRadioQueue, radioQueueRouter, getRadioState } from './radioQueue.js';
import { Router } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import { InputFile, InlineKeyboard } from 'grammy';
import path from 'path';
import { ENV } from '../config/env.js';
import { db, addFeed } from '../database/db.js';
import { requireUser } from '../middlewares/authTma.js';
import { uploadMem, processAndSaveImage } from '../middlewares/upload.js';
import { getBot, broadcastToTelegram, notifyPrivateUser, buildMiniAppUrl, escHtml } from '../services/syncEngine.js';

export const socialRouter = Router();

db.exec(`
  CREATE TABLE IF NOT EXISTS bot_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS radio_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    source_type TEXT DEFAULT 'spotify',
    song TEXT NOT NULL,
    link TEXT DEFAULT '',
    file_id TEXT DEFAULT '',
    message TEXT DEFAULT '',
    status TEXT DEFAULT 'waiting',
    created_at INTEGER NOT NULL
  );
`);

try { db.exec("ALTER TABLE radio_queue ADD COLUMN source_type TEXT DEFAULT 'spotify'"); } catch (e) {}
try { db.exec("ALTER TABLE radio_queue ADD COLUMN file_id TEXT DEFAULT ''"); } catch (e) {}

initRadioQueue();
socialRouter.use(radioQueueRouter);


// GET /api/rules-help -> Ambil teks Pasal & Help dinamis dari setting bot untuk WebApp
socialRouter.get('/rules-help', (req, res) => {
  const pasalRow = db.prepare("SELECT value FROM bot_settings WHERE key = 'pasal_text'").get();
  const helpRow = db.prepare("SELECT value FROM bot_settings WHERE key = 'help_text'").get();

  const defaultPasal = [
    '📜 PASAL & ATURAN PUNKSHIT.OS',
    '',
    '01. ATURAN TONGKRONGAN',
    '1. Toxic dan bercanda bebas sewajarnya. Dilarang membawa SARA, menghina personal, atau melewati batas.',
    '2. Dilarang keras membuat CDC (Circle Dalam Circle), kubu-kubuan, atau memecah solidaritas grup.',
    '3. Dilarang pilih-pilih teman, sengaja mengabaikan, atau mengucilkan sesama member.',
    '4. Wajib saling menghargai. Bercanda boleh, tapi tetap tahu batas dan jangan gampang memancing konflik.',
    '',
    '02. AKTIVITAS & KETERTIBAN',
    '1. Dilarang numnam atau pasif total. Member tidak aktif akan dikeluarkan melalui cleaning berkala.',
    '2. Member yang ingin keluar wajib izin atau pamit kepada pengurus terlebih dahulu.',
    '3. Seluruh member wajib subscribe channel resmi dan aktif menggunakan bot PUNKSHIT.OS.',
    '4. Dilarang membuat drama, menyebarkan konflik, atau mengganggu kenyamanan tongkrongan.',
    '5. Setiap pelanggaran akan dikenakan teguran, peringatan, hingga dikeluarkan dari grup sesuai tingkat pelanggaran.'
  ].join('\n');

  const defaultHelp = [
    '🆘 PUSAT BANTUAN PUNKSHIT.OS',
    '',
    '1. 🪪 Cetak identitas PunkID melalui menu utama WebApp.',
    '2. 💌 Cek surat dan hadiah melalui Kotak.',
    '3. 🛒 Cek harga dan stok barang di Lapak Rongsok.',
    '4. 🎮 Pilih Memancing atau Kartu Memori di Arena.'
  ].join('\n');

  res.json({
    pasal: pasalRow ? pasalRow.value : defaultPasal,
    help: helpRow ? helpRow.value : defaultHelp
  });
});

// POST /api/social/greet -> Sapa semua warga aktif (Markas) ATAU sapa personal (App Warga)
socialRouter.post('/social/greet', requireUser, async (req, res) => {
  const targetId = String(req.body?.targetUserId || '').trim();
  const isBroadcastAll = req.body?.mode === 'all' || Boolean(req.body?.broadcast) || !targetId;

  if (isBroadcastAll) {
    const activeCutoff = Date.now() - 30 * 60 * 1000;
    const onlineUsers = db.prepare(`
      SELECT id, name, username
      FROM users
      WHERE id != ? AND COALESCE(is_frozen, 0) = 0 AND COALESCE(presence_at, 0) >= ?
      ORDER BY presence_at DESC
      LIMIT 25
    `).all(req.dbUser.id, activeCutoff);

    const mentionTags = onlineUsers.map((w) =>
      w.username ? `@${escHtml(w.username)}` : `<a href="tg://user?id=${escHtml(w.id)}">${escHtml(w.name)}</a>`
    );

    const senderTag = req.dbUser.username ? ` (@${escHtml(req.dbUser.username)})` : '';
    const greetLine = mentionTags.length
      ? `Halo, ${mentionTags.join(' ')}`
      : 'Yuk merapat ke tongkrongan, markas lagi rame!';

    await broadcastToTelegram({
      target: 'group',
      text:
        `👋 <b>SAPAAN DARI MARKAS!</b>\n` +
        `<b>${escHtml(req.dbUser.name)}</b>${senderTag} nyapa semua warga yang lagi nongkrong!\n\n` +
        `${greetLine}`,
      buttonText: '👋 IKUT NONGKRONG',
      startParam: 'markas',
      feedText: `${req.dbUser.name} menyapa seluruh warga di markas.`
    });

    const feed = db.prepare('SELECT id, text, created_at AS createdAt FROM feed ORDER BY id DESC LIMIT 12').all();
    return res.json({
      ok: true,
      count: onlineUsers.length,
      message: onlineUsers.length
        ? `Berhasil nyapa ${onlineUsers.length} warga aktif di grup!`
        : 'Sapaan hangat lo udah meluncur ke grup markas!',
      feed
    });
  }

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
  if (!target) return res.status(404).json({ error: 'Warga tidak ditemukan.' });

  addFeed(`${req.dbUser.name} menyapa ${target.name} di markas.`);

  if (String(target.id) !== String(req.dbUser.id)) {
    const senderTag = req.dbUser.username ? ` (@${escHtml(req.dbUser.username)})` : '';
    await notifyPrivateUser(
      target.id,
      `👋 <b>SAPAAN DARI MARKAS</b>\n\n<b>${escHtml(req.dbUser.name)}</b>${senderTag} baru aja nyapa kamu di PUNKSHIT.OS!`,
      { buttonText: '🪪 BUKA MARKAS', startParam: 'warga' }
    );
  }

  res.json({ ok: true, message: `Sapaan ke ${target.name} terkirim!` });
});

// POST /api/wanted -> Pasang Wanted Board & lempar ke Grup
socialRouter.post('/wanted', requireUser, async (req, res) => {
  const category = String(req.body?.category || 'Gas Mabar').trim().slice(0, 30);
  const slots = Math.max(2, Math.min(10, Number(req.body?.slots) || 3));
  const note = String(req.body?.note || '').trim().slice(0, 90);
  if (note.length < 3) return res.status(400).json({ error: 'Catatan terlalu pendek.' });

  const id = 'wt_' + crypto.randomBytes(4).toString('hex');
  const now = Date.now();

  const tx = db.transaction(() => {
    db.prepare('INSERT INTO wanted (id, author_id, author_name, category, slots, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id, req.dbUser.id, req.dbUser.name, category, slots, note, now);
    db.prepare('INSERT INTO wanted_joins (wanted_id, user_id, joined_at) VALUES (?, ?, ?)').run(id, req.dbUser.id, now);
  });
  tx();

  await broadcastToTelegram({
    target: 'group',
    text:
      `<b>WANTED: ${escHtml(category.toUpperCase())}</b>\n` +
      `Oleh: <b>${escHtml(req.dbUser.name)}</b>\n` +
      `Slot: <b>1/${slots} warga</b>\n\n` +
      `<i>"${escHtml(note)}"</i>`,
    buttonText: 'GABUNG KOMPLOTAN',
    startParam: 'wanted',
    feedText: `${req.dbUser.name} buka Wanted: ${category} (${note}).`
  });

  const wanted = db.prepare('SELECT * FROM wanted ORDER BY created_at DESC LIMIT 15').all().map((w) => ({
    id: w.id,
    authorId: w.author_id,
    authorName: w.author_name,
    category: w.category,
    slots: w.slots,
    note: w.note,
    joined: db.prepare('SELECT COUNT(*) AS c FROM wanted_joins WHERE wanted_id = ?').get(w.id).c
  }));

  res.json({ wanted });
});

// POST /api/wanted/join -> Gabung komplotan Wanted Board
socialRouter.post('/wanted/join', requireUser, (req, res) => {
  const wid = String(req.body?.wantedId || '');
  const item = db.prepare('SELECT * FROM wanted WHERE id = ?').get(wid);
  if (!item) return res.status(404).json({ error: 'Lowongan sudah ditutup.' });

  const count = db.prepare('SELECT COUNT(*) AS c FROM wanted_joins WHERE wanted_id = ?').get(wid).c;
  if (count >= item.slots) return res.status(400).json({ error: 'Slot komplotan sudah penuh!' });

  const already = db.prepare('SELECT 1 FROM wanted_joins WHERE wanted_id = ? AND user_id = ?').get(wid, req.dbUser.id);
  if (already) return res.status(400).json({ error: 'Lu sudah terdaftar di komplotan ini.' });

  db.prepare('INSERT INTO wanted_joins (wanted_id, user_id, joined_at) VALUES (?, ?, ?)').run(wid, req.dbUser.id, Date.now());

  const wanted = db.prepare('SELECT * FROM wanted ORDER BY created_at DESC LIMIT 15').all().map((w) => ({
    id: w.id,
    authorId: w.author_id,
    authorName: w.author_name,
    category: w.category,
    slots: w.slots,
    note: w.note,
    joined: db.prepare('SELECT COUNT(*) AS c FROM wanted_joins WHERE wanted_id = ?').get(w.id).c
  }));

  res.json({ wanted });
});

// POST /api/menfess -> Kirim Kotak Rahasia (Tujuan Channel: ENV.MENFESS_CHANNEL_ID)
socialRouter.post('/menfess', requireUser, (req, res) => {
  const category = String(req.body?.category || 'Confession').trim().slice(0, 30);
  const text = String(req.body?.text || '').trim().slice(0, 280);
  if (text.length < 5) return res.status(400).json({ error: 'Pesan minimal 5 karakter.' });

  const id = 'mf_' + crypto.randomBytes(4).toString('hex');
  db.prepare('INSERT INTO menfess (id, sender_id, category, text, status, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, req.dbUser.id, category, text, 'pending', Date.now());

  res.json({ ok: true, targetChannelId: ENV.MENFESS_CHANNEL_ID });
});

// POST /api/polls/vote -> Sidang Warga
socialRouter.post('/polls/vote', requireUser, (req, res) => {
  const pollId = String(req.body?.pollId || '');
  const idx = Number(req.body?.optionIndex);
  const poll = db.prepare('SELECT * FROM polls WHERE id = ?').get(pollId);
  if (!poll) return res.status(404).json({ error: 'Sidang tidak ditemukan.' });

  const opts = JSON.parse(poll.options_json || '[]');
  if(db.prepare("SELECT 1 FROM poll_end45 WHERE id=? AND ends<=?").get(pollId,Date.now()))return res.status(409).json({error:"Sidang sudah ditutup."});
  if (!Number.isInteger(idx)||!opts[idx]) return res.status(400).json({ error: 'Pilihan tidak valid.' });

  const voted = db.prepare('SELECT 1 FROM poll_votes WHERE poll_id = ? AND user_id = ?').get(pollId, req.dbUser.id);
  if (voted) return res.status(400).json({ error: 'Lu sudah memberikan suara di sidang ini.' });

  const tx = db.transaction(() => {
    opts[idx].votes = (opts[idx].votes || 0) + 1;
    db.prepare('UPDATE polls SET options_json = ? WHERE id = ?').run(JSON.stringify(opts), pollId);
    db.prepare('INSERT INTO poll_votes (poll_id, user_id, option_index) VALUES (?, ?, ?)').run(pollId, req.dbUser.id, idx);
    db.prepare('UPDATE users SET cred = cred + 2 WHERE id = ?').run(req.dbUser.id);
  });
  tx();

  const polls = db.prepare('SELECT * FROM polls ORDER BY created_at DESC LIMIT 10').all().map((p) => {
    const o = JSON.parse(p.options_json || '[]');
    return { id: p.id, question: p.question, options: o, totalVotes: o.reduce((a, b) => a + (b.votes || 0), 0) };
  });

  res.json({ polls });
});

// GET /api/radio/queue -> Ambil daftar antrean request lagu untuk WebApp

socialRouter.get('/radio/queue', requireUser, (req,res)=>{
  const state = getRadioState();
  res.set('Cache-Control','private, no-store');
  res.json(state);
});

// POST /api/radio -> Request lagu wajib link Spotify -> Masuk Channel Gudang & Antrean OS
socialRouter.post('/radio', requireUser, async (req, res) => {
  const song = String(req.body?.song || '').trim().slice(0, 80);
  const link = String(req.body?.link || '').trim().slice(0, 180);
  const message = String(req.body?.message || '').trim().slice(0, 100);

  if (song.length < 3) return res.status(400).json({ error: 'Judul lagu wajib diisi.' });
  if (!/^https:\/\/open\.spotify\.com\//.test(link)) {
    return res.status(400).json({ error: 'Wajib menyertakan link Spotify (https://open.spotify.com/...) atau kirim file MP3 langsung ke PC Bot.' });
  }

  const info = db.prepare(`
    INSERT INTO radio_queue (user_id, user_name, source_type, song, link, file_id, message, status, created_at)
    VALUES (?, ?, 'spotify', ?, ?, '', ?, 'waiting', ?)
  `).run(req.dbUser.id, req.dbUser.name, song, link, message, Date.now());

  const reqId = info.lastInsertRowid;
  const waitingCount = db.prepare("SELECT COUNT(*) AS c FROM radio_queue WHERE status = 'waiting'").get().c;
  const warehouseId = (process.env.WAREHOUSE_CHANNEL_ID || '').trim();
  const bot = getBot();

  if (bot && warehouseId) {
    try {
      const kb = new InlineKeyboard().url('Buka di Spotify', link);
      await bot.api.sendMessage(
        warehouseId,
        `<b>GUDANG MUSIK — REQUEST SPOTIFY #${reqId}</b>\n` +
        `Judul: <b>${escHtml(song)}</b>\n` +
        `Dari: <b>${escHtml(req.dbUser.name)}</b>\n` +
        `Link: ${escHtml(link)}` +
        (message ? `\nTitip salam: <i>"${escHtml(message)}"</i>` : ''),
        { parse_mode: 'HTML', reply_markup: kb }
      );
    } catch (whErr) {
      console.error('[Warehouse Spotify Broadcast Error]:', whErr.message);
    }
  }

  let broadcasted = true;
  try {
    await broadcastToTelegram({
    target: 'group',
    text:
      `<b>RADIO GANG — REQUEST #${reqId}</b>\n` +
      `Dari: <b>${escHtml(req.dbUser.name)}</b>\n` +
      `Lagu: <b>${escHtml(song)}</b>\n` +
      `Link: ${escHtml(link)}\n` +
      (message ? `Titip salam: <i>"${escHtml(message)}"</i>\n` : '') +
      `\nTotal antrean OS: <b>${waitingCount} lagu</b>`,
    buttonText: 'REQUEST LAGU',
    startParam: 'radio',
    feedText: `${req.dbUser.name} request lagu "${song}" (Antrean #${reqId}).`
  });

  } catch (err) {
    broadcasted = false;
    console.error('[Radio Broadcast]',err.name);
  }

  res.json({
    ok:true,
    id:reqId,
    queueCount:waitingCount,
    broadcasted
  });
});

// POST /api/events/rsvp -> Ikut Rusuh (RSVP Event)
socialRouter.post('/events/rsvp', requireUser, (req, res) => {
  const eventId = String(req.body?.eventId || '');
  const ev = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!ev) return res.status(404).json({ error: 'Event tidak ditemukan.' });

  db.prepare('INSERT OR IGNORE INTO event_rsvps (event_id, user_id, joined_at) VALUES (?, ?, ?)')
    .run(eventId, req.dbUser.id, Date.now());

  const events = db.prepare('SELECT * FROM events ORDER BY created_at DESC LIMIT 15').all().map((e) => ({
    id: e.id,
    type: e.type,
    title: e.title,
    dateText: e.date_text,
    description: e.description,
    rewardText: e.reward_text,
    rsvpCount: db.prepare('SELECT COUNT(*) AS c FROM event_rsvps WHERE event_id = ?').get(e.id).c,
    joined: Boolean(db.prepare('SELECT 1 FROM event_rsvps WHERE event_id = ? AND user_id = ?').get(e.id, req.dbUser.id))
  }));

  res.json({ events });
});

// POST /api/capsule -> Simpan Time Capsule
socialRouter.post('/capsule', requireUser, (req, res) => {
  const unlockDate = String(req.body?.unlockDate || '').trim();
  const message = String(req.body?.message || '').trim().slice(0, 300);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(unlockDate) || message.length < 5) {
    return res.status(400).json({ error: 'Tanggal dan isi pesan harus valid.' });
  }

  db.prepare('INSERT INTO capsules (user_id, unlock_date, message, created_at) VALUES (?, ?, ?, ?)')
    .run(req.dbUser.id, unlockDate, message, Date.now());

  res.json({ ok: true });
});

// POST /api/meme -> Upload meme / Photobooth ke Grup & Channel Info (ENV.CHANNEL_ID)
socialRouter.post('/meme', requireUser, uploadMem.single('meme'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Pilih file gambar, GIF, atau WebM dulu cuy.' });
    }

    const publicPath = await processAndSaveImage(req.file, 'memes', { width: 1080, height: 1080, fit: 'inside' });
    const caption = String(req.body?.caption || '').trim().slice(0, 90);
    const target = String(req.body?.target || 'both').trim();

    const delivered=[];
    if(!['both','group','channel'].includes(target))return res.status(400).json({error:'Tujuan tidak tersedia.'});
    const bot = getBot();
    if (bot) {
      const uploadBase = ENV.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads');
      const localFile = path.join(uploadBase, 'memes', path.basename(publicPath));
      const appUrl = buildMiniAppUrl('meme');
      const kb = /^https?:\/\//i.test(appUrl)
        ? new InlineKeyboard().url('🖼️ KIRIM MEME DI WEB', appUrl)
        : undefined;

      const msgCaption =
        `🖼️ <b>MEME & GALERI BOARD</b>\n` +
        `Dari: <b>${escHtml(req.dbUser.name)}</b>` +
        (caption ? `\n<i>"${escHtml(caption)}"</i>` : '');

      const isWebm = /\.webm$/i.test(publicPath);
      const isGif = /\.gif$/i.test(publicPath);

      const chatIds = [];
      if ((target === 'group' || target === 'both') && ENV.GROUP_ID) chatIds.push(ENV.GROUP_ID);
      if ((target === 'channel' || target === 'both') && ENV.CHANNEL_ID) chatIds.push(ENV.CHANNEL_ID);

      for (const chatId of chatIds) {
        if (!fs.existsSync(localFile)) break;
        try {
          if (isWebm) {
            await bot.api.sendVideo(chatId, new InputFile(localFile), {
              caption: msgCaption,
              parse_mode: 'HTML',
              reply_markup: kb,
              supports_streaming: true
            });
          } else if (isGif) {
            await bot.api.sendAnimation(chatId, new InputFile(localFile), {
              caption: msgCaption,
              parse_mode: 'HTML',
              reply_markup: kb
            });
          } else {
            await bot.api.sendPhoto(chatId, new InputFile(localFile), {
              caption: msgCaption,
              parse_mode: 'HTML',
              reply_markup: kb
            });
          }
          delivered.push(chatId===ENV.GROUP_ID?'Grup':'Channel Info');
        } catch (botErr) {
          console.error(`[Meme Broadcast Error -> ${chatId}]:`, botErr.message);
        }
      }
    }

    if(!delivered.length)return res.status(502).json({error:'Telegram belum mengonfirmasi pengiriman. Cek tujuan sebelum mengulang.'});
    if(target==='both')try{addFeed(`${req.dbUser.name} ngirim momen ke Meme & Galeri Board${caption ? ': ' + caption : '.'}`);}catch{console.warn('Feed papan gagal diperbarui')}
    res.json({ ok: true, imageUrl: publicPath, delivered });
  } catch (err) {
    console.error('[Meme Upload Error]:', err);
    res.status(400).json({ error: err.message || 'Gagal memproses file.' });
  }
});

import {ballot45,notices45,read45} from '../services/community45.mjs';
function session45(req,res,next){
 res.set('Cache-Control','private, no-store');
 if(!req.dbUser?.id||String(req.dbUser.id)!==String(req.tgUser?.id)||Number(req.dbUser.is_frozen))return res.status(403).json({error:'Akun tidak tersedia.'});
 next();
}
socialRouter.get('/community45/notices',requireUser,session45,(req,res)=>{
 res.json({owner:String(req.dbUser.id),items:notices45(db,req.dbUser)});
});
socialRouter.post('/community45/read',requireUser,session45,(req,res)=>{
 if(!Array.isArray(req.body?.keys)||req.body.keys.length>50)return res.status(400).json({error:'Pilihan tidak valid.'});
 read45(db,req.dbUser,req.body.keys);
 res.json({ok:true});
});
socialRouter.get('/community45/polls',requireUser,session45,(req,res)=>{
 res.json({owner:String(req.dbUser.id),items:ballot45(db,req.dbUser.id)});
});
