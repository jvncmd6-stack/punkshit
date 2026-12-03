import fs from 'fs';
import path from 'path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { InputFile } from 'grammy';
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import * as botMod from '../bot/index.js';

const execFileAsync = promisify(execFile);

let backupRunning = false;

export async function runWeeklyAutoBackup(nowWib) {
  if (backupRunning) return;

  backupRunning = true;
  let tmpDir;

  try {
    const ownerIds = (ENV.OWNER_IDS || [])
      .map(String)
      .filter(Boolean);

    const bot =
      typeof botMod.getBotInstance === 'function'
        ? botMod.getBotInstance()
        : null;

    if (!ownerIds.length || !bot) return;

    if (nowWib.getUTCDay() !== 0) return;

    const hourWib = nowWib.getUTCHours();

    if (hourWib < 2 || hourWib > 4) return;

    const todayStr = nowWib.toISOString().slice(0, 10);
    const key = `auto_backup_${todayStr}`;

    const done = db
      .prepare(
        'SELECT value FROM bot_settings WHERE key = ?'
      )
      .get(key);

    if (done) return;

    tmpDir = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'punkshit-backup-')
    );

    const dataDir = path.resolve(ENV.DATA_DIR);
    const dbPath = path.resolve(ENV.DB_PATH);
    const relativeDb = path.relative(dataDir, dbPath);

    if (!relativeDb ||
        relativeDb === '..' ||
        relativeDb.startsWith('..' + path.sep) ||
        path.isAbsolute(relativeDb)) {
      throw new Error('Database outside backup directory');
    }

    const stage = path.join(tmpDir, 'data');
    const snapshot = path.join(stage, relativeDb);
    const tmpFile = path.join(tmpDir, 'backup.tar.gz');

    await fs.promises.cp(dataDir, stage, {
      recursive: true,
      filter: source => {
        const file = path.resolve(source);
        return ![
          dbPath,
          dbPath + '-wal',
          dbPath + '-shm',
          dbPath + '-journal'
        ].includes(file);
      }
    });

    await fs.promises.mkdir(
      path.dirname(snapshot),
      { recursive: true }
    );

    await db.backup(snapshot);

    await execFileAsync('tar', [
      '-czf',
      tmpFile,
      '-C',
      stage,
      '.'
    ]);

    const caption =
      `<b>Cadangan mingguan Punkshit OS</b>\n` +
      `Tanggal: <code>${todayStr}</code>\n` +
      `Simpan file ini sebagai cadangan database dan aset.`;

    await bot.api.sendDocument(
      ownerIds[0],
      new InputFile(
        tmpFile,
        `punkshit_backup_${todayStr}.tar.gz`
      ),
      {
        caption,
        parse_mode: 'HTML'
      }
    );

    db.prepare(
      'INSERT OR REPLACE INTO bot_settings (key, value) VALUES (?, ?)'
    ).run(key, '1');

    console.log(
      `[Auto-Backup] Backup ${todayStr} berhasil dikirim.`
    );
  } catch (err) {
    console.error('[Auto-Backup Error]', err.message);
  } finally {
    if (tmpDir) {
      await fs.promises
        .rm(tmpDir, {
          recursive: true,
          force: true
        })
        .catch(console.error);
    }

    backupRunning = false;
  }
}

