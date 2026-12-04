(function(){
  const C=window.PunkCore;
  const D=window.PunkGuideData;

  if(!C||!D)return;

  const S=C.S;
  const esc=C.esc;
  const phone=document.getElementById('ph');
  const home=document.getElementById('home');

  if(!phone||!home)return;

  let panel=null;
  let welcomeIndex=0;
  let previousFocus=null;
  let currentGuide='';
  let currentTopic=0;
  let step=0;
  let checkedAccount='';

  const arrow=`<svg width="17" height="17"
    viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round">
    <path d="m9 18 6-6-6-6"/>
  </svg>`;

  function get(key){
    if(!S.user?.id)return '';

    try{
      return localStorage.getItem(
        'punk_guide_'+D.version+'_'+S.user.id+'_'+key
      )||'';
    }catch(_){return '';}
  }

  function set(key,value){
    if(!S.user?.id)return;

    try{
      localStorage.setItem(
        'punk_guide_'+D.version+'_'+S.user.id+'_'+key,
        String(value)
      );
    }catch(_){}
  }

  function supported(g){
    return typeof C.Views[g.app]==='function'
      || Boolean(window.PUNK_CONFIG?.ICONS?.[g.app]);
  }

  function guides(){
    return D.guides.filter(supported);
  }

  function mount(){
    if(panel)return;

    previousFocus=document.activeElement;

    panel=document.createElement('section');
    panel.className='gx-panel';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label','Punkshit Help Center');

    phone.appendChild(panel);
    panel.scrollTop=0;
  }

  function show(content){
    mount();

    panel.innerHTML=`
      <header class="gx-nav">
        <span>PUNKSHIT.OS / GUIDE</span>
        <button type="button" data-gx="close"
          aria-label="Tutup panduan">×</button>
      </header>
      <div class="gx-content">${content}</div>`;

    panel.scrollTop=0;
    panel.querySelector('[data-gx="close"]')?.focus();
  }

  function close(){
    if(!panel)return;

    panel.remove();
    panel=null;

    if(previousFocus?.isConnected){
      previousFocus.focus();
    }
  }

  function button(label,action,value='',primary=false){
    return `<button type="button"
      class="gx-button ${primary?'primary':''}"
      data-gx="${action}" data-value="${esc(value)}">
      ${esc(label)}
    </button>`;
  }

  function raka(text){
    return `<div class="gx-raka">
      <div class="gx-raka-mark" aria-hidden="true">R</div>
      <div>
        <small>MAS RAKA</small>
        <p>${esc(text)}</p>
      </div>
    </div>`;
  }

  function welcome(){
    const w=D.welcome[welcomeIndex];

    show(`
      <div class="gx-welcome">
        <div class="gx-welcome-art">
          ${C.ico(w.icon)}
        </div>
        <small class="gx-kicker">${esc(w.subtitle)}</small>
        <h1>${esc(w.title)}</h1>
        <p>${esc(w.text)}</p>

        <div class="gx-dots">
          ${D.welcome.map((_,i)=>`
            <i class="${i===welcomeIndex?'active':''}"></i>
          `).join('')}
        </div>

        ${button(
          welcomeIndex===D.welcome.length-1
            ?'Mulai menjelajah':'Lanjut',
          'welcome-next','',true
        )}

        ${button('Lewati','welcome-skip')}
      </div>
    `);
  }

  function guide(id){
    const g=guides().find(x=>x.id===id);

    if(!g)return directory();

    currentGuide=id;

    show(`
      ${button('Kembali ke panduan','directory')}

      <div class="gx-guide-heading">
        ${C.ico(g.app)}
        <h1>${esc(g.title)}</h1>
        <p>${esc(g.description)}</p>
      </div>

      ${raka('Pilih yang mau lu pelajari. Nggak perlu baca semuanya sekaligus.')}

      <div class="gx-topics">
        ${g.topics.map((t,i)=>`
          <button type="button" class="gx-topic"
            data-gx="topic" data-value="${i}">

            <span>
              <strong>${esc(t.title)}</strong>
              <small>${t.steps.length} langkah
                ${get('read_'+g.id+'_'+i)==='1'
                  ?' · Sudah dibaca':''}
              </small>
            </span>

            ${arrow}
          </button>
        `).join('')}
      </div>

      ${button('Buka aplikasi','launch',g.app,true)}
    `);
  }

  function topic(index,resume=true){
    const g=guides().find(x=>x.id===currentGuide);
    if(!g)return directory();

    const t=g.topics[index];
    if(!t)return guide(g.id);

    currentTopic=index;

    if(resume){
      step=Math.max(0,Math.min(
        t.steps.length-1,
        Number(get('step_'+g.id+'_'+index))||0
      ));
    }

    const last=step===t.steps.length-1;

    show(`
      ${button('Kembali','guide',g.id)}

      <small class="gx-kicker">${esc(g.title)}</small>
      <h1>${esc(t.title)}</h1>

      <div class="gx-progress-label">
        <span>Langkah ${step+1} dari ${t.steps.length}</span>
        <span>${Math.round((step+1)/t.steps.length*100)}%</span>
      </div>

      <div class="gx-progress">
        <i style="width:${(step+1)/t.steps.length*100}%"></i>
      </div>

      <div class="gx-step">
        <span>0${step+1}</span>
        <p>${esc(t.steps[step])}</p>
      </div>

      ${t.tip?`
        <div class="gx-tip">
          <strong>Perlu lu tahu</strong>
          <p>${esc(t.tip)}</p>
        </div>`:''}

      <div class="gx-footer">
        ${button(last?'Selesai membaca':'Langkah berikutnya',
          last?'finish':'next','',true)}

        ${step>0?button('Langkah sebelumnya','prev'):''}

        ${button('Buka aplikasi dan coba','launch',g.app)}
      </div>
    `);

    set('step_'+g.id+'_'+index,step);
  }

  function launch(id){
    if(!S.user){
      C.notify('Mas Raka','Panduan','Buat PunkID dulu, cuy.');
      return;
    }

    const valid=guides().some(g=>g.app===id);
    if(!valid)return;

    close();
    C.shut();
    C.openApp(id);
  }

  const {
    card,directory,gettingStarted
  }=window.PunkGuideDirectory({
    C,S,esc,arrow,get,guides,
    show,button,raka
  });

  phone.addEventListener('click',e=>{
    const b=e.target.closest('[data-gx]');
    if(!b)return;

    const action=b.dataset.gx;
    const value=b.dataset.value;

    switch(action){
      case 'close':
        close();
        break;

      case 'directory':
        directory();
        break;

      case 'context':
        directory(S.curApp||'');
        break;

      case 'guide':
        guide(value);
        break;

      case 'topic':
        topic(Number(value));
        break;

      case 'next':
        step++;
        topic(currentTopic,false);
        break;

      case 'prev':
        step--;
        topic(currentTopic,false);
        break;

      case 'finish':
        set('read_'+currentGuide+'_'+currentTopic,'1');
        set('step_'+currentGuide+'_'+currentTopic,'0');
        guide(currentGuide);
        break;

      case 'launch':
        launch(value);
        break;

      case 'getting-started':
        gettingStarted();
        break;

      case 'welcome':
        welcomeIndex=0;
        welcome();
        break;

      case 'welcome-next':
        if(welcomeIndex<D.welcome.length-1){
          welcomeIndex++;
          welcome();
        }else{
          set('welcome','1');
          gettingStarted();
        }
        break;

      case 'welcome-skip':
        set('welcome','1');
        close();
        break;
    }
  });

  phone.addEventListener('input',e=>{
    if(!e.target.matches('[data-gx-search]'))return;

    const q=e.target.value.toLowerCase().trim();
    const list=panel?.querySelector('[data-gx-list]');

    if(list){
      list.innerHTML=guides().filter(g=>
        [g.title,g.description,...g.topics.map(t=>t.title)]
          .join(' ').toLowerCase().includes(q)
      ).map(card).join('')||
      '<p>Panduan tidak ditemukan.</p>';
    }
  });

  document.addEventListener('keydown',e=>{
    if(!panel)return;

    if(e.key==='Escape'){
      e.preventDefault();
      close();
    }

    if(e.key==='Tab'){
      const items=[...panel.querySelectorAll(
        'button:not([disabled]),input,textarea,select,[tabindex="0"]'
      )];

      if(!items.length)return;

      const first=items[0];
      const last=items[items.length-1];

      if(e.shiftKey&&document.activeElement===first){
        e.preventDefault();
        last.focus();
      }else if(!e.shiftKey&&document.activeElement===last){
        e.preventDefault();
        first.focus();
      }
    }
  });

  const homeButton=document.createElement('button');
  homeButton.type='button';
  homeButton.className='gx-home-entry';
  homeButton.dataset.gx='directory';
  homeButton.innerHTML=
    '<span>Guide & Help</span><small>Kenali semua fitur</small>';

  const launcher=document.getElementById('launcher');
  launcher?.after(homeButton);

  function contextualButton(){
    const nav=document.getElementById('nav-extra');

    if(!nav||!S.curApp||!S.user)return;
    if(nav.querySelector('[data-gx="context"]'))return;

    const b=document.createElement('button');

    b.type='button';
    b.className='gx-context';
    b.dataset.gx='context';
    b.setAttribute('aria-label','Panduan halaman ini');
    b.textContent='?';

    nav.appendChild(b);
  }

  const nav=document.getElementById('nav-extra');

  if(nav){
    new MutationObserver(contextualButton)
      .observe(nav,{childList:true});
  }

  document.addEventListener('click',()=>{
    requestAnimationFrame(contextualButton);
  });

  function checkWelcome(){
    const u=S.user;
    if(!u?.id)return;

    const id=String(u.id);

    if(checkedAccount===id)return;
    checkedAccount=id;

    const veteran=Number(u.streak)>0||
      Number(u.cred)>0||
      Boolean(String(u.bio||'').trim())||
      Boolean(u.tourCompleted||u.tour_completed);

    if(!veteran&&!get('welcome')&&!S.curApp&&!panel){
      welcomeIndex=0;
      welcome();
    }
  }

  const wallet=document.getElementById('wp');

  if(wallet){
    new MutationObserver(checkWelcome)
      .observe(wallet,{childList:true,subtree:true});
  }

  window.PunkGuided={
    open:directory,
    gettingStarted,
    close
  };

  // Compatibility with existing Discovery Center.
  window.PunkTour={
    start:app=>directory(app==='punkid'?'gue':app),
    resetMyTour:()=>{
      set('welcome','');
      welcomeIndex=0;
      welcome();
    }
  };

  contextualButton();
  checkWelcome();
})();
