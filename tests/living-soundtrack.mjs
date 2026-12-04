import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const document={
  body:{},
  addEventListener(){}
};

const window={
  PunkCore:{S:{user:{id:'test'}}},
  PunkIDMod:{renderSpotifyCard:()=>'<div>Song</div>'},
  addEventListener(){}
};

const context={
  window,document,URL,
  MutationObserver:class{
    observe(){}
  }
};

vm.runInNewContext(
  fs.readFileSync(
    'js/punkid/living-soundtrack.js','utf8'
  ),
  context
);

const id='4uLU6hMCjMI75M1A2tKUQC';
const url='https://open.spotify.com/track/'+id;
const parse=window.PunkProfileSoundtrack.parse;

assert.equal(parse(url).id,id);
assert.equal(parse(url+'?si=test').id,id);

assert.equal(
  parse('https://open.spotify.com/intl-id/track/'+id).id,
  id
);

for(const invalid of [
  'javascript:alert(1)',
  'https://open.spotify.com.evil.test/track/'+id,
  'https://evil.test/track/'+id,
  'http://open.spotify.com/track/'+id,
  'https://open.spotify.com/track/invalid'
]){
  assert.equal(parse(invalid),null);
}

for(const kind of ['album','playlist','artist']){
  const value='https://open.spotify.com/'+kind+'/'+id;
  assert.equal(parse(value).kind,kind);
}

assert.equal(
  window.PunkIDMod.normalizeSpotifyUrl('javascript:alert(1)'),
  ''
);

const card=window.PunkIDMod.renderSpotifyCard(url);

assert.ok(card.includes('data-lp-play'));
assert.ok(!card.includes('<iframe'));

console.log('PASS: Official Spotify URL validation');
console.log('PASS: Unsafe URL rejection');
console.log('PASS: Player loads only after interaction');
