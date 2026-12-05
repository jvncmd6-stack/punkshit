import {createProfileCosmetics} from '../services/profileCosmetics.js';
import {Router} from 'express';

export function createLivingProfileRouter(db,requireUser){
  const router=Router();
  const base='/living-profile';
  const cosmetics=createProfileCosmetics(db);

  db.exec(`
    CREATE TABLE IF NOT EXISTS living_profile_settings(
      user_id TEXT PRIMARY KEY,
      show_avatar INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    );
  `);

  function member(id){
    return db.prepare(`
      SELECT id FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(String(id));
  }

  function blocked(a,b){
    for(const table of [
      'connection_blocks',
      'avatar_social_blocks',
      'studio_gift_blocks',
      'post_blocks'
    ]){
      if(!db.prepare(`
        SELECT 1 FROM sqlite_master
        WHERE type='table' AND name=?
      `).get(table))continue;

      if(db.prepare(`
        SELECT 1 FROM ${table}
        WHERE (user_id=? AND blocked_id=?)
           OR (user_id=? AND blocked_id=?)
      `).get(a,b,b,a))return true;
    }

    return false;
  }

  function settings(uid){
    return Boolean(db.prepare(`
      SELECT show_avatar
      FROM living_profile_settings
      WHERE user_id=?
    `).get(uid)?.show_avatar);
  }

  function avatar(uid){
    const row=db.prepare(`
      SELECT avatar_json
      FROM member_personalization
      WHERE user_id=?
    `).get(uid);

    if(!row)return null;

    try{
      const input=JSON.parse(row.avatar_json);
      const output={};

      for(const key of [
        'base','skin','hair','hairColor',
        'top','topColor','bottom','bottomColor',
        'shoes','shoesColor','accessory','expression'
      ]){
        const value=input[key];

        if(typeof value==='string'&&
           /^[a-zA-Z0-9_#-]{1,40}$/.test(value)){
          output[key]=value;
        }
      }

      return output;
    }catch{
      return null;
    }
  }

  router.use(base,requireUser,(req,res,next)=>{
    res.set('Cache-Control','private, no-store');

    const uid=String(req.tgUser?.id||'');

    if(!uid||
       uid!==String(req.dbUser?.id||'')||
       !member(uid)){
      return res.status(403).json({
        error:'Akun tidak tersedia.'
      });
    }

    req.livingActor=uid;
    next();
  });

  router.get(base+'/me',(req,res)=>{
    const uid=req.livingActor;

    res.json({
      showAvatar:settings(uid),
      avatar:avatar(uid),
      cosmetics:cosmetics.get(uid)
    });
  });

  router.post(base+'/settings',(req,res)=>{
    if(typeof req.body?.showAvatar!=='boolean'){
      return res.status(400).json({
        error:'Pilihan tidak valid.'
      });
    }

    db.prepare(`
      INSERT INTO living_profile_settings(
        user_id,show_avatar,updated_at
      ) VALUES(?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET
        show_avatar=excluded.show_avatar,
        updated_at=excluded.updated_at
    `).run(
      req.livingActor,
      req.body.showAvatar?1:0,
      Date.now()
    );

    res.json({
      ok:true,
      showAvatar:settings(req.livingActor)
    });
  });

  router.get(base+'/member/:id',(req,res)=>{
    const target=String(req.params.id);

    if(!member(target)||
       blocked(req.livingActor,target)){
      return res.json({avatar:null});
    }

    res.json({
      avatar:settings(target)?avatar(target):null,
      cosmetics:settings(target)?cosmetics.get(target):null
    });
  });

  router.post(base+'/cosmetics',(req,res)=>{
    try{
      res.json({
        ok:true,
        cosmetics:cosmetics.save(
          req.livingActor,req.body||{}
        )
      });
    }catch(err){
      res.status(400).json({
        error:err.message
      });
    }
  });

  return router;
}
