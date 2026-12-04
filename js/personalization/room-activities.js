(function(){
  const P=window.PunkPersonalization;

  const activities={
    chair:{
      id:'sit',
      moving:'Mau duduk dulu.',
      arrived:'Istirahat bentar.'
    },
    sofa:{
      id:'relax',
      moving:'Ke sofa dulu.',
      arrived:'Nyaman juga di sini.'
    },
    premium_sofa:{
      id:'relax',
      moving:'Ke sofa dulu.',
      arrived:'Nyaman juga di sini.'
    },
    bed:{
      id:'rest',
      moving:'Capek nih.',
      arrived:'Waktunya istirahat.'
    },
    desk:{
      id:'work',
      moving:'Ke meja dulu.',
      arrived:'Ada yang harus dikerjain.'
    },
    studio_desk:{
      id:'work',
      moving:'Ke meja dulu.',
      arrived:'Ada yang harus dikerjain.'
    },
    shelf:{
      id:'read',
      moving:'Cari bacaan dulu.',
      arrived:'Baca buku bentar.'
    },
    plant:{
      id:'garden',
      moving:'Cek tanaman dulu.',
      arrived:'Tumbuh juga akhirnya.'
    },
    window:{
      id:'look',
      moving:'Lihat jendela dulu.',
      arrived:'Pemandangannya bagus.'
    },
    lamp:{
      id:'light',
      moving:'Ke lampu dulu.',
      arrived:'Biar lebih nyaman.'
    },
    poster:{
      id:'inspect',
      moving:'Lihat poster dulu.',
      arrived:'Keren juga.'
    },
    rug:{
      id:'idle',
      moving:'Ke sini aja.',
      arrived:'Santai dulu.'
    }
  };

  const timers=new WeakMap();

  function say(stage,message){
    const old=timers.get(stage);

    if(old)clearTimeout(old);

    let bubble=stage.querySelector(
      '[data-room-speech]'
    );

    if(!bubble){
      bubble=document.createElement('div');
      bubble.dataset.roomSpeech='1';
      bubble.className='room-speech';
      bubble.setAttribute('role','status');
      stage.appendChild(bubble);
    }

    bubble.textContent=message;

    timers.set(stage,setTimeout(()=>{
      bubble.remove();
      timers.delete(stage);
    },2700));
  }

  function clear(actor,stage){
    P.roomSeatedPose?.clear(actor);
    P.roomAtmosphere?.clear(actor);
    P.roomRestPose?.clear(actor);
    actor.removeAttribute('data-room-activity');

    if(!stage)return;

    const old=timers.get(stage);

    if(old)clearTimeout(old);

    timers.delete(stage);

    stage.querySelector(
      '[data-room-speech]'
    )?.remove();
  }

  function arrive(stage,actor,furniture,activity){
    if(!actor.isConnected)return;

    actor.dataset.roomActivity=activity.id;

    say(stage,activity.arrived);

    if(activity.id==='light'){
      const on=furniture.dataset.roomLampOn!=='1';

      furniture.dataset.roomLampOn=on?'1':'0';

      say(stage,on?'Lampu dinyalakan.':'Lampu dimatikan.');
    }

    stage.dispatchEvent(new CustomEvent(
      'punk-room-activity',{
        bubbles:true,
        detail:{
          actor,
          furniture,
          activity:activity.id
        }
      }
    ));
  }

  P.roomActivities={
    activities,say,clear,arrive
  };
})();
