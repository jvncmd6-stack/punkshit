import { normal50 } from './birthday50.mjs';

const local65=/^\/uploads\/profile65\/([a-f0-9]{32})\.webp$/;
const limit=3;
const err=s=>{throw new Error(s)};
const text=(value,max)=>String(value??'').replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]+/g,' ').trim().slice(0,max);

export function initProfile65(db){
  db.exec("CREATE TABLE IF NOT EXISTS profile_presentation65 (uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, location TEXT NOT NULL DEFAULT '', show_birthday INTEGER NOT NULL DEFAULT 0, media_json TEXT NOT NULL DEFAULT '[]');"+
    "CREATE TABLE IF NOT EXISTS profile_thumbs65 (id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, bytes BLOB NOT NULL, published INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);"+
    "CREATE INDEX IF NOT EXISTS profile_thumbs65_uid ON profile_thumbs65(uid,created_at)");
}

export function mediaUrl65(raw){
  if(typeof raw!=='string'||raw.length>400)return null;
  let u;try{u=new URL(raw.trim())}catch{return null}
  if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  const h=u.hostname,p=u.pathname;
  const view=/^\/(?:shorts|live)\/([A-Za-z0-9_-]{11})\/?$/;
  let yt='';
  if(h==='youtu.be')yt=p.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1]||'';
  if(['youtube.com','www.youtube.com','m.youtube.com'].includes(h)){
    if(p==='/watch'&&u.searchParams.getAll('v').length===1)yt=u.searchParams.get('v');
    else yt=p.match(view)?.[1]||'';
  }
  if(/^[A-Za-z0-9_-]{11}$/.test(yt))return {url:'https://www.youtube.com/watch?v='+yt,poster:'https://i.ytimg.com/vi/'+yt+'/hqdefault.jpg'};
  if(['instagram.com','www.instagram.com'].includes(h)&&/^\/(?:p|reel)\/[A-Za-z0-9_-]{4,30}\/?$/.test(p))
    return {url:'https://www.instagram.com'+p.replace(/\/?$/,'/')};
  if(['tiktok.com','www.tiktok.com'].includes(h)&&/^\/@[A-Za-z0-9_.]{1,35}\/video\/\d{8,25}\/?$/.test(p))
    return {url:'https://www.tiktok.com'+p};
  if(h==='vm.tiktok.com'&&/^\/[A-Za-z0-9]{4,30}\/?$/.test(p))
    return {url:'https://vm.tiktok.com'+p.replace(/\/?$/,'/')};
  if(h==='t.me'&&/^\/[A-Za-z][A-Za-z0-9_]{3,31}\/[1-9]\d{0,11}\/?$/.test(p))
    return {url:'https://t.me'+p.replace(/\/$/,'')};
  return null;
}

export function getProfile65(db,row,own=false){
  const settings=db.prepare('SELECT location,show_birthday,media_json FROM profile_presentation65 WHERE uid=?').get(String(row.id));
  const show=Boolean(settings?.show_birthday);
  let media=[];try{const rows=JSON.parse(settings?.media_json||'[]');if(Array.isArray(rows))media=rows}catch{}
  return {location:settings?.location||'',birthday:show?normal50(row.birthday):'',media,...(own?{showBirthday:show}:{})};
}

export function saveProfile65(db,row,body){
  const uid=String(row.id);
  const prev=getProfile65(db,row,true);
  if(!body||Array.isArray(body)||typeof body!=='object')err('Isian profil tidak valid.');
  if(body.location!==undefined&&typeof body.location!=='string')err('Lokasi harus berupa teks singkat.');
  if(body.showBirthday!==undefined&&typeof body.showBirthday!=='boolean')err('Pilih apakah ulang tahun boleh tampil.');
  const show=body.showBirthday??prev.showBirthday;
  const mediaInput=body.media??prev.media;
  if(!Array.isArray(mediaInput)||mediaInput.length>limit)err('Maksimal tiga edit di profil.');
  const location=body.location==null?prev.location:text(body.location,56), seen=new Set();
  return db.transaction(()=>{
    const active=db.prepare('SELECT birthday FROM users WHERE id=?').get(uid);
    if(show&&!normal50(active?.birthday))err('Isi tanggal ulang tahun RP di Kalender dulu.');
    const find=db.prepare('SELECT id FROM profile_thumbs65 WHERE uid=? AND id=?');
    const items=[];
    for(const entry of mediaInput){
      if(!entry||typeof entry.title!=='string'||typeof entry.url!=='string')err('Lengkapi judul dan tautan edit.');
      const title=text(entry.title,56), to=mediaUrl65(entry.url);
      if(!title||!to)err('Pakai tautan publik YouTube, Instagram, TikTok, atau channel Telegram.');
      if(seen.has(to.url))err('Edit yang sama tidak perlu ditambahkan dua kali.');
      seen.add(to.url);
      let thumbnail=typeof entry.thumbnail==='string'?entry.thumbnail.trim():'';
      if(thumbnail&&thumbnail!==to.poster){
        const id=thumbnail.match(local65)?.[1];
        if(!id||!find.get(uid,id))err('Gambar sampul ini bukan unggahan profil lu.');
      }
      if(!thumbnail)thumbnail=to.poster||'';
      items.push({title,url:to.url,thumbnail});
    }
    db.prepare("INSERT INTO profile_presentation65(uid,location,show_birthday,media_json) VALUES (?,?,?,?) ON CONFLICT(uid) DO UPDATE SET location=excluded.location,show_birthday=excluded.show_birthday,media_json=excluded.media_json").run(uid,location,Number(show),JSON.stringify(items));
    db.prepare('UPDATE profile_thumbs65 SET published=0 WHERE uid=?').run(uid);
    const publish=db.prepare('UPDATE profile_thumbs65 SET published=1 WHERE uid=? AND id=?');
    for(const entry of items){const id=entry.thumbnail.match(local65)?.[1];if(id)publish.run(uid,id)}
  }).immediate();
}

export function addThumb65(db,uid,id,bytes,now=Date.now()){
  db.transaction(()=>{
    db.prepare('INSERT INTO profile_thumbs65(id,uid,bytes,created_at) VALUES (?,?,?,?)').run(id,String(uid),bytes,now);
    // Bound abandoned drafts per account; never delete an in-use image.
    db.prepare('DELETE FROM profile_thumbs65 WHERE uid=? AND published=0 AND id NOT IN (SELECT id FROM profile_thumbs65 WHERE uid=? AND published=0 ORDER BY created_at DESC,rowid DESC LIMIT 8)').run(String(uid),String(uid));
  }).immediate();
  return '/uploads/profile65/'+id+'.webp';
}

export function publishedThumb65(db,id){
  if(!/^[a-f0-9]{32}$/.test(id))return null;
  return db.prepare('SELECT bytes FROM profile_thumbs65 p JOIN users u ON u.id=p.uid WHERE p.id=? AND p.published=1 AND coalesce(u.is_frozen,0)=0').get(id)?.bytes||null;
}
