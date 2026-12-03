
'use strict';

(function(){
  const el=id=>document.getElementById(id);

  let tracks=[];
  let busy=false;
  let visible=false;
  let epoch=0;

  function notify(message){
    el('queue-status').textContent=message;
  }

  function node(tag,text,className){
    const item=document.createElement(tag);

    if(text!==undefined){
      item.textContent=String(text);
    }

    if(className) item.className=className;

    return item;
  }

  function button(label,handler,className){
    const item=node('button',label,className);

    item.type='button';
    item.onclick=handler;

    return item;
  }

  function render(){
    const root=el('queue-list');

    root.replaceChildren();
    el('queue-count').textContent=tracks.length;

    el('queue-next').hidden=
      !joined || !roomState?.canControl;

    el('queue-next').disabled=
      busy || !tracks.length;

    if(!tracks.length){
      root.append(
        node('div',
          'Belum ada lagu. Tambahin soundtrack lu.',
          'queue-empty'
        )
      );
      return;
    }

    tracks.forEach((track,index)=>{
      const card=node('div',undefined,'queue-track');

      const img=document.createElement('img');

      if(/^[A-Za-z0-9_-]{11}$/.test(track.videoId)){
        img.src='https://i.ytimg.com/vi/'+
          track.videoId+'/mqdefault.jpg';
      }

      img.loading='lazy';
      img.alt='Thumbnail lagu';

      const info=node('div',undefined,'queue-info');

      info.append(
        node('strong',(index+1)+'. '+track.title),
        node('small','Request: '+track.userName)
      );

      if(track.message){
        info.append(node('small',track.message));
      }

      const actions=node('div',undefined,'queue-actions');

      const vote=button(
        (track.voted?'♥ ':'♡ ')+track.votes,
        ()=>mutate('/api/radio/youtube/vote',{
          id:track.id,
          enabled:!track.voted
        }),
        track.voted?'voted':''
      );

      vote.disabled=busy;
      actions.append(vote);

      if(track.mine || roomState?.canControl){
        const cancel=button('Remove',()=>{
          if(confirm('Hapus lagu dari antrean?')){
            mutate('/api/radio/youtube/cancel',{
              id:track.id
            });
          }
        });

        cancel.disabled=busy;
        actions.append(cancel);
      }

      info.append(actions);
      card.append(img,info);
      root.append(card);
    });
  }

  async function refresh(){
    if(!joined || busy || document.hidden) return;

    const token=epoch;
    busy=true;

    try{
      const result=await radioRequest(
        '/api/radio/youtube/queue'
      );

      if(!joined || token!==epoch) return;

      tracks=Array.isArray(result.list)
        ?result.list:[];

      notify(tracks.length+' lagu dalam antrean.');

    }catch(err){
      if(token===epoch) notify(err.message);

    }finally{
      busy=false;

      if(joined && token===epoch) render();
    }
  }

  async function mutate(path,body){
    if(!joined || busy) return false;

    const token=epoch;
    busy=true;
    render();

    try{
      const result=await radioRequest(path,body);

      if(!joined || token!==epoch) return false;

      tracks=Array.isArray(result.list)
        ?result.list:tracks;

      if(result.room){
        await syncRoom();
      }

      notify('Antrean diperbarui.');
      return true;

    }catch(err){
      if(token===epoch) notify(err.message);

      return false;

    }finally{
      busy=false;

      if(joined && token===epoch) render();
    }
  }

  el('queue-form').addEventListener('submit',async e=>{
    e.preventDefault();

    if(busy || !joined) return;

    const url=el('queue-url').value.trim();
    const title=el('queue-title').value.trim();
    const message=el('queue-message').value.trim();

    if(!videoId(url) || title.length<2){
      notify('Isi judul dan link YouTube yang valid.');
      return;
    }

    const submit=e.target.querySelector(
      'button[type="submit"]'
    );

    submit.disabled=true;

    try{
      const ok=await mutate(
        '/api/radio/youtube/request',
        {url,title,message}
      );

      if(ok) e.target.reset();

    }finally{
      submit.disabled=false;
    }
  });

  el('queue-refresh').onclick=refresh;

  el('queue-next').onclick=()=>{
    if(!roomState?.canControl || busy) return;

    if(roomState.status==='playing' &&
       !confirm('Ganti lagu aktif dengan antrean berikutnya?')){
      return;
    }

    mutate('/api/radio/youtube/next',{
      revision:roomState.revision
    });
  };

  function checkMode(){
    if(joined!==visible){
      visible=joined;
      epoch++;
      tracks=[];

      el('queue-content').hidden=!joined;

      if(joined){
        render();
        refresh();
      }else{
        el('queue-list').replaceChildren();
        notify('Join Radio untuk melihat antrean.');
      }
    }

    if(joined){
      el('queue-next').hidden=!roomState?.canControl;
    }
  }


  let lastAutoAttempt=0;

  async function checkAutoNext(){
    if (!joined || busy || roomBusy ||
        document.hidden || !roomState?.canControl ||
        !playerReady || !player) return;

    if (roomState.status!=='playing' ||
        roomVideo!==roomState.videoId) return;

    if (Date.now()-lastAutoAttempt<5000) return;

    let duration;
    let position;
    let state;

    try {
      duration=player.getDuration();
      position=player.getCurrentTime();
      state=player.getPlayerState();
    } catch (_) {
      return;
    }

    if (!Number.isFinite(duration) ||
        duration<=0) return;

    const ended=state===0;

    if (!ended || position<duration-2) return;

    if (roomState.position<duration-2) return;

    lastAutoAttempt=Date.now();

    await mutate(
      '/api/radio/youtube/auto-next',{
        revision:roomState.revision,
        videoId:roomState.videoId,
        duration
      }
    );
  }

  const recovery=button('Reload Player',async()=>{
    if (!joined || roomBusy ||
        !roomState?.videoId) return;

    recovery.disabled=true;
    roomVideo=null;

    try {
      await syncRoom();
      notify('Player lokal dimuat ulang. Tekan Play jika diperlukan.');
    } finally {
      recovery.disabled=false;
    }
  });

  el('queue-content').append(recovery);

  const autoTimer=setInterval(checkAutoNext,1500);

  window.addEventListener('pagehide',()=>{
    clearInterval(autoTimer);
  });

  const modeTimer=setInterval(checkMode,500);
  const refreshTimer=setInterval(refresh,5000);

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){
      checkMode();
      refresh();
    }
  });

  window.addEventListener('pagehide',()=>{
    epoch++;
    clearInterval(modeTimer);
    clearInterval(refreshTimer);
  });

  checkMode();
})();
