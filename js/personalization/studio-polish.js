(function(){
  if(document.getElementById('pixel-studio-polish'))return;

  const style=document.createElement('style');
  style.id='pixel-studio-polish';

  style.textContent=`
    .ps-p-shell .ps-p-content{
      width:min(100%,680px);
      padding:12px 12px 135px;
    }
    .ps-p-shell .ps-p-header{
      padding:8px 0 12px;
    }
    .ps-p-shell .ps-p-header h2{
      font-size:20px;
    }
    .ps-p-shell .ps-p-footer{
      box-sizing:border-box;
      box-shadow:0 -5px 20px #0003;
      z-index:2000;
    }
    .ps-p-shell .wd-stage{
      height:clamp(235px,42vh,340px);
      background:radial-gradient(
        ellipse at center,#414b60,#222633
      );
    }
    .ps-p-shell .wd-stage svg{
      width:100%;
      max-height:95%;
      image-rendering:pixelated;
    }
    .ps-p-shell .wd-grid button{
      border:1px solid #ffffff0c;
      background:#292d38;
    }
    .ps-p-shell .wd-grid button[data-active="1"]{
      border:2px solid #bdd96a;
      background:#3c4932;
      color:#f7f7f4;
    }
    .ps-p-shell .wd-tabs{
      scrollbar-width:none;
    }
    .ps-p-shell .ps-p-panel{
      margin:8px 0;
    }
    .ps-p-shell .ps-p-grid{
      gap:8px;
    }
    .ps-p-shell .ps-p-grid label{
      align-content:start;
    }
    .ps-p-shell [data-room-stage]{
      box-shadow:inset 0 0 0 1px #ffffff20;
    }
    .ps-p-shell .ps-p-furniture button div{
      height:94px;
    }
    .ps-p-shell .ps-p-furniture button{
      padding:8px;
    }
    .ps-p-shell [data-studio-extras]{
      margin-top:18px;
      scroll-margin-top:12px;
    }
    @media(max-width:360px){
      .ps-p-shell .wd-thumb{
        height:82px;
      }
      .ps-p-shell .ps-p-content{
        padding-left:8px;
        padding-right:8px;
      }
    }
  `;

  document.head.appendChild(style);
})();
