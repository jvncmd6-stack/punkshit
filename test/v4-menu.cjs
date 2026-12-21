const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
let nodes={};function node(id){return nodes[id]??={dataset:{},children:[],style:{removeProperty(){},setProperty(){}},parentElement:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null}}
global.window=global;global.location={search:'',hostname:'localhost'};global.localStorage={getItem:()=>null};global.setInterval=global.addEventListener=()=>{};global.document={getElementById:node,addEventListener(){},querySelector:()=>null,documentElement:node('html')};global.PunkAPI={get:()=>new Promise(()=>{})};
for(let f of ['config','core/state','core/fallback-views','core','home/living-home','modules/01-markas','modules/02-punkid','modules/04-kas','warga/member-directory','modules/06-warga'])vm.runInThisContext(fs.readFileSync('js/'+f+'.js','utf8'),{filename:f});
const c=PunkCore,s=c.S;
s.user={name:'Ken',id:1,role:'member',psc:20};c.refresh();
const grid=()=>node('grid').innerHTML;
assert.equal(grid().match(/class="app"/g).length,8);assert.equal(node('dock').innerHTML.match(/<span>/g).length,4);
assert(!grid().includes('dalang'));s.user.role='admin';c.refresh();assert(!grid().includes('dalang')&&!node('staff44').hidden);s.user.role='member';c.refresh();assert(node('staff44').hidden);
assert.equal(node('headline').textContent,'Ken');
s.events=[100000,-120000,50000].map(n=>({title:String(n),startsAt:Date.now()+n}));c.refresh();assert.equal(node('headline').textContent,'50000');
recordCompact('<test>');assert(!c.Views.markas().includes('<test>'));recordCompact('A');assert.equal(node('count').textContent,1);s.user.id=2;c.refresh();assert.equal(node('count').textContent,'');assert(!c.Views.markas().includes('<div class="rw">A<'));
assert(!/streak|absen|shield/i.test(c.Views.kas()));assert(!/streak|absen|radio|hall of fame/i.test(c.Views.warga()));assert.match(c.Views.kotak(),/data-open-post-office/);assert.match(c.Views.kotak(),/data-open-gift-studio/);
console.log('OK')
for(const f of ['arena/state','arena/lobby','arena/games-core','arena/games-extra','arena/yard36','modules/05-arena','lapak/lapak-themes','modules/08-lapak','lapak/market-v2-components','lapak/market-v2-views','lapak/market-v2','museum/museumViews','modules/07-kalender'])vm.runInThisContext(fs.readFileSync('js/'+f+'.js','utf8'),{filename:f});
s.catalog=[{name:'Pin',id:'pin',type:'gift',stock:2,price:30},{name:'Habis',id:'empty',type:'skin',stock:0},{name:'Hidden',isArchived:true,id:'arch'}];s.inv=['pin'];
const v=c.Views;
const store=v.lapak(); assert(store.includes('Pin')&&store.includes('Habis')&&!store.includes('Hidden'));s.curTab.lapak='lemari';assert(!v.lapak().includes('Habis'));
assert.match(v.lapakwarga(),/data-brief-tools[\s\S]*Susun brief/);
const m=PunkMarketV2Views.explore({data:{items:[],stores:[],popular:[],categories:[]},query:'',category:'all',saved:new Set()});
assert(!/Studio Collection|Resale Market|Gift Studio/.test(m));
assert(v.museum().includes('Trace'));assert(!/Radio Gang/.test(v.rules()));assert(!/Raka/.test(v.event()));
PunkArena.state.loaded=true;PunkArena.state.collections=[{id:1,name:'Lele',category:'fish',sell_price:10}];
const a=v.arena();assert(a.includes('Lele')&&a.includes('Memory Rush')&&a.includes('Mancing Galatama')&&a.includes('Capit')&&a.includes('Mind Sync')&&!/pass|quest|rank/i.test(a));
console.log('Modul OK')
assert(PunkCoreFallback.getFallbackView('lapakwarga').includes('lw-tab')); console.log('Kelola OK')
s.inv=[];s.user={id:1,name:'Ken',cred:2,memberNo:'PSK-01',pinnedGifts:[]};
const html=v.gue();assert.deepEqual(Array.from(html.matchAll(/data-page38="([^"]+)"/g), m=>m[1]), ["profile","gifts","media","card","items"]);assert(html.includes('data-new36'));assert.equal((html.match(/<section/g)||[]).length,(html.match(/<\/section>/g)||[]).length);console.log('Profile OK');
assert(a.includes('Punk Quiz')&&a.includes('Quick Duel')&&a.includes('Reaction Rush'));
assert(v.kas().includes('data-fin4'));
assert(v.event().includes('Tanggal penting'));
assert(v.rules().includes('data-guide4'));
assert(v.kotak().includes('data-archive36'));
assert(v.warga().includes('data-md-search'));
assert(v.lapak().includes('data-sort4'));
for (const f of ['index.html','spark.html']){
 const body=fs.readFileSync(f,'utf8');
 for(const [,asset] of body.matchAll(/(?:href|src)="(?:[.]\/)?((?:js|css)\/[^"?]+)/g))assert(fs.existsSync(asset),asset);
}
console.log('OK V4 menu + local assets');
assert(html.includes('pid62-identity')&&html.includes('data-owner42="1"'));
for(const attr of ['data-ch42','data-sp42','data-bag42','pid-edit','pid-copy-id','pid-pin63','data-archive36'])assert(html.includes(attr));
const publicSource=fs.readFileSync('js/warga/profile-modal.js','utf8');
assert(publicSource.includes('PunkIDMod.hero62(u,false,actions,menu)')&&!/data-owner42|data-ch42|data-sp42|winter41/.test(publicSource));
s.user.name='<b>Test</b>';s.user.bio='<script>bad</script>';assert(!v.gue().includes('<script>bad</script>')&&!v.gue().includes('<b>Test</b>'));
s.events=[{title:'<img src=x>',startsAt:Date.now()},{title:'Hidden event',status:'draft',startsAt:Date.now()}];
const cal=v.event();assert(cal.includes('data-month42')&&!cal.includes('Hidden event')&&!cal.includes('<img src=x>'));
assert.equal((cal.match(/data-day42=/g)||[]).length,new Date(Date.UTC(new Date(Date.now()+25200000).getUTCFullYear(),new Date(Date.now()+25200000).getUTCMonth()+1,0)).getUTCDate());
assert(v.rules().includes('Story foto dan video')&&v.museum().includes('Chronicle'));
const elements={};let listener;
const card={isConnected:true,dataset:{owner42:'1'},querySelector:k=>elements[k]??={}};
s.curApp='gue';node('bd').querySelector=()=>card;
global.MutationObserver=class{constructor(fn){listener=fn}observe(){}};
PunkAPI.post=async ep=>({data:ep.endsWith('bag')?{owned:['fish']}:{chapters:[{title:'Ken'}],pairs:[{id:7,name:'rio'}],primary:7}});
vm.runInThisContext(fs.readFileSync('js/interior42.js','utf8'));
setImmediate(async()=>{
 assert.equal(elements['[data-ch42]'].textContent,'Ken');
 assert.equal(elements['[data-sp42]'].textContent,'@rio');
 assert.equal(elements['[data-bag42]'].textContent,'Pin ombak');
 PunkAPI.post=async()=>({data:{owned:['snow']}});
 const pending=listener();s.user.id=2;await pending;
 assert.equal(elements['[data-bag42]'].textContent,'Pin ombak');
 console.log('OK V4.2 profile, private data, account switch, month, guide');
});
