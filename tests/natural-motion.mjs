import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const reduced={matches:false};

const ctx=vm.createContext({
  window:{PunkPersonalization:{}},
  matchMedia:()=>reduced
});

vm.runInContext(
  fs.readFileSync(
    'js/personalization/natural-motion.js','utf8'
  ),
  ctx
);

function part(type,side){
  return {
    dataset:{
      [type]:side
    },
    attributes:{},
    setAttribute(k,v){this.attributes[k]=v;},
    removeAttribute(k){delete this.attributes[k];}
  };
}

const legs=[
  part('motionLeg','left'),
  part('motionLeg','right')
];

const shoes=[
  part('motionShoe','left'),
  part('motionShoe','right')
];

const actor={
  dataset:{},

  querySelectorAll(selector){
    return selector.includes('shoe')?shoes:legs;
  },

  removeAttribute(key){
    if(key==='data-motion-state'){
      delete this.dataset.motionState;
    }

    if(key==='data-motion-direction'){
      delete this.dataset.motionDirection;
    }
  }
};

const M=ctx.window.PunkPersonalization.motion;

M.walk(actor,9.5,100,0);

assert.equal(actor.dataset.motionState,'walking');

assert.notEqual(
  legs[0].attributes.transform,
  legs[1].attributes.transform
);

assert.equal(
  legs[0].attributes.transform,
  shoes[0].attributes.transform
);

M.reset(actor);

assert.ok(!legs[0].attributes.transform);
assert.ok(!actor.dataset.motionState);

M.walk(actor,12,-100,0);

assert.equal(actor.dataset.motionDirection,'left');

reduced.matches=true;

M.walk(actor,20,100,0);

assert.ok(!actor.dataset.motionState);
assert.ok(!shoes[0].attributes.transform);

console.log('PASS: Alternating leg motion');
console.log('PASS: Footwear synchronization');
console.log('PASS: Motion state cleanup');
console.log('PASS: Reduced motion');
