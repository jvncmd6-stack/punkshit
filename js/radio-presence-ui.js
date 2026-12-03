
'use strict';

(function(){
  const el=id=>document.getElementById(id);
  const panel=el('presence-panel');
  const buttons=panel.querySelectorAll('[data-reaction]');

  let active=false;
  let busy=false;
  let epoch=0;
  let lastHeartbeat=0;
  let lastReaction=0;

  const seen=new Set();

  function notify(message){
    el('presence-status').textContent=message;
  }

  function isListening(){
    try{
      return joined &&
        playerReady &&
        player &&
        player.getPlayerState()===1;
    }catch(_){
      return false;
    }
  }

  function render(data){
    el('listener-count').textContent=
      Number(data.count || 0)+' online';

    const root=el('listener-list');
    root.replaceChildren();

    const list=Array.isArray(data.listeners)
      ?data.listeners:[];

    list.forEach(item=>{
      const chip=document.createElement('span');
      chip.className='listener-chip';

      const dot=document.createElement('span');

      dot.className='listener-dot'+
        (item.listening?' active':'');

      const name=document.createElement('span');

      name.textContent=String(item.name || 'Member');

      chip.append(dot,name);
      root.append(chip);
    });

    const feed=el('reaction-feed');
    const events=Array.isArray(data.reactions)
      ?data.reactions:[];

    events.forEach(item=>{
      const key=item.id+':'+item.createdAt;

      if(seen.has(key)) return;

      seen.add(key);

      const line=document.createElement('div');
      line.className='radio-reaction';

      line.textContent=
        item.emoji+' '+item.name;

      feed.prepend(line);

      while(feed.children.length>5){
        feed.lastElementChild.remove();
      }

      setTimeout(()=>line.remove(),8000);
    });

    while(seen.size>200){
      seen.delete(seen.values().next().value);
    }

    notify(
      'Titik hijau: player sedang memutar lagu.'
    );
  }

  async function heartbeat(){
    if(!joined || !active ||
       busy || document.hidden) return;

    const token=epoch;
    busy=true;

    try{
      const data=await radioRequest(
        '/api/radio/presence/heartbeat',{
          listening:Boolean(isListening())
        }
      );

      if(token===epoch && joined){
        lastHeartbeat=Date.now();
        render(data);
      }

    }catch(err){
      if(token===epoch){
        notify(err.message);
      }

    }finally{
      busy=false;
    }
  }

  async function leave(){
    try{
      await radioRequest(
        '/api/radio/presence/leave',{}
      );
    }catch(_){}
  }

  async function react(emoji){
    if(!joined || !active ||
       busy || !roomState?.videoId) return;

    if(Date.now()-lastReaction<3000){
      notify('Santai cuy, jangan spam.');
      return;
    }

    lastReaction=Date.now();

    const token=epoch;

    busy=true;

    buttons.forEach(button=>{
      button.disabled=true;
    });

    try{
      const data=await radioRequest(
        '/api/radio/reaction',{
          emoji,
          revision:roomState.revision
        }
      );

      if(joined && token===epoch){
        render(data);
      }

    }catch(err){
      if(token===epoch){
        notify(err.message);
      }

    }finally{
      busy=false;

      buttons.forEach(button=>{
        button.disabled=false;
      });
    }
  }

  buttons.forEach(button=>{
    button.onclick=()=>react(
      button.getAttribute('data-reaction')
    );
  });

  function checkMode(){
    if(active!==joined){
      active=joined;
      epoch++;

      panel.hidden=!active;

      seen.clear();
      el('reaction-feed').replaceChildren();
      el('listener-list').replaceChildren();

      lastHeartbeat=0;

      if(active){
        notify('Menghubungkan...');
      }
    }

    if(active && !document.hidden &&
       Date.now()-lastHeartbeat>=5000){
      heartbeat();
    }
  }

  const timer=setInterval(checkMode,1000);

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){
      lastHeartbeat=0;
      checkMode();
    }
  });

  window.addEventListener('pagehide',()=>{
    epoch++;
    clearInterval(timer);
  });

  checkMode();
})();
