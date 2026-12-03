import {ENV} from '../../config/env.js';
import {recordActivity} from './activityEngine.js';

export function trackTelegramActivity(ctx){
  const msg=ctx.message;
  const user=ctx.from;

  if(!msg || !user || user.is_bot)return false;
  if(!ENV.GROUP_ID)return false;

  if(!['group','supergroup'].includes(ctx.chat?.type)){
    return false;
  }

  if(String(ctx.chat.id)!==String(ENV.GROUP_ID)){
    return false;
  }

  if(msg.sender_chat || msg.via_bot || msg.forward_origin){
    return false;
  }

  if(!msg.date || Date.now()-msg.date*1000>600000){
    return false;
  }

  const text=String(msg.text||msg.caption||'').trim();

  if(text.startsWith('/'))return false;

  const normalized=text.replace(/\s+/g,'');
  const meaningful=normalized.match(/[\p{L}\p{N}]/gu)||[];

  if(meaningful.length<5)return false;
  if(new Set(meaningful.map(x=>x.toLowerCase())).size<3){
    return false;
  }

  const source=String(ctx.chat.id)+':'+msg.message_id;

  const chat=recordActivity({
    userId:String(user.id),
    kind:'chat',
    sourceId:source
  });

  const reply=msg.reply_to_message;
  const peer=reply?.from;

  if(peer && !peer.is_bot && !reply.sender_chat &&
     String(peer.id)!==String(user.id)){
    recordActivity({
      userId:String(user.id),
      kind:'social',
      sourceId:source,
      peerId:String(peer.id)
    });
  }

  return chat;
}

export function registerCommunityActivity(bot){
  bot.use(async(ctx,next)=>{
    try{
      trackTelegramActivity(ctx);
    }catch(err){
      console.error('[Community Activity]',err.message);
    }

    return next();
  });
}
