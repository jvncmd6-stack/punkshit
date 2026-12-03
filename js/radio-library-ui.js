
'use strict';

(function(){
  const el=id=>document.getElementById(id);
  const main=document.querySelector('main');
  const tabs=document.querySelectorAll('[data-radio-tab]');

  let data=null;
  let busy=false;
  let opened=null;
  let detailToken=0;
  let currentTab='radio';

  el('join-room').closest('section')
    .setAttribute('data-radio-home','');

  el('load').closest('section')
    .setAttribute('data-radio-home','');

  function node(tag,text,cls){
    const n=document.createElement(tag);
    if(text!==undefined) n.textContent=String(text);
    if(cls) n.className=cls;
    return n;
  }

  function button(label,handler){
    const b=node('button',label);
    b.type='button';
    b.onclick=handler;
    return b;
  }

  function notify(text){
    el('library-status').textContent=text;
  }

  function url(id){
    return 'https://www.youtube.com/watch?v='+id;
  }

  async function run(task){
    if(busy) return false;

    busy=true;

    try{
      await task();
      return true;
    }catch(err){
      notify(err.message);
      if(currentTab==='profile') {
        el('music-history').prepend(
          node('p',err.message,'notice')
        );
      }
      return false;
    }finally{
      busy=false;
    }
  }

  async function update(path,body){
    return run(async()=>{
      data=await radioRequest(path,body);
      render();
      notify('Koleksi diperbarui.');
    });
  }

  async function refresh(){
    await run(async()=>{
      data=await radioRequest('/api/radio/library');
      render();
      notify('Koleksi pribadi lu.');
    });
  }

  async function selectTab(tab){
    currentTab=tab;
    main.dataset.view=tab;

    tabs.forEach(b=>{
      const selected=b.dataset.radioTab===tab;
      b.classList.toggle('active',selected);
      b.setAttribute('aria-pressed',String(selected));
    });

    el('library-panel').hidden=tab!=='library';
    el('music-profile-panel').hidden=tab!=='profile';

    if(tab==='library' || tab==='profile'){
      await refresh();
    }
  }

  tabs.forEach(b=>{
    b.onclick=()=>selectTab(b.dataset.radioTab);
  });

  function play(song){
    if(joined){
      if(!confirm('Keluar ke Personal Mode?')) return;
      el('leave-room').click();
    }

    selectTab('radio');
    el('url').value=url(song.videoId);
    loadVideo();
  }

  function request(song){
    run(async()=>{
      await radioRequest(
        '/api/radio/youtube/request',{
          url:url(song.videoId),
          title:song.title
        }
      );

      notify('Lagu masuk antrean bersama.');
    });
  }

  function addToPlaylist(song){
    const choices=data?.playlists || [];

    if(!choices.length){
      notify('Buat playlist terlebih dahulu.');
      return;
    }

    const selected=prompt(
      choices.map((p,i)=>
        (i+1)+'. '+p.name
      ).join('\n')+'\n\nPilih nomor playlist:'
    );

    if(selected===null) return;

    const p=choices[Number(selected)-1];

    if(!p) return notify('Pilihan tidak valid.');

    update('/api/radio/library/playlist/add',{
      id:p.id,
      videoId:song.videoId,
      title:song.title
    });
  }

  function songRow(song,mode,playlistId){
    const row=node('div',undefined,'library-row');
    const info=node('div',undefined,'library-info');

    const img=document.createElement('img');

    if(/^[A-Za-z0-9_-]{11}$/.test(song.videoId)){
      img.src='https://i.ytimg.com/vi/'+
        song.videoId+'/mqdefault.jpg';
    }

    img.alt='';
    img.loading='lazy';

    info.append(node('strong',song.title));

    if(song.status){
      const labels={
        waiting:'Dalam antrean',
        selected:'Terpilih',
        cancelled:'Dibatalkan'
      };

      info.append(node('p',
        labels[song.status] || song.status,
        'notice'
      ));
    }

    const actions=node('div',undefined,'library-actions');

    actions.append(
      button('Play',()=>play(song)),
      button('+ Queue',()=>request(song))
    );

    if(mode==='favorite'){
      actions.append(
        button('+ Playlist',()=>addToPlaylist(song)),
        button('Remove',()=>update(
          '/api/radio/library/favorite',{
            videoId:song.videoId,
            enabled:false
          }
        ))
      );
    }

    if(mode==='history'){
      actions.append(button('♡ Save',()=>update(
        '/api/radio/library/favorite',{
          videoId:song.videoId,
          title:song.title,
          enabled:true
        }
      )));
    }

    if(mode==='playlist'){
      actions.append(button('Remove',async()=>{
        if(await update(
          '/api/radio/library/playlist/remove',{
            id:playlistId,
            videoId:song.videoId
          }
        )){
          openPlaylist(playlistId);
        }
      }));
    }

    info.append(actions);
    row.append(img,info);

    return row;
  }

  function render(){
    if(!data) return;

    const favorites=el('favorite-list');
    const playlists=el('playlist-list');
    const history=el('music-history');
    const stats=el('music-stats');

    [favorites,playlists,history,stats]
      .forEach(n=>n.replaceChildren());

    (data.favorites || []).forEach(song=>{
      favorites.append(songRow(song,'favorite'));
    });

    if(!favorites.children.length){
      favorites.append(node('p',
        'Belum ada lagu favorit.','notice'));
    }

    (data.playlists || []).forEach(p=>{
      const row=node('div',undefined,'library-row');
      const info=node('div',undefined,'library-info');
      const actions=node('div',undefined,'library-actions');

      info.append(
        node('strong',p.name),
        node('p',p.trackCount+' lagu','notice')
      );

      actions.append(
        button('Open',()=>openPlaylist(p.id)),
        button('Rename',()=>{
          const name=prompt('Nama baru:',p.name);

          if(name?.trim()){
            update('/api/radio/library/playlist/rename',{
              id:p.id,name:name.trim()
            });
          }
        }),
        button('Delete',async()=>{
          if(!confirm('Hapus playlist ini?')) return;

          if(await update(
            '/api/radio/library/playlist/delete',{id:p.id}
          )){
            if(opened===p.id){
              opened=null;
              detailToken++;
              el('playlist-detail').replaceChildren();
            }
          }
        })
      );

      info.append(actions);
      row.append(info);
      playlists.append(row);
    });

    for(const [key,label] of [
      ['requests','Requests'],
      ['selected','Selected'],
      ['favorites','Liked Songs'],
      ['playlists','Playlists']
    ]){
      const card=node('div',undefined,'music-stat');

      card.append(
        node('strong',data.stats?.[key] || 0),
        node('small',label)
      );

      stats.append(card);
    }

    (data.history || []).forEach(song=>{
      history.append(songRow(song,'history'));
    });

    if(!history.children.length){
      history.append(node('p',
        'Belum ada riwayat request.','notice'));
    }
  }

  async function openPlaylist(id){
    const token=++detailToken;

    await run(async()=>{
      const result=await radioRequest(
        '/api/radio/library/playlist/'+id
      );

      if(token!==detailToken) return;

      opened=id;

      const root=el('playlist-detail');
      root.replaceChildren();

      root.append(
        node('h2',result.playlist.name,'library-heading'),
        button('Close',()=>{
          opened=null;
          detailToken++;
          root.replaceChildren();
        })
      );

      (result.tracks || []).forEach(song=>{
        root.append(songRow(song,'playlist',id));
      });

      if(!result.tracks?.length){
        root.append(node('p',
          'Tambahkan lagu dari Liked Songs.','notice'));
      }
    });
  }

  el('favorite-form').onsubmit=async e=>{
    e.preventDefault();

    const id=videoId(el('favorite-url').value);
    const title=el('favorite-title').value.trim();

    if(!id || title.length<2){
      return notify('Judul atau link tidak valid.');
    }

    if(await update('/api/radio/library/favorite',{
      videoId:id,title,enabled:true
    })){
      e.target.reset();
    }
  };

  el('playlist-form').onsubmit=async e=>{
    e.preventDefault();

    const name=el('playlist-name').value.trim();

    if(await update('/api/radio/library/playlist',{name})){
      e.target.reset();
    }
  };

  el('save-current').onclick=()=>{
    const id=joined
      ?roomState?.videoId
      :videoId(el('url').value);

    if(!id || !playerReady){
      return notify('Belum ada player yang siap.');
    }

    const title=prompt(
      'Judul lagu:',
      joined?roomState?.title || '':''
    );

    if(!title?.trim()) return;

    update('/api/radio/library/favorite',{
      videoId:id,
      title:title.trim(),
      enabled:true
    });
  };

  selectTab('radio');
})();
