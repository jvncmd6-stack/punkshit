#!/usr/bin/env bash
set -e

DIR=$(mktemp -d)
trap 'rm -rf "$DIR"' EXIT

DATA_DIR="$DIR" \
DB_PATH="$DIR/punkshit.db" \
UPLOAD_DIR="$DIR/uploads" \
node --input-type=module <<'JS'

import assert from 'node:assert/strict';
import express from 'express';
import path from 'node:path';

const {db,initDb}=await import('./src/database/db.js');

assert.equal(
  path.dirname(path.resolve(db.name)),
  path.resolve(process.env.DATA_DIR)
);

initDb();

const {wargaStoreRouter}=await import(
  './src/api/marketplace/storeRoutes.js'
);

const {commissionRouter}=await import(
  './src/api/marketplace/commissionRoutes.js'
);

const {
  recordActivity,
  activityState,
  claimActivity
}=await import(
  './src/services/activity/activityEngine.js'
);

const {trackTelegramActivity}=await import(
  './src/services/activity/telegramActivity.js'
);

const {ENV}=await import('./src/config/env.js');

function fixture(id,role='member',psc=500){
  const data={
    id,name:'Test '+id,
    username:'test_'+id,
    member_no:Number(id),
    role,psc,is_frozen:0,
    street_cred:0,
    created_at:Date.now(),
    updated_at:Date.now()
  };

  const values={};

  for(const c of db.pragma('table_info(users)')){
    if(Object.hasOwn(data,c.name)){
      values[c.name]=data[c.name];
    }else if(c.notnull && c.dflt_value===null){
      values[c.name]=/CHAR|TEXT|CLOB/i.test(c.type)
        ?'test_'+id:0;
    }
  }

  const keys=Object.keys(values);

  db.prepare(
    'INSERT INTO users ('+keys.join(',')+
    ') VALUES ('+keys.map(()=>'?').join(',')+')'
  ).run(...Object.values(values));
}

fixture('901');
fixture('902');
fixture('903','admin');
fixture('904','member',0);

const app=express();

app.use(express.json());

// Mock authentication untuk database test saja.
app.use((req,res,next)=>{
  const id=req.get('X-Test-User');

  req.tgUser={id};

  req.dbUser=db.prepare(
    'SELECT * FROM users WHERE id=?'
  ).get(id);

  next();
});

app.use(wargaStoreRouter);
app.use(commissionRouter);

const server=app.listen(0,'127.0.0.1');

await new Promise(r=>server.once('listening',r));

const origin='http://127.0.0.1:'+server.address().port;
const market='/warga-market';
const com=market+'/commission';

async function call(route,body,uid='901',expected=200){
  const r=await fetch(origin+route,{
    method:body===undefined?'GET':'POST',
    headers:{
      'Content-Type':'application/json',
      'X-Test-User':uid
    },
    body:body===undefined?undefined:JSON.stringify(body)
  });

  const data=await r.json();

  assert.equal(
    r.status,expected,
    route+' '+JSON.stringify(data)
  );

  return data;
}

const balance=id=>db.prepare(
  'SELECT psc FROM users WHERE id=?'
).get(id).psc;

