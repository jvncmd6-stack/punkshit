#!/usr/bin/env bash
set -e
umask 077
cd "$(dirname "$0")/.."

TEST_DIR=$(mktemp -d)
trap 'rm -rf "$TEST_DIR"' EXIT

DATA_DIR="$TEST_DIR" DB_PATH="$TEST_DIR/punkshit.db" UPLOAD_DIR="$TEST_DIR/uploads" node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import express from 'express';
import path from 'node:path';

const {db,initDb}=await import('./src/database/db.js');

assert.equal(
  path.dirname(path.resolve(db.name)),
  path.resolve(process.env.DATA_DIR)
);

initDb();

const {personalizationRouter}=await import(
  './src/api/personalizationRoutes.js'
);

const app=express();
app.use(express.json());

app.use((req,res,next)=>{
  const id=req.get('x-test-user');

  if(id){
    req.tgUser={id};
    req.dbUser={
      id,role:'member',
      is_frozen:id==='904'?1:0
    };
  }

  next();
});

app.use('/api',personalizationRouter);

const server=app.listen(0,'127.0.0.1');

await new Promise(r=>server.once('listening',r));

const base='http://127.0.0.1:'+server.address().port+
  '/api/personalization';

async function call(route,body,uid='901',expected=200){
  const r=await fetch(base+route,{
    method:body===undefined?'GET':'POST',
    headers:{
      'Content-Type':'application/json',
      'x-test-user':uid
    },
    body:body===undefined?undefined:JSON.stringify(body),
    signal:AbortSignal.timeout(10000)
  });

  const raw=await r.text();

  assert.equal(r.status,expected,route+' '+raw);

  return JSON.parse(raw);
}

