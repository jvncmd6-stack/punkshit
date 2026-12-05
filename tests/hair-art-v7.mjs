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
const H=ctx.window.PunkHairArtV7;

const silhouettes=new Set();

for(const hair of OPTIONS.hair){
  assert.ok(H.models[hair],hair);
  silhouettes.add(H.models[hair].front);
}

assert.equal(
  silhouettes.size,
  OPTIONS.hair.length
);

let total=0;

for(const base of OPTIONS.base){
  for(const key of ['hair','accessory']){
    const hashes=new Set();

    for(const value of OPTIONS[key]){
      const svg=P.renderAvatar({
        ...DEFAULT_AVATAR,
        base,
        hairColor:'#654638',
        [key]:value
      });

      assert.ok(!/NaN|undefined/.test(svg));

      const ids=[...svg.matchAll(
        /\bid="([^"]+)"/g
      )].map(m=>m[1]);

      assert.equal(
        ids.length,new Set(ids).size,
        'Duplicate SVG IDs'
      );

      const image=await sharp(Buffer.from(svg))
        .resize(384,512)
        .png()
        .toBuffer();

      hashes.add(
        crypto.createHash('sha256')
          .update(image).digest('hex')
      );

      total++;

      console.log('PASS:',base,key,value);
    }

    assert.equal(
      hashes.size,OPTIONS[key].length
    );
  }
}

console.log('ALL HAIR AND ACCESSORY RENDERS PASSED:',total);
