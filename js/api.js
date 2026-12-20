window.PunkAPI = (function () {
  'use strict';

  var CFG = window.PUNK_CONFIG;
  var pending = 0;
  var connectionState = '';

  function getBaseUrl() {
    return String(CFG.API_URL || '').replace(/\/+$/, '');
  }

  function getInitData() {
    var tg = window.Telegram && window.Telegram.WebApp;
    var data = (tg && tg.initData) || '';

    if (data) {
      try {
        sessionStorage.setItem('psk_tma_init', data);
      } catch (e) {}

      return data;
    }

    try {
      var hash = new URLSearchParams(
        window.location.hash.replace(/^#/, '')
      );

      var query = new URLSearchParams(
        window.location.search
      );

      var fallback =
        hash.get('tgWebAppData') ||
        query.get('tgWebAppData') ||
        '';

      if (fallback) {
        sessionStorage.setItem('psk_tma_init', fallback);
        return fallback;
      }

      return sessionStorage.getItem('psk_tma_init') || '';
    } catch (e) {
      return '';
    }
  }

  function setSyncStatus(state) {
    var dot = document.getElementById('sync-dot');

    if (!dot) return;

    dot.style.removeProperty('background');
    dot.classList.remove('ok', 'err');

    if (state) dot.classList.add(state);

    dot.title = state === 'ok'
      ? 'Terhubung'
      : state === 'err'
        ? 'Koneksi terganggu'
        : 'Menghubungkan';
  }

  function assetUrl(value) {
    if (!value) return '';

    var source = String(value).trim();

    if (!source) return '';

    if (/^(https?:|data:|blob:)/i.test(source)) {
      return source;
    }

    if (/^[a-z][a-z0-9+.-]*:/i.test(source)) {
      return '';
    }

    return getBaseUrl() + '/' +
      source.replace(/^\/+/, '');
  }

  function buildEndpoint(endpoint) {
    var source = String(endpoint || '');

    if (/^[a-z][a-z0-9+.-]*:/i.test(source) ||
        source.startsWith('//') ||
        source.includes('\\')) {
      throw new Error('Alamat request tidak valid.');
    }

    var base = new URL(getBaseUrl());

    var url = new URL(
      '/' + source.replace(/^\/+/, ''),
      base
    );

    if (url.origin !== base.origin) {
      throw new Error('Alamat request tidak valid.');
    }

    return url.href;
  }

  function createError(message, status, code) {
    var error = new Error(message);

    error.status = status || 0;
    error.code = code || 'API_ERROR';

    return error;
  }

  async function request(endpoint, method, body, multipart) {
    if(method!=='GET')reads47.clear();
    var initData = getInitData();

    if (!initData) {
      throw createError(
        'Buka Punkshit OS lewat Telegram dulu, ya.',
        401,
        'NO_SESSION'
      );
    }

    var url = buildEndpoint(endpoint);
    var controller = new AbortController();

    var timeout = setTimeout(function () {
      controller.abort();
    }, multipart ? 90000 : 20000);

    pending += 1;

    if (pending === 1) {
      setSyncStatus('');
    }

    try {
      var options = {
        method: method || 'GET',
        headers: {
          Authorization: 'tma ' + initData
        },
        signal: controller.signal,
        cache: 'no-store',
        redirect: 'error',
        credentials: 'omit'
      };

      if (body !== undefined) {
        if (multipart) {
          options.body = body;
        } else {
          options.headers['Content-Type'] =
            'application/json';

          options.body = JSON.stringify(body);
        }
      }

      var response = await fetch(url, options);

      connectionState =
        response.status >= 500 ? 'err' : 'ok';

      var text = await response.text();
      var data = {};

      if (text.trim()) {
        try {
          data = JSON.parse(text);
        } catch (e) {
          if (response.ok) {
            throw createError(
              'Respons server belum bisa dibaca.',
              response.status,
              'INVALID_RESPONSE'
            );
          }
        }
      } else if (
        response.ok && response.status !== 204
      ) {
        throw createError(
          'Respons server kosong.',
          response.status,
          'INVALID_RESPONSE'
        );
      }

      if (!response.ok) {
        var message = 'Permintaan belum berhasil.';

        if (response.status === 401) {
          message =
            'Sesi lu perlu diperbarui. Buka ulang lewat Telegram.';
        } else if (response.status >= 500) {
          message =
            'Markas lagi ada gangguan. Coba lagi nanti.';
        } else if (data && typeof data.error === 'string') {
          message = data.error;
        } else if (response.status === 403) {
          message = 'Lu belum punya akses ke bagian ini.';
        } else if (response.status === 429) {
          message = 'Kebanyakan request. Coba lagi sebentar.';
        }

        throw createError(message, response.status);
      }

      if (!data || typeof data !== 'object') {
        throw createError(
          'Respons server tidak valid.',
          response.status,
          'INVALID_RESPONSE'
        );
      }

      if(method!=='GET')reads47.clear();
      return data;

    } catch (error) {
      if (error.name === 'AbortError') {
        connectionState = 'err';

        throw createError(
          'Koneksi kelamaan. Coba cek lagi nanti.',
          0,
          'TIMEOUT'
        );
      }

      if (error.code === 'INVALID_RESPONSE') {
        connectionState = 'err';
        throw error;
      }

      if (error instanceof TypeError) {
        connectionState = 'err';

        throw createError(
          'Markas lagi susah diakses. Cek koneksi lu.',
          0,
          'NETWORK_ERROR'
        );
      }

      throw error;

    } finally {
      clearTimeout(timeout);

      pending = Math.max(0, pending - 1);

      if (!pending) {
        setSyncStatus(connectionState);
      }
    }
  }

  function upload(endpoint, formData) {
    if (!(formData instanceof FormData)) {
      return Promise.reject(
        new Error('File upload tidak valid.')
      );
    }

    return request(endpoint, 'POST', formData, true);
  }

  const reads47=new Map();
  let session47='', uid47;
  function get47(ep){
    const ttl={'/api/rules-help':20000,'/api/community/events':5000,
      '/api/members/directory':0,'/api/community45/notices':0,'/api/members/inbox-summary':0};
    if(!Object.prototype.hasOwnProperty.call(ttl,ep))return request(ep,'GET');
    const user=window.PunkCore?.S?.user?.id, auth=getInitData();
    if(user!==uid47||auth!==session47){reads47.clear();uid47=user;session47=auth}
    let row=reads47.get(ep);
    if(!row||row.until<=Date.now()){
      row={until:Infinity};
      reads47.set(ep,row);
      const drop=()=>{if(reads47.get(ep)===row)reads47.delete(ep)};
      row.promise=request(ep,'GET').then(data=>{
        if(ttl[ep])row.until=Date.now()+ttl[ep];else drop();
        return data;
      },err=>{drop();throw err});
    }
    return row.promise.then(data=>JSON.parse(JSON.stringify(data)));
  }
  async function live47(signal,pulse){
    const auth=getInitData();
    if(!auth)return;
    const r=await fetch(buildEndpoint('/api/system47/live'),{
      headers:{Authorization:'tma '+auth,Accept:'text/event-stream'},signal,
      cache:'no-store',credentials:'omit',redirect:'error'
    });
    if(!r.ok||!r.body?.getReader||!r.headers.get('content-type')?.startsWith('text/event-stream'))return;
    const reader=r.body.getReader(),decoder=new TextDecoder();
    let buf='';
    try{
      while(!signal.aborted){
        const {value,done}=await reader.read();
        if(done)break;
        pulse('tick');
        buf+=decoder.decode(value,{stream:true});
        const parts=buf.split('\n\n');buf=parts.pop();
        if(buf.length>1024)break;
        for(const frame of parts)if(/^data: (ready|refresh)$/.test(frame))pulse(frame.slice(6));
      }
    }finally{await reader.cancel()}
  }
  return {
    live47, get:get47,

    post: function (ep, body) {
      return request(ep, 'POST', body);
    },

    patch: function (ep, body) {
      return request(ep, 'PATCH', body);
    },

    del: function (ep) {
      return request(ep, 'DELETE');
    },

    upload: upload,
    assetUrl: assetUrl
  };
})();
