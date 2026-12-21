(()=>{
 const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 window.preview41=(p,{onFile,locked=()=>false}={})=>{
  const input=p.querySelector('[type=file]'),box=p.querySelector('.preview41');
  let url;
  const clear=()=>{box.querySelector('video')?.pause();if(url)URL.revokeObjectURL(url);url=null;box.replaceChildren()};
  const observer=new MutationObserver(()=>{if(!p.live()){clear();observer.disconnect()}});
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  const show=(f,restored=false)=>{
   clear();
   if(!f){if(!restored)onFile?.();return}
   const fail=msg=>{clear();input.value='';if(!restored)onFile?.();if(!locked())p.note(msg)};
   if(f.size>16777216)return fail('Maksimal 16 MB.');
   const video=f.type.startsWith('video/')||/\.(mov|mp4|webm)$/i.test(f.name);
   const node=el(video?'video':'img'),remove=el('button','Lepas media');
   remove.type='button';remove.disabled=locked();
   remove.onclick=()=>{if(locked())return;clear();input.value='';onFile?.()};
   if(video){
    node.controls=node.playsInline=true;
    node.onloadedmetadata=()=>{if(node.isConnected&&node.duration>30.1)fail('Potong video hingga 30 detik dulu.')};
   }
   node.onerror=()=>{if(node.isConnected)fail('Format tidak terbaca di perangkat ini.')};
   node.src=url=URL.createObjectURL(f);
   box.append(node,remove);
   if(!restored)onFile?.(f);
  };
  input.onchange=()=>{if(!locked()){p.note('');show(input.files[0])}};
  return f=>{input.value='';show(f,true)};
 };
 let viewer;
 window.closeStory54=()=>{if(viewer?.open)viewer.close()};
 window.viewer41=(rows,start,api,erase,archive)=>{
  window.closeStory54();
  const uid=String(window.PunkCore?.S.user?.id||'');
  const d=el('dialog');d.className='viewer41';
  d.setAttribute('aria-label',archive?'Arsip Story':'Lihat Story');
  const previous=document.activeElement;
  viewer=d;document.body.append(d);d.showModal();
  let seq=0,index=start,frame,media,paused,down,expiry;
  let pause=()=>{};
  const clean=()=>{down=null;pause=()=>{};cancelAnimationFrame(frame);clearTimeout(expiry);media?.pause?.();media=null;seq++};
  const visibility=()=>{if(document.hidden)pause(true)};
  document.addEventListener('visibilitychange',visibility);
  d.onclose=()=>{
   clean();document.removeEventListener('visibilitychange',visibility);d.remove();
   if(viewer===d){
    viewer=null;
    if(uid===String(window.PunkCore?.S.user?.id||'')&&previous?.isConnected)previous.focus?.({preventScroll:true});
   }
  };
  const change=n=>{if(n>=rows.length)d.close();else show(Math.max(0,n))};
  d.onkeydown=e=>{if(e.key==='ArrowLeft')change(index-1);if(e.key==='ArrowRight')change(index+1)};
  async function show(n){
   clean();index=n;const token=seq,i=rows[n],live=()=>token===seq&&d.open&&uid===String(window.PunkCore?.S.user?.id||'');
   paused=!!archive||!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
   if(!archive)expiry=setTimeout(()=>{if(live())d.close()},Math.max(0,i.expires-Date.now()));
   const bar=el('div'),head=el('header'),stage=el('section'),caption=el('p',i.text),foot=el('footer');
   bar.className='bars41';
   rows.forEach((_,j)=>bar.append(el('i')));
   const btn=(where,label,fn)=>{const b=el('button',label);b.onclick=fn;where.append(b);return b};
   const name=archive?'Arsip privat':i.mine?'Gue':i.source?'PUNKSHIT':'@'+i.peer;
   const audience=archive?'Hanya gue':i.source?'Chronicle':i.community?'Semua warga':i.mine?'Untuk @'+i.peer:'Untuk lu';
   const monogram=el('span',Array.from(name.replace(/^@/,'').trim())[0]?.toUpperCase()||'•');
   monogram.className='avatar48';monogram.setAttribute('aria-hidden','true');
   window.storyAvatar54?.(monogram,i,i.source?'PS':i.mine?'Gue':name);
   const info=el('div');info.append(el('strong',name),el('small',audience));head.append(monogram,info);
   function icon(b,label,path){
    b.setAttribute('aria-label',label);b.title=label;
    b.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
    return b;
   }
   let last=performance.now(),ms=0;
   const video=i.media==='video/mp4';
   const toggle=btn(head,'Jeda',()=>pause(!paused));
   icon(toggle,'Jeda','M8 5v14M16 5v14');
   pause=value=>{
    paused=value;last=performance.now();icon(toggle,value?'Putar':'Jeda',value?'M7 4l12 8-12 8Z':'M8 5v14M16 5v14');
    if(video&&media){if(value)media.pause();else media.play().catch(()=>{if(live())pause(true)})}
   };
   icon(btn(head,'Tutup',()=>d.close()),'Tutup','M6 6l12 12M18 6L6 18');
   icon(btn(foot,'‹',()=>change(n-1)),'Sebelumnya','M15 5l-7 7 7 7').disabled=n===0;
   if(i.source)btn(foot,'Baca edisi',()=>{d.close();i.source()});
   foot.append(el('small',archive?'Arsip':new Date(i.expires-86400000).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB'));
   if(i.mine&&!archive){
    const seen=btn(head,'Penonton',async()=>{
     pause(true);
     if(d.querySelector('.storyViewers62'))return;
     const panel=el('section'),line=el('p','Memuat penonton…');
     panel.className='storyViewers62';panel.setAttribute('aria-label','Penonton Story');
     panel.append(line);
     const back=btn(panel,'Tutup daftar',()=>{panel.remove();if(live())seen.focus()});
     head.after(panel);back.focus();seen.disabled=true;
     try{
      const result=await api('viewers',{id:i.id});
      if(!live()||!panel.isConnected)return;
      line.textContent=seen.textContent='Dilihat '+result.count;
      if(result.viewers.length){
       const list=el('ul');
       for(const viewer of result.viewers)list.append(el('li','@'+viewer.username));
       panel.append(list);
      }else panel.append(el('small','Belum ada penonton.'));
     }catch{if(live()&&panel.isConnected)line.textContent='Daftar belum bisa dimuat. Tutup dan coba lagi.'}
     finally{seen.disabled=false}
    });
    api('viewer-count',{id:i.id}).then(result=>{if(live())seen.textContent='Dilihat '+result.count}).catch(()=>{});
   }
   if(i.mine)icon(btn(foot,'Hapus',async()=>{
    pause(true);
    if(await window.ask49('Hapus Story?','Story dan salinan arsipnya akan dihapus. Tindakan ini tidak bisa dibatalkan.','Hapus',true)&&live())try{await erase(i.id);d.close()}catch(e){alert(e.message)}
   }),'Hapus Story','M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5');
   icon(btn(foot,'›',()=>change(n+1)),n+1===rows.length?'Selesai':'Berikutnya',n+1===rows.length?'M5 13l4 4L20 6':'M9 5l7 7-7 7');
   d.replaceChildren(bar,head,stage,caption,foot);
   stage.onpointerdown=e=>{down={x:e.clientX,y:e.clientY,t:Date.now(),was:paused};stage.setPointerCapture(e.pointerId);pause(true)};
   stage.onpointercancel=()=>{pause(!!down?.was);down=null};
   stage.onpointerup=e=>{
    if(!down)return;
    const {x,y,t,was}=down;down=null;
    if(e.clientY-y>75&&e.clientY-y>Math.abs(e.clientX-x))return d.close();
    if(Date.now()-t>220)return pause(was);
    const rect=stage.getBoundingClientRect();
    change(n+(e.clientX-rect.left<rect.width*.33?-1:1));
   };
   const tick=t=>{
    if(!live()){if(d.open&&uid!==String(window.PunkCore?.S.user?.id||''))d.close();return}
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
     // One small frame for the backdrop. Never duplicate a video player.
     try{
      const bg=el('canvas');bg.width=48;bg.height=72;bg.setAttribute('aria-hidden','true');
      bg.getContext('2d').drawImage(m,0,0,48,72);stage.prepend(bg);
     }catch{}
    }else{stage.className='type48';stage.tabIndex=0;stage.textContent=i.text;caption.textContent=''}
    if(!i.mine&&!i.seen)api('seen',{id:i.id}).catch(()=>{});
    pause(paused||document.hidden);frame=requestAnimationFrame(tick);
   }catch{if(live()){stage.textContent='Story tidak tersedia.';btn(foot,'Coba lagi',()=>show(n))}}
  }
  show(start);
 };
})();
