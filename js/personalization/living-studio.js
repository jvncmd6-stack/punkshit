(function(){
  const P=window.PunkPersonalization;
  if(!P)return;

  const style=document.createElement('style');
  style.id='living-studio-style';

  style.textContent=`
    @keyframes psIdle{
      0%,100%{transform:translateY(0)}
      50%{transform:translateY(-.65px)}
    }

    @keyframes psReaction{
      0%,100%{transform:translateY(0)}
      28%{transform:translateY(-1.2px) rotate(-1deg)}
      68%{transform:translateY(-.4px) rotate(.45deg)}
    }

    @keyframes psBlink{
      0%,32%,35%,78%,81%,100%{
        transform:scaleY(1)
      }
      33.5%,79.5%{
        transform:scaleY(.08)
      }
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
      animation:psIdle 4.8s ease-in-out infinite;
    }

    .ps-p-shell .wd-stage>svg[data-reacting]{
      animation:psReaction .55s ease-in-out;
    }

    .ps-p-shell .wd-stage [data-avatar-eye]{
      transform-box:fill-box;
      transform-origin:center;
      animation:psBlink 9.7s infinite;
    }

    .ps-p-shell .wd-platform{
      animation:psShadow 4.8s ease-in-out infinite;
    }

    .ps-p-shell [data-room-stage] [data-living-avatar]{
      transform-box:fill-box;
      transform-origin:center bottom;
      animation:psIdle 4.8s ease-in-out infinite;
    }

    .ps-p-shell [data-room-stage] [data-avatar-eye]{
      transform-box:fill-box;
      transform-origin:center;
      animation:psBlink 9.7s infinite;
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
