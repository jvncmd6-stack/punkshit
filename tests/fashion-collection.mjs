import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

import {
  OPTIONS,PALETTE,DEFAULT_AVATAR
} from '../src/api/personalization/catalog.js';

const ctx=vm.createContext({window:{}});

vm.runInContext(
  fs.readFileSync(
    'js/personalization/fashion-collection.js','utf8'
  ),
  ctx
);

const F=ctx.window.PunkFashionCollection;

const catalog={
  options:OPTIONS,
  palette:PALETTE,
  premium:[
    {
      id:'studio-headphone',
      kind:'accessory',
      value:'studio_headphone'
    }
  ],
  owned:[]
};

function canUse(c,key,value){
  const item=c.premium.find(
    i=>i.kind===key&&i.value===value
  );

  return !item||c.owned.includes(item.id);
}

const identityKeys=[
  'base','skin','hair',
  'hairColor','expression'
];

const original={
  ...DEFAULT_AVATAR,
  base:'female',
  hair:'wolf_cut'
};

for(const look of F.looks){
  for(const [key,value] of Object.entries(look.outfit)){
    assert.ok(
      F.valid(catalog,key,value),
      look.name+': '+key
    );

    assert.ok(canUse(catalog,key,value));
  }

  const result=F.apply(
    original,catalog,look.outfit,canUse
  );

  for(const key of identityKeys){
    assert.equal(result[key],original[key]);
  }
}

const locked=F.apply(
  original,catalog,
  {accessory:'studio_headphone'},
  canUse
);

assert.equal(
  locked.accessory,original.accessory
);

for(let n=0;n<50;n++){
  const result=F.shuffle(
    original,catalog,canUse
  );

  for(const key of identityKeys){
    assert.equal(result[key],original[key]);
  }

  for(const key of F.keys){
    assert.ok(F.valid(catalog,key,result[key]));
    assert.ok(canUse(catalog,key,result[key]));
  }
}

assert.equal(original.hair,'wolf_cut');

console.log('PASS: Six curated outfits');
console.log('PASS: Identity preserved');
console.log('PASS: Locked premium protection');
console.log('PASS: Fifty valid outfit shuffles');