try{
  await call('/me',undefined,'',403);

  const catalog=await call('/catalog');
  const initial=await call('/me');

  assert.equal(initial.revision,0);
  assert.equal(catalog.furniture.length,20);

  assert.equal(
    new Set(catalog.furniture.map(i=>i.id)).size,20
  );

  for(const id of [
    'bed','desk','chair','shelf',
    'plant','lamp','rug','sofa',
    'poster','window',
    'premium_sofa','studio_desk',
    'rose_vanity','oval_mirror',
    'vinyl_console','guitar_stand',
    'reading_chair','coffee_station',
    'crescent_lamp','cloud_pouf'
  ]){
    assert.ok(
      catalog.furniture.some(i=>i.id===id),
      'Missing furniture: '+id
    );
  }

  console.log('PASS: Authentication and starter catalog');

  const draft=structuredClone(initial);

  draft.avatar.hair='long';
  draft.avatar.base='female';
  draft.avatar.top='jacket';
  draft.room.lighting='night';
  draft.room.items[0].x=180;

  const saved=await call('/save',draft);

  assert.equal(saved.revision,1);

  const loaded=await call('/me');

  assert.equal(loaded.avatar.hair,'long');
  assert.equal(loaded.avatar.base,'female');

  const invalidBase=structuredClone(loaded);
  invalidBase.avatar.base='invalid';

  await call('/save',invalidBase,'901',400);

  console.log('PASS: Male and Female character persistence');
  assert.equal(loaded.room.lighting,'night');
  assert.equal(loaded.room.items[0].x,180);

  console.log('PASS: Avatar and furniture persistence');

  await call('/save',draft,'901',409);

  console.log('PASS: Revision conflict protection');

  const other=await call('/me',undefined,'902');

  assert.equal(other.revision,0);
  assert.notEqual(other.avatar.hair,'long');

  console.log('PASS: Account isolation');

  const invalid=structuredClone(loaded);
  invalid.room.items[0].x=9999;

  await call('/save',invalid,'901',400);

  const badAvatar=structuredClone(loaded);
  badAvatar.avatar.hair='invalid';

  await call('/save',badAvatar,'901',400);

  const duplicate=structuredClone(loaded);

  duplicate.room.items.push(
    structuredClone(duplicate.room.items[0])
  );

  await call('/save',duplicate,'901',400);

  console.log('PASS: Avatar and room validation');

  const full=structuredClone(loaded);

  full.room.items=Array.from(
    {length:31},(_,i)=>({
      ...full.room.items[0],id:'test-'+i
    })
  );

  await call('/save',full,'901',400);
  await call('/save',initial,'904',403);

  assert.equal((await call('/me')).revision,1);

  console.log('PASS: Furniture limit and frozen protection');

  const fixture={
    id:'901',name:'Studio Tester',
    role:'member',member_no:901,
    username:'studio_test_901',
    created_at:Date.now(),
    updated_at:Date.now(),
    psc:500,is_frozen:0
  };

  const row={};

  for(const c of db.pragma('table_info(users)')){
    if(Object.hasOwn(fixture,c.name)){
      row[c.name]=fixture[c.name];
    }else if(c.notnull && c.dflt_value===null){
      row[c.name]=/CHAR|TEXT|CLOB/i.test(c.type)
        ?'test_901':0;
    }
  }

  const keys=Object.keys(row);

  db.prepare(
    'INSERT INTO users ('+keys.join(',')+
    ') VALUES ('+keys.map(()=>'?').join(',')+')'
  ).run(...Object.values(row));

  const shop=await call('/shop');

  assert.equal(shop.balance,500);
  assert.equal(shop.items.length,64);

  assert.equal(
    shop.items.filter(
      i=>i.kind==='profileDecor'
    ).length,8
  );

  assert.equal(
    shop.items.filter(
      i=>i.kind==='profileEmote'
    ).length,4
  );


  assert.equal(
    new Set(shop.items.map(i=>i.id)).size,64
  );

  for(const id of [
    'crimson-hair','silver-hair',
    'midnight-jacket','studio-headphone',
    'industrial-wall','dark-walnut',
    'premium-sofa','studio-desk'
  ]){
    assert.ok(
      shop.items.some(i=>i.id===id),
      'Missing legacy item: '+id
    );
  }

  assert.equal(
    shop.items.filter(
      i=>i.id.startsWith('cv2-')
    ).length,24
  );

  const premium=structuredClone(await call('/me'));
  premium.avatar.hairColor='#c33d54';

  await call('/save',premium,'901',400);

  await call('/presets',{
    action:'save',kind:'avatar',slot:1,
    name:'Locked',config:premium.avatar
  },'901',400);

  const purchase=await call('/shop/buy',{
    itemId:'crimson-hair'
  });

  assert.equal(purchase.balance,425);

  assert.ok(purchase.owned.includes('crimson-hair'));

  const again=await call('/shop/buy',{
    itemId:'crimson-hair'
  });

  assert.equal(again.balance,425);
  assert.equal(again.alreadyOwned,true);

  await call('/save',premium);

  await call('/presets',{
    action:'save',kind:'avatar',slot:1,
    name:'Crimson',config:premium.avatar
  });

  const presets=await call('/presets');

  assert.equal(presets.items.length,1);
  assert.equal((await call(
    '/presets',undefined,'902'
  )).items.length,0);

  assert.equal((await call(
    '/catalog',undefined,'902'
  )).owned.length,0);

  assert.equal((await call(
    '/privacy'
  )).visibility,'private');

  await call('/rooms/901',undefined,'902',404);

  await call('/privacy',{visibility:'public'});

  await call('/rooms/901',undefined,'902',200);

  await call('/privacy',{visibility:'private'});

  await call('/rooms/901',undefined,'902',404);

  db.prepare('UPDATE users SET psc=0 WHERE id=?')
    .run('901');

  await call('/shop/buy',{
    itemId:'premium-sofa'
  },'901',400);

  console.log('PASS: Premium ownership enforcement');
  console.log('PASS: PSC purchase and duplicate protection');
  console.log('PASS: Preset ownership and account isolation');
  console.log('PASS: Room privacy and visitor access');
  console.log('PASS: Insufficient balance protection');



  const fashion=structuredClone(await call('/me'));

  fashion.avatar.base='female';
  fashion.avatar.hair='wolf_cut';
  fashion.avatar.top='varsity';
  fashion.avatar.bottom='baggy';
  fashion.avatar.accessory='beanie';

  await call('/save',fashion);

  const fitted=await call('/me');

  assert.equal(fitted.avatar.base,'female');
  assert.equal(fitted.avatar.hair,'wolf_cut');
  assert.equal(fitted.avatar.top,'varsity');
  assert.equal(fitted.avatar.bottom,'baggy');

  console.log('PASS: Expanded Fashion Collection');

  console.log('ALL PERSONALIZATION SMOKE TESTS PASSED');

}finally{
  await new Promise(r=>server.close(r));
  db.close();
}
JS
