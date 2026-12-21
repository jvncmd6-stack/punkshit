import { publishedThumb65 } from './src/services/profile65.mjs';
import {moments36,MomentError} from "./src/services/moments36.js";
import {installSparkMaintenance} from './src/services/spark/maintenance.js';
import {districtRouter} from './src/api/districtRoutes.js';
import {showcaseRouter} from './src/api/showcase/routes.js';
import {discoveryRouter} from './src/api/discovery/routes.js';
import {connectionsRouter} from './src/api/connections/routes.js';
import {rakaLivingRouter} from './src/api/rakaLivingRoutes.js';
import {memoryRouter} from './src/api/memory/routes.js';
import {postOfficeRouter} from './src/api/postoffice/routes.js';
import {giftStudioRouter} from './src/api/gifts/giftRoutes.js';
import {feedbackRouter} from './src/api/feedbackRoutes.js';
import {initMissionTracking} from './src/services/activity/missionTracking.js';
import {competitionRouter} from './src/api/competitionRoutes.js';
import {communityEventRouter} from './src/api/communityEventRoutes.js';
import {memberDirectoryRouter} from './src/api/memberDirectoryRoutes.js';
import {livePresenceRouter} from './src/api/livePresenceRoutes.js';
import {
  communityActivityRouter
} from './src/api/communityActivityRoutes.js';
import { personalizationRouter } from './src/api/personalizationRoutes.js';
import { createSparkJournalRouter } from './src/api/sparkJournalRoutes.js';
import { requireUser } from './src/middlewares/authTma.js';
import {createLivingProfileRouter}
  from './src/api/livingProfileRoutes.js';

/* Batch 13 */

import express from 'express';
import { runWeeklyAutoBackup } from './src/services/weeklyBackup.js';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { ENV } from './src/config/env.js';
import { db, initDb } from './src/database/db.js';
import { authTma } from './src/middlewares/authTma.js';
import { userRouter } from './src/api/userRoutes.js';
import { actionRouter } from './src/api/actionRoutes.js';
import { socialExtraRouter } from './src/api/socialExtraRoutes.js';
import { gameRouter } from './src/api/gameRoutes.js';
import { socialRouter } from './src/api/socialRoutes.js';
import { marketRouter } from './src/api/marketRoutes.js';
import { kotakBirthdayRouter } from './src/api/kotakBirthdayRoutes.js';
import './src/api/sparkArenaRoutes.js';
import {createSparkIdentity} from './src/services/spark/identity.js';
import { createSparkRouter } from './src/api/sparkRoutes.js';
import { titleRouter } from './src/api/titleRoutes.js';
import * as botMod from './src/bot/index.js';


// Penanganan error global

process.on('uncaughtException', (err) => {
  console.error('[Fatal]', err?.stack || err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason);
});

// Inisialisasi penyimpanan

fs.mkdirSync(ENV.DATA_DIR, { recursive: true });
fs.mkdirSync(ENV.UPLOAD_DIR, { recursive: true });

import {init45} from "./src/services/community45.mjs";
initDb();
init45(db);
import {schedule50} from './src/services/party50.mjs';
schedule50();
initMissionTracking(db);

db.exec(`
  CREATE TABLE IF NOT EXISTS bot_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS spark_pairs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1 TEXT NOT NULL,
    user2 TEXT NOT NULL,
    status TEXT NOT NULL,
    streak INTEGER DEFAULT 0,
    xp INTEGER DEFAULT 0,
    last_qualified_date TEXT DEFAULT '',
    case_status TEXT DEFAULT 'OPEN',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS spark_daily (
    date TEXT NOT NULL,
    username TEXT NOT NULL,
    gap INTEGER DEFAULT 0,
    msg INTEGER DEFAULT 0,
    last_msg_ts INTEGER DEFAULT 0,
    PRIMARY KEY (date, username)
  );
`);

try {
  db.exec(
    "ALTER TABLE spark_pairs ADD COLUMN case_status TEXT DEFAULT 'OPEN'"
  );
} catch (_) {}

try {
  db.exec(
    'ALTER TABLE users ADD COLUMN is_frozen INTEGER DEFAULT 0'
  );
} catch (_) {}

// Backup mingguan

// Pemeliharaan data

function cleanupAndMaintenance() {
  try {
    const oneDayAgo = Date.now() - 24 * 3600 * 1000;
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;

    db.prepare(`
      DELETE FROM wanted_joins
      WHERE wanted_id IN (
        SELECT id FROM wanted WHERE created_at < ?
      )
    `).run(oneDayAgo);

    db.prepare(
      'DELETE FROM wanted WHERE created_at < ?'
    ).run(oneDayAgo);

    db.prepare(`
      DELETE FROM menfess_replies
      WHERE menfess_id IN (
        SELECT id FROM menfess WHERE created_at < ?
      )
    `).run(sevenDaysAgo);

    db.prepare(`
      DELETE FROM menfess
      WHERE status = 'approved' AND created_at < ?
    `).run(sevenDaysAgo);

  } catch (err) {
    console.error('[Maintenance Error]', err.message);
  }
}

