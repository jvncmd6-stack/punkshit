import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';
import {formatUser} from '../services/syncEngine.js';
import {
  livePresence
} from '../services/presence/livePresence.js';

export const livePresenceRouter=Router();

const base='/os/presence';

livePresenceRouter.use(base,requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  if(!req.dbUser ||
     String(req.dbUser.id)!==String(req.tgUser?.id)){
    return res.status(401).json({error:'Unauthorized'});
  }

  if(Number(req.dbUser.is_frozen)===1){
    livePresence.remove(req.dbUser.id);

    return res.status(403).json({
      error:'Akun dibatasi.'
    });
  }

  next();
});

function snapshot(){
  const users=[];

  const find=db.prepare(`
    SELECT * FROM users
    WHERE id=? AND COALESCE(is_frozen,0)=0
  `);

  for(const id of livePresence.online()){
    const row=find.get(id);

    if(!row){
      livePresence.remove(id);
      continue;
    }

    const u=formatUser(row);

    users.push({
      id:String(row.id),
      name:u.name||'Member',
      photoUrl:u.photoUrl||'',
      absenToday:Boolean(u.absenToday)
    });
  }

  return {
    count:users.length,
    users,
    ttl:45000
  };
}

livePresenceRouter.post(base+'/heartbeat',(req,res)=>{
  livePresence.heartbeat(req.dbUser.id);
  res.json(snapshot());
});

livePresenceRouter.get(base,(req,res)=>{
  res.json(snapshot());
});
