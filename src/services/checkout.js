import {blocked} from './spark/relations.js';

export function initCheckout(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS v34_requests(
    actor TEXT NOT NULL, operation TEXT NOT NULL, token TEXT NOT NULL,
    created_at INTEGER NOT NULL, PRIMARY KEY(actor,operation,token)
  )`);
}

export function reserve(db,req,amount,item,qty,recipient) {
  const uid = req.dbUser.id;
  const token = req.get('Idempotency-Key') ?? req.body?.requestId;
  if (token != null) {
    if (typeof token !== 'string' || !/^[a-zA-Z0-9_.:-]{1,128}$/.test(token)) throw Error('token');
    db.prepare('INSERT INTO v34_requests VALUES(?,?,?,?)')
      .run(String(uid),req.route.path,token,Date.now());
  }
  if (!Number.isSafeInteger(amount) || amount < 0) throw Error('amount');
  if (recipient) {
    const rows = db.prepare('SELECT id,is_frozen FROM users WHERE lower(username)=lower(?) LIMIT 2')
      .all(recipient.username);
    if (rows.length !== 1 || rows[0].id !== recipient.id || Number(rows[0].is_frozen)
      || blocked(db,uid,recipient.id) ||
      db.prepare('SELECT receiving FROM studio_gift_settings WHERE user_id=?').get(recipient.id)?.receiving===0)
      throw Error('recipient');
  }
  if (item) {
    const current = db.prepare('SELECT * FROM items WHERE id=?').get(item.id);
    if (!current || Number(current.is_archived) || current.type !== item.type ||
        current.price !== item.price || !Number.isSafeInteger(item.price) || item.price < 0 ||
        !Number.isSafeInteger(qty) || qty < 1 || qty*item.price !== amount) throw Error('item');
    if (current.stock != null && current.stock !== -1) {
      if (db.prepare('UPDATE items SET stock=stock-? WHERE id=? AND stock>=?')
        .run(qty,item.id,qty).changes !== 1) throw Error('stock');
    }
  }
  const cred = recipient ? 3 : item ? 0 : 5;
  if (db.prepare(`UPDATE users SET psc=psc-?, cred=coalesce(cred,0)+?,
    has_shared=CASE WHEN ?>0 THEN 1 ELSE has_shared END
    WHERE id=? AND psc>=? AND coalesce(is_frozen,0)=0`)
    .run(amount,cred,cred,uid,amount).changes !== 1) throw Error('balance');
}
