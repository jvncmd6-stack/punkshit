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
  let draft={recipientId:'',text:''};
  let feedback='';
  let moderationFilter='all';
  const account=()=>String(C.S.user?.id||'')+'/'+String(C.S.user?.role||'');
  const labels57={
    pending:['Menunggu tinjauan','Pesan belum tersedia bagi penerima.'],
    ready:['Disetujui · masih tersegel','Penerima dapat memilih buka, tolak, atau blokir.'],
    accepted:['Dibuka','Penerima sudah membuka pesan ini.'],
    rejected:['Tidak disetujui','Pesan tidak diteruskan pengurus.'],
    closed:['Ditutup','Pesan tidak lagi tersedia bagi penerima.']
  };
  const reasons57=[['spam','Spam'],['harassment','Pelecehan'],['privacy','Pelanggaran privasi'],['other','Lainnya']];
  const reasonName=key=>reasons57.find(r=>r[0]===key)?.[1]||'Laporan';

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
    return '<p class="note46">'+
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
      '<small>Identitas pengirim tidak ditampilkan. Isi ditinjau pengurus sebelum lu boleh membuka.</small>'+
      actions(button(enabled?'Matikan penerimaan':'Izinkan penerimaan','consent','',enabled?'off':'on'))
    );

    const items=data.received||[];

    return settings+(items.length?items.map(m=>{
      const ready=m.status==='ready';

      return card(
        '<small class="secretState57">'+(ready?'TERSEGEL':'SUDAH DIBUKA')+' · '+E(date(m.createdAt))+' WIB</small>'+
        text(ready?'Isi baru terlihat kalau lu memilih Buka pesan. Menolak tidak membuka isi.':m.text)+
        actions((ready
            ?button('Buka pesan','respond',m.id,'accept')+button('Tolak','respond',m.id,'decline')
            :'')+button('Blokir pengirim','block',m.id))+
        (m.reported?empty('Laporan untuk pesan ini sudah tercatat.'):
          '<details class="secretReport57"><summary>Laporkan pesan</summary><label>Alasan <select data-secret-reason><option value="">Pilih alasan</option>'+
          reasons57.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+
          '</select></label><label>Detail (opsional)<textarea data-secret-detail maxlength="200" rows="2"></textarea></label>'+
          button('Kirim laporan','report',m.id,'secret')+'</details>')
      );
    }).join(''):empty('Belum ada pesan anonim.'));
  }

  function compose(){
    const members=data.members||[];

    return card(
      '<small class="secretState57">AUDIENS · SATU PENERIMA</small>'+
      '<h3>Tulis pesan anonim</h3>'+
      '<p>Nama lu tidak tampil ke penerima. Sistem tetap menyimpan akun pengirim; pengurus berwenang dapat membaca isi saat meninjau. Bukan Menfess publik dan tidak diterbitkan ke Telegram.</p>'+
      (members.length
        ?'<label for="sh-recipient">Siapa penerimanya?</label><select id="sh-recipient"><option value="">Pilih satu warga</option>'+
          members.map(u=>
            '<option value="'+E(u.id)+'" '+(String(u.id)===draft.recipientId?'selected':'')+'>'+E(u.name)+'</option>'
          ).join('')+'</select>'+
          '<label for="sh-message">Isi pesan</label><textarea id="sh-message" maxlength="300" rows="4" '+
          'placeholder="Tulis pesan lu tanpa membagikan data pribadi…">'+E(draft.text)+'</textarea>'+
          '<div class="secretMeta57"><small>Penerima harus mengizinkan pesan anonim.</small><output id="sh-meter">'+draft.text.length+'/300</output></div>'+
          actions(button('Pratinjau & ajukan','send'))
        :empty('Belum ada warga yang dapat menerima pesan anonim.'))
    );
  }

  function sent(){
    const items=data.sent||[];
    return items.length?items.map(m=>{
      const [label,desc]=labels57[m.status]||['Status belum tersedia','Coba perbarui daftar.'];
      return card('<small class="secretState57">'+E(label)+' · '+E(date(m.createdAt))+' WIB</small>'+text(m.text)+'<small>'+E(desc)+'</small>');
    }).join(''):empty('Belum ada pesan. Setelah diajukan, status tinjauan ada di sini.');
  }

  function moderation(){
    if(!staff()) return empty('Akses terbatas.');

    const secrets=data.secrets||[];
    const reports=data.reports||[];
    const tags={secret:'Pesan anonim',menfess:'Menfess publik',reply:'Balasan Menfess'};
    const pending=moderationFilter!=='all'?'':('<h3 class="gh">Tinjau pesan anonim · '+secrets.length+'</h3>'+
      (secrets.length?secrets.map(m=>card(
        '<small class="secretState57">MENUNGGU TINJAUAN · '+E(date(m.createdAt))+' WIB</small>'+
        text(m.text)+actions(
          button('Setujui & segel','secret-review',m.id,'approve')+
          button('Tolak','secret-review',m.id,'reject')
        )
      )).join(''):empty('Tidak ada pesan yang perlu ditinjau.')));
    const visible=moderationFilter==='secret'?reports.filter(r=>r.targetType==='secret'):reports;

    return '<h3 class="gh">Meja tinjauan</h3><small>Setuju tidak membuka isi pesan bagi penerima. Identitas pengirim tidak tampil di panel.</small>'+
      actions(button('Semua pekerjaan','staff-filter','all')+button('Laporan anonim','staff-filter','secret'))+
      pending+'<h3 class="gh">Laporan aktif · '+visible.length+'</h3>'+
      (visible.length?visible.map(r=>card(
        '<small class="secretState57">'+E(tags[r.targetType]||'Konten')+' · '+E(reasonName(r.reason))+' · '+E(date(r.createdAt))+' WIB</small>'+
        text(r.targetText||'Konten sudah tidak tersedia.')+
        (r.detail?text(r.detail):'')+actions(
          button('Sembunyikan konten','report-review',r.id,'hide')+
          button('Tutup laporan','report-review',r.id,'dismiss')
        )
      )).join(''):empty('Tidak ada laporan aktif di pilihan ini.'));
  }

  function render(){
    const root=document.getElementById('social-hub-content');

    if(!root) return;

    if(busy){
      root.innerHTML='<p class="note46" role="status">Memuat pesan…</p>';
      return;
    }

    if(data.error){
      root.innerHTML=empty(data.error)+
        button('Coba Lagi','refresh');
      return;
    }

    const views={feed,inbox,compose,sent,moderation};

    root.innerHTML=(feedback?'<p class="secretFeedback57" role="status">'+E(feedback)+'</p>':'')+(views[tab]||inbox)();

    document.querySelectorAll('[data-sh="tab"]').forEach(b=>{
      const active=b.dataset.id===tab;

      b.style.background=active?'var(--yel)':'';
      b.style.color=active?'#111':'';
      b.setAttribute('aria-pressed',String(active));
    });
  }

  let notice63;
  async function refresh(){
    if(busy||!C.S.user?.id||account()!==identity) return;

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

      if(token===generation&&uid===identity&&uid===account()){
        data=result||{};
      }

    }catch(err){
      if(token===generation&&uid===identity&&uid===account()){
        data={error:err.message};
      }

    }finally{
      busy=false;

      if(view!==tab||uid!==identity){
        refresh();
      }else{
        render();
        if(notice63?.owner===uid&&uid===account()&&notice63.tab===view&&C.S.curApp==='rahasia'){
          const items=view==='inbox'?data.received:data.sent;
          if(Array.isArray(items)&&items.some(item=>String(item.id)===notice63.id)){
            const match=notice63;notice63=undefined;match.opened?.();
          }
        }
      }
    }
  }

  window.renderSocialHub=function(){
    const uid=account();

    if(identity!==uid){
      notice63=undefined;
      identity=uid;
      generation++;
      data={};
      tab='inbox';
      draft={recipientId:'',text:''};
      feedback='';
      moderationFilter='all';
    }
    const focus=window.secretFocus57;
    if(focus){
      window.secretFocus57=null;
      if(String(focus.owner)===String(C.S.user?.id||'')&&['inbox','sent'].includes(focus.tab)){
        notice63=focus;
        if(tab!==focus.tab){tab=focus.tab;data={};feedback='';}
      }
    }

    setTimeout(()=>{
      if(!busy) refresh();
    },0);

    return '<section class="secret57">'+
      '<header class="secretHero57"><small>KOTAK / KHUSUS SATU WARGA</small><h2>Pesan Anonim</h2><p>Ditinjau dulu, diteruskan tersegel, lalu penerima yang memutuskan.</p></header>'+
      '<nav class="secretNav57" aria-label="Pesan Anonim">'+
      button('Masuk','tab','inbox')+
      button('Tulis','tab','compose')+
      button('Riwayat','tab','sent')+
      (staff()?button('Tinjau','tab','moderation'):'')+
      '</nav><div class="secretLinks57">'+button('Perbarui','refresh')+button('Reaksi Menfess publik','tab','feed')+'</div>'+
      '<div id="social-hub-content">'+empty('Memuat pesan anonim…')+'</div></section>';
  };

  document.addEventListener('input',e=>{
    if(account()!==identity)return;
    if(e.target.id==='sh-recipient')draft.recipientId=e.target.value;
    if(e.target.id==='sh-message'){
      draft.text=e.target.value;
      const meter=document.getElementById('sh-meter');if(meter)meter.textContent=draft.text.length+'/300';
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='sh-recipient'&&account()===identity)draft.recipientId=e.target.value;
  });

  async function report(id,type,b,live){
    if(type==='secret'){
      const form=b.closest('details');
      const reason=form?.querySelector('[data-secret-reason]')?.value;
      const detail=form?.querySelector('[data-secret-detail]')?.value.trim()||'';
      if(!reasons57.some(r=>r[0]===reason))throw new Error('Pilih alasan laporan dulu.');
      if(!live())return false;
      await API.post('/api/social/report',{targetType:type,targetId:id,reason,detail:detail.slice(0,200)});
      return true;
    }
    const reason=prompt('Alasan laporan: spam / harassment / privacy / other');
    if(reason===null)return false;
    if(!reasons57.some(r=>r[0]===reason))throw new Error('Alasan tidak valid.');
    const detail=prompt('Detail tambahan (opsional):');
    if(detail===null||!live())return false;
    await API.post('/api/social/report',{targetType:type,targetId:id,reason,detail:detail.slice(0,200)});
    return true;
  }

  const ask57=(title,body,action,danger=false)=>typeof window.ask49==='function'?window.ask49(title,body,action,danger):Promise.resolve(confirm(title+'\n'+body));

  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-sh]');

    if(!b||b.disabled) return;

    const {sh:act,id,value}=b.dataset;

    if(account()!==identity)return;
    if(act==='tab'){
      if(busy||!['feed','inbox','compose','sent','moderation'].includes(id)||id==='moderation'&&!staff())return;
      tab=id;feedback='';
      refresh();
      return;
    }

    if(act==='staff-filter'&&staff()&&tab==='moderation'){
      moderationFilter=id==='secret'?'secret':'all';render();return;
    }
    if(act==='refresh'){feedback='';refresh();return;}
    if(busy)return;

    const uid=identity,view=tab;
    const sameView=()=>uid===identity&&uid===account()&&view===tab;
    const live=()=>sameView()&&b.isConnected!==false;
    let reload=false;
    const say=msg=>{if(sameView())feedback=msg};
    busy=true;
    b.disabled=true;
    try{
      if(act==='react'&&view==='feed'){
        const m=(data.items||[]).find(x=>String(x.id)===id);
        if(!m)return;
        await API.post('/api/menfess/reaction',{menfessId:id,emoji:m.myReaction===value?null:value});
        reload=true;
      }else if(act==='consent'&&view==='inbox'){
        const on=value==='on';
        if(!await ask57(on?'Izinkan pesan anonim?':'Matikan penerimaan?',on?'Warga dapat mengirim satu pesan untuk ditinjau pengurus. Setelah lolos, lu tetap bisa memilih buka atau tolak.':'Pesan yang belum dibuka ditutup. Pesan yang sudah dibuka tetap muncul selama tidak diblokir atau disembunyikan.','Simpan pengaturan')||!live())return;
        await API.post('/api/secret/settings',{enabled:on});
        say(on?'Penerimaan diaktifkan.':'Penerimaan dimatikan.');reload=true;
      }else if(act==='send'&&view==='compose'){
        const target=document.getElementById('sh-recipient');
        const message=document.getElementById('sh-message');
        draft={recipientId:target?.value||'',text:message?.value||''};
        const recipient=(data.members||[]).find(u=>String(u.id)===draft.recipientId);
        const text=draft.text.trim();
        if(!recipient||text.length<2||text.length>300)throw new Error('Pilih satu penerima dan tulis 2–300 karakter.');
        if(!await ask57('Ajukan pesan anonim?',recipient.name+' · "'+text+'"\n\nSatu penerima. Pengurus meninjau isi, nama lu tidak tampil ke penerima.','Ajukan')||!live())return;
        await API.post('/api/secret/send',{recipientId:draft.recipientId,text});
        say('Pesan masuk antrean moderasi.');
        if(sameView()){draft={recipientId:'',text:''};tab='sent';reload=true;}
      }else if(act==='respond'&&view==='inbox'){
        if(value==='decline'&&(!await ask57('Tolak pesan ini?','Isi tidak akan dibuka.','Tolak',true)||!live()))return;
        if(!live())return;
        const r=await API.post('/api/secret/respond',{id:Number(id),decision:value});
        say(r.status==='accepted'?'Pesan dibuka.':'Pesan ditutup.');reload=true;
      }else if(act==='block'&&view==='inbox'){
        if(!await ask57('Blokir pengirim anonim?','Pesan dari pengirim ini disembunyikan dan ia tidak bisa mengirim pesan anonim lagi. Namanya tetap tidak ditampilkan.','Blokir',true)||!live())return;
        await API.post('/api/secret/block',{id:Number(id)});
        say('Pengirim anonim diblokir.');reload=true;
      }else if(act==='report'&&((view==='inbox'&&value==='secret')||(view==='feed'&&value==='menfess'))){
        if(await report(id,value,b,live)){say('Laporan masuk antrean pengurus.');reload=true;}
      }else if(act==='secret-review'&&staff()&&view==='moderation'){
        const row=(data.secrets||[]).find(x=>String(x.id)===id);
        if(!row||!['approve','reject'].includes(value))return;
        if(!await ask57(value==='approve'?'Setujui dan segel?':'Tolak pesan?',row.text,value==='approve'?'Setujui':'Tolak',value==='reject')||!live()||!staff())return;
        const r=await API.post('/api/admin/secret/review',{id:Number(id),decision:value});
        say(r.status==='ready'?'Pesan tersegel tersedia bagi penerima.':'Pesan tidak diteruskan.');reload=true;
      }else if(act==='report-review'&&staff()&&view==='moderation'){
        if(!['hide','dismiss'].includes(value))return;
        const row=(data.reports||[]).find(x=>String(x.id)===id);
        if(!row)return;
        if(!await ask57(value==='hide'?'Sembunyikan konten?':'Tutup laporan?',value==='hide'?'Konten akan disembunyikan dan laporan ditutup.':'Konten tidak diubah.',value==='hide'?'Sembunyikan':'Tutup laporan',value==='hide')||!live()||!staff())return;
        await API.post('/api/admin/social/reports/review',{id:Number(id),decision:value});
        say('Laporan diproses.');reload=true;
      }
    }catch(err){
      if(live()){
        const message=String(err?.message||'Aksi belum terkonfirmasi.');
        say(message);C.notify('Pesan Anonim','Info',message);
      }
    }finally{
      busy=false;
      b.disabled=false;
      if(uid!==identity||uid!==account()||reload||view!==tab)refresh();
      else if(live()&&feedback){
        const old=document.querySelector('.secretFeedback57');
        if(old)old.textContent=feedback;
        else document.getElementById('social-hub-content')?.insertAdjacentHTML('afterbegin','<p class="secretFeedback57" role="status">'+E(feedback)+'</p>');
      }
    }
  });
})();
