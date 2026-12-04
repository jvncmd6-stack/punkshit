import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ctx=vm.createContext({window:{}});

vm.runInContext(
  fs.readFileSync(
    'js/personalization/room-navigation.js',
    'utf8'
  ),ctx
);

const N=ctx.window.PunkRoomNavigation;

function verify(start,path,blocks){
  assert.ok(path?.length);

  let previous=start;

  for(const p of path){
    assert.ok(N.clear(p.x,p.y,blocks));

    assert.ok(
      N.segment(previous,p,blocks),
      'Path crossed furniture'
    );

    previous=p;
  }
}

const start={x:60,y:280};
const end={x:400,y:180};

const direct=N.route(start,end,[]);

assert.equal(direct.length,1);
verify(start,direct,[]);

console.log('PASS: Direct navigation');

const blocks=[
  [220,230,100,65],
  [325,190,46,32]
];

const detour=N.route(start,end,blocks);

verify(start,detour,blocks);

assert.ok(detour.length>1);

console.log('PASS: Obstacle detour');

assert.equal(
  N.route(start,{x:220,y:230},blocks),
  null
);

console.log('PASS: Blocked destination');

const chair={
  x:300,y:245,
  fw:38,fd:22,wall:false
};

const chairBlocks=[
  [300,245,38,22]
];

const destination=N.approach(
  start,chair,chairBlocks
);

assert.ok(destination);
verify(start,destination.path,chairBlocks);

console.log('PASS: Furniture approach');

const wall={
  x:200,y:135,
  fw:0,fd:0,wall:true
};

const windowTarget=N.approach(start,wall,[]);

assert.ok(windowTarget);
verify(start,windowTarget.path,[]);

console.log('PASS: Wall object approach');

assert.equal(
  N.approach(start,chair,[[240,234,480,160]]),
  null
);

console.log('PASS: Unreachable furniture');
console.log('ALL ROOM NAVIGATION TESTS PASSED');
