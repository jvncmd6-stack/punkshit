import {Router} from 'express';
import {db} from '../../database/db.js';
import {requireUser} from '../../middlewares/authTma.js';
import {createPostOffice} from './engine.js';

export const postOfficeRouter=Router();

const P=createPostOffice(db);

postOfficeRouter.use('/post-office',requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  const uid=String(req.dbUser?.id||'');

  if(!uid||uid!==String(req.tgUser?.id)){
    return res.status(401).json({error:'Unauthorized'});
  }

  if(!P.active(uid)){
    return res.status(403).json({error:'Akun dibatasi.'});
  }

  req.postUser=uid;
  next();
});

function route(method,path,fn){
  postOfficeRouter[method]('/post-office'+path,(req,res)=>{
    try{
      res.json(fn(req.postUser,req.body||{},req.query));
    }catch(err){
      if(!err.status)console.error('Post Office:',err.message);

      res.status(err.status||500).json({
        error:err.status?err.message:'Post Office belum tersedia.'
      });
    }
  });
}

route('get','/catalog',uid=>({
  items:P.catalog(),
  balance:P.active(uid).psc
}));

route('get','/mailbox',(uid,b,q)=>P.list(uid,q.offset));
route('get','/draft',uid=>({draft:P.draft(uid)}));
route('get','/attempt',uid=>({attempt:P.attempt(uid)}));
route('post','/attempt/prepare',(uid,b)=>({attempt:P.prepareAttempt(uid,b)}));
route('post','/attempt/send',(uid,b)=>({attempt:P.sendAttempt(uid,b.requestId)}));
route('post','/attempt/finish',(uid,b)=>({attempt:P.finishAttempt(uid,b.requestId,b.action,b.replaceDraft)}));

route('post','/draft',(uid,b)=>{
  P.saveDraft(uid,b);
  return {ok:true};
});

route('post','/send',(uid,b)=>({ok:true,...P.send(uid,b)}));
route('post','/open',(uid,b)=>({item:P.open(uid,String(b.id||''))}));

route('post','/archive',(uid,b)=>{
  P.archive(uid,String(b.id||''),b.archived);
  return {ok:true};
});

route('post','/settings',(uid,b)=>{
  P.settings(uid,b.receiving);
  return {ok:true};
});

route('post','/block',(uid,b)=>{
  P.block(uid,b.peerId,b.action);
  return {ok:true};
});
