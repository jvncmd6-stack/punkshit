(function(){
  const C=window.PunkCore;
  const P=window.PunkPersonalization;
  const API=window.PunkAPI;
  const base='/api/community/competition';

  if(!C || !P || !API)return;

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  let root=null;
  let busy=false;
  let catalog=null;
  let current=null;

  function message(v){
    const el=root?.querySelector('[data-fest-status]');
    if(el)el.textContent=v;
  }

  function draw(title,content){
    if(!root)return;

    root.innerHTML=`
      <style>
        .fest-content{
          max-width:620px;margin:auto;padding:16px 14px 90px;
        }
        .fest-card{
          background:#282e39;padding:16px;
          margin:12px 0;border-radius:16px;
        }
        .fest-card h3{margin:8px 0}
        .fest-content button{
          background:#394151;color:#fff;border:0;
          border-radius:10px;padding:10px 14px;
          margin:4px 3px;cursor:pointer;
        }
        .fest-content button:disabled{opacity:.4}
        .fest-avatar{
          height:180px;background:#1d222d;
          border-radius:12px;margin:10px 0;
          display:flex;justify-content:center;
        }
        .fest-avatar svg{max-width:135px;height:100%}
        .fest-muted{font-size:12px;color:#b1bac9}
        .fest-winner{color:#f5d17a}
      </style>

      <div class="fest-content">
        <small style="color:#bdd96a">
          PUNKSHIT COMMUNITY FESTIVAL
        </small>

        <h2>${esc(title)}</h2>

        ${current!==null
          ?'<button data-fest-back>Kembali</button>'
          :''}
        <button data-fest-close>Close</button>

        <p class="fest-muted" data-fest-status></p>

        ${content}
      </div>`;
  }

  async function explore(){
    current=null;

    const data=await API.get(base);

    draw('Festival',data.events.map(e=>`
      <article class="fest-card">
        <small>${esc(e.category.toUpperCase())}</small>
        <h3>${esc(e.title)}</h3>

        <p class="fest-muted">${esc(e.description)}</p>

        <p>${esc(e.phase.toUpperCase())}</p>

        ${e.category==='bazaar'
          ?'<small>Daftar melalui Event Center.</small>'
          :`<button data-fest-open="${e.id}">
            Explore Contest
          </button>`}
      </article>
    `).join('')||'<p>Belum ada festival.</p>');
  }

  async function detail(id){
    const d=await API.get(base+'/'+id);

    current=d.id;

    if(!catalog){
      catalog=await API.get(
        '/api/personalization/catalog'
      );
    }

    const entries=d.entries.map(e=>{
      const a=e.snapshot.avatar;

      const art=d.category==='room'
        ?P.roomScene(
          e.snapshot.room,catalog,a,'',false
        )
        :`<div class="fest-avatar">
          ${P.renderAvatar(a)}
        </div>`;

      return `<article class="fest-card">

        ${d.winners.includes(e.id)
          ?'<strong class="fest-winner">CREATOR SPOTLIGHT</strong>'
          :''}

        <h3>${esc(e.title)}</h3>
        <small>${esc(e.name)}</small>

        ${art}

        ${typeof e.votes==='number'
          ?`<p>${e.votes} votes</p>`:''}

        ${d.phase==='live'&&!e.own&&!d.voted
          ?`<button data-fest-vote="${e.id}">
            Vote
          </button>`:''}

        ${d.phase==='upcoming'&&e.own
          ?'<button data-fest-withdraw>Withdraw</button>'
          :''}
      </article>`;
    }).join('');

    draw(d.title,`
      <p class="fest-muted">
        ${esc(d.phase.toUpperCase())}
        · ${d.entryCount} submissions
      </p>

      ${d.phase==='upcoming'
        ?d.enrolled
          ?'<button data-fest-submit>Submit Saved Design</button>'
          :'<p>Daftar kompetisi melalui Event Center.</p>'
        :''}

      ${d.voted?'<p>✓ Hak suara sudah digunakan.</p>':''}

      ${entries||'<p>Belum ada desain untuk ditampilkan.</p>'}
    `);
  }

  async function open(){
    if(root)return;

    root=document.createElement('div');

    root.style.cssText=`
      position:fixed;inset:0;z-index:100005;
      overflow:auto;background:#171b23;color:#f5f5f5`;


    root.classList.add('ps-p-shell','fest-dialog');
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Festival');

    document.body.appendChild(root);

    draw('Festival','Loading...');

    root.onclick=async e=>{
      const t=e.target.closest('button');

      if(!t || busy)return;

      if(t.hasAttribute('data-fest-close')){
        root.remove();
        root=null;
        catalog=null;
        current=null;
        return;
      }

      busy=true;

      try{
        if(t.hasAttribute('data-fest-back')){
          await explore();

        }else if(t.dataset.festOpen){
          await detail(Number(t.dataset.festOpen));

        }else if(t.hasAttribute('data-fest-submit')){
          const title=prompt('Judul desain');

          if(!title?.trim())return;

          if(!confirm(
            'Desain tersimpan akan ditampilkan untuk kompetisi. Lanjut?'
          ))return;

          await API.post(base+'/submit',{
            eventId:current,title:title.trim()
          });

          await detail(current);

        }else if(t.hasAttribute('data-fest-withdraw')){
          if(!confirm('Tarik submission ini?'))return;

          await API.post(base+'/withdraw',{
            eventId:current
          });

          await detail(current);

        }else if(t.dataset.festVote){
          if(!confirm('Suara tidak bisa diubah. Lanjut?')){
            return;
          }

          await API.post(base+'/vote',{
            eventId:current,
            entryId:Number(t.dataset.festVote)
          });

          await detail(current);
        }

      }catch(err){
        message(err.message||'Request gagal.');

      }finally{
        busy=false;
      }
    };

    try{
      await explore();
    }catch(err){
      message(err.message);
    }
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-festival]')){
      open();
    }
  });

  const old=C.Views.markas;

  C.Views.markas=function(){
    return `<div class="grp"
      style="padding:16px;margin-bottom:12px">

      <small>COMMUNITY FESTIVAL</small>
      <h3>Fashion, Rooms & Creators</h3>

      <button class="btn b2" data-open-festival>
        Explore Festival
      </button>
    </div>`+old.apply(this,arguments);
  };
})();
