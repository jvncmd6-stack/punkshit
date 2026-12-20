(()=>{
 let current=null;
 window.ask49=(title,message,action,danger=false)=>{
  if(current)return Promise.resolve(false);
  const d=document.createElement('dialog');
  if(!d.showModal)return Promise.resolve(window.confirm(title+'\n'+message));
  current=d;
  d.className='ask49'+(danger?' danger49':'');
  d.setAttribute('aria-labelledby','askTitle49');
  d.setAttribute('aria-describedby','askBody49');
  const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
  const h=make('h2',title),body=make('p',message),cancel=make('button','Batal'),yes=make('button',action);
  h.id='askTitle49';body.id='askBody49';
  const nav=make('div','');nav.append(cancel,yes);
  d.append(make('small',danger?'PERIKSA SEBELUM MENGHAPUS':'PUNKSHIT.OS · KONFIRMASI'),h,body,nav);
  document.body.append(d);
  return new Promise(resolve=>{
   const owner=window.PunkCore?.S?.user?.id;
   const finish=ok=>{
    if(current!==d)return;
    current=null;
    if(d.open)d.close();
    d.remove();resolve(ok&&owner===window.PunkCore?.S?.user?.id);
   };
   d.onclose=()=>finish(false);
   d.oncancel=e=>{e.preventDefault();finish(false)};
   yes.onclick=()=>finish(true);cancel.onclick=()=>finish(false);
   try{d.showModal();cancel.focus()}catch{finish(false)}
  });
 };
})();
