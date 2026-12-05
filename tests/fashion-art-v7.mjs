import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import crypto from 'node:crypto';

import {
  OPTIONS,DEFAULT_AVATAR
} from '../src/api/personalization/catalog.js';

const ctx=vm.createContext({
  window:{PunkPersonalization:{}}
});

for(const file of [
  'avatar-face-v6.js',
  'avatar-motion-rig.js',
  'fashion-shapes-v7.js',
  'fashion-shapes-v8.js',
  'fashion-art-v7.js',
  'fashion-details-v8.js',
  'bottomwear-v7.js',
  'footwear-v7.js',
  'footwear-v8.js',
  'hair-art-v7.js',
  'accessory-art-v7.js',
  'accessory-v8.js',
  'avatar-v4-layers.js',
  'pixel-engine.js'
]){
  vm.runInContext(
    fs.readFileSync(
      'js/personalization/'+file,'utf8'
    ),ctx
  );
}

const P=ctx.window.PunkPersonalization;
const F=ctx.window.PunkFashionArtV7;

const bodies=new Set();
const sleeves=new Set();
const hashes=new Set();

for(const top of OPTIONS.top){
  const shape=F.shapes[top];

  assert.ok(shape,top);
  bodies.add(shape.body);
  sleeves.add(shape.sleeve);

  for(const base of OPTIONS.base){
    const svg=P.renderAvatar({
      ...DEFAULT_AVATAR,
      base,
      top,
      topColor:'#657754'
    });

    assert.equal(
      (svg.match(/data-motion-arm="left"/g)||[]).length,
      1
    );

    assert.equal(
      (svg.match(/data-motion-arm="right"/g)||[]).length,
      1
    );

    assert.ok(!/NaN|undefined/.test(svg));

    // Check normal and raised-arm states.
    for(const gesture of [false,true]){
      const art=gesture?svg.replace(
        'data-motion-arm="right"',
        'data-motion-arm="right" transform="rotate(-21 64 58)"'
      ).replace(
        'data-motion-arm="left"',
        'data-motion-arm="left" transform="rotate(5 32 58)"'
      ):svg;

      const image=await sharp(Buffer.from(art))
        .resize(384,512)
        .png()
        .toBuffer();

      if(base==='male'&&!gesture){
        hashes.add(
          crypto.createHash('sha256')
            .update(image).digest('hex')
        );
      }
    }
  }

  console.log('PASS:',top,'neutral + greeting');
}

assert.equal(bodies.size,OPTIONS.top.length);
assert.equal(sleeves.size,OPTIONS.top.length);
assert.equal(hashes.size,OPTIONS.top.length);

console.log('PASS: Ten independent body silhouettes');
console.log('PASS: Ten independent sleeve silhouettes');
console.log('PASS: Forty outfit and gesture renders');
