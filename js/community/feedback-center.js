(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;

  if(!C?.Views || !API)return;

  const base='/api/feedback';

  const esc=v=>String(v??'').replace(
    /[&<>"']/g,c=>({
      '&':'&amp;','<':'&lt;','>':'&gt;',
      '"':'&quot;',"'":'&#39;'
    })[c]
  );

  let root=null,busy=false,mode='mine';

  const labels={
    open:'Submitted',
    review:'Under review',
    planned:'Planned',
    resolved:'Resolved',
    closed:'Closed'
  };

  function options(values,selected){
    return values.map(v=>`
      <option value="${esc(v)}"
        ${v===selected?'selected':''}>
        ${esc(labels[v]||v)}
      </option>
    `).join('');
  }

  function report(r,manage=false){
    return `<article class="fb-card">
      <div class="fb-meta">
        <span>#${Number(r.id)} · ${esc(r.category)}</span>
        <span>${esc(labels[r.status]||r.status)}</span>
      </div>

      <h3>${esc(r.title)}</h3>
      ${manage?`<small>${esc(r.name||'Member')}</small>`:''}
      <p>${esc(r.description)}</p>

      ${manage?`
        <form data-fb-manage="${Number(r.id)}"
          data-revision="${Number(r.updated_at)}">

          <label>Status</label>
          <select name="status">
            ${options(Object.keys(labels),r.status)}
          </select>

          <label>Priority</label>
          <select name="priority">
            ${options(['low','normal','high'],r.priority)}
          </select>

          <label>Tanggapan pengurus</label>
          <textarea name="response"
            maxlength="1500">${esc(r.response)}</textarea>

          <button type="submit" class="fb-primary">
            Save update
          </button>
        </form>
      `:r.response?`
        <div class="fb-response">
          <small>Tanggapan pengurus</small>
          <p>${esc(r.response)}</p>
        </div>`:''}
    </article>`;
  }

  function shell(content,canManage=false){
    root.innerHTML=`
      <main class="fb-main">
        <header class="fb-header">
          <div>
            <small>PUNKSHIT.OS</small>
            <h2>Feedback Center</h2>
          </div>
          <button data-fb-close>Close</button>
        </header>

        <nav class="fb-tabs">
          <button data-fb-tab="mine">My reports</button>
          <button data-fb-tab="new">New report</button>
          ${canManage?`
            <button data-fb-tab="manage">Manage</button>
            <button data-fb-tab="diagnostics">System</button>
          `:''}
        </nav>

        <div data-fb-status role="status"></div>
        ${content}
      </main>`;
  }

  function status(text){
    const el=root?.querySelector('[data-fb-status]');
    if(el)el.textContent=text;
  }

  async function load(){
    const mine=await API.get(base);

    if(mode==='new'){
      shell(`
        <form class="fb-card" data-fb-submit>
          <h3>Tell us what happened.</h3>

          <label>Category</label>
          <select name="category">
            <option value="bug">Bug report</option>
            <option value="feature">Feature request</option>
            <option value="design">UI/UX feedback</option>
            <option value="other">Other</option>
          </select>

          <label>Title</label>
          <input name="title" required
            minlength="4" maxlength="80">

          <label>Details</label>
          <textarea name="description"
            required minlength="10" maxlength="2000"
            placeholder="Jelaskan fitur dan masalah yang lu temukan."></textarea>

          <small>Jangan sertakan password, token atau data pribadi.</small>

          <button class="fb-primary" type="submit">
            Send feedback
          </button>
        </form>`,mine.canManage);

    }else if(mode==='manage' && mine.canManage){
      const d=await API.get(base+'/manage');

      shell(
        d.reports.map(r=>report(r,true)).join('')
        || '<p>Belum ada laporan.</p>',
        true
      );

    }else if(mode==='diagnostics' && mine.canManage){
      const d=await API.get(base+'/diagnostics');

      const metrics=[
        ['Process memory',d.memoryMb+' MB'],
        ['Uptime',Math.floor(d.uptimeSeconds/60)+' min'],
        ['Members',d.members],
        ['Database tables',d.tables],
        ['Open reports',d.openReports],
        ['Negative balances',d.negativeBalances]
      ];

      shell(`
        <div class="fb-metrics">
          ${metrics.map(([k,v])=>`
            <div class="fb-card">
              <small>${esc(k)}</small>
              <h3>${esc(v)}</h3>
            </div>
          `).join('')}
        </div>
        <button data-fb-tab="diagnostics">Refresh</button>
      `,true);

    }else{
      mode='mine';

      shell(
        mine.reports.map(r=>report(r)).join('')
        || `<div class="fb-card">
          <h3>All clear.</h3>
          <p>Belum ada laporan yang lu kirim.</p>
          <button class="fb-primary" data-fb-tab="new">
            Create report
          </button>
        </div>`,
        mine.canManage
      );
    }

    root.querySelector(
      '[data-fb-tab="'+mode+'"]'
    )?.setAttribute('aria-current','page');
  }

  async function run(fn){
    if(busy)return;
    busy=true;

    try{
      await fn();
    }catch(e){
      status(e.message||'Terjadi kesalahan.');
    }finally{
      busy=false;
    }
  }

  function open(){
    if(root)return;

    mode='mine';

    root=document.createElement('div');
    root.className='fb-overlay';

    document.body.appendChild(root);

    shell('<p>Loading...</p>');

    root.onclick=e=>{
      const close=e.target.closest('[data-fb-close]');

      if(close && !busy){
        root.remove();
        root=null;
        return;
      }

      const tab=e.target.closest('[data-fb-tab]');

      if(tab && !busy){
        mode=tab.dataset.fbTab;
        run(load);
      }
    };

    root.onsubmit=e=>{
      e.preventDefault();

      const form=e.target;
      const data=Object.fromEntries(new FormData(form));

      run(async()=>{
        if(form.hasAttribute('data-fb-submit')){
          await API.post(base+'/submit',data);
          mode='mine';

        }else if(form.dataset.fbManage){
          await API.post(base+'/manage',{
            ...data,
            id:Number(form.dataset.fbManage),
            updatedAt:Number(form.dataset.revision)
          });
        }else{return;}

        await load();
        status('Berhasil disimpan.');
      });
    };

    run(load);
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-feedback]')){
      open();
    }
  });

  for(const view of ['markas','dalang']){
    const old=C.Views[view];

    if(typeof old!=='function')continue;

    C.Views[view]=function(){
      return old.apply(this,arguments)+`
        <div class="grp" style="padding:16px;margin:12px 0">
          <h3>${view==='dalang'
            ?'Feedback & Diagnostics':'Help & Feedback'}</h3>

          <p style="font-size:12px;opacity:.7">
            Laporan, saran dan bantuan PUNKSHIT.OS.
          </p>

          <button class="btn b2" data-open-feedback>
            Open Feedback Center
          </button>
        </div>`;
    };
  }
})();
