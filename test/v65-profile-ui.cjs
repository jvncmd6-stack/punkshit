const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const esc=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const U={
 id:'me',name:'Ken', bio:'Hi', birthday:'12-03',
 pinnedGifts:['1','2','3','4'],showcase62:{featured:'2'},
 pinnedGiftItems:[
  {id:'1',name:'Kopi',type:'gift',imageUrl:'/assets/gifts/coffee.svg'},
  {id:'2',name:'Rilis',type:'gift',imageUrl:'/uploads/shop/dance.webm',creatorName:'@rew <bad>',senderName:'private-sender',message:'secret-letter'},
  {id:'3',name:'Teddy',type:'gift',imageUrl:'/assets/gifts/teddy.svg'},
  {id:'4',name:'Bintang',type:'gift',imageUrl:'/assets/gifts/crystal.svg'}
 ],
 profile65:{location:'Lorong <malam>',birthday:'31-10',showBirthday:true,media:[
  {title:'Edit 1',url:'https://youtu.be/dQw4w9WgXcQ',thumbnail:'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'},
  {title:'Phish',url:'https://youtu.be.example.org/dQw4w9WgXcQ',thumbnail:'https://phish.example/thumb.webp'},
  {title:'Tiktok',url:'https://www.tiktok.com/@test/video/12345678',thumbnail:'javascript:alert(1)'}
 ]}
};
const C={S:{user:U},Views:{},esc,findItem:()=>null,renderAvatar:u=>{assert.equal(u.pinnedGifts.length,0);return '<div class="av-wrap"></div>'}};
const window={PunkCore:C,PunkAPI:{assetUrl:x=>x}};
vm.runInNewContext(fs.readFileSync('js/modules/02-punkid.js','utf8'),{window,URL,document:{addEventListener(){}}});
const M=window.PunkIDMod;
const hero=M.hero62(U), body=M.publicBody64(U), empty=M.hero62({...U,profile65:undefined})+M.publicBody64({...U,profile65:undefined});
assert.match(hero,/data-pid-gift64="2".*data-pid-gift64="1".*data-pid-gift64="3"/);
assert.doesNotMatch(hero,/data-pid-gift64="4"|<video|dance.webm|private-sender|secret-letter|<malam>|showBirthday/);
assert.match(hero,/31 Oktober.*Lorong &#60;malam&#62;/);
assert.match(body,/data-pid-item64="4"|Karya @rew/);
assert.match(body,/Karya @rew &#60;bad&#62;/);
assert.match(body,/noopener noreferrer.*Edit 1/);
assert.match(body,/data-pid38="media"/);
assert.doesNotMatch(body,/Phish|javascript:|private-sender|secret-letter|Atur media/);
assert.doesNotMatch(empty,/data-pid38="media"|12 Maret|pid65-meta/);
console.log('OK V6.5 bouquet: gifted creator credit only, safe fallback and media, opt-in metadata');
