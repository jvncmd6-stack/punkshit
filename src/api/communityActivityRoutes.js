import {Router} from 'express';
import {requireUser} from '../middlewares/authTma.js';

import {
  activityState,
  claimActivity
} from '../services/activity/activityEngine.js';

export const communityActivityRouter=Router();

function auth(req,res){
  res.set('Cache-Control','private, no-store');

  if(!req.dbUser ||
     String(req.dbUser.id)!==String(req.tgUser?.id)){
    res.status(401).json({error:'Unauthorized'});
    return null;
  }

  return req.dbUser;
}

communityActivityRouter.get(
  '/community/activity',
  requireUser,
  (req,res)=>{
    const u=auth(req,res);

    if(!u)return;

    res.json(activityState(u.id));
  }
);

communityActivityRouter.post(
  '/community/quest/claim',
  requireUser,
  (req,res)=>{
    const u=auth(req,res);

    if(!u)return;

    if(Number(u.is_frozen)===1){
      return res.status(403).json({
        error:'Akun dibatasi.'
      });
    }

    const quest=req.body?.questId;

    if(typeof quest!=='string' || quest.length>64){
      return res.status(400).json({
        error:'Quest ID tidak valid.'
      });
    }

    const {status,...data}=claimActivity(u.id,quest);

    res.status(status).json(data);
  }
);
