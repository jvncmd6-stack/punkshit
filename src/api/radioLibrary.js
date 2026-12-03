
import { db } from '../database/db.js';
import { requireUser } from '../middlewares/authTma.js';

export function initRadioLibrary(database=db) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS radio_favorites (
      user_id TEXT NOT NULL,
      video_id TEXT NOT NULL,
      title TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(user_id,video_id)
    );

    CREATE TABLE IF NOT EXISTS radio_playlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS radio_playlist_tracks (
      playlist_id INTEGER NOT NULL,
      video_id TEXT NOT NULL,
      title TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(playlist_id,video_id),
      FOREIGN KEY(playlist_id)
        REFERENCES radio_playlists(id)
        ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS radio_playlist_owner
    ON radio_playlists(user_id);
  `);
}

function fail(message,status=400) {
  const err=new Error(message);
  err.status=status;
  throw err;
}

function readId(value) {
  if(!Number.isSafeInteger(value) || value<1){
    fail('ID playlist tidak valid.');
  }
  return value;
}

function ownedPlaylist(uid,id) {
  const item=db.prepare(`
    SELECT id,name FROM radio_playlists
    WHERE id=? AND user_id=?
  `).get(id,uid);

  if(!item) fail('Playlist tidak ditemukan.',404);

  return item;
}

function getLibrary(uid) {
  const favorites=db.prepare(`
    SELECT video_id AS videoId,
           title,created_at AS createdAt
    FROM radio_favorites
    WHERE user_id=?
    ORDER BY created_at DESC
  `).all(uid);

  const playlists=db.prepare(`
    SELECT p.id,p.name,
           COUNT(t.video_id) AS trackCount
    FROM radio_playlists p
    LEFT JOIN radio_playlist_tracks t
      ON t.playlist_id=p.id
    WHERE p.user_id=?
    GROUP BY p.id
    ORDER BY p.created_at DESC
  `).all(uid);

  const history=db.prepare(`
    SELECT video_id AS videoId,
           title,status,created_at AS createdAt
    FROM radio_youtube_queue
    WHERE user_id=?
    ORDER BY created_at DESC,id DESC
    LIMIT 50
  `).all(uid);

  const stats=db.prepare(`
    SELECT COUNT(*) AS requests,
           COALESCE(SUM(
             CASE WHEN status='selected'
             THEN 1 ELSE 0 END
           ),0) AS selected
    FROM radio_youtube_queue
    WHERE user_id=?
  `).get(uid);

  return {
    favorites,
    playlists,
    history,
    stats:{
      ...stats,
      favorites:favorites.length,
      playlists:playlists.length
    }
  };
}

export function registerRadioLibrary(router,parseVideoId) {
  function route(handler) {
    return (req,res)=>{
      res.set('Cache-Control','private, no-store');

      try {
        const uid=String(req.tgUser?.id || '');

        if(!uid ||
           uid!==String(req.dbUser?.id || '')){
          fail('Identitas tidak valid.',403);
        }

        if(req.method!=='GET' &&
           Number(req.dbUser.is_frozen)===1){
          fail('Akun sedang dibatasi.',403);
        }

        const result=handler(uid,req.body || {},req);

        res.json({ok:true,...result});

      }catch(err){
        if([400,403,404,409,429].includes(err.status)){
          return res.status(err.status).json({
            error:err.message
          });
        }

        console.error('[Radio Library]',err.name);

        res.status(500).json({
          error:'Music Library belum tersedia.'
        });
      }
    };
  }

  function track(body) {
    const videoId=parseVideoId(body.videoId || body.url);
    const title=String(body.title || '').trim().slice(0,100);

    if(!videoId || title.length<2){
      fail('Informasi lagu tidak valid.');
    }

    return {videoId,title};
  }

  router.get(
    '/radio/library',
    requireUser,
    route(uid=>getLibrary(uid))
  );

  const favorite=db.transaction((uid,body)=>{
    const videoId=parseVideoId(body.videoId || body.url);

    if(!videoId || typeof body.enabled!=='boolean'){
      fail('Data favorit tidak valid.');
    }

    if(!body.enabled){
      db.prepare(`
        DELETE FROM radio_favorites
        WHERE user_id=? AND video_id=?
      `).run(uid,videoId);

      return;
    }

    const song=track(body);

    const existing=db.prepare(`
      SELECT 1 FROM radio_favorites
      WHERE user_id=? AND video_id=?
    `).get(uid,videoId);

    if(existing) return;

    const count=db.prepare(`
      SELECT COUNT(*) AS c
      FROM radio_favorites WHERE user_id=?
    `).get(uid).c;

    if(count>=200){
      fail('Maksimal 200 lagu favorit.',429);
    }

    db.prepare(`
      INSERT INTO radio_favorites
        (user_id,video_id,title,created_at)
      VALUES (?,?,?,?)
    `).run(uid,videoId,song.title,Date.now());
  });

  router.post(
    '/radio/library/favorite',
    requireUser,
    route((uid,body)=>{
      favorite(uid,body);
      return getLibrary(uid);
    })
  );

  const createPlaylist=db.transaction((uid,body)=>{
    const name=String(body.name || '').trim().slice(0,50);

    if(name.length<2){
      fail('Nama playlist minimal dua karakter.');
    }

    const count=db.prepare(`
      SELECT COUNT(*) AS c
      FROM radio_playlists WHERE user_id=?
    `).get(uid).c;

    if(count>=10){
      fail('Maksimal 10 playlist.',429);
    }

    db.prepare(`
      INSERT INTO radio_playlists
        (user_id,name,created_at)
      VALUES (?,?,?)
    `).run(uid,name,Date.now());
  });

  router.post(
    '/radio/library/playlist',
    requireUser,
    route((uid,body)=>{
      createPlaylist(uid,body);
      return getLibrary(uid);
    })
  );

  router.get(
    '/radio/library/playlist/:id',
    requireUser,
    route((uid,body,req)=>{
      const id=readId(Number(req.params.id));
      const playlist=ownedPlaylist(uid,id);

      const tracks=db.prepare(`
        SELECT video_id AS videoId,
               title,created_at AS createdAt
        FROM radio_playlist_tracks
        WHERE playlist_id=?
        ORDER BY created_at ASC
      `).all(id);

      return {playlist,tracks};
    })
  );

  const addTrack=db.transaction((uid,body)=>{
    const id=readId(body.id);
    ownedPlaylist(uid,id);

    const song=track(body);

    const existing=db.prepare(`
      SELECT 1 FROM radio_playlist_tracks
      WHERE playlist_id=? AND video_id=?
    `).get(id,song.videoId);

    if(existing) return;

    const count=db.prepare(`
      SELECT COUNT(*) AS c
      FROM radio_playlist_tracks
      WHERE playlist_id=?
    `).get(id).c;

    if(count>=100){
      fail('Maksimal 100 lagu per playlist.',429);
    }

    db.prepare(`
      INSERT INTO radio_playlist_tracks
        (playlist_id,video_id,title,created_at)
      VALUES (?,?,?,?)
    `).run(id,song.videoId,song.title,Date.now());
  });

  router.post(
    '/radio/library/playlist/add',
    requireUser,
    route((uid,body)=>{
      addTrack(uid,body);
      return getLibrary(uid);
    })
  );

  router.post(
    '/radio/library/playlist/remove',
    requireUser,
    route((uid,body)=>{
      const id=readId(body.id);
      ownedPlaylist(uid,id);

      const videoId=parseVideoId(body.videoId);

      if(!videoId) fail('Video tidak valid.');

      db.prepare(`
        DELETE FROM radio_playlist_tracks
        WHERE playlist_id=? AND video_id=?
      `).run(id,videoId);

      return getLibrary(uid);
    })
  );

  router.post(
    '/radio/library/playlist/rename',
    requireUser,
    route((uid,body)=>{
      const id=readId(body.id);
      ownedPlaylist(uid,id);

      const name=String(body.name || '').trim().slice(0,50);

      if(name.length<2) fail('Nama terlalu pendek.');

      db.prepare(`
        UPDATE radio_playlists SET name=?
        WHERE id=? AND user_id=?
      `).run(name,id,uid);

      return getLibrary(uid);
    })
  );

  const deletePlaylist=db.transaction((uid,id)=>{
    ownedPlaylist(uid,id);

    db.prepare(`
      DELETE FROM radio_playlist_tracks
      WHERE playlist_id=?
    `).run(id);

    db.prepare(`
      DELETE FROM radio_playlists
      WHERE id=? AND user_id=?
    `).run(id,uid);
  });

  router.post(
    '/radio/library/playlist/delete',
    requireUser,
    route((uid,body)=>{
      deletePlaylist(uid,readId(body.id));
      return getLibrary(uid);
    })
  );
}
