(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  var pollTimer = null;

  function cleanUsn(v) {
    return String(v || '').trim().replace(/^@+/, '').toLowerCase();
  }

  function getApiBase() {
    var u = '';
    try {
      u =
        (window.PUNK_CONFIG && window.PUNK_CONFIG.API_URL) ||
        localStorage.getItem('psk_api_url') ||
        '';
    } catch (e) {}
    return String(u || '').replace(/\/+$/, '');
  }

  function getInitData() {
    return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
  }

  function buildUserPayload() {
    var tgUser =
      (window.Telegram &&
        window.Telegram.WebApp &&
        window.Telegram.WebApp.initDataUnsafe &&
        window.Telegram.WebApp.initDataUnsafe.user) ||
      {};
    var u = S.user || {};
    var usn = cleanUsn(u.username || u.usn || u.tg_username || tgUser.username);
    var buddy = u.sparkBuddy || null;
    var buddies = Array.isArray(u.sparkBuddies) ? u.sparkBuddies : (buddy ? [buddy] : []);

    var primaryBuddy = buddies[0] || null;
    return {
      id: u.id || u.telegram_id || tgUser.id || null,
      username: usn,
      name: u.name || tgUser.first_name || usn || 'Warga',
      rank: u.rank || u.role || 'Warga Markas',
      sparkBuddy: primaryBuddy,
      sparkBuddies: buddies
    };
  }

  function resolveMembersList() {
    var directory = window.PunkMemberDirectory;
    var raw = directory?.loaded
      ? directory.items
      : (S.onlineUsers || []);
    return (Array.isArray(raw) ? raw : Object.values(raw || []))
      .map(function (m) {
        return {
          id: m.id || m.telegram_id || null,
          username: cleanUsn(m.username || m.usn || m.tg_username),
          name: m.name || m.first_name || '',
          rank: m.rank || m.role || m.title || 'Warga Markas'
        };
      })
      .filter(function (m) {
        return !!m.username;
      });
  }

  async function syncSparkData() {
    var frame = document.getElementById('spark-frame');
    if (!frame || !frame.contentWindow) return;
    try {
      var userPayload = buildUserPayload();
      var owner = String(userPayload.id||"");
      var current = function(){return owner===String(buildUserPayload().id||"")&&document.getElementById("spark-frame")===frame};
      var list = resolveMembersList();

      if (userPayload.username && API && typeof API.get === 'function') {
        var stData = await API.get(
          '/api/spark/status?username=' + encodeURIComponent(userPayload.username) + '&_t=' + Date.now()
        );
        if(!current())return;
        if (stData && typeof stData === 'object') {
          if ('sparkBuddies' in stData && S.user) S.user.sparkBuddies = stData.sparkBuddies || [];
          if ('sparkBuddy' in stData && S.user) S.user.sparkBuddy = stData.sparkBuddy || null;
          userPayload = buildUserPayload();
        }
      }


      if(!current())return;
      frame.contentWindow.postMessage(
        {
          type: 'PUNK_SYNC',
          apiBase: getApiBase(),
          initData: getInitData(),
          user: userPayload,
          members: list
        },
        window.location.origin
      );
    } catch (e) {}
  }

  async function forwardSparkAction(data) {
    var me = buildUserPayload();
    if (!API || typeof API.post !== 'function') return;

    var payload = Object.assign({}, data, {
      fromUsername: data.fromUsername || me.username,
      byUsername: me.username,
      actorId: me.id,
      actorName: me.name
    });

    try {
      var resp = await API.post('/api/spark/action', payload);
      if (resp) {
        if (!resp.ok && resp.message && C.notify) {
          C.notify('PUNKSHIT', 'Info Spark', resp.message);
        }
        if (S.user) {
          if ('sparkBuddies' in resp) S.user.sparkBuddies = resp.sparkBuddies || [];
          if ('sparkBuddy' in resp) S.user.sparkBuddy = resp.sparkBuddy || null;
        }
        syncSparkData();
      }
    } catch (err) {
      if (C.notify) {
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message || 'Gagal menghubungi server.');
      }
      syncSparkData();
    }
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(function () {
      var frame = document.getElementById('spark-frame');
      if (!frame) {
        stopPolling();
        return;
      }
      syncSparkData();
    }, 4000);
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function renderSparkApp() {
    requestAnimationFrame(function () {
      var lt = document.getElementById('lt');
      var sc = document.getElementById('sc');
      var bd = document.getElementById('bd');
      var nav = document.getElementById('nav');

      if (lt) lt.style.display = 'none';

      var topOffset = 94;
      if (nav) {
        var rect = nav.getBoundingClientRect();
        var parentRect = nav.offsetParent ? nav.offsetParent.getBoundingClientRect() : { top: 0 };
        var calc = Math.round(rect.bottom - parentRect.top);
        if (calc > 40) topOffset = calc;
      }

      if (sc) {
        sc.style.padding = '0';
        sc.style.overflow = 'hidden';
      }
      if (bd) {
        bd.style.paddingTop = topOffset + 'px';
        bd.style.height = '100%';
        bd.style.boxSizing = 'border-box';
      }

      var frame = document.getElementById('spark-frame');
      if (frame) {
        frame.onload = syncSparkData;
        syncSparkData();
        startPolling();
      }
    });

    var me = buildUserPayload();
    var apiBase = getApiBase();
    var initData = getInitData();
    var focus=window.sparkFocus53;window.sparkFocus53=null;
    var qs =
      '?v=6101&_ts=' + Date.now() +
      (me.username ? '&usn=' + encodeURIComponent(me.username) : '') +
      (apiBase ? '&api=' + encodeURIComponent(apiBase) : '') +
      (focus?.owner===String(S.user?.id)&&/^[a-z0-9_]{1,32}$/i.test(focus.peer)?'&ideas='+encodeURIComponent(focus.peer):'');

    return (
      '<iframe id="spark-frame" src="./spark.html' + qs + '" ' +
        'allow="web-share; clipboard-write" ' +
        'style="width:100%;height:100%;border:0;display:block;background:#07070b">' +
      '</iframe>'
    );
  }

  if (!window.__punkSparkBound) {
    window.__punkSparkBound = true;

    window.addEventListener('message', function (ev) {
      if (ev.origin !== window.location.origin) return;
      var trustedFrame = document.getElementById('spark-frame');
      if (!trustedFrame || ev.source !== trustedFrame.contentWindow) return;
      var d = ev.data;
      if (!d || typeof d !== 'object') return;
      if(d.type==='DUO_V4'&&d.game==='tandem'&&/^[a-z0-9_]{1,32}$/i.test(d.peer)){window.tandem51?.('',d.peer);return;}
      if(d.type==='DUO_V4'&&['duel','sync'].includes(d.game)&&/^[a-z0-9_]{1,32}$/i.test(d.peer)){
        window.inviteDuo4?.(d.game,d.peer);return;
      }
      if (d.type === 'SPARK_REQUEST_SYNC') {
        syncSparkData();
      } else if (
        ['SPARK_INVITE_SEND', 'SPARK_INVITE_ACCEPT', 'SPARK_INVITE_DECLINE', 'SPARK_INVITE_CANCEL', 'SPARK_UNPAIR'].indexOf(
          d.type
        ) !== -1
      ) {
        if (!d._directHandled) {
          forwardSparkAction(d);
        }
      }
    });

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act="close"], [data-act="app"]');
      if (!btn) return;
      stopPolling();
      var lt = document.getElementById('lt');
      var sc = document.getElementById('sc');
      var bd = document.getElementById('bd');
      if (lt) lt.style.display = '';
      if (sc) {
        sc.style.padding = '';
        sc.style.overflow = '';
      }
      if (bd) {
        bd.style.paddingTop = '';
        bd.style.height = '';
        bd.style.boxSizing = '';
      }
    });
  }

  C.Views.spark = renderSparkApp;
})();
