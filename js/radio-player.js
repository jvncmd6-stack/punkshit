
'use strict';

const $ = id => document.getElementById(id);
const tg = window.Telegram?.WebApp;

let player = null;
let apiPromise = null;
let generation = 0;
let playerReady = false;

tg?.ready();
tg?.expand();

function status(text) {
  $('status').textContent = text;
}

function controls(enabled) {
  for (const id of ['play','pause','sound','volume']) {
    $(id).disabled = !enabled;
  }
}

function videoId(value) {
  try {
    const u = new URL(value.trim());

    if (u.protocol !== 'https:' ||
        u.username || u.password || u.port) return null;

    let id = '';

    if (u.hostname === 'youtu.be') {
      id = u.pathname.split('/')[1];
    } else if ([
      'youtube.com','www.youtube.com',
      'm.youtube.com','music.youtube.com'
    ].includes(u.hostname)) {
      if (u.pathname === '/watch') {
        id = u.searchParams.get('v');
      } else {
        const parts = u.pathname.split('/');
        if (['shorts','embed','live'].includes(parts[1])) {
          id = parts[2];
        }
      }
    }

    return /^[A-Za-z0-9_-]{11}$/.test(id || '')
      ? id : null;
  } catch (_) {
    return null;
  }
}

function loadApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve,reject)=>{
    const script = document.createElement('script');

    const timer = setTimeout(()=>{
      script.remove();
      reject(new Error('YouTube API timeout.'));
    },15000);

    window.onYouTubeIframeAPIReady = ()=>{
      clearTimeout(timer);
      resolve();
    };

    script.onerror = ()=>{
      clearTimeout(timer);
      script.remove();
      reject(new Error('YouTube API gagal dimuat.'));
    };

    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
  }).catch(err=>{
    apiPromise = null;
    throw err;
  });

  return apiPromise;
}

function destroyPlayer() {
  playerReady = false;
  generation++;
  controls(false);

  if (player) {
    try { player.destroy(); } catch (_) {}
  }

  player = null;
}

async function loadVideo() {
  const id = videoId($('url').value);

  if (!id) {
    return status('Link YouTube tidak valid.');
  }

  $('load').disabled = true;
  destroyPlayer();

  const token = generation;

  $('external').href =
    'https://www.youtube.com/watch?v='+id;

  $('external').hidden = false;

  status('Memuat player...');

  try {
    await loadApi();

    if (token !== generation) return;

    const frame = document.createElement('iframe');

    const params = new URLSearchParams({
      enablejsapi:'1',
      origin:location.origin,
      playsinline:'1',
      autoplay:'0',
      controls:'1'
    });

    frame.src =
      'https://www.youtube.com/embed/'+id+'?'+params;

    frame.id = 'youtube-player';
    frame.title = 'YouTube Music Player';
    frame.allow = 'autoplay; encrypted-media; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy =
      'strict-origin-when-cross-origin';

    $('player-shell').replaceChildren(frame);

    player = new YT.Player(frame,{
      events:{
        onReady(event) {
          if (token !== generation) return;
          controls(true);
          playerReady = true;
          event.target.unMute();
          event.target.setVolume(80);
          $('volume').value = 80;
          $('volume-text').textContent = '80%';
          status('Player siap. Tekan Play pada video.');
        },

        onStateChange(event) {
          if (token !== generation) return;

          const states = {
            '-1':'Siap diputar.',
            '0':'Lagu selesai.',
            '1':'Sedang diputar.',
            '2':'Dijeda.',
            '3':'Buffering...',
            '5':'Tekan Play.'
          };

          status(states[event.data] || 'Player aktif.');
        },

        onAutoplayBlocked() {
          if (token !== generation) return;
          status('Tekan Play langsung pada video.');
        },

        onError(event) {
          if (token !== generation) return;

          const errors = {
            2:'Video ID tidak valid.',
            5:'Pemutaran HTML5 bermasalah.',
            100:'Video privat atau dihapus.',
            101:'Embed dilarang pemilik video.',
            150:'Video tidak mengizinkan embed.',
            153:'Identitas atau referrer ditolak.'
          };

          status(
            (errors[event.data] || 'Pemutaran gagal.')+
            ' Error '+event.data
          );
        }
      }
    });

  } catch (err) {
    status(err.message);
  } finally {
    $('load').disabled = false;
  }
}

$('load').onclick = loadVideo;

$('play').onclick = ()=>{
  player?.unMute();
  player?.playVideo();
};

$('pause').onclick = ()=>{
  player?.pauseVideo();
};

$('sound').onclick = ()=>{
  player?.unMute();

  if (Number($('volume').value)===0) {
    $('volume').value = 80;
  }

  player?.setVolume(Number($('volume').value));

  $('volume-text').textContent =
    $('volume').value+'%';
};

$('volume').oninput = ()=>{
  player?.setVolume(Number($('volume').value));

  $('volume-text').textContent =
    $('volume').value+'%';
};

$('back').onclick = ()=>{
  destroyPlayer();
  location.href = './index.html';
};

document.addEventListener('visibilitychange',()=>{
  if (document.hidden) {
    player?.pauseVideo?.();
  }
});

window.addEventListener('pagehide',destroyPlayer);


// Batch 25.4B - Shared Listening Room

