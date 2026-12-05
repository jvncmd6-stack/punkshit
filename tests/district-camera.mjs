import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window={};

vm.runInNewContext(
  fs.readFileSync('js/district/camera.js','utf8'),
  {window}
);

const {bounds}=window.PunkDistrictCamera;
let count=0;

for(const z of [0,1,1.5,2,2.5,99]){
  for(let x=-100;x<=820;x+=20){
    for(let y=-100;y<=980;y+=20){
      const b=bounds({x,y},z);

      assert.ok(b.x>=0&&b.y>=0);
      assert.ok(b.x+b.w<=720.00001);
      assert.ok(b.y+b.h<=880.00001);
      assert.ok(b.w>0&&b.h>0);
      assert.ok(Math.abs(b.w/b.h-720/880)<1e-8);

      count++;
    }
  }
}

const fit=bounds({x:10,y:40},1);

assert.equal(fit.x,0);
assert.equal(fit.y,0);
assert.equal(fit.w,720);
assert.equal(fit.h,880);

console.log('PASS: Camera bounds '+count+' cases');
