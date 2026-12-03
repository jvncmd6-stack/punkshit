import {
  SHOP,owned,validateOwnership,mountShop
} from './personalization/shop.js';
import {Router} from 'express';
import {db} from '../database/db.js';
import {requireUser} from '../middlewares/authTma.js';

export const personalizationRouter=Router();

const PALETTE={
  skin:['#f3cfb1','#dca782','#b77d56','#80533e','#51372d'],
  hairColor:['#24242d','#654638','#b78a49','#d7c9ae','#8c3546'],
  topColor:['#eeeae2','#272934','#52647b','#763a44','#657754'],
  bottomColor:['#292c36','#556d8c','#b4a38b','#4b5148'],
  shoesColor:['#22242c','#f1ede7','#854d3c']
};

const OPTIONS={
  hair:['short','middle','long','messy','buzz'],
  top:['tee','hoodie','jacket','sweater'],
  bottom:['jeans','cargo','shorts'],
  shoes:['sneakers','boots'],
  accessory:['none','glasses','headphone','cap'],
  expression:['neutral','smile','sleepy']
};

const WALLS={
  studio:'#b7b5ac',
  midnight:'#50586d',
  sage:'#859886',
  cream:'#d9c8ae'
};

const FLOORS={
  oak:'#ae8863',
  walnut:'#735744',
  concrete:'#929599',
  charcoal:'#4e515b'
};

const FURNITURE=[
  {id:'bed',name:'Single Bed',category:'Furniture',w:100,h:76},
  {id:'desk',name:'Study Desk',category:'Furniture',w:86,h:58},
  {id:'chair',name:'Studio Chair',category:'Furniture',w:40,h:48},
  {id:'shelf',name:'Book Shelf',category:'Furniture',w:60,h:98},
  {id:'plant',name:'Indoor Plant',category:'Decor',w:32,h:58},
  {id:'lamp',name:'Floor Lamp',category:'Lighting',w:28,h:90},
  {id:'rug',name:'Woven Rug',category:'Decor',w:110,h:44},
  {id:'sofa',name:'Lounge Sofa',category:'Furniture',w:110,h:62},
  {id:'poster',name:'Punkshit Poster',category:'Wall Decor',w:44,h:62},
  {id:'window',name:'City Window',category:'Wall Decor',w:80,h:66}
];


PALETTE.hairColor.push('#c33d54','#d5d9e2');
PALETTE.topColor.push('#263b68');
OPTIONS.accessory.push('studio_headphone');

WALLS.industrial='#787d82';
FLOORS.dark_walnut='#47362f';

FURNITURE.push(
  {id:'premium_sofa',name:'Premium Sofa',
   category:'Furniture',w:110,h:62},
  {id:'studio_desk',name:'Studio Desk',
   category:'Furniture',w:86,h:58}
);

const DEFAULT_AVATAR={
  skin:'#f3cfb1',
  hairColor:'#24242d',
  hair:'messy',
  top:'tee',
  topColor:'#eeeae2',
  bottom:'jeans',
  bottomColor:'#292c36',
  shoes:'sneakers',
  shoesColor:'#22242c',
  accessory:'none',
  expression:'neutral'
};

const DEFAULT_ROOM={
  wall:'studio',
  floor:'oak',
  lighting:'day',
  items:[
    {id:'starter-bed',type:'bed',x:80,y:190,scale:1,rotation:0,z:2},
    {id:'starter-desk',type:'desk',x:320,y:170,scale:1,rotation:0,z:2},
    {id:'starter-chair',type:'chair',x:330,y:220,scale:1,rotation:0,z:3},
    {id:'starter-plant',type:'plant',x:420,y:155,scale:1,rotation:0,z:1},
    {id:'starter-window',type:'window',x:230,y:65,scale:1,rotation:0,z:0}
  ]
};

db.exec(`
  CREATE TABLE IF NOT EXISTS member_personalization (
    user_id TEXT PRIMARY KEY,
    avatar_json TEXT NOT NULL,
    room_json TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );
`);

function validObject(x){
  return x && typeof x==='object' && !Array.isArray(x);
}

function choice(v,list){
  if(!list.includes(v))throw new Error('Pilihan tidak valid.');
  return v;
}

function number(v,min,max){
  if(typeof v!=='number' || !Number.isFinite(v) ||
     v<min || v>max){
    throw new Error('Koordinat atau ukuran tidak valid.');
  }
  return v;
}

