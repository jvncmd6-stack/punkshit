import { initRadioLibrary, registerRadioLibrary } from './radioLibrary.js';
import { registerRadioPresence } from './radioPresence.js';
import { initYoutubeQueue, registerYoutubeQueue } from './radioYoutubeQueue.js';

import { Router } from 'express';
import { db } from '../database/db.js';
import { ENV } from '../config/env.js';
import { requireUser } from '../middlewares/authTma.js';

export const radioRoomRouter = Router();

export function initRadioRoom(database=db) {
  initRadioLibrary(database);
  initYoutubeQueue(database);
  database.exec(`
    CREATE TABLE IF NOT EXISTS radio_room (
      id INTEGER PRIMARY KEY CHECK(id=1),
      video_id TEXT DEFAULT '',
      title TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'idle',
      position REAL NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      revision INTEGER NOT NULL DEFAULT 0
    );
  `);

  database.prepare(`
    INSERT OR IGNORE INTO radio_room
      (id,updated_at)
    VALUES (1,?)
  `).run(Date.now());
}

function fail(message,status=400) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export function parseVideoId(value) {
  const raw = String(value || '').trim();

  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) {
    return raw;
  }

  try {
    const u = new URL(raw);

    if (u.protocol !== 'https:' ||
        u.username || u.password || u.port) {
      return null;
    }

    let id = '';

    if (u.hostname === 'youtu.be') {
      id = u.pathname.split('/')[1];
    } else if ([
      'youtube.com','www.youtube.com',
      'm.youtube.com','music.youtube.com'
    ].includes(u.hostname)) {
      if (u.pathname === '/watch') {
        id = u.searchParams.get('v');
      } else {
        const p = u.pathname.split('/');
        if (['shorts','embed','live'].includes(p[1])) {
          id = p[2];
        }
      }
    }

    return /^[A-Za-z0-9_-]{11}$/.test(id || '')
      ? id : null;
  } catch {
    return null;
  }
}

function positionAt(row,now) {
  const elapsed = row.status === 'playing'
    ? Math.max(0,now-row.updated_at)/1000
    : 0;

  return Math.max(0,row.position+elapsed);
}

export function readRoom(database=db) {
  const row = database.prepare(`
    SELECT * FROM radio_room WHERE id=1
  `).get();

  const now = Date.now();

  return {
    videoId:row.video_id || null,
    title:row.title,
    status:row.status,
    position:positionAt(row,now),
    revision:row.revision,
    serverTime:now
  };
}

function canControl(req) {
  const id = String(req.tgUser?.id || '');

  if (!id || id!==String(req.dbUser?.id || '')) {
    return false;
  }

  if (Number(req.dbUser.is_frozen)===1) {
    return false;
  }

  return (ENV.OWNER_IDS || []).map(String).includes(id)
    || req.dbUser.role==='admin';
}

export function createRoomEngine(database=db) {
  return database.transaction((body,actor)=>{
    const row = database.prepare(`
      SELECT * FROM radio_room WHERE id=1
    `).get();

    if (!Number.isSafeInteger(body.revision) ||
        body.revision!==row.revision) {
      fail('Sesi sudah berubah. Refresh dulu.',409);
    }

    const now = Date.now();
    const action = String(body.action || '');

    let video = row.video_id;
    let title = row.title;
    let status = row.status;
    let position = positionAt(row,now);

    if (action==='load') {
      video = parseVideoId(body.url);

      if (!video) {
        fail('Link YouTube tidak valid.');
      }

      title = String(body.title || 'YouTube video')
        .trim().slice(0,100);

      status = 'paused';
      position = 0;

    } else if (action==='stop') {
      video = '';
      title = '';
      status = 'idle';
      position = 0;

    } else {
      if (!video) {
        fail('Belum ada lagu aktif.',409);
      }

      if (action==='play') {
        status = 'playing';

      } else if (action==='pause') {
        status = 'paused';

      } else if (action==='seek') {
        if (typeof body.position !== 'number' ||
            !Number.isFinite(body.position) ||
            body.position<0 ||
            body.position>86400) {
          fail('Posisi pemutaran tidak valid.');
        }

        position = body.position;

      } else {
        fail('Perintah tidak valid.');
      }
    }

    database.prepare(`
      UPDATE radio_room
      SET video_id=?,title=?,status=?,
          position=?,updated_at=?,
          revision=revision+1
      WHERE id=1
    `).run(video,title,status,position,now);

    database.prepare(`
      INSERT INTO audit_logs
        (actor_id,action,detail,created_at)
      VALUES (?,?,?,?)
    `).run(
      String(actor),
      'RADIO_ROOM_'+action.toUpperCase(),
      video,
      now
    );

    return readRoom(database);
  });
}

function protect(res) {
  res.set('Cache-Control','private, no-store');
}

radioRoomRouter.get(
  '/radio/room',
  requireUser,
  (req,res)=>{
    protect(res);

    res.json({
      ...readRoom(),
      canControl:canControl(req)
    });
  }
);

radioRoomRouter.post(
  '/radio/room/control',
  requireUser,
  (req,res)=>{
    protect(res);

    if (!canControl(req)) {
      return res.status(403).json({
        error:'Khusus pengurus Radio Punkshit.'
      });
    }

    try {
      const state = createRoomEngine()(
        req.body || {},
        req.dbUser.id
      );

      res.json({
        ...state,
        canControl:true
      });

    } catch (err) {
      if ([400,409].includes(err.status)) {
        return res.status(err.status).json({
          error:err.message
        });
      }

      console.error('[Radio Room]',err.name);

      res.status(500).json({
        error:'Radio Room belum bisa diproses.'
      });
    }
  }
);

registerYoutubeQueue(radioRoomRouter,{
  parseVideoId,
  canControl,
  createRoomEngine,
  readRoom
});


registerRadioPresence(
  radioRoomRouter,
  readRoom
);


registerRadioLibrary(
  radioRoomRouter,
  parseVideoId
);
