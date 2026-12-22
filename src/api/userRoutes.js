import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { getProfile65,saveProfile65,addThumb65 } from '../services/profile65.mjs';
import {wantedList55} from '../services/wanted55.mjs';
import {missions} from './missionRoutes.js';
import { Router } from 'express';
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import { requireUser } from '../middlewares/authTma.js';
import { uploadMem, processAndSaveImage } from '../middlewares/upload.js';
import {
  formatUser,
  parsePinnedGifts,
  getCatalog,
  getOnlineUsers,
  syncTelegramAvatar,
  broadcastToTelegram,
  escHtml
} from '../services/syncEngine.js';

export const userRouter = Router();

try { db.exec("ALTER TABLE users ADD COLUMN active_title TEXT DEFAULT ''"); } catch (_) {}
try { db.exec("ALTER TABLE users ADD COLUMN unlocked_titles TEXT DEFAULT '[]'"); } catch (_) {}

db.exec(`CREATE TABLE IF NOT EXISTS profile_layout67 (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  ordering TEXT NOT NULL DEFAULT '[]'
)`);

function getFullCatalogMap() {
  const map = new Map();
  const baseList = getCatalog() || [];
  for (const it of baseList) {
    if (it && it.id) map.set(String(it.id), it);
  }

  try {
    const snapRows = db.prepare(
      "SELECT item_id, item_snapshot FROM inventory WHERE item_snapshot IS NOT NULL AND item_snapshot != ''"
    ).all();
    for (const r of snapRows) {
      const id = String(r.item_id || '');
      if (!id || map.has(id)) continue;
      try {
        const parsed = JSON.parse(r.item_snapshot);
        if (parsed && typeof parsed === 'object') {
          map.set(id, {
            ...parsed,
            id,
            isLimited: true,
            isArchived: true
          });
        }
      } catch (_) {}
    }
  } catch (_) {}

  return map;
}

function parseJsonObject(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

function parseUnlockedTitles(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String);
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch (_) {
    return [];
  }
}

function attachExtraUserFields(row, catalogMap = null) {
  const formatted = formatUser(row);
  if (formatted && row) {
    formatted.equippedThemeId = row.equipped_theme_id || '';
    formatted.borderAdj = parseJsonObject(row.border_adj);
    formatted.giftAdj = parseJsonObject(row.gift_adj);
    formatted.profile65 = getProfile65(db,row,true);
    formatted.activeTitleId = row.active_title || '';
    formatted.active_title = row.active_title || '';
    formatted.unlockedTitles = parseUnlockedTitles(row.unlocked_titles);

    const map = catalogMap || getFullCatalogMap();
    const pinnedIds = Array.isArray(formatted.pinnedGifts)
      ? formatted.pinnedGifts
      : parsePinnedGifts(row.pinned_gift_id);
    const visiblePins=pinnedIds.filter(id=>map.get(String(id))?.type==='gift');
    const order67=parseJsonObject(db.prepare('SELECT ordering FROM profile_layout67 WHERE user_id=?').get(row.id)?.ordering);
    formatted.coverOrder67=Array.isArray(order67)?[...new Set(order67)].filter(id=>visiblePins.includes(id)).slice(0,3):[];
    formatted.pinnedGifts = visiblePins;
    formatted.pinnedGiftId = visiblePins[0]||'';
    const show = db.prepare('SELECT chapter,note,featured,caption FROM profile_showcase62 WHERE user_id = ?').get(row.id);
    if (show && !visiblePins.includes(show.featured)) {show.featured = ''; show.caption = ''}
    formatted.showcase62 = show || null;
    formatted.pinnedGiftItems = visiblePins
      .map((gid) => map.get(String(gid)))
      .filter(Boolean);
  }
  return formatted;
}

// Helper: Tarik PP Telegram terbaru & tambahkan versi unik agar menembus cache WebView
async function refreshTelegramPhotoOnly(uid, tgUser, oldPhotoUrl) {
  try {
    await syncTelegramAvatar(uid, tgUser);
    const row = db.prepare('SELECT photo_url FROM users WHERE id = ?').get(uid);
    const latestUrl = row?.photo_url || '';
    if (!latestUrl) return;

    const cleanBase = latestUrl.split('?')[0];
    const oldBase = String(oldPhotoUrl || '').split('?')[0];

    // Jika file lokal di-overwrite (path dasar sama) atau belum punya query versi, beri timestamp baru
    if (!latestUrl.includes('?v=') || cleanBase === oldBase) {
      const versionedUrl = `${cleanBase}?v=${Date.now()}`;
      db.prepare('UPDATE users SET photo_url = ? WHERE id = ?').run(versionedUrl, uid);
    }
  } catch (_) {}
}

