(()=>{
 const spots=[[105,27],[77,73],[132,73],[54,116],[105,116],[154,116],[73,161],[139,161]];
 const sets={gold:[3,1,2,0,0,1,2,1],berry:[3,2,1,1,0,0,2,1],frost:[3,1,2,1,0,2,1,0]};
 const tools=[['Kosongkan','×'],['Bola','●'],['Permen',''],['Bintang','']];
 const tint={gold:['#f8d27f','#a85832','#fff5d4'],berry:['#f37d95','#912744','#ffe6d1'],frost:['#9be8ef','#406e9c','#f4fbff']};
 const layout=(v,style)=>Array.isArray(v)&&v.length===8&&v.every(k=>Number.isInteger(k)&&k>=0&&k<=3)?v.slice():(sets[style]||sets.gold).slice();
 const jewel=(k,style)=>{const [a,b,c]=tint[style]||tint.gold;return [
  '',
  `<path d="M-2-9h4v4h-4z" fill="#f9e2aa"/><circle r="7" cy="2" fill="${b}" stroke="${a}"/><ellipse cx="-1.4" cy="0.4" rx="4.8" ry="4.2" fill="${a}"/><ellipse cx="-2.8" cy="-1.4" rx="2" ry="1.2" fill="${c}"/>`,
  `<path d="m0-8 6 6-3 7-7 3-4-7z" fill="${c}" stroke="${a}" stroke-width="1.1"/><path d="m0-8 1 7-5 9m1-11 9 1m-5 1 2 6" fill="none" stroke="${b}" stroke-width="1.5"/>`,
  `<path d="m0-10 2.9 6.5 7.1.6-5.4 4.6 1.7 7-6.3-3.7-6.3 3.7 1.7-7-5.4-4.6 7.1-.6z" fill="${a}" stroke="${c}" stroke-width="1.1"/><path d="M0-7v11l-4 2 1.1-4.6-3.9-3.3 4.8-.4z" fill="${c}" opacity=".75"/>`
 ][k]||''};
 const shape='M105 13Q95 36 71 63l14-4Q65 87 44 103l21-4Q45 126 24 141l24-3-28 35q34 8 62 1 24 9 50 0 25 6 58-1l-27-34 24 4q-24-19-40-43l20 5q-21-16-42-45l12 4Q116 43 105 13Z';
 let serial=0;
 const art=(style,look)=>{const id='afterPine67-'+(++serial);return `
 <defs><linearGradient id="${id}" x2=".8" y2="1"><stop stop-color="#729f8b"/><stop offset=".42" stop-color="#295b54"/><stop offset="1" stop-color="#0c2c33"/></linearGradient><clipPath id="${id}-clip"><path d="${shape}"/></clipPath></defs>
 <ellipse cx="105" cy="205" rx="86" ry="10" fill="#051628" opacity=".65"/>
 <path d="M90 169h30l-6 31q-10 6-20 0z" fill="#754c42"/><path d="M96 176h8l-2 23-5-2z" fill="#b38165"/>
 <path d="${shape}" fill="url(#${id})" stroke="#9cb9a8" stroke-width=".8"/>
 <g clip-path="url(#${id}-clip)" stroke-linecap="round"><path d="M73 61q37 5 62-1M47 103q57 8 117-3M26 144q77 13 154-4" stroke="#0a2b30" stroke-width="9" opacity=".5" fill="none"/>
 <path d="M89 47q18 5 31 0M61 80q41 12 86-1M47 118q53 14 115-1M30 158q74 14 150-1" stroke="#e6f6ed" stroke-width="3.8" opacity=".67" fill="none"/>
 ${Array.from({length:70},(_,i)=>{const x=25+(i*47%161),y=38+(i*71%139);return '<path d="M'+x+' '+y+'l'+(x<105?-5:5)+' 2" stroke="'+(i%4===0?'#a1c9a7':'#72a991')+'" opacity="'+(i%4===0?.56:.3)+'"/>'}).join('')}</g>
 ${layout(look,style).map((v,i)=>v?'<g transform="translate('+spots[i].join(' ')+')" data-ornament67="'+i+'">'+jewel(v,style)+'</g>':'').join('')}`};
 const icon=(n,style)=>'<svg viewBox="-12 -12 24 24" width="27" height="27" aria-hidden="true">'+(jewel(n,style)||'<path d="M-5-5 5 5m0-10L-5 5" stroke="currentColor" stroke-width="1.5"/>')+'</svg>';
 function mount(root,style,base,change,live){
  root.innerHTML='<p class="treeHint67">Seret ornamen ke dahan, atau pilih ornamen lalu ketuk dahan.</p><div class="treeStage67"><svg viewBox="0 0 210 220" aria-hidden="true" data-art67></svg><div class="treeBranches67" aria-label="Dahan">'+spots.map(([x,y],i)=>'<button type="button" data-branch67="'+i+'" style="--x:'+x/2.1+'%;--y:'+y/2.2+'%" aria-label="Dahan '+(i+1)+'"></button>').join('')+'</div></div><div class="treeTray67" aria-label="Ornamen">'+[1,2,3,0].map(n=>'<button type="button" data-jewel67="'+n+'" aria-label="'+tools[n][0]+'"><span></span><small>'+tools[n][0]+'</small></button>').join('')+'</div><span role="status" class="treeSR67" data-state67></span>';
  const stage=root.querySelector('.treeStage67'),svg=root.querySelector('[data-art67]'),state=root.querySelector('[data-state67]'),branches=[...root.querySelectorAll('[data-branch67]')],tray=[...root.querySelectorAll('[data-jewel67]')];
  let values=layout(base,style),selected=1,drag,suppressClick;
  const draw=()=>{
   svg.innerHTML=art(style,values);
   branches.forEach((b,i)=>{b.setAttribute('aria-label','Dahan '+(i+1)+' · '+(values[i]?tools[values[i]][0]:'kosong'));b.classList.toggle('empty67',!values[i])});
   tray.forEach(b=>{const n=+b.dataset.jewel67;b.firstElementChild.innerHTML=icon(n,style);b.setAttribute('aria-pressed',String(n===selected))});
  };
  const commit=(i,n,from=-1)=>{
   if(!live()||i===from)return;
   const old=values[i];values[i]=n;if(from>=0)values[from]=old;
   draw();state.textContent=n?tools[n][0]+' di dahan '+(i+1)+'.':'Dahan '+(i+1)+' dikosongkan.';
   change(values.slice());
  };
  root.addEventListener('click',e=>{
   if(!live())return;
   if(suppressClick?.contains(e.target)&&e.detail){suppressClick=null;e.preventDefault();return;}
   const jewel=e.target.closest('[data-jewel67]'),branch=e.target.closest('[data-branch67]');
   if(jewel){selected=+jewel.dataset.jewel67;draw()}
   if(branch)commit(+branch.dataset.branch67,selected);
  });
  const nearest=(e)=>{let found=-1,best=30;branches.forEach((b,i)=>{const r=b.getBoundingClientRect(),dist=Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2);if(dist<=best){best=dist;found=i}});return found};
  const settle=()=>{if(!drag)return;const d=drag;drag=null;d.ghost?.remove();branches.forEach(b=>b.classList.remove('drop67'));if(d.button.hasPointerCapture?.(d.id))d.button.releasePointerCapture(d.id);};
  root.addEventListener('pointerdown',e=>{
   if(drag||!live()||!e.isPrimary||e.button!==0)return;
   suppressClick=null;
   const b=e.target.closest('[data-jewel67],[data-branch67]');if(!b)return;
   const from=b.hasAttribute('data-branch67')?+b.dataset.branch67:-1;
   const n=from<0?+b.dataset.jewel67:values[from];
   drag={id:e.pointerId,button:b,from,n,x:e.clientX,y:e.clientY};b.setPointerCapture?.(e.pointerId);
  });
  root.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(!live()){settle();return;}
   if(!drag.n||!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
   if(!drag.ghost){drag.ghost=document.createElement('i');drag.ghost.className='treeGhost67';drag.ghost.setAttribute('aria-hidden','true');drag.ghost.innerHTML=icon(drag.n,style);root.appendChild(drag.ghost)}
   const r=root.getBoundingClientRect();drag.ghost.style.left=e.clientX-r.left+'px';drag.ghost.style.top=e.clientY-r.top+'px';
   const slot=nearest(e);branches.forEach((b,i)=>b.classList.toggle('drop67',i===slot));
  });
  root.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const {n,from,ghost,button,x,y}=drag,slot=nearest(e);settle();
   suppressClick=button;
   if(!ghost){
    if(!live()||Math.hypot(e.clientX-x,e.clientY-y)>=7)return;
    if(from>=0)commit(from,selected);else{selected=n;draw();}
    return;
   }
   if(slot>=0)commit(slot,n,from);else state.textContent='Lepas di dahan yang ditandai.';
  });
  for(const type of ['pointercancel','lostpointercapture'])root.addEventListener(type,e=>{if(drag?.id===e.pointerId)settle()});
  draw();
  return {set(nextStyle,next){settle();style=nextStyle;values=layout(next,style);draw()}};
 }
 window.Tree67={mount,art,layout};
})();
