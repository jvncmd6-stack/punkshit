import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

import {
  FASHION_V8
} from '../src/api/personalization/fashionV8.js';

import {
  OPTIONS
} from '../src/api/personalization/catalog.js';

const window={};

const context=vm.createContext({
  window,Math,Object,Array
});

for(const file of [
  'fashion-shapes-v7.js',
  'fashion-shapes-v8.js',
  'fashion-details-v8.js',
  'fashion-art-v7.js',
  'bottomwear-v7.js',
  'footwear-v8.js',
  'footwear-v7.js',
  'accessory-v8.js',
  'accessory-art-v7.js'
]){
  vm.runInContext(
    fs.readFileSync(
      'js/personalization/'+file,'utf8'
    ),context
  );
}

const T={
  path:(d,c)=>`<path d="${d}" fill="${c}"/>`,
  line:(d,c)=>`<path d="${d}" stroke="${c}"/>`,
  r:(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`,
  p:(points,c)=>`<polygon points="${points}" fill="${c}"/>`,
  oval:(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`,
  shade:(c,n)=>n>0?'#dddddd':'#333333'
};

assert.equal(FASHION_V8.length,12);

assert.equal(
  new Set(FASHION_V8.map(i=>i.id)).size,
  12
);

for(const item of FASHION_V8){
  assert.ok(
    OPTIONS[item.kind].includes(item.value)
  );

  for(const base of ['male','female']){
    const avatar={
      base,
      [item.kind]:item.value
    };

    let art='';

    switch(item.kind){
      case 'top':
        art=window.PunkFashionArtV7.render(
          avatar,'#869b82','#dcb394',T,'test_'
        );

        assert.ok(
          window.PunkFashionShapesV7[item.value]
        );

        assert.match(art,/data-motion-arm="left"/);
        assert.match(art,/data-motion-arm="right"/);
        break;

      case 'bottom':
        art=window.PunkBottomwearV7.render(
          avatar,'#869b82','#dcb394',T
        );

        assert.match(art,/data-motion-leg="left"/);
        assert.match(art,/data-motion-leg="right"/);
        break;

      case 'shoes':
        art=window.PunkFootwearV7.render(
          avatar,'#869b82',T
        );

        assert.match(art,/data-motion-shoe="left"/);
        assert.match(art,/data-motion-shoe="right"/);
        break;

      case 'accessory':
        art=window.PunkAccessoryArtV7.render(
          avatar,T
        );
        break;
    }

    assert.ok(art.length>60);
    assert.ok(!/undefined|NaN/.test(art));

    console.log('PASS:',base,item.name);
  }
}

console.log('ALL FASHION V8 MODEL TESTS PASSED');
