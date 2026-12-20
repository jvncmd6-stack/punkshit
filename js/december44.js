(()=>{
 const C=window.PunkCore,bd=document.getElementById('bd'),ph=document.getElementById('ph');
 function winter(){
   const now=Date.now();
   ph.classList.toggle('winter44',now>=Date.parse('2026-12-01T00:00:00+07:00')&&now<Date.parse('2027-01-02T00:00:00+07:00'));
 }
 winter();
 const owner=()=>String(C.S.user?.id||'');
 let seq=0,active,account,loading=false,last=0;
 function reset(){
   const issue=bd.querySelector('[data-issue44]');
   if(issue)issue.textContent='Baca Chronicle ↗';
   if(active)active.textContent='';
 }
 let again47=false;
 window.addEventListener?.('pulse47',()=>{if(loading)again47=true;else update(true)});
 function update(force=false){
   const root=bd.querySelector('[data-inbox44]'),id=owner();
   if(root!==active||account!==id){
     reset();active=root;account=id;seq++;last=0;loading=false;reset();
   }
   if(!root||!id||document.hidden||loading||(!force&&Date.now()-last<(Date.now()-window.PunkAPI.lastPulse47<45000?120000:30000)))return;
   const token=++seq;
   const valid=()=>token===seq&&id===owner()&&root.isConnected;
   last=Date.now();loading=true;
   if(!root.textContent)root.textContent='Memeriksa kiriman…';
   window.PunkAPI.get('/api/members/inbox-summary').then(data=>{
     if(!valid())return;
     if(String(data.owner)!==id)throw Error('Akun berubah');
     const rows=[['Surat',data.letters,'data-open-post-office'],['Hadiah',data.gifts,'data-open-gift-studio']];
     const total=rows.reduce((sum,[,r])=>sum+Number(r.n),0);
     const issue=bd.querySelector('[data-issue44]');
     if(issue)issue.textContent=data.issue?.title||'Baca Chronicle ↗';
     const when=t=>new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB';
     root.innerHTML='<div class="bar44"><b>'+(total?total+' belum dibuka':'Semua kiriman sudah dibuka')+'</b><button data-reload44>Perbarui</button></div>'+
       rows.filter(([,r])=>r.n>0).sort((a,b)=>b[1].latest-a[1].latest).map(([label,r,attr])=>
       '<button class="entry44" '+attr+'><i>'+Number(r.n)+'</i><b>'+label+'</b><small>'+C.esc(when(r.latest))+'</small>›</button>').join('');
   }).catch(()=>{
     if(valid()){reset();root.innerHTML='<div class="bar44">Ringkasan belum tersedia<button data-reload44>Coba lagi</button></div>'}
   }).finally(()=>{if(token===seq){loading=false;if(again47){again47=false;update(true)}}});
 }
 const sync=window.syncCompactNews;
 window.syncCompactNews=()=>{sync();if(account!==owner())update()};
 new MutationObserver(()=>update()).observe(bd,{childList:true});
 bd.addEventListener('click',e=>{if(e.target.closest('[data-reload44]'))update(true)});
 document.addEventListener('visibilitychange',()=>{winter();if(!document.hidden)update(true)});
 setInterval(()=>{if(!document.hidden){winter();if(active)update()}},30000);
 update();
})();
