(function(){
  'use strict';

  const C=window.PunkCore;

  if(!C)return;

  const message=
    'Spark sedang dalam pemeliharaan identitas. '+
    'Pasangan, streak, XP dan riwayat lama tetap disimpan.';

  function open(){
    C.sheet(`
      <section class="spark-maintenance-view">
        <div class="spark-maintenance-icon">
          <svg viewBox="0 0 48 48" width="48"
            height="48" fill="none"
            stroke="currentColor" stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">
            <path d="M24 5C28 15 39 20 39 31
              A15 15 0 0 1 9 31
              C9 23 15 20 17 13
              L22 23Z"/>
            <path d="M24 29v5M24 39h.01"/>
          </svg>
        </div>

        <small>SPARK BUDDIES</small>

        <h2>Sementara istirahat.</h2>

        <p>${message}</p>

        <div class="spark-maintenance-detail">
          <strong>Riwayat tetap tersimpan</strong>
          <span>
            Spark akan tersedia kembali setelah
            proses pengamanan identitas selesai.
          </span>
        </div>
      <button type="button" class="btn b2"
        data-open-spark-recovery>
        Pemulihan Spark
      </button>


        <button type="button" class="btn"
          data-act="shut">
          Kembali
        </button>
      </section>
    `);

    window.PunkNavigation?.refresh();
  }

  // Preserve launcher navigation without invoking
  // legacy Spark polling or mutation requests.
  C.Views.spark=function(){
    return `
      <section class="spark-maintenance-view">
        <small>SPARK BUDDIES</small>

        <h2>Bring back your Spark.</h2>

        <p>
          Pulihkan api lama lu bersama partner.
          Streak, XP dan penampilan sebelumnya
          tetap tersimpan.
        </p>

        <button type="button" class="btn"
          data-open-spark-recovery>
          Buka Spark
        </button>

        <button type="button" class="btn b2"
          data-lp-companion-settings>
          Spark Companion
        </button>

        <small>
          Pasangan yang sudah disahkan dapat
          melanjutkan progres melalui Spark V2.
        </small>
      </section>`;
  };

  // Entry point used by the Evolution shortcut.
  if(window.PunkSparkEvolution){
    window.PunkSparkEvolution.open=open;
  }

  window.PunkSparkMaintenance={open};

  document.addEventListener('click',e=>{
    const b=e.target.closest(
      '[data-open-spark-activity]'
    );

    if(!b)return;

    e.preventDefault();
    e.stopImmediatePropagation();

    open();
  },true);
})();
