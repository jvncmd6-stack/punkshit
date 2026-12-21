import {Router} from 'express';
import {db} from '../../database/db.js';
import {requireUser} from '../../middlewares/authTma.js';

import {createMemoryBox} from './engine.js';
import {createTrace58} from './trace58.js';
import {lifeState as rakaState} from '../../services/raka/life.js';

export const memoryRouter=Router();

const M=createMemoryBox(db);
const T=createTrace58(db);

function auth(req,res,next){
  res.set('Cache-Control','private, no-store');

  const uid=String(req.dbUser?.id||'');

  if(!uid||uid!==String(req.tgUser?.id)){
    return res.status(401).json({error:'Unauthorized'});
  }

  if(!M.active(uid)){
    return res.status(403).json({error:'Akun dibatasi.'});
  }

  req.memoryUser=uid;
  next();
}

memoryRouter.use('/memory-box',requireUser,auth);

function route(method,path,fn){
  memoryRouter[method]('/memory-box'+path,(req,res)=>{
    try{
      res.json(fn(req.memoryUser,req));
    }catch(err){
      if(!err.status)console.error('[Memory Box]',err.name);

      res.status(err.status||500).json({
        error:err.status?err.message:'Memory Box belum tersedia.'
      });
    }
  });
}

route('get','', (uid,req)=>M.list(uid,req.query));

route('get','/events',uid=>T.list(uid));
route('get','/event',(uid,req)=>T.detail(uid,req.query.id));
route('post','/event-save',(uid,req)=>T.save(uid,req.body?.id));
route('post','/event-remove',(uid,req)=>T.remove(uid,req.body?.id));

route('get','/:kind/:id',(uid,req)=>
  M.detail(uid,req.params.kind,req.params.id)
);

route('post','/favorite',(uid,req)=>
  M.saveFavorite(
    uid,req.body?.kind,
    String(req.body?.id||''),
    req.body?.favorite
  )
);

memoryRouter.get('/raka/state',requireUser,auth,(req,res)=>{
  const settings=db.prepare(`
    SELECT key,value FROM bot_settings
    WHERE key IN ('raka_npc_enabled','raka_routine_mode')
  `).all();

  const data=Object.fromEntries(
    settings.map(r=>[r.key,r.value])
  );

  const enabled=data.raka_npc_enabled!=='0';

  res.json({
    enabled,
    ...rakaState(),
    routineMode:data.raka_routine_mode||'low',
    generatedAt:Date.now()
  });
});
