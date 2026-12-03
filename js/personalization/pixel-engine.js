(function(){
  const P=window.PunkPersonalization;
  const A=window.PunkPixelAssets;

  if(!P || !A)return;

  const legacy=P.renderAvatar;

  P.renderLegacyAvatar=legacy;

  P.renderAvatar=function(a={}){
    const base=a.base==='female'?'female':'male';

    // Preserve unsupported expressions and special items.
    if(a.expression && a.expression!=='neutral'){
      return legacy.apply(this,arguments);
    }

    if(['shorts','skirt','pleated'].includes(a.bottom)){
      return legacy.apply(this,arguments);
    }

    const keys=[
      'hairback:'+a.hair+':'+a.hairColor,
      'base:'+base+':'+a.skin,
      'bottom:'+a.bottom+':'+a.bottomColor,
      'top:'+a.top+':'+a.topColor,
      'shoes:'+a.shoes+':'+a.shoesColor,
      'hairfront:'+a.hair+':'+a.hairColor,
      'accessory:'+(a.accessory||'none')
    ];

    if(keys.some(k=>!Object.hasOwn(A,k))){
      return legacy.apply(this,arguments);
    }

    const layers=keys.map(k=>
      '<image x="0" y="0" width="96" height="128"'+
      ' style="image-rendering:pixelated"'+
      ' href="'+A[k]+'"/>'
    ).join('');

    return '<svg xmlns="http://www.w3.org/2000/svg"'+
      ' viewBox="0 0 96 128"'+
      ' width="96" height="128"'+
      ' style="width:100%;height:100%;image-rendering:pixelated">'+
      layers+'</svg>';
  };
})();
