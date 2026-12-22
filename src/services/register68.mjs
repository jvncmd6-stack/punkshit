import { grantFirstLetter69, initFirstLetter69, pendingFirstLetter69 } from './firstLetter69.mjs';

export const STARTER_PSC68 = 110;
const STARTER_NOTE = 'Modal awal warga baru PunkID';

export function initRegister68(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS punkid_registration68 (
    singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
    last_number INTEGER NOT NULL CHECK(last_number >= 1000)
  )`);
  initFirstLetter69(db);
}

export class RegisterError68 extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function cleanName(value, tgUser) {
  const raw = value === undefined || value === null || value === ''
    ? (tgUser.first_name || 'Warga')
    : value;
  if (typeof raw !== 'string') throw new RegisterError68(400, 'Isi nama dengan teks.');
  const chars = Array.from(raw.replace(/[\u0000-\u001f\u007f]/g, '').trim());
  if (chars.length < 2) throw new RegisterError68(400, 'Nama minimal 2 karakter cuy.');
  return chars.slice(0, 24).join('').trimEnd();
}

export function createRegister68(db, ownerIds = []) {
  const owners = new Set(ownerIds.map(String));

  const save = db.transaction((uid, tgUser, rawName, now) => {
    // Read inside the write transaction: the request's auth snapshot can be stale.
    const select = db.prepare('SELECT * FROM users WHERE id = ?');
    const existing = select.get(uid);
    if (existing) {
      if (Number(existing.is_frozen) === 1 && existing.role !== 'owner' && !owners.has(uid)) {
        throw new RegisterError68(403, 'Akun lu sedang dibatasi oleh pengurus.');
      }
      return { user: existing, created: false, firstLetter69: pendingFirstLetter69(db,uid) };
    }

    const name = cleanName(rawName, tgUser);
    const latest = db.prepare(`SELECT COALESCE(MAX(CAST(substr(member_no,5) AS INTEGER)),1000) AS n
      FROM users WHERE member_no GLOB 'PSK-[0-9]*' AND substr(member_no,5) NOT GLOB '*[^0-9]*'`).get().n;
    const last = db.prepare('SELECT last_number FROM punkid_registration68 WHERE singleton=1').get()?.last_number ?? 1000;
    const next = Math.max(1000, last, latest) + 1;
    if (!Number.isSafeInteger(next)) throw new Error('PunkID member number out of range');
    const memberNo = 'PSK-' + String(next).padStart(4, '0');

    db.prepare(`INSERT INTO punkid_registration68(singleton,last_number) VALUES(1,?)
      ON CONFLICT(singleton) DO UPDATE SET last_number=excluded.last_number`).run(next);
    db.prepare(`INSERT INTO users(id,username,name,member_no,role,psc,presence,presence_at,created_at)
      VALUES(?,?,?,?,?,?,?,?,?)`).run(uid, typeof tgUser.username === 'string' ? tgUser.username : '',
      name, memberNo, owners.has(uid) ? 'owner' : 'member', STARTER_PSC68, '🔥 Baru Masuk Markas', now, now);
    db.prepare('INSERT INTO transactions(user_id,type,amount,note,created_at) VALUES(?,?,?,?,?)')
      .run(uid, 'bonus', STARTER_PSC68, STARTER_NOTE, now);
    grantFirstLetter69(db,uid,now);
    return { user: select.get(uid), created: true, firstLetter69: { pending:true } };
  });

  return (tgUser, rawName, now = Date.now()) => {
    const uid = String(tgUser?.id ?? '');
    if (!/^[1-9]\d*$/.test(uid) || !Number.isSafeInteger(Number(uid))) {
      throw new RegisterError68(401, 'Sesi lu perlu diperbarui. Buka ulang lewat bot Telegram.');
    }
    return save.immediate(uid, tgUser, rawName, now);
  };
}

// Existing welcome/feed and photo are best effort, independent of each other.
// Schedule only for the transaction which inserted the user; retry is read-only.
export function createRegisterHandler68({ save, format, photo, welcome, onEffectError = () => {} }) {
  return (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    try {
      const { user, created, firstLetter69 } = save(req.tgUser, req.body?.name);
      if (created) {
        setImmediate(() => {
          for (const [kind, run] of [['avatar', () => photo(user.id, req.tgUser)], ['welcome', () => welcome(user)]]) {
            Promise.resolve().then(run).catch(() => onEffectError(kind));
          }
        });
      }
      return res.json({ user: format(user), inv: [], firstLetter69 });
    } catch (error) {
      if (error instanceof RegisterError68) return res.status(error.status).json({ error: error.message });
      return next(error);
    }
  };
}
