import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

import {
  createDistrictPresence
} from '../src/services/district/presence.js';

import {
  validPosition,SPAWN
} from '../src/services/district/geometry.js';

let now=100000;

const users=new Map([
  ['1',{name:'Alpha'}],
  ['2',{name:'Beta'}],
  ['3',{name:'Gamma'}]
]);

const blocks=new Set();

const P=createDistrictPresence({
  clock:()=>now,
  member:id=>users.get(id),
  avatar:()=>({base:'male'}),
  blocked:(a,b)=>blocks.has(
    [a,b].sort().join(':')
  )
});

const a=P.join('1');

assert.equal(a.peers.length,0);
assert.deepEqual(a.self,SPAWN);

console.log('PASS: Explicit shared session entry');

const b=P.join('2');

assert.equal(b.peers.length,1);
assert.equal(b.peers[0].id,'1');

now+=2000;

let result=P.update('1',{
  token:a.token,
  position:{x:370,y:450},
  moving:true
});

assert.equal(result.peers[0].id,'2');
assert.equal(result.peers[0].nearby,true);

console.log('PASS: Mutual presence and valid movement');

assert.throws(()=>P.update('1',{
  token:b.token,
  position:SPAWN,
  moving:false
}));

now+=1000;

assert.throws(()=>P.update('1',{
  token:a.token,
  position:{x:100,y:100},
  moving:false
}));

result=P.update('1',{
  token:a.token,
  position:{x:690,y:850},
  moving:false
});

assert.equal(result.corrected,true);

console.log('PASS: Session ownership and movement validation');

P.greet('1',{
  token:a.token,
  peerId:'2',
  kind:'wave'
});

assert.throws(()=>P.greet('1',{
  token:a.token,
  peerId:'2',
  kind:'wave'
}));

now+=2000;

result=P.update('2',{
  token:b.token,
  position:SPAWN,
  moving:false
});

assert.equal(result.greetings.length,1);
assert.equal(result.greetings[0].from,'1');

console.log('PASS: Nearby gesture and cooldown');

blocks.add('1:2');

now+=2000;

result=P.update('2',{
  token:b.token,
  position:SPAWN,
  moving:false
});

assert.equal(result.peers.length,0);
assert.equal(result.greetings.length,0);

assert.throws(()=>P.greet('2',{
  token:b.token,
  peerId:'1',
  kind:'hello'
}));

console.log('PASS: Cross-app block filtering');

blocks.clear();

const replacement=P.join('1');

P.leave('1',a.token);

now+=2000;

result=P.update('1',{
  token:replacement.token,
  position:SPAWN,
  moving:false
});

assert.equal(result.peers.length,1);

assert.throws(()=>P.update('1',{
  token:a.token,
  position:SPAWN,
  moving:false
}));

console.log('PASS: Old session cannot overwrite or close new session');

P.leave('1',replacement.token);

now+=2000;

result=P.update('2',{
  token:b.token,
  position:SPAWN,
  moving:false
});

assert.equal(result.peers.length,0);

console.log('PASS: Immediate session departure');

now+=21000;

assert.throws(()=>P.update('2',{
  token:b.token,
  position:SPAWN,
  moving:false
}));

users.delete('3');

assert.throws(()=>P.join('3'));

console.log('PASS: Expiry and frozen account protection');

const context=vm.createContext({window:{}});

for(const name of ['world','navigation']){
  vm.runInContext(
    fs.readFileSync(
      'js/district/'+name+'.js','utf8'
    ),
    context
  );
}

const N=context.window.PunkDistrictNavigation;

let points=0;

for(let x=0;x<=720;x+=5){
  for(let y=0;y<=880;y+=5){
    assert.equal(
      validPosition({x,y}),
      N.clear(x,y),
      `Geometry mismatch ${x},${y}`
    );

    points++;
  }
}

console.log(
  'PASS: Frontend/backend geometry parity',
  points,'points'
);

console.log('ALL DISTRICT LIVE TESTS PASSED');
