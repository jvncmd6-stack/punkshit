import {
  renderPetSVG,VB
} from '../spark/avatar.js?v=65';

import {
  TH,E,XP
} from '../spark/config.js?v=65';

let sequence=0;

function appearance(raw){
  if(typeof raw==='string'){
    try{raw=JSON.parse(raw);}
    catch{raw={};}
  }

  if(!raw||typeof raw!=='object')raw={};

  const safe=(value,fallback)=>
    typeof value==='string'&&value.length<=40&&
    /^[\p{L}\p{N} _-]+$/u.test(value)
      ?value:fallback;

  return {
    theme:Object.hasOwn(TH,raw.theme)
      ?raw.theme:'Api',
    outfit:safe(raw.outfit,'Jaket Punk'),
    head:safe(raw.head,'Beanie'),
    face:safe(raw.face,'Normal'),
    emo:Object.hasOwn(E,raw.emo)
      ?raw.emo:'Happy',
    extra:new Set(
      Array.isArray(raw.extra)
        ?raw.extra.filter(v=>
          typeof v==='string'&&
          v.length<=40&&
          /^[\p{L}\p{N} _-]+$/u.test(v)
        ).slice(0,12)
        :['Peniti']
    )
  };
}

function uniqueIds(svg){
  const prefix='pcSpark'+(++sequence)+'_';
  const ids=new Map();

  for(const el of svg.querySelectorAll('[id]')){
    const old=el.id;
    const next=prefix+ids.size;

    ids.set(old,next);
    el.id=next;
  }

  for(const el of [svg,...svg.querySelectorAll('*')]){
    for(const attr of [...el.attributes]){
      let value=attr.value.replace(
        /url\(#([^)]+)\)/g,
        (all,id)=>ids.has(id)
          ?'url(#'+ids.get(id)+')':all
      );

      if(
        ['href','xlink:href'].includes(attr.name)&&
        value.startsWith('#')&&ids.has(value.slice(1))
      ){
        value='#'+ids.get(value.slice(1));
      }

      if(value!==attr.value){
        el.setAttribute(attr.name,value);
      }
    }
  }
}

function render(item){
  const raw=item.appearance||item.petStyle||{};
  const style=appearance(raw);

  const xp=Math.max(0,Number(
    item.xp??raw.xp
  )||0);

  const days=Math.max(0,Number(item.streak)||0);
  const level=Math.max(1,XP.filter(x=>xp>=x).length);

  const state={
    ...style,
    xp,days,bolts:1,
    g1:{gap:0,msg:0},
    g2:{gap:0,msg:0}
  };

  const result=renderPetSVG(state,level);

  if(!result||typeof result.html!=='string'){
    throw new Error('Spark artwork tidak tersedia.');
  }

  const doc=new DOMParser().parseFromString(
    `<svg xmlns="http://www.w3.org/2000/svg"
      xmlns:xlink="http://www.w3.org/1999/xlink"
      viewBox="${VB}">${result.html}</svg>`,
    'image/svg+xml'
  );

  if(doc.querySelector('parsererror')){
    throw new Error('Spark artwork tidak valid.');
  }

  const svg=doc.documentElement;

  // Disallow executable or externally loaded elements.
  svg.querySelectorAll(
    'script,foreignObject,image,a,iframe,style'
  ).forEach(el=>el.remove());

  for(const el of [svg,...svg.querySelectorAll('*')]){
    for(const attr of [...el.attributes]){
      if(/^on/i.test(attr.name)||
         /javascript:/i.test(attr.value)||
         (
           ['href','xlink:href'].includes(attr.name)&&
           !attr.value.startsWith('#')
         )||
         /url\(\s*["']?(?!#)/i.test(attr.value)){
        el.removeAttribute(attr.name);
      }
    }
  }

  uniqueIds(svg);

  svg.setAttribute('class','lp-spark-art');
  svg.setAttribute('aria-hidden','true');

  return document.importNode(svg,true);
}

window.PunkCompanionArt={render};

document.dispatchEvent(
  new Event('punk-companion-art-ready')
);
