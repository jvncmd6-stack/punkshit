import {randomUUID} from 'node:crypto';

const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const normalizeKey=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{16,100}$/.test(id)?id:fail(400,'Referensi checkout tidak valid.');

export function marketplaceCheckout63(db){
  db.exec(`CREATE TABLE IF NOT EXISTS warga_checkout63(
    buyer_id TEXT NOT NULL, request_id TEXT NOT NULL, order_id TEXT NOT NULL UNIQUE,
    item_id TEXT NOT NULL, expected_price INTEGER NOT NULL,
    PRIMARY KEY(buyer_id,request_id)
  );`);
  const prior=db.prepare(`SELECT c.*,o.note FROM warga_checkout63 c LEFT JOIN warga_shop_orders o ON o.id=c.order_id AND o.buyer_id=c.buyer_id WHERE c.buyer_id=? AND c.request_id=?`);
  const receipt=db.prepare(`SELECT id,item_id AS itemId,item_title AS title,seller_id AS sellerId,
    seller_name AS sellerName,price,created_at AS at FROM warga_shop_orders WHERE id=? AND buyer_id=?`);
  const active=db.prepare('SELECT id,name,psc FROM users WHERE id=? AND coalesce(is_frozen,0)=0');
  const transaction=db.transaction((buyerId,body)=>{
    const key=normalizeKey(body.requestId);
    const itemId=typeof body.itemId==='string'?body.itemId:'';
    const expected=body.expectedPrice;
    const note=typeof body.note==='string'?body.note.trim().slice(0,100):'';
    if(!itemId||!Number.isSafeInteger(expected)||expected<1)fail(400,'Data checkout tidak valid.');
    const buyer=active.get(buyerId);
    if(!buyer)fail(403,'Akun dibatasi.');
    const old=prior.get(buyerId,key);
    if(old){
      if(old.item_id!==itemId||old.expected_price!==expected||old.note!==note)fail(409,'Referensi tidak cocok. Cek status pesanan.');
      const order=receipt.get(old.order_id,buyerId);
      if(!order)fail(409,'Referensi tercatat; bukti belum tersedia.');
      return {order,replay:true};
    }
    const item=db.prepare('SELECT * FROM warga_shop_items WHERE id=?').get(itemId);
    if(!item||item.status==='deleted')fail(404,'Produk tidak tersedia.');
    if(item.status!=='open'||item.stock===0)fail(400,'Stok produk sudah habis.');
    if(String(item.seller_id)===buyerId)fail(400,'Tidak bisa membeli produk sendiri.');
    if(item.price!==expected)fail(422,'Harga berubah. Cek produk sebelum membeli.');
    const seller=active.get(String(item.seller_id));
    if(!seller)fail(422,'Penjual tidak tersedia.');
    const price=item.price,net=Math.max(1,price-Math.floor(price*0.05));
    if(db.prepare('UPDATE users SET psc=psc-? WHERE id=? AND psc>=?').run(price,buyerId,price).changes!==1)fail(400,'Saldo PSC tidak cukup.');
    db.prepare('UPDATE users SET psc=psc+? WHERE id=?').run(net,String(seller.id));
    const stock=item.stock>0?item.stock-1:-1;
    db.prepare('UPDATE warga_shop_items SET stock=?,sold_count=sold_count+1,status=?,buyer_name=? WHERE id=?').run(stock,stock===0?'sold':'open',buyer.name,itemId);
    const orderId='ord_'+randomUUID(),now=Date.now();
    db.prepare(`INSERT INTO warga_shop_orders(id,item_id,item_title,seller_id,seller_name,buyer_id,buyer_name,price,note,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).run(orderId,item.id,item.title,item.seller_id,item.seller_name,buyerId,buyer.name,price,note,now);
    db.prepare('INSERT INTO warga_checkout63 VALUES(?,?,?,?,?)').run(buyerId,key,orderId,itemId,expected);
    const ledger=db.prepare('INSERT INTO transactions(user_id,type,amount,note,created_at) VALUES(?,?,?,?,?)');
    ledger.run(buyerId,'market_buy',-price,`Beli: ${item.title}`,now);
    ledger.run(String(seller.id),'market_sell',net,`Laku: ${item.title} (potong pajak 5%)`,now);
    return {order:receipt.get(orderId,buyerId),replay:false};
  });
  return {buy:(uid,body)=>transaction.immediate(String(uid),body),lookup(uid,key){
    const me=String(uid);
    if(!active.get(me))fail(403,'Akun dibatasi.');
    const found=prior.get(me,normalizeKey(key));
    return found?receipt.get(found.order_id,me)||null:null;
  }};
}
