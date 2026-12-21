const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('js/winter41.js','utf8');
const all=(phase)=>new Promise(resolve=>{
 const attrs={},pins=['gold','berry','frost'].map(treeStyle63=>({dataset:{treeStyle63},setAttribute(){}}));
 let html='',click,board=0;
 const node=()=>({hidden:true,classList:{toggle(){},add(){}},dataset:{},setAttribute(){},focus(){},querySelectorAll:()=>pins,click(){return this.onclick?.()}});
 const box={...node(),set innerHTML(s){html=s;},querySelector(s){if(s==='[data-claim]'&&phase!=='open')return null;return attrs[s]??=node();}};
 const panel={...node(),live:()=>true,querySelector:s=>s==='.w41'?box:node(),note:e=>assert.fail(e)};
 const window={PunkCore:{S:{user:{id:'1'}}},PunkArena:{panel:()=>panel},PunkAPI:{post:async url=>({data:{owner:'1',phase,owned:[],tree:'gold'}})},
  build52:()=>Object.assign(()=>false,{updateTree63(){}}),SnowWorkshop58:{mount:()=>({refresh(){}})},board50:()=>board++,ask49:async()=>false};
 const document={addEventListener(_,f){click=f;}};
 vm.runInNewContext(src,{window,document});
 click({target:{closest:()=>({dataset:{w41:'snow'},hasAttribute:()=>false})}});
 setImmediate(()=>resolve({html,attrs,board:()=>board}));
});
(async()=>{
 const soon=await all('soon');
 assert.match(soon.html,/afterPrimary64" data-tree63[^>]*>Hias pohon/);
 assert.match(soon.html,/Dapur Natal.*Rakit Snowman.*Papan titipan/);
 assert.match(soon.html,/24 Desember, 00.00 WIB/);
 const a=soon.attrs;
 a['[data-tree63]'].click();assert(a['[data-home64]'].hidden);assert.equal(a['[data-tree-panel63]'].hidden,false);
 await a['[data-edit-back64]'].click();assert.equal(a['[data-home64]'].hidden,false);
 a['[data-forge59]'].click();assert(a['[data-stage59]'].hidden);assert.equal(a['[data-workshop58]'].hidden,false);
 a['[data-back60]'].click();assert.equal(a['[data-stage59]'].hidden,false);
 await a['[data-board52]'].click();assert.equal(soon.board(),1);
 const closed=await all('closed');
 assert.match(closed.html,/afterPrimary64">Arsip titipan/);
 assert.doesNotMatch(closed.html,/data-tree63 aria|data-studio59 aria|data-forge59>/);
 console.log('OK V6.4 Afterglow actual module: priority, editor return, kitchen, board and seasonal gating');
})().catch(e=>{console.error(e);process.exitCode=1});
