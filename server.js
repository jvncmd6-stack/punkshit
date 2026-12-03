
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import { InputFile } from 'grammy';
import { ENV } from './src/config/env.js';
import { db, initDb } from './src/database/db.js';
import { authTma } from './src/middlewares/authTma.js';
import { userRouter } from './src/api/userRoutes.js';
import { actionRouter } from './src/api/actionRoutes.js';
import { socialExtraRouter } from './src/api/socialExtraRoutes.js';
import { gameRouter } from './src/api/gameRoutes.js';
import { socialRouter } from './src/api/socialRoutes.js';
import { marketRouter } from './src/api/marketRoutes.js';
import { kotakBirthdayRouter } from './src/api/kotakBirthdayRoutes.js';
import { sparkArenaRouter } from './src/api/sparkArenaRoutes.js';
import { sparkRouter } from './src/api/sparkRoutes.js';
import { titleRouter } from './src/api/titleRoutes.js';
import * as botMod from './src/bot/index.js';

const execFileAsync = promisify(execFile);

// Penanganan error global

process.on('uncaughtException', (err) => {
  console.error('[Fatal]', err?.stack || err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason);
});

// Inisialisasi penyimpanan

fs.mkdirSync(ENV.DATA_DIR, { recursive: true });
fs.mkdirSync(ENV.UPLOAD_DIR, { recursive: true });

initDb();

db.exec(`
  CREATE TABLE IF NOT EXISTS bot_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS spark_pairs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1 TEXT NOT NULL,
    user2 TEXT NOT NULL,
    status TEXT NOT NULL,
    streak INTEGER DEFAULT 0,
    xp INTEGER DEFAULT 0,
    last_qualified_date TEXT DEFAULT '',
    case_status TEXT DEFAULT 'OPEN',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS spark_daily (
    date TEXT NOT NULL,
    username TEXT NOT NULL,
    gap INTEGER DEFAULT 0,
    msg INTEGER DEFAULT 0,
    last_msg_ts INTEGER DEFAULT 0,
    PRIMARY KEY (date, username)
  );
`);

try {
  db.exec(
    "ALTER TABLE spark_pairs ADD COLUMN case_status TEXT DEFAULT 'OPEN'"
  );
} catch (_) {}

try {
  db.exec(
    'ALTER TABLE users ADD COLUMN is_frozen INTEGER DEFAULT 0'
  );
} catch (_) {}

// Backup mingguan

let backupRunning = false;

async function runWeeklyAutoBackup(nowWib) {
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

    try {
      db.pragma('wal_checkpoint(TRUNCATE)');
    } catch (_) {}

    tmpDir = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'punkshit-backup-')
    );

    const tmpFile = path.join(tmpDir, 'backup.tar.gz');

    await execFileAsync('tar', [
      '-czf',
      tmpFile,
      '-C',
      ENV.DATA_DIR,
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

// Pemeliharaan data

function cleanupAndMaintenance() {
  try {
    const oneDayAgo = Date.now() - 24 * 3600 * 1000;
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;

    db.prepare(`
      DELETE FROM wanted_joins
      WHERE wanted_id IN (
        SELECT id FROM wanted WHERE created_at < ?
      )
    `).run(oneDayAgo);

    db.prepare(
      'DELETE FROM wanted WHERE created_at < ?'
    ).run(oneDayAgo);

    db.prepare(`
      DELETE FROM menfess_replies
      WHERE menfess_id IN (
        SELECT id FROM menfess WHERE created_at < ?
      )
    `).run(sevenDaysAgo);

    db.prepare(`
      DELETE FROM menfess
      WHERE status = 'approved' AND created_at < ?
    `).run(sevenDaysAgo);

    const nowWib = new Date(
      Date.now() + 7 * 3600 * 1000
    );

    if (nowWib.getUTCDay() === 1) {
      const key =
        `spark_reset_${nowWib.toISOString().slice(0, 10)}`;

      db.transaction(() => {
        const done = db
          .prepare(
            'SELECT value FROM bot_settings WHERE key = ?'
          )
          .get(key);

        if (done) return;

        db.prepare(`
          UPDATE spark_pairs
          SET case_status = 'OPEN'
          WHERE case_status = 'COMPLETED'
        `).run();

        db.prepare(`
          INSERT INTO bot_settings (key, value)
          VALUES (?, ?)
        `).run(key, '1');
      })();
    }
  } catch (err) {
    console.error('[Maintenance Error]', err.message);
  }
}

cleanupAndMaintenance();

setInterval(
  cleanupAndMaintenance,
  3 * 3600 * 1000
);

setInterval(() => {
  runWeeklyAutoBackup(
    new Date(Date.now() + 7 * 3600 * 1000)
  );
}, 15 * 60 * 1000);

// Konfigurasi Express

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');

  res.setHeader(
    'Referrer-Policy',
    'strict-origin-when-cross-origin'
  );

  next();
});

// Konfigurasi CORS

const rawCors = (
  process.env.CORS_ORIGINS || ''
).trim();

