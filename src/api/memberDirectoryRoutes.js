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
      SELECT * FROM users
      WHERE COALESCE(is_frozen,0)=0
      ORDER BY name COLLATE NOCASE,id
    `).all();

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
        streak:Number(u.streak)||0,
        best:Number(u.best)||0,
        ringStyle:u.ringStyle||0,
        equippedBorderId:u.equippedBorderId||'',
        borderAdj:u.borderAdj||{},
        presence:row.presence||'',
        online:online.has(String(row.id)),
        absenToday:Boolean(u.absenToday)
      };
    });

    res.json({
      items,
      total:items.length,
      online:items.filter(u=>u.online).length,
      attended:items.filter(u=>u.absenToday).length
    });
  }
);
