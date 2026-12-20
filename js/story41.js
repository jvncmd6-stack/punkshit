(()=>{
 const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 window.preview41=p=>{
  const input=p.querySelector('[type=file]'),box=p.querySelector('.preview41');
  let url;
  const clear=()=>{box.querySelector('video')?.pause();if(url)URL.revokeObjectURL(url);url=null;box.replaceChildren()};
  const observer=new MutationObserver(()=>{if(!p.live()){clear();observer.disconnect()}});
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  input.onchange=()=>{
   clear();p.note('');
   const f=input.files[0];if(!f)return;
   const fail=msg=>{clear();input.value='';p.note(msg)};
   if(f.size>16777216)return fail('Maksimal 16 MB.');
   const video=f.type.startsWith('video/')||/\.(mov|mp4|webm)$/i.test(f.name);
   const node=el(video?'video':'img'),remove=el('button','Lepas media');
   remove.onclick=()=>{clear();input.value=''};
   if(video){
    node.controls=node.playsInline=true;
    node.onloadedmetadata=()=>{if(node.isConnected&&node.duration>30.1)fail('Potong video hingga 30 detik dulu.')};
   }
   node.onerror=()=>{if(node.isConnected)fail('Format tidak terbaca di perangkat ini.')};
   node.src=url=URL.createObjectURL(f);
   box.append(node,remove);
  };
 };
 window.viewer41=(rows,start,api,erase,archive)=>{
  const d=el('dialog');d.className='viewer41';
  document.body.append(d);d.showModal();
  let seq=0,index=start,frame,media,paused,down,expiry;
  let pause=()=>{};
  const clean=()=>{down=null;pause=()=>{};cancelAnimationFrame(frame);clearTimeout(expiry);media?.pause?.();media=null;seq++};
  const visibility=()=>{if(document.hidden)pause(true)};
  document.addEventListener('visibilitychange',visibility);
  d.onclose=()=>{clean();document.removeEventListener('visibilitychange',visibility);d.remove()};
  const change=n=>{if(n>=rows.length)d.close();else show(Math.max(0,n))};
  d.onkeydown=e=>{if(e.key==='ArrowLeft')change(index-1);if(e.key==='ArrowRight')change(index+1)};
  async function show(n){
   clean();index=n;const token=seq,i=rows[n],live=()=>token===seq&&d.open;
   paused=false;
   if(!archive)expiry=setTimeout(()=>{if(live())d.close()},Math.max(0,i.expires-Date.now()));
   const bar=el('div'),head=el('header'),stage=el('section'),caption=el('p',i.text),foot=el('footer');
   bar.className='bars41';
   rows.forEach((_,j)=>bar.append(el('i')));
   const btn=(where,label,fn)=>{const b=el('button',label);b.onclick=fn;where.append(b);return b};
   head.append(el('strong',archive?'Arsip privat':i.mine?(i.community?'Gue · Semua warga':'Gue → @'+i.peer):'@'+i.peer));
   let last=performance.now(),ms=0;
   const video=i.media==='video/mp4';
   const toggle=btn(head,'Jeda',()=>pause(!paused));
   pause=value=>{
    paused=value;last=performance.now();toggle.textContent=value?'Putar':'Jeda';
    if(video&&media){if(value)media.pause();else media.play().catch(()=>{if(live())pause(true)})}
   };
   btn(head,'Tutup',()=>d.close());
   btn(foot,'‹',()=>change(n-1));
   if(i.source)btn(foot,'Baca edisi',()=>{d.close();i.source()});
   foot.append(el('small',archive?'Hanya gue':new Date(i.expires-86400000).toLocaleString('id-ID')));
   if(i.mine)btn(foot,'Hapus',async()=>{
    pause(true);
    if(confirm('Hapus Story termasuk arsipnya?'))try{await erase(i.id);d.close()}catch(e){alert(e.message)}
   });
   btn(foot,'›',()=>change(n+1));
   d.replaceChildren(bar,head,stage,caption,foot);
   stage.onpointerdown=e=>{down={x:e.clientX,y:e.clientY,t:Date.now(),was:paused};stage.setPointerCapture(e.pointerId);pause(true)};
   stage.onpointercancel=()=>pause(!!down?.was);
   stage.onpointerup=e=>{
    if(!down)return;
    if(e.clientY-down.y>75)return d.close();
    if(Date.now()-down.t>220)return pause(down.was);
    change(n+(e.clientX<innerWidth*.33?-1:1));
   };
   const tick=t=>{
    if(!live())return;
    if(!paused)ms+=t-last;
    last=t;
    const ratio=video?media.currentTime/media.duration:ms/6500;
    bar.children[n].style.setProperty('--progress',Math.min(100,(ratio||0)*100)+'%');
    if(!video&&ratio>=1)return change(n+1);
    frame=requestAnimationFrame(tick);
   };
   for(let j=0;j<n;j++)bar.children[j].style.setProperty('--progress','100%');
   try{
    if(i.media){
     stage.textContent='Memuat…';
     const src=await api('media',{id:i.id});if(!live())return;
     const m=media=el(video?'video':'img');
     m.playsInline=m.muted=true;
     if(video){
      btn(head,'Bunyi',e=>{m.muted=!m.muted;e.currentTarget.textContent=m.muted?'Bunyi':'Bisukan'});
      m.onended=()=>{if(live())change(n+1)};
     }
     await new Promise((resolve,reject)=>{m.onerror=reject;m[video?'onloadeddata':'onload']=resolve;m.src=src;stage.replaceChildren(m)});
     if(!live())return;
    }else{stage.textContent=i.text;caption.textContent=''}
    if(!i.mine&&!i.seen)api('seen',{id:i.id}).catch(()=>{});
    pause(paused||document.hidden);frame=requestAnimationFrame(tick);
   }catch{if(live()){stage.textContent='Story tidak tersedia.';btn(foot,'Coba lagi',()=>show(n))}}
  }
  show(start);
 };
})();
