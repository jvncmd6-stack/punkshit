import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';

import {
  createSparkIdentity
} from '../services/spark/identity.js';

import {
  evolutionView
} from '../services/spark/evolutionView.js';

import {
  duoActivity
} from '../services/spark/duoActivity.js';

export function createSparkEvolutionRouter(){
  const router=Router();
  const identity=createSparkIdentity(db);
  const base='/spark/evolution';

  router.use(base,requireUser,(req,res,next)=>{
    res.set('Cache-Control','private, no-store');

    const uid=String(req.tgUser?.id||'');

    if(!uid||uid!==String(req.dbUser?.id||'')){
      return res.status(401).json({
        error:'Unauthorized'
      });
    }

    req.sparkActor=uid;
    next();
  });

  function handle(fn){
    return (req,res)=>{
      try{
        res.json(fn(req));

      }catch(err){
        if(!err.status){
          console.error('[Spark Evolution]',err.name);
        }

        res.status(err.status||500).json({
          error:err.status
            ?err.message
            :'Evolution belum tersedia.'
        });
      }
    };
  }

  function list(req){
    return identity.inspect(
      req.sparkActor,
      req.tgUser?.username
    ).map(item=>evolutionView(
      db,req.sparkActor,item,duoActivity
    ));
  }

  router.get(base,handle(req=>({
    items:list(req)
  })));

  router.post(base+'/confirm',handle(req=>{
    const id=Number(req.body?.pairId);

    if(!Number.isSafeInteger(id)||id<1){
      throw Object.assign(
        new Error('Pair ID tidak valid.'),
        {status:400}
      );
    }

    identity.confirm(
      req.sparkActor,
      req.tgUser?.username,
      id,
      req.body?.allow
    );

    return {ok:true,items:list(req)};
  }));

  return router;
}
