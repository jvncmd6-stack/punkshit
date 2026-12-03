/* Batch 11 */
import { db } from '../../database/db.js';
import { ENV } from '../../config/env.js';

export function initAdminTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS psc_requests (
      id TEXT PRIMARY KEY,
      requester_id TEXT NOT NULL,
      requester_name TEXT NOT NULL,
      target_id TEXT NOT NULL,
      target_name TEXT NOT NULL,
      amount INTEGER NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL
    );
  `);

  const migrations = [
    ['users', 'is_frozen INTEGER DEFAULT 0'],
    ['items', 'is_archived INTEGER DEFAULT 0'],
    ['items', 'is_limited INTEGER DEFAULT 0'],
    ['inventory', "item_snapshot TEXT DEFAULT ''"]
  ];

  for (const [table, definition] of migrations) {
    const column = definition.split(' ')[0];
    const columns = db.pragma(`table_info(${table})`);

    if (!columns.some(c => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
    }
  }
}

export function isOwnerUser(user) {
  if (!user) return false;
  const ownerIds = (ENV.OWNER_IDS || []).map(String);
  return ownerIds.includes(String(user.id));
}

export function isAdminUser(user) {
  if (!user) return false;
  if (isOwnerUser(user)) return true;
  return user.role === 'admin' || user.role === 'moderator';
}

export function isOwnerOnly(req) {
  if (!req.tgUser?.id || !req.dbUser?.id) {
    return false;
  }

  const uid = String(req.tgUser.id);

  if (uid !== String(req.dbUser.id)) {
    return false;
  }

  return isOwnerUser(req.dbUser);
}

export function logAudit(actorId, action, detail) {
  try {
    db.prepare('INSERT INTO audit_logs (actor_id, action, detail, created_at) VALUES (?, ?, ?, ?)')
      .run(String(actorId), action, detail, Date.now());
  } catch (err) {
    console.error('[Admin Audit Error]', err);
  }
}
