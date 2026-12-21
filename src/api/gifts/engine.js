import crypto from 'node:crypto';
import {GIFTS,WRAPS,giftById,wrapById} from './catalog.js';

export function createGiftEngine(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS studio_gift_deliveries(
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      recipient_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      wrap_id TEXT NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL,
      request_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      opened_at INTEGER,
      inventory_id INTEGER,
      UNIQUE(sender_id,request_id),
      CHECK(sender_id<>recipient_id),
      CHECK(price>=0)
    );

    CREATE INDEX IF NOT EXISTS studio_gift_recipient
      ON studio_gift_deliveries(recipient_id,created_at);

    CREATE TABLE IF NOT EXISTS studio_gift_settings(
      user_id TEXT PRIMARY KEY,
      receiving INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS studio_gift_blocks(
      user_id TEXT NOT NULL,
      blocked_id TEXT NOT NULL,
      PRIMARY KEY(user_id,blocked_id)
    );
  `);

  const member=id=>db.prepare(`
    SELECT id,name,psc,is_frozen
    FROM users WHERE id=?
  `).get(id);

  const active=id=>{
    const u=member(id);

    return u&&Number(u.is_frozen)!==1?u:null;
  };

  const blocked=(a,b)=>Boolean(db.prepare(`
    SELECT 1 FROM studio_gift_blocks
    WHERE (user_id=? AND blocked_id=?)
       OR (user_id=? AND blocked_id=?)
  `).get(a,b,b,a));

  const receiving=id=>
    db.prepare(`
      SELECT receiving FROM studio_gift_settings
      WHERE user_id=?
    `).get(id)?.receiving!==0;

  function error(message,status=400){
    const e=new Error(message);
    e.status=status;
    throw e;
  }

  function view(row,uid){
    const incoming=row.recipient_id===uid;
    const peerId=incoming?row.sender_id:row.recipient_id;
    const revealed=!incoming||row.opened_at!==null;

    return {
      id:row.id,
      direction:incoming?'incoming':'outgoing',
      peer:{
        id:peerId,
        name:member(peerId)?.name||'Member'
      },
      item:revealed?giftById(row.item_id):null,
      message:revealed?row.message:null,
      wrap:wrapById(row.wrap_id),
      openedAt:row.opened_at,
      createdAt:row.created_at,
      price:incoming?null:row.price
    };
  }

  const send=db.transaction((uid,payload)=>{
    const peer=payload.peerId;
    const requestId=payload.requestId;

    if(typeof peer!=='string'||
       peer.length>64||
       peer===uid||
       typeof requestId!=='string'||
       !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)){
      error('Permintaan tidak valid.');
    }

    const item=giftById(payload.itemId);
    const wrap=wrapById(payload.wrapId);

    const message=payload.message??'';

    if(!item||!wrap||
       typeof message!=='string'||
       message.length>240){
      error('Hadiah atau pesan tidak valid.');
    }

    const sender=active(uid);

    if(!sender)error('Akun dibatasi.',403);

    const previous=db.prepare(`
      SELECT * FROM studio_gift_deliveries
      WHERE sender_id=? AND request_id=?
    `).get(uid,requestId);

    if(previous){
      if(previous.recipient_id!==peer||
         previous.item_id!==item.id||
         previous.wrap_id!==wrap.id||
         previous.message!==message.trim()){
        error('Request ID sudah digunakan.',409);
      }

      return {
        duplicate:true,
        item:view(previous,uid),
        balance:sender.psc
      };
    }

    if(!active(peer)||blocked(uid,peer)||!receiving(peer)){
      error('Member tidak menerima hadiah.');
    }

    const now=Date.now();

    const count=db.prepare(`
      SELECT COUNT(*) n
      FROM studio_gift_deliveries
      WHERE sender_id=? AND created_at>?
    `).get(uid,now-86400000).n;

    if(count>=15){
      error('Maksimal 15 hadiah per hari.',429);
    }

    const total=item.price+wrap.price;

    const debit=db.prepare(`
      UPDATE users SET psc=psc-?
      WHERE id=? AND psc>=?
      AND COALESCE(is_frozen,0)=0
    `).run(total,uid,total);

    if(debit.changes!==1){
      error('PSC tidak cukup.');
    }

    const id=crypto.randomUUID();

    db.prepare(`
      INSERT INTO studio_gift_deliveries
      (id,sender_id,recipient_id,item_id,wrap_id,
       message,price,request_id,created_at)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(
      id,uid,peer,item.id,wrap.id,
      message.trim(),total,requestId,now
    );

    db.prepare(`
      INSERT INTO transactions
      (user_id,type,amount,note,created_at)
      VALUES (?,?,?,?,?)
    `).run(
      uid,'studio_gift_send',-total,item.name,now
    );

    const row=db.prepare(`
      SELECT * FROM studio_gift_deliveries WHERE id=?
    `).get(id);

    return {
      duplicate:false,
      item:view(row,uid),
      balance:member(uid).psc
    };
  });

  const open=db.transaction((uid,id)=>{
    if(!active(uid))error('Akun dibatasi.',403);

    const row=db.prepare(`
      SELECT * FROM studio_gift_deliveries
      WHERE id=? AND recipient_id=?
    `).get(id,uid);

    if(!row)error('Hadiah tidak ditemukan.',404);

    if(row.opened_at!==null){
      return {
        duplicate:true,
        item:view(row,uid)
      };
    }

    const item=giftById(row.item_id);

    if(!item)error('Item tidak tersedia.',409);

    const now=Date.now();

    // Reuse existing inventory and gift pin item IDs.
    const inserted=db.prepare(`
      INSERT INTO inventory
      (user_id,item_id,acquired_at)
      VALUES (?,?,?)
    `).run(uid,item.id,now);

    const changed=db.prepare(`
      UPDATE studio_gift_deliveries
      SET opened_at=?,inventory_id=?
      WHERE id=? AND opened_at IS NULL
    `).run(now,Number(inserted.lastInsertRowid),id);

    if(changed.changes!==1){
      error('Hadiah sudah dibuka.',409);
    }

    return {
      duplicate:false,
      item:view({
        ...row,opened_at:now
      },uid)
    };
  });

  function list(uid){
    const rows=db.prepare(`
      SELECT * FROM studio_gift_deliveries
      WHERE recipient_id=? OR sender_id=?
      ORDER BY
        CASE WHEN recipient_id=? AND opened_at IS NULL
          THEN 0 ELSE 1 END,
        created_at DESC
      LIMIT 150
    `).all(uid,uid,uid);

    return {
      items:rows.map(row=>view(row,uid)),
      receiving:receiving(uid),
      blocks:db.prepare(`
        SELECT blocked_id FROM studio_gift_blocks
        WHERE user_id=?
      `).all(uid).map(r=>r.blocked_id),
      unopened:db.prepare(`
        SELECT COUNT(*) n
        FROM studio_gift_deliveries
        WHERE recipient_id=? AND opened_at IS NULL
      `).get(uid).n
    };
  }

  function receipt(uid, requestId){
    if(typeof requestId!=='string'||!/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)){
      error('Permintaan tidak valid.');
    }
    const sender=active(uid);
    if(!sender)error('Akun dibatasi.',403);
    const row=db.prepare('SELECT * FROM studio_gift_deliveries WHERE sender_id=? AND request_id=?').get(uid,requestId);
    return row?{item:view(row,uid),balance:sender.psc}:{item:null,balance:sender.psc};
  }

  function settings(uid,value){
    if(typeof value!=='boolean'){
      error('Pengaturan tidak valid.');
    }

    db.prepare(`
      INSERT INTO studio_gift_settings
      VALUES (?,?)
      ON CONFLICT(user_id) DO UPDATE
      SET receiving=excluded.receiving
    `).run(uid,value?1:0);
  }

  function block(uid,peer,action){
    if(typeof peer!=='string'||
       peer.length>64||
       uid===peer||
       !['block','unblock'].includes(action)){
      error('Permintaan tidak valid.');
    }

    if(action==='block'){
      if(!member(peer))error('Member tidak ditemukan.');

      db.prepare(`
        INSERT OR IGNORE INTO studio_gift_blocks
        VALUES (?,?)
      `).run(uid,peer);
    }else{
      db.prepare(`
        DELETE FROM studio_gift_blocks
        WHERE user_id=? AND blocked_id=?
      `).run(uid,peer);
    }
  }

  return {
    send:(uid,p)=>send.immediate(uid,p),
    open:(uid,id)=>open.immediate(uid,id),
    list,receipt,settings,block,active,
    catalog:()=>({items:GIFTS,wraps:WRAPS})
  };
}
