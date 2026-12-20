(function(){
  'use strict';

  const C=window.PunkCore;
  const API=window.PunkAPI;
  const E=v=>C.esc(String(v??''));
  const emojis=['❤️','🔥','😭','😂','🤝'];

  let tab='inbox';
  let data={};
  let busy=false;
  let identity='';
  let generation=0;

  function staff(){
    return ['owner','admin'].includes(C.S.user?.role);
  }

  function button(label,action,id='',value=''){
    return '<button class="pill" data-sh="'+E(action)+
      '" data-id="'+E(id)+'" data-value="'+E(value)+'">'+
      E(label)+'</button>';
  }

  function card(content){
    return '<div class="grp" style="padding:14px;'+
      'margin-bottom:10px;border-radius:14px">'+content+'</div>';
  }

  function empty(text){
    return '<p style="padding:12px;color:var(--mut)">'+
      E(text)+'</p>';
  }

  function date(value){
    return new Date(value).toLocaleString('id-ID',{
      timeZone:'Asia/Jakarta',
      day:'numeric',month:'short',
      hour:'2-digit',minute:'2-digit'
    });
  }

  function actions(content){
    return '<div style="display:flex;gap:6px;'+
      'flex-wrap:wrap;margin-top:10px">'+content+'</div>';
  }

  function text(value){
    return '<p style="line-height:1.65;white-space:pre-wrap;'+
      'overflow-wrap:anywhere">'+E(value)+'</p>';
  }

  function feed(){
    const items=data.items||[];

    if(!items.length) return empty('Belum ada aktivitas.');

    return items.map(m=>{
      const counts=m.reactions||[];

      return card(
        '<small style="color:var(--yel)">'+E(m.category)+'</small>'+
        '<small style="float:right">'+E(date(m.createdAt))+'</small>'+
        text(m.text)+actions(
          emojis.map(emoji=>{
            const n=counts.find(r=>r.emoji===emoji)?.count||0;
            return button(
              emoji+' '+n+(m.myReaction===emoji?' ✓':''),
              'react',m.id,emoji
            );
          }).join('')
        )+actions(
          '<small>'+E(m.replyCount||0)+' balasan</small>'+
          button('Laporkan','report',m.id,'menfess')
        )
      );
    }).join('');
  }

  function inbox(){
    const enabled=Boolean(data.enabled);

    const settings=card(
      '<b>Terima pesan anonim</b>'+
      text(enabled
        ?'Lu menerima pesan rahasia yang lolos moderasi.'
        :'Penerimaan pesan rahasia sedang dinonaktifkan.')+
      button(enabled?'Nonaktifkan':'Aktifkan',
        'consent','',enabled?'off':'on')
    );

    const items=data.received||[];

    return settings+(items.length?items.map(m=>{
      const ready=m.status==='ready';

      return card(
        '<small>Anonim · '+E(date(m.createdAt))+'</small>'+
        text(ready?'Ada pesan rahasia buat lu.':m.text)+
        actions(
          (ready
            ?button('Buka','respond',m.id,'accept')+
             button('Tolak','respond',m.id,'decline')
            :button('Laporkan','report',m.id,'secret'))+
          button('Blokir pengirim','block',m.id)
        )
      );
    }).join(''):empty('Belum ada pesan anonim.'));
  }

  function compose(){
    const members=data.members||[];

    return card(
      '<b>Tulis pesan anonim</b>'+
      '<p>Pesan anonim untuk member yang mengaktifkan fitur ini. '+
      'Pengurus dapat membaca pesan saat moderasi.</p>'+
      (members.length
        ?'<select id="sh-recipient">'+
          members.map(u=>
            '<option value="'+E(u.id)+'">'+E(u.name)+'</option>'
          ).join('')+'</select>'+
          '<textarea id="sh-message" maxlength="300" '+
          'placeholder="Tulis pesan rahasia..." '+
          'style="min-height:120px;margin-top:10px"></textarea>'+
          '<small>Maksimal 300 karakter</small>'+
          actions(button('Kirim Pesan','send'))
        :empty('Belum ada penerima yang tersedia.'))
    );
  }

  function sent(){
    const labels={
      pending:'Menunggu moderasi',
      ready:'Disetujui',
      accepted:'Dibuka',
      rejected:'Ditolak',
      closed:'Ditutup'
    };

    const items=data.sent||[];

    return items.length?items.map(m=>card(
      '<small>'+E(labels[m.status]||m.status)+
      ' · '+E(date(m.createdAt))+'</small>'+
      text(m.text)
    )).join(''):empty('Belum ada pesan terkirim.');
  }

  function moderation(){
    if(!staff()) return empty('Akses terbatas.');

    const secrets=data.secrets||[];
    const reports=data.reports||[];

    return '<h3 class="gh">Tinjau pesan anonim</h3>'+
      (secrets.length?secrets.map(m=>card(
        text(m.text)+actions(
          button('Approve','secret-review',m.id,'approve')+
          button('Reject','secret-review',m.id,'reject')
        )
      )).join(''):empty('Tidak ada pesan pending.'))+
      '<h3 class="gh">Laporan</h3>'+
      (reports.length?reports.map(r=>card(
        '<small>'+E(r.targetType)+' · '+E(r.reason)+'</small>'+
        text(r.targetText||'Konten sudah tidak tersedia.')+
        text(r.detail)+actions(
          button('Hide Content','report-review',r.id,'hide')+
          button('Dismiss','report-review',r.id,'dismiss')
        )
      )).join(''):empty('Tidak ada laporan aktif.'));
  }

  function render(){
    const root=document.getElementById('social-hub-content');

    if(!root) return;

    if(busy){
      root.innerHTML=empty('Memuat...');
      return;
    }

    if(data.error){
      root.innerHTML=empty(data.error)+
        button('Coba Lagi','refresh');
      return;
    }

    const views={feed,inbox,compose,sent,moderation};

    root.innerHTML=(views[tab]||feed)();

    document.querySelectorAll('[data-sh="tab"]').forEach(b=>{
      const active=b.dataset.id===tab;

      b.style.background=active?'var(--yel)':'';
      b.style.color=active?'#111':'';
      b.setAttribute('aria-pressed',String(active));
    });
  }

  async function refresh(){
    if(busy) return;

    const token=++generation;
    const uid=identity;
    const view=tab;

    busy=true;
    data={};
    render();

    try{
      let result;

      if(view==='feed'){
        result=await API.get('/api/social/hub/feed');

      }else if(view==='inbox'||view==='sent'){
        result=await API.get('/api/secret/inbox');

      }else if(view==='compose'){
        result=await API.get('/api/secret/recipients');

      }else if(view==='moderation'&&staff()){
        const [a,b]=await Promise.all([
          API.get('/api/admin/secret/pending'),
          API.get('/api/admin/social/reports')
        ]);

        result={secrets:a.items,reports:b.items};
      }

      if(token===generation&&uid===identity){
        data=result||{};
      }

    }catch(err){
      if(token===generation){
        data={error:err.message};
      }

    }finally{
      busy=false;

      if(view!==tab||uid!==identity){
        refresh();
      }else render();
    }
  }

  window.renderSocialHub=function(){
    const uid=String(C.S.user?.id||'');

    if(identity!==uid){
      identity=uid;
      generation++;
      data={};
      tab='inbox';
    }

    setTimeout(()=>{
      if(!busy) refresh();
    },0);

    return '<section style="margin-top:20px">'+
      '<div style="display:flex;justify-content:space-between;'+
      'align-items:center"><h3 class="gh">Pesan anonim</h3>'+
      button('Perbarui','refresh')+'</div>'+
      '<div style="display:flex;gap:6px;overflow-x:auto;'+
      'padding:8px 0 14px">'+
      button('Reaksi publik','tab','feed')+
      button('Masuk','tab','inbox')+
      button('Tulis','tab','compose')+
      button('Terkirim','tab','sent')+
      (staff()?button('Tinjau','tab','moderation'):'')+
      '</div><div id="social-hub-content">'+
      empty('Memuat Pesan anonim...')+'</div></section>';
  };

  async function report(id,type){
    const reason=prompt(
      'Alasan laporan:\nspam / harassment / privacy / other'
    );

    if(reason===null) return;

    if(!['spam','harassment','privacy','other'].includes(reason)){
      throw new Error('Alasan tidak valid.');
    }

    const detail=prompt('Detail tambahan (opsional):');

    if(detail===null) return;

    await API.post('/api/social/report',{
      targetType:type,targetId:id,
      reason,detail:detail.slice(0,200)
    });
  }

  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-sh]');

    if(!b||b.disabled) return;

    const {sh:act,id,value}=b.dataset;

    if(act==='tab'){
      if(id==='moderation'&&!staff()) return;

      tab=id;
      refresh();
      return;
    }

    if(act==='refresh'){
      refresh();
      return;
    }

    if(busy) return;

    busy=true;
    b.disabled=true;

    try{
      if(act==='react'){
        const m=(data.items||[]).find(
          x=>String(x.id)===id
        );

        await API.post('/api/menfess/reaction',{
          menfessId:id,
          emoji:m?.myReaction===value?null:value
        });

      }else if(act==='consent'){
        await API.post('/api/secret/settings',{
          enabled:value==='on'
        });

      }else if(act==='send'){
        const recipientId=document.getElementById(
          'sh-recipient'
        )?.value;

        const message=document.getElementById('sh-message');
        const text=message?.value.trim()||'';

        if(!recipientId||text.length<2||text.length>300){
          throw new Error('Penerima atau pesan tidak valid.');
        }

        await API.post('/api/secret/send',{
          recipientId,text
        });

        tab='sent';

      }else if(act==='respond'){
        await API.post('/api/secret/respond',{
          id:Number(id),decision:value
        });

      }else if(act==='block'){
        if(!confirm('Blokir pengirim pesan ini?')) return;

        await API.post('/api/secret/block',{
          id:Number(id)
        });

      }else if(act==='report'){
        await report(id,value);

      }else if(act==='secret-review'&&staff()){
        await API.post('/api/admin/secret/review',{
          id:Number(id),decision:value
        });

      }else if(act==='report-review'&&staff()){
        if(value==='hide'&&!confirm('Sembunyikan konten?')) return;

        await API.post('/api/admin/social/reports/review',{
          id:Number(id),decision:value
        });
      }

    }catch(err){
      C.notify('Pesan anonim','Info',err.message);

    }finally{
      busy=false;
      b.disabled=false;
      refresh();
    }
  });
})();