cleanupAndMaintenance();

setInterval(
  cleanupAndMaintenance,
  3 * 3600 * 1000
);

setInterval(() => {
  runWeeklyAutoBackup(
    new Date(Date.now() + 7 * 3600 * 1000)
  );
}, 15 * 60 * 1000);

// Konfigurasi Express

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');

  res.setHeader(
    'Referrer-Policy',
    'strict-origin-when-cross-origin'
  );

  next();
});

// Konfigurasi CORS

const rawCors = (
  process.env.CORS_ORIGINS || ''
).trim();

const allowedOrigins = [
  ...rawCors.split(','),
  ENV.WEBAPP_URL || '',
  'https://web.telegram.org'
].map(value => {
  try {
    const url = new URL(value.trim());

    return ['http:', 'https:'].includes(url.protocol)
      ? url.origin
      : null;
  } catch {
    return null;
  }
}).filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }

      return cb(null, false);
    },

    methods: [
      'GET',
      'POST',
      'PATCH',
      'DELETE',
      'OPTIONS'
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-telegram-init-data', 'Idempotency-Key'
    ]
  })
);

// Pembatasan request API

const rateBuckets = new Map();

function apiRateLimit(req, res, next) {
  const ip =
    req.ip ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();

  let bucket = rateBuckets.get(ip);

  if (!bucket || now > bucket.resetAt) {
    bucket = {
      count: 1,
      resetAt: now + 60 * 1000
    };

    rateBuckets.set(ip, bucket);
    return next();
  }

  bucket.count += 1;

  if (bucket.count > 90) {
    return res.status(429).json({
      error: 'Kebanyakan request. Coba lagi sebentar.'
    });
  }

  next();
}

setInterval(() => {
  const now = Date.now();

  for (const [ip, bucket] of rateBuckets) {
    if (now > bucket.resetAt) {
      rateBuckets.delete(ip);
    }
  }
}, 5 * 60 * 1000);

// Cooldown aktivitas sosial

const socialCooldowns = new Map();

const socialRules = {
  '/social/greet': { sec: 45 },
  '/radio': { sec: 90 },
  '/wanted': { sec: 120 },
  '/menfess': { sec: 60 },
  '/shop/collab-submit': { sec: 120 }
};

setInterval(() => {
  const now = Date.now();

  for (const [key, until] of socialCooldowns) {
    if (until <= now) {
      socialCooldowns.delete(key);
    }
  }
}, 5 * 60 * 1000);

function socialBotCooldown(req, res, next) {
  if (req.method !== 'POST') return next();

  const rule = socialRules[req.path];

  if (!rule) return next();

  const uid = String(
    req.tgUser?.id ||
    req.dbUser?.id ||
    req.ip ||
    'anon'
  );

  const key = `${uid}:${req.path}`;
  const now = Date.now();
  const until = socialCooldowns.get(key) || 0;

  if (now < until) {
    const left = Math.ceil((until - now) / 1000);

    return res.status(429).json({
      error: `Tunggu ${left} detik lagi sebelum coba ulang, ya.`
    });
  }

  socialCooldowns.set(
    key,
    now + rule.sec * 1000
  );

  next();
}

// Middleware dan routing

app.use(express.json({ limit: '5mb' }));

app.use('/uploads/profile65',(req,res)=>{
  const id=req.path.match(/^\/([a-f0-9]{32})\.webp$/)?.[1];
  const bytes=(req.method==='GET'||req.method==='HEAD')&&id?publishedThumb65(db,id):null;
  res.set('Cache-Control','no-store');
  if(!bytes)return res.sendStatus(404);
  res.set('X-Content-Type-Options','nosniff');
  return res.type('image/webp').send(Buffer.from(bytes));
});

app.use(
  '/uploads',
  express.static(ENV.UPLOAD_DIR)
);

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'PUNKSHIT.OS API',
    time: Date.now()
  });
});

