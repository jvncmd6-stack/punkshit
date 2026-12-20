import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';
import {formatUser} from '../services/syncEngine.js';
import {livePresence} from '../services/presence/livePresence.js';

export const memberDirectoryRouter=Router();

memberDirectoryRouter.get(
  '/members/directory',
  requireUser,
  (req,res)=>{
    res.set('Cache-Control','private, no-store');

    if(!req.dbUser ||
       String(req.dbUser.id)!==String(req.tgUser?.id)){
      return res.status(401).json({error:'Unauthorized'});
    }

    if(Number(req.dbUser.is_frozen)===1){
      return res.status(403).json({error:'Akun dibatasi.'});
    }

    const online=new Set(livePresence.online());

    const rows=db.prepare(`
      SELECT u.* FROM users u
      WHERE COALESCE(is_frozen,0)=0 AND ${hidden44(db,"u.id")}
      ORDER BY name COLLATE NOCASE,id
    `).all({me:String(req.dbUser.id)});

    const items=rows.map(row=>{
      const u=formatUser(row);

      return {
        id:String(row.id),
        name:u.name||'Member',
        username:u.username||'',
        photoUrl:u.photoUrl||'',
        memberNo:u.memberNo||'',
        role:u.role||'member',
        cred:Number(u.cred)||0,
        best:Number(u.best)||0,
        ringStyle:u.ringStyle||0,
        equippedBorderId:u.equippedBorderId||'',
        borderAdj:u.borderAdj||{},
        presence:row.presence||'',
        online:online.has(String(row.id)),
      };
    });

    res.json({
      items,
      total:items.length,
      online:items.filter(u=>u.online).length,
    });
  }
);

import {hidden44,inbox44} from '../services/inbox44.mjs';
memberDirectoryRouter.get('/members/inbox-summary',requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');
  const u=req.dbUser;
  if(!u?.id||String(u.id)!==String(req.tgUser?.id))return res.sendStatus(401);
  if(Number(u.is_frozen))return res.sendStatus(403);
  try{res.json(inbox44(db,u.id))}catch(err){next(err)}
});
