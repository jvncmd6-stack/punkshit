(function(){
  const esc=window.PunkCore.esc;

  function render(item,pairs){
    const active=pairs.find(p=>
      Number(p.legacyPairId)===Number(item.pairId)
    );

    if(active){
      return `<section class="sr-restored">
        <strong>${esc(active.petName)}</strong>
        <div class="sr-restored-stats">
          <span>
            <b>${Number(active.streak)||0}</b>
            Hari streak
          </span>
          <span>
            <b>${Number(active.xp)||0}</b>
            Total XP
          </span>
        </div>
        <small>Progres berhasil dipulihkan.</small>
      </section>`;
    }

    if(item.status!=='approved')return '';

    return `<button class="sr-primary"
      data-sr-activate="${Number(item.pairId)}">
      Pulihkan Spark
    </button>`;
  }

  window.PunkSparkRestoredCard={render};
})();
