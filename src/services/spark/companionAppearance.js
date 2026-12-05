export function companionAppearance(raw,xp){
  let source={};

  try{
    const parsed=typeof raw==='string'
      ?JSON.parse(raw):raw;

    if(parsed&&typeof parsed==='object'&&
       !Array.isArray(parsed)){
      source=parsed;
    }
  }catch{}

  function text(key,fallback){
    const value=source[key];

    return typeof value==='string'&&
      value.length<=40&&
      /^[\p{L}\p{N} _-]+$/u.test(value)
      ?value:fallback;
  }

  return {
    theme:text('theme','Api'),
    outfit:text('outfit','Jaket Punk'),
    head:text('head','Beanie'),
    face:text('face','Normal'),
    emo:text('emo','Happy'),
    extra:Array.isArray(source.extra)
      ?source.extra.filter(v=>
        typeof v==='string'&&v.length<=40&&
        /^[\p{L}\p{N} _-]+$/u.test(v)
      ).slice(0,12):['Peniti'],
    xp:Math.max(
      0,Math.min(
        10000000,Math.floor(Number(xp)||0)
      )
    )
  };
}
