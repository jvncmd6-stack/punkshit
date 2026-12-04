import {Router} from 'express';
import {db} from '../../database/db.js';
import {requireUser} from '../../middlewares/authTma.js';
import {createDiscovery} from './engine.js';

export const discoveryRouter=Router();

const D=createDiscovery(db);

discoveryRouter.use('/discovery',requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  const uid=String(req.tgUser?.id||'');

  if(!uid||uid!==String(req.dbUser?.id||'')){
    return res.status(401).json({
      error:'Unauthorized'
    });
  }

  try{
    D.guard(uid);
    req.discoveryUser=uid;
    next();
  }catch(err){
    res.status(err.status||500).json({
      error:err.status?err.message:'Discovery unavailable.'
    });
  }
});

function route(method,path,fn){
  discoveryRouter[method]('/discovery'+path,(req,res)=>{
    try{
      res.json(fn(req.discoveryUser,req));
    }catch(err){
      if(!err.status)console.error('[Discovery]',err.name);

      res.status(err.status||500).json({
        error:err.status?err.message:'Discovery belum tersedia.'
      });
    }
  });
}

route('get','/settings',uid=>D.settings(uid));

route('post','/settings',(uid,req)=>
  D.save(uid,req.body)
);

route('get','',(uid,req)=>
  D.discover(uid,String(req.query.interest||'all'))
);

route('get','/hidden',uid=>({
  items:D.hidden(uid)
}));

route('post','/hide',(uid,req)=>
  D.hide(uid,req.body?.peerId,req.body?.value)
);
