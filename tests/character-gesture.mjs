import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

function part(dataset={}){
  return {
    dataset,
    attributes:{},
    setAttribute(k,v){this.attributes[k]=v;},
    removeAttribute(k){delete this.attributes[k];}
  };
}

const arms=[
  part({motionArm:'left'}),
  part({motionArm:'right'})
];

const heads=[part(),part(),part()];

const actor={
  dataset:{},
  isConnected:true,

  querySelectorAll(selector){
    return selector.includes('motion-arm')
      ?arms:heads;
  },

  querySelector(){return null;}
};

const reduced={matches:false};

const frames=new Map();
let sequence=0;

const P={
  motion:{
    walk(a){
      a.dataset.motionState='walking';
    },

    reset(a){
      delete a.dataset.motionState;
    }
  }
};

const ctx=vm.createContext({
  window:{PunkPersonalization:P},
  matchMedia:()=>reduced,
  document:{addEventListener(){}},

  requestAnimationFrame(fn){
    frames.set(++sequence,fn);
    return sequence;
  },

  cancelAnimationFrame(id){
    frames.delete(id);
  }
});

vm.runInContext(
  fs.readFileSync(
    'js/personalization/character-gesture.js',
    'utf8'
  ),
  ctx
);

P.motion.walk(actor,9.5,100,0);

assert.ok(arms[0].attributes.transform);
assert.ok(arms[1].attributes.transform);

assert.notEqual(
  arms[0].attributes.transform,
  arms[1].attributes.transform
);

assert.ok(heads[0].attributes.transform);

P.motion.reset(actor);

assert.ok(!arms[0].attributes.transform);
assert.ok(!heads[0].attributes.transform);

P.motion.greet(actor);

function tick(time){
  const current=[...frames.values()];
  frames.clear();
  current.forEach(fn=>fn(time));
}

tick(0);
tick(400);

assert.ok(arms[0].attributes.transform);
assert.ok(arms[1].attributes.transform);

assert.notEqual(
  arms[0].attributes.transform,
  arms[1].attributes.transform
);


assert.ok(
  arms[1].attributes.transform
);

tick(1000);

assert.ok(!arms[1].attributes.transform);
assert.equal(frames.size,0);

reduced.matches=true;

P.motion.walk(actor,20,100,0);

assert.ok(!arms[0].attributes.transform);
assert.ok(!heads[0].attributes.transform);

P.motion.reset(actor);
P.motion.greet(actor);

assert.equal(frames.size,0);

console.log('PASS: Independent arm motion');
console.log('PASS: Coordinated head motion');
console.log('PASS: Gesture completion and cleanup');
console.log('PASS: Reduced motion compliance');
