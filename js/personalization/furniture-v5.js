(function(){
  const P=window.PunkPersonalization;
  const A=window.PunkFurnitureV5;
  const previous=P.renderFurniture;

  let sequence=0;

  P.renderFurniture=function(type){
    if(!Object.hasOwn(A,type)){
      return previous(type);
    }

    const asset=A[type];
    const prefix='furniture5_'+(++sequence)+'_';

    return `<svg xmlns="http://www.w3.org/2000/svg"
      viewBox="${asset.viewBox}"
      preserveAspectRatio="xMidYMax meet"
      shape-rendering="geometricPrecision"
      style="display:block;width:100%;height:100%;
      image-rendering:auto">
      ${asset.art.replaceAll('FV5_',prefix)}
    </svg>`;
  };
})();