app.use('/api', apiRateLimit);
app.use('/api', authTma);
import multer41 from 'multer';
import {encode41} from './src/services/media41.js';
import {winter41} from './src/services/winter41.js';
const winter=winter41(db);
import {mount47} from "./src/services/live47.mjs";
import {board50} from './src/services/board50.mjs'
import {buildMiniAppUrl as link50} from './src/services/syncEngine.js'
const festival50=board50(db,winter,link50)
app.post('/api/board50',requireUser,(req,res,next)=>{
 res.set('Cache-Control','private, no-store')
 try{res.json({data:festival50(req,req.body||{})})}
 catch(e){if(e instanceof MomentError)return res.status(400).json({error:e.message});next(e)}
})
import {tandem51} from './src/services/tandem51.mjs'
const turn51=tandem51(db)
import {ideas52} from "./src/services/ideas52.mjs"
const respond52=ideas52(db)
app.post("/api/ideas52",requireUser,(req,res,next)=>{
 res.set("Cache-Control","private, no-store")
 if(String(req.tgUser?.id)!==String(req.dbUser.id))return res.sendStatus(403)
 if(process.env.PUNKSHIT_SPARK_V34==="0")return res.status(503).json({error:"Spark sedang dirawat."})
 try{const data=respond52(req.dbUser.id,req.body||{})
 if(!data)return res.status(409).json({error:"Cek status partner atau muat ulang ide hari ini."})
 res.json(data)}catch(e){next(e)}
})
app.post('/api/tandem51',requireUser,(req,res,next)=>{
 res.set('Cache-Control','private, no-store')
 try{
  if(String(req.tgUser?.id)!==String(req.dbUser.id))return res.sendStatus(403)
  const data=turn51(req.dbUser.id,req.body||{})
  if(!data)return res.status(409).json({error:'Cek giliran atau sesi aktif. Maksimal 5 ajakan per 10 menit.'})
  res.json({data})
 }catch(e){next(e)}
})
import {gallery53} from './src/services/gallery53.mjs'
import {media53} from './src/services/media53.mjs'
const posts53=gallery53(db)
const preview53=multer41({storage:multer41.memoryStorage(),limits:{fileSize:10485760,files:1,fields:1,fieldSize:512}}).single('file')
function guard53(req,res,next){
 res.set('Cache-Control','private, no-store')
 if(!req.dbUser?.id||String(req.tgUser?.id)!==String(req.dbUser.id)||Number(req.dbUser.is_frozen))return res.sendStatus(403)
 next()
}
let processing53=false
app.post('/api/gallery53/upload',requireUser,guard53,(req,res)=>{
 preview53(req,res,async err=>{
  if(err)return res.status(400).json({error:'Pilih satu media maksimal 10 MB.'})
  if(processing53)return res.status(429).json({error:'Galeri sedang memproses media, coba beberapa saat lagi.'})
  processing53=true
  try{
   const file=await media53(req.file?.buffer)
   res.json(posts53(req.dbUser.id,{op:'publish',caption:req.body.caption||''},file))
  }catch(e){res.status(400).json({error:e.message||'Media gagal disimpan.'})}
  finally{processing53=false}
 })
})
app.post('/api/gallery53',requireUser,guard53,(req,res)=>{
 if(req.body?.op==='publish')return res.sendStatus(400)
 try{res.json(posts53(req.dbUser.id,req.body||{}))}
 catch(e){res.status(400).json({error:e.message})}
})
mount47(app,db,requireUser);
import {quiz48} from "./src/services/quiz48.mjs";
const play48=quiz48(db);
app.post("/api/arena48/quiz",requireUser,(req,res)=>{
  res.set("Cache-Control","private, no-store");
  const data=play48(req.dbUser.id,req.body||{});
  if(!data)return res.status(409).json({error:"Sesi berubah. Muat ulang kuis."});
  res.json({data});
});
app.post('/api/winter41/:op',requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');
  try{res.json({data:winter(req,req.params.op,req.body||{})})}
  catch(e){if(e instanceof MomentError)return res.status(400).json({error:e.message});next(e)}
});
const moments=moments36(db);
const storyUploadParser=fields=>multer41({storage:multer41.memoryStorage(),limits:{fileSize:16777216,files:1,fields,fieldSize:2048}}).single('file');
const upload41=storyUploadParser(4),upload66=storyUploadParser(7);
let processing41=null;
app.post(['/api/moments36/upload','/api/moments36/upload66'],requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');
  if(!req.is('multipart/form-data'))return res.sendStatus(415);
  if(processing41)return res.status(429).json({error:'Media sedang diproses. Coba lagi sebentar.'});
  const lock=Symbol('story upload');
  processing41=lock;
  const release=()=>{if(processing41===lock)processing41=null};
  req.once('aborted',release);
  const durable=/\/upload66\/?$/i.test(req.path);
  (durable?upload66:upload41)(req,res,async err=>{
    req.off('aborted',release);
    if(req.aborted||processing41!==lock){release();return;}
    try{
      if(err||!req.file)throw new MomentError('Pilih satu file maksimal 16 MB.');
      if(req.body.kind==='draft'&&!['owner','admin'].includes(req.dbUser.role))throw new MomentError('Khusus editor.');
      const recovery=durable?{storyOp:req.body.storyOp,actor:req.body.actor,recipient:req.body.recipient}:{};
      if(durable){
        if(req.body.kind!==undefined)throw new MomentError('Unggahan ini hanya untuk Story.');
        const receipt=moments.run(req,'story-status',recovery);
        if(receipt.status!=='unknown')return res.json({ok:true,data:receipt});
      }
      req.storyFile=await encode41(req.file.buffer);
      if(req.body.kind==='polaroid50')return res.json({data:festival50(req,{op:'send',kind:'foto',token:req.body.token,text:req.body.text||'',spot:req.body.spot})});
      if(req.body.kind==='draft')return res.json({data:winter(req,'draft',req.body)});
      res.json({ok:true,data:moments.run(req,durable?'story-send':'create',{kind:'story',text:req.body.text||'',peer:req.body.peer,audience:req.body.audience,keep:req.body.keep==='true',...recovery})});
    }catch(e){if(e instanceof MomentError)return res.status(400).json({error:e.message});next(e)}
    finally{release()}
  });
});
moments.purge();
setInterval(()=>{try{moments.purge()}catch(e){console.error('[Moments]',e.code)}},3600000).unref();
app.all('/api/moments36/:op',requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');
  const op=req.params.op;
  if(req.method!==(['list','archive','story-status'].includes(op)?'GET':'POST'))return res.sendStatus(405);
  try{res.json({ok:true,data:moments.run(req,op,op==='story-status'?req.query:req.body||{})})}
  catch(e){
    if(e instanceof MomentError)return res.status(400).json({error:e.message});
    next(e);
  }
});