userRouter.get('/me', async (req, res) => {
  const uid = String(req.tgUser.id);
  let user = req.dbUser;

  if (user && !user.photo_url) {
    await refreshTelegramPhotoOnly(uid, req.tgUser, user.photo_url);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
  }

  const catalogMap = getFullCatalogMap();

  let rawInv = [];
  if (user) {
    try {
      rawInv = db.prepare(
        'SELECT id, item_id AS itemId, acquired_at AS acquiredAt, item_snapshot AS itemSnapshot FROM inventory WHERE user_id = ? ORDER BY id DESC'
      ).all(uid);
    } catch (_) {
      rawInv = db.prepare(
        'SELECT id, item_id AS itemId, acquired_at AS acquiredAt FROM inventory WHERE user_id = ? ORDER BY id DESC'
      ).all(uid);
    }
  }

  const mergedCatalog = Array.from(catalogMap.values());
  const catalogIds = new Set(mergedCatalog.map((x) => String(x.id)));

  const inv = rawInv.map((entry) => {
    let snapMeta = null;
    if (entry.itemSnapshot) {
      try { snapMeta = JSON.parse(entry.itemSnapshot); } catch (_) {}
    }
    const meta = catalogMap.get(String(entry.itemId)) || snapMeta;
    if (meta && !catalogIds.has(String(entry.itemId))) {
      const fullMeta = { ...meta, id: String(entry.itemId), isLimited: true, isArchived: true };
      catalogIds.add(String(entry.itemId));
      mergedCatalog.push(fullMeta);
    }
    const cleanEntry = {
      id: entry.id,
      itemId: entry.itemId,
      acquiredAt: entry.acquiredAt
    };
    return meta ? { ...meta, ...cleanEntry } : cleanEntry;
  });

  const feed = db.prepare('SELECT id, text, created_at AS createdAt FROM feed ORDER BY id DESC LIMIT 12').all();

  const events = db.prepare('SELECT * FROM events ORDER BY created_at DESC LIMIT 15').all().map((ev) => {
    const rsvpCount = db.prepare('SELECT COUNT(*) AS c FROM event_rsvps WHERE event_id = ?').get(ev.id).c;
    const joined = user
      ? Boolean(db.prepare('SELECT 1 FROM event_rsvps WHERE event_id = ? AND user_id = ?').get(ev.id, uid))
      : false;
    return {
      id: ev.id,
      type: ev.type,
      title: ev.title,
      dateText: ev.date_text,
      description: ev.description,
      rewardText: ev.reward_text,
      rsvpCount,
      joined
    };
  });

  const wanted=wantedList55(db,uid);

  const polls = db.prepare('SELECT * FROM polls ORDER BY created_at DESC LIMIT 10').all().map((p) => {
    const opts = JSON.parse(p.options_json || '[]');
    const totalVotes = opts.reduce((acc, o) => acc + (o.votes || 0), 0);
    return { id: p.id, question: p.question, options: opts, totalVotes };
  });

  res.json({
    config: {
      groupUrl: (process.env.GROUP_URL || '').trim(),
      channelUrl: (process.env.CHANNEL_URL || '').trim(),
      miniappLink: ENV.MINIAPP_LINK
    },
    user: attachExtraUserFields(user, catalogMap),
    inv,
    catalog: mergedCatalog,
    onlineUsers: getOnlineUsers(),
    missions: user ? missions(user.id) : [],
    feed,
    events,
    wanted,
    polls
  });
});

