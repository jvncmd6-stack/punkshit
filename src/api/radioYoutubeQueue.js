
import { db } from '../database/db.js';
import { requireUser } from '../middlewares/authTma.js';

export function initYoutubeQueue(database=db) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS radio_youtube_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL,
      title TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      message TEXT DEFAULT '',
      status TEXT DEFAULT 'waiting',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS radio_youtube_votes (
      queue_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(queue_id,user_id),
      FOREIGN KEY(queue_id)
        REFERENCES radio_youtube_queue(id)
        ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS radio_yt_unique_waiting
    ON radio_youtube_queue(video_id)
    WHERE status='waiting';

    CREATE INDEX IF NOT EXISTS radio_yt_user_status
    ON radio_youtube_queue(user_id,status);
  `);
}

function fail(message,status=400) {
  const err = new Error(message);
  err.status=status;
  throw err;
}

export function getYoutubeQueue(userId,database=db) {
  return database.prepare(`
    SELECT
      q.id,
      q.video_id AS videoId,
      q.title,
      q.user_name AS userName,
      q.message,
      q.created_at AS createdAt,
      CASE WHEN q.user_id=? THEN 1 ELSE 0 END AS mine,
      COUNT(v.user_id) AS votes,
      MAX(CASE WHEN v.user_id=? THEN 1 ELSE 0 END) AS voted
    FROM radio_youtube_queue q
    LEFT JOIN radio_youtube_votes v ON v.queue_id=q.id
    WHERE q.status='waiting'
    GROUP BY q.id
    ORDER BY votes DESC,q.created_at ASC,q.id ASC
    LIMIT 100
  `).all(String(userId),String(userId));
}

export function createYoutubeQueue(parseVideoId,database=db) {
  const request = database.transaction((user,body)=>{
    const videoId=parseVideoId(body.url);
    const title=String(body.title || '').trim().slice(0,100);
    const message=String(body.message || '').trim().slice(0,100);
    const uid=String(user.id);

    if (!videoId || title.length<2) {
      fail('Isi judul dan link YouTube yang valid.');
    }

    const count=database.prepare(`
      SELECT COUNT(*) AS c
      FROM radio_youtube_queue
      WHERE user_id=? AND status='waiting'
    `).get(uid).c;

    if (count>=3) {
      fail('Maksimal tiga lagu dalam antrean.',429);
    }

    const total=database.prepare(`
      SELECT COUNT(*) AS c
      FROM radio_youtube_queue
      WHERE status='waiting'
    `).get().c;

    if (total>=100) {
      fail('Antrean radio sedang penuh.',429);
    }

    const duplicate=database.prepare(`
      SELECT id FROM radio_youtube_queue
      WHERE video_id=? AND status='waiting'
    `).get(videoId);

    if (duplicate) {
      fail('Lagu ini sudah ada dalam antrean.',409);
    }

    database.prepare(`
      INSERT INTO radio_youtube_queue
        (video_id,title,user_id,user_name,message,created_at)
      VALUES (?,?,?,?,?,?)
    `).run(
      videoId,title,uid,
      String(user.name || 'Member').slice(0,100),
      message,Date.now()
    );
  });

  const vote=database.transaction((uid,id,enabled)=>{
    const item=database.prepare(`
      SELECT id FROM radio_youtube_queue
      WHERE id=? AND status='waiting'
    `).get(id);

    if (!item) fail('Lagu sudah tidak mengantre.',404);

    if (enabled) {
      database.prepare(`
        INSERT OR IGNORE INTO radio_youtube_votes
          (queue_id,user_id,created_at)
        VALUES (?,?,?)
      `).run(id,String(uid),Date.now());
    } else {
      database.prepare(`
        DELETE FROM radio_youtube_votes
        WHERE queue_id=? AND user_id=?
      `).run(id,String(uid));
    }
  });

  const cancel=database.transaction((uid,id,staff)=>{
    const item=database.prepare(`
      SELECT user_id FROM radio_youtube_queue
      WHERE id=? AND status='waiting'
    `).get(id);

    if (!item) fail('Lagu tidak ditemukan.',404);

    if (!staff && String(item.user_id)!==String(uid)) {
      fail('Bukan request milik lu.',403);
    }

    database.prepare(`
      UPDATE radio_youtube_queue
      SET status='cancelled' WHERE id=?
    `).run(id);
  });

  return {request,vote,cancel};
}

function readId(body) {
  const id=body.id;

  if (!Number.isSafeInteger(id) || id<1) {
    fail('ID lagu tidak valid.');
  }

  return id;
}

export function registerYoutubeQueue(router,services) {
  const {
    parseVideoId,
    canControl,
    createRoomEngine,
    readRoom
  }=services;

  const engine=createYoutubeQueue(parseVideoId);

  function route(handler) {
    return (req,res)=>{
      res.set('Cache-Control','private, no-store');

      try {
        if (
          String(req.tgUser?.id || '')!==
          String(req.dbUser?.id || '') ||
          !req.tgUser?.id
        ) {
          fail('Identitas tidak valid.',403);
        }

        if (
          req.method!=='GET' &&
          Number(req.dbUser.is_frozen)===1
        ) {
          fail('Akun sedang dibatasi.',403);
        }

        const result=handler(req);

        res.json({
          ok:true,
          list:getYoutubeQueue(req.dbUser.id),
          ...result
        });
      } catch (err) {
        if ([400,403,404,409,429].includes(err.status)) {
          return res.status(err.status).json({
            error:err.message
          });
        }

        console.error('[YouTube Queue]',err.name);

        res.status(500).json({
          error:'Antrean belum bisa diproses.'
        });
      }
    };
  }

  router.get(
    '/radio/youtube/queue',
    requireUser,
    route(()=>({}))
  );

  router.post(
    '/radio/youtube/request',
    requireUser,
    route(req=>{
      engine.request(req.dbUser,req.body || {});
    })
  );

  router.post(
    '/radio/youtube/vote',
    requireUser,
    route(req=>{
      const body=req.body || {};

      if (typeof body.enabled!=='boolean') {
        fail('Status vote tidak valid.');
      }

      engine.vote(
        req.dbUser.id,
        readId(body),
        body.enabled
      );
    })
  );

  router.post(
    '/radio/youtube/cancel',
    requireUser,
    route(req=>{
      engine.cancel(
        req.dbUser.id,
        readId(req.body || {}),
        canControl(req)
      );
    })
  );

  const next=db.transaction((actor,revision)=>{
    const room=readRoom();

    if (revision!==room.revision) {
      fail('Radio sudah berubah. Refresh dulu.',409);
    }

    const item=db.prepare(`
      SELECT q.*,COUNT(v.user_id) AS votes
      FROM radio_youtube_queue q
      LEFT JOIN radio_youtube_votes v ON v.queue_id=q.id
      WHERE q.status='waiting'
      GROUP BY q.id
      ORDER BY votes DESC,q.created_at ASC,q.id ASC
      LIMIT 1
    `).get();

    if (!item) {
      fail('Antrean lagu kosong.',404);
    }

    const control=createRoomEngine();

    let state=control({
      action:'load',
      url:item.video_id,
      title:item.title,
      revision:room.revision
    },actor);

    state=control({
      action:'play',
      revision:state.revision
    },actor);

    db.prepare(`
      UPDATE radio_youtube_queue
      SET status='selected' WHERE id=?
    `).run(item.id);

    return state;
  });


  const autoNext=db.transaction((actor,body)=>{
    const room=readRoom();

    if (body.revision!==room.revision ||
        body.videoId!==room.videoId) {
      fail('Sesi radio sudah berubah.',409);
    }

    if (room.status!=='playing') {
      fail('Radio tidak sedang diputar.',409);
    }

    const duration=body.duration;

    if (typeof duration!=='number' ||
        !Number.isFinite(duration) ||
        duration<=0 || duration>86400) {
      fail('Durasi lagu tidak valid.');
    }

    if (room.position<duration-2) {
      fail('Lagu belum selesai.',409);
    }

    const waiting=db.prepare(`
      SELECT id FROM radio_youtube_queue
      WHERE status='waiting' LIMIT 1
    `).get();

    if (waiting) {
      return next(actor,room.revision);
    }

    return createRoomEngine()({
      action:'stop',
      revision:room.revision
    },actor);
  });

  router.post(
    '/radio/youtube/auto-next',
    requireUser,
    route(req=>{
      if (!canControl(req)) {
        fail('Khusus pengurus radio.',403);
      }

      return {
        room:autoNext(
          req.dbUser.id,
          req.body || {}
        )
      };
    })
  );

  router.post(
    '/radio/youtube/next',
    requireUser,
    route(req=>{
      if (!canControl(req)) {
        fail('Khusus pengurus radio.',403);
      }

      return {
        room:next(
          req.dbUser.id,
          req.body?.revision
        )
      };
    })
  );
}
