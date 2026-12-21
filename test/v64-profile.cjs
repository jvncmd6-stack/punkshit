const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

(async()=>{
  const items={
    a:{id:'a',name:'Pita',type:'gift'},
    b:{id:'b',name:'Kopi',type:'gift'},
    c:{id:'c',name:'Bintang',type:'gift'}
  };
  const spotifyUrl='https://open.spotify.com/track/2BLHfPYFm9rIptazcmPxj5';
  const pin={id:'found',name:'& Kado',type:'gift'};
  const member={id:2,name:'Ken <script>',username:'ken',memberNo:'PSK-1005',bio:'Toko tutup.',
    spotifyUrl,pinnedGifts:['a','found','a','c','b','missing'],
    pinnedGiftItems:[pin],showcase62:{featured:'found',caption:'Milik <Ken>',chapter:'Ruang dengar'}};
  const core={
    S:{user:{id:1},inv:[]},Views:{},
    renderAvatar:()=>'<span>Avatar</span>',renderItemVisual:it=>'<i>'+it.id+'</i>',
    esc:s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';'),
    findItem:id=>items[id],
    sheet(html){lastSheet=html},
  };
  let lastSheet='',resolveMetadata;
  const listeners=[];
  const window={PunkCore:core,PunkAPI:{assetUrl:u=>u,get:()=>Promise.resolve({user:member})}};
  const page=key=>({dataset:{page38:key},hidden:key!=='profile'});
  const tab=key=>({dataset:{pid38:key},setAttribute(_,v){this.pressed=v}});
  const tabs=[tab('profile'),tab('gifts')],pages=[page('profile'),page('gifts')];
  const makeItem=id=>({dataset:{pidItem64:id},open:false,focused:false,querySelector(){return {focus:()=>{this.focused=true}}}});
  const details=[makeItem('a'),makeItem('found')];
  const box={classList:{contains:()=>false},querySelectorAll:s=>s==='[data-pid38]'?tabs:s==='[data-page38]'?pages:details};
  const rows=[];
  const doc={
    addEventListener(event,fn){if(event==='click')listeners.push(fn)},
    querySelector(){return lastSheet.includes('data-lp-request=')},
    querySelectorAll(sel){return sel==='[data-pid64-track]'?rows:[]}
  };
  const ctx=vm.createContext({URL,window,document:doc,AbortSignal,queueMicrotask,
    fetch:()=>new Promise(r=>{resolveMetadata=r})
  });
  for(const file of ['js/punkid/spotify-card.js','js/modules/02-punkid.js','js/warga/profile-modal.js']){
    vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
  }
  const mod=window.PunkIDMod;
  assert.equal(mod.normalizeSpotifyUrl('javascript:alert(1)'),'');
  assert.equal(mod.normalizeSpotifyUrl('https://wrong.example/track/2BLHfPYFm9rIptazcmPxj5'),'');
  assert.equal(mod.normalizeSpotifyUrl(spotifyUrl.replace('/track/','/intl-id/track/')+'?si=123'),spotifyUrl);
  await window.openWargaProfile('ken');
  assert.match(lastSheet,/data-pid-gift64="found".*data-pid-gift64="a".*data-pid-gift64="c"/);
  assert.equal((lastSheet.match(/data-pid-gift64=/g)||[]).length,3);
  assert.match(lastSheet,/data-pid-item64="b"/);
  assert.doesNotMatch(lastSheet,/data-pid-item64="missing"|Pajang item|Atur etalase|Ruang pribadi|Lagi diputar|<script>/);
  assert.match(lastSheet,/data-pid38="gifts" aria-pressed="false">Hadiah/);
  assert.match(lastSheet,/data-page38="gifts" hidden/);
  assert.match(lastSheet,/Buka Spotify/);
  assert.ok(lastSheet.indexOf('pid64-music')<lastSheet.indexOf('pid64-tabs'));
  assert.ok(lastSheet.indexOf('Kirim hadiah')<lastSheet.indexOf('pid64-tabs'));
  assert.equal(mod.renderSpotifyCard(''),'');
  const activated={dataset:{pidGift64:'found'},closest:()=>box};
  const e={target:{closest:sel=>sel==='[data-pid-gift64]'?activated:null}};
  for(const listener of listeners)await listener(e);
  assert.equal(tabs[1].pressed,'true');
  assert.equal(pages[0].hidden,true);
  assert.equal(pages[1].hidden,false);
  assert.equal(details[1].open,true);
  assert.equal(details[1].focused,true);
  const stay=core.Views.gue();
  assert.match(stay,/data-pid38="profile" aria-pressed="true">Tentang/);
  assert.match(stay,/Pajang item|Ruang pribadi/);
  assert.match(stay,/data-pid38="items".*Koleksi/);
  const pageMusic=()=>({dataset:{pid64Track:spotifyUrl},title:{},artist:{},img:{getAttribute:()=>null},querySelector(s){return s==='img'?this.img:s.includes('title')?this.title:this.artist}});
  const same1=pageMusic(),same2=pageMusic(),changed=pageMusic();
  changed.dataset.pid64Track=spotifyUrl.replace('j5','j6');
  rows.push(same1,same2,changed);
  resolveMetadata({ok:true,json:async()=>({title:'Lagu A',author_name:'Artis B',thumbnail_url:'https://i.scdn.co/image/flac'})});
  await new Promise(r=>setImmediate(r));
  assert.equal(same1.title.textContent,'Lagu A');
  assert.equal(same2.artist.textContent,'Artis B');
  assert.equal(same1.img.src,'https://i.scdn.co/image/flac');
  assert.equal(changed.title.textContent,undefined);
  console.log('OK V6.4 PunkID owner and Warga profile entry, cover picks, gift tabs, compact static soundtrack, scoped hydration');
})().catch(error=>{console.error(error);process.exitCode=1});
