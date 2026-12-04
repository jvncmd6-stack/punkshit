(function(){
  const esc=window.PunkCore.esc;

  const labels={
    pending:'Menunggu review',
    approved:'Terpublikasi',
    rejected:'Ditangguhkan',
    withdrawn:'Ditarik'
  };

  function card(item,mode,uid,staff){
    const mine=item.authorId===uid;

    return `
      <article class="sw-card">
        <div class="sw-art">
          <img data-sw-image="${esc(item.id)}"
            alt="${esc(item.title)}">

          ${item.featured?`
            <span class="sw-featured">Editor's pick</span>
          `:''}
        </div>

        <div class="sw-card-body">
          <small class="sw-category">
            ${esc(item.category)}
          </small>

          <h3>${esc(item.title)}</h3>

          <button class="sw-author"
            data-sw-portfolio="${esc(item.authorId)}">
            ${esc(item.author)}
          </button>

          ${item.caption?`
            <p>${esc(item.caption)}</p>
          `:''}

          ${mine?`
            <small>${esc(labels[item.status]||item.status)}</small>
            ${item.reviewNote?`
              <p class="sw-note">${esc(item.reviewNote)}</p>
            `:''}
          `:''}

          <div class="sw-card-actions">
            ${item.status==='approved'?`
              <button data-sw-like="${esc(item.id)}"
                data-value="${item.liked?'0':'1'}"
                ${mine?'disabled':''}
                aria-pressed="${item.liked}">
                <svg viewBox="0 0 24 24"
                  width="18" height="18"
                  fill="${item.liked?'currentColor':'none'}"
                  stroke="currentColor"
                  stroke-width="1.5">
                  <path d="M20.8 8.5c0 4.5-8.8 10-8.8 10
                    S3.2 13 3.2 8.5a4.8 4.8 0 0 1 8.8-2.6
                    4.8 4.8 0 0 1 8.8 2.6Z"/>
                </svg>
                ${Number(item.likes)||0}
              </button>

              <button data-sw-share="${esc(item.id)}">
                Share
              </button>

              ${!mine?`
                <button data-sw-report="${esc(item.id)}">
                  Laporkan
                </button>
              `:''}
            `:''}

            ${mine?`
              <button data-sw-withdraw="${esc(item.id)}">
                Tarik karya
              </button>
            `:''}

            ${staff&&!mine&&item.status==='approved'?`
              <button data-sw-review="feature"
                data-id="${esc(item.id)}"
                data-value="${item.featured?'0':'1'}">
                ${item.featured?'Unfeature':'Spotlight'}
              </button>
            `:''}
          </div>

          ${mode==='moderation'&&!mine&&item.status==='pending'?`
            <div class="sw-review-actions">
              <button data-sw-review="approve"
                data-id="${esc(item.id)}">Setujui</button>

              <button data-sw-review="reject"
                data-id="${esc(item.id)}">Tolak</button>
            </div>
          `:''}
        </div>
      </article>`;
  }

  function reports(items){
    return items.map(r=>`
      <article class="sw-report">
        <strong>${esc(r.title)}</strong>
        <small>${esc(r.reason)} · ${esc(r.workStatus)}</small>
        <p>${esc(r.detail||'Tidak ada catatan.')}</p>

        ${r.workStatus!=='withdrawn'?`
          <button data-sw-inspect="${esc(r.workId)}">
            Lihat gambar
          </button>
        `:''}

        <div class="sw-review-actions">
          <button data-sw-resolve="dismiss"
            data-id="${Number(r.id)}">Abaikan</button>

          <button data-sw-resolve="takedown"
            data-id="${Number(r.id)}">Takedown</button>
        </div>
      </article>
    `).join('');
  }

  window.PunkShowcaseCards={card,reports};
})();
