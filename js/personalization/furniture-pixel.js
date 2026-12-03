(function(){
  const P=window.PunkPersonalization;
  const A=window.PunkFurnitureAssets;
  const legacy=P.renderFurniture;

  P.renderFurniture=function(type){
    if(!Object.hasOwn(A,type)){
      return legacy(type);
    }

    const a=A[type];

    return `<svg xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 ${a.w} ${a.h}"
      preserveAspectRatio="xMidYMax meet"
      style="display:block;width:100%;height:100%;
        image-rendering:pixelated">
      <image width="${a.w}" height="${a.h}"
        href="${a.src}"
        style="image-rendering:pixelated"/>
    </svg>`;
  };
})();
