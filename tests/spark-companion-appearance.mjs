import assert from 'node:assert/strict';
import {
  companionAppearance
} from '../src/services/spark/companionAppearance.js';

const safe=companionAppearance(JSON.stringify({
  theme:'Api',
  outfit:'Jaket Punk',
  head:'Beanie',
  extra:['Peniti'],
  partner:'private-data'
}),1370);

assert.equal(safe.theme,'Api');
assert.equal(safe.xp,1370);
assert.equal(safe.partner,undefined);

const unsafe=companionAppearance({
  theme:'<script>',
  outfit:'" onload="alert(1)',
  extra:['Peniti','<image>'],
  face:'javascript:alert(1)'
},-50);

assert.equal(unsafe.theme,'Api');
assert.equal(unsafe.outfit,'Jaket Punk');
assert.equal(unsafe.face,'Normal');
assert.equal(unsafe.xp,0);
assert.deepEqual(unsafe.extra,['Peniti']);

assert.doesNotThrow(
  ()=>companionAppearance('{broken',100)
);

console.log('PASS: Legacy appearance allowlist');
console.log('PASS: Unsafe attribute rejection');
console.log('PASS: Private field exclusion');
console.log('ALL COMPANION APPEARANCE TESTS PASSED');
