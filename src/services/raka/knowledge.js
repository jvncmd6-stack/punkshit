import {db} from '../../database/db.js';
import {missions} from '../../api/missionRoutes.js';
import {initEvents} from '../events/eventEngine.js';
import {livePresence} from '../presence/livePresence.js';
import {createCommunityIntelligence} from './community.js';

export function knowledgeAnswer(uid,text,scope){
  try{
    initEvents();

    const engine=createCommunityIntelligence({
      db,
      missionList:missions,
      onlineIds:()=>livePresence.online()
    });

    return engine.answer(uid,text,scope);

  }catch(err){
    console.error('[Raka knowledge]',err.name);

    return {
      intent:'unavailable',
      text:'Data markas lagi belum bisa gua cek. Coba buka fiturnya langsung ya.',
      action:null,
      source:'unavailable',
      createdAt:Date.now()
    };
  }
}