function validateAvatar(v){
  if(!validObject(v))throw new Error('Avatar tidak valid.');

  const out={};

  for(const [k,values] of Object.entries(PALETTE)){
    out[k]=choice(v[k],values);
  }

  for(const [k,values] of Object.entries(OPTIONS)){
    out[k]=choice(v[k],values);
  }

  return out;
}

function validateRoom(v){
  if(!validObject(v) || !Array.isArray(v.items) ||
     v.items.length>30){
    throw new Error('Maksimal 30 furnitur per kamar.');
  }

  const seen=new Set();

  const items=v.items.map(item=>{
    if(!validObject(item) || typeof item.id!=='string' ||
       !/^[a-zA-Z0-9_-]{1,64}$/.test(item.id) ||
       seen.has(item.id)){
      throw new Error('Furniture ID tidak valid.');
    }

    seen.add(item.id);

    return {
      id:item.id,
      type:choice(item.type,FURNITURE.map(f=>f.id)),
      x:number(item.x,0,480),
      y:number(item.y,0,320),
      scale:number(item.scale,.5,1.5),
      rotation:choice(item.rotation,[0,90,180,270]),
      z:number(item.z,0,30)
    };
  });

  return {
    wall:choice(v.wall,Object.keys(WALLS)),
    floor:choice(v.floor,Object.keys(FLOORS)),
    lighting:choice(v.lighting,['day','night']),
    items
  };
}

function read(uid){
  const row=db.prepare(`
    SELECT * FROM member_personalization WHERE user_id=?
  `).get(uid);

  if(!row){
    return {
      avatar:DEFAULT_AVATAR,
      room:DEFAULT_ROOM,
      revision:0,
      updatedAt:null
    };
  }

  return {
    avatar:JSON.parse(row.avatar_json),
    room:JSON.parse(row.room_json),
    revision:row.revision,
    updatedAt:row.updated_at
  };
}

function auth(req,res,write=false){
  const u=req.dbUser;

  if(!u || String(u.id)!==String(req.tgUser?.id)){
    res.status(401).json({error:'Unauthorized'});
    return null;
  }

  if(write && Number(u.is_frozen)===1){
    res.status(403).json({error:'Akun dibatasi.'});
    return null;
  }

  res.set('Cache-Control','private, no-store');
  return u;
}

personalizationRouter.get(
  '/personalization/catalog',requireUser,(req,res)=>{
    if(!auth(req,res))return;

    res.json({
      palette:PALETTE,
      options:OPTIONS,
      walls:WALLS,
      floors:FLOORS,
      furniture:FURNITURE,
      premium:SHOP,
      owned:owned(req.dbUser.id)
    });
  }
);

personalizationRouter.get(
  '/personalization/me',requireUser,(req,res)=>{
    const u=auth(req,res);
    if(!u)return;
    res.json(read(u.id));
  }
);

personalizationRouter.post(
  '/personalization/save',requireUser,(req,res)=>{
    const u=auth(req,res,true);
    if(!u)return;

    const body=req.body||{};

    let avatar,room;

    try{
      avatar=validateAvatar(body.avatar);
      room=validateRoom(body.room);
      validateOwnership(u.id,avatar,room);


      if(!Number.isSafeInteger(body.revision) ||
         body.revision<0){
        throw new Error('Revision tidak valid.');
      }
    }catch(e){
      return res.status(400).json({error:e.message});
    }

    const saved=db.transaction(()=>{
      const previous=read(u.id);

      if(previous.revision!==body.revision)return false;

      db.prepare(`
        INSERT INTO member_personalization
        (user_id,avatar_json,room_json,revision,updated_at)
        VALUES (?,?,?,?,?)
        ON CONFLICT(user_id) DO UPDATE SET
          avatar_json=excluded.avatar_json,
          room_json=excluded.room_json,
          revision=excluded.revision,
          updated_at=excluded.updated_at
      `).run(
        u.id,JSON.stringify(avatar),JSON.stringify(room),
        previous.revision+1,Date.now()
      );

      return true;
    })();

    if(!saved){
      return res.status(409).json({
        error:'Ada perubahan dari perangkat lain. Muat ulang dulu.'
      });
    }

    res.json({ok:true,...read(u.id)});
  }
);


db.exec(`
  CREATE TABLE IF NOT EXISTS member_personalization_presets (
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    slot INTEGER NOT NULL,
    name TEXT NOT NULL,
    config_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY(user_id,kind,slot)
  )
`);

