(function(){
  'use strict';

  const C=window.PunkCore;
  const P=window.PunkPersonalization;

  if(!C)return;

  function open(){
    C.sheet(`
      <section class="lp-customizer">
        <h2>Personalisasi profil</h2>
        <p>Atur identitas dan tampilan Punk ID lu.</p>

        <button data-act="pid-edit">
          <strong>Identitas & soundtrack</strong>
          <small>Nama, bio, banner dan Spotify</small>
        </button>

        <button data-act="pid-titles-sheet">
          <strong>Label profil</strong>
          <small>Level dan koleksi pencapaian</small>
        </button>

        <button data-act="pid-presence-sheet">
          <strong>Status aktivitas</strong>
          <small>Aktivitas lu sekarang</small>
        </button>

        <button data-lp-collection>
          <strong>Border & koleksi</strong>
          <small>Gift, dekorasi dan desain kartu</small>
        </button>


        <button data-open-profile-cosmetics>
          <strong>Dekorasi & emote</strong>
          <small>Atur karakter dan koleksi profil</small>
        </button>

        <button data-living-avatar-toggle>
          <strong>Avatar di profil</strong>
          <small>Aktifkan atau sembunyikan karakter publik</small>
        </button>

        <button data-lp-avatar>
          <strong>Avatar virtual</strong>
          <small>Buka Personal Studio</small>
        </button>

        <button data-lp-companion-settings>
          <strong>Spark Companion</strong>
          <small>Atur karakter api di profil</small>
        </button>

        <button data-act="pid-sync-tele">
          <strong>Sinkron foto</strong>
          <small>Perbarui foto Telegram</small>
        </button>

        <button data-act="pid-copy-id">
          <strong>Salin Punk ID</strong>
          <small>Salin identitas member</small>
        </button>
      </section>
    `);
  }

  document.addEventListener('click',event=>{
    const target=event.target;

    if(target.closest('[data-lp-customize]')){
      open();
      return;
    }

    if(target.closest('[data-lp-collection]')){
      C.shut();

      const collection=document.querySelector(
        '#av .lp-collection'
      );

      if(collection){
        collection.open=true;
        collection.scrollIntoView({
          block:'start',
          behavior:'smooth'
        });
      }

      return;
    }

    if(target.closest('[data-lp-avatar]')){
      if(!P?.openStudio){
        C.notify(
          'Personal Studio','Info',
          'Studio belum dapat dibuka.'
        );
        return;
      }

      C.shut();
      P.openStudio();
    }
  });
})();
