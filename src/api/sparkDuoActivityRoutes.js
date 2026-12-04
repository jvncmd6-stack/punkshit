import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';
import {duoActivity} from '../services/spark/duoActivity.js';

export const sparkDuoActivityRouter=Router();

sparkDuoActivityRouter.get(
  '/spark/duo-activity',
  requireUser,
  (req,res)=>{
    res.set('Cache-Control','private, no-store');

    const uid=String(req.tgUser?.id||'');

    if(!uid || uid!==String(req.dbUser?.id)){
      return res.status(401).json({error:'Unauthorized'});
    }

    const u=db.prepare(`
      SELECT id,username,is_frozen
      FROM users WHERE id=?
    `).get(uid);

    const verified=String(
      req.tgUser?.username||''
    ).replace(/^@/,'').toLowerCase();

    const actor=String(
      u?.username||''
    ).replace(/^@/,'').toLowerCase();

    if(!u || !actor || actor!==verified ||
       Number(u.is_frozen)===1){
      return res.status(403).json({
        error:'Identitas Spark belum terverifikasi.'
      });
    }

    const pairs=db.prepare(`
      SELECT id,user1,user2,streak,pet_name
      FROM spark_pairs
      WHERE status='paired'
        AND (user1=? OR user2=?)
      ORDER BY id ASC
      LIMIT 7
    `).all(actor,actor);

    const items=[];

    for(const pair of pairs){
      const partnerUsn=pair.user1===actor
        ?pair.user2:pair.user1;

      const partners=db.prepare(`
        SELECT id,name,username
        FROM users
        WHERE LOWER(username)=LOWER(?)
          AND COALESCE(is_frozen,0)=0
        LIMIT 2
      `).all(partnerUsn);

      if(partners.length!==1)continue;

      const partner=partners[0];

      if(String(partner.id)===uid)continue;

      // Jangan tampilkan riwayat pribadi atau konfigurasi
      // avatar partner melalui pencocokan username lama.
      // Hanya progres interaksi akun peminta.
      const progress=duoActivity(
        uid,partner.id,Number(pair.streak)||0
      );

      items.push({
        pairId:pair.id,
        partnerUsername:partnerUsn,
        petName:pair.pet_name||'Spark',
        streak:Number(pair.streak)||0,
        evolution:progress.evolution,
        next:progress.next,
        milestones:progress.milestones,
        quests:progress.quests.filter(
          q=>q.id==='duo_reply'
        )
      });
    }

    res.json({items});
  }
);
