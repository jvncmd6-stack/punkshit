(function(){
  const P=window.PunkPersonalization;
  const L=window.PunkAvatarV4Layers;

  if(!P || !L){
    throw new Error('Avatar V4 engine not loaded');
  }

  P.renderAvatar=function(a={}){
    return '<svg xmlns="http://www.w3.org/2000/svg"'+
      ' viewBox="0 0 96 128"'+
      ' width="96" height="128"'+
      ' shape-rendering="geometricPrecision"'+
      ' style="width:100%;height:100%;image-rendering:auto">'+
      L.render(a)+'</svg>';
  };
})();