userRouter.post('/register', async (req, res) => {
  if (req.dbUser) {
    return res.json({ user: attachExtraUserFields(req.dbUser), inv: [] });
  }

  const uid = String(req.tgUser.id);
  const rawName = String(req.body?.name || req.tgUser.first_name || 'Warga').trim().slice(0, 24);
  if (rawName.length < 2) {
    return res.status(400).json({ error: 'Nama minimal 2 karakter cuy.' });
  }

  const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const memberNo = `PSK-${String(1001 + totalUsers).padStart(4, '0')}`;
  const role = (ENV.OWNER_IDS || []).includes(uid) ? 'owner' : 'member';
  const now = Date.now();

  db.prepare(`
    INSERT INTO users (id, username, name, member_no, role, psc, presence, presence_at, created_at)
    VALUES (?, ?, ?, ?, ?, 110, '🔥 Baru Masuk Markas', ?, ?)
  `).run(uid, req.tgUser.username || '', rawName, memberNo, role, now, now);

  db.prepare('INSERT INTO transactions (user_id, type, amount, note, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(uid, 'bonus', 110, 'Modal awal warga baru PunkID', now);

  await refreshTelegramPhotoOnly(uid, req.tgUser, '');
  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);

  await broadcastToTelegram({
    target: 'group',
    text: `🪪 <b>WARGA BARU RESMI GABUNG!</b>\n<b>${escHtml(rawName)}</b> (${memberNo}) baru aja cetak PunkID dan mampir ke markas. Selamat datang di tongkrongan!`,
    buttonText: '🪪 LIHAT MARKAS',
    feedText: `Warga baru ${rawName} (${memberNo}) resmi gabung ke markas!`
  });

  res.json({ user: attachExtraUserFields(freshUser), inv: [] });
});

