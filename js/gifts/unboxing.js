(function(){
  const C=window.PunkCore;
  const esc=C.esc;

  function packageArt(wrap){
    const color=/^#[a-f0-9]{6}$/i.test(wrap?.color)
      ?wrap.color:'#b69b7c';

    const ribbon=/^#[a-f0-9]{6}$/i.test(wrap?.ribbon)
      ?wrap.ribbon:'#a7c9bf';

    return `<svg viewBox="0 0 240 220"
      aria-hidden="true">
      <ellipse cx="120" cy="192" rx="72" ry="10"
        fill="#000" opacity=".17"/>
      <g class="gift-box-base">
        <path d="M55 92L120 115L185 92V174L120 199L55 174Z"
          fill="${color}"/>
        <path d="M120 115L185 92V174L120 199Z"
          fill="#000" opacity=".15"/>
        <path d="M55 92L120 70L185 92L120 115Z"
          fill="#514638"/>
        <path d="M110 113H130V195L120 199L110 195Z"
          fill="${ribbon}"/>
      </g>
      <g class="gift-box-lid">
        <path d="M47 78L120 54L193 78L120 103Z"
          fill="${color}"/>
        <path d="M47 78V99L120 124V103Z"
          fill="${color}" stroke="#0002"/>
        <path d="M120 103L193 78V99L120 124Z"
          fill="#000" opacity=".17"/>
        <path d="M110 57L130 57V100L120 104L110 100Z"
          fill="${ribbon}"/>
        <path d="M120 78Q66 24 72 56Q80 86 120 78Q169 24 174 52Q176 80 120 78Z"
          fill="${ribbon}" stroke="#0002"/>
        <ellipse cx="120" cy="78" rx="12" ry="8"
          fill="${ribbon}"/>
      </g>
    </svg>`;
  }

  function visual(item){
    return `<img src="./${esc(item.imageUrl)}?v=22004"
      alt="${esc(item.name)}"
      draggable="false">`;
  }

  function reveal(container,delivery){
    container.dataset.effect=delivery.item.effect;

    container.innerHTML=`
      <div class="gs-reveal-art">
        <div class="gs-halo"></div>
        ${visual(delivery.item)}
        <div class="gs-particles">
          ${Array.from({length:12},(_,i)=>`
            <i style="--i:${i}"></i>
          `).join('')}
        </div>
      </div>
      <div class="gs-reveal-copy">
        <h2>${esc(delivery.item.name)}</h2>
        <p>Dari ${esc(delivery.peer.name)}</p>
        ${delivery.message?`
          <blockquote>${esc(delivery.message)}</blockquote>
        `:''}
        <small>Hadiah masuk ke koleksi lu.</small>
      </div>`;
  }

  window.PunkGiftArt={
    packageArt,visual,reveal
  };
})();
