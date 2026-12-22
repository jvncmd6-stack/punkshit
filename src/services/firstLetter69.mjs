// A private entry owned by the verified account. No content is broadcast or
// stored in the public profile; the salutation uses the owner's display name.
export function initFirstLetter69(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS first_letter69 (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    acknowledged_at INTEGER
  )`);
}

export function grantFirstLetter69(db, uid, now) {
  db.prepare('INSERT INTO first_letter69(user_id,created_at) VALUES(?,?)').run(uid,now);
}

export function pendingFirstLetter69(db, uid) {
  if (!uid) return null;
  const row = db.prepare('SELECT 1 FROM first_letter69 WHERE user_id=? AND acknowledged_at IS NULL').get(String(uid));
  return row ? { pending:true } : null;
}

export function acknowledgeFirstLetter69(db, uid, now) {
  return Boolean(db.prepare(`UPDATE first_letter69 SET acknowledged_at=COALESCE(acknowledged_at,?)
    WHERE user_id=? RETURNING user_id`).get(now,String(uid)));
}
