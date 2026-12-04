(function(){
  const P=window.PunkPersonalization;
  if(!P)return;

  const style=document.createElement('style');
  style.id='living-studio-style';

  style.textContent=`
    @keyframes psIdle{
      0%,100%{transform:translateY(0) scale(1)}
      50%{transform:translateY(-1.5px) scale(1.008,.994)}
    }

    @keyframes psReaction{
      0%,100%{transform:translateY(0)}
      25%{transform:translateY(2px) scale(1.035,.97)}
      55%{transform:translateY(-9px) scale(.98,1.02)}
      80%{transform:translateY(1px)}
    }

    @keyframes psBlink{
      0%,94%,100%{transform:scaleY(1)}
      96%,98%{transform:scaleY(.06)}
    }

    @keyframes psShadow{
      0%,100%{transform:scaleX(1);opacity:.6}
      50%{transform:scaleX(.96);opacity:.48}
    }

    @keyframes psEnter{
      from{opacity:0}
      to{opacity:1}
    }

    .ps-p-shell .wd-stage{
      animation:psEnter .22s ease-out;
      cursor:pointer;
      -webkit-tap-highlight-color:transparent;
    }

    .ps-p-shell .wd-stage>svg{
      transform-origin:50% 98%;
      animation:psIdle 3.6s ease-in-out infinite;
    }

    .ps-p-shell .wd-stage>svg[data-reacting]{
      animation:psReaction .55s ease-in-out;
    }

    .ps-p-shell .wd-stage [data-avatar-eye]{
      transform-box:fill-box;
      transform-origin:center;
      animation:psBlink 5.8s infinite;
    }

    .ps-p-shell .wd-platform{
      animation:psShadow 3.6s ease-in-out infinite;
    }

    .ps-p-shell [data-room-stage] [data-living-avatar]{
      transform-box:fill-box;
      transform-origin:center bottom;
      animation:psIdle 3.6s ease-in-out infinite;
    }

    .ps-p-shell [data-room-stage] [data-avatar-eye]{
      transform-box:fill-box;
      transform-origin:center;
      animation:psBlink 5.8s infinite;
    }

    @media(prefers-reduced-motion:reduce){
      .ps-p-shell .wd-stage,
      .ps-p-shell .wd-stage *,
      .ps-p-shell [data-room-stage] *{
        animation:none!important;
      }
    }
  `;

  document.head.appendChild(style);

  document.addEventListener('click',e=>{
    const stage=e.target.closest('.ps-p-shell .wd-stage');

    if(!stage)return;

    const avatar=stage.querySelector(':scope > svg');

    if(!avatar || avatar.hasAttribute('data-reacting')){
      return;
    }

    avatar.setAttribute('data-reacting','1');

    setTimeout(()=>{
      avatar.removeAttribute('data-reacting');
    },580);
  });
})();