const retired = (req,res) => res.status(410).json({ok:false,error:'Fitur ini sudah ditutup.'});
app.use(['/api/radio','/api/absen','/api/wallet/buy-shield','/api/missions/claim',
  '/api/arena/pass/claim','/api/arena/quest/claim'],retired);
const spark = createSparkRouter(db,requireUser);
const journal = createSparkJournalRouter(db,requireUser);
createSparkIdentity(db);
installSparkMaintenance(db);
if (process.env.PUNKSHIT_SPARK_V34 === '0') {
  app.use('/api/spark',(req,res)=>res.status(503).json({error:'Spark sedang dirawat.'}));
} else {
  app.use('/api',spark);
  app.use('/api',journal);
  app.use('/api/spark',retired);
}

app.use('/api', giftStudioRouter);
app.use('/api', postOfficeRouter);
app.use('/api', memoryRouter);
app.use('/api', rakaLivingRouter);
app.use('/api', connectionsRouter);
app.use('/api', discoveryRouter);
app.use('/api', showcaseRouter);
app.use('/api', districtRouter);
app.use('/api', feedbackRouter);
app.use('/api', competitionRouter);
app.use('/api', communityEventRouter);
app.use('/api', memberDirectoryRouter);
app.use('/api', livePresenceRouter);
app.use('/api', communityActivityRouter);
app.use('/api', personalizationRouter);
app.use('/api', userRouter);
app.use('/api', actionRouter);
app.use('/api', gameRouter);
app.use('/api', socialBotCooldown);
app.use('/api', marketRouter);
app.use('/api', socialRouter);
app.use('/api', socialExtraRouter);
app.use('/api', kotakBirthdayRouter);
app.use('/api',createLivingProfileRouter(db,requireUser));

app.use('/api', titleRouter);

if (
  fs.existsSync(
    path.resolve('./src/api/adminRoutes.js')
  )
) {
  const adminMod = await import(
    './src/api/adminRoutes.js'
  );

  const adminRouter =
    adminMod.adminRouter || adminMod.default;

  if (adminRouter) {
    app.use('/api', adminRouter);
  }
}

app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'Fitur tidak ditemukan.'
  });
});

// Penanganan error API

app.use((err, req, res, next) => {
  console.error('[API Error]', err);

  if (res.headersSent) {
    return next(err);
  }

  const status = Number(
    err.status || err.statusCode
  );

  if (status >= 400 && status < 500) {
    return res.status(status).json({
      error: 'Permintaan nggak bisa diproses.'
    });
  }

  return res.status(500).json({
    error: 'Ada gangguan. Coba lagi sebentar, ya.'
  });
});

// Menjalankan server dan Mas Raka

const PORT =
  Number(process.env.PORT) ||
  ENV.PORT ||
  3000;

app.listen(PORT, '127.0.0.1', () => {
  console.log(
    `[PUNKSHIT.OS] API berjalan di port ${PORT}`
  );

  const runBot =
    botMod.startBot ||
    botMod.initBot ||
    botMod.launchBot ||
    botMod.default;

  if (typeof runBot === 'function') {
    Promise.resolve()
      .then(() => runBot())
      .catch(err => {
        console.error('[Bot Startup Error]', err);
        process.exit(1);
      });
  }
});
