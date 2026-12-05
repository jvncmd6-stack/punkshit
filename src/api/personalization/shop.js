import {FURNITURE_V6} from './furnitureV6.js';
import {FASHION_V8} from './fashionV8.js';
import {PROFILE_COLLECTION} from './profileCollection.js';
import {db} from '../../database/db.js';
import {COLLECTION_V2} from './collectionV2.js';


export const SHOP=[
  {id:'crimson-hair',name:'Crimson Hair',
    kind:'hairColor',value:'#c33d54',price:75},

  {id:'silver-hair',name:'Silver Hair',
    kind:'hairColor',value:'#d5d9e2',price:100},

  {id:'midnight-jacket',name:'Midnight Outfit Color',
    kind:'topColor',value:'#263b68',price:125},

  {id:'studio-headphone',name:'Studio Headphone',
    kind:'accessory',value:'studio_headphone',price:150},

  {id:'industrial-wall',name:'Industrial Wallpaper',
    kind:'wall',value:'industrial',price:100},

  {id:'dark-walnut',name:'Dark Walnut Floor',
    kind:'floor',value:'dark_walnut',price:100},

  {id:'premium-sofa',name:'Premium Sofa',
    kind:'furniture',value:'premium_sofa',price:150},

  {id:'studio-desk',name:'Studio Desk',
    kind:'furniture',value:'studio_desk',price:150},
  ...COLLECTION_V2,
  ...PROFILE_COLLECTION,
  ...FASHION_V8,
  ...FURNITURE_V6
];

db.exec(`
  CREATE TABLE IF NOT EXISTS personalization_owned (
    user_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    price INTEGER NOT NULL,
    acquired_at INTEGER NOT NULL,
    PRIMARY KEY(user_id,item_id)
  )
`);

export function owned(uid){
  return db.prepare(`
    SELECT item_id FROM personalization_owned
    WHERE user_id=?
  `).all(uid).map(r=>r.item_id);
}

export function validateOwnership(uid,avatar,room){
  const inventory=new Set(owned(uid));

  for(const item of SHOP){
    let equipped=false;

    if(item.kind==='furniture'){
      equipped=!!room?.items.some(
        f=>f.type===item.value
      );

    }else if(['wall','floor'].includes(item.kind)){
      equipped=room?.[item.kind]===item.value;

    }else{
      equipped=avatar?.[item.kind]===item.value;
    }

    if(equipped && !inventory.has(item.id)){
      throw new Error(
        'Item belum dimiliki: '+item.name
      );
    }
  }
}

export function mountShop(router,requireUser,auth){
  router.get('/personalization/shop',
    requireUser,(req,res)=>{
      const u=auth(req,res);
      if(!u)return;

      const account=db.prepare(
        'SELECT psc FROM users WHERE id=?'
      ).get(u.id);

      if(!account){
        return res.status(403).json({
          error:'Akun tidak tersedia.'
        });
      }

      res.json({
        items:SHOP,
        owned:owned(u.id),
        balance:Number(account.psc)||0
      });
    }
  );

  router.post('/personalization/shop/buy',
    requireUser,(req,res)=>{
      const u=auth(req,res,true);
      if(!u)return;

      const item=SHOP.find(
        i=>i.id===req.body?.itemId
      );

      if(!item){
        return res.status(400).json({
          error:'Item tidak ditemukan.'
        });
      }

      const purchase=db.transaction(()=>{
        const account=db.prepare(`
          SELECT psc,is_frozen FROM users
          WHERE id=?
        `).get(u.id);

        if(!account || Number(account.is_frozen)===1){
          return {status:403,error:'Akun dibatasi.'};
        }

        if(owned(u.id).includes(item.id)){
          return {
            status:200,
            alreadyOwned:true,
            balance:account.psc
          };
        }

        const debit=db.prepare(`
          UPDATE users SET psc=psc-?
          WHERE id=? AND psc>=?
          AND COALESCE(is_frozen,0)=0
        `).run(item.price,u.id,item.price);

        if(debit.changes!==1){
          return {
            status:400,error:'PSC tidak cukup.'
          };
        }

        db.prepare(`
          INSERT INTO personalization_owned
          (user_id,item_id,price,acquired_at)
          VALUES (?,?,?,?)
        `).run(u.id,item.id,item.price,Date.now());

        db.prepare(`
          INSERT INTO transactions
          (user_id,type,amount,note,created_at)
          VALUES (?,?,?,?,?)
        `).run(
          u.id,'personalization_purchase',
          -item.price,item.name,Date.now()
        );

        return {
          status:200,
          balance:account.psc-item.price
        };
      }).immediate();

      if(purchase.status!==200){
        return res.status(purchase.status).json({
          error:purchase.error
        });
      }

      res.json({
        ok:true,
        alreadyOwned:!!purchase.alreadyOwned,
        balance:purchase.balance,
        owned:owned(u.id)
      });
    }
  );
}
