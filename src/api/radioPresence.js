
import { requireUser } from '../middlewares/authTma.js';

const listeners = new Map();
const cooldowns = new Map();

let reactions = [];
let reactionId = 0;

const TTL = 15000;
const REACTION_TTL = 15000;
const REACTION_COOLDOWN = 3000;
const MAX_LISTENERS = 500;
const MAX_REACTIONS = 100;

const allowed = new Set([
  '❤️','🔥','🎧','😭','🤘'
]);

function cleanup() {
  const now = Date.now();

  for (const [id,item] of listeners) {
    if (now-item.seenAt>TTL) {
      listeners.delete(id);
    }
  }

  for (const [id,time] of cooldowns) {
    if (now-time>60000) {
      cooldowns.delete(id);
    }
  }

  reactions = reactions.filter(
    item=>now-item.createdAt<REACTION_TTL
  );
}

function identity(req) {
  const id=String(req.tgUser?.id || '');

  if (!id || id!==String(req.dbUser?.id || '')) {
    return null;
  }

  return id;
}

function snapshot(readRoom) {
  cleanup();

  const room=readRoom();

  return {
    count:listeners.size,
    listeners:[...listeners.values()]
      .sort((a,b)=>b.seenAt-a.seenAt)
      .slice(0,50)
      .map(item=>({
        name:item.name,
        listening:item.listening
      })),
    reactions:reactions.filter(
      item=>item.revision===room.revision
    ),
    serverTime:Date.now()
  };
}

export function registerRadioPresence(router,readRoom) {
  function route(handler) {
    return (req,res)=>{
      res.set('Cache-Control','private, no-store');

      const id=identity(req);

      if (!id) {
        return res.status(403).json({
          error:'Identitas tidak valid.'
        });
      }

      if (Number(req.dbUser.is_frozen)===1) {
        listeners.delete(id);

        return res.status(403).json({
          error:'Akun sedang dibatasi.'
        });
      }

      cleanup();

      try {
        handler(req,res,id);
      } catch (err) {
        console.error('[Radio Presence]',err.name);

        res.status(500).json({
          error:'Radio Presence belum tersedia.'
        });
      }
    };
  }

  router.post(
    '/radio/presence/heartbeat',
    requireUser,
    route((req,res,id)=>{
      if (
        listeners.size>=MAX_LISTENERS &&
        !listeners.has(id)
      ) {
        return res.status(429).json({
          error:'Listening Room sedang penuh.'
        });
      }

      listeners.set(id,{
        name:String(
          req.dbUser.name || 'Member'
        ).slice(0,60),
        listening:req.body?.listening===true,
        seenAt:Date.now()
      });

      res.json({
        ok:true,
        ...snapshot(readRoom)
      });
    })
  );

  router.post(
    '/radio/presence/leave',
    requireUser,
    route((req,res,id)=>{
      listeners.delete(id);

      res.json({
        ok:true,
        ...snapshot(readRoom)
      });
    })
  );

  router.get(
    '/radio/presence',
    requireUser,
    route((req,res)=>{
      res.json(snapshot(readRoom));
    })
  );

  router.post(
    '/radio/reaction',
    requireUser,
    route((req,res,id)=>{
      if (!listeners.has(id)) {
        return res.status(409).json({
          error:'Join Radio terlebih dahulu.'
        });
      }

      const emoji=String(req.body?.emoji || '');

      if (!allowed.has(emoji)) {
        return res.status(400).json({
          error:'Reaksi tidak valid.'
        });
      }

      const room=readRoom();

      if (!room.videoId) {
        return res.status(409).json({
          error:'Belum ada lagu aktif.'
        });
      }

      if (req.body?.revision!==room.revision) {
        return res.status(409).json({
          error:'Sesi radio sudah berubah.'
        });
      }

      const now=Date.now();

      if (
        now-(cooldowns.get(id)||0)
        <REACTION_COOLDOWN
      ) {
        return res.status(429).json({
          error:'Santai cuy, jangan spam.'
        });
      }

      cooldowns.set(id,now);

      reactions.push({
        id:++reactionId,
        name:String(
          req.dbUser.name || 'Member'
        ).slice(0,60),
        emoji,
        revision:room.revision,
        createdAt:now
      });

      reactions=reactions.slice(-MAX_REACTIONS);

      res.json({
        ok:true,
        ...snapshot(readRoom)
      });
    })
  );
}

const cleanupTimer=setInterval(cleanup,10000);
cleanupTimer.unref();