try{

  // STORE & WISHLIST

  await call(market+'/profile',{
    name:'Pixel Studio',
    bio:'Creative services',
    theme:'street'
  },'902');

  const stores=await call(market+'/stores');

  assert(stores.items.some(
    s=>String(s.id)==='902'
  ));

  db.prepare(`
    INSERT INTO warga_shop_items
    (id,seller_id,seller_name,title,price,stock,status,created_at)
    VALUES (?,?,?,?,?,?,?,?)
  `).run(
    'test_item','902','Pixel Studio',
    'Pixel Outfit',100,5,'open',Date.now()
  );

  await call(market+'/wishlist',{
    itemId:'test_item',action:'add'
  });

  await call(market+'/wishlist',{
    itemId:'test_item',action:'add'
  });

  assert.equal(
    (await call(market+'/wishlist')).items.length,1
  );

  assert.equal(
    (await call(market+'/wishlist',undefined,'904')).items.length,0
  );

  await call(market+'/wishlist',{
    itemId:'test_item',action:'remove'
  });

  assert.equal(
    (await call(market+'/wishlist')).items.length,0
  );

  console.log('PASS: Store directory and wishlist isolation');

  // COMMISSION HELPERS

  async function create(buyer='901'){
    const result=await call(com+'/create',{
      sellerId:'902',
      title:'Pixel Artwork',
      brief:'Buat pixel artwork untuk profile.'
    },buyer);

    return result.id;
  }

  async function action(id,a,uid,data={},code=200){
    return call(com+'/action',{
      id,action:a,...data
    },uid,code);
  }

  async function detail(id,uid='901'){
    return (await call(
      com+'/detail/'+id,undefined,uid
    )).order;
  }

  async function quote(id,price=200){
    await action(id,'quote','902',{
      price,days:3,revisions:2
    });

    return detail(id);
  }

  const id=await create();

  await call(com+'/detail/'+id,undefined,'904',403);

  await action(id,'quote','901',{
    price:200,days:3,revisions:2
  },409);

  const q=await quote(id);

  await action(id,'accept','901',{
    expectedUpdatedAt:q.updated_at-1
  },409);

  assert.equal(balance('901'),500);

  await action(id,'accept','901',{
    expectedUpdatedAt:q.updated_at
  });

  assert.equal(balance('901'),300);
  assert.equal(balance('902'),500);
  assert.equal((await detail(id)).escrow,200);

  await action(id,'accept','901',{
    expectedUpdatedAt:q.updated_at
  },409);

  assert.equal(balance('901'),300);

  console.log('PASS: Escrow and duplicate debit protection');

  await action(id,'complete','901',{},409);

  await action(id,'deliver','902',{
    note:'Hasil artwork versi pertama.'
  });

  await action(id,'revision','901',{
    note:'Perbaiki warna rambut.'
  });

  await action(id,'deliver','902',{
    note:'Hasil artwork versi revisi.'
  });

  await action(id,'complete','901');

  assert.equal(balance('902'),690);
  assert.equal((await detail(id)).escrow,0);
  assert.equal((await detail(id)).status,'completed');

  await action(id,'complete','901',{},409);

  assert.equal(balance('902'),690);

  console.log('PASS: Delivery, revision and one-time settlement');

  await call(com+'/review',{
    id,rating:5,comment:'Bagus.'
  });

  await call(com+'/review',{
    id,rating:5,comment:'Duplikat.'
  },'901',409);

  console.log('PASS: Verified buyer review');

  // REFUND

  const refundId=await create();
  const rq=await quote(refundId,100);

  await action(refundId,'accept','901',{
    expectedUpdatedAt:rq.updated_at
  });

  assert.equal(balance('901'),200);

  await action(refundId,'refund','902');

  assert.equal(balance('901'),300);
  assert.equal(balance('902'),690);

  await action(refundId,'refund','902',{},409);

  assert.equal(balance('901'),300);

  console.log('PASS: Full refund and duplicate refund protection');

  // INSUFFICIENT BALANCE

  const poor=await create('904');
  await action(poor,'quote','902',{price:100,days:3,revisions:2});
  const pq=await detail(poor,'904');

  await action(poor,'accept','904',{
    expectedUpdatedAt:pq.updated_at
  },400);

  assert.equal(balance('904'),0);

  console.log('PASS: Insufficient balance protection');

  // ADMIN DISPUTE

  const dispute=await create();
  const dq=await quote(dispute,100);

  await action(dispute,'accept','901',{
    expectedUpdatedAt:dq.updated_at
  });

  await action(dispute,'dispute','901',{
    note:'Pesanan membutuhkan penanganan admin.'
  });

  await call(com+'/resolve',{
    id:dispute,
    decision:'refund',
    reason:'Pesanan tidak dapat diselesaikan.'
  },'904',403);

  await call(com+'/resolve',{
    id:dispute,
    decision:'refund',
    reason:'Pesanan tidak dapat diselesaikan.'
  },'903');

  assert.equal(balance('901'),300);
  assert.equal((await detail(dispute)).escrow,0);

  console.log('PASS: Admin dispute resolution');

  // FROZEN ACCOUNT

  db.prepare(
    'UPDATE users SET is_frozen=1 WHERE id=?'
  ).run('904');

  await call(market+'/profile',{
    name:'Frozen Store',bio:'',theme:'street'
  },'904',403);

  console.log('PASS: Frozen account protection');

  // ACTIVITY QUEST

  assert.equal(
    claimActivity('901','daily_chat').status,409
  );

  for(let i=0;i<3;i++){
    db.prepare(`
      UPDATE community_activity_events
      SET created_at=created_at-120000
      WHERE user_id=?
    `).run('901');

    assert.equal(recordActivity({
      userId:'901',
      kind:'chat',
      sourceId:'test-chat-'+i
    }),true);
  }

  assert.equal(
    activityState('901').personal.chat,3
  );

  assert.equal(
    claimActivity('901','daily_chat').status,200
  );

  assert.equal(balance('901'),310);

  assert.equal(
    claimActivity('901','daily_chat').status,409
  );

  assert.equal(balance('901'),310);

  console.log('PASS: Activity rewards and duplicate claims');

  // TELEGRAM GROUP FILTER

  const ctx={
    chat:{
      id:ENV.GROUP_ID||'-1001234567890',
      type:'private'
    },
    from:{id:902,is_bot:false},
    message:{
      message_id:12345,
      date:Math.floor(Date.now()/1000),
      text:'Halo member Punkshit'
    }
  };

  assert.equal(trackTelegramActivity(ctx),false);

  if(ENV.GROUP_ID){
    ctx.chat.type='supergroup';

    assert.equal(trackTelegramActivity(ctx),true);
    assert.equal(trackTelegramActivity(ctx),false);
  }else{
    console.log('WARNING: GROUP_ID kosong; group tracking disabled.');
  }

  console.log('PASS: Telegram privacy filter');
  console.log('ALL MARKETPLACE AND ACTIVITY TESTS PASSED');

}finally{
  await new Promise(r=>server.close(r));
  db.close();
}
JS
