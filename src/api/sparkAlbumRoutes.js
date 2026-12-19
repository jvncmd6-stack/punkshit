import { Router, raw } from 'express';

const MAX_BYTES = 500 * 1024;
const MAX_PHOTOS = 30;

export function createSparkAlbumRouter(db,journal) {
  const router = Router();

  db.exec(`
    CREATE TABLE IF NOT EXISTS spark_journal_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pair_id INTEGER NOT NULL
        REFERENCES spark_journal_sessions(pair_id)
        ON DELETE CASCADE,
      author_id TEXT NOT NULL,
      pet_name TEXT NOT NULL,
      streak INTEGER NOT NULL,
      image BLOB NOT NULL
        CHECK(length(image) <= 512000),
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS spark_album_pair_idx
      ON spark_journal_photos(pair_id,id DESC);
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS v34_journal_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pair_id INTEGER NOT NULL
        REFERENCES v34_journal_sessions(pair_id)
        ON DELETE CASCADE,
      author_id TEXT NOT NULL,
      pet_name TEXT NOT NULL,
      streak INTEGER NOT NULL,
      image BLOB NOT NULL
        CHECK(length(image) <= 512000),
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS v34_album_pair_idx
      ON v34_journal_photos(pair_id,id DESC);
  `);

  function fail(status,message) {
    throw Object.assign(new Error(message),{
      status
    });
  }

  function access(req,active=true) {
    const user = journal.actor(req);

    const state = journal.state(
      user,req.params.pairId,false
    );

    if (active && !state.active) {
      fail(403,'Kedua partner harus menyetujui Journal.');
    }

    return {user,state};
  }

  function handle(fn) {
    return (req,res) => {
      res.set('Cache-Control','private, no-store');
      res.set('X-Content-Type-Options','nosniff');

      try {
        fn(req,res);
      } catch (err) {
        const status = Number(err.status);

        if (status >= 400 && status < 500) {
          return res.status(status).json({
            ok:false,
            message:err.message
          });
        }

        console.error(
          '[Spark Album]',err.code || 'ERROR'
        );

        res.status(500).json({
          ok:false,
          message:'Album sedang mengalami gangguan.'
        });
      }
    };
  }

  const base = '/spark/journal/:pairId/photos';

  router.get(base,handle((req,res) => {
    const {user,state} = access(req);

    const photos = db.prepare(`
      SELECT id,pet_name AS petName,
        streak,created_at AS createdAt,
        author_id=? AS mine,
        length(image) AS bytes
      FROM v34_journal_photos
      WHERE pair_id=?
      ORDER BY id DESC
    `).all(user.uid,state.pairId);

    res.json({ok:true,photos,max:MAX_PHOTOS});
  }));

  router.post(
    base,
    raw({
      type:'image/jpeg',
      limit:MAX_BYTES
    }),
    handle((req,res) => {
      const image = req.body;

      if (!req.is('image/jpeg')
          || !Buffer.isBuffer(image)
          || image.length < 16
          || image.length > MAX_BYTES
          || image[0] !== 255
          || image[1] !== 216
          || image[2] !== 255
          || image[image.length-2] !== 255
          || image[image.length-1] !== 217) {
        fail(400,'Format atau ukuran JPEG tidak valid.');
      }

      const result = db.transaction(() => {
        const {user,state} = access(req);

        const count = db.prepare(`
          SELECT COUNT(*) AS n
          FROM v34_journal_photos
          WHERE pair_id=?
        `).get(state.pairId).n;

        if (count >= MAX_PHOTOS) {
          fail(409,'Album penuh. Maksimal 30 foto.');
        }

        return db.prepare(`
          INSERT INTO v34_journal_photos(
            pair_id,author_id,pet_name,
            streak,image,created_at
          ) VALUES(?,?,?,?,?,?)
        `).run(
          state.pairId,user.uid,state.petName,
          state.streak,image,Date.now()
        );
      }).immediate();

      res.status(201).json({
        ok:true,
        id:Number(result.lastInsertRowid)
      });
    })
  );

  router.get(base+'/:photoId',handle((req,res) => {
    const {state} = access(req);

    const photo = db.prepare(`
      SELECT image FROM v34_journal_photos
      WHERE pair_id=? AND id=?
    `).get(state.pairId,req.params.photoId);

    if (!photo) fail(404,'Foto tidak ditemukan.');

    res.set('Content-Type','image/jpeg');
    res.set('Content-Disposition','inline');
    res.send(photo.image);
  }));

  router.delete(
    base+'/:photoId',
    handle((req,res) => {
      const result = db.transaction(() => {
        const {user,state} = access(req,false);

        return db.prepare(`
          DELETE FROM v34_journal_photos
          WHERE pair_id=? AND id=? AND author_id=?
        `).run(
          state.pairId,req.params.photoId,user.uid
        );
      }).immediate();

      if (!result.changes) {
        fail(404,'Foto tidak ditemukan.');
      }

      res.json({ok:true});
    })
  );

  router.use((err,req,res,next) => {
    if (err.type === 'entity.too.large') {
      return res.status(413).json({
        ok:false,
        message:'Foto maksimal 500 KB.'
      });
    }

    next(err);
  });

  return router;
}
