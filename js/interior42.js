(()=>{
 const root=document.getElementById('bd'),core=window.PunkCore;
 let sequence=0;
 async function fill(){
  const card=root.querySelector('[data-owner42]');
  const run=++sequence;
  if(!card||core.S.curApp!=='gue')return;
  const live=()=>run===sequence&&card.isConnected&&core.S.curApp==='gue'&&card.dataset.owner42===String(core.S.user?.id);
  if(!live())return;
  const put=(key,value)=>{if(live())card.querySelector('[data-'+key+'42]').textContent=value};
  const read=async op=>(await window.PunkAPI.post('/api/winter41/'+op,{})).data;
  await Promise.allSettled([
   read('profile').then(s=>{
    const chosen=s.pairs.find(p=>p.id===s.primary);
    put('ch',s.chapters[0]?.title||'Tulis Chapter ›');
    put('sp',chosen?'@'+chosen.name:'Pilih partner ›');
   }),
   read('bag').then(s=>{
    const labels={memory:'Prisma ingatan',fish:'Pin ombak',snow:'Kristal senja'};
    put('bag',s.owned.map(k=>labels[k]).filter(Boolean).join(' · ')||'Cara mendapatkannya ›');
   })
  ]);
 }
 new MutationObserver(fill).observe(root,{childList:true});
 window.addEventListener('private42',fill);
 fill();
})();
