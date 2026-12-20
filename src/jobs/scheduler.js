import {schedule50} from '../services/party50.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import cron from 'node-cron';
import { InputFile } from 'grammy';
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import { broadcastToTelegram, escHtml, todayWib } from '../services/syncEngine.js';

export function startScheduler(bot) {
  // 0. Setiap pukul 03.00 WIB -> Auto-Backup Database ke Owner
  cron.schedule('0 3 * * *', async () => {
    const ownerId = ENV.OWNER_IDS?.[0] || process.env.OWNER_ID || process.env.ADMIN_ID;
    if (!bot || !ownerId) return;

    const stamp = new Date(Date.now() + 7 * 3600 * 1000)
      .toISOString()
      .replace(/[:T]/g, '-')
      .slice(0, 16);
    const fileName = `auto-backup-punkshit-${stamp}.db`;
    const tempPath = path.join(os.tmpdir(), fileName);

    try {
      await db.backup(tempPath);
      const stats = fs.statSync(tempPath);
      const sizeKb = (stats.size / 1024).toFixed(1);

      await bot.api.sendDocument(ownerId, new InputFile(tempPath, fileName), {
        caption:
          `🛡️ <b>AUTO-BACKUP HARIAN PUNKSHIT.OS</b>\n` +
          `• Waktu: <code>${stamp} WIB</code>\n` +
          `• Ukuran: <code>${sizeKb} KB</code>`,
        parse_mode: 'HTML'
      });
    } catch (err) {
      console.error('[Auto-Backup Error]:', err.message);
    } finally {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    }
  }, { timezone: 'Asia/Jakarta' });

  schedule50();

  // 2. Setiap pukul 09.00 WIB -> Buka Time Capsule yang sudah jatuh tempo
  cron.schedule('0 9 * * *', async () => {
    const today = todayWib();
    const dueCapsules = db.prepare('SELECT * FROM capsules WHERE opened = 0 AND unlock_date <= ?').all(today);

    for (const cap of dueCapsules) {
      db.prepare('UPDATE capsules SET opened = 1 WHERE id = ?').run(cap.id);
      if (bot) {
        try {
          await bot.api.sendMessage(
            cap.user_id,
            `📦 <b>TIME CAPSULE UNLOCKED!</b>\n` +
            `Ada pesan dari diri lo di masa lalu yang dikunci buat dibuka hari ini:\n\n` +
            `<i>"${escHtml(cap.message)}"</i>`,
            { parse_mode: 'HTML' }
          );
        } catch {}
      }
    }
  }, { timezone: 'Asia/Jakarta' });
}
