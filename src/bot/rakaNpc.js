import {knowledgeAnswer} from '../services/raka/knowledge.js';
import {createConversation} from '../services/raka/conversation.js';
import {
  recognizeMember,
  attendanceResponse
} from './rakaMember.js';

import {ENV} from '../config/env.js';
import {db} from '../database/db.js';

import {
  classifyIntent,
  normalizeRaka,
  rakaState
} from '../services/raka/personality.js';

import {
  createRakaContext
} from '../services/raka/context.js';

import {
  chooseDialogue,
  activityDialogue
} from '../services/raka/dialogue.js';

const context=createRakaContext();
const livingConversation=createConversation();

const users=new Map();
const chats=new Map();
const replyIds=new Map();

let registered=false;

const USER_PRIVATE=1800;
const USER_GROUP=4500;
const GROUP_INTERVAL=2000;

export const classifyRaka=classifyIntent;

function setting(key,fallback){
  return db.prepare(`
    SELECT value FROM bot_settings WHERE key=?
  `).get(key)?.value??fallback;
}

function allowed(ctx){
  if(!ctx.from||ctx.from.is_bot||
     ctx.message?.sender_chat||
     ctx.message?.forward_origin){
    return false;
  }

  if(ctx.chat?.type==='private')return true;

  return Boolean(
    ENV.GROUP_ID&&
    ['group','supergroup'].includes(ctx.chat?.type)&&
    String(ctx.chat.id)===String(ENV.GROUP_ID)
  );
}

function enabled(){
  return setting('raka_npc_enabled','1')!=='0';
}

function reserve(ctx){
  const now=Date.now();

  const privateChat=ctx.chat.type==='private';

  const uid=String(ctx.chat.id)+':'+ctx.from.id;
  const cid=String(ctx.chat.id);

  for(const map of [users,chats,replyIds]){
    for(const [key,value] of map){
      const at=typeof value==='number'?value:value.at;

      if(now-at>15*60000)map.delete(key);
    }

    while(map.size>1000){
      map.delete(map.keys().next().value);
    }
  }

  if(now-(users.get(uid)||0)<
     (privateChat?USER_PRIVATE:USER_GROUP)){
    return false;
  }

  if(!privateChat&&
     now-(chats.get(cid)||0)<GROUP_INTERVAL){
    return false;
  }

  users.set(uid,now);
  chats.set(cid,now);

  return true;
}

function isAddressed(ctx,text){
  if(/(?:^|\s)mas[\s._-]*raka+(?=$|[\s!?.,])/i.test(text)){
    return true;
  }

  if(/^(raka+|mas\s+rak|bang\s+rak)(?=$|[\s!?.,])/i.test(text)){
    return true;
  }

  const replied=ctx.message?.reply_to_message;

  if(replied?.from?.id!==ctx.me?.id)return false;

  // Only continue conversations started by this NPC.
  // Other bot messages may contain financial or admin UI.
  const old=replyIds.get(
    String(ctx.chat.id)+':'+replied.message_id
  );

  return Boolean(old&&old.uid===String(ctx.from.id));
}

function memberData(ctx){
  return db.prepare(`
    SELECT id,psc,is_frozen FROM users WHERE id=?
  `).get(String(ctx.from.id));
}

function agenda(){
  const day=new Date(Date.now()+7*3600000).getUTCDay();

  const ideas=[
    'Weekend recap. Ceritain satu hal menarik minggu ini.',
    'Music exchange. Tuker rekomendasi satu lagu.',
    'Mabar Arena atau challenge bareng.',
    'Photobooth bareng teman markas.',
    'Bikin karya atau moodboard random.',
    'Game night. Pilih game yang disepakati bareng.',
    'Nongkrong santai sambil tebak-tebakan.'
  ];

  return {
    id:'agenda:'+day,
    text:'Kalau belum ada rencana, gua punya ide. '+ideas[day]
  };
}

async function respond(ctx,text){
  if(!allowed(ctx)||!enabled()||!reserve(ctx))return;

  const member=recognizeMember(ctx.from);
  const account=memberData(ctx);

  if(!member||!account||Number(account.is_frozen)!==0)return;

  const uid=String(ctx.from.id);
  const cid=String(ctx.chat.id);

  const previous=context.get(cid,uid);

  let intent=classifyIntent(text);

  if(intent==='followup'){
    intent=previous?.intent||'greeting';

    if(['attendance','wallet','identity'].includes(intent)){
      intent='greeting';
    }
  }

  let answer;

  const knowledge=knowledgeAnswer(
    uid,text,
    ctx.chat.type==='private'
      ?'telegram-private':'telegram-group'
  );

  if(knowledge){
    answer={
      id:'knowledge:'+knowledge.intent,
      text:knowledge.text
    };

    intent=knowledge.intent;

  }else if(ctx.chat.type==='private' &&
     !['attendance','wallet'].includes(intent)){
    const result=livingConversation.answer(
      'telegram-private',
      uid,text,{}
    );

    answer={
      id:'living:'+result.intent,
      text:result.text
    };

    intent=result.intent;

  }else if(intent==='attendance'){
    answer={
      id:'attendance',
      text:ctx.chat.type==='private'
        ?attendanceResponse(member)
        :'Cek streak absen lewat chat pribadi gua ya.'
    };

  }else if(intent==='wallet'){
    answer={
      id:'wallet',
      text:ctx.chat.type!=='private'
        ?'Saldo lu cuma gua kasih lewat chat pribadi.'
        :account
          ?'Saldo lu sekarang '+account.psc+' PSC.'
          :'PunkID lu belum terdaftar.'
    };

  }else if(intent==='agenda'){
    answer=agenda();

  }else if(intent==='activity'||intent==='time'){
    answer=activityDialogue();

  }else{
    answer=chooseDialogue(intent,previous);
  }

  const message=await ctx.reply(answer.text,{
    reply_parameters:{
      message_id:ctx.message.message_id,
      allow_sending_without_reply:true
    }
  });

  context.remember(cid,uid,intent,answer.id);

  if(message?.message_id){
    replyIds.set(cid+':'+message.message_id,{
      uid,at:Date.now()
    });
  }
}

export function registerRakaNpc(bot){
  if(registered)return;
  registered=true;

  bot.command('raka',async ctx=>{
    if(!allowed(ctx)||!enabled())return;

    const text=String(ctx.match||'').trim();

    if(text){
      await respond(ctx,text);
      return;
    }

    await respond(ctx,'mas raka');
  });

  bot.command('rakaforget',async ctx=>{
    if(!allowed(ctx)||ctx.chat.type!=='private')return;

    context.clear(ctx.chat.id,ctx.from.id);
    livingConversation.clear('telegram-private',String(ctx.from.id));

    for(const [key,value] of replyIds){
      if(key.startsWith(String(ctx.chat.id)+':')&&
         value.uid===String(ctx.from.id)){
        replyIds.delete(key);
      }
    }

    await ctx.reply('Konteks percakapan pribadi kita udah gua bersihin.');
  });

  bot.on('message:text',async(ctx,next)=>{
    if(!allowed(ctx)||!enabled())return next();

    const text=String(ctx.message.text||'').trim();

    if(!text||text.startsWith('/')||
       !isAddressed(ctx,text)){
      return next();
    }

    try{
      await respond(ctx,text);
    }catch(err){
      console.error('[Raka NPC]',err.name);
    }

    return next();
  });
}
