import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

import {
  FURNITURE_V6
} from '../src/api/personalization/furnitureV6.js';

import {
  FURNITURE
} from '../src/api/personalization/catalog.js';

const window={
  PunkFurnitureV5:{},
  PunkPersonalization:{
    renderFurniture:()=>'<svg></svg>'
  }
};

const context=vm.createContext({window});

for(const file of [
  'furniture-v6-assets.js',
  'furniture-v5.js',
  'room-depth.js'
]){
  vm.runInContext(
    fs.readFileSync(
      'js/personalization/'+file,'utf8'
    ),context
  );
}

const P=window.PunkPersonalization;

assert.equal(FURNITURE_V6.length,8);

assert.equal(
  new Set(FURNITURE_V6.map(i=>i.id)).size,
  8
);

const artworks=new Set();

for(const item of FURNITURE_V6){
  const entry=FURNITURE.find(
    i=>i.id===item.value
  );

  assert.ok(entry);

  const art=P.renderFurniture(item.value);

  assert.match(art,/<svg/);
  assert.ok(art.length>1000);
  assert.ok(!/undefined|NaN|FV5_/.test(art));

  artworks.add(
    art.replace(/furniture5_\d+_/g,'')
  );

  const model={
    id:'test-1',
    type:item.value,
    x:240,y:190,
    scale:1,
    rotation:0,z:0
  };

  const g=P.roomGeometry(model);

  assert.equal(g.w,item.w);
  assert.equal(g.h,item.h);

  assert.ok(g.fw>0&&g.fd>0);
  assert.ok(!g.wall);

  assert.equal(
    P.roomCollision(
      {items:[model]},
      {...model,id:'test-2'}
    ),
    true
  );

  assert.equal(
    P.roomCollision(
      {items:[model]},
      {...model,id:'test-3',x:60}
    ),
    false
  );

  console.log('PASS:',item.name);
}

assert.equal(artworks.size,8);

console.log('PASS: Eight independent artworks');
console.log('PASS: Furniture dimensions and collision');
console.log('ALL FURNITURE V6 TESTS PASSED');
