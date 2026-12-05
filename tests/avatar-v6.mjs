import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import sharp from 'sharp';

import {
  OPTIONS,
  PALETTE,
  DEFAULT_AVATAR
} from '../src/api/personalization/catalog.js';

const ctx=vm.createContext({
  window:{
    PunkPersonalization:{}
  }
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
    ),
    ctx
  );
}

const P=ctx.window.PunkPersonalization;

let total=0;

for(const base of OPTIONS.base){
  for(const [key,values] of Object.entries({
    ...OPTIONS,...PALETTE
  })){
    if(key==='base')continue;

    const hashes=new Set();

    for(const value of values){
      const avatar={
        ...DEFAULT_AVATAR,
        base,
        [key]:value
      };

      const svg=P.renderAvatar(avatar);

      assert.ok(svg.includes('data-avatar-part="face"'));
      assert.ok(svg.includes('data-avatar-part="upper-body"'));
      assert.ok(!/NaN|undefined/.test(svg));

      const png=await sharp(Buffer.from(svg))
        .resize(192,256)
        .png()
        .toBuffer();

      const hash=crypto.createHash('sha256')
        .update(png).digest('hex');

      hashes.add(hash);

      total++;
    }

    assert.equal(
      hashes.size,values.length,
      base+'/'+key+' has duplicate artwork'
    );

    console.log(
      'PASS:',base,key,values.length
    );
  }
}

console.log('ALL CHARACTER RENDERS PASSED:',total);
