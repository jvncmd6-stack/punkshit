(function(){
  const lines=[
    'Yo, ada apa?',
    'Lagi milih outfit nih.',
    'Gimana penampilan gua?',
    'Udah cocok belum?',
    'Hey, welcome back.',
    'Santai aja, cuy.'
  ];

  const timers=new WeakMap();
  let previous=-1;

  function show(stage){
    const old=timers.get(stage);
    if(old)clearTimeout(old);

    let bubble=stage.querySelector(
      '[data-avatar-greeting]'
    );

    if(!bubble){
      bubble=document.createElement('span');
      bubble.dataset.avatarGreeting='1';
      bubble.className='avatar-greeting';
      bubble.setAttribute('role','status');

      stage.appendChild(bubble);
    }

    let next=Math.floor(Math.random()*lines.length);

    if(next===previous){
      next=(next+1)%lines.length;
    }

    previous=next;
    bubble.textContent=lines[next];

    timers.set(stage,setTimeout(()=>{
      bubble.remove();
      timers.delete(stage);
    },2600));
  }

  document.addEventListener('click',e=>{
    const stage=e.target.closest(
      '.ps-p-shell .wd-stage'
    );

    if(!stage)return;

    show(stage);
  });
})();
