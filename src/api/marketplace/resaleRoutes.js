import {Router} from 'express';
import {db} from '../../database/db.js';
import {requireUser} from '../../middlewares/authTma.js';
import {SHOP} from '../personalization/shop.js';
import {createResaleEngine} from './resaleEngine.js';

export const resaleRouter=Router();

const base='/warga-market/collectibles';

const engine=createResaleEngine(db,SHOP);

resaleRouter.use(base,requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  const uid=String(req.tgUser?.id||'');

  if(!uid||uid!==String(req.dbUser?.id||'')){
    return res.status(401).json({
      error:'Unauthorized'
    });
  }

  if(Number(req.dbUser.is_frozen)){
    return res.status(403).json({
      error:'Akun dibatasi.'
    });
  }

  req.resaleActor=uid;

  next();
});

function handle(fn){
  return (req,res)=>{
    try{
      res.json(fn(req));
    }catch(e){
      if(!e.status){
        console.error(
          '[Collectible Resale]',e.code||e.name
        );
      }

      res.status(e.status||500).json({
        error:e.status
          ?e.message
          :'Transaksi belum dapat diproses.'
      });
    }
  };
}

resaleRouter.get(base,handle(req=>
  engine.snapshot(req.resaleActor)
));

resaleRouter.post(base+'/list',handle(req=>
  engine.create(req.resaleActor,req.body||{})
));

resaleRouter.post(base+'/cancel',handle(req=>
  engine.cancel(req.resaleActor,req.body||{})
));

resaleRouter.post(base+'/buy',handle(req=>
  engine.buy(req.resaleActor,req.body||{})
));
