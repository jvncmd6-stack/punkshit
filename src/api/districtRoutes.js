import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';

import {
  createDistrictPresence
} from '../services/district/presence.js';

import {
  PALETTE,OPTIONS,DEFAULT_AVATAR
} from './personalization/catalog.js';

import {
  connectionPrivacy
} from './connections/privacy.js';

import {
  lifeState
} from '../services/raka/life.js';

export const districtRouter=Router();

const privacy=connectionPrivacy(db);

function member(uid){
  return db.prepare(`
    SELECT id,name FROM users
    WHERE id=? AND COALESCE(is_frozen,0)=0
  `).get(uid);
}

function avatar(uid){
  const row=db.prepare(`
    SELECT avatar_json
    FROM member_personalization
    WHERE user_id=?
  `).get(uid);

  let source={};

  try{
    source=JSON.parse(row?.avatar_json||'{}')||{};
  }catch{}

  const result={...DEFAULT_AVATAR};

  for(const [key,values] of Object.entries({
    ...OPTIONS,...PALETTE
  })){
    if(values.includes(source[key])){
      result[key]=source[key];
    }
  }

  return result;
}

const P=createDistrictPresence({
  member,avatar,blocked:privacy.blocked
});

const base='/district';

districtRouter.use(base,requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  const uid=String(req.tgUser?.id||'');

  if(!uid||uid!==String(req.dbUser?.id||'')){
    return res.status(401).json({
      error:'Unauthorized'
    });
  }

  if(!member(uid)){
    return res.status(403).json({
      error:'Akun dibatasi.'
    });
  }

  req.districtUser=uid;
  next();
});

function route(method,path,fn){
  districtRouter[method](base+path,(req,res)=>{
    try{
      res.json(fn(req.districtUser,req));
    }catch(err){
      if(!err.status){
        console.error('[District]',err.name);
      }

      res.status(err.status||500).json({
        error:err.status
          ?err.message
          :'District belum tersedia.'
      });
    }
  });
}

route('post','/join',uid=>P.join(uid));

route('post','/heartbeat',(uid,req)=>
  P.update(uid,req.body||{})
);

route('post','/greet',(uid,req)=>
  P.greet(uid,req.body||{})
);

route('post','/leave',(uid,req)=>
  P.leave(uid,req.body?.token)
);

route('get','/npc',()=>{
  const enabled=db.prepare(`
    SELECT value FROM bot_settings
    WHERE key='raka_npc_enabled'
  `).get()?.value!=='0';

  const life=lifeState();

  return {
    enabled,
    scene:life.scene,
    activity:life.routine,
    place:life.place,
    visible:enabled&&life.scene!=='night'
  };
});
