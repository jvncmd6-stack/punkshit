(function(){
  window.PunkGuideDirectory=function(ctx){
    const {
      C,S,esc,arrow,get,guides,
      show,button,raka
    }=ctx;

  function card(g){
    const completed=g.topics.every((_,i)=>
      get('read_'+g.id+'_'+i)==='1'
    );

    return `<button type="button"
      class="gx-guide"
      data-gx="guide" data-value="${esc(g.id)}">

      ${C.ico(g.app)}

      <span>
        <strong>${esc(g.title)}</strong>
        <small>${esc(g.description)}</small>
        ${completed?'<em>Panduan dibaca</em>':''}
      </span>

      ${arrow}
    </button>`;
  }

  function directory(app=''){
    const items=guides();
    const relevant=items.filter(g=>g.app===app);

    const ordered=app
      ?[...relevant,...items.filter(g=>g.app!==app)]
      :items;

    show(`
      <small class="gx-kicker">YOUR COMPANION</small>
      <h1>Butuh bantuan?</h1>

      ${raka('Mau ngapain, cuy? Pilih aja. Gua tunjukin caranya.')}

      <input type="search" data-gx-search
        maxlength="80" placeholder="Cari panduan..."
        aria-label="Cari panduan">

      ${app&&relevant.length
        ?'<h3>Untuk halaman ini</h3>'
        :'<h3>Explore features</h3>'}

      <div data-gx-list>${ordered.map(card).join('')}</div>

      <div class="gx-footer">
        ${button('Getting Started','getting-started')}
        ${button('Ulangi pengenalan OS','welcome')}
      </div>
    `);
  }

  function gettingStarted(){
    const tasks=[
      ['identity','Lengkapi bio profil',
        Boolean(String(S.user?.bio||'').trim())],
      ['attendance','Absen pertama',
        Number(S.user?.streak)>0||Boolean(S.user?.absenToday)],
      ['friends','Kenali direktori warga',null],
      ['character','Kenali Personal Studio',null],
      ['collection','Pelajari cara mengirim gift',null]
    ];

    const complete=tasks.filter(x=>x[2]===true).length;

    show(`
      <small class="gx-kicker">GETTING STARTED</small>
      <h1>Make yourself at home.</h1>
      <p>Mulai dari hal sederhana, nggak perlu buru-buru.</p>

      <div class="gx-tip">
        <strong>${complete} dari 2 aktivitas terverifikasi</strong>
        <p>Aktivitas lain tersedia sebagai panduan eksplorasi.</p>
      </div>

      ${tasks.map(([id,label,done])=>{
        const g=guides().find(x=>x.id===id);
        if(!g)return '';

        return `<button type="button"
          class="gx-guide" data-gx="guide"
          data-value="${id}">
          <span class="gx-task-state ${
            done===true?'done':''}">
            ${done===true?'✓':'○'}
          </span>
          <span>
            <strong>${esc(label)}</strong>
            <small>${done===true?'Selesai':
              done===null?'Panduan eksplorasi':'Belum selesai'}</small>
          </span>
          ${arrow}
        </button>`;
      }).join('')}

      ${button('Semua panduan','directory')}
    `);
  }


    return {card,directory,gettingStarted};
  };
})();
