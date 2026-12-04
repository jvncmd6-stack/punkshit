import assert from 'node:assert/strict';

import {
  classifyIntent,rakaState
} from '../src/services/raka/personality.js';

import {
  createRakaContext
} from '../src/services/raka/context.js';

import {
  chooseDialogue
} from '../src/services/raka/dialogue.js';

const cases=[
  ['mas raka gabut','bored'],
  ['MAS RAKA GABUT','bored'],
  ['MasRaka bosen','bored'],
  ['mas raka gabuttt','bored'],
  ['mas raka jokes dong','jokes'],
  ['mas raka semangatin gua, capek','support'],
  ['mas raka agenda','agenda'],
  ['mas raka ngopi','coffee'],
  ['mas raka streak absen gua','attendance'],
  ['mas raka saldo','wallet'],
  ['mas raka surat','letter'],
  ['mas raka kado','gift'],
  ['mas raka kenangan','memory'],
  ['mas raka lagi apa','activity'],
  ['mas raka siapa lu','identity'],
  ['mas raka','greeting'],
  ['lanjut','followup']
];

for(const [text,intent] of cases){
  assert.equal(classifyIntent(text),intent,text);
}

console.log('PASS: Intent normalization and variations');

let now=1000;

const C=createRakaContext({
  ttl:1000,limit:3,clock:()=>now
});

C.remember('group','1','jokes','jokes:0');

assert.equal(C.get('group','1').intent,'jokes');
assert.equal(C.get('group','2'),null);
assert.equal(C.get('private','1'),null);

console.log('PASS: Account and chat context isolation');

const first=chooseDialogue('jokes',null,()=>0);

C.remember('group','1','jokes',first.id);

const next=chooseDialogue(
  'jokes',C.get('group','1'),()=>0
);

assert.notEqual(first.id,next.id);

console.log('PASS: Dialogue repetition control');

now=3000;

assert.equal(C.get('group','1'),null);

C.remember('private','1','coffee','coffee:0');
C.clear('private','1');

assert.equal(C.get('private','1'),null);

console.log('PASS: Context expiration and reset');

assert.equal(
  rakaState(Date.UTC(2026,11,4,0)).period,
  'morning'
);

assert.equal(
  rakaState(Date.UTC(2026,11,4,13)).period,
  'night'
);

console.log('PASS: WIB routine state');

console.log('ALL RAKA CORE TESTS PASSED');
