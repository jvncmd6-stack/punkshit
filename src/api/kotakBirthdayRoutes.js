import {calendar50,pay50,status50} from '../services/birthday50.mjs'
import {congratulate50} from '../services/party50.mjs'
import { registerKotakSocial } from './kotakSocial.js';
import { initKotakEngine, registerKotakEngine } from './kotakEngine.js';
import { Router } from 'express';
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import { requireUser } from '../middlewares/authTma.js';
import { formatUser, broadcastToTelegram, escHtml } from '../services/syncEngine.js';

export const kotakBirthdayRouter = Router();

db.exec(`
  CREATE TABLE IF NOT EXISTS menfess_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    menfess_id TEXT NOT NULL,
    reply_text TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS birthday_claims (
    user_id TEXT NOT NULL,
    year_key TEXT NOT NULL,
    claimed_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, year_key)
  );
`);

function isStaffMember(u) {
  const ownerIds = (ENV.OWNER_IDS || []).map(String);
  return Boolean((u.role && u.role !== 'member') || ownerIds.includes(String(u.id)));
}


initKotakEngine();
registerKotakEngine(kotakBirthdayRouter);
registerKotakSocial(kotakBirthdayRouter);

// 3. POST /api/menfess/delete -> Hapus 1 arsip Menfess (Khusus Pengurus/Owner)
kotakBirthdayRouter.post('/menfess/delete', requireUser, (req, res) => {
  if (!isStaffMember(req.dbUser)) {
    return res.status(403).json({ error: 'Hanya pengurus/owner yang bisa menghapus arsip Menfess.' });
  }

  const menfessId = String(req.body?.menfessId || '').trim();
  if (!menfessId) {
    return res.status(400).json({ error: 'ID Menfess tidak valid.' });
  }


  const item = db.prepare(
    "SELECT id FROM menfess WHERE id=? AND status='approved'"
  ).get(menfessId);

  if (!item) {
    return res.status(404).json({
      error:'Arsip Menfess tidak ditemukan.'
    });
  }

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM menfess_replies WHERE menfess_id = ?').run(menfessId);
    db.prepare('DELETE FROM menfess WHERE id = ?').run(menfessId);
  });
  tx();

  res.json({ ok: true, message: 'Arsip Menfess berhasil dihapus.' });
});

// 4. POST /api/menfess/clear -> Bersihkan seluruh arsip Menfess (Khusus Pengurus/Owner)
kotakBirthdayRouter.post('/menfess/clear', requireUser, (req, res) => {
  if (!isStaffMember(req.dbUser)) {
    return res.status(403).json({ error: 'Hanya pengurus/owner yang bisa membersihkan arsip Menfess.' });
  }

  const tx = db.transaction(() => {
    db.prepare(`
      DELETE FROM menfess_replies
      WHERE menfess_id IN (
        SELECT id FROM menfess WHERE status='approved'
      )
    `).run();
    db.prepare("DELETE FROM menfess WHERE status = 'approved'").run();
  });
  tx();

  res.json({ ok: true, message: 'Seluruh arsip Menfess berhasil dibersihkan!' });
});

// 5. POST /api/wanted/clear -> Bersihkan seluruh Wanted Board (Khusus Pengurus/Owner)
kotakBirthdayRouter.post('/wanted/clear', requireUser, (req, res) => {
  if (!isStaffMember(req.dbUser)) {
    return res.status(403).json({ error: 'Hanya pengurus/owner yang bisa membersihkan Wanted Board.' });
  }

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM wanted_joins').run();
    db.prepare('DELETE FROM wanted').run();
  });
  tx();

  res.json({ ok: true, wanted: [], message: 'Seluruh papan Wanted Board berhasil dibersihkan!' });
});

// 6. GET /api/birthday/status -> Cek apakah hari ini ulang tahun warga & status klaim kadonya
kotakBirthdayRouter.get('/birthday/calendar',requireUser,(req,res)=>{
 res.set('Cache-Control','private, no-store').json(calendar50(db,req.dbUser.id))
})
kotakBirthdayRouter.get('/birthday/status',requireUser,(req,res)=>{
 res.set('Cache-Control','private, no-store').json(status50(db,req.dbUser.id))
})
kotakBirthdayRouter.post('/birthday/claim',requireUser,(req,res)=>{
 const u=pay50(db,req.dbUser.id)
 if(!u)return res.status(400).json({error:'Belum waktunya atau hadiah tahun ini sudah masuk.'})
 void congratulate50(u)
 res.json({ok:true,user:formatUser(u),message:'Selamat ulang tahun! 150 PSC dan 5 Cred sudah masuk.'})
})