const allowedOrigins = [
  ...rawCors.split(','),
  ENV.WEBAPP_URL || '',
  'https://web.telegram.org'
]
  .map(s => s.trim().replace(/\/+$/, ''))
  .filter(s => s && s !== '*');

app.use(
  cors({
    origin(origin, cb) {
      if (
        !origin ||
        rawCors === '*' ||
        !allowedOrigins.length
      ) {
        return cb(null, true);
      }

      const cleanOrigin = origin.replace(/\/+$/, '');

      if (
        allowedOrigins.includes(cleanOrigin) ||
        cleanOrigin.endsWith('.github.io') ||
        cleanOrigin.endsWith('.vercel.app')
      ) {
        return cb(null, true);
      }

      return cb(
        new Error(
          'Origin tidak diizinkan: ' + cleanOrigin
        )
      );
    },

    methods: [
      'GET',
      'POST',
      'PATCH',
      'DELETE',
      'OPTIONS'
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-telegram-init-data'
    ]
  })
);

// Pembatasan request API

const rateBuckets = new Map();

function apiRateLimit(req, res, next) {
  const ip =
    req.ip ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();

  let bucket = rateBuckets.get(ip);

  if (!bucket || now > bucket.resetAt) {
    bucket = {
      count: 1,
      resetAt: now + 60 * 1000
    };

    rateBuckets.set(ip, bucket);
    return next();
  }

  bucket.count += 1;

  if (bucket.count > 90) {
    return res.status(429).json({
      error: 'Kebanyakan request. Coba lagi sebentar.'
    });
  }

  next();
}

setInterval(() => {
  const now = Date.now();

  for (const [ip, bucket] of rateBuckets) {
    if (now > bucket.resetAt) {
      rateBuckets.delete(ip);
    }
  }
}, 5 * 60 * 1000);

// Cooldown aktivitas sosial

const socialCooldowns = new Map();

const socialRules = {
  '/social/greet': { sec: 45 },
  '/radio': { sec: 90 },
  '/wanted': { sec: 120 },
  '/menfess': { sec: 60 },
  '/shop/collab-submit': { sec: 120 }
};

setInterval(() => {
  const now = Date.now();

  for (const [key, until] of socialCooldowns) {
    if (until <= now) {
      socialCooldowns.delete(key);
    }
  }
}, 5 * 60 * 1000);

function socialBotCooldown(req, res, next) {
  if (req.method !== 'POST') return next();

  const rule = socialRules[req.path];

  if (!rule) return next();

  const uid = String(
    req.tgUser?.id ||
    req.dbUser?.id ||
    req.ip ||
    'anon'
  );

  const key = `${uid}:${req.path}`;
  const now = Date.now();
  const until = socialCooldowns.get(key) || 0;

  if (now < until) {
    const left = Math.ceil((until - now) / 1000);

    return res.status(429).json({
      error: `Tunggu ${left} detik lagi sebelum coba ulang, ya.`
    });
  }

  socialCooldowns.set(
    key,
    now + rule.sec * 1000
  );

  next();
}

// Middleware dan routing

app.use(express.json({ limit: '5mb' }));

app.use(
  '/uploads',
  express.static(ENV.UPLOAD_DIR)
);

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'PUNKSHIT.OS API',
    time: Date.now()
  });
});

app.use('/api', apiRateLimit);
app.use('/api', authTma);
app.use('/api', userRouter);
app.use('/api', actionRouter);
app.use('/api', gameRouter);
app.use('/api', socialBotCooldown);
app.use('/api', marketRouter);
app.use('/api', socialRouter);
app.use('/api', socialExtraRouter);
app.use('/api', kotakBirthdayRouter);
app.use('/api', sparkArenaRouter);
app.use('/api', sparkRouter);
app.use('/api', titleRouter);

if (
  fs.existsSync(
    path.resolve('./src/api/adminRoutes.js')
  )
) {
  const adminMod = await import(
    './src/api/adminRoutes.js'
  );

  const adminRouter =
    adminMod.adminRouter || adminMod.default;

  if (adminRouter) {
    app.use('/api', adminRouter);
  }
}

// Penanganan error API

app.use((err, req, res, next) => {
  console.error('[API Error]', err);

  if (res.headersSent) {
    return next(err);
  }

  const status = Number(
    err.status || err.statusCode
  );

  if (status >= 400 && status < 500) {
    return res.status(status).json({
      error: 'Permintaan nggak bisa diproses.'
    });
  }

  return res.status(500).json({
    error: 'Ada gangguan. Coba lagi sebentar, ya.'
  });
});

// Menjalankan server dan Mas Raka

const PORT =
  Number(process.env.PORT) ||
  ENV.PORT ||
  3000;

app.listen(PORT, '127.0.0.1', () => {
  console.log(
    `[PUNKSHIT.OS] API berjalan di port ${PORT}`
  );

  const runBot =
    botMod.startBot ||
    botMod.initBot ||
    botMod.launchBot ||
    botMod.default;

  if (typeof runBot === 'function') {
    Promise.resolve()
      .then(() => runBot())
      .catch(err => {
        console.error('[Bot Startup Error]', err);
        process.exit(1);
      });
  }
});
