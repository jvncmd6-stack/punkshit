import {blocked} from '../services/spark/relations.js';
export class JournalError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const fail = (status, message) => {
  throw new JournalError(status, message);
};

const norm = v =>
  String(v ?? '').trim().toLowerCase();

const today = () =>
  new Date(Date.now() + 25200000)
    .toISOString().slice(0,10);

const integer = v => {
  const n = Number(v);

  if (!/^\d+$/.test(String(v))
      || !Number.isSafeInteger(n) || n < 1) {
    fail(400,'ID tidak valid.');
  }

  return n;
};

export function createJournalStore(db) {
  if (!db.pragma('foreign_keys',{simple:true})) {
    throw new Error('Journal membutuhkan foreign_keys ON.');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS spark_journal_sessions (
      pair_id INTEGER PRIMARY KEY
        REFERENCES spark_pairs(id) ON DELETE CASCADE,
      a_id TEXT NOT NULL,
      b_id TEXT NOT NULL,
      a_ok INTEGER NOT NULL DEFAULT 0
        CHECK(a_ok IN (0,1)),
      b_ok INTEGER NOT NULL DEFAULT 0
        CHECK(b_ok IN (0,1)),
      CHECK(a_id <> b_id)
    );

    CREATE TABLE IF NOT EXISTS spark_journal_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pair_id INTEGER NOT NULL
        REFERENCES spark_journal_sessions(pair_id)
        ON DELETE CASCADE,
      author_id TEXT NOT NULL,
      kind TEXT NOT NULL
        CHECK(kind IN ('note','capsule')),
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      unlock_date TEXT,
      streak INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS spark_journal_pair_idx
      ON spark_journal_entries(pair_id,id DESC);

    CREATE TRIGGER IF NOT EXISTS spark_journal_pair_changed
      AFTER UPDATE OF user1,user2,status,created_at
      ON spark_pairs
      WHEN NEW.user1 <> OLD.user1
        OR NEW.user2 <> OLD.user2
        OR NEW.created_at <> OLD.created_at
        OR NEW.status <> 'paired'
      BEGIN
        DELETE FROM spark_journal_sessions
        WHERE pair_id=OLD.id;
      END;
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS v34_journal_sessions (
      pair_id INTEGER PRIMARY KEY
        REFERENCES v34_pairs(id) ON DELETE CASCADE,
      a_id TEXT NOT NULL,
      b_id TEXT NOT NULL,
      a_ok INTEGER NOT NULL DEFAULT 0
        CHECK(a_ok IN (0,1)),
      b_ok INTEGER NOT NULL DEFAULT 0
        CHECK(b_ok IN (0,1)),
      CHECK(a_id <> b_id)
    );

    CREATE TABLE IF NOT EXISTS v34_journal_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pair_id INTEGER NOT NULL
        REFERENCES v34_journal_sessions(pair_id)
        ON DELETE CASCADE,
      author_id TEXT NOT NULL,
      kind TEXT NOT NULL
        CHECK(kind IN ('note','capsule')),
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      unlock_date TEXT,
      streak INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS v34_journal_pair_idx
      ON v34_journal_entries(pair_id,id DESC);
  `);

  const one = (sql,...args) =>
    db.prepare(sql).get(...args);

  const all = (sql,...args) =>
    db.prepare(sql).all(...args);

  const run = (sql,...args) =>
    db.prepare(sql).run(...args);

  const atomic = fn =>
    db.transaction(fn).immediate();

  function resolveUser(username) {
    const rows = all(`
      SELECT id,is_frozen FROM users
      WHERE LOWER(username)=?
      LIMIT 2
    `,username);

    if (rows.length !== 1 || Number(rows[0].is_frozen)) {
      fail(409,'Identitas akun belum unik atau belum terdaftar.');
    }

    return String(rows[0].id);
  }

  function actor(req) {
    const uid = String(req.tgUser?.id ?? '');
    const username = norm(req.tgUser?.username);

    if (!uid || uid !== String(req.dbUser?.id ?? '')
        || !username) {
      fail(403,'Identitas Telegram tidak valid.');
    }

    if (resolveUser(username) !== uid) {
      fail(403,'Username akun belum sinkron.');
    }

    return {uid,username};
  }

  function pairFor(user,pairId) {
    const pair = one(`
      SELECT * FROM v34_pairs
      WHERE id=? AND status='paired'
    `,integer(pairId));

    if (!pair
        || ![pair.user1,pair.user2].includes(user.username)) {
      fail(404,'Pasangan tidak ditemukan.');
    }

    const a = resolveUser(pair.user1);
    const b = resolveUser(pair.user2);

    const side = pair.user1 === user.username
      ? 'a' : 'b';

    if (pair.a_id !== a || pair.b_id !== b || blocked(db,a,b) || a === b || (side === 'a' ? a : b) !== user.uid) {
      fail(403,'Identitas pasangan tidak valid.');
    }

    const session = one(`
      SELECT * FROM v34_journal_sessions
      WHERE pair_id=?
    `,pair.id);

    if (session &&
        (session.a_id !== a || session.b_id !== b)) {
      fail(409,'Identitas sesi berubah. Journal dikunci.');
    }

    return {pair,a,b,side,session};
  }

  function state(user,id,includeEntries=true) {
    const {pair,side,session} = pairFor(user,id);

    const other = side === 'a' ? 'b' : 'a';

    const myConsent =
      Boolean(session?.[side+'_ok']);

    const partnerConsent =
      Boolean(session?.[other+'_ok']);

    const active = myConsent && partnerConsent;
    const day = today();

    const entries = active && includeEntries
      ? all(`
        SELECT id,kind,title,unlock_date,
          streak,created_at,
          author_id=? AS mine,

          CASE
            WHEN kind='capsule' AND unlock_date>?
            THEN 1 ELSE 0
          END AS locked,

          CASE
            WHEN kind='capsule' AND unlock_date>?
            THEN NULL ELSE body
          END AS body

        FROM v34_journal_entries
        WHERE pair_id=?
        ORDER BY id DESC
      `,user.uid,day,day,pair.id)
      : [];

    return {
      pairId:pair.id,
      partner:side === 'a' ? pair.user2 : pair.user1,
      petName:pair.pet_name || 'Spark',
      streak:pair.streak || 0,
      myConsent,
      partnerConsent,
      active,
      entries
    };
  }

  function list(user) {
    return all(`
      SELECT id FROM v34_pairs
      WHERE status='paired'
        AND (a_id=? OR b_id=?)
      ORDER BY id
    `,user.uid,user.uid)
      .flatMap(({id}) => {
        try {
          const {entries,...summary} =
            state(user,id,false);

          return [summary];

        } catch (err) {
          if (err instanceof JournalError) return [];
          throw err;
        }
      });
  }

  function consent(user,id,allow) {
    if (typeof allow !== 'boolean') {
      fail(400,'Persetujuan tidak valid.');
    }

    return atomic(() => {
      const {pair,a,b,side,session} =
        pairFor(user,id);

      if (!session && allow) {
        run(`
          INSERT INTO v34_journal_sessions
            (pair_id,a_id,b_id)
          VALUES(?,?,?)
        `,pair.id,a,b);
      }

      if (session || allow) {
        run(`
          UPDATE v34_journal_sessions
          SET ${side}_ok=?
          WHERE pair_id=?
        `,Number(allow),pair.id);
      }

      return state(user,id);
    });
  }

  function add(user,id,input) {
    const {
      kind,title,body,unlockDate
    } = input || {};

    if (!['note','capsule'].includes(kind)
        || typeof title !== 'string'
        || typeof body !== 'string'
        || !title.trim()
        || title.trim().length>80
        || !body.trim()
        || body.trim().length>2000) {
      fail(400,'Judul atau isi tidak valid.');
    }

    let unlock = null;

    if (kind === 'capsule') {
      const day = today();

      const max = new Date(
        Date.parse(day) + 365*86400000
      ).toISOString().slice(0,10);

      if (typeof unlockDate !== 'string'
          || !/^\d{4}-\d{2}-\d{2}$/.test(unlockDate)
          || !Number.isFinite(Date.parse(unlockDate))
          || new Date(unlockDate).toISOString()
            .slice(0,10) !== unlockDate
          || unlockDate <= day
          || unlockDate > max) {
        fail(400,'Tanggal buka harus 1–365 hari ke depan (WIB).');
      }

      unlock = unlockDate;
    }

    return atomic(() => {
      const {pair,session} = pairFor(user,id);

      if (!session?.a_ok || !session?.b_ok) {
        fail(403,'Kedua partner harus setuju.');
      }

      const count = one(`
        SELECT COUNT(*) AS n
        FROM v34_journal_entries
        WHERE pair_id=?
      `,pair.id).n;

      if (count >= 100) {
        fail(409,'Journal penuh (100 catatan).');
      }

      const result = run(`
        INSERT INTO v34_journal_entries (
          pair_id,author_id,kind,title,body,
          unlock_date,streak,created_at
        ) VALUES(?,?,?,?,?,?,?,?)
      `,
        pair.id,user.uid,kind,
        title.trim(),body.trim(),unlock,
        pair.streak || 0,Date.now()
      );

      return {id:Number(result.lastInsertRowid)};
    });
  }

  function remove(user,id,entryId) {
    return atomic(() => {
      const {pair,session} = pairFor(user,id);

      if (!session) {
        fail(404,'Catatan tidak ditemukan.');
      }

      const result = run(`
        DELETE FROM v34_journal_entries
        WHERE pair_id=? AND id=? AND author_id=?
      `,pair.id,integer(entryId),user.uid);

      if (!result.changes) {
        fail(404,'Catatan tidak ditemukan.');
      }

      return {ok:true};
    });
  }

  return {
    actor,list,state,consent,add,remove
  };
}
