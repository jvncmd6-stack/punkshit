import {db} from '../../database/db.js';
import {ENV} from '../../config/env.js';
import multer from 'multer';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const directory=path.join(
  ENV.UPLOAD_DIR||path.join(process.cwd(),'data','uploads'),
  'stores'
);

const defaults={
  logo:'',
  cover:'',
  background:'',
  coverX:50,
  coverY:50,
  accent:'#a7c9bf',
  tagline:'',
  notes:'',
  featured:[]
};

db.exec(`
  CREATE TABLE IF NOT EXISTS warga_store_appearance (
    user_id TEXT PRIMARY KEY,
    appearance_json TEXT NOT NULL DEFAULT '{}',
    revision INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS warga_store_media (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_store_media_owner
    ON warga_store_media(user_id,created_at)
`);

export function appearance(uid){
  const row=db.prepare(`
    SELECT appearance_json,revision
    FROM warga_store_appearance WHERE user_id=?
  `).get(uid);

  let value={};

  try{
    value=JSON.parse(row?.appearance_json||'{}');
  }catch(_){}

  return {
    ...defaults,
    ...value,
    revision:row?.revision||0
  };
}

export function withAppearance(store){
  return store
    ?{...store,appearance:appearance(store.id)}
    :null;
}

const upload=multer({
  storage:multer.memoryStorage(),
  limits:{
    fileSize:5*1024*1024,
    files:1,
    fields:2,
    parts:4
  }
}).single('image');

const dimensions={
  logo:[512,512],
  cover:[1200,600],
  background:[1080,1440]
};

let activeUploads=0;

export function mountAppearance(router){
  router.get('/warga-market/appearance',(req,res)=>{
    res.json({
      appearance:appearance(req.dbUser.id)
    });
  });

  router.post('/warga-market/appearance/upload',(req,res)=>{
    upload(req,res,async err=>{
      if(err){
        return res.status(400).json({
          error:'File tidak valid atau melebihi 5 MB.'
        });
      }

      const uid=req.dbUser.id;
      const kind=req.body?.kind;

      if(!Object.hasOwn(dimensions,kind)||!req.file){
        return res.status(400).json({
          error:'Jenis gambar tidak valid.'
        });
      }

      if(activeUploads>=2){
        return res.status(429).json({
          error:'Server sedang memproses gambar. Coba lagi.'
        });
      }

      const count=db.prepare(`
        SELECT COUNT(*) AS n
        FROM warga_store_media
        WHERE user_id=? AND created_at>?
      `).get(uid,Date.now()-86400000).n;

      const total=db.prepare(`
        SELECT COUNT(*) AS n
        FROM warga_store_media WHERE user_id=?
      `).get(uid).n;

      if(count>=15||total>=100){
        return res.status(429).json({
          error:'Batas upload gambar toko tercapai.'
        });
      }

      activeUploads++;

      let filePath='';

      try{
        const image=sharp(req.file.buffer,{
          limitInputPixels:16000000,
          failOn:'error'
        });

        const meta=await image.metadata();

        if(!['jpeg','png','webp'].includes(meta.format)||
           (meta.pages||1)>1){
          throw new Error('Unsupported image');
        }

        const [width,height]=dimensions[kind];

        const output=await image.rotate()
          .resize(width,height,{
            fit:'inside',
            withoutEnlargement:true
          })
          .webp({quality:85})
          .toBuffer();

        if(output.length>2*1024*1024){
          throw new Error('Image too large');
        }

        const account=db.prepare(`
          SELECT is_frozen FROM users WHERE id=?
        `).get(uid);

        if(!account||Number(account.is_frozen)===1){
          return res.status(403).json({
            error:'Akun dibatasi.'
          });
        }

        await fs.mkdir(directory,{recursive:true});

        const id=crypto.randomUUID();
        const filename=id+'.webp';
        const url='/uploads/stores/'+filename;

        filePath=path.join(directory,filename);

        await fs.writeFile(filePath,output,{
          flag:'wx',mode:0o644
        });

        db.prepare(`
          INSERT INTO warga_store_media
          (id,user_id,kind,url,created_at)
          VALUES (?,?,?,?,?)
        `).run(id,uid,kind,url,Date.now());

        res.json({ok:true,url,kind});

      }catch(error){
        if(filePath){
          await fs.unlink(filePath).catch(()=>{});
        }

        res.status(400).json({
          error:'Gambar gagal diproses. Gunakan JPG, PNG atau WebP.'
        });

      }finally{
        activeUploads--;
      }
    });
  });

  router.post('/warga-market/appearance',(req,res)=>{
    const uid=req.dbUser.id;
    const b=req.body||{};

    const current=appearance(uid);

    if(b.revision!==current.revision){
      return res.status(409).json({
        error:'Tampilan toko sudah berubah. Buka ulang editor.'
      });
    }

    const value={};

    for(const kind of Object.keys(dimensions)){
      const url=b[kind];

      if(typeof url!=='string'){
        return res.status(400).json({
          error:'Gambar toko tidak valid.'
        });
      }

      if(url&&!db.prepare(`
        SELECT id FROM warga_store_media
        WHERE user_id=? AND kind=? AND url=?
      `).get(uid,kind,url)){
        return res.status(400).json({
          error:'Gambar bukan milik toko lu.'
        });
      }

      value[kind]=url;
    }

    for(const key of ['coverX','coverY']){
      if(!Number.isFinite(b[key])||
         b[key]<0||b[key]>100){
        return res.status(400).json({
          error:'Posisi cover tidak valid.'
        });
      }

      value[key]=Math.round(b[key]);
    }

    if(typeof b.accent!=='string'||
       !/^#[0-9a-f]{6}$/i.test(b.accent)){
      return res.status(400).json({
        error:'Warna tidak valid.'
      });
    }

    value.accent=b.accent;

    for(const [key,max] of [
      ['tagline',70],['notes',600]
    ]){
      if(typeof b[key]!=='string'||
         b[key].length>max){
        return res.status(400).json({
          error:'Informasi toko terlalu panjang.'
        });
      }

      value[key]=b[key].trim();
    }

    if(!Array.isArray(b.featured)||
       b.featured.length>3||
       new Set(b.featured).size!==b.featured.length){
      return res.status(400).json({
        error:'Pilih maksimal 3 produk unggulan.'
      });
    }

    for(const id of b.featured){
      if(typeof id!=='string'||
         !db.prepare(`
           SELECT id FROM warga_shop_items
           WHERE id=? AND seller_id=?
             AND status='open' AND stock<>0
         `).get(id,uid)){
        return res.status(400).json({
          error:'Produk unggulan tidak tersedia.'
        });
      }
    }

    value.featured=b.featured;

    const result=db.transaction(()=>{
      const latest=appearance(uid);

      if(latest.revision!==b.revision)return false;

      db.prepare(`
        INSERT INTO warga_store_appearance
        (user_id,appearance_json,revision,updated_at)
        VALUES (?,?,?,?)
        ON CONFLICT(user_id) DO UPDATE SET
          appearance_json=excluded.appearance_json,
          revision=excluded.revision,
          updated_at=excluded.updated_at
      `).run(
        uid,JSON.stringify(value),
        latest.revision+1,Date.now()
      );

      return true;
    }).immediate();

    if(!result){
      return res.status(409).json({
        error:'Perubahan bertabrakan. Buka ulang editor.'
      });
    }

    res.json({
      ok:true,
      appearance:appearance(uid)
    });
  });
}
