import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import crypto from 'node:crypto';

import {STATIONERY} from '../src/api/postoffice/catalog.js';
import {WRAPS} from '../src/api/gifts/catalog.js';

const ctx=vm.createContext({
  window:{
    PunkCore:{
      esc:s=>String(s??'')
        .replaceAll('&','&amp;')
        .replaceAll('<','&lt;')
        .replaceAll('>','&gt;')
        .replaceAll('"','&quot;')
    },
    PunkGiftArt:{reveal(){}}
  }
});

for(const file of [
  'js/postoffice/stationery.js',
  'js/luxury/gift-packaging.js'
]){
  vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
}

const A=ctx.window.PunkStationery;
const G=ctx.window.PunkGiftArt;

async function hash(svg){
  assert.ok(!/NaN|undefined/.test(svg));

  const img=await sharp(Buffer.from(svg))
    .resize(560,560).png().toBuffer();

  return crypto.createHash('sha256').update(img).digest('hex');
}

const letters=new Set();

for(const s of STATIONERY){
  letters.add(await hash(A.envelope(s)));
  await hash(A.motif(s));

  const html=A.page({
    stationery:s,subject:'Test',
    body:'<script>alert(1)</script>',
    peer:{name:'Friend'},direction:'incoming',
    createdAt:Date.now()
  });

  assert.ok(!html.includes('<script>'));
  console.log('PASS:',s.name);
}

assert.equal(letters.size,7);

const boxes=new Set();

for(const wrap of WRAPS){
  boxes.add(await hash(G.packageArt(wrap)));
  console.log('PASS: Packaging',wrap.id);
}

assert.equal(boxes.size,3);

console.log('ALL SIGNATURE ARTWORK TESTS PASSED');