userRouter.post('/profile/banner', requireUser, uploadMem.single('banner'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Pilih file gambar banner-nya dulu cuy.' });
    }
    const publicPath = await processAndSaveImage(req.file, 'banners', { width: 900, height: 450, fit: 'cover' });
    db.prepare('UPDATE users SET banner_url = ? WHERE id = ?').run(publicPath, req.dbUser.id);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.dbUser.id);
    res.json({ user: attachExtraUserFields(updated) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

userRouter.post('/profile', requireUser, (req, res) => {
  const name = String(req.body?.name || req.dbUser.name).trim().slice(0, 24);
  const bio = String(req.body?.bio || '').trim().slice(0, 90);
  const spotifyUrl = String(req.body?.spotifyUrl || '').trim().slice(0, 200);
  const ringStyle = Math.max(0, Math.min(3, Number(req.body?.ringStyle) || 0));

  if (name.length < 2) return res.status(400).json({ error: 'Nama minimal 2 huruf ya.' });

  db.prepare(`
    UPDATE users SET name = ?, bio = ?, spotify_url = ?, ring_style = ? WHERE id = ?
  `).run(name, bio, spotifyUrl, ringStyle, req.dbUser.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.dbUser.id);
  res.json({ user: attachExtraUserFields(updated) });
});

userRouter.post('/profile/presentation65', requireUser, (req,res)=>{
  try{
    saveProfile65(db,req.dbUser,req.body);
    const latest=db.prepare('SELECT * FROM users WHERE id=?').get(req.dbUser.id);
    return res.json({user:attachExtraUserFields(latest)});
  }catch(err){return res.status(400).json({error:err.message||'Profil belum tersimpan.'});}
});

userRouter.post('/profile/media65', requireUser, (req,res)=>{
  uploadMem.single('media')(req,res,async err=>{
    if(err||!req.file||req.file.size>4*1024*1024)return res.status(400).json({error:'Pilih JPEG, PNG, atau WebP statis maksimal 4 MB.'});
    try{
      const image=sharp(req.file.buffer,{limitInputPixels:12000000,failOn:'error'});
      const info=await image.metadata();
      if(!['jpeg','png','webp'].includes(info.format)||(info.pages||1)>1)throw Error('Format');
      const clean=await image.rotate().resize(512,512,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer();
      const url=addThumb65(db,req.dbUser.id,randomBytes(16).toString('hex'),clean);
      return res.json({url});
    }catch{return res.status(400).json({error:'Sampul tidak bisa dibaca. Gunakan JPEG, PNG, atau WebP statis.'});}
  });
});

userRouter.post('/profile/showcase62', requireUser, (req, res) => {
  if(typeof req.body?.pinItem==='string'){
    const uid=req.dbUser.id,id=req.body.pinItem.trim();
    const run=db.transaction(()=>{
      const row=db.prepare('SELECT * FROM users WHERE id=?').get(uid);
      const owned=db.prepare('SELECT 1 FROM inventory WHERE user_id=? AND item_id=?').get(uid,id);
      if(!owned||getFullCatalogMap().get(id)?.type!=='gift')return {error:'Benda ini bukan Gift Pin yang masih lu punya.'};
      const pins=parsePinnedGifts(row.pinned_gift_id);
      if(!pins.includes(id)){
        if(pins.length>=6)return {error:'Etalase penuh. Lepas satu benda dulu di Koleksi.'};
        pins.push(id);
        db.prepare('UPDATE users SET pinned_gift_id=? WHERE id=?').run(JSON.stringify(pins),uid);
      }
      if(req.body.lead===true)db.prepare(`INSERT INTO profile_showcase62(user_id,chapter,note,featured,caption) VALUES(?, '', '', ?, '')
        ON CONFLICT(user_id) DO UPDATE SET caption=CASE WHEN featured=excluded.featured THEN caption ELSE '' END, featured=excluded.featured`).run(uid,id);
      if(req.body.lead===true){
        const previous=parseJsonObject(db.prepare('SELECT ordering FROM profile_layout67 WHERE user_id=?').get(uid)?.ordering);
        if(Array.isArray(previous))db.prepare('UPDATE profile_layout67 SET ordering=? WHERE user_id=?')
          .run(JSON.stringify([id,...previous.filter(gift=>gift!==id)].slice(0,3)),uid);
      }
      return {user:attachExtraUserFields(db.prepare('SELECT * FROM users WHERE id=?').get(uid))};
    });
    const result=run.immediate();
    return res.status(result.error?400:200).json(result);
  }
  const uid=req.dbUser.id;
  const clean=(key,cap)=> typeof req.body?.[key] === 'string' ? req.body[key].trim().slice(0,cap) : '';
  const chapter=clean('chapter',52), note=chapter ? clean('note',96) : '';
  const featured=clean('featured',100), caption=featured ? clean('caption',100) : '';
  const fresh=db.prepare('SELECT * FROM users WHERE id=?').get(uid);
  if(featured && (!parsePinnedGifts(fresh.pinned_gift_id).includes(featured) ||
     !db.prepare('SELECT 1 FROM inventory WHERE user_id=? AND item_id=?').get(uid,featured))) {
    return res.status(400).json({error:'Pilih benda yang masih lu punya dan dipajang.'});
  }
  db.prepare(`INSERT INTO profile_showcase62(user_id,chapter,note,featured,caption) VALUES(?,?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET chapter=excluded.chapter,note=excluded.note,featured=excluded.featured,caption=excluded.caption`)
    .run(uid,chapter,note,featured,caption);
  res.json({user:attachExtraUserFields(fresh)});
});

userRouter.post('/profile/layout67', requireUser, (req,res)=>{
  const uid=req.dbUser.id,{coverOrder,border}=req.body||{};
  const invalid=error=>({error});
  const run=db.transaction(()=>{
    const row=db.prepare('SELECT * FROM users WHERE id=?').get(uid);
    const all=getFullCatalogMap();
    const owns=db.prepare('SELECT 1 FROM inventory WHERE user_id=? AND item_id=?');
    const pinned=parsePinnedGifts(row.pinned_gift_id).filter(id=>all.get(id)?.type==='gift'&&owns.get(uid,id));
    if(coverOrder!==undefined&&(!Array.isArray(coverOrder)||coverOrder.length!==Math.min(pinned.length,3)||
       new Set(coverOrder).size!==coverOrder.length||coverOrder.some(id=>typeof id!=='string'||!pinned.includes(id)))) {
      return invalid('Pajangan berubah. Buka lagi pengaturan sampul.');
    }
    if(border!==undefined&&border!==null){
      const {id,x,y,scale}=border;
      if(!id||id!==row.equipped_border_id||all.get(id)?.type!=='border'||!owns.get(uid,id)||
        ![x,y,scale].every(Number.isFinite)||Math.abs(x)>35||Math.abs(y)>45||scale<.6||scale>1.6){
        return invalid('Border tidak aktif atau pengaturannya di luar batas.');
      }
      const map=parseJsonObject(row.border_adj);
      db.prepare('UPDATE users SET border_adj=? WHERE id=?').run(JSON.stringify({...(Array.isArray(map)?{}:map),[id]:{...map?.[id],x,y,scale}}),uid);
    }
    if(coverOrder!==undefined)db.prepare(`INSERT INTO profile_layout67(user_id,ordering) VALUES(?,?)
      ON CONFLICT(user_id) DO UPDATE SET ordering=excluded.ordering`).run(uid,JSON.stringify(coverOrder));
    return {user:attachExtraUserFields(db.prepare('SELECT * FROM users WHERE id=?').get(uid),all)};
  });
  const result=run.immediate();
  res.status(result.error?400:200).json(result);
});

userRouter.post('/profile/tuner', requireUser, (req, res) => {
  const uid = req.dbUser.id;
  const { borderAdj, giftAdj } = req.body || {};

  function normalizeMap(input,gift){
    if(!input || typeof input!=='object' || Array.isArray(input)){
      throw new Error('Invalid layout');
    }

    const entries=Object.entries(input);

    if(entries.length>128){
      throw new Error('Too many layout entries');
    }

    const output=Object.create(null);

    const clamp=(value,min,max,fallback)=>{
      const n=Number(value);
      return Math.max(min,Math.min(max,
        Number.isFinite(n)?n:fallback
      ));
    };

    for(const [id,value] of entries){
      if(!id || id.length>128 ||
        ['__proto__','constructor','prototype'].includes(id) ||
        !value || typeof value!=='object' ||
        Array.isArray(value)){
        throw new Error('Invalid item layout');
      }

      output[id]={
        scale:clamp(value.scale,gift?.5:.6,gift?2.2:1.6,1),
        x:clamp(value.x,gift?-145:-35,gift?145:35,0),
        y:clamp(value.y,gift?-110:-45,gift?65:45,0)
      };

      if(gift){
        output[id].rot=clamp(value.rot,-45,45,0);
      }
    }

    return JSON.stringify(output);
  }

  let rawBorder,rawGift;

  try{
    if(borderAdj!==undefined){
      rawBorder=normalizeMap(borderAdj,false);
    }

    if(giftAdj!==undefined){
      rawGift=normalizeMap(giftAdj,true);
    }
  }catch(err){
    return res.status(400).json({
      error:'Konfigurasi profil tidak valid.'
    });
  }

  db.transaction(()=>{
    if(rawBorder!==undefined){
      db.prepare(
        'UPDATE users SET border_adj=? WHERE id=?'
      ).run(rawBorder,uid);
    }

    if(rawGift!==undefined){
      db.prepare(
        'UPDATE users SET gift_adj=? WHERE id=?'
      ).run(rawGift,uid);
    }
  }).immediate();

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
  res.json({ user: attachExtraUserFields(updated) });
});

userRouter.post('/profile/sync-telegram', requireUser, async (req, res) => {
  const photoOnly = Boolean(req.body?.photoOnly);
  const uid = req.dbUser.id;
  const oldPhotoUrl = req.dbUser.photo_url || '';

  if (photoOnly) {
    // Auto-sync saat web dibuka: hanya perbarui username & PP tanpa mereset nama panggilan/bio/banner/stiker
    db.prepare('UPDATE users SET username = ? WHERE id = ?')
      .run(req.tgUser.username || '', uid);
  } else {
    // Sinkron manual lewat tombol "🔄 Tele": ikut perbarui nama & username dari Telegram
    const firstName = req.tgUser.first_name || '';
    const lastName = req.tgUser.last_name || '';
    const tgFullName = `${firstName} ${lastName}`.trim().slice(0, 24) || req.dbUser.name;

    db.prepare('UPDATE users SET username = ?, name = ? WHERE id = ?')
      .run(req.tgUser.username || '', tgFullName, uid);
  }

  await refreshTelegramPhotoOnly(uid, req.tgUser, oldPhotoUrl);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
  res.json({ user: attachExtraUserFields(updated) });
});

userRouter.post('/profile/equip', requireUser, (req, res) => {
  const { type, itemId, itemIds } = req.body || {};
  const uid = req.dbUser.id;

  if (itemId) {
    const owned = db.prepare('SELECT 1 FROM inventory WHERE user_id = ? AND item_id = ?').get(uid, itemId);
    if (!owned) return res.status(403).json({ error: 'Item ini belum ada di Gudang Barang lo cuy.' });
  }

  if (type === 'border') {
    db.prepare('UPDATE users SET equipped_border_id = ? WHERE id = ?').run(itemId || '', uid);
  } else if (type === 'skin') {
    db.prepare('UPDATE users SET equipped_skin_id = ? WHERE id = ?').run(itemId || '', uid);
  } else if (type === 'theme') {
    db.prepare('UPDATE users SET equipped_theme_id = ? WHERE id = ?').run(itemId || '', uid);
  } else if (type === 'pin') {
    if (Array.isArray(itemIds)) {
      const validIds = [];
      for (const id of itemIds) {
        const cleanId = String(id || '').trim();
        if (!cleanId || validIds.includes(cleanId)) continue;
        const owned = db.prepare('SELECT 1 FROM inventory WHERE user_id = ? AND item_id = ?').get(uid, cleanId);
        if (owned) validIds.push(cleanId);
        if (validIds.length >= 6) break;
      }
      db.prepare('UPDATE users SET pinned_gift_id = ? WHERE id = ?')
        .run(validIds.length ? JSON.stringify(validIds) : '', uid);
    } else if (!itemId) {
      db.prepare('UPDATE users SET pinned_gift_id = ? WHERE id = ?').run('', uid);
    } else {
      const curList = parsePinnedGifts(req.dbUser.pinned_gift_id);
      const targetId = String(itemId).trim();
      let nextList;
      if (curList.includes(targetId)) {
        nextList = curList.filter((x) => x !== targetId);
      } else {
        if (curList.length >= 6) {
          return res.status(400).json({ error: 'Maksimal 6 gift bisa dipasang sekaligus di kartu profil ya.' });
        }
        nextList = [...curList, targetId];
      }
      db.prepare('UPDATE users SET pinned_gift_id = ? WHERE id = ?')
        .run(nextList.length ? JSON.stringify(nextList) : '', uid);
    }
  } else {
    return res.status(400).json({ error: 'Tipe item tidak dikenali.' });
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
  if(type==='pin'){
    const featured=db.prepare('SELECT featured FROM profile_showcase62 WHERE user_id=?').get(uid)?.featured;
    if(featured&&!parsePinnedGifts(updated.pinned_gift_id).includes(featured))
      db.prepare("UPDATE profile_showcase62 SET featured='',caption='' WHERE user_id=?").run(uid);
  }
  res.json({ user: attachExtraUserFields(updated) });
});

import {normal50} from '../services/birthday50.mjs';
userRouter.post('/profile/birthday', requireUser, (req, res) => {
  const bday = String(req.body?.birthday || '').trim();
  if (!normal50(bday,false)) {
    return res.status(400).json({ error: 'Tanggal tidak valid. Gunakan format DD-MM, contoh 17-08.' });
  }
  db.transaction(()=>{
    db.prepare('UPDATE users SET birthday = ? WHERE id = ?').run(bday,req.dbUser.id)
    if(typeof req.body.share==='boolean')db.prepare(req.body.share?'INSERT OR IGNORE INTO birthday_share50(uid) VALUES(?)':'DELETE FROM birthday_share50 WHERE uid=?').run(String(req.dbUser.id))
  })();
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.dbUser.id);
  res.json({ user: attachExtraUserFields(updated) });
});

function handlePresenceUpdate(req, res) {
  const raw = req.body?.presence || req.body?.status || req.body?.text || '';
  const cleaned = String(raw).replace(/undefined/gi, '').trim().slice(0, 32);
  const status = cleaned || '☕ Nongki Santai';

  db.prepare('UPDATE users SET presence = ?, presence_at = ? WHERE id = ?')
    .run(status, Date.now(), req.dbUser.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.dbUser.id);
  res.json({ user: attachExtraUserFields(updated), onlineUsers: getOnlineUsers() });
}

userRouter.post('/presence', requireUser, handlePresenceUpdate);
userRouter.post('/profile/presence', requireUser, handlePresenceUpdate);

userRouter.get('/users/profile/:target', (req, res) => {
  const raw = String(req.params.target || '').trim().replace(/^@+/, '');
  if (!raw) return res.status(400).json({ error: 'Target warga tidak valid.' });

  const row = db.prepare(`
    SELECT * FROM users WHERE id = ? OR LOWER(username) = LOWER(?) LIMIT 1
  `).get(raw, raw);

  if (!row) return res.status(404).json({ error: 'Warga tidak ditemukan.' });

  const itemCount = db.prepare('SELECT COUNT(*) AS c FROM inventory WHERE user_id = ?').get(row.id).c;
  const pubUser = attachExtraUserFields(row);
  delete pubUser.psc;
  delete pubUser.birthday;
  delete pubUser.profile65.showBirthday;

  res.json({
    user: pubUser,
    itemCount
  });
});
