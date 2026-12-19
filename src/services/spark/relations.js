const norm = value => String(value ?? '').trim().replace(/^@/, '').toLowerCase();
export class SparkError extends Error {}
function check(ok, message = 'Relasi tidak tersedia. Muat ulang Spark.') {
  if (!ok) throw new SparkError(message);
}

export function blocked(db, a, b) {
  for (const table of ['connection_blocks','avatar_social_blocks','studio_gift_blocks','post_blocks']) {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)) continue;
    if (db.prepare('SELECT 1 FROM '+table+' WHERE (user_id=? AND blocked_id=?) OR (user_id=? AND blocked_id=?)')
      .get(a,b,b,a)) return true;
  }
  return false;
}

function pet(body) {
  const input = body.style || {};
  const style = {};
  function clean(value, limit = 40) {
    check(typeof value === 'string' && value.length <= limit &&
      !/[<>&"'`\\\x00-\x1f]/.test(value), 'Nama atau aksesori tidak valid.');
    return value.trim();
  }
  for (const key of ['theme','outfit','head','face','emo']) {
    if (input[key] != null) style[key] = clean(input[key]);
  }
  style.nm = clean(body.petName ?? input.nm ?? '',14);
  const extra = input.extra ?? [];
  check(Array.isArray(extra) && extra.length <= 32);
  style.extra = extra.map(x => clean(x));
  return style;
}

export function relations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS v34_pairs(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      a_id TEXT NOT NULL, b_id TEXT NOT NULL CHECK(a_id<>b_id),
      user1 TEXT NOT NULL, user2 TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending','paired','ended')),
      pet_name TEXT DEFAULT '', pet_style TEXT DEFAULT '{}',
      created_at INTEGER NOT NULL, paired_at INTEGER, ended_at INTEGER
    );
    -- Keep old journal links from selecting a new pair with the same number.
    INSERT INTO sqlite_sequence(name,seq)
      SELECT 'v34_pairs',coalesce((SELECT max(id) FROM spark_pairs),0)
      WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name='v34_pairs');
    CREATE UNIQUE INDEX IF NOT EXISTS v34_unique ON v34_pairs(min(a_id,b_id),max(a_id,b_id))
      WHERE status IN ('pending','paired');
    CREATE INDEX IF NOT EXISTS v34_sender ON v34_pairs(a_id,created_at);
    CREATE INDEX IF NOT EXISTS v34_receiver ON v34_pairs(b_id,status);
  `);
  const account = db.prepare('SELECT id,is_frozen FROM users WHERE lower(username)=? LIMIT 2');
  function resolve(name) {
    if (!/^[a-z0-9_]{1,32}$/.test(name)) return null;
    const rows = account.all(name);
    return rows.length === 1 && !Number(rows[0].is_frozen) ? String(rows[0].id) : null;
  }
  function run(req, body) {
    const me = norm(req.tgUser?.username);
    const uid = String(req.tgUser?.id ?? '');
    check(uid && uid === String(req.dbUser?.id) && resolve(me) === uid,
      'Cek username Telegram dan buka ulang PunkID.');
    if (body) {
      const type = body.type;
      const incoming = ['SPARK_INVITE_ACCEPT','SPARK_INVITE_DECLINE'].includes(type);
      const name = norm(incoming ? body.fromUsername : body.targetUsername);
      const peer = resolve(name);
      check(peer && peer !== uid);
      const row = db.prepare(`SELECT * FROM v34_pairs WHERE status IN ('pending','paired')
        AND ((a_id=? AND b_id=?) OR (a_id=? AND b_id=?))`).get(uid,peer,peer,uid);
      const now = Date.now();
      if (!['SPARK_INVITE_CANCEL','SPARK_INVITE_DECLINE','SPARK_UNPAIR'].includes(type)) {
        check(!blocked(db,uid,peer));
      }
      if (type === 'SPARK_INVITE_SEND') {
        check(!row,'Ajakan atau relasi sudah ada.');
        check(db.prepare('SELECT count(*) n FROM v34_pairs WHERE a_id=? AND created_at>=?')
          .get(uid,now-60000).n < 10,'Tunggu sebentar sebelum mengajak lagi.');
        db.prepare("INSERT INTO v34_pairs(a_id,b_id,user1,user2,status,created_at) VALUES(?,?,?,?,'pending',?)")
          .run(uid,peer,me,name,now);
      } else {
        check(row && resolve(row.user1) === row.a_id && resolve(row.user2) === row.b_id);
        if (incoming || type === 'SPARK_INVITE_CANCEL') {
          check(row.status === 'pending' && (incoming ? row.b_id : row.a_id) === uid);
        } else check(row.status === 'paired');
        switch (type) {
          case 'SPARK_INVITE_ACCEPT':
            db.prepare("UPDATE v34_pairs SET status='paired',paired_at=? WHERE id=?").run(now,row.id);
            break;
          case 'SPARK_INVITE_DECLINE':
          case 'SPARK_INVITE_CANCEL':
          case 'SPARK_UNPAIR':
            db.prepare("UPDATE v34_pairs SET status='ended',ended_at=? WHERE id=?").run(now,row.id);
            break;
          case 'SPARK_UPDATE_STYLE': {
            const style = pet(body);
            db.prepare('UPDATE v34_pairs SET pet_name=?,pet_style=? WHERE id=?')
              .run(style.nm,JSON.stringify(style),row.id);
            break;
          }
          default: throw new SparkError('Aksi Spark sudah tidak tersedia.');
        }
      }
    }
    const sparkBuddies = [];
    for (const p of db.prepare(`SELECT * FROM v34_pairs WHERE (a_id=? OR b_id=?)
      AND status IN ('pending','paired') ORDER BY id DESC`).all(uid,uid)) {
      if (resolve(p.user1)!==p.a_id || resolve(p.user2)!==p.b_id || blocked(db,p.a_id,p.b_id)) continue;
      const first = p.a_id === uid;
      if (p.status === 'paired') sparkBuddies.push({status:'paired',partnerUsername:first?p.user2:p.user1,
        pairedAt:p.paired_at,petName:p.pet_name,petStyle:JSON.parse(p.pet_style),xp:0});
      else sparkBuddies.push(first ? {status:'outgoing',targetUsername:p.user2}
        : {status:'incoming',fromUsername:p.user1});
    }
    return {ok:true,sparkBuddies,sparkBuddy:sparkBuddies[0]??null,maxSlots:null,nextSlotPrice:null};
  }
  const tx = db.transaction(run);
  return {status:req=>tx(req), action:req=>tx.immediate(req,req.body || {})};
}
