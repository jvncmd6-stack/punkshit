import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context=vm.createContext({
  window:{
    PunkCore:{
      esc:value=>String(value)
    }
  }
});

for(const name of [
  'world',
  'navigation',
  'buildings',
  'scenery'
]){
  vm.runInContext(
    fs.readFileSync(
      'js/district/'+name+'.js','utf8'
    ),
    context
  );
}

const W=context.window.PunkDistrictWorld;
const N=context.window.PunkDistrictNavigation;

assert.equal(W.locations.length,8);

assert.equal(
  new Set(W.locations.map(b=>b.id)).size,8
);

assert.ok(N.clear(W.spawn.x,W.spawn.y));

for(const b of W.locations){
  assert.ok(
    N.clear(b.door.x,b.door.y),
    b.id+' door blocked'
  );
}

console.log('PASS: Eight locations and accessible entrances');

let routes=0;

for(const origin of [W.spawn,...W.locations.map(b=>b.door)]){
  for(const b of W.locations){
    const path=N.route(origin,b.door);

    assert.ok(path,'No route to '+b.id);

    let previous=origin;

    for(const p of path){
      assert.ok(N.clear(p.x,p.y));
      assert.ok(N.segment(previous,p));

      previous=p;
    }

    assert.equal(previous.x,b.door.x);
    assert.equal(previous.y,b.door.y);

    routes++;
  }
}

console.log('PASS: '+routes+' collision-safe location routes');

for(const b of W.blocks){
  assert.equal(
    N.clear(b.x+b.w/2,b.y+b.h/2),
    false
  );
}

assert.equal(N.clear(-10,20),false);
assert.equal(N.clear(NaN,20),false);
assert.equal(N.clear(360,1000),false);

console.log('PASS: Obstacle and map boundary protection');

assert.equal(
  W.time(Date.UTC(2026,0,1,0)).phase,
  'morning'
);

assert.equal(
  W.time(Date.UTC(2026,0,1,5)).phase,
  'day'
);

assert.equal(
  W.time(Date.UTC(2026,0,1,10)).phase,
  'sunset'
);

assert.equal(
  W.time(Date.UTC(2026,0,1,14)).phase,
  'night'
);

console.log('PASS: WIB atmosphere transitions');

const art=context.window.PunkDistrictScenery.art();

assert.equal(
  [...art.matchAll(/data-district-location=/g)].length,
  8
);

assert.ok(art.includes('data-district-actors'));
assert.ok(art.includes('data-district-light'));

console.log('PASS: World artwork composition');

console.log('ALL DISTRICT TESTS PASSED');
