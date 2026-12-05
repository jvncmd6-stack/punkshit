import {Router} from 'express';
import {
  createSparkCompanion
} from '../services/spark/companion.js';

export function createSparkCompanionRouter(
  db,requireUser,engine
){
  const router=Router();
  const base='/spark-companion';

  const service=createSparkCompanion(db,engine);

  router.use(base,requireUser,(req,res,next)=>{
    res.set('Cache-Control','private, no-store');

    const uid=String(req.tgUser?.id||'');

    if(!uid||uid!==String(req.dbUser?.id||'')){
      return res.status(401).json({
        error:'Unauthorized'
      });
    }

    const u=db.prepare(`
      SELECT is_frozen FROM users WHERE id=?
    `).get(uid);

    if(!u||Number(u.is_frozen)){
      return res.status(403).json({
        error:'Akun tidak tersedia.'
      });
    }

    req.companionActor=uid;
    next();
  });

  function handle(fn){
    return (req,res)=>{
      try{
        res.json(fn(req));

      }catch(err){
        const expected=[
          'Persetujuan tidak valid.',
          'Akun tidak tersedia.',
          'Pengaturan tidak valid.',
          'Persetujuan kedua partner diperlukan.',
          'Spark tidak tersedia.',
          'Identitas Spark perlu ditinjau.'
        ];

        if(expected.includes(err.message)){
          return res.status(400).json({
            error:err.message
          });
        }

        console.error('[Spark Companion]',err.code||err.name);

        res.status(500).json({
          error:'Companion belum dapat diproses.'
        });
      }
    };
  }

  router.get(base,handle(req=>
    service.mine(req.companionActor)
  ));

  router.get(base+'/profile/:id',handle(req=>({
    companion:service.view(
      req.companionActor,
      req.params.id
    )
  })));

  router.post(base+'/select',handle(req=>
    service.select(
      req.companionActor,
      req.body||{}
    )
  ));

  router.post(base+'/consent',handle(req=>{
    const id=req.body?.pairId;

    if(!Number.isSafeInteger(id)||id<1){
      throw new Error('Pengaturan tidak valid.');
    }

    return service.consent(
      req.companionActor,
      id,
      req.body?.allow
    );
  }));

  return router;
}
