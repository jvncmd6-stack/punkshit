import assert from 'node:assert/strict';

import {
  lifeState
} from '../src/services/raka/life.js';

import {
  createConversation
} from '../src/services/raka/conversation.js';

let now=Date.UTC(2026,11,4,0);

const C=createConversation({
  clock:()=>now,
  random:()=>0
});

assert.equal(lifeState(now).scene,'desk');

assert.equal(
  lifeState(Date.UTC(2026,11,4,12)).scene,
  'lounge'
);

for(let h=0;h<24;h++){
  const time=Date.UTC(2026,11,4,h);
  const state=lifeState(time);

  assert.ok(state.place);
  assert.ok(state.mood);
  assert.ok(state.nextChangeAt>time);
}

console.log('PASS: Complete 24-hour WIB routine');

const coffee=C.answer('web','1','ngopi yuk');

assert.equal(coffee.intent,'coffee');

assert.equal(
  C.answer('web','1','kopi susu').intent,
  'coffee_choice'
);

assert.notEqual(
  C.answer('web','2','susu').intent,
  'coffee_choice'
);

console.log('PASS: Contextual choice and member isolation');

const first=C.answer('web','1','jokes dong');
const second=C.answer('web','1','lagi');

assert.equal(second.intent,'jokes');
assert.notEqual(first.text,second.text);

console.log('PASS: Natural follow-up and repetition protection');

assert.ok(
  C.answer('web','1','saldo',{psc:123})
    .text.includes('123')
);

assert.ok(
  C.answer('web','1','streak',{streak:8})
    .text.includes('8')
);

console.log('PASS: Verified account context');

C.clear('web','1');

assert.equal(
  C.answer('web','1','lagi').intent,
  'greeting'
);

console.log('PASS: Context reset');

C.answer('web','1','jokes');

assert.equal(
  C.answer('telegram','1','lagi').intent,
  'greeting'
);

now+=16*60000;

assert.equal(
  C.answer('web','1','lagi').intent,
  'greeting'
);

console.log('PASS: Channel separation and memory expiry');
console.log('ALL RAKA LIVING TESTS PASSED');
