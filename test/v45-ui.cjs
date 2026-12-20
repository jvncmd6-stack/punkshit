const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const calls={},clicks=[],nodes={};
const mock=()=>({parentElement:{setAttribute(){}},dataset:{},classList:{add(){},remove(){}},style:{},innerHTML:'',textContent:'',appendChild(){},querySelectorAll:()=>[],addEventListener(){},isConnected:true});
global.window=global;global.addEventListener=global.setInterval=global.scrollTo=()=>{};
global.MutationObserver=class{observe(){}};
global.document={querySelector:s=>nodes[s]??=mock(),getElementById:()=>null,addEventListener(t,f){if(t==='click')clicks.push(f)},querySelectorAll:()=>[],head:mock(),body:mock(),createElement:mock};
global.PUNK_CONFIG={ICONS:{kotak:[],warga:[],sidang:[]}};
const S={user:{id:'1',role:'owner'},curApp:'markas',events:[],catalog:[],curTab:{},wanted:[]};
const C=global.PunkCore={Views:{},S,esc:x=>String(x).replaceAll('<','&lt;'),refresh(){},notify(){}};
const wait=()=>new Promise(setImmediate);
global.PunkAPI={get:async path=>{
 if(path.endsWith('/notices'))return {owner:String(S.user.id),items:[{key:'t',type:'issue',title:'<img>',at:Date.now()}]};
 if(path.endsWith('/polls'))return {owner:'1',items:[{id:'a',question:'Mabar?',mine:0,closed:false,ends:Date.now()+15000,options:[{label:'Game',votes:1}]}]};
 return {};
},post:async(path,body)=>{calls[path]=body}};
for(const name of ['warga/kotak-archive','warga/social-hub','modules/06-warga','dalang/dalang-planner','dalang/dalang-economy','dalang/dalang-panels','modules/10-dalang','modules/01-markas','community45'])vm.runInThisContext(fs.readFileSync('js/'+name+'.js','utf8'));
(async()=>{
 await wait();assert.equal(badge45(),1);assert(C.Views.markas().includes('&lt;img>'));
 await clicks.at(-1)({target:{closest:()=>({dataset:{read45:''}})}});
 assert.equal(badge45(),'');assert.deepEqual(calls['/api/community45/read'].keys,['t']);
 assert(C.Views.tongkrongan().includes('sidang'));assert(C.Views.kotak().includes('rahasia'));
 assert(C.Views.menfess().includes('Kiriman gua'));
 C.Views.sidang();await wait();assert(nodes['[data-polls45]'].innerHTML.includes('✓ Game'));
 S.curTab.dalang='accounts';assert(C.Views.dalang().includes('dl-user-search'));assert(!C.Views.dalang().includes('dl-mf-filter'));
 S.curTab.dalang='mod';assert(C.Views.dalang().includes('dl-mf-filter'));assert(!C.Views.dalang().includes('dl-frz-user'));
 S.curTab.dalang='event';assert(C.Views.dalang().includes('duration45'));
 S.user.role='moderator';await wait();assert(!C.Views.dalang().includes('duration45'));assert(!C.Views.dalang().includes('data-tab="event"'));
 console.log('OK V4.5 badges, receipt action, escaped notice, voting, community navigation, Dalang role tabs');
})().catch(e=>{console.error(e);process.exitCode=1});
