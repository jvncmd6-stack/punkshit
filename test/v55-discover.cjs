const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync('js/v4.js','utf8');
const esc=v=>String(v);
let html='',actions=[],rows=[];
const groups=[];
const listeners={},owner={role:'member'},S={user:owner,curApp:'home'};
const row=(name,action,aliases='')=>({textContent:name,dataset:{go4:action,tags55:aliases},hidden:false,click(){actions.push(this.dataset.go4)}});
const root={querySelectorAll:s=>s==='.menuGroup55'?groups:s==='.chapter46'?[]:s==='[data-go4]:not([hidden])'?rows.filter(r=>!r.hidden):rows,
 querySelector:s=>s==='[data-count55]'?count:s==='[data-no4]'?empty:null};
const count={},empty={},input={value:'',parentElement:root,matches:s=>s.includes('[data-filter4]')};
const document={querySelector:s=>s==='.menu55 [data-filter4]'?input:null,addEventListener(n,f){listeners[n]=f}};
const window={PunkPostOffice:{open:(peer,opts)=>actions.push('post:'+peer+':'+opts.tab)},PunkGiftStudio:{open:(peer,opts)=>actions.push('gift:'+peer+':'+opts.tab)},PunkCore:{S,esc,sheet:s=>{html=s},shut(){},openApp(s){actions.push(s)}},PunkArena:{}};
vm.runInNewContext(js,{window,document});
window.punkMenu55();
assert.match(html,/data-go4="archive55"/);
assert.match(html,/data-go4="event55"/);
assert.match(html,/data-go4="rahasia"/);
assert.match(html,/data-go4="postPriv55"/);
assert.doesNotMatch(html,/data-go4="dalang"/);
S.user.role='moderator';window.punkMenu55();assert.match(html,/data-go4="dalang"/);
S.user.role='member';
rows=[row('Kalender','event','birthday ultah tanggal'),row('Sidang','sidang','vote keputusan'),row('Galeri','gallery53','foto papan')];
const search=q=>{input.value=q;listeners.input({target:input});return rows.filter(r=>!r.hidden).map(r=>r.dataset.go4)};
assert.deepEqual(search('ULTÁH tanggal'),['event']);
assert.deepEqual(search('vote'),['sidang']);
assert.deepEqual(search('tidak ada'),[]);
assert.equal(empty.hidden,false);
assert.match(count.textContent,/0 tujuan/);
search('vote');
listeners.keydown({key:'Enter',preventDefault(){},target:input});
listeners.click({target:{closest:()=>({hasAttribute:()=>false,dataset:{go4:'dalang'}})}});
for(const go4 of ['postPriv55','giftPriv55'])listeners.click({target:{closest:()=>({hasAttribute:()=>false,dataset:{go4}})}});
assert.deepEqual(actions,['sidang','post::privacy','gift::privacy']);
for(const p of ['js/home/moments36.js','js/story41.js','js/home/living-home.js','js/warga/member-directory.js','js/warga/profile-modal.js','js/modules/02-punkid.js','js/punkid/profile-actions.js']){
 new vm.Script(fs.readFileSync(p,'utf8'),{filename:p});
}
console.log('OK V5.5 directory synonyms, accessible result count, single result Enter, staff exclusion and resident script syntax');
