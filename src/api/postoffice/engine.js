import crypto from 'node:crypto';
import {STATIONERY,stationery} from './catalog.js';

export function createPostOffice(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS post_letters(
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      recipient_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      stationery_id TEXT NOT NULL,
      reply_to TEXT NOT NULL DEFAULT '',
      request_id TEXT NOT NULL,
      price INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      opened_at INTEGER,
      UNIQUE(sender_id,request_id),
      CHECK(sender_id<>recipient_id),
      CHECK(price>=0)
    );

    CREATE INDEX IF NOT EXISTS post_recipient
      ON post_letters(recipient_id,created_at);

    CREATE INDEX IF NOT EXISTS post_sender
      ON post_letters(sender_id,created_at);

    CREATE TABLE IF NOT EXISTS post_archive(
      user_id TEXT NOT NULL,
      letter_id TEXT NOT NULL,
      PRIMARY KEY(user_id,letter_id)
    );

    CREATE TABLE IF NOT EXISTS post_settings(
      user_id TEXT PRIMARY KEY,
      receiving INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS post_blocks(
      user_id TEXT NOT NULL,
      blocked_id TEXT NOT NULL,
      PRIMARY KEY(user_id,blocked_id)
    );

    CREATE TABLE IF NOT EXISTS post_attempts(
      user_id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL,
      content_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS post_drafts(
      user_id TEXT PRIMARY KEY,
      content_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  function fail(message,status=400){
    throw Object.assign(new Error(message),{status});
  }

  const member=id=>db.prepare(`
    SELECT id,name,psc,is_frozen FROM users WHERE id=?
  `).get(id);

  const active=id=>{
    const u=member(id);
    return u&&Number(u.is_frozen)!==1?u:null;
  };

  function requireActive(uid){
    if(!active(uid))fail('Akun dibatasi.',403);
  }

  const receiving=id=>db.prepare(`
    SELECT receiving FROM post_settings WHERE user_id=?
  `).get(id)?.receiving!==0;

  const letter=id=>db.prepare(`
    SELECT * FROM post_letters WHERE id=?
  `).get(id);

  const participant=(r,id)=>r&&(
    r.sender_id===id||r.recipient_id===id
  );

  function blocked(a,b){
    for(const table of [
      'post_blocks',
      'studio_gift_blocks',
      'avatar_social_blocks'
    ]){
      const exists=db.prepare(`
        SELECT 1 FROM sqlite_master
        WHERE type='table' AND name=?
      `).get(table);

      if(!exists)continue;

      if(db.prepare(`
        SELECT 1 FROM ${table}
        WHERE (user_id=? AND blocked_id=?)
           OR (user_id=? AND blocked_id=?)
      `).get(a,b,b,a))return true;
    }

    return false;
  }

  function view(row,uid,full=false){
    const incoming=row.recipient_id===uid;
    const peer=incoming?row.sender_id:row.recipient_id;

    return {
      id:row.id,
      direction:incoming?'incoming':'outgoing',
      peer:{id:peer,name:member(peer)?.name||'Member'},
      subject:row.subject,
      body:full&&(!incoming||row.opened_at!==null)
        ?row.body:null,
      stationery:stationery(row.stationery_id),
      replyTo:row.reply_to,
      createdAt:row.created_at,
      openedAt:row.opened_at,
      archived:Boolean(db.prepare(`
        SELECT 1 FROM post_archive
        WHERE user_id=? AND letter_id=?
      `).get(uid,row.id)),
      price:incoming?null:row.price
    };
  }

  function clean(p={}){
    const {
      peerId='',subject='',body='',
      stationeryId='classic',replyTo=''
    }=p;

    if(typeof peerId!=='string'||peerId.length>64||
       typeof subject!=='string'||subject.length>80||
       typeof body!=='string'||body.length>3000||
       typeof replyTo!=='string'||replyTo.length>64||
       !stationery(stationeryId)){
      fail('Isi surat tidak valid.');
    }

    return {
      peerId,subject:subject.trim(),body:body.trim(),
      stationeryId,replyTo
    };
  }

  const attemptRow=uid=>db.prepare('SELECT * FROM post_attempts WHERE user_id=?').get(uid);
  const receiptRow=(uid,key)=>db.prepare(
    'SELECT * FROM post_letters WHERE sender_id=? AND request_id=?'
  ).get(uid,key);
  const validKey=key=>typeof key==='string'&&/^[a-zA-Z0-9_-]{16,100}$/.test(key);

  function sendLetter(uid,payload,keepDraft=false){
    requireActive(uid);

    const p=clean(payload);
    const key=payload.requestId;

    if(!validKey(key)){
      fail('Request ID tidak valid.');
    }

    if(!p.subject||!p.body||p.peerId===uid){
      fail('Lengkapi surat dan penerima.');
    }

    const old=db.prepare(`
      SELECT * FROM post_letters
      WHERE sender_id=? AND request_id=?
    `).get(uid,key);

    if(old){
      if(old.recipient_id!==p.peerId||
         old.subject!==p.subject||
         old.body!==p.body||
         old.stationery_id!==p.stationeryId||
         old.reply_to!==p.replyTo){
        fail('Request ID sudah digunakan.',409);
      }

      return {
        duplicate:true,
        item:view(old,uid,true),
        balance:member(uid).psc
      };
    }

    if(!active(p.peerId)||
       blocked(uid,p.peerId)||
       !receiving(p.peerId)){
      fail('Member tidak menerima surat.');
    }

    if(p.replyTo){
      const parent=letter(p.replyTo);

      if(!participant(parent,uid)||
         !participant(parent,p.peerId)){
        fail('Surat balasan tidak valid.');
      }
    }

    const now=Date.now();

    const daily=db.prepare(`
      SELECT COUNT(*) n FROM post_letters
      WHERE sender_id=? AND created_at>?
    `).get(uid,now-86400000).n;

    const pair=db.prepare(`
      SELECT COUNT(*) n FROM post_letters
      WHERE sender_id=? AND recipient_id=?
      AND created_at>?
    `).get(uid,p.peerId,now-3600000).n;

    if(daily>=20||pair>=5){
      fail('Batas pengiriman surat tercapai.',429);
    }

    const paper=stationery(p.stationeryId);

    if(paper.price){
      const debit=db.prepare(`
        UPDATE users SET psc=psc-?
        WHERE id=? AND psc>=?
        AND COALESCE(is_frozen,0)=0
      `).run(paper.price,uid,paper.price);

      if(debit.changes!==1)fail('PSC tidak cukup.');

      db.prepare(`
        INSERT INTO transactions
        (user_id,type,amount,note,created_at)
        VALUES (?,?,?,?,?)
      `).run(uid,'post_stationery',-paper.price,paper.name,now);
    }

    const id=crypto.randomUUID();

    db.prepare(`
      INSERT INTO post_letters(
        id,sender_id,recipient_id,subject,body,
        stationery_id,reply_to,request_id,price,created_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?)
    `).run(
      id,uid,p.peerId,p.subject,p.body,
      paper.id,p.replyTo,key,paper.price,now
    );

    if(!keepDraft)db.prepare('DELETE FROM post_drafts WHERE user_id=?').run(uid);

    return {
      duplicate:false,
      item:view(letter(id),uid,true),
      balance:member(uid).psc
    };
  }

  const send=db.transaction(sendLetter);

  function attempt(uid){
    requireActive(uid);
    const a=attemptRow(uid);
    if(!a)return null;
    const receipt=receiptRow(uid,a.request_id);
    if(receipt)return {
      state:'sent',requestId:a.request_id,id:receipt.id,balance:member(uid).psc
    };
    const p=JSON.parse(a.content_json);
    const current=draft(uid);
    return {
      state:'pending',requestId:a.request_id,
      subject:p.subject,recipient:member(p.peerId)?.name||'Warga',
      price:stationery(p.stationeryId).price,
      replacesDraft:Boolean(current&&JSON.stringify(current)!==a.content_json)
    };
  }

  const prepareAttempt=db.transaction((uid,payload)=>{
    requireActive(uid);
    const p=clean(payload),key=payload.requestId;
    if(!validKey(key))fail('Request ID tidak valid.');
    if(!p.peerId||p.peerId===uid||!p.subject||!p.body)fail('Lengkapi surat dan penerima.');
    const old=attemptRow(uid);
    if(old){
      if(old.request_id!==key||old.content_json!==JSON.stringify(p))fail('Periksa kiriman sebelumnya dulu.',409);
      return attempt(uid);
    }
    if(receiptRow(uid,key))fail('Request ID sudah digunakan.',409);
    // Keep an unrelated user draft. Remove only the identical draft on delivery.
    db.prepare('INSERT INTO post_attempts VALUES (?,?,?)').run(uid,key,JSON.stringify(p));
    return attempt(uid);
  });

  const sendAttempt=db.transaction((uid,key)=>{
    requireActive(uid);
    if(!validKey(key))fail('Request ID tidak valid.');
    const a=attemptRow(uid);
    if(!a||a.request_id!==key)fail('Kiriman ini tidak lagi menunggu.',409);
    const seen=attempt(uid);
    if(seen.state==='sent')return seen;
    const result=sendLetter(uid,{...JSON.parse(a.content_json),requestId:key},true);
    if(!result.duplicate){
      db.prepare('DELETE FROM post_drafts WHERE user_id=? AND content_json=?').run(uid,a.content_json);
      db.prepare("UPDATE post_attempts SET content_json='' WHERE user_id=? AND request_id=?").run(uid,key);
    }
    return {state:'sent',requestId:key,id:result.item.id,balance:result.balance};
  });

  const finishAttempt=db.transaction((uid,key,action,replaceDraft=false)=>{
    requireActive(uid);
    if(!validKey(key)||!['ack','edit'].includes(action))fail('Permintaan tidak valid.');
    const a=attemptRow(uid);
    if(!a||a.request_id!==key)return {state:'changed'};
    const found=attempt(uid);
    if(found.state==='sent'&&action==='edit')return found;
    if(found.state==='pending'&&action==='ack')return found;
    if(action==='edit'){
      const current=draft(uid);
      const body=JSON.parse(a.content_json);
      if(current&&JSON.stringify(current)!==a.content_json&&replaceDraft!==true)fail('Ada draf lain. Kiriman ini tetap disimpan.',409);
      saveDraft(uid,body);
    }
    db.prepare('DELETE FROM post_attempts WHERE user_id=? AND request_id=?').run(uid,key);
    return {state:action==='edit'?'draft':'done'};
  });

  const open=db.transaction((uid,id)=>{
    requireActive(uid);

    const row=letter(id);

    if(!participant(row,uid)){
      fail('Surat tidak ditemukan.',404);
    }

    if(row.recipient_id===uid&&row.opened_at===null){
      db.prepare(`
        UPDATE post_letters SET opened_at=?
        WHERE id=? AND opened_at IS NULL
      `).run(Date.now(),id);
    }

    return view(letter(id),uid,true);
  });

  function list(uid,offset=0){
    requireActive(uid);

    offset=Math.max(0,Math.min(100000,Math.floor(Number(offset)||0)));

    const rows=db.prepare(`
      SELECT * FROM post_letters
      WHERE sender_id=? OR recipient_id=?
      ORDER BY created_at DESC,id DESC
      LIMIT 51 OFFSET ?
    `).all(uid,uid,offset);

    return {
      items:rows.slice(0,50).map(r=>view(r,uid)),
      nextOffset:rows.length>50?offset+50:null,
      receiving:receiving(uid),
      blocks:db.prepare(`
        SELECT blocked_id FROM post_blocks WHERE user_id=?
      `).all(uid).map(r=>r.blocked_id),
      unread:db.prepare(`
        SELECT COUNT(*) n FROM post_letters
        WHERE recipient_id=? AND opened_at IS NULL
      `).get(uid).n
    };
  }

  function archive(uid,id,value){
    requireActive(uid);

    if(!participant(letter(id),uid)){
      fail('Surat tidak ditemukan.',404);
    }

    if(typeof value!=='boolean')fail('Pengaturan tidak valid.');

    if(value){
      db.prepare(`
        INSERT OR IGNORE INTO post_archive VALUES (?,?)
      `).run(uid,id);
    }else{
      db.prepare(`
        DELETE FROM post_archive WHERE user_id=? AND letter_id=?
      `).run(uid,id);
    }
  }

  function settings(uid,value){
    requireActive(uid);

    if(typeof value!=='boolean')fail('Pengaturan tidak valid.');

    db.prepare(`
      INSERT INTO post_settings VALUES (?,?)
      ON CONFLICT(user_id) DO UPDATE
      SET receiving=excluded.receiving
    `).run(uid,value?1:0);
  }

  function block(uid,peer,action){
    requireActive(uid);

    if(typeof peer!=='string'||peer.length>64||
       uid===peer||!['block','unblock'].includes(action)){
      fail('Permintaan tidak valid.');
    }

    if(action==='block'){
      if(!member(peer))fail('Member tidak ditemukan.');

      db.prepare(`
        INSERT OR IGNORE INTO post_blocks VALUES (?,?)
      `).run(uid,peer);
    }else{
      db.prepare(`
        DELETE FROM post_blocks WHERE user_id=? AND blocked_id=?
      `).run(uid,peer);
    }
  }

  function draft(uid){
    requireActive(uid);

    const row=db.prepare(`
      SELECT content_json FROM post_drafts WHERE user_id=?
    `).get(uid);

    return row?JSON.parse(row.content_json):null;
  }

  function saveDraft(uid,p){
    requireActive(uid);

    db.prepare(`
      INSERT INTO post_drafts VALUES (?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET
      content_json=excluded.content_json,
      updated_at=excluded.updated_at
    `).run(uid,JSON.stringify(clean(p)),Date.now());
  }

  return {
    active,list,archive,settings,block,draft,saveDraft,attempt,
    prepareAttempt:(uid,p)=>prepareAttempt.immediate(uid,p),
    sendAttempt:(uid,key)=>sendAttempt.immediate(uid,key),
    finishAttempt:(uid,key,action,replace)=>finishAttempt.immediate(uid,key,action,replace),
    catalog:()=>STATIONERY,
    send:(uid,p)=>send.immediate(uid,p),
    open:(uid,id)=>open.immediate(uid,id)
  };
}
