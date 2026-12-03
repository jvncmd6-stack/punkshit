import {Router} from 'express';
import crypto from 'node:crypto';
import {db,addAuditLog} from '../../database/db.js';
import {requireUser} from '../../middlewares/authTma.js';
export const commissionRouter=Router();
db.exec(`
  CREATE TABLE IF NOT EXISTS warga_commissions (
    id TEXT PRIMARY KEY,
    buyer_id TEXT NOT NULL,
    seller_id TEXT NOT NULL,
    title TEXT NOT NULL,
    brief TEXT NOT NULL,
    price INTEGER NOT NULL DEFAULT 0,
    deadline INTEGER NOT NULL DEFAULT 0,
    revision_limit INTEGER NOT NULL DEFAULT 2,
    revision_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'requested',
    escrow INTEGER NOT NULL DEFAULT 0,
    delivery TEXT NOT NULL DEFAULT '',
    dispute TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS warga_commission_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    action TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS warga_commission_reviews (
    order_id TEXT PRIMARY KEY,
    buyer_id TEXT NOT NULL,
    seller_id TEXT NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_commission_buyer
    ON warga_commissions(buyer_id,created_at);
  CREATE INDEX IF NOT EXISTS idx_commission_seller
    ON warga_commissions(seller_id,created_at);
  CREATE INDEX IF NOT EXISTS idx_commission_status
    ON warga_commissions(status,updated_at);
  CREATE INDEX IF NOT EXISTS idx_commission_logs
    ON warga_commission_logs(order_id,id);
`);
const route='/warga-market/commission';
function fail(status,error){
  const e=new Error(error);
  e.status=status;
  throw e;
}
function text(value,max,min=0){
  if(typeof value!=='string'){
    if(min===0 && value==null)return '';
    fail(400,'Teks tidak valid.');
  }
  const v=value.trim();
  if(v.length<min || v.length>max){
    fail(400,'Panjang teks tidak valid.');
  }
  return v;
}
function integer(v,min,max){
  if(!Number.isInteger(v) || v<min || v>max){
    fail(400,'Nominal atau batas tidak valid.');
  }
  return v;
}
function user(id){
  return db.prepare(`
    SELECT id,name,username,psc,role,is_frozen
    FROM users WHERE id=?
  `).get(id);
}
function eligible(id){
  const u=user(id);
  if(!u || Number(u.is_frozen)===1){
    fail(403,'Akun tidak tersedia atau dibatasi.');
  }
  return u;
}
function staff(id){
  const u=user(id);
  return u && ['owner','admin'].includes(u.role)
    && Number(u.is_frozen)!==1;
}
function log(id,uid,action,note=''){
  db.prepare(`
    INSERT INTO warga_commission_logs
    (order_id,actor_id,action,note,created_at)
    VALUES (?,?,?,?,?)
  `).run(id,uid,action,note,Date.now());
}
function order(id){
  const o=db.prepare(`
    SELECT * FROM warga_commissions WHERE id=?
  `).get(id);
  if(!o)fail(404,'Pesanan tidak ditemukan.');
  return o;
}
function participant(o,uid){
  return String(o.buyer_id)===uid ||
    String(o.seller_id)===uid;
}
function update(id,fields){
  const keys=Object.keys(fields);
  db.prepare(`
    UPDATE warga_commissions
    SET ${keys.map(k=>k+'=?').join(',')},
        updated_at=?
    WHERE id=?
  `).run(...Object.values(fields),Date.now(),id);
}
function ledger(uid,type,amount,note){
  db.prepare(`
    INSERT INTO transactions
    (user_id,type,amount,note,created_at)
    VALUES (?,?,?,?,?)
  `).run(uid,type,amount,note,Date.now());
}
function credit(uid,amount){
  const result=db.prepare(`
    UPDATE users SET psc=COALESCE(psc,0)+?
    WHERE id=?
  `).run(amount,uid);
  if(result.changes!==1){
    fail(409,'Akun tujuan tidak tersedia.');
  }
}
function settle(o,actor,refund=false){
  if(o.escrow<=0 || o.escrow!==o.price){
    fail(409,'Escrow tidak valid.');
  }
  if(refund){
    credit(o.buyer_id,o.escrow);
    ledger(
      o.buyer_id,'commission_refund',
      o.escrow,'Refund '+o.id
    );
    update(o.id,{
      escrow:0,status:'refunded'
    });
    log(o.id,actor,'refunded');
  }else{
    const fee=Math.floor(o.escrow*0.05);
    const net=o.escrow-fee;
    credit(o.seller_id,net);
    ledger(
      o.seller_id,'commission_income',
      net,'Commission '+o.id
    );
    update(o.id,{
      escrow:0,status:'completed'
    });
    log(o.id,actor,'completed');
  }
}
function handle(fn){
  return (req,res)=>{
    try{
      const uid=String(req.dbUser.id);
      const result=fn(req,uid);
      res.json(result);
    }catch(e){
      if(!e.status)console.error('[Commission]',e.message);
      res.status(e.status||500).json({
        error:e.status?e.message:'Order operation failed.'
      });
    }
  };
}
commissionRouter.use(route,requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');
  if(!req.dbUser ||
     String(req.dbUser.id)!==String(req.tgUser?.id)){
    return res.status(401).json({error:'Unauthorized'});
  }
  if(req.method!=='GET' && Number(req.dbUser.is_frozen)===1){
    return res.status(403).json({error:'Akun dibatasi.'});
  }
  next();
});
commissionRouter.get(route,handle((req,uid)=>{
  const items=db.prepare(`
    SELECT c.*,
      b.name AS buyer_name,
      s.name AS seller_name,
      r.rating
    FROM warga_commissions c
    LEFT JOIN users b ON b.id=c.buyer_id
    LEFT JOIN users s ON s.id=c.seller_id
    LEFT JOIN warga_commission_reviews r ON r.order_id=c.id
    WHERE c.buyer_id=? OR c.seller_id=?
    ORDER BY
      CASE WHEN c.status IN (
        'completed','refunded','cancelled'
      ) THEN 1 ELSE 0 END,
      c.updated_at DESC
    LIMIT 100
  `).all(uid,uid);
  return {
    userId:uid,
    items,
    isStaff:!!staff(uid)
  };
}));
commissionRouter.post(route+'/create',handle((req,uid)=>{
  const b=req.body||{};
  return db.transaction(()=>{
    eligible(uid);
    const seller=text(b.sellerId,32,1);
    eligible(seller);
    if(uid===seller)fail(400,'Tidak bisa order sendiri.');
    const store=db.prepare(`
      SELECT user_id FROM warga_store_profiles
      WHERE user_id=?
    `).get(seller);
    const product=db.prepare(`
      SELECT id FROM warga_shop_items
      WHERE seller_id=? AND status='open'
      AND stock<>0 LIMIT 1
    `).get(seller);
    if(!store && !product){
      fail(400,'Kreator belum mempunyai toko.');
    }
    const active=db.prepare(`
      SELECT COUNT(*) AS n FROM warga_commissions
      WHERE buyer_id=?
        AND status NOT IN (
          'completed','refunded','cancelled'
        )
    `).get(uid).n;
    if(active>=10){
      fail(400,'Maksimal 10 pesanan aktif.');
    }
    const recent=db.prepare(`
      SELECT COUNT(*) AS n FROM warga_commissions
      WHERE buyer_id=? AND created_at>?
    `).get(uid,Date.now()-86400000).n;
    if(recent>=10)fail(429,'Batas pesanan harian.');
    const id='com_'+crypto.randomUUID();
    const now=Date.now();
    db.prepare(`
      INSERT INTO warga_commissions
      (id,buyer_id,seller_id,title,brief,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?)
    `).run(
      id,uid,seller,
      text(b.title,80,3),
      text(b.brief,1000,10),
      now,now
    );
    log(id,uid,'requested');
    return {ok:true,id};
  }).immediate();
}));
commissionRouter.get(route+'/detail/:id',handle((req,uid)=>{
  const o=order(req.params.id);
  if(!participant(o,uid) && !staff(uid)){
    fail(403,'Tidak punya akses.');
  }
  const logs=db.prepare(`
    SELECT actor_id,action,note,created_at
    FROM warga_commission_logs
    WHERE order_id=? ORDER BY id DESC LIMIT 100
  `).all(o.id);
  return {order:o,logs};
}));
commissionRouter.post(route+'/action',handle((req,uid)=>{
  const b=req.body||{};
  return db.transaction(()=>{
    eligible(uid);
    const o=order(text(b.id,80,1));
    const action=b.action;
    const buyer=String(o.buyer_id)===uid;
    const seller=String(o.seller_id)===uid;
    if(!buyer && !seller){
      fail(403,'Tidak punya akses.');
    }
    const allowed=(condition)=>{
      if(!condition)fail(409,'Status pesanan tidak sesuai.');
    };
    if(action==='quote'){
      allowed(seller &&
        ['requested','quoted'].includes(o.status));
      const price=integer(b.price,1,100000);
      const days=integer(b.days,1,30);
      const revisions=integer(b.revisions,0,5);
      update(o.id,{
        price,
        deadline:days*86400000,
        revision_limit:revisions,
        status:'quoted'
      });
      log(o.id,uid,action,`${price} PSC / ${days} hari`);
    }else if(action==='accept'){
      allowed(buyer && o.status==='quoted' &&
        o.escrow===0 && o.price>0);
      eligible(o.seller_id);
      // Pembeli harus menyetujui penawaran yang sama
      // dengan versi yang sedang tersimpan di server.
      allowed(b.expectedUpdatedAt===o.updated_at);
      const debit=db.prepare(`
        UPDATE users SET psc=psc-?
        WHERE id=? AND psc>=?
          AND COALESCE(is_frozen,0)=0
      `).run(o.price,uid,o.price);
      if(debit.changes!==1){
        fail(400,'Saldo PSC tidak cukup.');
      }
      ledger(uid,'commission_escrow',-o.price,o.id);
      update(o.id,{
        escrow:o.price,
        deadline:Date.now()+o.deadline,
        status:'working'
      });
      log(o.id,uid,action);
    }else if(action==='deliver'){
      allowed(seller &&
        ['working','revision'].includes(o.status) &&
        o.escrow>0);
      update(o.id,{
        delivery:text(b.note,2000,3),
        status:'delivered'
      });
      log(o.id,uid,action);
    }else if(action==='revision'){
      allowed(buyer && o.status==='delivered' &&
        o.revision_count<o.revision_limit);
      const note=text(b.note,1000,3);
      update(o.id,{
        revision_count:o.revision_count+1,
        status:'revision'
      });
      log(o.id,uid,action,note);
    }else if(action==='complete'){
      allowed(buyer && o.status==='delivered');
      settle(o,uid);
    }else if(action==='cancel'){
      allowed(['requested','quoted'].includes(o.status)
        && o.escrow===0);
      update(o.id,{status:'cancelled'});
      log(o.id,uid,action);
    }else if(action==='refund'){
      allowed(seller &&
        ['working','revision','delivered'].includes(o.status));
      settle(o,uid,true);
    }else if(action==='dispute'){
      allowed(['working','revision','delivered']
        .includes(o.status) && o.escrow>0);
      const note=text(b.note,1000,10);
      update(o.id,{
        status:'disputed',
        dispute:note
      });
      log(o.id,uid,action,note);
    }else{
      fail(400,'Action tidak dikenal.');
    }
    return {ok:true,order:order(o.id)};
  }).immediate();
}));
commissionRouter.post(route+'/review',handle((req,uid)=>{
  const b=req.body||{};
  return db.transaction(()=>{
    const o=order(text(b.id,80,1));
    if(String(o.buyer_id)!==uid ||
       o.status!=='completed'){
      fail(403,'Review tidak tersedia.');
    }
    const existing=db.prepare(`
      SELECT order_id FROM warga_commission_reviews
      WHERE order_id=?
    `).get(o.id);
    if(existing)fail(409,'Review sudah dikirim.');
    db.prepare(`
      INSERT INTO warga_commission_reviews
      (order_id,buyer_id,seller_id,rating,comment,created_at)
      VALUES (?,?,?,?,?,?)
    `).run(
      o.id,uid,o.seller_id,
      integer(b.rating,1,5),
      text(b.comment,300),
      Date.now()
    );
    return {ok:true};
  }).immediate();
}));
commissionRouter.get(route+'/disputes',handle((req,uid)=>{
  if(!staff(uid))fail(403,'Admin only.');
  return {items:db.prepare(`
    SELECT * FROM warga_commissions
    WHERE status='disputed'
    ORDER BY updated_at ASC LIMIT 100
  `).all()};
}));
commissionRouter.post(route+'/resolve',handle((req,uid)=>{
  if(!staff(uid))fail(403,'Admin only.');
  const b=req.body||{};
  return db.transaction(()=>{
    const o=order(text(b.id,80,1));
    if(o.status!=='disputed'){
      fail(409,'Sengketa sudah ditangani.');
    }
    if(participant(o,uid)){
      fail(403,'Admin tidak boleh menangani order sendiri.');
    }
    if(!['refund','release'].includes(b.decision)){
      fail(400,'Keputusan tidak valid.');
    }
    const reason=text(b.reason,1000,10);
    settle(o,uid,b.decision==='refund');
    log(o.id,uid,'admin_resolution',reason);
    addAuditLog(
      uid,'COMMISSION_RESOLVE',
      `${o.id}: ${b.decision} - ${reason}`
    );
    return {ok:true};
  }).immediate();
}));
