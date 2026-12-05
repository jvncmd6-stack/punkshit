import {Router} from 'express';
import {createSparkAutomaticRouter} from './sparkAutomaticRoutes.js';
import {createSparkCompanionRouter} from './sparkCompanionRoutes.js';
import {sparkRuntime} from '../services/spark/runtime.js';
import {ENV} from '../config/env.js';
import {
  createSparkRecovery
} from '../services/spark/recovery.js';

export function createSparkRecoveryRouter(db,requireUser){
  const router=Router();

  const base='/spark-recovery';

  const owners=new Set(
    Array.isArray(ENV.OWNER_IDS)
      ?ENV.OWNER_IDS.map(String):[]
  );

  const canReview=uid=>owners.has(String(uid));

  const service=createSparkRecovery(
    db,Date.now,canReview
  );

  const {engine}=sparkRuntime(db);
  router.use(createSparkAutomaticRouter(db,requireUser,engine));
  router.use(createSparkCompanionRouter(db,requireUser,engine));

  router.use(base,requireUser,(req,res,next)=>{
    res.set('Cache-Control','private, no-store');

    const uid=String(req.tgUser?.id||'');

    if(!uid||uid!==String(req.dbUser?.id||'')){
      return res.status(401).json({
        error:'Unauthorized'
      });
    }

    const member=db.prepare(`
      SELECT id,is_frozen
      FROM users WHERE id=?
    `).get(uid);

    if(!member||Number(member.is_frozen)){
      return res.status(403).json({
        error:'Akun tidak tersedia.'
      });
    }

    req.recoveryActor=uid;
    next();
  });

  function reviewer(req,res,next){
    if(!canReview(req.recoveryActor)){
      return res.status(403).json({
        error:'Akses reviewer ditolak.'
      });
    }

    next();
  }

  function invalid(message){
    throw Object.assign(new Error(message),{
      status:400
    });
  }

  function integer(value){
    const n=Number(value);

    if(!Number.isSafeInteger(n)||n<1){
      invalid('Parameter tidak valid.');
    }

    return n;
  }

  function account(value){
    if(typeof value!=='string'||
       !/^[0-9]{1,20}$/.test(value)){
      invalid('ID akun tidak valid.');
    }

    return value;
  }

  function handle(fn){
    return (req,res)=>{
      try{
        res.json(fn(req));

      }catch(err){
        if(err.code?.startsWith('SQLITE')){
          console.error(
            '[Spark Recovery]',err.code
          );

          return res.status(500).json({
            error:'Pemulihan belum dapat diproses.'
          });
        }

        const expected=[
          'Pasangan tidak tersedia.',
          'Referensi bukti historis diperlukan.',
          'Reviewer tidak tersedia.',
          'Reviewer tidak boleh menjadi peserta.',
          'Identitas peserta tidak valid.',
          'Registry pasangan sudah tersedia.',
          'Persetujuan tidak valid.',
          'Pemulihan tidak tersedia.',
          'Data berubah. Muat ulang.',
          'Reviewer tidak sesuai.',
          'Persetujuan kedua peserta diperlukan.',
          'Akses reviewer ditolak.',
          'Pemulihan belum disahkan.',
          'Migrasi memerlukan peninjauan ulang.',
          'Identitas Spark perlu ditinjau.',
          'Spark tidak tersedia.',
          'Progres legacy tidak valid.'
        ];

        if(!err.status&&!expected.includes(err.message)){
          console.error(
            '[Spark Recovery]',err.name
          );

          return res.status(500).json({
            error:'Pemulihan belum dapat diproses.'
          });
        }

        res.status(err.status||400).json({
          error:err.message
        });
      }
    };
  }

  router.get(base,handle(req=>({
    items:service.mine(req.recoveryActor),
    activePairs:engine.list(req.recoveryActor),
    canReview:canReview(req.recoveryActor)
  })));

  router.get(
    base+'/review',
    reviewer,
    handle(req=>({
      items:service.reviewList(req.recoveryActor)
    }))
  );

  router.post(
    base+'/nominate',
    reviewer,
    handle(req=>service.nominate({
      pairId:integer(req.body?.pairId),
      aId:account(req.body?.aId),
      bId:account(req.body?.bId),
      reviewerId:req.recoveryActor,
      evidenceRef:req.body?.evidenceRef
    }))
  );

  router.post(base+'/activate',handle(req=>
    engine.activate(
      req.recoveryActor,
      integer(req.body?.pairId)
    )
  ));

  router.post(base+'/consent',handle(req=>
    service.consent(
      req.recoveryActor,
      integer(req.body?.pairId),
      req.body?.allow,
      integer(req.body?.revision)
    )
  ));

  router.post(
    base+'/approve',
    reviewer,
    handle(req=>service.approve(
      req.recoveryActor,
      integer(req.body?.pairId),
      integer(req.body?.revision)
    ))
  );

  router.post(base+'/revoke',handle(req=>
    service.revoke(
      req.recoveryActor,
      integer(req.body?.pairId),
      integer(req.body?.revision)
    )
  ));

  return router;
}
