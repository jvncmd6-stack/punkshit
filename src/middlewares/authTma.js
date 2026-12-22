/* Batch 10 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import { syncTelegramAvatar } from '../services/syncEngine.js';

fs.mkdirSync(path.join(ENV.UPLOAD_DIR, 'banners'), { recursive: true });

const avatarSyncCooldown = new Map();

const cooldownCleanup = setInterval(() => {
  const now = Date.now();

  for (const [id, expires] of avatarSyncCooldown) {
    if (expires <= now) {
      avatarSyncCooldown.delete(id);
    }
  }
}, 5 * 60 * 1000);

cooldownCleanup.unref();

// Initial registration and ordinary startup share one cooldown. The account can
// render its initials while Telegram is slow; an explicit photo action is separate.
export function queueTelegramAvatarSync(uid, tgUser, expectedPhotoUrl = '') {
  const now = Date.now();
  if ((avatarSyncCooldown.get(uid) || 0) >= now) return Promise.resolve();
  avatarSyncCooldown.set(uid, now + 5 * 60 * 1000);
  return Promise.resolve().then(() => syncTelegramAvatar(uid, tgUser, { expectedPhotoUrl }));
}

// Endpoint migrasi browser khusus Owner yang memakai verifikasi query ?ownerId=
const OWNER_BROWSER_PATHS = [
  '/admin/backup',
  '/admin/restore-ui',
  '/admin/restore'
];

export function verifyTelegramInitData(initData) {
  if (!initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  if (new Set(params.keys()).size !== [...params.keys()].length) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(ENV.BOT_TOKEN)
    .digest();

  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  if (!crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(hash, 'hex')
  )) return null;

  const authDate = Number(params.get('auth_date') || 0);
  const age = Date.now() / 1000 - authDate;

  if (!Number.isSafeInteger(authDate) ||
      age < -60 || age > 86400) {
    return null;
  }

  try {
    return JSON.parse(params.get('user'));
  } catch {
    return null;
  }
}

export function authTma(req, res, next) {
  if (OWNER_BROWSER_PATHS.includes(req.path)) {
    return res.status(403).json({
      error: 'Akses backup browser dinonaktifkan sementara.'
    });
  }

  const raw = (
    req.get('authorization') ||
    req.get('x-telegram-init-data') ||
    ''
  ).replace(/^tma\s+/i, '').trim();

  const tgUser = verifyTelegramInitData(raw);
  if (!tgUser || !tgUser.id) {
    return res.status(401).json({ error: 'Sesi lu perlu diperbarui. Buka ulang lewat bot Telegram.' });
  }

  req.tgUser = tgUser;
  const uid = String(tgUser.id);
  let user = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);

  if (user) {
    if ((ENV.OWNER_IDS || []).map(String).includes(uid) && user.role !== 'owner') {
      db.prepare('UPDATE users SET role = ? WHERE id = ?').run('owner', uid);
      user.role = 'owner';
    }

    // Blokir semua aksi transaksi (POST/PATCH/DELETE) jika akun sedang dibekukan pengurus
    const isOwner = (ENV.OWNER_IDS || []).map(String).includes(uid) || user.role === 'owner';
    if (!isOwner && Number(user.is_frozen) === 1 && req.method !== 'GET') {
      return res.status(403).json({
        error: 'Akun lu sedang dibatasi oleh pengurus.'
      });
    }

    const isCustomPhoto = (user.photo_url || '').startsWith('/uploads/') && !(user.photo_url || '').includes('/pfp-');
    // /register launches the initial photo lookup only for the created account.
    const registering = req.method === 'POST' && /^\/register\/?$/i.test(req.path);
    if (!registering && !isCustomPhoto) {
      queueTelegramAvatarSync(uid, tgUser, user.photo_url || '').catch(() => {});
    }
  }

  req.dbUser = user || null;
  next();
}

export function requireUser(req, res, next) {
  if (!req.dbUser) {
    return res.status(403).json({ error: 'Akun PunkID belum terdaftar.' });
  }
  next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.dbUser || !allowedRoles.includes(req.dbUser.role)) {
      return res.status(403).json({ error: 'Akses ditolak. Khusus pengurus Ruang Dalang.' });
    }
    next();
  };
}