personalizationRouter.get(
  '/personalization/presets',requireUser,(req,res)=>{
    const u=auth(req,res);
    if(!u)return;

    const items=db.prepare(`
      SELECT kind,slot,name,config_json,updated_at
      FROM member_personalization_presets
      WHERE user_id=? ORDER BY kind,slot
    `).all(u.id).map(row=>({
      kind:row.kind,
      slot:row.slot,
      name:row.name,
      config:JSON.parse(row.config_json),
      updatedAt:row.updated_at
    }));

    res.json({items});
  }
);

personalizationRouter.post(
  '/personalization/presets',requireUser,(req,res)=>{
    const u=auth(req,res,true);
    if(!u)return;

    const b=req.body||{};

    if(!['avatar','room'].includes(b.kind) ||
       !Number.isInteger(b.slot) ||
       b.slot<1 || b.slot>5){
      return res.status(400).json({error:'Slot tidak valid.'});
    }

    if(b.action==='delete'){
      db.prepare(`
        DELETE FROM member_personalization_presets
        WHERE user_id=? AND kind=? AND slot=?
      `).run(u.id,b.kind,b.slot);

      return res.json({ok:true});
    }

    if(b.action!=='save'){
      return res.status(400).json({error:'Action tidak valid.'});
    }

    let config,name;

    try{
      name=String(b.name||'').trim();

      if(!name || name.length>32){
        throw new Error('Nama preset maksimal 32 karakter.');
      }

      config=b.kind==='avatar'
        ?validateAvatar(b.config)
        :validateRoom(b.config);
      validateOwnership(
        u.id,
        b.kind==='avatar'?config:null,
        b.kind==='room'?config:null
      );


    }catch(e){
      return res.status(400).json({error:e.message});
    }

    db.prepare(`
      INSERT INTO member_personalization_presets
      (user_id,kind,slot,name,config_json,updated_at)
      VALUES (?,?,?,?,?,?)
      ON CONFLICT(user_id,kind,slot) DO UPDATE SET
        name=excluded.name,
        config_json=excluded.config_json,
        updated_at=excluded.updated_at
    `).run(
      u.id,b.kind,b.slot,name,
      JSON.stringify(config),Date.now()
    );

    res.json({ok:true});
  }
);


db.exec(`
  CREATE TABLE IF NOT EXISTS member_room_privacy (
    user_id TEXT PRIMARY KEY,
    visibility TEXT NOT NULL DEFAULT 'private',
    updated_at INTEGER NOT NULL
  )
`);

personalizationRouter.get(
  '/personalization/privacy',requireUser,(req,res)=>{
    const u=auth(req,res);
    if(!u)return;

    const row=db.prepare(`
      SELECT visibility FROM member_room_privacy
      WHERE user_id=?
    `).get(u.id);

    res.json({
      visibility:row?.visibility||'private'
    });
  }
);

personalizationRouter.post(
  '/personalization/privacy',requireUser,(req,res)=>{
    const u=auth(req,res,true);
    if(!u)return;

    const visibility=req.body?.visibility;

    if(!['public','private'].includes(visibility)){
      return res.status(400).json({
        error:'Privacy tidak valid.'
      });
    }

    db.prepare(`
      INSERT INTO member_room_privacy
      (user_id,visibility,updated_at)
      VALUES (?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET
        visibility=excluded.visibility,
        updated_at=excluded.updated_at
    `).run(u.id,visibility,Date.now());

    res.json({ok:true,visibility});
  }
);

personalizationRouter.get(
  '/personalization/rooms',requireUser,(req,res)=>{
    const u=auth(req,res);
    if(!u)return;

    const items=db.prepare(`
      SELECT u.id,u.name
      FROM member_room_privacy p
      JOIN users u ON u.id=p.user_id
      WHERE p.visibility='public'
      AND u.id<>?
      AND COALESCE(u.is_frozen,0)=0
      ORDER BY p.updated_at DESC
      LIMIT 50
    `).all(u.id);

    res.json({items});
  }
);

personalizationRouter.get(
  '/personalization/rooms/:id',requireUser,(req,res)=>{
    const u=auth(req,res);
    if(!u)return;

    const target=db.prepare(`
      SELECT u.id,u.name
      FROM member_room_privacy p
      JOIN users u ON u.id=p.user_id
      WHERE p.user_id=?
      AND p.visibility='public'
      AND COALESCE(u.is_frozen,0)=0
    `).get(req.params.id);

    if(!target){
      return res.status(404).json({
        error:'Kamar tidak tersedia atau bersifat privat.'
      });
    }

    const data=read(target.id);

    res.json({
      owner:{id:target.id,name:target.name},
      avatar:data.avatar,
      room:data.room
    });
  }
);

mountShop(personalizationRouter,requireUser,auth);
