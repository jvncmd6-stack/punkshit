import {knowledgeAnswer} from '../services/raka/knowledge.js';
import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';

import {
  lifeState,RAKA_PROFILE
} from '../services/raka/life.js';

import {
  createConversation
} from '../services/raka/conversation.js';

export const rakaLivingRouter=Router();

const conversation=createConversation();
const cooldown=new Map();

function enabled(){
  return db.prepare(`
    SELECT value FROM bot_settings
    WHERE key='raka_npc_enabled'
  `).get()?.value!=='0';
}

rakaLivingRouter.use('/raka/living',requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  const uid=String(req.dbUser?.id||'');

  if(!uid||uid!==String(req.tgUser?.id)){
    return res.status(401).json({
      error:'Unauthorized'
    });
  }

  const account=db.prepare(`
    SELECT id,name,psc,streak,is_frozen
    FROM users WHERE id=?
  `).get(uid);

  if(!account||Number(account.is_frozen)===1){
    return res.status(403).json({
      error:'Akun dibatasi.'
    });
  }

  req.rakaAccount=account;
  next();
});

rakaLivingRouter.get('/raka/living',(req,res)=>{
  res.json({
    enabled:enabled(),
    profile:RAKA_PROFILE,
    life:lifeState()
  });
});

rakaLivingRouter.post('/raka/living/chat',(req,res)=>{
  if(!enabled()){
    return res.status(503).json({
      error:'Mas Raka sedang tidak aktif.'
    });
  }

  const text=req.body?.text;

  if(typeof text!=='string'||
     !text.trim()||text.length>600){
    return res.status(400).json({
      error:'Pesan harus berisi 1–600 karakter.'
    });
  }

  const uid=String(req.rakaAccount.id);
  const now=Date.now();

  for(const [key,value] of cooldown){
    if(now-value>60000)cooldown.delete(key);
  }

  if(now-(cooldown.get(uid)||0)<1800){
    return res.status(429).json({
      error:'Santai cuy, kirim satu-satu.'
    });
  }

  cooldown.set(uid,now);

  while(cooldown.size>1000){
    cooldown.delete(cooldown.keys().next().value);
  }

  res.json({
    ...(knowledgeAnswer(uid,text.trim(),'web-private') ||
      conversation.answer(
        'web-private',
        uid,text.trim(),req.rakaAccount
      )),
    life:lifeState()
  });
});

rakaLivingRouter.post('/raka/living/reset',(req,res)=>{
  conversation.clear(
    'web-private',
    String(req.rakaAccount.id)
  );

  res.json({ok:true});
});
