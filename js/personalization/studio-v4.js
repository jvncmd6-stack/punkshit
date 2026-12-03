(function(){
  const P=window.PunkPersonalization;

  P.renderWardrobeThumbnail=function(avatar,category){
    const svg=P.renderAvatar(avatar);

    return svg.replace(
      /viewBox="([\d.\s]+)"/,
      (full,raw)=>{
        const [x,y,w,h]=raw.trim().split(/\s+/).map(Number);

        const crops={
          hair:[.12,0,.76,.48],
          expression:[.18,.12,.64,.38],
          accessory:avatar.accessory==='chain'
            ?[.25,.35,.5,.23]
            :[.08,0,.84,.55],
          top:[.10,.40,.80,.38],
          bottom:[.16,.63,.68,.32],
          shoes:[.16,.82,.68,.18]
        };

        const c=crops[category];
        if(!c)return full;

        return `viewBox="${x+w*c[0]} ${y+h*c[1]} ${w*c[2]} ${h*c[3]}"`;
      }
    );
  };

  P.renderMasterPreview=function(base){
    const gender=base==='female'?'female':'male';

    return `<img
      src="./assets/studio-v4/${gender}.png?v=513"
      alt="Avatar Master V4"
      style="height:94%;width:auto;
        max-width:100%;object-fit:contain;
        image-rendering:pixelated;
        position:relative;z-index:1">`;
  };

  const style=document.createElement('style');
  style.id='studio-v4-layout';

  style.textContent=`
    .ps-p-shell .ps-p-content{
      max-width:620px;
      padding-bottom:150px;
    }

    .ps-p-shell .wd-stage{
      height:230px!important;
      min-height:0;
    }

    .ps-p-shell .wd-stage svg{
      max-height:215px;
      max-width:165px;
    }

    .ps-p-shell .wd-platform{
      bottom:8px;
      left:30%;
      right:30%;
      height:14px;
    }

    .ps-p-shell .wd-tabs{
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:6px;
      overflow:visible;
    }

    .ps-p-shell .wd-tabs button{
      min-width:0;
      padding:9px 4px;
      font-size:11px;
      white-space:normal;
    }

    .ps-p-shell .wd-grid{
      grid-template-columns:repeat(4,minmax(0,1fr));
      gap:6px;
    }

    .ps-p-shell .wd-grid button{
      padding:4px!important;
      border-width:1px;
      border-radius:10px;
    }

    .ps-p-shell .wd-thumb{
      height:76px;
      margin-bottom:4px;
      background:#191e28;
    }

    .ps-p-shell .wd-grid small{
      font-size:9px;
      text-transform:capitalize;
      line-height:1.4;
    }

    .ps-p-shell .ps-p-colors button{
      width:28px;
      height:28px;
      border-radius:9px;
    }

    .ps-p-shell .ps-p-footer{
      background:#20232b;
      padding:12px 14px
        calc(12px + env(safe-area-inset-bottom));
    }

    .ps-p-shell [data-room-preview]{
      margin:10px 0 14px;
    }

    .ps-p-shell [data-room-stage]{
      border-radius:12px;
    }

    .ps-p-shell .ps-p-furniture{
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:8px;
    }

    .ps-p-shell .ps-p-furniture button{
      min-width:0;
      border-radius:12px;
      background:#292e38;
    }

    .ps-p-shell .ps-p-furniture button div{
      height:80px;
    }

    .ps-p-shell .ps-p-grid{
      gap:12px;
    }

    .ps-p-shell [hidden]{
      display:none!important;
    }

    .wd-version{
      display:flex;
      gap:6px;
      margin-bottom:8px;
    }

    .wd-version button{
      flex:1;
    }

    .wd-master-note{
      font-size:11px;
      color:#aeb5c2;
      margin:8px 0;
      line-height:1.5;
    }
  `;

  document.head.appendChild(style);
})();
