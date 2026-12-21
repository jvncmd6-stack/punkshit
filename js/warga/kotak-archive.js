(function(){
  'use strict';

  var C=window.PunkCore;
  var API=window.PunkAPI;
  var S=C.S;

  var state={
    tab:'timeline',
    category:'ALL',
    query:'',
    items:[],
    posts:[],
    replies:[],
    pending:[],
    loaded:false,
    busy:false,
    error:'',
    identity:''
  };

  function esc(v){
    return C.esc(String(v==null?'':v));
  }

  function staff(){
    return ['owner','admin'].includes(S.user?.role);
  }

  function date(v){
    var d=new Date(Number(v));

    return Number.isFinite(d.getTime())
      ?d.toLocaleString('id-ID',{
        timeZone:'Asia/Jakarta',
        day:'numeric',
        month:'short',
        hour:'2-digit',
        minute:'2-digit'
      }):'';
  }

  function notice(text){
    return '<p class="note46" role="status">'+
      esc(text)+'</p>';
  }

  function btn(label,act,id,extra){
    return '<button class="pill" data-act="'+
      esc(act)+'" data-mid="'+esc(id||'')+'" '+
      (extra||'')+'>'+esc(label)+'</button>';
  }

  function redraw(){
    var root=document.getElementById('mf-archive-box');

    if(!root)return;
    root.innerHTML=renderContent();
    document.querySelectorAll('.mf45 [data-act="mf-tab"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mid===state.tab)));
  }

  let notice63;
  async function refresh(){
    if(state.busy) return;

    state.busy=true;
    state.error='';

    var identity=state.identity;
    var tab=state.tab;

    try{
      if(tab==='timeline'){
        var r=await API.get('/api/menfess/archive');

        if(identity!==state.identity) return;

        state.items=r.items||[];

      }else if(tab==='mine'){
        var r=await API.get('/api/menfess/my');

        if(identity!==state.identity) return;

        state.posts=r.posts||[];
        state.replies=r.replies||[];

      }else if(tab==='moderation' && staff()){
        var r=await API.get('/api/admin/menfess/replies');

        if(identity!==state.identity) return;

        state.pending=r.pending||[];
      }

      state.loaded=tab===state.tab;

    }catch(err){
      if(identity===state.identity)state.error=err.message;

    }finally{
      state.busy=false;
      if(tab!==state.tab||identity!==state.identity) refresh();
      redraw();
      if(tab==='mine'&&state.tab===tab&&!state.error&&notice63?.owner===identity&&identity===String(S.user?.id||'')&&S.curApp==='menfess'&&state.posts.some(item=>String(item.id)===notice63.id)){
        const match=notice63;notice63=undefined;match.opened?.();
      }
    }
  }

  function replyCard(r){
    return '<div style="padding:10px 12px;'+
      'background:rgba(127,127,127,.08);'+
      'border-radius:10px;margin-top:7px">'+
      '<small>Anonim · '+esc(date(r.created_at))+'</small>'+
      '<div style="line-height:1.6;margin-top:4px">'+
      esc(r.reply_text)+'</div></div>';
  }

  function timeline(){
    var categories=['ALL'];

    state.items.forEach(function(m){
      if(!categories.includes(m.category)){
        categories.push(m.category);
      }
    });

    if(!categories.includes(state.category))state.category='ALL';
    var list=state.items.filter(function(m){
      var categoryOk=state.category==='ALL' ||
        m.category===state.category;

      var q=state.query.toLowerCase();

      var textOk=(m.text||'').toLowerCase().includes(q);

      return categoryOk && textOk;
    });

    if(!state.items.length && !state.query){
      return '<div class="empty46 post46"><i aria-hidden="true"></i><b>Belum ada pesan minggu ini</b><p>Titip apresiasi atau cerita singkat. Pesan tampil setelah ditinjau pengurus.</p><button data-write46>Tulis pesan pertama ↗</button></div>';
    }
    const filters=categories.length>2?'<div class="cats46">'+categories.map(cat=>
      btn(cat==='ALL'?'Semua':cat,'mf-filter',cat,'aria-pressed="'+(cat===state.category)+'"')).join('')+'</div>':'';
    return '<input type="search" id="mf-search" aria-label="Cari Menfess" placeholder="Cari isi pesan" value="'+esc(state.query)+'" maxlength="80">'+filters+
      (list.length?list.map(postCard).join(''):notice('Pesan tidak ditemukan. Coba kata lain.')+'<button data-clear46>Hapus filter</button>');
  }

  function postCard(m){
    var replies=m.replies||[];

    return '<div class="grp" style="padding:16px;margin-bottom:12px">'+
      '<div style="display:flex;justify-content:space-between;gap:8px">'+
      '<b style="font-size:12px;color:var(--yel)">'+
      esc(m.category)+'</b>'+
      '<small>'+esc(date(m.createdAt))+'</small></div>'+
      '<small style="display:block;margin-top:10px">Anonim</small>'+
      '<p style="font-size:15px;line-height:1.65;'+
      'white-space:pre-wrap;overflow-wrap:anywhere">'+
      esc(m.text)+'</p>'+
      '<div style="display:flex;gap:8px;align-items:center">'+
      '<small>'+replies.length+' balasan</small>'+
      (staff()?btn('Hapus','mf-del',m.id):'')+
      '</div>'+
      '<div>'+replies.map(replyCard).join('')+'</div>'+
      '<details class="reply46"><summary>Balas pesan</summary><textarea id="mf-rep-inp-'+esc(m.id)+'" maxlength="160" '+
      'placeholder="Tulis balasan anonim..." '+
      'style="margin-top:12px;min-height:65px"></textarea>'+
      btn('Kirim Balasan','mf-rep-send',m.id)+
      '<small style="display:block;margin-top:8px">'+
      'Balasan tayang setelah disetujui pengurus.</small></details>'+
      '</div>';
  }

  function statusLabel(status){
    return {
      pending:'Menunggu moderasi',
      approved:'Disetujui',
      rejected:'Ditolak'
    }[status]||status;
  }

  function delivery55(m){
    if(m.status!=='approved')return '';
    return ({
      sent:'Telegram · terkonfirmasi ke semua tujuan yang dikonfigurasi.',
      partial:'Telegram · terkirim ke sebagian tujuan.',
      failed:'Telegram · pengiriman gagal.',
      unavailable:'Telegram · tujuan belum tersedia.',
      sending:'Telegram · sedang diproses.'
    })[m.delivery]||'Telegram · tidak ada konfirmasi pengiriman.';
  }

  function submissionCard(m,type,isPost=false){
    var color={
      pending:'#e8b849',
      approved:'#65d69a',
      rejected:'#f87171'
    }[m.status]||'var(--mut)';

    return '<div class="grp" style="padding:14px;margin-bottom:8px">'+
      '<div style="display:flex;justify-content:space-between;gap:8px">'+
      '<small>'+esc(type)+'</small>'+
      '<small style="color:'+color+'">'+
      esc(statusLabel(m.status))+'</small></div>'+
      '<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+
      esc(m.text)+'</p>'+
      '<small>'+esc(date(m.createdAt))+' WIB</small>'+
      (isPost&&delivery55(m)?'<small class="receipt55">'+esc(delivery55(m))+'</small>':'')+'</div>';
  }

  function mine(){
    return '<h3 class="gh">Menfess gua</h3>'+
      (state.posts.length
        ?state.posts.map(function(m){
          return submissionCard(m,m.category,true);
        }).join('')
        :notice('Belum ada pengajuan menfess.'))+
      '<h3 class="gh">Balasan gua</h3>'+
      (state.replies.length
        ?state.replies.map(function(m){
          return submissionCard(m,'Balasan anonim');
        }).join('')
        :notice('Belum ada pengajuan balasan.'));
  }

  function moderation(){
    if(!staff()) return notice('Akses terbatas.');

    if(!state.pending.length){
      return notice('Tidak ada balasan menunggu moderasi.');
    }

    return state.pending.map(function(r){
      return '<div class="grp" style="padding:14px;margin-bottom:10px">'+
        '<small>'+esc(r.category)+' · '+esc(date(r.createdAt))+'</small>'+
        '<p style="opacity:.65;line-height:1.6">'+
        esc(r.parentText)+'</p>'+
        '<small>BALASAN BARU</small>'+
        '<p style="line-height:1.6">'+esc(r.text)+'</p>'+
        '<div style="display:flex;gap:8px">'+
        btn('Setujui','mf-review-approve',r.id,
          'style="background:#276749;color:white"')+
        btn('Tolak','mf-review-reject',r.id,
          'style="background:#8b3030;color:white"')+
        '</div></div>';
    }).join('');
  }

  function renderContent(){
    if(state.error){
      return notice(state.error)+btn('Coba Lagi','mf-refresh');
    }

    if(state.busy && !state.loaded){
      return '<div class="skeleton46" role="status">Memuat pesan…<i></i><i></i></div>';
    }

    if(state.tab==='mine') return mine();

    if(state.tab==='moderation') return moderation();

    return timeline();
  }

  window.renderKotakArchiveSection=function(){
    var uid=String(S.user?.id||'');

    if(uid!==state.identity){
      notice63=undefined;
      state.identity=uid;
      state.loaded=false;
      state.items=[];
      state.posts=[];
      state.replies=[];
      state.pending=[];
      state.error='';
      state.tab='timeline';
      state.category='ALL';
      state.query='';
    }
    const focus=window.reviewFocus63;
    if(focus){
      window.reviewFocus63=null;
      if(focus.owner===uid){notice63=focus;state.tab='mine';state.loaded=false;state.error='';}
    }

    if(!state.loaded && !state.busy){
      refresh();
    }

    return '<div class="stream46">'+
      '<div class="rail46"><span>Pesan warga · 7 hari</span>'+btn('Perbarui','mf-refresh')+'</div>'+
      '<div class="switch46">'+btn('Baca','mf-tab','timeline','aria-pressed="'+(state.tab==='timeline')+'"')+'<button class="pill" data-write46>Tulis</button>'+
      btn('Kiriman gua','mf-tab','mine','aria-pressed="'+(state.tab==='mine')+'"')+(staff()?btn('Moderasi','mf-tab','moderation','aria-pressed="'+(state.tab==='moderation')+'"'):'')+'</div>'+
      '<div id="mf-archive-box">'+renderContent()+'</div>'+
      '</div>';
  };

  document.addEventListener('input',function(e){
    if(e.target?.id==='mf-txt'){
      const n=document.getElementById('counter46');if(n)n.textContent=e.target.value.length+' / 280';return;
    }
    if(e.target?.id!=='mf-search') return;

    state.query=e.target.value;

    var position=e.target.selectionStart;

    redraw();

    var input=document.getElementById('mf-search');

    if(input){
      input.focus();
      input.setSelectionRange(position,position);
    }
  });

  document.addEventListener('click',async function(e){
    if(e.target.closest('[data-write46]')){
      const box=document.querySelector('.compose45');if(box){box.open=true;document.getElementById('mf-txt')?.focus();}return;
    }
    if(e.target.closest('[data-clear46]')){state.query='';state.category='ALL';redraw();return}
    var t=e.target.closest('[data-act]');

    if(!t || t.disabled) return;

    var act=t.getAttribute('data-act');
    var id=t.getAttribute('data-mid');

    if(!act.startsWith('mf-')) return;

    if(act==='mf-tab'){
      if(!['timeline','mine','moderation'].includes(id)||id==='moderation'&&!staff())return;
      const compose=document.querySelector('.compose45');if(compose)compose.open=false;

      state.tab=id;
      state.loaded=false;
      state.error='';
      refresh();
      redraw();
      return;
    }

    if(act==='mf-filter'){
      state.category=id;
      redraw();
      return;
    }

    if(act==='mf-refresh'){
      refresh();
      return;
    }

    if(state.busy) return;

    var actions=[
      'mf-rep-send','mf-del',
      'mf-review-approve','mf-review-reject'
    ];

    if(!actions.includes(act)) return;

    t.disabled=true;
    state.busy=true;

    try{
      if(act==='mf-rep-send'){
        var input=document.getElementById('mf-rep-inp-'+id);
        var text=input?.value.trim()||'';

        if(text.length<2 || text.length>160){
          throw new Error('Balasan harus 2–160 karakter.');
        }

        await API.post('/api/menfess/reply',{
          menfessId:id,text:text
        });

        if(input) input.value='';

        C.notify('Menfess · 7 hari','Balasan diterima',
          'Balasan lu masuk antrean moderasi.');

      }else if(act==='mf-del'){
        if(!staff()) return;
        if(!confirm('Hapus menfess ini dari arsip?')) return;

        await API.post('/api/menfess/delete',{
          menfessId:id
        });

      }else{
        if(!staff()) return;

        await API.post('/api/admin/menfess/replies/review',{
          id:Number(id),
          decision:act==='mf-review-approve'
            ?'approve':'reject'
        });
      }

    }catch(err){
      C.notify('Menfess · 7 hari','Info',err.message);

    }finally{
      state.busy=false;
      t.disabled=false;
      refresh();
    }
  });
})();
