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

  return {
    get: function (ep) {
      return request(ep, 'GET');
    },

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
