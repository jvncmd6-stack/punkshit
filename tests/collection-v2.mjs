import assert from 'node:assert/strict';

import {
  COLLECTION_V2
} from '../src/api/personalization/collectionV2.js';

import {
  PALETTE,WALLS
} from '../src/api/personalization/catalog.js';

assert.equal(COLLECTION_V2.length,24);

assert.equal(
  new Set(COLLECTION_V2.map(i=>i.id)).size,
  24
);

const variants=new Set();

for(const item of COLLECTION_V2){
  assert.ok(Number.isInteger(item.price));
  assert.ok(item.price>0&&item.price<=75);

  const key=item.kind+':'+item.value;

  assert.ok(!variants.has(key));
  variants.add(key);

  if(item.kind==='wall'){
    assert.equal(WALLS[item.value],item.color);
    assert.match(item.color,/^#[a-f0-9]{6}$/i);
  }else{
    assert.ok(PALETTE[item.kind].includes(item.value));
  }
}

for(const theme of [
  'Soft Romance',
  'Urban Club',
  'Everyday Cozy',
  'Dreamland'
]){
  assert.equal(
    COLLECTION_V2.filter(
      i=>i.collection===theme
    ).length,
    6
  );
}

console.log('PASS: 24 unique collection items');
console.log('PASS: Catalog compatibility');
console.log('PASS: Four balanced collections');
console.log('ALL COLLECTION V2 TESTS PASSED');
