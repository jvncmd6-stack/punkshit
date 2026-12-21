(()=>{
 const A=window.PunkArena;
 const pieces=[
 ['Kaset Senja','#ff9667','<rect x="4" y="12" width="56" height="40" rx="8"/><rect x="10" y="18" width="44" height="20" rx="4" fill="#fff1c6"/><circle cx="20" cy="28" r="5"/><circle cx="44" cy="28" r="5"/><path d="M15 52l5-9h24l5 9Z" fill="#b84d44"/>'],
 ['Kamera Saku','#85deef','<path d="M7 17H19L23 9H41L45 17H57Q61 17 61 23V49Q61 54 56 54H8Q3 54 3 49V22Q3 17 7 17Z"/><circle cx="32" cy="35" r="15" fill="#364c73"/><circle cx="32" cy="35" r="9"/><circle cx="29" cy="32" r="4" fill="white"/><path d="M49 24h7" stroke="white"/>'],
 ['Bot Kilat','#fac862','<path d="M32 18V7"/><circle cx="32" cy="6" r="4" fill="#ff817d"/><rect x="10" y="15" width="44" height="35" rx="12"/><rect x="16" y="21" width="32" height="18" rx="8" fill="#203554"/><path d="M23 28v4m17-4v4" stroke="#84fcdb" stroke-width="5"/><path d="M17 50h10v8H17zM37 50h10v8H37z"/>'],
 ['Vinil Violet','#d0abff','<circle cx="32" cy="32" r="28" fill="#232547"/><circle cx="32" cy="32" r="22" stroke="#625787" fill="none"/><circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="3" fill="white"/><path d="M13 22Q17 13 26 11" fill="none" stroke="white"/>']
 ];
 function art(i){return '<svg viewBox="0 0 64 64" fill="'+pieces[i][1]+'" stroke="#17243c" stroke-width="2.5" stroke-linejoin="round">'+pieces[i][2]+'</svg>'}
 A.yardArt=art;
 pieces.push(
 ['Headset Berry','#ff80ab','<path d="M9 37V27a23 23 0 0 1 46 0v10h-7V26a16 16 0 0 0-32 0v11Z"/><g fill="#493159"><rect x="4" y="29" width="17" height="27" rx="7"/><rect x="43" y="29" width="17" height="27" rx="7"/></g><path stroke="#ff90bc" stroke-width="6" d="M10 35v14m40-14v14"/>'],
 ['Bintang Mint','#89f8d1','<path d="M32 3 41 21 62 25 47 40 50 61 32 51 13 61 17 40 2 25 23 21Z"/><path d="M24 30v5m15-5v5m-12 5q5 6 10 0" fill="none" stroke-linecap="round" stroke-width="4"/>'],
 ['Skate Merah','#fd6864','<g transform="rotate(-32 32 32)"><circle cx="16" cy="45" r="6" fill="#ffdf92"/><circle cx="49" cy="45" r="6" fill="#ffdf92"/><rect x="1" y="19" width="62" height="23" rx="11"/><path d="M13 26h38m-38 7h24" stroke="white" stroke-width="3"/></g>'],
 ['TV Kecil','#a6adff','<path d="m20 3 12 12 11-12M15 54v6m33-6v6"/><rect x="3" y="13" width="58" height="42" rx="8"/><rect x="9" y="19" width="36" height="29" rx="6" fill="#22465d"/><path d="M17 31h5m10 0h5m-16 6q6 5 12 0" fill="none" stroke="#82ffde" stroke-width="3"/><circle cx="53" cy="25" r="4" fill="#ffd37f"/>']
 );
 function yard(){
  const p=A.panel('Junkyard Claw',`<style>
  #sh:has(.jc37){padding-top:6px!important;max-height:98dvh!important}
  .a35play:has(.jc37){gap:4px}
  .jc37{width:min(100%,410px);margin:auto;color:#ecf5ff;user-select:none;-webkit-user-select:none;font:13px/1.4 system-ui}
  .jc37 nav,.jc37 footer,.jc37 .bar37{display:flex;align-items:center;gap:6px;justify-content:space-between}
  .jc37 button{color:#cee1fc;background:#1d3048;border:0;font:650 12px system-ui;border-radius:12px;padding:8px;min-height:38px;cursor:pointer}
  .jc37 nav button{flex:1}.jc37 button[aria-pressed=true]{background:#ffe09d;color:#211e26}
  .jc37 canvas{width:100%;height:auto;max-height:51dvh;object-fit:contain;display:block;touch-action:none;outline-offset:-2px}
  .jc37 .bar37{padding:7px 3px 0;color:#ffd790;font-size:12px}.jc37 .bar37 b{color:#8ff5dd}
  .jc37 [role=status]{margin:3px auto;min-height:34px;text-align:center;font:600 13px/1.3 system-ui;color:#d6e8fc;display:grid;place-items:center}
  .jc37 .desk37{display:flex;align-items:center;justify-content:space-around;border-radius:22px;background:linear-gradient(#33425f,#1b253d 84%);box-shadow:inset 0 2px #7b8cab,0 5px #080f20;padding:9px 6px}
  .jc37 .joy37,.jc37 .push37{touch-action:none;border-radius:50%;width:78px;height:78px;position:relative;background:radial-gradient(#050c20 32%,#536482 34%,#172037 38%,#0a1021 67%,#78869a 69%);flex:none}
  .jc37 .joy37 i{pointer-events:none;position:absolute;inset:15px;border-radius:50%;background:radial-gradient(circle at 32% 21%,#fff,#91f9ef 12%,#29a7be 48%,#10405b 78%);box-shadow:0 5px 5px #0008}
  .jc37 .push37{background:radial-gradient(circle at 40% 23%,#ff9987,#ec435b 56%,#ac2945 62%,#601937 65%,#10182d 68%);color:white;font:900 14px system-ui;text-shadow:0 1px 2px #631e39}
  .jc37 .push37:active{transform:translateY(3px)}.jc37 .push37:disabled{filter:saturate(.4)}
  .jc37 .meter37{width:32%;text-align:center;font:700 11px system-ui;letter-spacing:1px}
  .jc37 .meter37 div{margin-top:6px;height:8px;background:#0e1628;border-radius:6px;overflow:hidden}
  .jc37 .meter37 i{display:block;background:#74e6d3;height:100%;transition:width .1s}
  .jc37 footer{margin-top:10px}.jc37 footer button{flex:1}.jc37 footer small{font-size:11px;color:#a7bbd7}
  .jc37 details{margin:8px 0;color:#c4d3e9}.jc37 summary{cursor:pointer}
  .jc37 .steady57{margin-top:8px;width:100%;min-height:43px;background:#203d54;touch-action:none}
  .jc37 .steady57[aria-pressed=true]{background:#a7f1d9;color:#142f33}
  .jc37 .steady57:disabled{opacity:.48;cursor:default}
  .jc37 :is(.steady57,.push37):focus-visible{outline:2px solid #ffe0a2;outline-offset:2px}
  @media(prefers-reduced-motion:reduce){.jc37 .meter37 i{transition:none}.jc37 .push37:active{transform:none}}
  </style><div class="jc37"><nav><button>Tantangan</button><button>Latihan 1 perangkat</button></nav><button class="link51" data-tandem51>Capit Tandem · Undang partner online ›</button>
  <div class="bar37"><b></b><span></span></div>
  <canvas tabindex="0" aria-label="Mesin capit. Gunakan panah untuk mengarahkan dan spasi untuk menjepit atau melepas, Shift untuk stabilkan."></canvas>
  <p role="status"></p><div class="desk37"><button class="joy37" aria-label="Joystick"><i></i></button>
  <div class="meter37"><span>POSISI</span><div><i></i></div></div><button class="push37">DROP</button></div>
  <button class="steady57" aria-pressed="false" disabled>Tahan untuk stabilkan capit · Shift</button><div class="clawBreak55" aria-live="polite"></div><footer><button class="reset37">Isi ulang</button><button class="sound37">Suara mati</button><small>Tanpa PSC</small></footer>
  <details><summary>Cara main &amp; skor</summary>Geser joystick atau sentuh lantai mesin. Bidik pusat benda dengan tanda + lalu tekan DROP. Bawa perlahan ke lubang kuning di kiri dan tekan LEPAS saat indikator OUT siap. Tahan Stabilkan atau Shift untuk memperlambat dan meredam ayunan. Jepitan miring dan ayunan mengurangi daya cengkeram. Tiap benda yang masuk bernilai 100 poin ditambah bonus presisi hingga 50. Di mode Tantangan, benda bergerak. Dapat bonus 100 untuk target yang diminta. Latihan dua sumbu bergantian mengarahkan sumbu kiri–kanan dan jauh–dekat di satu perangkat. Bonus berturut-turut mulai benda kedua sebesar 25, 50, lalu 75 poin per benda. Gagal memutus kombo. Skor hanya berlaku selama sesi ini.</details></div>`);
  const $=s=>p.querySelector(s),can=$('canvas'),ctx=can.getContext('2d'),btn=$('.push37'),joy=$('.joy37'),steadyBtn=$('.steady57'),modes=[...p.querySelectorAll('nav button')];
  can.width=720;can.height=760;ctx.scale(2,2);
  const sprites=pieces.map((_,i)=>{const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art(i).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" '));return im});
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),dist=Math.hypot;
  let sound=false,ac;
  function beep(f,len=.09){
   if(!sound||!ac)return;
   const o=ac.createOscillator(),g=ac.createGain();
   o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.06,ac.currentTime);
   g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+len);o.start();o.stop(ac.currentTime+len);
  }
  $('.sound37').onclick=()=>{
   if(!ac&&window.AudioContext)ac=new AudioContext();
   sound=!!ac&&!sound;$('.sound37').textContent=sound?'Suara aktif':'Suara mati';beep(650);
  };
  let combo=0,bestCombo=0,missed=0,mode=1,x,y,vx,vy,jx,jy,goal,phase,age,items,held,aim,depth,swing,omega,grip,accuracy,score,turn,won,target,msg,belt,depthGoal,keys={},lastTime=performance.now();
  const hole={x:62,y:305};
  let steady=false,steadyPointer=null;
  const carrying=()=>phase==='carry'&&!!held;
  const steadyOn=()=>carrying()&&(steady||!!keys.Shift);
  function setSteady(on){steady=!!on&&carrying();steadyBtn.setAttribute('aria-pressed',String(steadyOn()))}
  steadyBtn.onpointerdown=e=>{
   if(!carrying()||steadyPointer!==null)return;
   steadyPointer=e.pointerId;steadyBtn.setPointerCapture?.(e.pointerId);setSteady(true);
  };
  steadyBtn.onpointerup=steadyBtn.onpointercancel=steadyBtn.onlostpointercapture=e=>{
   if(e.pointerId===steadyPointer){steadyPointer=null;setSteady(false)}
  };
  steadyBtn.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();setSteady(true)}};
  steadyBtn.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();setSteady(false)}};
  steadyBtn.onblur=()=>{steadyPointer=null;setSteady(false)};
  steadyBtn.onclick=e=>{if(e?.detail===0)setSteady(!steady)};
  function clearInputs(){
   keys={};jx=jy=0;goal=null;steadyPointer=null;setSteady(false);$('.joy37 i').style.transform='';
  }
  const visibility=()=>{if(document.hidden)clearInputs()};
  document.addEventListener('visibilitychange',visibility);
  function set(s,t){phase=s;age=0;msg=t;goal=null;vx=vy=0;steadyPointer=null;setSteady(false);steadyBtn.disabled=!carrying();btn.disabled=!['aim','depth','carry','end'].includes(s);
   btn.textContent=s==='carry'?'LEPAS':s==='end'?'ULANG':s==='aim'&&mode===2?'P2 →':s==='depth'||s==='aim'?'DROP':'···';
   $('.bar37 b').textContent=score+' poin · '+won+' benda';
   $('.bar37 span').textContent=mode===1?(6-turn)+' giliran · '+(target?pieces[target.i][0]:'Selesai'):'Latihan · '+turn+' giliran';
   p.note(msg);
  }
  function next(t){
   if((mode===1&&turn>=6)||!items.length){
    set('end',score+' poin · '+won+'/'+turn+' berhasil · Kombo terbaik ×'+bestCombo);return;
   }
   set('aim',t+(mode===2?' P1 · Atur kiri–kanan, lalu tekan P2.':' Bidik pusat benda lalu DROP.'));
  }
  function reset(n){
   mode=n;modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===n)));
   combo=bestCombo=missed=0;
   $('.clawBreak55').textContent='Bidik → Jepit → Bawa ke OUT → Lepas';
   belt=0;x=184;y=237;depth=swing=omega=turn=won=score=jx=jy=0;grip=1;held=aim=null;keys={};
   items=Array.from({length:14},(_,k)=>{
    const i=k%8,r=[22,23,23,24,22,20,24,22][i];
    return {i,r,x:115+(k%5)*46+Math.random()*11,y:181+Math.floor(k/5)*59+Math.random()*19,
     z:40+Math.random()*70,dz:0,dx:0,dy:0,a:Math.random()*.9-.45,mass:[1,1.2,1.3,1.1,1,.8,1.35,1.4][i]};
   });
   target=mode===1?items[Math.floor(Math.random()*items.length)]:null;
   next(mode===1?'Bidik sedikit di depan benda bergerak.':'');
  }
  modes.forEach((b,i)=>b.onclick=()=>{if(i+1!==mode&&(!turn||confirm('Mulai mode baru dan reset skor?')))reset(i+1)});
  $('.reset37').onclick=()=>{if(!turn||phase==='end'||confirm('Isi ulang dan reset skor?'))reset(mode)};
  function nearest(){
   let best=null,d=1.5;
   for(const it of items){
    const n=dist(it.x-x,it.y-y)/it.r+Math.min(.35,it.z/100);
    if(n<d){best=it;d=n}
   }return best;
  }
  function release(drop){
   const it=held;
   it.x=x+Math.sin(swing)*60;it.y=y;it.z=y-110-depth;it.dx=vx*.35+omega*9;it.dy=vy*.3;it.dz=0;
   const ok=drop&&dist(it.x-hole.x,it.y-hole.y)<29;
   held=null;
   if(ok){
    combo++;bestCombo=Math.max(bestCombo,combo);
    const bonus=Math.min(3,combo-1)*25;
    const precision=Math.round(50*accuracy),match=target&&target.i===it.i?100:0;
    score+=100+precision+match+bonus;won++;
    $('.clawBreak55').textContent='+'+(100+precision+match+bonus)+' poin · 100 dasar + '+precision+' presisi'+(match?' + 100 target':'')+(bonus?' + '+bonus+' kombo':'');
    missed=turn-won;
    if(mode===1&&target?.i===it.i)target=items[Math.floor(Math.random()*items.length)];
    aim=it;beep(960,.24);set('prize',pieces[it.i][0]+' masuk!'+(bonus?' Kombo ×'+combo+' · +'+bonus+' poin':''));return;
   }
   items.push(it);
   $('.clawBreak55').textContent=drop?'0 poin · benda belum di atas OUT.':'0 poin · jepitan lepas selama dibawa.';
   beep(165,.2);set('return',drop?'Di luar lubang. Posisikan di atas OUT sebelum lepas.':'Terlepas! Kurangi ayunan.');
  }
  function action(){
   if(phase==='end'){reset(mode);return}
   if(phase==='carry'){release(true);return}
   if(phase==='aim'&&mode===2){set('depth','P2 · Atur jauh–dekat dan tekan DROP.');return}
   if(!['aim','depth'].includes(phase))return;
   if(turn-won>missed){combo=0;missed=turn-won}
   turn++;aim=nearest();depthGoal=y-110;beep(420);set('lower','Capit turun…');
  }
  btn.onclick=action;
  function steer(el,fn){
   let id=null;
   el.onpointerdown=e=>{if(id!==null)return;id=e.pointerId;el.setPointerCapture(id);fn(e)};
   el.onpointermove=e=>{if(id===e.pointerId)fn(e)};
   const stop=e=>{if(id===e.pointerId){id=null;jx=jy=0;$('.joy37 i').style.transform='';if(e.type==='pointercancel')goal=null}};
   el.onpointercancel=el.onlostpointercapture=el.onpointerup=stop;
  }
  steer(joy,e=>{
   const b=joy.getBoundingClientRect(),a=e.clientX-b.left-b.width/2,c=e.clientY-b.top-b.height/2,k=Math.max(25,dist(a,c));
   jx=a/k;jy=c/k;goal=null;$('.joy37 i').style.transform='translate('+jx*17+'px,'+jy*17+'px)';
  });
  steer(can,e=>{
   const b=can.getBoundingClientRect(),k=Math.min(b.width/360,b.height/380);
   goal={x:(e.clientX-b.left-b.width/2)/k+180,y:(e.clientY-b.top-b.height/2)/k+190};
  });
  can.onkeydown=e=>{
   if(e.key==='Shift'&&carrying()){e.preventDefault();keys.Shift=1;setSteady(steady);return}
   if(e.key.startsWith('Arrow')||e.code==='Space'){e.preventDefault();goal=null;keys[e.key]=1;if(!e.repeat&&e.code==='Space')action()}
  };
  can.onkeyup=e=>{keys[e.key]=0;if(e.key==='Shift')setSteady(steady)};can.onblur=()=>{keys={};setSteady(steady)};
  function collide(dt){
   for(const a of items){
    a.dz-=750*dt;a.z+=a.dz*dt;
    if(a.z<0){a.z=0;a.dz*=-.24}
    a.x+=a.dx*dt;a.y+=a.dy*dt;a.dx*=Math.exp(-5*dt);a.dy*=Math.exp(-5*dt);
   }
   for(let i=0;i<items.length;i++){
    const a=items[i];
    for(const b of items.slice(i+1)){
     const dx=a.x-b.x,dy=a.y-b.y,d=dist(dx,dy)||1,over=a.r+b.r-d;
     if(over<=0||Math.abs(a.z-b.z)>32)continue;
     const k=over*.48/d;a.x+=dx*k;a.y+=dy*k;b.x-=dx*k;b.y-=dy*k;
    }
    a.x=clamp(a.x,24+a.r,336-a.r);a.y=clamp(a.y,141+a.r,345-a.r);
    if(a.x<103&&a.y>256)a.x=103;
   }
  }
  function physics(dt){
   age+=dt;
   if(mode===1&&['aim','lower'].includes(phase)){
    belt+=dt;
    for(const it of items)it.x+=Math.cos(belt*1.65)*(it.y<230?1:-1)*dt*16;
   }
   collide(dt);
   if(['aim','depth','carry'].includes(phase)){
    const braking=steadyOn(),top=braking?66:phase==='carry'?115:155;
    let u=jx+(keys.ArrowRight||0)-(keys.ArrowLeft||0),v=jy+(keys.ArrowDown||0)-(keys.ArrowUp||0);
    if(goal){u=clamp((goal.x-x)/18,-1,1);v=clamp((goal.y-y)/18,-1,1)}
    if(mode===2&&phase==='aim')v=0;
    if(phase==='depth')u=0;
    const prev=vx;vx+=(u*top-vx)*dt*11;vy+=(v*top-vy)*dt*11;
    x=clamp(x+vx*dt,42,316);y=clamp(y+vy*dt,154,325);
    if(held){
     omega+=(-20*swing-(braking?7:3)*omega)*dt-(vx-prev)/(braking?400:200);
     swing=clamp(swing+omega*dt,-.75,.75);
     grip-=dt*(.034+(braking ? .07 : .11)*Math.abs(swing)+(braking ? .02 : .035)*Math.abs(omega))*held.mass;
     if(grip<=0)release(false);
    }
   }else if(phase==='lower'){
    depth=depthGoal*Math.min(1,age/.61);
    if(age>=.61){
     const d=aim?dist(aim.x-x,aim.y-y):100;
     if(aim&&d<=aim.r*.88){
      accuracy=1-d/aim.r;grip=.23+.77*accuracy;swing=(aim.x-x)/60;omega=0;
      held=aim;items.splice(items.indexOf(held),1);beep(710);set('raise','Terjepit! Angkat perlahan.');
     }else{
      if(aim){aim.dx=(aim.x-x)*3;aim.dy=(aim.y-y)*3;aim.a+=.27}
      $('.clawBreak55').textContent='0 poin · '+(aim?'jepitannya terlalu jauh dari pusat benda.':'tidak ada benda di bawah bidikan.');
      beep(180);set('return',aim?'Terlalu ke tepi. Sejajarkan bidikan ke tengah benda.':'Belum ada target. Gerakkan capit ke atas benda.');
     }
    }
   }else if(phase==='raise'||phase==='return'){
    depth=Math.max(0,depth-300*dt);
    if(!depth&&age>.42){
     if(held)set('carry','Bawa ke lubang kuning di kiri, lalu LEPAS.');
     else next(msg);
    }
   }else if(phase==='prize'&&age>1.2){swing=0;next(msg)}
  }
  function draw(){
   const c=ctx;
   function rect(x,y,w,h,r,col){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()}
   function oval(x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
   function line(x1,y1,x2,y2,w,col){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
   function label(s,x,y,size,col){c.textAlign='center';c.font='900 '+size+'px system-ui';c.fillStyle=col;c.fillText(s,x,y)}
   function grad(y,h,a,b){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
   function piece(it,x,y,r,a){
    c.save();c.translate(x,y);c.rotate(a);
    const im=sprites[it.i];
    if(im.naturalWidth)c.drawImage(im,-r,-r,2*r,2*r);
    else oval(0,0,r,r,pieces[it.i][1]);
    c.restore();
   }
   c.clearRect(0,0,360,380);c.lineCap='round';
   rect(1,4,358,374,24,'#481832');rect(3,3,354,369,22,grad(0,370,'#ff9d87','#a3264d'));
   rect(10,10,340,348,16,'#16182f');
   rect(16,14,328,42,11,grad(14,42,'#77334d','#401f42'));
   label('J U N K Y A R D',180,35,17,'#ffe3a8');label('P U N K S H I T   /   0 7',180,48,8,'#ffb5a8');
   for(let i=0;i<4;i++)for(const t of [28+i*15,332-i*15]){oval(t,34,6,6,'#ff987655');oval(t,34,3,3,'#fff3b7')}
   rect(17,61,326,289,9,grad(61,280,'#1e2046','#684575'));
   for(let i=0;i<20;i++)for(let j=0;j<5;j++)oval(28+16*i,69+15*j,1.3,1.3,'#b1a6fe44');
   rect(20,139,320,207,10,grad(139,207,'#324361','#172339'));
   for(let i=1;i<8;i++)line(20,140+i*26,340,140+i*26,1,'#7edbee28');
   for(let i=1;i<12;i++)line(20+i*27,140,20+i*27,345,1,'#7edbee28');
   for(const a of [16,344]){line(a,70,a,334,6,'#5acfd0');line(a,70,a,334,2,'#c7ffff')}
   const hx=hole.x,hy=hole.y;
   rect(hx-35,hy-34,70,68,17,'#ffcf66');rect(hx-31,hy-30,62,60,14,'#080f21');
   label('OUT',hx,hy+4,13,'#ffd782');
   for(const it of items)oval(it.x+1,it.y+6,it.r*.95,it.r*.7,'#070e2499');
   for(const it of [...items].sort((a,b)=>a.y-b.y)){
    if(mode===1&&target?.i===it.i)oval(it.x,it.y-it.z,it.r+3,it.r+3,'#ffcb5a99');
    piece(it,it.x,it.y-it.z,it.r+2,it.a);
   }
   const dx=held?Math.sin(swing)*60:0;
   const over=held&&dist(x+dx-hx,y-hy)<29;
   const near=nearest(),quality=near?clamp(1-dist(near.x-x,near.y-y)/near.r,0,1):0;
   const ink=held?over?'#ffe285':'#9fe9ff':quality>.12?'#85ffcc':'#fff6df';
   if(phase!=='end'){
    c.save();c.setLineDash([3,5]);line(x,86,x,y,1.3,'#ffffff90');line(22,y,338,y,1.3,'#ffffff77');c.restore();
    c.beginPath();c.arc(x+dx,y,19,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=2;c.stroke();
    line(x+dx-6,y,x+dx+6,y,2,ink);line(x+dx,y-6,x+dx,y+6,2,ink);
   }
   rect(22,62,316,9,4,'#7981a7');rect(22,62,316,3,2,'#cfdeff');
   rect(x-17,59,34,15,5,'#f37a6c');
   const cy=110+depth;
   line(x,72,x,cy-23,6,'#101a34');line(x-1,72,x-1,cy-23,2,'#dae8f9');
   if(held)piece(held,x+dx,cy,held.r+2,held.a+swing);
   for(const side of [-1,1]){
    const ex=x+dx+side*(held?18:30),ey=cy-4;
    const drawArm=(w,col)=>{line(x+side*7,cy-24,ex,ey,w,col);line(ex,ey,ex-side*(held?12:5),cy+13,w,col)};
    drawArm(9,'#132040');drawArm(5,'#dae5fa');oval(ex,ey,4,4,'#ffbd7e');
   }
   rect(x-15,cy-34,30,17,6,grad(cy-34,17,'#ffb5a0','#d24157'));oval(x,cy-26,4,4,'#ffd786');
   c.save();c.globalAlpha=.06;line(53,82,25,215,13,'white');line(69,82,41,215,5,'white');line(327,138,277,335,24,'white');c.restore();
   rect(70,354,220,15,6,'#461c39');label(over?'LEPAS SEKARANG':held?'←  BAWA KE OUT':mode===2?'LATIHAN':mode===1?'MOVING BELT   /   06':'SKILL CRANE   •   01',180,365,9,'#ffdf9b');
   if(phase==='prize'||phase==='end'){
    rect(39,128,282,135,18,'#10172bf5');
    if(phase==='prize'){
     piece(aim,180,174,34,Math.sin(age*6)*.13);
     label(pieces[aim.i][0],180,227,17,'#ffdb91');label('BERHASIL DIAMBIL',180,245,10,'#83ffdc');
    }else{label('SESI SELESAI',180,165,12,'#93f6dd');label(score+' POIN',180,205,28,'#ffda92');label(won+' benda  /  '+turn+' percobaan',180,233,13,'white')}
   }
   $('.meter37 span').textContent=held?(over?'OUT SIAP':steadyOn()?'TERSTABILKAN':'JEPITAN'):(quality>=.6?'PUSAT':quality>.12?'TEPI':'BIDIK');
   if(phase==='carry')btn.textContent=over?'LEPAS ✓':'LEPAS';
   const meter=$('.meter37 i');meter.style.width=Math.round(100*(held?Math.max(0,grip):quality))+'%';meter.style.background=held&&grip<.32?'#ff7477':'#74e6d3';
  }
  reset(1);
  function tick(now){
   if(!p.live()){clearInputs();document.removeEventListener?.('visibilitychange',visibility);if(ac)ac.close();return}
   if(document.hidden){lastTime=now;requestAnimationFrame(tick);return}
   let dt=Math.min(.06,Math.max(0,(now-lastTime)/1000));lastTime=now;
   while(dt>0){const step=Math.min(1/90,dt);physics(step);dt-=step}
   draw();requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 }
 function reaction(){
  const p=A.panel('Reaction Rush',`<style>
   .a35play .react36{display:grid;place-items:center;min-height:160px;height:min(33dvh,250px);font-size:clamp(18px,6vw,25px);touch-action:manipulation;background:#54364c;color:#fff2e0}
   .a35play .react36.green{background:#82f6c6;color:#142936}
   .react57-head{display:flex;gap:6px;justify-content:space-between;align-items:center;color:#c9deef;font:600 12px system-ui}
   .react57-head progress{max-width:44%;accent-color:#ffdb94}
   .react57-scores{margin:0;padding-left:1.4em;color:#dce6f4;font:600 12px/1.5 system-ui}
   .react57-scores li{margin:3px 0}
  </style><div class="react57-head"><span>5 percobaan · Skor sesi</span><progress max="5" value="0" aria-label="Percobaan selesai"></progress></div>
  <p role="status">Tunggu tulisan KETUK. Ketuk terlalu awal membuat satu percobaan gagal, bukan mengulang dari nol.</p>
  <button type="button" class="react36">TUNGGU</button><ol class="react57-scores" aria-label="Rincian percobaan"></ol><small>Hijau + tulisan KETUK · tanpa PSC · hasil dipengaruhi perangkat.</small>`);
  const btn=p.querySelector('.react36'),meter=p.querySelector('progress'),summary=p.querySelector('.react57-head span'),list=p.querySelector('.react57-scores');
  let phase='wait',start=0,generation=0,timer,results=[],finished=false,observer;
  function clear(){if(timer!==undefined)clearTimeout(timer);timer=undefined}
  const median=values=>{
   const sorted=[...values].sort((a,b)=>a-b),n=sorted.length,k=Math.floor(n/2);
   return n%2?sorted[k]:Math.round((sorted[k-1]+sorted[k])/2);
  };
  function round(){
   const g=++generation;phase='wait';start=0;clear();
   btn.classList.remove('green');btn.textContent='TUNGGU';
   p.wait(()=>{
    if(g!==generation||!p.live()||phase!=='wait')return;
    if(document.hidden){phase='pause';btn.textContent='Mulai lagi ronde ini';return}
    phase='ready';start=performance.now();
    btn.classList.add('green');btn.textContent='KETUK';
    timer=setTimeout(()=>{if(g===generation&&p.live()&&phase==='ready')finish(null,'Lewat 2,5 detik')},2500);
   },850+Math.random()*2400);
  }
  function finish(ms,why){
   if(finished||phase==='pause'||!p.live())return;
   clear();generation++;
   results.push({ms,why});
   const valid=results.filter(r=>r.ms!=null).map(r=>r.ms);
   meter.value=results.length;
   summary.textContent=results.length+'/5 · '+valid.length+' ketukan sah';
   const li=document.createElement('li');li.textContent=ms==null?why:ms+' ms';list.append(li);
   if(results.length===5){
    finished=true;phase='end';btn.disabled=true;
    teardown();
    p.shareable=valid.length>0;
    const average=valid.length?Math.round(valid.reduce((a,b)=>a+b,0)/valid.length):null;
    A.end(p,valid.length?'Rata-rata '+average+' ms · Median '+median(valid)+' ms · Terbaik '+Math.min(...valid)+' ms · '+valid.length+'/5 sah':'Belum ada waktu yang sah · 0/5',reaction);
    const recap=document.createElement('details'),label=document.createElement('summary');
    label.textContent='Rincian lima percobaan';recap.append(label,list);p.querySelector('.a35end')?.append(recap);
    return;
   }
   p.note((ms==null?why:ms+' ms')+' · '+results.length+'/5. Tunggu tanda ronde berikutnya.');
   round();
  }
  function teardown(){clear();observer?.disconnect();document.removeEventListener?.('visibilitychange',visibility)}
  function visibility(){
   if(!p.live()){teardown();return}
   if(document.hidden&&!finished){clear();generation++;phase='pause';btn.classList.remove('green');btn.textContent='Mulai lagi ronde ini';p.note('Ronde dijeda. Tidak dihitung sebagai gagal.')}
  }
  document.addEventListener('visibilitychange',visibility);
  if(typeof MutationObserver!=='undefined'&&document.body){
   observer=new MutationObserver(()=>{if(!p.live())teardown()});
   observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  }
  btn.onclick=()=>{
   if(finished||!p.live()||document.hidden)return;
   if(phase==='pause'){round();return}
   if(phase==='ready'){
    const elapsed=Math.round(performance.now()-start);
    if(elapsed>2500)finish(null,'Lewat 2,5 detik');
    else finish(Math.max(0,elapsed));
   }else if(phase==='wait')finish(null,'Terlalu awal');
  };
  round();
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-vcap]'))yard();
  if(e.target.closest('[data-reaction]'))reaction();
 });
})();
