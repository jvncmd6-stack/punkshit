const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const C={S:{curTab:{},rulesHelp:{pasal:'<base>'}},Views:{},esc:x=>String(x).replaceAll('<','&lt;')};
const window={PunkCore:C}, document={addEventListener(){}};
const context=vm.createContext({window,document});
for(const file of ['js/museum/museumViews.js','js/dalang/dalang-panels.js']){
 vm.runInContext(fs.readFileSync(file,'utf8'),context);
}
const help=C.Views.rules();
assert(help.indexOf('Ada masalah?')<help.indexOf('Mulai dari sini'));
assert.match(help,/data-gallery53>Buka Galeri Warga/);
assert.match(help,/data-id="rahasia">Buka Pesan Anonim/);
assert.match(help,/data-id="menfess">Buka Menfess/);
assert.match(help,/Galeri tidak menampilkan hasil tinjauan/);
assert.match(help,/&lt;base>/);
assert.doesNotMatch(help,/data-secret45|data-publish/);
const older=Date.UTC(2026,11,19,10), newer=older+864e5;
const html=window.PunkDalang.renderSecurityTab({pendingMenfess:[
 {id:'2',category:'Umum',text:'B',created_at:newer},{id:'1',category:'Umum',text:'<A>',created_at:older}
]});
assert.match(html,/Paling lama/);
assert.match(html,/WIB/);
assert.match(html,/&lt;A>/);
assert(html.indexOf('data-id="1"')<html.indexOf('data-id="2"'));
assert.match(window.PunkDalang.renderSecurityTab({pendingMenfess:[]}),/Belum ada Menfess/);
console.log('OK V6.9 help entry routes, privacy and status copy, and Dalang FIFO timestamp rendering');
