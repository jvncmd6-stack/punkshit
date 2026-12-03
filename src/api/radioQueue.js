import { radioRoomRouter, initRadioRoom } from './radioRoom.js';

import { Router } from 'express';
import { db } from '../database/db.js';
import { requireUser } from '../middlewares/authTma.js';
import { ENV } from '../config/env.js';

export const radioQueueRouter = Router();
radioQueueRouter.use(radioRoomRouter);

export function initRadioQueue(database=db) {
  initRadioRoom(database);
  const columns = database.pragma(
    'table_info(radio_queue)'
  ).map(c=>c.name);

  for (const field of [
    'started_at','finished_at'
  ]) {
    if (!columns.includes(field)) {
      database.exec(
        'ALTER TABLE radio_queue ADD COLUMN '+
        field+' INTEGER DEFAULT NULL'
      );
    }
  }

  database.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS radio_single_playing
    ON radio_queue(status)
    WHERE status='playing';

    CREATE INDEX IF NOT EXISTS radio_status_order
    ON radio_queue(status,id);
  `);
}

const fields = `
  id,
  user_name AS userName,
  source_type AS sourceType,
  song,
  link,
  message,
  status,
  created_at AS createdAt,
  started_at AS startedAt,
  finished_at AS finishedAt
`;

export function getRadioState(database=db) {
  const current = database.prepare(`
    SELECT ${fields}
    FROM radio_queue
    WHERE status='playing'
    LIMIT 1
  `).get() || null;

  const list = database.prepare(`
    SELECT ${fields}
    FROM radio_queue
    WHERE status='waiting'
    ORDER BY id ASC
    LIMIT 50
  `).all();

  const history = database.prepare(`
    SELECT ${fields}
    FROM radio_queue
    WHERE status IN ('played','skipped')
    ORDER BY COALESCE(finished_at,created_at) DESC,id DESC
    LIMIT 30
  `).all();

  const queueCount = database.prepare(`
    SELECT COUNT(*) AS total
    FROM radio_queue
    WHERE status='waiting'
  `).get().total;

  return {
    current,
    list,
    history,
    queueCount,
    playbackMode:'manual_dj',
    serverTime:Date.now()
  };
}

function fail(message,status=409) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export function createRadioEngine(database=db) {
  const start = database.transaction(
    (id,actor)=>{
      const active = database.prepare(`
        SELECT id FROM radio_queue
        WHERE status='playing'
      `).get();

      if (active) {
        fail('Selesaikan lagu aktif terlebih dahulu.');
      }

      const next = id
        ? database.prepare(`
            SELECT id FROM radio_queue
            WHERE id=? AND status='waiting'
          `).get(id)
        : database.prepare(`
            SELECT id FROM radio_queue
            WHERE status='waiting'
            ORDER BY id ASC LIMIT 1
          `).get();

      if (!next) {
        fail('Lagu tidak ditemukan dalam antrean.',404);
      }

      const result = database.prepare(`
        UPDATE radio_queue
        SET status='playing',
            started_at=?,
            finished_at=NULL
        WHERE id=? AND status='waiting'
      `).run(Date.now(),next.id);

      if (result.changes!==1) {
        fail('Antrean sudah berubah.');
      }

      audit(actor,'RADIO_START',next.id);

      return getRadioState(database);
    }
  );

  const finish = database.transaction(
    (id,actor,status)=>{
      if (!['played','skipped'].includes(status)) {
        fail('Status tidak valid.',400);
      }

      const result = database.prepare(`
        UPDATE radio_queue
        SET status=?,finished_at=?
        WHERE id=? AND status='playing'
      `).run(status,Date.now(),id);

      if (result.changes!==1) {
        fail('Lagu tersebut bukan lagu aktif.');
      }

      audit(
        actor,
        status==='played'?'RADIO_FINISH':'RADIO_SKIP',
        id
      );

      return getRadioState(database);
    }
  );

  const cancel = database.transaction(
    (id,actor)=>{
      const result = database.prepare(`
        UPDATE radio_queue
        SET status='skipped',finished_at=?
        WHERE id=? AND status='waiting'
      `).run(Date.now(),id);

      if (result.changes!==1) {
        fail('Lagu sudah tidak ada dalam antrean.');
      }

      audit(actor,'RADIO_CANCEL',id);

      return getRadioState(database);
    }
  );

  function audit(actor,action,id) {
    database.prepare(`
      INSERT INTO audit_logs
        (actor_id,action,detail,created_at)
      VALUES (?,?,?,?)
    `).run(
      String(actor),
      action,
      'Radio request #'+id,
      Date.now()
    );
  }

  return {start,finish,cancel};
}

function requireDj(req,res,next) {
  const id = String(req.tgUser?.id || '');

  if (!id || id!==String(req.dbUser?.id || '')) {
    return res.status(403).json({
      error:'Identitas tidak terverifikasi.'
    });
  }

  const user = db.prepare(`
    SELECT id,role,is_frozen
    FROM users WHERE id=?
  `).get(id);

  const owners = Array.isArray(ENV.OWNER_IDS)
    ? ENV.OWNER_IDS.map(String)
    : String(ENV.OWNER_IDS || '')
      .split(/[\s,]+/).filter(Boolean);

  if (!user || Number(user.is_frozen)===1) {
    return res.status(403).json({
      error:'Akses akun dibatasi.'
    });
  }

  if (!owners.includes(id) && user.role!=='admin') {
    return res.status(403).json({
      error:'Khusus DJ owner atau admin.'
    });
  }

  next();
}

function action(handler) {
  return (req,res)=>{
    try {
      const state = handler(req);

      res.set('Cache-Control','private, no-store');
      res.json({ok:true,...state});

    } catch (err) {
      if ([400,404,409].includes(err.status)) {
        return res.status(err.status).json({
          error:err.message
        });
      }

      console.error('[Radio Queue]',err.name);

      res.status(500).json({
        error:'Radio Gang belum bisa memproses tindakan.'
      });
    }
  };
}

function readId(req,optional=false) {
  const raw = req.body?.id;

  if (optional && (raw===undefined || raw===null)) {
    return null;
  }

  const id = Number(raw);

  if (!Number.isSafeInteger(id) || id<1) {
    fail('ID lagu tidak valid.',400);
  }

  return id;
}

radioQueueRouter.get(
  '/radio/state',
  requireUser,
  action(()=>getRadioState())
);

radioQueueRouter.post(
  '/radio/dj/start',
  requireUser,
  requireDj,
  action(req=>createRadioEngine().start(
    readId(req,true),
    req.dbUser.id
  ))
);

radioQueueRouter.post(
  '/radio/dj/finish',
  requireUser,
  requireDj,
  action(req=>createRadioEngine().finish(
    readId(req),
    req.dbUser.id,
    'played'
  ))
);

radioQueueRouter.post(
  '/radio/dj/skip',
  requireUser,
  requireDj,
  action(req=>createRadioEngine().finish(
    readId(req),
    req.dbUser.id,
    'skipped'
  ))
);

radioQueueRouter.post(
  '/radio/dj/cancel',
  requireUser,
  requireDj,
  action(req=>createRadioEngine().cancel(
    readId(req),
    req.dbUser.id
  ))
);
