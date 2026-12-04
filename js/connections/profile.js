(function(){
  const C=window.PunkCore;
  const esc=C.esc;

  function date(t){
    return new Intl.DateTimeFormat('id-ID',{
      timeZone:'Asia/Jakarta',
      day:'numeric',month:'long',year:'numeric'
    }).format(new Date(t));
  }

  function profile(data,member){
    const item=data.connection;
    const peer=item.peer;
    const best=item.bestie;

    const days=Math.max(
      0,Math.floor(
        (Date.now()-item.connectedAt)/86400000
      )
    );

    const names={
      letter:'Surat dibuka',
      gift:'Hadiah dibuka',
      photo:'Undangan foto disetujui',
      visit:'Undangan kunjungan disetujui'
    };

    return `
      <button class="cn-back" data-cn-back>Kembali</button>

      <section class="cn-relationship">
        <div class="cn-pair">
          ${C.renderAvatar(C.S.user,'mini')}
          <svg width="30" height="30" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="1.25">
            <path d="M10 13a4 4 0 0 0 6 .4l4-4a4 4 0 0 0-6-6l-2 2
              M14 11a4 4 0 0 0-6-.4l-4 4a4 4 0 0 0 6 6l2-2"/>
          </svg>
          ${C.renderAvatar(member||peer,'mini')}
        </div>

        <span class="cn-eyebrow">
          ${best?.status==='accepted'?'BESTIE':'FRIENDSHIP'}
        </span>

        <h2>${esc(peer.name)}</h2>

        <p>Terhubung selama ${days} hari</p>
        <small>Sejak ${esc(date(item.connectedAt))}</small>
      </section>

      <div class="cn-quick">
        ${[
          ['gift','Hadiah'],
          ['letter','Surat'],
          ['social','Interaksi']
        ].map(([id,label])=>`
          <button data-cn-open="${id}"
            data-peer="${esc(peer.id)}">
            ${label}
          </button>`).join('')}
      </div>

      <section class="cn-section">
        <label class="cn-setting">
          <span>
            <strong>Close Friend</strong>
            <small>Hanya terlihat oleh lu.</small>
          </span>
          <input type="checkbox" data-cn-close-friend
            data-peer="${esc(peer.id)}"
            ${item.closeFriend?'checked':''}>
        </label>

        ${best?.status==='accepted'?`
          <button class="cn-secondary"
            data-cn-bestie="remove"
            data-peer="${esc(peer.id)}">
            Akhiri status Bestie
          </button>
        `:best?.status==='pending'?`
          <p class="cn-note">Permintaan Bestie
            ${best.direction==='incoming'
              ?'dari teman lu.':'menunggu persetujuan.'}
          </p>
          <div class="cn-quick">
            ${best.direction==='incoming'?`
              <button data-cn-bestie="accept"
                data-peer="${esc(peer.id)}">Terima</button>
              <button data-cn-bestie="decline"
                data-peer="${esc(peer.id)}">Tolak</button>
            `:`
              <button data-cn-bestie="remove"
                data-peer="${esc(peer.id)}">Batalkan</button>
            `}
          </div>
        `:`
          <button class="cn-primary"
            data-cn-bestie="request"
            data-peer="${esc(peer.id)}">Ajukan Bestie</button>
        `}
      </section>

      <section class="cn-section">
        <h3>Shared Moments</h3>
        <div class="cn-timeline">
          ${data.moments.items.map(m=>`
            <div class="cn-moment">
              <i></i>
              <div>
                <strong>${esc(names[m.kind]||'Interaksi')}</strong>
                <small>${esc(date(m.timestamp))}</small>
              </div>
            </div>`).join('')||
            '<p class="cn-note">Belum ada momen bersama.</p>'}
        </div>
        ${data.moments.limited?`
          <p class="cn-note">Menampilkan hingga 100 momen terbaru.</p>
        `:''}
      </section>

      <details class="cn-section">
        <summary>Kelola hubungan</summary>

        <button class="cn-secondary"
          data-cn-decision="remove"
          data-peer="${esc(peer.id)}">
          Hapus pertemanan
        </button>

        <button class="cn-secondary cn-danger"
          data-cn-block="1"
          data-peer="${esc(peer.id)}">
          Blokir Connections
        </button>
      </details>`;
  }

  window.PunkConnectionProfile={render:profile};
})();
