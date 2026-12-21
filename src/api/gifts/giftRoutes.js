import {Router} from 'express';
import {db} from '../../database/db.js';
import {requireUser} from '../../middlewares/authTma.js';
import {createGiftEngine} from './engine.js';
import {GIFTS} from './catalog.js';

export const giftStudioRouter=Router();

const G=createGiftEngine(db);

const STATIC_URL=
  'https://jvncmd6-stack.github.io/punkshit/';

db.transaction(()=>{
  for(const item of GIFTS){
    db.prepare(`
      INSERT OR IGNORE INTO items
      (id,type,name,price,rarity,stock,desc,
       image_url,created_at)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(
      item.id,'gift',item.name,item.price,
      item.rarity,-1,
      'Official Punkshit Gift Studio Collection',
      STATIC_URL+item.imageUrl,
      Date.now()
    );
  }
})();

giftStudioRouter.use('/gift-studio',requireUser,(req,res,next)=>{
  const id=String(req.dbUser?.id||'');

  if(!id||id!==String(req.tgUser?.id)){
    return res.status(401).json({
      error:'Unauthorized'
    });
  }

  res.set('Cache-Control','private, no-store');

  if(!G.active(id)){
    return res.status(403).json({
      error:'Akun dibatasi.'
    });
  }

  req.giftUser=id;
  next();
});

function endpoint(method,path,fn){
  giftStudioRouter[method](
    '/gift-studio'+path,
    (req,res)=>{
      try{
        res.json(fn(req));
      }catch(err){
        if(!err.status){
          console.error('Gift Studio:',err.message);
        }

        res.status(err.status||500).json({
          error:err.status?err.message:
            'Gift Studio belum tersedia.'
        });
      }
    }
  );
}

endpoint('get','/catalog',req=>({
  ...G.catalog(),
  balance:G.active(req.giftUser).psc
}));

endpoint('get','/inbox',req=>
  G.list(req.giftUser)
);

endpoint('post','/send',req=>({
  ok:true,
  ...G.send(req.giftUser,req.body||{})
}));

endpoint('post','/receipt',req=>G.receipt(req.giftUser,req.body?.requestId));

endpoint('post','/open',req=>({
  ok:true,
  ...G.open(
    req.giftUser,String(req.body?.id||'')
  )
}));

endpoint('post','/settings',req=>{
  G.settings(req.giftUser,req.body?.receiving);
  return {ok:true};
});

endpoint('post','/block',req=>{
  G.block(
    req.giftUser,
    req.body?.peerId,
    req.body?.action
  );

  return {ok:true};
});