const RADIO_API =
  'https://punkshit-os.eastasia.cloudapp.azure.com';

let joined = false;
let roomState = null;
let roomVideo = null;
let roomTimer = null;
let roomBusy = false;
let roomEpoch = 0;

function sessionData() {
  const data = tg?.initData;

  if (data) {
    try {
      sessionStorage.setItem('psk_tma_init',data);
    } catch (_) {}
    return data;
  }

  try {
    return sessionStorage.getItem('psk_tma_init') || '';
  } catch (_) {
    return '';
  }
}

async function radioRequest(path,body) {
  const data = sessionData();

  if (!data) {
    throw new Error('Buka Radio lewat Telegram.');
  }

  const options = {
    method:body ? 'POST':'GET',
    headers:{Authorization:'tma '+data},
    cache:'no-store',
    credentials:'omit',
    redirect:'error',
    signal:AbortSignal.timeout(10000)
  };

  if (body) {
    options.headers['Content-Type']='application/json';
    options.body=JSON.stringify(body);
  }

  const res = await fetch(RADIO_API+path,options);
  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.error || 'Radio belum tersedia.');
  }

  return result;
}

function roomStatus(text) {
  $('room-status').textContent=text;
}

function updateMode() {
  $('join-room').disabled=joined;
  $('leave-room').disabled=!joined;
  $('load').disabled=joined;
  $('url').disabled=joined;
  $('room-admin').hidden=
    !joined || !roomState?.canControl;
}

async function applyRoom(state) {
  roomState=state;
  updateMode();

  $('room-title').textContent=state.title || '';

  if (!state.videoId || state.status==='idle') {
    if (roomVideo) destroyPlayer();
    roomVideo=null;
    roomStatus('Radio sedang kosong.');
    return;
  }

  roomStatus(
    state.status==='playing'
      ? 'Live Radio · Tekan Play untuk mengaktifkan suara.'
      : 'Radio sedang dijeda.'
  );

  if (roomVideo!==state.videoId) {
    roomVideo=state.videoId;

    $('url').value=
      'https://www.youtube.com/watch?v='+state.videoId;

    await loadVideo();
    updateMode();
    return;
  }

  if (!playerReady || !player) return;

  const localState=player.getPlayerState();
  const localTime=player.getCurrentTime();
  const duration=player.getDuration();
  const target=state.position;

  if (duration>0 && target>=duration) {
    player.pauseVideo();
    roomStatus('Lagu selesai. Menunggu lagu berikutnya.');
    return;
  }

  if (state.status==='paused') {
    if (localState===1) player.pauseVideo();

    if (localState!==3 &&
        Math.abs(localTime-target)>2) {
      player.seekTo(target,true);
    }

    return;
  }

  if (state.status==='playing') {
    if (localState===1 &&
        Math.abs(localTime-target)>4) {
      player.seekTo(target,true);
    }

    if (localState!==1 && localState!==3) {
      if (Math.abs(localTime-target)>4) {
        player.seekTo(target,true);
      }

      player.playVideo();
    }
  }
}

async function syncRoom() {
  if (!joined || roomBusy || document.hidden) return;

  const epoch=roomEpoch;
  roomBusy=true;

  try {
    const state=await radioRequest('/api/radio/room');

    if (joined && epoch===roomEpoch) {
      await applyRoom(state);
    }

  } catch (err) {
    if (joined && epoch===roomEpoch) {
      roomStatus(err.message);
    }
  } finally {
    roomBusy=false;
  }
}

$('join-room').onclick=()=>{
  if (joined) return;
  joined=true;
  roomEpoch++;
  roomVideo=null;
  roomState=null;
  destroyPlayer();
  updateMode();
  roomStatus('Menghubungkan ke radio...');
  syncRoom();
  roomTimer=setInterval(syncRoom,3000);
};

$('leave-room').onclick=()=>{
  joined=false;
  roomEpoch++;
  clearInterval(roomTimer);
  roomState=null;
  roomVideo=null;
  destroyPlayer();
  $('room-title').textContent='';
  roomStatus('Personal Listening Mode');
  updateMode();
};

async function roomControl(action,extra={}) {
  if (!joined || !roomState?.canControl || roomBusy) return;

  const epoch=roomEpoch;
  roomBusy=true;

  try {
    const state=await radioRequest(
      '/api/radio/room/control',{
        action,
        revision:roomState.revision,
        ...extra
      }
    );

    if (joined && epoch===roomEpoch) {
      await applyRoom(state);
    }

  } catch (err) {
    roomStatus(err.message);
  } finally {
    roomBusy=false;
  }
}

$('room-load').onclick=()=>{
  const url=$('room-url').value.trim();

  if (!videoId(url)) {
    return roomStatus('Link YouTube tidak valid.');
  }

  roomControl('load',{url});
};

$('room-play').onclick=()=>roomControl('play');
$('room-pause').onclick=()=>roomControl('pause');

$('room-stop').onclick=()=>{
  if (confirm('Hentikan radio untuk semua member?')) {
    roomControl('stop');
  }
};

document.addEventListener('visibilitychange',()=>{
  if (!document.hidden) syncRoom();
});

window.addEventListener('pagehide',()=>{
  joined=false;
  roomEpoch++;
  clearInterval(roomTimer);
});
