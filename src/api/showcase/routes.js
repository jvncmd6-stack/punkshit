import {Router} from 'express';
import multer from 'multer';
import {db} from '../../database/db.js';
import {ENV} from '../../config/env.js';
import {requireUser} from '../../middlewares/authTma.js';
import {createShowcase,CATEGORIES} from './engine.js';
import {showcaseReports} from './reports.js';
import {prepareArtwork} from './media.js';

export const showcaseRouter=Router();

const E=createShowcase(db,ENV.OWNER_IDS||[]);
const R=showcaseReports(db,E);
const base='/showcase';

const upload=multer({
  storage:multer.memoryStorage(),
  limits:{
    fileSize:5*1024*1024,
    files:1,
    fields:6,
    fieldSize:1024,
    parts:8
  }
}).single('image');

let active=0;

function error(res,err){
  if(!err.status){
    console.error('[Showcase]',err.name);
  }

  res.status(err.status||500).json({
    error:err.status?err.message:'Showcase belum tersedia.'
  });
}

showcaseRouter.use(base,requireUser,(req,res,next)=>{
  res.set('Cache-Control','private, no-store');

  try{
    const uid=String(req.tgUser?.id||'');

    if(!uid||uid!==String(req.dbUser?.id||'')){
      return res.status(401).json({
        error:'Unauthorized'
      });
    }

    E.A.guard(uid);
    req.showcaseUser=uid;

    next();

  }catch(err){
    error(res,err);
  }
});

function route(method,path,fn){
  showcaseRouter[method](base+path,(req,res)=>{
    try{
      res.json(fn(req.showcaseUser,req));
    }catch(err){
      error(res,err);
    }
  });
}

route('get','',(uid,req)=>E.list(uid,req.query));

route('get','/catalog',uid=>({
  categories:CATEGORIES,
  staff:E.A.staff(uid)
}));

// No public static media URL.
// Authorization is checked on every image request.
route('get','/image/:id',(uid,req)=>({
  mime:'image/webp',
  data:E.image(uid,req.params.id).toString('base64')
}));

route('post','/like',(uid,req)=>
  E.like(uid,req.body?.id,req.body?.value)
);

route('post','/withdraw',(uid,req)=>
  E.withdraw(uid,req.body?.id)
);

route('post','/report',(uid,req)=>
  R.submit(uid,req.body||{})
);

route('get','/moderation',uid=>({
  items:E.queue(uid),
  reports:R.list(uid)
}));

route('post','/review',(uid,req)=>
  E.review(uid,req.body||{})
);

route('post','/resolve-report',(uid,req)=>
  R.resolve(uid,req.body||{})
);

showcaseRouter.post(base+'/publish',(req,res)=>{
  if(active>=2){
    return res.status(429).json({
      error:'Server sedang memproses karya lain.'
    });
  }

  active++;

  upload(req,res,async err=>{
    try{
      if(err||!req.file){
        throw Object.assign(
          new Error('File tidak valid atau melebihi 5 MB.'),
          {status:400}
        );
      }

      const image=await prepareArtwork(req.file.buffer);

      const item=E.publish(
        req.showcaseUser,
        {
          ...req.body,
          consent:req.body.consent==='true'
        },
        image
      );

      res.json({ok:true,item});

    }catch(e){
      error(res,e);
    }finally{
      active--;
    }
  });
});
