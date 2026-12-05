import {randomUUID} from 'node:crypto';

export function createResaleEngine(db,catalog){
  const items=new Map(
    catalog.map(item=>[item.id,item])
  );

  db.exec(`
    CREATE TABLE IF NOT EXISTS collectible_listings(
      id TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      price INTEGER NOT NULL CHECK(price>0),
      status TEXT NOT NULL DEFAULT 'open'
        CHECK(status IN ('open','sold','cancelled')),
      buyer_id TEXT,
      fee INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS
      idx_collectible_active
    ON collectible_listings(seller_id,item_id)
    WHERE status='open';

    CREATE INDEX IF NOT EXISTS
      idx_collectible_buyer
    ON collectible_listings(buyer_id,updated_at);

    CREATE INDEX IF NOT EXISTS
      idx_collectible_market
    ON collectible_listings(status,created_at);
  `);

  function fail(message,status=400){
    const e=new Error(message);
    e.status=status;
    throw e;
  }

  function eligible(uid){
    const u=db.prepare(`
      SELECT id,name,psc,is_frozen
      FROM users WHERE id=?
    `).get(uid);

    if(!u||Number(u.is_frozen)){
      fail('Akun tidak tersedia.',403);
    }

    return u;
  }

  function exists(table){
    return Boolean(db.prepare(`
      SELECT 1 FROM sqlite_master
      WHERE type='table' AND name=?
    `).get(table));
  }

  function blocked(a,b){
    for(const table of [
      'connection_blocks',
      'avatar_social_blocks',
      'studio_gift_blocks',
      'post_blocks'
    ]){
      if(!exists(table))continue;

      const row=db.prepare(`
        SELECT 1 FROM ${table}
        WHERE (user_id=? AND blocked_id=?)
           OR (user_id=? AND blocked_id=?)
      `).get(a,b,b,a);

      if(row)return true;
    }

    return false;
  }

  function owns(uid,id){
    return Boolean(db.prepare(`
      SELECT 1 FROM personalization_owned
      WHERE user_id=? AND item_id=?
    `).get(uid,id));
  }

  function inAvatar(item,avatar){
    return avatar?.[item.kind]===item.value;
  }

  function inRoom(item,room){
    if(item.kind==='furniture'){
      return Boolean(
        room?.items?.some(f=>f.type===item.value)
      );
    }

    if(['wall','floor'].includes(item.kind)){
      return room?.[item.kind]===item.value;
    }

    return false;
  }

  function equipped(uid,item){
    const saved=db.prepare(`
      SELECT avatar_json,room_json
      FROM member_personalization
      WHERE user_id=?
    `).get(uid);

    if(saved){
      if(inAvatar(
        item,JSON.parse(saved.avatar_json)
      ))return true;

      if(inRoom(
        item,JSON.parse(saved.room_json)
      ))return true;
    }

    const presets=db.prepare(`
      SELECT kind,config_json
      FROM member_personalization_presets
      WHERE user_id=?
    `).all(uid);

    for(const p of presets){
      const config=JSON.parse(p.config_json);

      if(p.kind==='avatar'&&
         inAvatar(item,config))return true;

      if(p.kind==='room'&&
         inRoom(item,config))return true;
    }

    if(exists('profile_cosmetic_equipment')){
      const row=db.prepare(`
        SELECT left_id,right_id,emote_id
        FROM profile_cosmetic_equipment
        WHERE user_id=?
      `).get(uid);

      if(row&&[
        row.left_id,row.right_id,row.emote_id
      ].includes(item.id))return true;
    }

    return false;
  }

  function available(uid,item){
    if(!owns(uid,item.id))return false;

    return !equipped(uid,item);
  }

  function ledger(uid,type,amount,note,now){
    db.prepare(`
      INSERT INTO transactions(
        user_id,type,amount,note,created_at
      ) VALUES(?,?,?,?,?)
    `).run(uid,type,amount,note,now);
  }

  function listing(id){
    if(typeof id!=='string'||id.length>80){
      fail('Listing tidak valid.');
    }

    const row=db.prepare(`
      SELECT * FROM collectible_listings
      WHERE id=?
    `).get(id);

    if(!row)fail('Listing tidak ditemukan.',404);

    return row;
  }

  function dto(row){
    const item=items.get(row.item_id);

    return {
      id:row.id,
      sellerId:String(row.seller_id),
      sellerName:row.seller_name||'Member',
      item,
      price:row.price,
      status:row.status,
      buyerId:row.buyer_id,
      fee:row.fee,
      createdAt:row.created_at
    };
  }

  const create=db.transaction((uid,input)=>{
    eligible(uid);

    const item=items.get(input.itemId);

    if(!item)fail('Item tidak tersedia.');

    if(!Number.isSafeInteger(input.price)||
       input.price<1||input.price>item.price){
      fail('Harga harus 1 sampai '+item.price+' PSC.');
    }

    if(!available(uid,item)){
      fail('Lepas item dari outfit, ruangan, profil dan preset terlebih dahulu.');
    }

    const existing=db.prepare(`
      SELECT id FROM collectible_listings
      WHERE seller_id=? AND item_id=?
      AND status='open'
    `).get(uid,item.id);

    if(existing)fail('Item sudah dijual di etalase.',409);

    const count=db.prepare(`
      SELECT COUNT(*) AS n
      FROM collectible_listings
      WHERE seller_id=? AND status='open'
    `).get(uid).n;

    if(count>=8){
      fail('Maksimal delapan listing aktif.');
    }

    const now=Date.now();

    const daily=db.prepare(`
      SELECT COUNT(*) AS n
      FROM collectible_listings
      WHERE seller_id=? AND created_at>?
    `).get(uid,now-86400000).n;

    if(daily>=30){
      fail('Batas listing harian tercapai.',429);
    }

    const id='resale_'+randomUUID();

    db.prepare(`
      INSERT INTO collectible_listings(
        id,seller_id,item_id,price,
        created_at,updated_at
      ) VALUES(?,?,?,?,?,?)
    `).run(
      id,uid,item.id,input.price,now,now
    );

    return {ok:true,id};
  });

  const cancel=db.transaction((uid,input)=>{
    eligible(uid);

    const row=listing(input.id);

    if(String(row.seller_id)!==uid){
      fail('Bukan listing milik lu.',403);
    }

    if(row.status==='cancelled'){
      return {ok:true,alreadyCancelled:true};
    }

    if(row.status!=='open'){
      fail('Listing sudah selesai.',409);
    }

    db.prepare(`
      UPDATE collectible_listings
      SET status='cancelled',updated_at=?
      WHERE id=? AND status='open'
    `).run(Date.now(),row.id);

    return {ok:true};
  });

  const buy=db.transaction((uid,input)=>{
    eligible(uid);

    const row=listing(input.id);
    const seller=String(row.seller_id);

    if(row.status==='sold'&&
       String(row.buyer_id)===uid){
      return {
        ok:true,
        alreadyPurchased:true,
        balance:eligible(uid).psc
      };
    }

    if(row.status!=='open'){
      fail('Item sudah tidak tersedia.',409);
    }

    if(seller===uid){
      fail('Tidak bisa beli barang sendiri.');
    }

    eligible(seller);

    if(blocked(uid,seller)){
      fail('Transaksi tidak tersedia.',403);
    }

    if(input.expectedPrice!==row.price){
      fail('Harga berubah. Muat ulang listing.',409);
    }

    const item=items.get(row.item_id);

    if(!item||!available(seller,item)){
      fail('Item sedang dipakai atau tidak tersedia.',409);
    }

    if(owns(uid,item.id)){
      fail('Lu sudah memiliki item ini.');
    }

    const debit=db.prepare(`
      UPDATE users SET psc=psc-?
      WHERE id=? AND psc>=?
      AND COALESCE(is_frozen,0)=0
    `).run(row.price,uid,row.price);

    if(debit.changes!==1){
      fail('Saldo PSC tidak cukup.');
    }

    const fee=Math.floor(row.price*.05);
    const net=row.price-fee;
    const now=Date.now();

    const credit=db.prepare(`
      UPDATE users SET psc=COALESCE(psc,0)+?
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).run(net,seller);

    if(credit.changes!==1){
      fail('Akun penjual tidak tersedia.',409);
    }

    const removed=db.prepare(`
      DELETE FROM personalization_owned
      WHERE user_id=? AND item_id=?
    `).run(seller,item.id);

    if(removed.changes!==1){
      fail('Kepemilikan berubah.',409);
    }

    db.prepare(`
      INSERT INTO personalization_owned(
        user_id,item_id,price,acquired_at
      ) VALUES(?,?,?,?)
    `).run(uid,item.id,row.price,now);

    const sold=db.prepare(`
      UPDATE collectible_listings
      SET status='sold',
          buyer_id=?,fee=?,updated_at=?
      WHERE id=? AND status='open'
    `).run(uid,fee,now,row.id);

    if(sold.changes!==1){
      fail('Listing sudah diproses.',409);
    }

    ledger(
      uid,'collectible_buy',-row.price,
      item.name+' / '+row.id,now
    );

    ledger(
      seller,'collectible_sell',net,
      item.name+' / '+row.id,now
    );

    return {
      ok:true,
      itemId:item.id,
      balance:eligible(uid).psc
    };
  });

  function snapshot(uid){
    const u=eligible(uid);

    const inventory=db.prepare(`
      SELECT item_id FROM personalization_owned
      WHERE user_id=?
    `).all(uid);

    const ownIds=new Set(
      inventory.map(r=>r.item_id)
    );

    const mine=db.prepare(`
      SELECT l.*,u.name AS seller_name
      FROM collectible_listings l
      JOIN users u ON u.id=l.seller_id
      WHERE l.seller_id=? AND l.status='open'
      ORDER BY l.created_at DESC
    `).all(uid);

    const listed=new Set(
      mine.map(r=>r.item_id)
    );

    const sellable=[];

    for(const id of ownIds){
      const item=items.get(id);

      if(!item||listed.has(id))continue;

      sellable.push({
        ...item,
        equipped:equipped(uid,item)
      });
    }

    const market=db.prepare(`
      SELECT l.*,u.name AS seller_name
      FROM collectible_listings l
      JOIN users u ON u.id=l.seller_id
      WHERE l.status='open'
      AND l.seller_id<>?
      AND COALESCE(u.is_frozen,0)=0
      ORDER BY l.created_at DESC LIMIT 200
    `).all(uid).filter(row=>{
      const item=items.get(row.item_id);

      return item&&
        !ownIds.has(item.id)&&
        !blocked(uid,String(row.seller_id))&&
        available(String(row.seller_id),item);
    }).slice(0,100);

    const history=db.prepare(`
      SELECT l.*,u.name AS seller_name
      FROM collectible_listings l
      LEFT JOIN users u ON u.id=l.seller_id
      WHERE l.status='sold'
        AND (l.buyer_id=? OR l.seller_id=?)
      ORDER BY l.updated_at DESC LIMIT 50
    `).all(uid,uid);

    return {
      balance:u.psc,
      items:market.map(dto),
      mine:mine.map(dto),
      inventory:sellable,
      history:history.map(dto)
    };
  }

  return {
    snapshot,
    create:(uid,b)=>create.immediate(uid,b),
    cancel:(uid,b)=>cancel.immediate(uid,b),
    buy:(uid,b)=>buy.immediate(uid,b)
  };
}
