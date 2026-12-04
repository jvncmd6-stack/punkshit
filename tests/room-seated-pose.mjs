import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const P={};

const ctx=vm.createContext({
  window:{PunkPersonalization:P},
  document:{addEventListener(){}}
});

vm.runInContext(
  fs.readFileSync(
    'js/personalization/room-seated-pose.js',
    'utf8'
  ),
  ctx
);

const S=P.roomSeatedPose;

for(const type of [
  'chair','sofa','premium_sofa'
]){
  const width=type==='chair'?48:136;

  const normal=S.poseSpec(type,{w:width});
  const small=S.poseSpec(type,{w:width*.5});
  const large=S.poseSpec(type,{w:width*1.5});

  assert.ok(normal);
  assert.ok(small.scale<normal.scale);
  assert.ok(large.scale>normal.scale);
  assert.ok(large.scale<=1.2);

  assert.ok(normal.depth>0);
  assert.ok(normal.depth<1);

  assert.ok(Number.isFinite(normal.x));
  assert.ok(Number.isFinite(normal.y));

  console.log('PASS:',type,'seat geometry');
}

assert.equal(
  S.poseSpec('desk',{w:106}),null
);

assert.equal(
  S.poseSpec('bed',{w:138}),null
);

S.clear({});

console.log('PASS: Unsupported furniture ignored');
console.log('PASS: Safe cleanup');
console.log('ALL SEATED GEOMETRY TESTS PASSED');
