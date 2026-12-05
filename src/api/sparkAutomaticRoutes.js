import {Router} from 'express';
import {ENV} from '../config/env.js';
import {
  createAutomaticRecovery
} from '../services/spark/automaticRecovery.js';

export function createSparkAutomaticRouter(
  db,requireUser,engine
){
  const router=Router();
  const base='/spark-recovery/automatic';

  const R=createAutomaticRecovery(db,engine);

  R.prepare();

  router.use(base,requireUser,(req,res,next)=>{
    res.set('Cache-Control','private, no-store');

    const uid=String(req.tgUser?.id||'');

    if(!uid||uid!==String(req.dbUser?.id||'')){
      return res.status(401).json({
        error:'Unauthorized'
      });
    }

    if(Number(req.dbUser?.is_frozen)){
      return res.status(403).json({
        error:'Akun tidak tersedia.'
      });
    }

    req.autoActor=uid;
    next();
  });

  router.get(base,(req,res)=>{
    res.json({items:R.mine(req.autoActor)});
  });

  router.post(base+'/confirm',(req,res)=>{
    try{
      res.json(R.confirm(
        req.autoActor,req.body||{}
      ));
    }catch(err){
      const allowed=[
        'Permintaan tidak valid.',
        'Pemulihan tidak tersedia.',
        'Data berubah. Muat ulang.'
      ];

      res.status(allowed.includes(err.message)?400:500)
        .json({
          error:allowed.includes(err.message)
            ?err.message
            :'Pemulihan belum tersedia.'
        });
    }
  });

  function ownerOnly(req,res,next){
    const owners=Array.isArray(ENV.OWNER_IDS)
      ?ENV.OWNER_IDS.map(String):[];

    if(!owners.includes(req.autoActor)){
      return res.status(403).json({
        error:'Khusus Owner.'
      });
    }

    next();
  }

  router.get(base+'/review',ownerOnly,(req,res)=>{
    res.json({items:R.reviewQueue()});
  });

  router.post(base+'/finalize',ownerOnly,(req,res)=>{
    try{
      res.json(R.finalize(
        req.autoActor,req.body||{}
      ));
    }catch(err){
      const messages=[
        'Pemulihan tidak tersedia.',
        'Data berubah. Muat ulang.',
        'Kedua partner belum konfirmasi.',
        'Bukti historis diperlukan.',
        'Reviewer tidak tersedia.',
        'Registry sudah tersedia.'
      ];

      res.status(messages.includes(err.message)?400:500)
        .json({
          error:messages.includes(err.message)
            ?err.message
            :'Pemulihan gagal diproses.'
        });
    }
  });

  return router;
}
