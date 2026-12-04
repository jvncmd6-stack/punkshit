import {Router} from 'express';
import {db} from '../../database/db.js';
import {requireUser} from '../../middlewares/authTma.js';
import {createConnections} from './engine.js';
import {sharedMoments} from './moments.js';

export const connectionsRouter=Router();

const E=createConnections(db);

connectionsRouter.use('/connections',requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  const uid=String(req.dbUser?.id||'');

  if(!uid||uid!==String(req.tgUser?.id)){
    return res.status(401).json({error:'Unauthorized'});
  }

  try{
    E.guard(uid);
    req.connectionUser=uid;
    next();

  }catch(err){
    res.status(err.status||500).json({
      error:err.status?err.message:'Connections unavailable.'
    });
  }
});

function route(method,path,fn){
  connectionsRouter[method]('/connections'+path,(req,res)=>{
    try{
      res.json(fn(
        req.connectionUser,
        req.body||{},
        req.params
      ));

    }catch(err){
      if(!err.status){
        console.error('[Connections]',err.name);
      }

      res.status(err.status||500).json({
        error:err.status
          ?err.message
          :'Connections belum tersedia.'
      });
    }
  });
}

route('get','',uid=>E.list(uid));

route('get','/detail/:peer',(uid,b,p)=>({
  connection:E.detail(uid,p.peer),
  moments:sharedMoments(db,uid,p.peer)
}));

route('post','/request',(uid,b)=>({
  item:E.request(uid,b.peerId)
}));

route('post','/decision',(uid,b)=>
  E.decision(uid,b.peerId,b.action)
);

route('post','/close-friend',(uid,b)=>
  E.closeFriend(uid,b.peerId,b.value)
);

route('post','/bestie',(uid,b)=>
  E.bestieAction(uid,b.peerId,b.action)
);

route('post','/block',(uid,b)=>
  E.block(uid,b.peerId,b.value)
);

route('post','/settings',(uid,b)=>{
  E.privacy.settings(uid,b.receiving);
  return {ok:true};
});
