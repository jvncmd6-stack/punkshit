import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import sharp from 'sharp';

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
let total=0;

for(const base of OPTIONS.base){
  for(const key of ['bottom','shoes']){
    const hashes=new Set();

    for(const value of OPTIONS[key]){
      const svg=P.renderAvatar({
        ...DEFAULT_AVATAR,
        base,
        top:'tee',
        bottomColor:'#556d8c',
        shoesColor:'#22242c',
        [key]:value
      });

      for(const side of ['left','right']){
        for(const part of ['leg','shoe']){
          const attr=`data-motion-${part}="${side}"`;

          assert.equal(
            svg.split(attr).length-1,1
          );
        }
      }

      assert.ok(!/NaN|undefined/.test(svg));

      for(const walking of [false,true]){
        let art=svg;

        if(walking){
          for(const part of ['leg','shoe']){
            art=art.replace(
              `data-motion-${part}="left"`,
              `data-motion-${part}="left" transform="translate(1 -1.5)"`
            );

            art=art.replace(
              `data-motion-${part}="right"`,
              `data-motion-${part}="right" transform="translate(-1 0)"`
            );
          }
        }

        const image=await sharp(Buffer.from(art))
          .resize(384,512)
          .png()
          .toBuffer();

        if(!walking){
          hashes.add(
            crypto.createHash('sha256')
              .update(image).digest('hex')
          );
        }

        total++;
      }

      console.log('PASS:',base,key,value);
    }

    assert.equal(hashes.size,OPTIONS[key].length);
  }
}

console.log('ALL LOWER BODY RENDERS PASSED:',total);
