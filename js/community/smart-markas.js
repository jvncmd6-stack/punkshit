(function(){
  const C=window.PunkCore;

  if(!C?.Views?.markas)return;
  if(window.__punkSmartMarkas)return;

  window.__punkSmartMarkas=true;

  const previous=C.Views.markas;

  const sections=[
    {
      title:'Community & Events',
      description:'Festival dan target komunitas',
      selectors:[
        '[data-open-festival]',
        '[data-community-goals]'
      ]
    },
    {
      title:'Help & Support',
      description:'Laporan dan bantuan',
      selectors:[
        '[data-open-feedback]'
      ]
    }
  ];

  let expanded=new Set();

  C.Views.markas=function(){
    const html=previous.apply(this,arguments);

    if(typeof html!=='string')return html;

    const template=document.createElement('template');
    template.innerHTML=html;

    const hub=document.createElement('section');
    hub.className='smart-markas';

    let total=0;

    for(const [index,section] of sections.entries()){
      const cards=new Set();

      for(const selector of section.selectors){
        const button=template.content.querySelector(
          selector
        );

        const card=button?.closest('.grp');

        if(card)cards.add(card);
      }

      if(!cards.size)continue;

      const detail=document.createElement('details');
      detail.className='sm-section';
      detail.dataset.smSection=String(index);
      detail.open=expanded.has(String(index));

      const summary=document.createElement('summary');

      summary.innerHTML=`
        <div class="sm-label">
          <strong>${section.title}</strong>
          <small>${section.description}</small>
        </div>

        <span class="sm-arrow" aria-hidden="true">
          <svg width="16" height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round">
            <path d="m9 18 6-6-6-6"/>
          </svg>
        </span>`;

      detail.appendChild(summary);

      const body=document.createElement('div');
      body.className='sm-content';

      for(const card of cards){
        body.appendChild(card);
        total++;
      }

      detail.appendChild(body);
      hub.appendChild(detail);
    }

    if(!total)return html;

    const title=document.createElement('h3');

    title.textContent='Community Hub';
    title.className='sm-heading';

    hub.prepend(title);
    template.content.appendChild(hub);

    return template.innerHTML;
  };

  document.addEventListener('toggle',e=>{
    const el=e.target;

    if(!el.matches?.('[data-sm-section]'))return;

    const id=el.dataset.smSection;

    if(el.open)expanded.add(id);
    else expanded.delete(id);
  },true);
})();
