import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const P={};

const ctx=vm.createContext({
  window:{PunkPersonalization:P}
});

vm.runInContext(
  fs.readFileSync(
    'js/personalization/room-pose-anchor.js',
    'utf8'
  ),ctx
);

const A=P.roomPoseAnchor;

function apply(m,p){
  return {
    x:m.a*p.x+m.c*p.y+m.e,
    y:m.b*p.x+m.d*p.y+m.f
  };
}

function close(a,b){
  assert.ok(Math.abs(a.x-b.x)<1e-7);
  assert.ok(Math.abs(a.y-b.y)<1e-7);
}

// Simulate different furniture positions,
// avatar origins, sizes and mirrored bed orientations.
for(const ox of [-200,0,200]){
  for(const oy of [-100,0,100]){
    for(const scale of [.5,1,1.5]){
      for(const mirror of [-1,1]){
        const head={
          x:43+ox,
          y:26+oy
        };

        const feet={
          x:43+ox,
          y:112+oy
        };

        const pillow={
          x:120*mirror*scale,
          y:70*scale
        };

        const end={
          x:160*mirror*scale,
          y:92*scale
        };

        const m=A.fit(
          head,feet,pillow,end
        );

        assert.ok(m);

        close(apply(m,head),pillow);
        close(apply(m,feet),end);
      }
    }
  }
}

console.log('PASS: 54 bed position combinations');

for(const type of [
  'chair','sofa','premium_sofa'
]){
  const spec=A.anchors[type];

  const hip={x:43,y:79};

  const seat={
    x:spec.hip[0],
    y:spec.hip[1]
  };

  for(const scale of [.5,1,1.5]){
    close(
      apply(
        A.matrix(hip,seat,scale),
        hip
      ),
      seat
    );
  }

  console.log('PASS:',type,'seat alignment');
}

console.log('ALL POSE ANCHOR TESTS PASSED');
