(function(){
  const launcher=document.getElementById('launcher');

  if(!launcher||
     document.querySelector('[data-open-district]')){
    return;
  }

  const button=document.createElement('button');

  button.type='button';
  button.className='district-home-entry';
  button.dataset.openDistrict='1';

  button.innerHTML=`
    <div class="district-home-copy">
      <small>PUNKSHIT DISTRICT</small>
      <strong>Take a walk.</strong>
      <span>Explore your neighborhood</span>
    </div>

    <svg viewBox="0 0 116 94"
      width="116" height="94" aria-hidden="true">

      <path d="M7 55L58 28L109 55L58 84Z"
        fill="#b6c6a5"/>

      <path d="M58 28L109 55V62L58 91L7 62V55L58 84Z"
        fill="#839b7c"/>

      <path d="M42 37l52 27M22 63l53-27"
        stroke="#eee2c9" stroke-width="10"/>

      <path d="M26 30l24-13 24 13-24 14Z"
        fill="#657c70"/>

      <path d="M26 30v26l24 13V44Z"
        fill="#c9c7ac"/>

      <path d="M50 44l24-14v26L50 69Z"
        fill="#a2ad98"/>

      <path d="M24 30l26-29 26 29-26 16Z"
        fill="#526e62"/>

      <path d="M35 43l9 5v10l-9-5Z"
        fill="#779ba0"/>

      <path d="M56 50l10-6v12l-10 6Z"
        fill="#e1d4b8"/>

      <path d="M84 42v21"
        stroke="#7a6f57" stroke-width="4"/>

      <ellipse cx="84" cy="35"
        rx="13" ry="16" fill="#79966c"/>

      <ellipse cx="80" cy="29"
        rx="8" ry="10" fill="#9cb486"/>
    </svg>`;

  launcher.before(button);

  button.addEventListener('click',()=>{
    window.PunkDistrict.open();
  });
})();
