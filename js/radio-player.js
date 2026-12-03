
'use strict';

const $ = id => document.getElementById(id);
const tg = window.Telegram?.WebApp;

let player = null;
let apiPromise = null;
let generation = 0;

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
