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
    'js/personalization/room-rest-pose.js',
    'utf8'
  ),ctx
);

const R=P.roomRestPose;

function verify(a,b,c,d){
  const pose=R.fit(a,b,c,d);

  assert.ok(pose);
  assert.ok(Number.isFinite(pose.angle));
  assert.ok(pose.scale>0);

  const radians=pose.angle*Math.PI/180;
  const x=b.x-a.x;
  const y=b.y-a.y;

  const endX=c.x+pose.scale*(
    x*Math.cos(radians)-
    y*Math.sin(radians)
  );

  const endY=c.y+pose.scale*(
    x*Math.sin(radians)+
    y*Math.cos(radians)
  );

  assert.ok(Math.abs(endX-d.x)<1e-8);
  assert.ok(Math.abs(endY-d.y)<1e-8);
}

verify(
  {x:48,y:29},{x:48,y:124},
  {x:60,y:76},{x:101,y:99}
);

console.log('PASS: Mattress alignment');

verify(
  {x:48,y:29},{x:48,y:124},
  {x:101,y:76},{x:60,y:99}
);

console.log('PASS: Mirrored bed alignment');

assert.equal(
  R.fit(
    {x:0,y:0},{x:0,y:0},
    {x:1,y:1},{x:2,y:2}
  ),null
);

R.clear({});

console.log('PASS: Invalid geometry rejected');
console.log('PASS: Safe pose cleanup');
console.log('ALL REST POSE GEOMETRY TESTS PASSED');
