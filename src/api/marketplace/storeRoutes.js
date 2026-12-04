import {
  withAppearance,mountAppearance
} from './storeAppearance.js';

import {Router} from 'express';
import {db} from '../../database/db.js';
import {requireUser} from '../../middlewares/authTma.js';

export const wargaStoreRouter=Router();

const THEMES=[
  'street','minimal','vintage','pastel','industrial'
];

db.exec(`
  CREATE TABLE IF NOT EXISTS warga_store_profiles (
    user_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    theme TEXT NOT NULL DEFAULT 'street',
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS warga_store_wishlist (
    user_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY(user_id,item_id)
  );
`);

wargaStoreRouter.use('/warga-market',requireUser,(req,res,next)=>{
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

function profile(uid){
  return withAppearance(db.prepare(`
    SELECT u.id,u.name AS owner_name,
      COALESCE(p.name,u.name||' Store') AS name,
      COALESCE(p.bio,'') AS bio,
      COALESCE(p.theme,'street') AS theme
    FROM users u
    LEFT JOIN warga_store_profiles p ON p.user_id=u.id
    WHERE u.id=? AND COALESCE(u.is_frozen,0)=0
  `).get(uid));
}

function products(uid){
  return db.prepare(`
    SELECT id,seller_id,seller_name,seller_username,
      category,title,price,stock,sold_count,
      description,image_url,status,boosted_until,created_at
    FROM warga_shop_items
    WHERE seller_id=? AND status='open' AND stock<>0
    ORDER BY created_at DESC LIMIT 100
  `).all(uid);
}

wargaStoreRouter.get('/warga-market/stores',(req,res)=>{
  const q=String(req.query.q||'').trim().slice(0,50);

  const rows=db.prepare(`
    SELECT u.id,u.name AS owner_name,
      COALESCE(p.name,u.name||' Store') AS name,
      COALESCE(p.bio,'') AS bio,
      COALESCE(p.theme,'street') AS theme,
      COUNT(i.id) AS products
    FROM users u
    LEFT JOIN warga_store_profiles p ON p.user_id=u.id
    LEFT JOIN warga_shop_items i ON i.seller_id=u.id
      AND i.status='open' AND i.stock<>0
    WHERE COALESCE(u.is_frozen,0)=0
      AND (p.user_id IS NOT NULL OR i.id IS NOT NULL)
      AND (
        instr(lower(COALESCE(p.name,u.name)),lower(?))>0
        OR instr(lower(u.name),lower(?))>0
        OR ?=''
      )
    GROUP BY u.id
    ORDER BY COALESCE(p.updated_at,0) DESC
    LIMIT 50
  `).all(q,q,q);

  res.json({items:rows.map(withAppearance)});
});

wargaStoreRouter.get('/warga-market/stores/:id',(req,res)=>{
  const uid=req.params.id;
  const store=profile(uid);

  const listing=products(uid);

  const exists=db.prepare(`
    SELECT user_id FROM warga_store_profiles
    WHERE user_id=?
  `).get(uid);

  if(!store || (!exists && !listing.length)){
    return res.status(404).json({
      error:'Toko tidak tersedia.'
    });
  }

  res.json({store,items:listing});
});

wargaStoreRouter.get('/warga-market/me',(req,res)=>{
  const uid=req.dbUser.id;

  const stats=db.prepare(`
    SELECT COUNT(*) AS orders,
      COALESCE(SUM(price),0) AS gross,
      COALESCE(SUM(price-CAST(price*0.05 AS INTEGER)),0) AS net
    FROM warga_shop_orders
    WHERE seller_id=?
  `).get(uid);

  res.json({
    store:profile(uid),
    items:products(uid),
    stats,
    themes:THEMES
  });
});

wargaStoreRouter.post('/warga-market/profile',(req,res)=>{
  const uid=req.dbUser.id;
  const b=req.body||{};

  const name=typeof b.name==='string'?b.name.trim():'';
  const bio=typeof b.bio==='string'?b.bio.trim():'';

  if(name.length<3 || name.length>40 ||
     bio.length>160 || !THEMES.includes(b.theme)){
    return res.status(400).json({
      error:'Nama, bio, atau tema tidak valid.'
    });
  }

  db.prepare(`
    INSERT INTO warga_store_profiles
    (user_id,name,bio,theme,updated_at)
    VALUES (?,?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET
      name=excluded.name,
      bio=excluded.bio,
      theme=excluded.theme,
      updated_at=excluded.updated_at
  `).run(uid,name,bio,b.theme,Date.now());

  res.json({ok:true,store:profile(uid)});
});

wargaStoreRouter.get('/warga-market/wishlist',(req,res)=>{
  const items=db.prepare(`
    SELECT i.id,i.seller_id,i.seller_name,i.seller_username,
      i.title,i.category,i.price,i.stock,i.sold_count,
      i.description,i.image_url,i.status,i.created_at,
      i.boosted_until
    FROM warga_store_wishlist w
    JOIN warga_shop_items i ON i.id=w.item_id
    JOIN users u ON u.id=i.seller_id
    WHERE w.user_id=?
      AND i.status='open' AND i.stock<>0
      AND COALESCE(u.is_frozen,0)=0
    ORDER BY w.created_at DESC
    LIMIT 100
  `).all(req.dbUser.id);

  res.json({items});
});

wargaStoreRouter.post('/warga-market/wishlist',(req,res)=>{
  const uid=req.dbUser.id;
  const id=req.body?.itemId;
  const action=req.body?.action;

  if(typeof id!=='string' || id.length>64 ||
     !['add','remove'].includes(action)){
    return res.status(400).json({error:'Request tidak valid.'});
  }

  if(action==='remove'){
    db.prepare(`
      DELETE FROM warga_store_wishlist
      WHERE user_id=? AND item_id=?
    `).run(uid,id);

    return res.json({ok:true,saved:false});
  }

  const result=db.transaction(()=>{
    const item=db.prepare(`
      SELECT i.id FROM warga_shop_items i
      JOIN users u ON u.id=i.seller_id
      WHERE i.id=? AND i.status='open'
        AND i.stock<>0 AND COALESCE(u.is_frozen,0)=0
    `).get(id);

    if(!item)return {status:404,error:'Produk tidak tersedia.'};

    const existing=db.prepare(`
      SELECT item_id FROM warga_store_wishlist
      WHERE user_id=? AND item_id=?
    `).get(uid,id);

    if(existing)return {status:200,ok:true,saved:true};

    const count=db.prepare(`
      SELECT COUNT(*) AS n FROM warga_store_wishlist
      WHERE user_id=?
    `).get(uid).n;

    if(count>=100){
      return {status:400,error:'Wishlist sudah penuh.'};
    }

    db.prepare(`
      INSERT INTO warga_store_wishlist
      (user_id,item_id,created_at) VALUES (?,?,?)
    `).run(uid,id,Date.now());

    return {status:200,ok:true,saved:true};
  }).immediate();

  const {status,...body}=result;
  res.status(status).json(body);
});

wargaStoreRouter.get('/warga-market/discover',(req,res)=>{
  const items=db.prepare(`
    SELECT i.id,i.seller_id,i.seller_name,
      i.seller_username,i.category,i.title,
      i.price,i.stock,i.sold_count,i.description,
      i.image_url,i.status,i.created_at,i.boosted_until,
      COALESCE(p.name,u.name||' Store') AS store_name
    FROM warga_shop_items i
    JOIN users u ON u.id=i.seller_id
    LEFT JOIN warga_store_profiles p ON p.user_id=u.id
    WHERE i.status='open' AND i.stock<>0
      AND COALESCE(u.is_frozen,0)=0
    ORDER BY i.created_at DESC
    LIMIT 300
  `).all();

  const stores=db.prepare(`
    SELECT u.id,u.name AS owner_name,
      COALESCE(p.name,u.name||' Store') AS name,
      COALESCE(p.bio,'') AS bio,
      COALESCE(p.theme,'street') AS theme,
      COUNT(i.id) AS products,
      COALESCE(SUM(i.sold_count),0) AS sales
    FROM users u
    LEFT JOIN warga_store_profiles p ON p.user_id=u.id
    LEFT JOIN warga_shop_items i ON i.seller_id=u.id
      AND i.status='open' AND i.stock<>0
    WHERE COALESCE(u.is_frozen,0)=0
      AND (p.user_id IS NOT NULL OR i.id IS NOT NULL)
    GROUP BY u.id
    ORDER BY sales DESC,products DESC,u.name
    LIMIT 100
  `).all();

  const popular=items
    .filter(i=>Number(i.sold_count)>0)
    .sort((a,b)=>b.sold_count-a.sold_count)
    .slice(0,12);

  const saved=db.prepare(`
    SELECT item_id FROM warga_store_wishlist
    WHERE user_id=?
  `).all(req.dbUser.id).map(x=>String(x.item_id));

  res.json({
    items,
    stores:stores.map(withAppearance),
    popular,
    saved,
    categories:[...new Set(
      items.map(i=>i.category).filter(Boolean)
    )]
  });
});

mountAppearance(wargaStoreRouter);
