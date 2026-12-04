import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const P={};
const listeners={};

const ctx=vm.createContext({
  window:{PunkPersonalization:P},
  document:{
    addEventListener(name,fn){
      listeners[name]=fn;
    }
  }
});

vm.runInContext(
  fs.readFileSync(
    'js/personalization/room-atmosphere.js',
    'utf8'
  ),ctx
);

const A=P.roomAtmosphere;

assert.ok(A);
assert.ok(listeners['punk-room-activity']);

for(const list of Object.values(A.dialogue)){
  assert.ok(list.length>=3);

  assert.equal(
    A.pick(list,()=>0),
    list[0]
  );

  assert.equal(
    A.pick(list,()=>.999),
    list[list.length-1]
  );
}

A.clear({});

listeners['punk-room-activity']({
  detail:{}
});

console.log('PASS: Activity event registration');
console.log('PASS: Contextual dialogue selection');
console.log('PASS: Safe empty activity handling');
console.log('PASS: Safe cleanup');
